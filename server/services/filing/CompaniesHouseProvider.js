/**
 * Companies House Filing Provider (UK)
 * 
 * Integration with UK Companies House API for:
 * - Ltd Company Formation
 * - LLP Formation
 * - Annual Confirmation Statements
 * - Company Changes/Amendments
 * 
 * API Documentation: https://developer.company-information.service.gov.uk/
 * 
 * Note: Companies House API is free but requires registration
 */

import BaseFilingProvider from './BaseFilingProvider.js';
import crypto from 'crypto';

// UK Company Types
const COMPANY_TYPES = {
  ltd: 'private-limited-shares',
  plc: 'plc',
  llp: 'llp',
  cic: 'private-limited-guarant-nsc'
};

// Companies House fees (GBP)
const FILING_FEES = {
  incorporation_web: 12,      // Web filing
  incorporation_same_day: 100, // Same day service
  confirmation_statement: 13,  // Annual confirmation
  change_of_name: 10,
  change_of_address: 0,       // Free
  change_of_directors: 0      // Free
};

class CompaniesHouseProvider extends BaseFilingProvider {
  constructor() {
    super('companies_house');
    this.apiBaseUrl = process.env.COMPANIES_HOUSE_API_URL || 'https://api.company-information.service.gov.uk';
    this.apiKey = process.env.COMPANIES_HOUSE_API_KEY;
    this.filingApiUrl = process.env.COMPANIES_HOUSE_FILING_API || 'https://api.companieshouse.gov.uk/transactions';
  }

  getDisplayName() {
    return 'Companies House (UK)';
  }

  getSupportedCategories() {
    return ['business_formation', 'annual_report', 'amendment'];
  }

  getSupportedStates() {
    // UK regions (using codes like US states for consistency)
    return ['ENG', 'WAL', 'SCT', 'NIR'];
  }

  /**
   * Validate UK company formation data
   */
  async validateFiling(filing) {
    const errors = [];
    const data = filing.data;

    // Company name validation
    if (!data.companyName) {
      errors.push({ field: 'companyName', message: 'Company name is required' });
    } else {
      // Check name ending
      const validEndings = ['LIMITED', 'LTD', 'PLC', 'LLP', 'CIC'];
      const upperName = data.companyName.toUpperCase();
      const hasValidEnding = validEndings.some(e => upperName.endsWith(e));
      
      if (!hasValidEnding) {
        errors.push({ 
          field: 'companyName', 
          message: 'Company name must end with Limited, Ltd, PLC, LLP, or CIC' 
        });
      }

      // Check for sensitive words
      const sensitiveWords = ['royal', 'king', 'queen', 'prince', 'bank', 'insurance', 'trust'];
      const containsSensitive = sensitiveWords.some(w => upperName.includes(w.toUpperCase()));
      if (containsSensitive) {
        errors.push({ 
          field: 'companyName', 
          message: 'Company name contains sensitive words that may require approval' 
        });
      }
    }

    // Registered office validation
    if (!data.registeredOffice) {
      errors.push({ field: 'registeredOffice', message: 'Registered office address is required' });
    } else {
      // Must be UK address
      if (!data.registeredOffice.postcode?.match(/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i)) {
        errors.push({ field: 'registeredOffice.postcode', message: 'Invalid UK postcode' });
      }
    }

    // Directors validation
    if (!data.directors || data.directors.length === 0) {
      errors.push({ field: 'directors', message: 'At least one director is required' });
    } else {
      data.directors.forEach((director, idx) => {
        if (!director.firstName) {
          errors.push({ field: `directors[${idx}].firstName`, message: 'Director first name is required' });
        }
        if (!director.lastName) {
          errors.push({ field: `directors[${idx}].lastName`, message: 'Director last name is required' });
        }
        if (!director.nationality) {
          errors.push({ field: `directors[${idx}].nationality`, message: 'Director nationality is required' });
        }
        if (!director.occupation) {
          errors.push({ field: `directors[${idx}].occupation`, message: 'Director occupation is required' });
        }
        if (!director.consentToAct) {
          errors.push({ field: `directors[${idx}].consentToAct`, message: 'Director must consent to act' });
        }
      });
    }

    // Shareholders validation
    if (!data.shareholders || data.shareholders.length === 0) {
      errors.push({ field: 'shareholders', message: 'At least one shareholder is required' });
    }

    // Statement of Capital validation
    if (!data.statementOfCapital) {
      errors.push({ field: 'statementOfCapital', message: 'Statement of capital is required' });
    } else {
      if (!data.statementOfCapital.totalShares || data.statementOfCapital.totalShares < 1) {
        errors.push({ field: 'statementOfCapital.totalShares', message: 'Must have at least 1 share' });
      }
    }

    // SIC codes validation
    if (!data.sicCodes || data.sicCodes.length === 0) {
      errors.push({ field: 'sicCodes', message: 'At least one SIC code is required' });
    } else {
      data.sicCodes.forEach((code, idx) => {
        if (!/^\d{5}$/.test(code)) {
          errors.push({ field: `sicCodes[${idx}]`, message: 'SIC code must be 5 digits' });
        }
      });
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Submit filing to Companies House
   */
  async submitFiling(filing) {
    this.logger.info('Submitting filing to Companies House', { 
      filingId: filing._id, 
      type: filing.filingType 
    });

    if (!this.apiKey) {
      const isProduction = process.env.NODE_ENV === 'production';
      if (isProduction) {
        return {
          success: false,
          error: 'Companies House API key not configured'
        };
      }
      this.logger.warn('Companies House API key not configured, using mock submission');
      return this.mockSubmission(filing);
    }

    try {
      // Step 1: Create transaction
      const transaction = await this.createTransaction(filing);
      
      // Step 2: Add incorporation data
      await this.addIncorporationData(transaction.id, filing);
      
      // Step 3: Submit transaction
      const result = await this.submitTransaction(transaction.id);

      return {
        success: true,
        orderId: transaction.id,
        confirmationNumber: result.companyNumber || result.submissionId,
        trackingUrl: `https://beta.companieshouse.gov.uk/company/${result.companyNumber}`,
        estimatedCompletion: this.getEstimatedCompletion(filing.options?.priority)
      };
    } catch (error) {
      this.logger.error('Companies House submission error', { error: error.message });
      
      if (error.rejection) {
        return {
          success: false,
          rejection: error.rejection
        };
      }
      
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Create transaction at Companies House
   */
  async createTransaction(filing) {
    const response = await this.apiRequest({
      method: 'POST',
      endpoint: '/transactions',
      body: {
        company_name: filing.data.companyName,
        company_type: COMPANY_TYPES[filing.filingType?.replace('_formation', '')] || 'private-limited-shares',
        reference: filing._id.toString()
      }
    });

    return response;
  }

  /**
   * Add incorporation data to transaction
   */
  async addIncorporationData(transactionId, filing) {
    const data = filing.data;

    // Transform to Companies House format
    const incorporationData = {
      presenter: {
        name: data.directors?.[0] ? `${data.directors[0].firstName} ${data.directors[0].lastName}` : 'Heir Platform',
        email: data.directors?.[0]?.email || 'filings@heir.es'
      },
      registered_office_address: {
        address_line_1: data.registeredOffice?.addressLine1,
        address_line_2: data.registeredOffice?.addressLine2,
        locality: data.registeredOffice?.city,
        region: data.registeredOffice?.county,
        postal_code: data.registeredOffice?.postcode,
        country: 'United Kingdom'
      },
      officers: data.directors?.map(d => ({
        officer_role: 'director',
        appointed_on: new Date().toISOString().split('T')[0],
        name: `${d.firstName} ${d.lastName}`,
        nationality: d.nationality,
        occupation: d.occupation,
        date_of_birth: d.dateOfBirth ? {
          month: new Date(d.dateOfBirth).getMonth() + 1,
          year: new Date(d.dateOfBirth).getFullYear()
        } : undefined,
        service_address: d.serviceAddress ? {
          address_line_1: d.serviceAddress.addressLine1,
          locality: d.serviceAddress.city,
          postal_code: d.serviceAddress.postcode,
          country: d.serviceAddress.country || 'United Kingdom'
        } : undefined
      })),
      statement_of_capital: {
        currency: data.statementOfCapital?.currency || 'GBP',
        total_number_of_shares: data.statementOfCapital?.totalShares,
        total_aggregate_nominal_value: data.statementOfCapital?.totalAggregate,
        share_classes: data.statementOfCapital?.shareClasses?.map(sc => ({
          class_of_shares: sc.className || 'Ordinary',
          number_of_shares: sc.totalShares,
          aggregate_nominal_value: sc.totalShares * (sc.nominalValue || 1),
          prescribed_particulars: sc.prescribedParticulars || 'Each share gives the holder one vote.'
        }))
      },
      sic_codes: data.sicCodes,
      articles: {
        articles_adopted: data.articlesType === 'model' ? 'model-articles-default' : 'bespoke-articles'
      },
      shareholders: data.shareholders?.map(s => ({
        name: s.name,
        address: {
          address_line_1: s.address?.addressLine1,
          locality: s.address?.city,
          postal_code: s.address?.postcode,
          country: s.address?.country || 'United Kingdom'
        },
        shares: [{
          share_class: s.shareClass || 'Ordinary',
          number_of_shares: s.sharesHeld,
          amount_paid: s.amountPaid,
          amount_unpaid: s.amountUnpaid || 0
        }]
      }))
    };

    await this.apiRequest({
      method: 'POST',
      endpoint: `/transactions/${transactionId}/incorporation`,
      body: incorporationData
    });
  }

  /**
   * Submit transaction for processing
   */
  async submitTransaction(transactionId) {
    const response = await this.apiRequest({
      method: 'POST',
      endpoint: `/transactions/${transactionId}/submit`
    });

    return response;
  }

  /**
   * Check filing status
   */
  async checkStatus(filing) {
    const orderId = filing.provider?.orderId;
    
    if (!orderId) {
      return { status: 'unknown', message: 'No transaction ID available' };
    }

    if (!this.apiKey) {
      const isProduction = process.env.NODE_ENV === 'production';
      if (isProduction) {
        return { 
          status: 'unknown', 
          message: 'Companies House API key not configured' 
        };
      }
      return this.mockStatusCheck(filing);
    }

    try {
      const response = await this.apiRequest({
        method: 'GET',
        endpoint: `/transactions/${orderId}`
      });

      const status = this.mapCHStatus(response.status);
      
      // If completed, get company number
      let companyNumber = null;
      if (status === 'recorded' && response.links?.resource) {
        const companyData = await this.apiRequest({
          method: 'GET',
          endpoint: response.links.resource
        });
        companyNumber = companyData.company_number;
      }

      return {
        status,
        message: response.status_description,
        filingNumber: companyNumber,
        recordedDate: response.created_at,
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
      return { success: true };
    }

    // Check if filing can be cancelled
    if (['submitted', 'processing', 'accepted', 'recorded'].includes(filing.status)) {
      return {
        success: false,
        error: 'Filing cannot be cancelled after submission'
      };
    }

    if (!this.apiKey) {
      const isProduction = process.env.NODE_ENV === 'production';
      if (isProduction) {
        return { 
          success: false, 
          error: 'Companies House API key not configured' 
        };
      }
      return { success: true };
    }

    try {
      await this.apiRequest({
        method: 'DELETE',
        endpoint: `/transactions/${orderId}`
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Estimate fees
   */
  async estimateFees(params) {
    const { filingType, expedited } = params;

    let stateFee = 0;
    let serviceFee = 49; // Heir service fee in GBP

    // Government fees
    if (filingType?.includes('ltd') || filingType?.includes('plc') || filingType?.includes('llp')) {
      stateFee = expedited ? FILING_FEES.incorporation_same_day : FILING_FEES.incorporation_web;
    } else if (filingType?.includes('confirmation')) {
      stateFee = FILING_FEES.confirmation_statement;
    } else if (filingType?.includes('name_change')) {
      stateFee = FILING_FEES.change_of_name;
    }

    return {
      stateFee,
      serviceFee,
      expediteFee: 0,
      totalFee: stateFee + serviceFee,
      currency: 'GBP',
      processingTime: expedited ? 'Same day' : '24-48 hours',
      breakdown: {
        'Companies House Fee': stateFee,
        'Heir Service Fee': serviceFee
      }
    };
  }

  /**
   * Get UK-specific requirements
   */
  async getStateRequirements(category, region) {
    return {
      region,
      category,
      filingFee: FILING_FEES.incorporation_web,
      processingTime: '24-48 hours',
      requiredDocuments: [
        'Memorandum of association',
        'Articles of association (if bespoke)',
        'Statement of capital and initial shareholdings',
        'Statement of compliance'
      ],
      postFormationRequirements: [
        {
          name: 'Confirmation Statement',
          deadline: 'Within 14 days of review date, annually',
          description: 'Confirm company details are up to date',
          estimatedCost: '£13'
        },
        {
          name: 'Annual Accounts',
          deadline: '9 months after financial year end',
          description: 'File company accounts at Companies House',
          estimatedCost: 'Free to file'
        },
        {
          name: 'Corporation Tax Return',
          deadline: '12 months after accounting period',
          description: 'File tax return with HMRC',
          estimatedCost: 'N/A'
        },
        {
          name: 'PSC Register',
          deadline: 'Ongoing',
          description: 'Maintain register of Persons with Significant Control',
          estimatedCost: 'Free'
        }
      ],
      warnings: [
        'Directors must be at least 16 years old',
        'At least one director must be a natural person',
        'Registered office must be able to receive post'
      ]
    };
  }

  /**
   * Map Companies House status to our status
   */
  mapCHStatus(chStatus) {
    const statusMap = {
      open: 'queued',
      closed: 'submitted',
      pending: 'processing',
      accepted: 'accepted',
      registered: 'recorded',
      rejected: 'correction_needed',
      cancelled: 'cancelled'
    };
    return statusMap[chStatus?.toLowerCase()] || 'processing';
  }

  /**
   * Get estimated completion time
   */
  getEstimatedCompletion(priority) {
    const now = new Date();
    if (priority === 'same_day') {
      return now.toISOString();
    }
    // Standard is 24-48 hours
    now.setDate(now.getDate() + 2);
    return now.toISOString();
  }

  /**
   * Mock submission for development
   */
  mockSubmission(filing) {
    const orderId = `CH-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const companyNumber = `${Math.floor(10000000 + Math.random() * 90000000)}`;
    
    return {
      success: true,
      orderId,
      confirmationNumber: companyNumber,
      trackingUrl: `https://beta.companieshouse.gov.uk/company/${companyNumber}`,
      estimatedCompletion: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
    };
  }

  /**
   * Mock status check
   */
  mockStatusCheck(filing) {
    return {
      status: 'recorded',
      message: 'Company successfully registered',
      filingNumber: filing.provider?.confirmationNumber,
      metadata: {
        lastUpdated: new Date().toISOString()
      }
    };
  }

  /**
   * Make authenticated API request
   */
  async apiRequest({ method, endpoint, body, headers = {} }) {
    const url = endpoint.startsWith('http') ? endpoint : `${this.apiBaseUrl}${endpoint}`;
    
    // Companies House uses HTTP Basic Auth with API key as username
    const auth = Buffer.from(`${this.apiKey}:`).toString('base64');

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${auth}`,
        ...headers
      },
      body: body ? JSON.stringify(body) : undefined
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(errorData.message || `API request failed: ${response.status}`);
      if (errorData.errors) {
        error.rejection = {
          code: 'VALIDATION_ERROR',
          message: errorData.errors.map(e => e.error).join(', '),
          errors: errorData.errors
        };
      }
      throw error;
    }

    return response.json();
  }
}

export default CompaniesHouseProvider;
