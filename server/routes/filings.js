/**
 * Filing Routes
 * 
 * REST API endpoints for government filing operations.
 * Follows LegalZoom patterns for filing workflow management.
 * 
 * IMPORTANT: Route order matters! Specific routes must come before parameterized routes.
 */

import express from 'express';
import { FilingService } from '../services/filing/index.js';
import { validateFilingData, getRequiredFields, STATE_VALIDATION_RULES, INTERNATIONAL_VALIDATION_RULES } from '../validators/filingValidator.js';
import Filing from '../models/Filing.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('FilingRoutes');

// =============================================================================
// Reference Data Endpoints (MUST come before /:id routes)
// =============================================================================

/**
 * GET /api/filings/categories
 * Get supported filing categories
 * Supports optional country query parameter for country-specific types
 */
router.get('/categories', (req, res) => {
  const { country = 'usa' } = req.query;
  
  // Base US categories
  const usCategories = [
    {
      id: 'business_formation',
      name: 'Business Formation',
      description: 'Form LLCs, corporations, and other business entities',
      types: [
        { id: 'llc_formation', name: 'LLC Formation', description: 'Limited Liability Company', fee: '$50-$500' },
        { id: 'corporation_formation', name: 'Corporation Formation', description: 'C-Corp or S-Corp', fee: '$100-$800' },
        { id: 'nonprofit_formation', name: 'Nonprofit Formation', description: '501(c)(3) organization', fee: '$50-$400' },
        { id: 'trust_registration', name: 'Trust Registration', description: 'Register a trust with the state', fee: '$75-$300' }
      ]
    },
    {
      id: 'deed_recording',
      name: 'Deed Recording',
      description: 'Record property deeds and transfers',
      types: [
        { id: 'warranty_deed', name: 'Warranty Deed', description: 'Full title guarantee' },
        { id: 'quit_claim_deed', name: 'Quit Claim Deed', description: 'No guarantee of title' },
        { id: 'grant_deed', name: 'Grant Deed', description: 'Limited warranty (CA)' },
        { id: 'tod_deed', name: 'Transfer on Death Deed', description: 'Avoid probate for property' }
      ]
    },
    {
      id: 'annual_report',
      name: 'Annual Reports',
      description: 'File annual reports and maintain compliance',
      types: [
        { id: 'annual_report', name: 'Annual Report', description: 'Yearly compliance filing' },
        { id: 'statement_of_information', name: 'Statement of Information', description: 'CA specific filing' }
      ]
    },
    {
      id: 'amendment',
      name: 'Amendments',
      description: 'File amendments to existing filings',
      types: [
        { id: 'name_change', name: 'Name Change', description: 'Change entity name' },
        { id: 'registered_agent_change', name: 'Registered Agent Change', description: 'Update registered agent' },
        { id: 'address_change', name: 'Address Change', description: 'Update business address' }
      ]
    },
    {
      id: 'insurance_policy_filing',
      name: 'Insurance Policy Filing',
      description: 'File life insurance policy documentation',
      types: [
        { id: 'life_insurance_policy', name: 'Life Insurance Policy', description: 'Register policy for estate planning' }
      ]
    }
  ];

  // UK-specific categories
  const ukCategories = [
    {
      id: 'business_formation',
      name: 'Company Formation',
      description: 'Register companies at Companies House',
      types: [
        { id: 'ltd_formation', name: 'Private Limited Company (Ltd)', description: 'Standard UK company', fee: '£12' },
        { id: 'plc_formation', name: 'Public Limited Company (PLC)', description: 'For public trading', fee: '£40' },
        { id: 'llp_formation', name: 'Limited Liability Partnership', description: 'Partnership with limited liability', fee: '£12' },
        { id: 'cic_formation', name: 'Community Interest Company', description: 'Social enterprise', fee: '£27' }
      ]
    },
    {
      id: 'annual_report',
      name: 'Annual Filings',
      description: 'Maintain company compliance with Companies House',
      types: [
        { id: 'confirmation_statement', name: 'Confirmation Statement', description: 'Annual review of company details', fee: '£13' },
        { id: 'annual_accounts', name: 'Annual Accounts', description: 'File company accounts', fee: 'Free' }
      ]
    },
    {
      id: 'property_registration',
      name: 'Property Registration',
      description: 'Register property with HM Land Registry',
      types: [
        { id: 'land_registration', name: 'Land Registration', description: 'Register property ownership' },
        { id: 'transfer_of_title', name: 'Transfer of Title', description: 'Transfer property ownership' }
      ]
    }
  ];

  // German categories
  const germanCategories = [
    {
      id: 'business_formation',
      name: 'Unternehmensgruendung',
      description: 'Register companies in the Handelsregister',
      types: [
        { id: 'gmbh_formation', name: 'GmbH', description: 'Gesellschaft mit beschränkter Haftung', fee: '€150+' },
        { id: 'ug_formation', name: 'UG (haftungsbeschränkt)', description: 'Mini-GmbH, €1 min capital', fee: '€125+' },
        { id: 'ag_formation', name: 'AG', description: 'Aktiengesellschaft', fee: '€450+' },
        { id: 'ohg_formation', name: 'OHG', description: 'Offene Handelsgesellschaft', fee: '€100+' }
      ]
    },
    {
      id: 'annual_report',
      name: 'Jahresabschluss',
      description: 'Annual accounts and compliance filings',
      types: [
        { id: 'jahresabschluss', name: 'Jahresabschluss', description: 'Annual financial statements' },
        { id: 'gesellschafterliste', name: 'Gesellschafterliste', description: 'Shareholder list update' }
      ]
    }
  ];

  // French categories
  const frenchCategories = [
    {
      id: 'business_formation',
      name: 'Création d\'entreprise',
      description: 'Immatriculation au Registre du Commerce',
      types: [
        { id: 'sarl_formation', name: 'SARL', description: 'Société à responsabilité limitée', fee: '€150+' },
        { id: 'sas_formation', name: 'SAS', description: 'Société par actions simplifiée', fee: '€200+' },
        { id: 'eurl_formation', name: 'EURL', description: 'Entreprise unipersonnelle', fee: '€150+' },
        { id: 'sa_formation', name: 'SA', description: 'Société anonyme', fee: '€350+' }
      ]
    }
  ];

  // Singapore categories
  const singaporeCategories = [
    {
      id: 'business_formation',
      name: 'Company Registration',
      description: 'Register with ACRA',
      types: [
        { id: 'pte_ltd_formation', name: 'Private Limited (Pte Ltd)', description: 'Standard Singapore company', fee: 'S$315' },
        { id: 'llp_formation', name: 'Limited Liability Partnership', description: 'Partnership structure', fee: 'S$165' },
        { id: 'branch_registration', name: 'Branch Office', description: 'Foreign company branch', fee: 'S$315' }
      ]
    },
    {
      id: 'annual_report',
      name: 'Annual Returns',
      description: 'File annual returns with ACRA',
      types: [
        { id: 'annual_return', name: 'Annual Return', description: 'Yearly compliance filing', fee: 'S$60' },
        { id: 'agm_filing', name: 'AGM Minutes', description: 'File AGM minutes' }
      ]
    }
  ];

  // UAE categories
  const uaeCategories = [
    {
      id: 'business_formation',
      name: 'Company Formation',
      description: 'Register in UAE Free Zones or Mainland',
      types: [
        { id: 'freezone_llc', name: 'Free Zone Company', description: '100% foreign ownership', fee: 'Varies' },
        { id: 'mainland_llc', name: 'Mainland LLC', description: 'Onshore UAE company', fee: 'AED 15,000+' },
        { id: 'difc_company', name: 'DIFC Company', description: 'Dubai financial centre', fee: 'USD 8,000+' },
        { id: 'adgm_company', name: 'ADGM Company', description: 'Abu Dhabi financial centre', fee: 'USD 6,000+' }
      ]
    },
    {
      id: 'visa_services',
      name: 'Visa Services',
      description: 'Corporate visa packages',
      types: [
        { id: 'investor_visa', name: 'Investor Visa', description: 'Business owner visa' },
        { id: 'employee_visa', name: 'Employee Visa', description: 'Work permit visa' }
      ]
    }
  ];

  // Cayman/BVI offshore categories
  const offshoreCategories = [
    {
      id: 'business_formation',
      name: 'Offshore Company Formation',
      description: 'Register international business companies',
      types: [
        { id: 'exempt_company', name: 'Exempted Company', description: 'Standard offshore company', fee: 'USD 1,000+' },
        { id: 'llc_formation', name: 'LLC', description: 'Limited Liability Company', fee: 'USD 1,500+' },
        { id: 'exempt_lp', name: 'Exempted Limited Partnership', description: 'Partnership structure', fee: 'USD 1,200+' }
      ]
    },
    {
      id: 'annual_report',
      name: 'Annual Compliance',
      description: 'Maintain good standing',
      types: [
        { id: 'annual_return', name: 'Annual Return', description: 'Yearly filing' },
        { id: 'registered_office', name: 'Registered Office Services', description: 'Maintain registered address' }
      ]
    }
  ];

  // Select categories based on country
  const categoryMap = {
    usa: usCategories,
    gbr: ukCategories,
    deu: germanCategories,
    fra: frenchCategories,
    sgp: singaporeCategories,
    are: uaeCategories,
    cym: offshoreCategories,
    vgb: offshoreCategories,
    hkg: singaporeCategories // Similar structure
  };

  const categories = categoryMap[country.toLowerCase()] || usCategories;

  res.json({
    success: true,
    country,
    categories
  });
});

/**
 * GET /api/filings/supported-states
 * Get list of supported states
 */
router.get('/supported-states', async (req, res) => {
  try {
    const provider = FilingService.getProvider('mock');
    const states = provider.getSupportedStates();

    res.json({
      success: true,
      states,
      count: states.length
    });
  } catch (error) {
    logger.error('Error getting supported states', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/filings/stats
 * Get filing statistics for user
 */
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || '000000000000000000000000';
    const stats = await FilingService.getFilingStats(userId);

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    logger.error('Error getting filing stats', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/filings/estimate-fees
 * Estimate fees for a filing
 */
router.post('/estimate-fees', async (req, res) => {
  try {
    const { category, filingType, state, expedited, pageCount } = req.body;

    if (!category || !state) {
      return res.status(400).json({ error: 'category and state are required' });
    }

    const estimate = await FilingService.estimateFees({
      category,
      filingType,
      state,
      expedited,
      pageCount
    });

    res.json({
      success: true,
      ...estimate
    });
  } catch (error) {
    logger.error('Error estimating fees', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/filings/validate-data
 * Validate filing data without creating a filing
 */
router.post('/validate-data', async (req, res) => {
  try {
    const { category, filingType, state, data } = req.body;

    if (!category || !filingType || !state || !data) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        required: ['category', 'filingType', 'state', 'data']
      });
    }

    const result = validateFilingData(category, filingType, state, data);

    res.json({
      success: result.valid,
      valid: result.valid,
      errors: result.errors,
      warnings: result.warnings,
      normalizedData: result.normalizedData
    });
  } catch (error) {
    logger.error('Error validating data', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/filings/requirements/:category/:state
 * Get state-specific filing requirements
 */
router.get('/requirements/:category/:state', async (req, res) => {
  try {
    const { category, state } = req.params;
    const requirements = await FilingService.getStateRequirements(category, state);

    res.json({
      success: true,
      ...requirements
    });
  } catch (error) {
    logger.error('Error getting requirements', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/filings/required-fields/:category/:filingType/:state
 * Get list of required fields for a filing type
 */
router.get('/required-fields/:category/:filingType/:state', (req, res) => {
  const { category, filingType, state } = req.params;
  const fields = getRequiredFields(category, filingType, state);

  res.json({
    success: true,
    category,
    filingType,
    state,
    requiredFields: fields
  });
});

/**
 * GET /api/filings/state-rules/:state
 * Get all filing rules for a state
 */
router.get('/state-rules/:state', (req, res) => {
  const { state } = req.params;
  const rules = STATE_VALIDATION_RULES[state] || {};

  res.json({
    success: true,
    state,
    rules,
    hasSpecificRules: Object.keys(rules).length > 0
  });
});

/**
 * POST /api/filings/webhooks/:provider
 * Handle webhooks from filing providers
 */
router.post('/webhooks/:provider', async (req, res) => {
  try {
    const { provider } = req.params;
    
    logger.info('Webhook received', { provider, body: req.body });

    const filing = await FilingService.handleWebhook(provider, req.body, req.headers);

    if (filing) {
      logger.info('Webhook processed', { filingId: filing._id, status: filing.status });
    }

    res.status(200).json({ received: true });
  } catch (error) {
    logger.error('Webhook processing error', { error: error.message });
    res.status(200).json({ received: true, error: error.message });
  }
});

// =============================================================================
// Filing CRUD Operations
// =============================================================================

/**
 * POST /api/filings
 * Create a new filing
 */
router.post('/', async (req, res) => {
  try {
    const {
      category,
      filingType,
      jurisdiction,
      data,
      documents,
      options,
      linkedEntities
    } = req.body;

    if (!category || !filingType || !jurisdiction?.state) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['category', 'filingType', 'jurisdiction.state']
      });
    }

    const userId = req.user?.id || req.body.userId || '000000000000000000000000';

    const filing = await FilingService.createFiling({
      userId,
      category,
      filingType,
      jurisdiction,
      data: data || {},
      documents: documents || [],
      options: options || {},
      linkedEntities: linkedEntities || {}
    });

    logger.info('Filing created via API', { filingId: filing._id, category });

    res.status(201).json({
      success: true,
      filing: formatFilingResponse(filing)
    });
  } catch (error) {
    logger.error('Error creating filing', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/filings
 * List user's filings with optional filters
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || '000000000000000000000000';
    const { status, category, state, limit } = req.query;

    const filings = await FilingService.getUserFilings(userId, {
      status,
      category,
      state,
      limit: parseInt(limit) || 50
    });

    res.json({
      success: true,
      count: filings.length,
      filings: filings.map(formatFilingResponse)
    });
  } catch (error) {
    logger.error('Error listing filings', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

// =============================================================================
// Parameterized /:id Routes (MUST come after specific routes)
// =============================================================================

/**
 * GET /api/filings/:id
 * Get a specific filing by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    const filing = await FilingService.getFilingById(req.params.id, userId);

    if (!filing) {
      return res.status(404).json({ error: 'Filing not found' });
    }

    res.json({
      success: true,
      filing: formatFilingResponse(filing, true)
    });
  } catch (error) {
    logger.error('Error getting filing', { filingId: req.params.id, error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * PATCH /api/filings/:id
 * Update filing data (only for draft/correction_needed status)
 */
router.patch('/:id', async (req, res) => {
  try {
    const { data } = req.body;

    if (!data || Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'No data provided for update' });
    }

    const filing = await FilingService.updateFilingData(req.params.id, data);

    res.json({
      success: true,
      filing: formatFilingResponse(filing)
    });
  } catch (error) {
    logger.error('Error updating filing', { filingId: req.params.id, error: error.message });
    res.status(error.message.includes('Cannot update') ? 400 : 500).json({ 
      error: error.message 
    });
  }
});

/**
 * DELETE /api/filings/:id
 * Cancel/delete a filing
 */
router.delete('/:id', async (req, res) => {
  try {
    const filing = await FilingService.cancelFiling(req.params.id);

    res.json({
      success: true,
      message: 'Filing cancelled',
      filing: formatFilingResponse(filing)
    });
  } catch (error) {
    logger.error('Error cancelling filing', { filingId: req.params.id, error: error.message });
    res.status(error.message.includes('Cannot cancel') ? 400 : 500).json({ 
      error: error.message 
    });
  }
});

/**
 * POST /api/filings/:id/validate
 * Validate filing data
 */
router.post('/:id/validate', async (req, res) => {
  try {
    const result = await FilingService.validateFiling(req.params.id);

    res.json({
      success: result.valid,
      valid: result.valid,
      errors: result.errors,
      filing: formatFilingResponse(result.filing)
    });
  } catch (error) {
    logger.error('Error validating filing', { filingId: req.params.id, error: error.message });
    res.status(error.message.includes('Cannot validate') ? 400 : 500).json({ 
      error: error.message 
    });
  }
});

/**
 * POST /api/filings/:id/queue
 * Queue validated filing for submission
 */
router.post('/:id/queue', async (req, res) => {
  try {
    const filing = await FilingService.queueFiling(req.params.id);

    res.json({
      success: true,
      message: 'Filing queued for submission',
      filing: formatFilingResponse(filing)
    });
  } catch (error) {
    logger.error('Error queuing filing', { filingId: req.params.id, error: error.message });
    res.status(error.message.includes('Payment required') ? 402 : 
               error.message.includes('Cannot queue') ? 400 : 500).json({ 
      error: error.message 
    });
  }
});

/**
 * GET /api/filings/:id/status
 * Check and update filing status
 */
router.get('/:id/status', async (req, res) => {
  try {
    const filing = await FilingService.checkFilingStatus(req.params.id);

    res.json({
      success: true,
      status: filing.status,
      displayStatus: filing.displayStatus,
      provider: {
        orderId: filing.provider?.orderId,
        trackingUrl: filing.provider?.trackingUrl,
        lastChecked: filing.provider?.lastCheckedAt
      },
      result: filing.result,
      filing: formatFilingResponse(filing)
    });
  } catch (error) {
    logger.error('Error checking filing status', { filingId: req.params.id, error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/filings/:id/events
 * Get filing event history
 */
router.get('/:id/events', async (req, res) => {
  try {
    const filing = await Filing.findById(req.params.id).select('events status');
    
    if (!filing) {
      return res.status(404).json({ error: 'Filing not found' });
    }

    res.json({
      success: true,
      status: filing.status,
      events: filing.events.map(e => ({
        type: e.type,
        message: e.message,
        timestamp: e.timestamp,
        actor: e.actor
      }))
    });
  } catch (error) {
    logger.error('Error getting filing events', { filingId: req.params.id, error: error.message });
    res.status(500).json({ error: error.message });
  }
});

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Format filing for API response
 */
function formatFilingResponse(filing, includeDetails = false) {
  const response = {
    id: filing._id,
    category: filing.category,
    filingType: filing.filingType,
    status: filing.status,
    displayStatus: filing.displayStatus,
    jurisdiction: filing.jurisdiction,
    fees: {
      total: filing.fees.totalFee,
      paymentStatus: filing.fees.paymentStatus
    },
    options: filing.options,
    createdAt: filing.createdAt,
    updatedAt: filing.updatedAt
  };

  if (includeDetails) {
    response.data = filing.data;
    response.documents = filing.documents;
    response.provider = {
      name: filing.provider.name,
      orderId: filing.provider.orderId,
      confirmationNumber: filing.provider.confirmationNumber,
      trackingUrl: filing.provider.trackingUrl,
      submittedAt: filing.provider.submittedAt
    };
    response.result = filing.result;
    response.rejections = filing.rejections;
    response.linkedEntities = filing.linkedEntities;
    response.fees = filing.fees;
  }

  return response;
}

export default router;
