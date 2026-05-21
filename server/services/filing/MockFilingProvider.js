/**
 * MockFilingProvider
 * 
 * High-fidelity mock provider for development and testing.
 * Simulates realistic state registrar behavior including:
 * - Successful filings
 * - Validation rejections
 * - Async processing delays
 * - State-specific requirements
 * 
 * This follows LegalZoom's testing patterns for QA without live APIs.
 */

import BaseFilingProvider from './BaseFilingProvider.js';
import crypto from 'crypto';

// Simulated state fee schedules (real-world approximations)
const STATE_FEES = {
  // Business Formation
  business_formation: {
    CA: { llc: 70, corporation: 100, expedite: 350 },
    TX: { llc: 300, corporation: 300, expedite: 25 },
    DE: { llc: 90, corporation: 89, expedite: 100 },
    FL: { llc: 125, corporation: 70, expedite: 50 },
    NY: { llc: 200, corporation: 125, expedite: 150 },
    NV: { llc: 75, corporation: 75, expedite: 125 },
    WY: { llc: 100, corporation: 100, expedite: 0 },
    // Default for other states
    DEFAULT: { llc: 100, corporation: 100, expedite: 50 }
  },
  // Deed Recording
  deed_recording: {
    CA: { base: 15, perPage: 3 },
    TX: { base: 26, perPage: 4 },
    FL: { base: 10, perPage: 8.50 },
    NY: { base: 45, perPage: 5 },
    DEFAULT: { base: 20, perPage: 5 }
  }
};

// State-specific requirements for validation
const STATE_REQUIREMENTS = {
  business_formation: {
    CA: {
      llc: {
        requiredFields: ['entityName', 'organizer', 'registeredAgent', 'purpose'],
        entityNameSuffix: ['LLC', 'L.L.C.', 'Limited Liability Company'],
        registeredAgentRequired: true,
        organizerSignatureRequired: true,
        statementOfInformation: { due: '90 days', fee: 20 }
      },
      corporation: {
        requiredFields: ['entityName', 'incorporator', 'registeredAgent', 'sharesAuthorized'],
        entityNameSuffix: ['Inc.', 'Corp.', 'Corporation', 'Incorporated'],
        registeredAgentRequired: true,
        incorporatorSignatureRequired: true,
        initialDirectorRequired: false
      }
    },
    TX: {
      llc: {
        requiredFields: ['entityName', 'organizer', 'registeredAgent', 'managementType'],
        entityNameSuffix: ['LLC', 'L.L.C.', 'Limited Liability Company', 'Ltd. Liability Co.'],
        registeredAgentRequired: true,
        franchiseTaxDue: true,
        publicInformationReportDue: true
      }
    },
    DE: {
      llc: {
        requiredFields: ['entityName', 'registeredAgent'],
        entityNameSuffix: ['LLC', 'L.L.C.', 'Limited Liability Company'],
        registeredAgentRequired: true,
        registeredAgentMustBeDE: true,
        annualTax: 300
      },
      corporation: {
        requiredFields: ['entityName', 'incorporator', 'registeredAgent', 'sharesAuthorized'],
        entityNameSuffix: ['Inc.', 'Corp.', 'Corporation', 'Incorporated'],
        registeredAgentRequired: true,
        franchiseTaxBased: 'authorized_shares_or_assumed_par'
      }
    },
    DEFAULT: {
      llc: {
        requiredFields: ['entityName', 'organizer', 'registeredAgent'],
        entityNameSuffix: ['LLC', 'L.L.C.', 'Limited Liability Company'],
        registeredAgentRequired: true
      },
      corporation: {
        requiredFields: ['entityName', 'incorporator', 'registeredAgent'],
        entityNameSuffix: ['Inc.', 'Corp.', 'Corporation', 'Incorporated'],
        registeredAgentRequired: true
      }
    }
  },
  deed_recording: {
    DEFAULT: {
      requiredFields: ['grantorName', 'granteeName', 'propertyDescription', 'consideration'],
      notarizationRequired: true,
      witnessesRequired: 0
    },
    FL: {
      requiredFields: ['grantorName', 'granteeName', 'propertyDescription', 'consideration', 'preparedBy'],
      notarizationRequired: true,
      witnessesRequired: 2,
      documentaryStampTax: true
    }
  }
};

// Simulated rejection scenarios for testing
const REJECTION_SCENARIOS = {
  name_conflict: {
    code: 'NAME_UNAVAILABLE',
    message: 'Entity name is not available or too similar to existing entity',
    field: 'entityName',
    suggestedFix: 'Choose a different entity name or add a distinguishing word'
  },
  invalid_agent: {
    code: 'INVALID_REGISTERED_AGENT',
    message: 'Registered agent is not authorized in this state',
    field: 'registeredAgent',
    suggestedFix: 'Use a registered agent service authorized in this state'
  },
  missing_suffix: {
    code: 'INVALID_ENTITY_NAME',
    message: 'Entity name must include proper designation (LLC, Inc., etc.)',
    field: 'entityName',
    suggestedFix: 'Add the appropriate suffix to the entity name'
  },
  invalid_signature: {
    code: 'SIGNATURE_REQUIRED',
    message: 'Required signature is missing or invalid',
    field: 'signature',
    suggestedFix: 'Ensure all required parties have signed the document'
  }
};

class MockFilingProvider extends BaseFilingProvider {
  constructor() {
    super('mock');
    this.simulatedDelay = {
      min: 100,
      max: 500
    };
    // Track "submitted" filings for status simulation
    this.filingStates = new Map();
  }

  getDisplayName() {
    return 'Mock Provider (Development)';
  }

  getSupportedCategories() {
    return ['business_formation', 'deed_recording', 'court_filing', 'annual_report', 'amendment'];
  }

  getSupportedStates() {
    return [
      'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
      'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
      'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
      'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
      'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
      'DC', 'PR'
    ];
  }

  /**
   * Simulate network delay
   */
  async _simulateDelay() {
    const delay = Math.random() * (this.simulatedDelay.max - this.simulatedDelay.min) + this.simulatedDelay.min;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Generate a mock order ID
   */
  _generateOrderId() {
    return `MOCK-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  /**
   * Generate a mock filing number
   */
  _generateFilingNumber(state, category) {
    const prefix = {
      business_formation: 'BF',
      deed_recording: 'DR',
      court_filing: 'CF',
      annual_report: 'AR',
      amendment: 'AM'
    }[category] || 'XX';
    
    return `${state}-${prefix}-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  async validateFiling(filing) {
    await this._simulateDelay();
    
    const errors = [];
    const { category, filingType, jurisdiction, data } = filing;
    const state = jurisdiction.state;
    
    // Get state-specific requirements
    const categoryReqs = STATE_REQUIREMENTS[category] || {};
    const stateReqs = categoryReqs[state] || categoryReqs.DEFAULT || {};
    const typeReqs = stateReqs[filingType] || stateReqs;
    
    // Check required fields
    if (typeReqs.requiredFields) {
      for (const field of typeReqs.requiredFields) {
        if (!data[field]) {
          errors.push({
            field,
            code: 'REQUIRED_FIELD',
            message: `${field} is required for ${category} in ${state}`
          });
        }
      }
    }
    
    // Check entity name suffix (for business formation)
    if (category === 'business_formation' && data.entityName && typeReqs.entityNameSuffix) {
      const hasValidSuffix = typeReqs.entityNameSuffix.some(suffix => 
        data.entityName.toUpperCase().includes(suffix.toUpperCase())
      );
      if (!hasValidSuffix) {
        errors.push({
          field: 'entityName',
          code: 'INVALID_SUFFIX',
          message: `Entity name must end with: ${typeReqs.entityNameSuffix.join(', ')}`
        });
      }
    }
    
    // Check registered agent (for business formation)
    if (category === 'business_formation' && typeReqs.registeredAgentRequired && !data.registeredAgent) {
      errors.push({
        field: 'registeredAgent',
        code: 'REQUIRED_FIELD',
        message: 'Registered agent is required in this state'
      });
    }
    
    // Validate address format if present
    if (data.address) {
      if (!data.address.street || !data.address.city || !data.address.state || !data.address.zip) {
        errors.push({
          field: 'address',
          code: 'INVALID_ADDRESS',
          message: 'Complete address required (street, city, state, zip)'
        });
      }
    }
    
    this.logger.debug('Validation complete', { 
      filingId: filing._id, 
      valid: errors.length === 0, 
      errorCount: errors.length 
    });
    
    return {
      valid: errors.length === 0,
      errors
    };
  }

  async submitFiling(filing) {
    await this._simulateDelay();
    
    const orderId = this._generateOrderId();
    
    // Simulate random rejection (10% chance) for realistic testing
    if (Math.random() < 0.1 && process.env.NODE_ENV !== 'production') {
      const rejectionTypes = Object.keys(REJECTION_SCENARIOS);
      const rejectionType = rejectionTypes[Math.floor(Math.random() * rejectionTypes.length)];
      const rejection = REJECTION_SCENARIOS[rejectionType];
      
      this.logger.info('Simulating rejection', { orderId, rejectionType });
      
      return {
        success: false,
        orderId,
        error: rejection.message,
        rejection: {
          code: rejection.code,
          message: rejection.message,
          field: rejection.field,
          suggestedFix: rejection.suggestedFix
        }
      };
    }
    
    // Track the filing for status simulation
    this.filingStates.set(orderId, {
      status: 'submitted',
      submittedAt: new Date(),
      progressStage: 0
    });
    
    this.logger.info('Filing submitted successfully', { orderId, filingId: filing._id });
    
    return {
      success: true,
      orderId,
      confirmationNumber: `CONF-${orderId.slice(-8)}`,
      trackingUrl: `https://mock-filing.example.com/track/${orderId}`,
      estimatedCompletion: this._getEstimatedCompletion(filing.options?.priority)
    };
  }

  async checkStatus(filing) {
    await this._simulateDelay();
    
    const orderId = filing.provider?.orderId;
    if (!orderId) {
      return {
        status: 'unknown',
        message: 'No order ID found'
      };
    }
    
    // Get or initialize filing state
    let state = this.filingStates.get(orderId);
    if (!state) {
      state = {
        status: 'submitted',
        submittedAt: new Date(),
        progressStage: 0
      };
      this.filingStates.set(orderId, state);
    }
    
    // Simulate progression through states based on time
    const elapsedMs = Date.now() - new Date(state.submittedAt).getTime();
    const stages = ['submitted', 'processing', 'accepted', 'recorded'];
    
    // Progress every 30 seconds in development
    const stageInterval = process.env.NODE_ENV === 'production' ? 86400000 : 30000; // 1 day vs 30s
    const currentStage = Math.min(
      Math.floor(elapsedMs / stageInterval),
      stages.length - 1
    );
    
    const newStatus = stages[currentStage];
    state.status = newStatus;
    state.progressStage = currentStage;
    
    const result = {
      status: newStatus,
      message: this._getStatusMessage(newStatus),
      metadata: {
        progressPercent: (currentStage / (stages.length - 1)) * 100,
        lastUpdated: new Date()
      }
    };
    
    // Add filing number when recorded
    if (newStatus === 'recorded') {
      result.filingNumber = this._generateFilingNumber(
        filing.jurisdiction.state,
        filing.category
      );
      result.recordedDate = new Date();
    }
    
    this.logger.debug('Status check', { orderId, status: newStatus });
    
    return result;
  }

  async cancelFiling(filing) {
    await this._simulateDelay();
    
    const orderId = filing.provider?.orderId;
    const state = this.filingStates.get(orderId);
    
    // Can only cancel if not yet processed
    if (state && ['submitted', 'processing'].includes(state.status)) {
      state.status = 'cancelled';
      this.filingStates.set(orderId, state);
      
      return {
        success: true,
        message: 'Filing cancelled successfully'
      };
    }
    
    return {
      success: false,
      error: 'Filing cannot be cancelled at this stage'
    };
  }

  async estimateFees(params) {
    await this._simulateDelay();
    
    const { category, filingType, state, expedited, pageCount = 1 } = params;
    
    let stateFee = 0;
    let expediteFee = 0;
    
    if (category === 'business_formation') {
      const stateFees = STATE_FEES.business_formation[state] || STATE_FEES.business_formation.DEFAULT;
      const typeKey = filingType?.includes('llc') ? 'llc' : 'corporation';
      stateFee = stateFees[typeKey] || 100;
      if (expedited) {
        expediteFee = stateFees.expedite || 50;
      }
    } else if (category === 'deed_recording') {
      const stateFees = STATE_FEES.deed_recording[state] || STATE_FEES.deed_recording.DEFAULT;
      stateFee = stateFees.base + (stateFees.perPage * pageCount);
    } else {
      stateFee = 50; // Default filing fee
    }
    
    // Service fee (our margin)
    const serviceFee = Math.max(stateFee * 0.15, 25); // 15% or minimum $25
    
    return {
      stateFee,
      serviceFee: Math.round(serviceFee * 100) / 100,
      expediteFee,
      totalFee: stateFee + serviceFee + expediteFee,
      currency: 'USD',
      breakdown: {
        stateFilingFee: stateFee,
        processingFee: serviceFee,
        expeditedProcessing: expediteFee
      }
    };
  }

  async getStateRequirements(category, state) {
    await this._simulateDelay();
    
    const categoryReqs = STATE_REQUIREMENTS[category] || {};
    const stateReqs = categoryReqs[state] || categoryReqs.DEFAULT || {};
    
    return {
      state,
      category,
      requirements: stateReqs,
      filingAuthority: this._getFilingAuthority(category, state),
      processingTime: this._getProcessingTime(state),
      notes: this._getStateNotes(category, state)
    };
  }

  _getEstimatedCompletion(priority) {
    const days = {
      standard: 7,
      rush: 3,
      '24hour': 1,
      same_day: 0
    }[priority] || 7;
    
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date;
  }

  _getStatusMessage(status) {
    const messages = {
      submitted: 'Filing received and queued for processing',
      processing: 'Filing is being reviewed by the state',
      accepted: 'Filing has been accepted, awaiting final recording',
      recorded: 'Filing has been officially recorded',
      cancelled: 'Filing has been cancelled'
    };
    return messages[status] || 'Status unknown';
  }

  _getFilingAuthority(category, state) {
    if (category === 'business_formation') {
      return `${state} Secretary of State`;
    } else if (category === 'deed_recording') {
      return `County Recorder's Office`;
    } else if (category === 'court_filing') {
      return `${state} Court System`;
    }
    return `${state} Filing Authority`;
  }

  _getProcessingTime(state) {
    const times = {
      DE: '1-3 business days',
      WY: '1-2 business days',
      NV: '1-2 business days',
      CA: '3-5 business days',
      TX: '2-4 business days',
      NY: '5-7 business days',
      FL: '2-3 business days'
    };
    return times[state] || '3-5 business days';
  }

  _getStateNotes(category, state) {
    const notes = [];
    
    if (category === 'business_formation') {
      if (state === 'CA') {
        notes.push('Statement of Information due within 90 days of formation');
        notes.push('$800 minimum annual franchise tax due April 15');
      } else if (state === 'DE') {
        notes.push('Annual franchise tax of $300 due March 1');
        notes.push('Registered agent must be located in Delaware');
      } else if (state === 'TX') {
        notes.push('Franchise tax report due May 15 annually');
        notes.push('No state income tax');
      }
    }
    
    return notes;
  }
}

export default MockFilingProvider;
