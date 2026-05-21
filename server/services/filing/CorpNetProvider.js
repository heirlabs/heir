/**
 * CorpNet Filing Provider
 * 
 * Integration with CorpNet API for US business formations:
 * - LLC Formation (all 50 states)
 * - Corporation Formation
 * - Nonprofit Formation
 * - Registered Agent Services
 * - Annual Reports
 * 
 * API Documentation: https://api.corpnet.com/docs (requires partner account)
 */

import BaseFilingProvider from './BaseFilingProvider.js';
import crypto from 'crypto';

// All 50 US states + DC
const ALL_US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC'
];

// State filing fees (approximate - should be updated regularly)
const STATE_FILING_FEES = {
  // LLC Formation
  llc: {
    AL: 200, AK: 250, AZ: 50, AR: 45, CA: 70, CO: 50, CT: 120, DE: 90, FL: 125, GA: 100,
    HI: 50, ID: 100, IL: 150, IN: 95, IA: 50, KS: 165, KY: 40, LA: 100, ME: 175, MD: 100,
    MA: 500, MI: 50, MN: 155, MS: 50, MO: 50, MT: 70, NE: 105, NV: 425, NH: 100, NJ: 125,
    NM: 50, NY: 200, NC: 125, ND: 135, OH: 99, OK: 100, OR: 100, PA: 125, RI: 150, SC: 110,
    SD: 150, TN: 300, TX: 300, UT: 54, VT: 125, VA: 100, WA: 200, WV: 100, WI: 130, WY: 100, DC: 220
  },
  // Corporation Formation
  corporation: {
    AL: 200, AK: 250, AZ: 60, AR: 50, CA: 100, CO: 50, CT: 250, DE: 89, FL: 70, GA: 100,
    HI: 50, ID: 100, IL: 175, IN: 95, IA: 50, KS: 90, KY: 40, LA: 75, ME: 145, MD: 100,
    MA: 275, MI: 60, MN: 155, MS: 50, MO: 58, MT: 70, NE: 60, NV: 725, NH: 100, NJ: 125,
    NM: 100, NY: 125, NC: 125, ND: 100, OH: 99, OK: 50, OR: 100, PA: 125, RI: 230, SC: 135,
    SD: 150, TN: 100, TX: 300, UT: 70, VT: 125, VA: 100, WA: 200, WV: 100, WI: 100, WY: 100, DC: 220
  }
};

// CorpNet service fees
const SERVICE_FEES = {
  basic: 79,        // Basic package
  standard: 149,    // Standard package
  premium: 299,     // Premium package
  express_24h: 100, // 24-hour rush
  same_day: 200     // Same day processing
};

class CorpNetProvider extends BaseFilingProvider {
  constructor() {
    super('corpnet');
    this.apiBaseUrl = process.env.CORPNET_API_URL || 'https://api.corpnet.com/v1';
    this.apiKey = process.env.CORPNET_API_KEY;
    this.apiSecret = process.env.CORPNET_API_SECRET;
    this.webhookSecret = process.env.CORPNET_WEBHOOK_SECRET;
  }

  getDisplayName() {
    return 'CorpNet';
  }

  getSupportedCategories() {
    return ['business_formation', 'annual_report', 'amendment'];
  }

  getSupportedStates() {
    return ALL_US_STATES;
  }

  /**
   * Validate filing data
   */
  async validateFiling(filing) {
    const errors = [];
    const data = filing.data;
    const state = filing.jurisdiction?.state;

    // Basic validation
    if (!data.entityName) {
      errors.push({ field: 'entityName', message: 'Entity name is required' });
    }

    // Check entity name suffix
    if (filing.filingType === 'llc_formation') {
      const validSuffixes = ['LLC', 'L.L.C.', 'Limited Liability Company', 'Ltd. Liability Co.'];
      const hasValidSuffix = validSuffixes.some(s => 
        data.entityName?.toUpperCase().includes(s.toUpperCase())
      );
      if (!hasValidSuffix) {
        errors.push({ 
          field: 'entityName', 
          message: 'LLC name must include proper designation (LLC, L.L.C., etc.)' 
        });
      }
    }

    // Registered agent validation
    if (!data.registeredAgent?.name) {
      errors.push({ field: 'registeredAgent.name', message: 'Registered agent name is required' });
    }
    
    if (!data.registeredAgent?.address?.street1) {
      errors.push({ field: 'registeredAgent.address', message: 'Registered agent address is required' });
    }

    // State must match registered agent state
    if (data.registeredAgent?.address?.state !== state) {
      errors.push({ 
        field: 'registeredAgent.address.state', 
        message: `Registered agent must be located in ${state}` 
      });
    }

    // Organizer/Incorporator validation
    const organizer = data.organizer || data.incorporator;
    if (!organizer?.name?.firstName && !organizer?.name?.lastName) {
      errors.push({ field: 'organizer.name', message: 'Organizer/Incorporator name is required' });
    }

    // State-specific validations
    await this.validateStateSpecific(filing, errors);

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * State-specific validation rules
   */
  async validateStateSpecific(filing, errors) {
    const state = filing.jurisdiction?.state;
    const data = filing.data;

    switch (state) {
      case 'NY':
        // New York requires publication
        this.logger.info('NY filing - publication will be required within 120 days');
        break;
      
      case 'CA':
        // California requires Statement of Information within 90 days
        this.logger.info('CA filing - Statement of Information due within 90 days');
        break;
      
      case 'TX':
        // Texas requires management type declaration
        if (filing.filingType === 'llc_formation' && !data.managementType) {
          errors.push({ 
            field: 'managementType', 
            message: 'Texas requires management type (member-managed or manager-managed)' 
          });
        }
        break;
      
      case 'DE':
        // Delaware has flexible requirements
        break;
      
      default:
        break;
    }
  }

  /**
   * Submit filing to CorpNet
   */
  async submitFiling(filing) {
    this.logger.info('Submitting filing to CorpNet', { 
      filingId: filing._id, 
      state: filing.jurisdiction?.state 
    });

    if (!this.apiKey) {
      const isProduction = process.env.NODE_ENV === 'production';
      if (isProduction) {
        return {
          success: false,
          error: 'CorpNet API key not configured'
        };
      }
      this.logger.warn('CorpNet API key not configured, using mock submission');
      return this.mockSubmission(filing);
    }

    try {
      // Transform filing data to CorpNet format
      const corpnetData = this.transformToCorpNetFormat(filing);

      // Make API request
      const response = await this.apiRequest({
        method: 'POST',
        endpoint: '/orders',
        body: corpnetData
      });

      if (response.success) {
        return {
          success: true,
          orderId: response.orderId,
          confirmationNumber: response.confirmationNumber,
          trackingUrl: `https://www.corpnet.com/order-status/${response.orderId}`,
          estimatedCompletion: response.estimatedCompletionDate
        };
      } else {
        return {
          success: false,
          error: response.error || 'Submission failed',
          rejection: response.rejection
        };
      }
    } catch (error) {
      this.logger.error('CorpNet submission error', { error: error.message });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check filing status
   */
  async checkStatus(filing) {
    const orderId = filing.provider?.orderId;
    
    if (!orderId) {
      return { status: 'unknown', message: 'No order ID available' };
    }

    if (!this.apiKey) {
      const isProduction = process.env.NODE_ENV === 'production';
      if (isProduction) {
        return { 
          status: 'unknown', 
          message: 'CorpNet API key not configured' 
        };
      }
      return this.mockStatusCheck(filing);
    }

    try {
      const response = await this.apiRequest({
        method: 'GET',
        endpoint: `/orders/${orderId}/status`
      });

      return {
        status: this.mapCorpNetStatus(response.status),
        message: response.statusMessage,
        filingNumber: response.stateFilingNumber,
        recordedDate: response.completionDate,
        metadata: response
      };
    } catch (error) {
      this.logger.error('Status check error', { error: error.message });
      throw error;
    }
  }

  /**
   * Cancel a filing
   */
  async cancelFiling(filing) {
    const orderId = filing.provider?.orderId;
    
    if (!orderId) {
      return { success: true }; // Nothing to cancel
    }

    // Check if filing is in a cancellable state
    const nonCancellableStatuses = ['submitted', 'processing', 'accepted', 'recorded'];
    if (nonCancellableStatuses.includes(filing.status)) {
      return {
        success: false,
        error: 'Filing cannot be cancelled after submission to the state'
      };
    }

    if (!this.apiKey) {
      const isProduction = process.env.NODE_ENV === 'production';
      if (isProduction) {
        return { 
          success: false, 
          error: 'CorpNet API key not configured' 
        };
      }
      return { success: true };
    }

    try {
      await this.apiRequest({
        method: 'POST',
        endpoint: `/orders/${orderId}/cancel`
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Estimate fees for a filing
   */
  async estimateFees(params) {
    const { category, filingType, state, expedited } = params;
    
    // Get state filing fee
    let stateFee = 0;
    if (filingType?.includes('llc')) {
      stateFee = STATE_FILING_FEES.llc[state] || 100;
    } else if (filingType?.includes('corp')) {
      stateFee = STATE_FILING_FEES.corporation[state] || 100;
    } else {
      stateFee = 50; // Default for other filing types
    }

    // Service fee
    const serviceFee = SERVICE_FEES.standard;
    
    // Expedite fee
    let expediteFee = 0;
    if (expedited) {
      expediteFee = SERVICE_FEES.express_24h;
    }

    return {
      stateFee,
      serviceFee,
      expediteFee,
      totalFee: stateFee + serviceFee + expediteFee,
      currency: 'USD',
      processingTime: expedited ? '1-2 business days' : '3-5 business days',
      breakdown: {
        'State Filing Fee': stateFee,
        'CorpNet Service Fee': serviceFee,
        ...(expediteFee > 0 ? { 'Expedited Processing': expediteFee } : {})
      }
    };
  }

  /**
   * Get state-specific requirements
   */
  async getStateRequirements(category, state) {
    const requirements = {
      state,
      category,
      filingFee: STATE_FILING_FEES.llc[state] || STATE_FILING_FEES.corporation[state] || 100,
      processingTime: '3-5 business days',
      requiredDocuments: ['Articles of Organization'],
      postFormationRequirements: []
    };

    // Add state-specific requirements
    switch (state) {
      case 'NY':
        requirements.postFormationRequirements.push({
          name: 'Publication Requirement',
          deadline: '120 days',
          description: 'Must publish notice in 2 newspapers for 6 consecutive weeks',
          estimatedCost: '$1,000-$2,500'
        });
        break;
      
      case 'CA':
        requirements.postFormationRequirements.push({
          name: 'Statement of Information',
          deadline: '90 days',
          description: 'File initial Statement of Information with Secretary of State',
          estimatedCost: '$20'
        });
        requirements.postFormationRequirements.push({
          name: 'Minimum Franchise Tax',
          deadline: 'Annual',
          description: 'California imposes minimum $800 annual franchise tax',
          estimatedCost: '$800/year'
        });
        break;
      
      case 'TX':
        requirements.postFormationRequirements.push({
          name: 'Public Information Report',
          deadline: 'Annual (May 15)',
          description: 'File annual Public Information Report with Comptroller',
          estimatedCost: 'No fee'
        });
        requirements.postFormationRequirements.push({
          name: 'Franchise Tax',
          deadline: 'Annual (May 15)',
          description: 'Texas franchise tax based on revenue',
          estimatedCost: 'Varies'
        });
        break;
      
      case 'DE':
        requirements.processingTime = '1-2 business days';
        requirements.postFormationRequirements.push({
          name: 'Annual Franchise Tax',
          deadline: 'June 1',
          description: 'Delaware annual franchise tax for LLCs',
          estimatedCost: '$300'
        });
        break;
      
      case 'NV':
        requirements.postFormationRequirements.push({
          name: 'Initial List of Managers/Members',
          deadline: '30 days',
          description: 'File initial list with Secretary of State',
          estimatedCost: '$150'
        });
        requirements.postFormationRequirements.push({
          name: 'State Business License',
          deadline: 'Before conducting business',
          description: 'Required for all Nevada businesses',
          estimatedCost: '$500'
        });
        break;
      
      default:
        requirements.postFormationRequirements.push({
          name: 'Annual Report',
          deadline: 'Varies by state',
          description: 'Most states require annual report filing',
          estimatedCost: 'Varies'
        });
    }

    return requirements;
  }

  /**
   * Handle webhooks from CorpNet
   */
  async handleWebhook(payload, headers) {
    const { orderId, event, data } = payload;

    this.logger.info('Received CorpNet webhook', { orderId, event });

    return {
      filingId: orderId,
      status: this.mapCorpNetStatus(data.status),
      message: data.statusMessage,
      filingNumber: data.stateFilingNumber,
      recordedDate: data.completionDate,
      metadata: data
    };
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload, signature) {
    if (!this.webhookSecret) return false;
    
    const expectedSignature = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(JSON.stringify(payload))
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  /**
   * Transform filing data to CorpNet format
   */
  transformToCorpNetFormat(filing) {
    const data = filing.data;
    const organizer = data.organizer || data.incorporator || {};
    const agent = data.registeredAgent || {};

    return {
      orderType: this.mapFilingType(filing.filingType),
      state: filing.jurisdiction?.state,
      entityInfo: {
        name: data.entityName,
        purpose: data.purpose,
        managementType: data.managementType,
        effectiveDate: data.effectiveDate
      },
      organizerInfo: {
        firstName: organizer.name?.firstName,
        lastName: organizer.name?.lastName,
        address: {
          street: organizer.address?.street1,
          city: organizer.address?.city,
          state: organizer.address?.state,
          zip: organizer.address?.zip
        },
        email: organizer.email,
        phone: organizer.phone
      },
      registeredAgent: {
        type: agent.type,
        name: agent.name,
        address: {
          street: agent.address?.street1,
          city: agent.address?.city,
          state: agent.address?.state,
          zip: agent.address?.zip
        }
      },
      options: {
        expedited: filing.options?.expedited,
        priority: filing.options?.priority
      },
      reference: filing._id.toString()
    };
  }

  /**
   * Map our filing types to CorpNet types
   */
  mapFilingType(filingType) {
    const typeMap = {
      llc_formation: 'LLC_FORMATION',
      corporation_formation: 'CORP_FORMATION',
      nonprofit_formation: 'NONPROFIT_FORMATION',
      annual_report: 'ANNUAL_REPORT',
      name_change: 'AMENDMENT_NAME',
      registered_agent_change: 'AMENDMENT_RA',
      address_change: 'AMENDMENT_ADDRESS'
    };
    return typeMap[filingType] || filingType.toUpperCase();
  }

  /**
   * Map CorpNet status to our status
   */
  mapCorpNetStatus(corpnetStatus) {
    const statusMap = {
      PENDING: 'queued',
      SUBMITTED: 'submitted',
      IN_REVIEW: 'processing',
      AWAITING_STATE: 'pending_review',
      APPROVED: 'accepted',
      COMPLETED: 'recorded',
      REJECTED: 'correction_needed',
      CANCELLED: 'cancelled',
      FAILED: 'failed'
    };
    return statusMap[corpnetStatus] || 'processing';
  }

  /**
   * Mock submission for development
   */
  mockSubmission(filing) {
    const orderId = `CN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    return {
      success: true,
      orderId,
      confirmationNumber: `CONF-${orderId.slice(-8)}`,
      trackingUrl: `https://www.corpnet.com/order-status/${orderId}`,
      estimatedCompletion: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
    };
  }

  /**
   * Mock status check for development
   */
  mockStatusCheck(filing) {
    const statuses = ['submitted', 'processing', 'pending_review', 'accepted', 'recorded'];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    
    return {
      status: randomStatus,
      message: `Filing is ${randomStatus.replace('_', ' ')}`,
      metadata: {
        lastUpdated: new Date().toISOString()
      }
    };
  }

  /**
   * Make authenticated API request
   */
  async apiRequest({ method, endpoint, body, headers = {} }) {
    const url = `${this.apiBaseUrl}${endpoint}`;
    const timestamp = Date.now().toString();
    
    // Generate signature
    const signature = crypto
      .createHmac('sha256', this.apiSecret)
      .update(`${timestamp}${method}${endpoint}${body ? JSON.stringify(body) : ''}`)
      .digest('hex');

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey,
        'X-Timestamp': timestamp,
        'X-Signature': signature,
        ...headers
      },
      body: body ? JSON.stringify(body) : undefined
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `API request failed: ${response.status}`);
    }

    return response.json();
  }
}

export default CorpNetProvider;
