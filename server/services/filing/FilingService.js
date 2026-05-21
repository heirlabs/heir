/**
 * FilingService
 * 
 * Central orchestration service for all government filings.
 * Implements the workflow: Draft -> Validate -> Queue -> Submit -> Track -> Complete
 * 
 * Following LegalZoom's patterns:
 * - Provider-agnostic interface
 * - Idempotency for reliability
 * - Full audit trail
 * - Automatic retry handling
 */

import Filing from '../../models/Filing.js';
import MockFilingProvider from './MockFilingProvider.js';
import CorpNetProvider from './CorpNetProvider.js';
import CompaniesHouseProvider from './CompaniesHouseProvider.js';
import { createLogger } from '../../utils/logger.js';
import crypto from 'crypto';

const logger = createLogger('FilingService');

// Provider registry - production providers enabled when API keys are available
const providers = {
  mock: new MockFilingProvider(),
  corpnet: new CorpNetProvider(),
  companies_house: new CompaniesHouseProvider(),
  // simplifile: new SimplifileProvider(), // Future (deed recording)
  // courtfileapi: new CourtFileProvider(), // Future (court filings)
};

class FilingService {
  /**
   * Get the appropriate provider for a filing
   * @param {string} providerId - Provider ID or 'auto' for automatic selection
   * @param {Object} filing - Filing details for auto-selection
   * @returns {BaseFilingProvider}
   */
  static getProvider(providerId = 'mock', filing = null) {
    if (providerId === 'auto' && filing) {
      // Auto-select based on category, country, and state
      const country = filing.jurisdiction?.country?.toLowerCase();
      
      // For development without API keys, use mock
      if (process.env.NODE_ENV !== 'production' && !process.env.CORPNET_API_KEY && !process.env.COMPANIES_HOUSE_API_KEY) {
        return providers.mock;
      }
      
      // Route to appropriate provider based on jurisdiction
      if (country === 'gbr' || country === 'uk') {
        // UK filings go to Companies House
        if (process.env.COMPANIES_HOUSE_API_KEY) {
          return providers.companies_house;
        }
      } else if (country === 'usa' || !country) {
        // US filings go to CorpNet
        if (process.env.CORPNET_API_KEY) {
          return providers.corpnet;
        }
      }
      
      // Fallback to mock if no provider is configured
      return providers.mock;
    }
    
    const provider = providers[providerId];
    if (!provider) {
      throw new Error(`Unknown filing provider: ${providerId}`);
    }
    return provider;
  }

  /**
   * Generate idempotency key for a filing
   */
  static generateIdempotencyKey(userId, category, data) {
    const hash = crypto.createHash('sha256');
    hash.update(userId.toString());
    hash.update(category);
    hash.update(JSON.stringify(data));
    hash.update(Date.now().toString()); // Ensure uniqueness even for identical data
    return hash.digest('hex').slice(0, 32);
  }

  /**
   * Create a new filing
   * @param {Object} params
   * @returns {Promise<Filing>}
   */
  static async createFiling({
    userId,
    category,
    filingType,
    jurisdiction,
    data,
    documents = [],
    options = {},
    linkedEntities = {},
    providerId = 'mock'
  }) {
    // Check for idempotency
    const idempotencyKey = this.generateIdempotencyKey(userId, category, data);
    
    const existingFiling = await Filing.findByIdempotencyKey(idempotencyKey);
    if (existingFiling && existingFiling.status !== 'failed' && existingFiling.status !== 'cancelled') {
      logger.info('Returning existing filing due to idempotency key', { 
        filingId: existingFiling._id, 
        idempotencyKey 
      });
      return existingFiling;
    }

    // Get provider and estimate fees
    const provider = this.getProvider(providerId);
    const feeEstimate = await provider.estimateFees({
      category,
      filingType,
      state: jurisdiction.state,
      expedited: options.expedited
    });

    const filing = new Filing({
      userId,
      idempotencyKey,
      category,
      filingType,
      jurisdiction: {
        country: jurisdiction.country || 'usa',
        state: jurisdiction.state,
        county: jurisdiction.county,
        filingAuthority: jurisdiction.filingAuthority
      },
      data,
      documents,
      provider: {
        name: providerId
      },
      fees: {
        stateFee: feeEstimate.stateFee,
        serviceFee: feeEstimate.serviceFee,
        expediteFee: feeEstimate.expediteFee || 0
      },
      options,
      linkedEntities,
      status: 'draft'
    });

    await filing.save();
    
    logger.info('Filing created', { 
      filingId: filing._id, 
      category, 
      state: jurisdiction.state 
    });

    return filing;
  }

  /**
   * Validate a filing
   * @param {string|ObjectId} filingId
   * @returns {Promise<{valid: boolean, errors: Array, filing: Filing}>}
   */
  static async validateFiling(filingId) {
    const filing = await Filing.findById(filingId);
    if (!filing) {
      throw new Error('Filing not found');
    }

    if (!['draft', 'correction_needed'].includes(filing.status)) {
      throw new Error(`Cannot validate filing in status: ${filing.status}`);
    }

    const provider = this.getProvider(filing.provider.name);
    const validation = await provider.validateFiling(filing);

    if (validation.valid) {
      filing.transitionTo('validated', 'Filing passed all validation checks');
      
      // Store normalized data
      filing.normalizedData = provider.normalizeData(filing.data);
    } else {
      filing.addEvent('error', 'Validation failed', { errors: validation.errors });
    }

    await filing.save();

    logger.info('Filing validated', { 
      filingId: filing._id, 
      valid: validation.valid,
      errorCount: validation.errors?.length || 0
    });

    return {
      valid: validation.valid,
      errors: validation.errors,
      filing
    };
  }

  /**
   * Queue a filing for submission
   * @param {string|ObjectId} filingId
   * @returns {Promise<Filing>}
   */
  static async queueFiling(filingId) {
    const filing = await Filing.findById(filingId);
    if (!filing) {
      throw new Error('Filing not found');
    }

    if (filing.status !== 'validated') {
      throw new Error(`Cannot queue filing in status: ${filing.status}. Must be validated first.`);
    }

    // Check payment status
    if (filing.fees.totalFee > 0 && filing.fees.paymentStatus !== 'paid') {
      throw new Error('Payment required before queuing');
    }

    filing.transitionTo('queued', 'Filing queued for submission');
    await filing.save();

    logger.info('Filing queued', { filingId: filing._id });

    // Immediately try to submit (in production, this would be handled by a job queue)
    setImmediate(() => this.processQueuedFiling(filingId).catch(err => {
      logger.error('Failed to process queued filing', { filingId: filing._id, error: err.message });
    }));

    return filing;
  }

  /**
   * Process a queued filing (submit to provider)
   * @param {string|ObjectId} filingId
   * @returns {Promise<Filing>}
   */
  static async processQueuedFiling(filingId) {
    const filing = await Filing.findById(filingId);
    if (!filing) {
      throw new Error('Filing not found');
    }

    if (filing.status !== 'queued') {
      throw new Error(`Cannot process filing in status: ${filing.status}`);
    }

    const provider = this.getProvider(filing.provider.name);

    try {
      const result = await provider.submitFiling(filing);

      if (result.success) {
        filing.provider.orderId = result.orderId;
        filing.provider.confirmationNumber = result.confirmationNumber;
        filing.provider.trackingUrl = result.trackingUrl;
        filing.provider.submittedAt = new Date();
        filing.provider.rawResponse = result;
        
        filing.transitionTo('submitted', 'Filing submitted to state', {
          orderId: result.orderId,
          estimatedCompletion: result.estimatedCompletion
        });
      } else {
        // Handle rejection
        if (result.rejection) {
          filing.addRejection(
            result.rejection.code,
            result.rejection.message,
            result.rejection.field,
            result.rejection.suggestedFix
          );
          filing.transitionTo('correction_needed', result.rejection.message);
        } else {
          // Retry logic
          filing.retryCount += 1;
          if (filing.retryCount < filing.maxRetries) {
            filing.nextRetryAt = new Date(Date.now() + (filing.retryCount * 60000)); // Exponential backoff
            filing.addEvent('error', `Submission failed, retry ${filing.retryCount}/${filing.maxRetries}`, {
              error: result.error
            });
          } else {
            filing.transitionTo('failed', 'Max retries exceeded', { error: result.error });
          }
        }
      }

      await filing.save();

      logger.info('Filing processed', { 
        filingId: filing._id, 
        success: result.success,
        status: filing.status
      });

      return filing;
    } catch (error) {
      logger.error('Filing submission error', { filingId: filing._id, error: error.message });
      
      filing.retryCount += 1;
      if (filing.retryCount < filing.maxRetries) {
        filing.nextRetryAt = new Date(Date.now() + (filing.retryCount * 60000));
        filing.addEvent('error', `System error, retry ${filing.retryCount}/${filing.maxRetries}`, {
          error: error.message
        });
      } else {
        filing.transitionTo('failed', 'System error after max retries', { error: error.message });
      }
      
      await filing.save();
      throw error;
    }
  }

  /**
   * Check and update filing status
   * @param {string|ObjectId} filingId
   * @returns {Promise<Filing>}
   */
  static async checkFilingStatus(filingId) {
    const filing = await Filing.findById(filingId);
    if (!filing) {
      throw new Error('Filing not found');
    }

    // Only check status for filings in progress
    const checkableStatuses = ['submitted', 'processing', 'pending_review', 'accepted'];
    if (!checkableStatuses.includes(filing.status)) {
      return filing;
    }

    const provider = this.getProvider(filing.provider.name);
    const statusResult = await provider.checkStatus(filing);

    filing.provider.lastCheckedAt = new Date();

    // Map provider status to our status
    const statusMapping = {
      submitted: 'submitted',
      processing: 'processing',
      pending_review: 'pending_review',
      accepted: 'accepted',
      recorded: 'recorded',
      rejected: 'correction_needed',
      cancelled: 'cancelled',
      failed: 'failed'
    };

    const newStatus = statusMapping[statusResult.status];
    if (newStatus && newStatus !== filing.status && filing.canTransitionTo(newStatus)) {
      filing.transitionTo(newStatus, statusResult.message, statusResult.metadata);

      // Store result data if recorded
      if (newStatus === 'recorded' && statusResult.filingNumber) {
        filing.result = {
          filingNumber: statusResult.filingNumber,
          recordedDate: statusResult.recordedDate || new Date(),
          effectiveDate: statusResult.effectiveDate,
          certificateUrl: statusResult.certificateUrl,
          documentUrl: statusResult.documentUrl,
          metadata: statusResult.metadata
        };
      }
    }

    await filing.save();

    logger.info('Filing status checked', { 
      filingId: filing._id, 
      previousStatus: filing.status,
      newStatus: statusResult.status
    });

    return filing;
  }

  /**
   * Cancel a filing
   * @param {string|ObjectId} filingId
   * @returns {Promise<Filing>}
   */
  static async cancelFiling(filingId) {
    const filing = await Filing.findById(filingId);
    if (!filing) {
      throw new Error('Filing not found');
    }

    if (!filing.canTransitionTo('cancelled')) {
      throw new Error(`Cannot cancel filing in status: ${filing.status}`);
    }

    // Try to cancel with provider if already submitted
    if (filing.provider.orderId) {
      const provider = this.getProvider(filing.provider.name);
      const result = await provider.cancelFiling(filing);
      
      if (!result.success) {
        throw new Error(result.error || 'Provider refused cancellation');
      }
    }

    filing.transitionTo('cancelled', 'Filing cancelled by user');
    await filing.save();

    logger.info('Filing cancelled', { filingId: filing._id });

    return filing;
  }

  /**
   * Update filing data (only for draft/correction_needed)
   * @param {string|ObjectId} filingId
   * @param {Object} updates
   * @returns {Promise<Filing>}
   */
  static async updateFilingData(filingId, updates) {
    const filing = await Filing.findById(filingId);
    if (!filing) {
      throw new Error('Filing not found');
    }

    if (!['draft', 'correction_needed'].includes(filing.status)) {
      throw new Error(`Cannot update filing in status: ${filing.status}`);
    }

    // Merge updates into data
    filing.data = { ...filing.data, ...updates };
    filing.addEvent('created', 'Filing data updated', { updatedFields: Object.keys(updates) });
    
    // If was correction_needed, transition back to draft
    if (filing.status === 'correction_needed') {
      filing.status = 'draft';
    }

    await filing.save();

    logger.info('Filing data updated', { filingId: filing._id, fields: Object.keys(updates) });

    return filing;
  }

  /**
   * Get filings for a user
   * @param {string|ObjectId} userId
   * @param {Object} filters
   * @returns {Promise<Filing[]>}
   */
  static async getUserFilings(userId, filters = {}) {
    const query = { userId, deletedAt: null };
    
    if (filters.status) {
      query.status = filters.status;
    }
    if (filters.category) {
      query.category = filters.category;
    }
    if (filters.state) {
      query['jurisdiction.state'] = filters.state;
    }

    return Filing.find(query)
      .sort({ createdAt: -1 })
      .limit(filters.limit || 50);
  }

  /**
   * Get filing by ID
   * @param {string|ObjectId} filingId
   * @param {string|ObjectId} userId - Optional, for ownership check
   * @returns {Promise<Filing>}
   */
  static async getFilingById(filingId, userId = null) {
    const query = { _id: filingId };
    if (userId) {
      query.userId = userId;
    }
    
    return Filing.findOne(query);
  }

  /**
   * Get filing statistics for a user
   * @param {string|ObjectId} userId
   * @returns {Promise<Object>}
   */
  static async getFilingStats(userId) {
    const stats = await Filing.getStatsByUser(userId);
    
    const result = {
      total: 0,
      byStatus: {},
      active: 0,
      completed: 0
    };

    for (const stat of stats) {
      result.byStatus[stat._id] = stat.count;
      result.total += stat.count;
      
      if (['recorded'].includes(stat._id)) {
        result.completed += stat.count;
      } else if (!['cancelled', 'failed'].includes(stat._id)) {
        result.active += stat.count;
      }
    }

    return result;
  }

  /**
   * Get state requirements
   * @param {string} category
   * @param {string} state
   * @returns {Promise<Object>}
   */
  static async getStateRequirements(category, state, providerId = 'mock') {
    const provider = this.getProvider(providerId);
    return provider.getStateRequirements(category, state);
  }

  /**
   * Estimate fees for a filing
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  static async estimateFees(params, providerId = 'mock') {
    const provider = this.getProvider(providerId);
    return provider.estimateFees(params);
  }

  /**
   * Process pending retries (called by scheduled job)
   */
  static async processPendingRetries() {
    const pendingRetries = await Filing.findPendingRetries();
    
    for (const filing of pendingRetries) {
      try {
        await this.processQueuedFiling(filing._id);
      } catch (error) {
        logger.error('Retry processing failed', { filingId: filing._id, error: error.message });
      }
    }
    
    return pendingRetries.length;
  }

  /**
   * Handle webhook from provider
   * @param {string} providerId
   * @param {Object} payload
   * @param {Object} headers
   * @returns {Promise<Filing>}
   */
  static async handleWebhook(providerId, payload, headers) {
    const provider = this.getProvider(providerId);
    
    // Verify signature
    const signature = headers['x-webhook-signature'] || headers['x-signature'];
    if (signature && !provider.verifyWebhookSignature(payload, signature)) {
      throw new Error('Invalid webhook signature');
    }

    const result = await provider.handleWebhook(payload, headers);
    if (!result) {
      return null;
    }

    // Find and update filing
    const filing = await Filing.findOne({ 'provider.orderId': result.filingId });
    if (!filing) {
      logger.warn('Webhook received for unknown filing', { orderId: result.filingId });
      return null;
    }

    // Update status
    await this.checkFilingStatus(filing._id);
    
    return filing;
  }
}

export default FilingService;
