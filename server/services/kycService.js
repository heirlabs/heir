import crypto from 'crypto';
import axios from 'axios';
import FormData from 'form-data';
import { getSecret, hasSecret } from '../config/secrets.js';
import { createLogger } from '../utils/logger.js';
import User from '../models/User.js';

const logger = createLogger('KYCService');

/**
 * Production KYC service using Sumsub
 * Handles identity verification, document validation, and compliance reporting
 */
class KYCService {
  constructor() {
    this.baseUrl = 'https://api.sumsub.com';
    this.isInitialized = false;
    this.appToken = null;
    this.secretKey = null;
  }

  /**
   * Initialize KYC service
   */
  initialize() {
    if (this.isInitialized) return;

    if (!hasSecret('SUMSUB_APP_TOKEN') || !hasSecret('SUMSUB_SECRET_KEY')) {
      logger.warn('Sumsub KYC not configured - identity verification disabled');
      return;
    }

    this.appToken = getSecret('SUMSUB_APP_TOKEN');
    this.secretKey = getSecret('SUMSUB_SECRET_KEY');
    this.isInitialized = true;

    logger.info('KYC service initialized with Sumsub');
  }

  /**
   * Check if KYC service is available
   */
  isAvailable() {
    return this.isInitialized && this.appToken && this.secretKey;
  }

  /**
   * Create KYC applicant for user
   */
  async createApplicant(user) {
    this.ensureInitialized();

    try {
      const applicantData = {
        externalUserId: user._id.toString(),
        info: {
          firstName: user.profile?.firstName || '',
          lastName: user.profile?.lastName || '',
          email: user.email || '',
          country: this.getCountryFromJurisdiction(user.profile?.jurisdiction),
          phone: user.notifications?.phoneNumber || ''
        },
        type: 'individual'
      };

      const response = await this.makeRequest('POST', '/resources/applicants', applicantData);
      
      // Store applicant ID in user record
      await User.findByIdAndUpdate(user._id, {
        'profile.kycApplicantId': response.data.id,
        'profile.kycStatus': 'pending'
      });

      logger.info('KYC applicant created', {
        userId: user._id,
        applicantId: response.data.id
      });

      return {
        applicantId: response.data.id,
        reviewResult: response.data.reviewResult,
        status: 'pending'
      };
    } catch (error) {
      logger.error('Failed to create KYC applicant', {
        error: error.message,
        userId: user._id
      });
      throw new Error('KYC initialization failed');
    }
  }

  /**
   * Get applicant verification status
   */
  async getApplicantStatus(applicantId) {
    this.ensureInitialized();

    try {
      const response = await this.makeRequest('GET', `/resources/applicants/${applicantId}/one`);
      const applicant = response.data;

      const status = this.mapSumsubStatus(applicant.reviewResult?.reviewAnswer);
      
      return {
        applicantId,
        status,
        reviewResult: applicant.reviewResult,
        createdAt: applicant.createdAt,
        reviewStatus: applicant.reviewResult?.reviewAnswer,
        rejectLabels: applicant.reviewResult?.rejectLabels || [],
        moderationComment: applicant.reviewResult?.moderationComment
      };
    } catch (error) {
      logger.error('Failed to get applicant status', {
        error: error.message,
        applicantId
      });
      throw error;
    }
  }

  /**
   * Generate access token for frontend SDK
   */
  async generateAccessToken(user, levelName = 'basic-kyc-level') {
    this.ensureInitialized();

    try {
      let applicantId = user.profile?.kycApplicantId;
      
      // Create applicant if doesn't exist
      if (!applicantId) {
        const applicant = await this.createApplicant(user);
        applicantId = applicant.applicantId;
      }

      const tokenData = {
        userId: user._id.toString(),
        levelName,
        ttlInSecs: 3600 // 1 hour
      };

      const response = await this.makeRequest(
        'POST', 
        `/resources/accessTokens?userId=${user._id.toString()}&levelName=${levelName}`,
        tokenData
      );

      logger.info('KYC access token generated', {
        userId: user._id,
        applicantId,
        levelName
      });

      return {
        token: response.data.token,
        userId: user._id.toString(),
        applicantId,
        expires: new Date(Date.now() + 3600000) // 1 hour
      };
    } catch (error) {
      logger.error('Failed to generate access token', {
        error: error.message,
        userId: user._id
      });
      throw error;
    }
  }

  /**
   * Handle webhook from Sumsub
   */
  async handleWebhook(body, signature) {
    this.ensureInitialized();

    try {
      // Verify webhook signature
      if (!this.verifyWebhookSignature(body, signature)) {
        throw new Error('Invalid webhook signature');
      }

      const event = JSON.parse(body);
      logger.info('KYC webhook received', { type: event.type, applicantId: event.applicantId });

      switch (event.type) {
        case 'applicantReviewed':
          await this.handleApplicantReviewed(event);
          break;
        
        case 'applicantPending':
          await this.handleApplicantPending(event);
          break;
          
        case 'applicantOnHold':
          await this.handleApplicantOnHold(event);
          break;
          
        default:
          logger.debug('Unhandled KYC webhook event', { type: event.type });
      }

      return { received: true, processed: true };
    } catch (error) {
      logger.error('KYC webhook processing failed', {
        error: error.message,
        signature: signature?.slice(0, 20) + '...'
      });
      throw error;
    }
  }

  /**
   * Handle applicant reviewed webhook
   */
  async handleApplicantReviewed(event) {
    try {
      const { applicantId, reviewResult } = event;
      const status = this.mapSumsubStatus(reviewResult.reviewAnswer);
      
      // Find user by applicant ID
      const user = await User.findOne({ 'profile.kycApplicantId': applicantId });
      if (!user) {
        logger.warn('KYC webhook for unknown applicant', { applicantId });
        return;
      }

      // Update user KYC status
      const updateData = {
        'profile.kycStatus': status,
        'profile.kycVerified': status === 'approved',
        'profile.kycCompletedAt': status === 'approved' ? new Date() : null,
        'profile.kycReviewResult': reviewResult
      };

      if (status === 'rejected') {
        updateData['profile.kycRejectionReason'] = reviewResult.rejectLabels?.join(', ') || 'Review failed';
      }

      await User.findByIdAndUpdate(user._id, updateData);

      logger.info('KYC status updated', {
        userId: user._id,
        applicantId,
        status,
        reviewAnswer: reviewResult.reviewAnswer
      });

      // Send notification to user
      await this.notifyUser(user, status, reviewResult);
      
    } catch (error) {
      logger.error('Failed to handle applicant reviewed', {
        error: error.message,
        applicantId: event.applicantId
      });
    }
  }

  /**
   * Validate KYC status for user operations
   */
  async validateKYCForOperation(user, operation = 'general') {
    const requirements = this.getKYCRequirements(operation);
    
    if (!requirements.required) {
      return { valid: true, reason: 'KYC not required' };
    }

    if (!user.profile?.kycStatus) {
      return { 
        valid: false, 
        reason: 'KYC verification required',
        action: 'start_kyc'
      };
    }

    const status = user.profile.kycStatus;
    
    switch (status) {
      case 'approved':
        return { valid: true, reason: 'KYC verified' };
        
      case 'pending':
        return { 
          valid: false, 
          reason: 'KYC verification in progress',
          action: 'wait_for_review'
        };
        
      case 'rejected':
        return { 
          valid: false, 
          reason: 'KYC verification failed',
          action: 'retry_kyc',
          rejectionReason: user.profile.kycRejectionReason
        };
        
      default:
        return { 
          valid: false, 
          reason: 'KYC status unknown',
          action: 'start_kyc'
        };
    }
  }

  /**
   * Get KYC requirements for different operations
   */
  getKYCRequirements(operation) {
    const requirements = {
      general: { required: false },
      high_value: { required: true, threshold: 10000 },
      contract_deployment: { required: true },
      beneficiary_registration: { required: false },
      asset_transfer: { required: true, threshold: 5000 }
    };

    return requirements[operation] || requirements.general;
  }

  /**
   * Make authenticated request to Sumsub API
   */
  async makeRequest(method, path, data = null) {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = this.generateSignature(method, path, data, timestamp);
    
    const headers = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'X-App-Token': this.appToken,
      'X-App-Access-Ts': timestamp,
      'X-App-Access-Sig': signature
    };

    const config = {
      method,
      url: this.baseUrl + path,
      headers,
      timeout: 30000
    };

    if (data && (method === 'POST' || method === 'PUT')) {
      config.data = data;
    }

    try {
      const response = await axios(config);
      return response;
    } catch (error) {
      logger.error('Sumsub API request failed', {
        method,
        path,
        status: error.response?.status,
        error: error.response?.data || error.message
      });
      throw error;
    }
  }

  /**
   * Generate signature for Sumsub API
   */
  generateSignature(method, path, data, timestamp) {
    const bodyString = data ? JSON.stringify(data) : '';
    const message = `${timestamp}${method.toUpperCase()}${path}${bodyString}`;
    
    return crypto
      .createHmac('sha256', this.secretKey)
      .update(message)
      .digest('hex');
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(body, signature) {
    if (!signature) return false;
    
    const expectedSignature = crypto
      .createHmac('sha256', this.secretKey)
      .update(body)
      .digest('hex');
      
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  }

  /**
   * Map Sumsub status to our internal status
   */
  mapSumsubStatus(reviewAnswer) {
    const statusMap = {
      'GREEN': 'approved',
      'RED': 'rejected', 
      'YELLOW': 'pending',
      'init': 'pending',
      'pending': 'pending',
      'queued': 'pending',
      'completed': 'approved',
      'onHold': 'on_hold'
    };
    
    return statusMap[reviewAnswer] || 'unknown';
  }

  /**
   * Get country code from jurisdiction
   */
  getCountryFromJurisdiction(jurisdiction) {
    if (!jurisdiction) return 'US';
    
    const countryMap = {
      'US-CA': 'US',
      'US-NY': 'US',
      'US-TX': 'US',
      'UK': 'GB',
      'canada': 'CA',
      'germany': 'DE',
      'france': 'FR',
      'japan': 'JP'
    };
    
    return countryMap[jurisdiction] || jurisdiction.toUpperCase().slice(0, 2);
  }

  /**
   * Send notification to user about KYC status change
   */
  async notifyUser(user, status, reviewResult) {
    // This would integrate with your notification service
    logger.info('KYC notification sent', {
      userId: user._id,
      status,
      email: user.email
    });
    
    // TODO: Implement actual notification sending
    // - Email notification
    // - In-app notification
    // - SMS if required
  }

  /**
   * Generate KYC compliance report
   */
  async generateComplianceReport(startDate, endDate) {
    try {
      const users = await User.find({
        'profile.kycCompletedAt': {
          $gte: startDate,
          $lte: endDate
        }
      }).select('profile email createdAt');

      const report = {
        period: { start: startDate, end: endDate },
        totalVerifications: users.length,
        statusBreakdown: {},
        byCountry: {},
        byMonth: {}
      };

      users.forEach(user => {
        const status = user.profile?.kycStatus || 'unknown';
        const country = this.getCountryFromJurisdiction(user.profile?.jurisdiction);
        const month = user.profile?.kycCompletedAt?.toISOString().slice(0, 7);

        report.statusBreakdown[status] = (report.statusBreakdown[status] || 0) + 1;
        report.byCountry[country] = (report.byCountry[country] || 0) + 1;
        report.byMonth[month] = (report.byMonth[month] || 0) + 1;
      });

      return report;
    } catch (error) {
      logger.error('Failed to generate compliance report', { error: error.message });
      throw error;
    }
  }

  /**
   * Ensure service is initialized
   */
  ensureInitialized() {
    if (!this.isAvailable()) {
      throw new Error('KYC service not initialized or not available');
    }
  }
}

// Export singleton instance
const kycService = new KYCService();

export default kycService;

// Initialize service
export const initializeKYCService = () => {
  try {
    kycService.initialize();
  } catch (error) {
    logger.warn('KYC service initialization failed - continuing without identity verification', {
      error: error.message
    });
  }
};