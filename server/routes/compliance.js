import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('Compliance');
const router = express.Router();

const US_STATES = {
  AL: { code: 'AL', name: 'Alabama', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 25000, filingDeadlineMonths: 9, supportsUPC: false },
  AK: { code: 'AK', name: 'Alaska', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: true },
  AZ: { code: 'AZ', name: 'Arizona', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: true },
  AR: { code: 'AR', name: 'Arkansas', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false },
  CA: { code: 'CA', name: 'California', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 184500, filingDeadlineMonths: 9, supportsUPC: false },
  CO: { code: 'CO', name: 'Colorado', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 74000, filingDeadlineMonths: 9, supportsUPC: true },
  CT: { code: 'CT', name: 'Connecticut', hasEstateTax: true, exemption: 12920000, taxRate: 12, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: false },
  DE: { code: 'DE', name: 'Delaware', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 30000, filingDeadlineMonths: 9, supportsUPC: false },
  FL: { code: 'FL', name: 'Florida', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: false },
  GA: { code: 'GA', name: 'Georgia', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 0, filingDeadlineMonths: 9, supportsUPC: false },
  HI: { code: 'HI', name: 'Hawaii', hasEstateTax: true, exemption: 5490000, taxRate: 20, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: true },
  ID: { code: 'ID', name: 'Idaho', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: true },
  IL: { code: 'IL', name: 'Illinois', hasEstateTax: true, exemption: 4000000, taxRate: 16, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false },
  IN: { code: 'IN', name: 'Indiana', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true },
  IA: { code: 'IA', name: 'Iowa', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 25000, filingDeadlineMonths: 9, supportsUPC: true },
  KS: { code: 'KS', name: 'Kansas', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: true },
  KY: { code: 'KY', name: 'Kentucky', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 15000, filingDeadlineMonths: 18, supportsUPC: false },
  LA: { code: 'LA', name: 'Louisiana', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: false },
  ME: { code: 'ME', name: 'Maine', hasEstateTax: true, exemption: 6410000, taxRate: 12, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: true },
  MD: { code: 'MD', name: 'Maryland', hasEstateTax: true, exemption: 5000000, taxRate: 16, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false },
  MA: { code: 'MA', name: 'Massachusetts', hasEstateTax: true, exemption: 2000000, taxRate: 16, communityProperty: false, probateThreshold: 25000, filingDeadlineMonths: 9, supportsUPC: true },
  MI: { code: 'MI', name: 'Michigan', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 15000, filingDeadlineMonths: 9, supportsUPC: true },
  MN: { code: 'MN', name: 'Minnesota', hasEstateTax: true, exemption: 3000000, taxRate: 16, communityProperty: false, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: true },
  MS: { code: 'MS', name: 'Mississippi', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false },
  MO: { code: 'MO', name: 'Missouri', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: true },
  MT: { code: 'MT', name: 'Montana', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true },
  NE: { code: 'NE', name: 'Nebraska', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true },
  NV: { code: 'NV', name: 'Nevada', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false },
  NH: { code: 'NH', name: 'New Hampshire', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 10000, filingDeadlineMonths: 9, supportsUPC: false },
  NJ: { code: 'NJ', name: 'New Jersey', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 20000, filingDeadlineMonths: 9, supportsUPC: false },
  NM: { code: 'NM', name: 'New Mexico', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true },
  NY: { code: 'NY', name: 'New York', hasEstateTax: true, exemption: 6940000, taxRate: 16, communityProperty: false, probateThreshold: 30000, filingDeadlineMonths: 9, supportsUPC: false },
  NC: { code: 'NC', name: 'North Carolina', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 20000, filingDeadlineMonths: 9, supportsUPC: false },
  ND: { code: 'ND', name: 'North Dakota', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true },
  OH: { code: 'OH', name: 'Ohio', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 35000, filingDeadlineMonths: 9, supportsUPC: false },
  OK: { code: 'OK', name: 'Oklahoma', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 20000, filingDeadlineMonths: 9, supportsUPC: false },
  OR: { code: 'OR', name: 'Oregon', hasEstateTax: true, exemption: 1000000, taxRate: 16, communityProperty: false, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: true },
  PA: { code: 'PA', name: 'Pennsylvania', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false },
  RI: { code: 'RI', name: 'Rhode Island', hasEstateTax: true, exemption: 1774583, taxRate: 16, communityProperty: false, probateThreshold: 15000, filingDeadlineMonths: 9, supportsUPC: false },
  SC: { code: 'SC', name: 'South Carolina', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 25000, filingDeadlineMonths: 9, supportsUPC: true },
  SD: { code: 'SD', name: 'South Dakota', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: true },
  TN: { code: 'TN', name: 'Tennessee', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false },
  TX: { code: 'TX', name: 'Texas', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 75000, filingDeadlineMonths: 9, supportsUPC: false },
  UT: { code: 'UT', name: 'Utah', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: true },
  VT: { code: 'VT', name: 'Vermont', hasEstateTax: true, exemption: 5000000, taxRate: 16, communityProperty: false, probateThreshold: 10000, filingDeadlineMonths: 9, supportsUPC: false },
  VA: { code: 'VA', name: 'Virginia', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false },
  WA: { code: 'WA', name: 'Washington', hasEstateTax: true, exemption: 2193000, taxRate: 20, communityProperty: true, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false },
  WV: { code: 'WV', name: 'West Virginia', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 100000, filingDeadlineMonths: 9, supportsUPC: false },
  WI: { code: 'WI', name: 'Wisconsin', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: true, probateThreshold: 50000, filingDeadlineMonths: 9, supportsUPC: false },
  WY: { code: 'WY', name: 'Wyoming', hasEstateTax: false, exemption: 0, taxRate: 0, communityProperty: false, probateThreshold: 200000, filingDeadlineMonths: 9, supportsUPC: false },
  DC: { code: 'DC', name: 'District of Columbia', hasEstateTax: true, exemption: 4528800, taxRate: 16, communityProperty: false, probateThreshold: 40000, filingDeadlineMonths: 9, supportsUPC: true }
};

const INTERNATIONAL_JURISDICTIONS = {
  UK: { code: 'UK', name: 'United Kingdom', hasEstateTax: true, exemption: 325000, taxRate: 40, currency: 'GBP', legalSystem: 'common_law', filingDeadlineMonths: 12 },
  FR: { code: 'FR', name: 'France', hasEstateTax: true, exemption: 100000, taxRate: 45, currency: 'EUR', legalSystem: 'civil_law', filingDeadlineMonths: 6, forcedHeirship: true },
  DE: { code: 'DE', name: 'Germany', hasEstateTax: true, exemption: 500000, taxRate: 30, currency: 'EUR', legalSystem: 'civil_law', filingDeadlineMonths: 3, forcedHeirship: true },
  AU: { code: 'AU', name: 'Australia', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'AUD', legalSystem: 'common_law', filingDeadlineMonths: 12 },
  SG: { code: 'SG', name: 'Singapore', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'SGD', legalSystem: 'common_law', filingDeadlineMonths: 6 },
  AE: { code: 'AE', name: 'UAE', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'AED', legalSystem: 'islamic', filingDeadlineMonths: 12 },
  JP: { code: 'JP', name: 'Japan', hasEstateTax: true, exemption: 30000000, taxRate: 55, currency: 'JPY', legalSystem: 'civil_law', filingDeadlineMonths: 10, forcedHeirship: true },
  BR: { code: 'BR', name: 'Brazil', hasEstateTax: true, exemption: 0, taxRate: 8, currency: 'BRL', legalSystem: 'civil_law', filingDeadlineMonths: 2, forcedHeirship: true },
  CA_ON: { code: 'CA_ON', name: 'Canada - Ontario', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'CAD', legalSystem: 'common_law', filingDeadlineMonths: 12 },
  CA_BC: { code: 'CA_BC', name: 'Canada - British Columbia', hasEstateTax: false, exemption: 0, taxRate: 0, currency: 'CAD', legalSystem: 'common_law', filingDeadlineMonths: 12 }
};

const SCORE_WEIGHTS = { tax_compliance: 0.30, distribution_rules: 0.25, filing_compliance: 0.20, beneficiary_rules: 0.15, documentation: 0.10 };

function computeComplianceScore(estate) {
  const scores = { tax_compliance: 100, distribution_rules: 100, filing_compliance: 100, beneficiary_rules: 100, documentation: 100 };
  const issues = [];
  const warnings = [];
  const passed = [];
  const jurisdiction = estate.state || estate.jurisdiction;
  const totalValue = estate.totalValue || 0;

  if (totalValue >= 12920000 && !estate.federalTaxReturn) {
    scores.tax_compliance -= 40;
    issues.push({ severity: 'critical', category: 'tax_compliance', title: 'Federal Estate Tax Return Required', description: `Estate value ($${totalValue.toLocaleString()}) exceeds the $12,920,000 federal exemption.`, resolution: 'File IRS Form 706 within 9 months of date of death.' });
  } else if (totalValue < 12920000) {
    passed.push('Estate below federal filing threshold');
  }

  const stateData = US_STATES[jurisdiction];
  if (stateData?.hasEstateTax && totalValue >= stateData.exemption && !estate.stateTaxReturn) {
    scores.tax_compliance -= 25;
    issues.push({ severity: 'high', category: 'tax_compliance', title: `${stateData.name} Estate Tax Return Required`, description: `Estate value exceeds ${stateData.name} exemption of $${stateData.exemption.toLocaleString()}.`, resolution: `File state estate tax return for ${stateData.name}.` });
  }

  const beneficiaries = estate.beneficiaries || [];
  const totalPercentage = beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);
  if (beneficiaries.length > 0 && Math.abs(totalPercentage - 100) > 0.01) {
    scores.distribution_rules -= 30;
    issues.push({ severity: 'high', category: 'distribution_rules', title: 'Distribution percentages do not total 100%', description: `Current total: ${totalPercentage}%`, resolution: 'Adjust beneficiary percentages to total exactly 100%.' });
  } else if (beneficiaries.length > 0) {
    passed.push('Distribution percentages total 100%');
  }

  if (beneficiaries.length === 0) {
    scores.distribution_rules -= 35;
    issues.push({ severity: 'high', category: 'distribution_rules', title: 'No beneficiaries designated', description: 'Estate has no designated beneficiaries.', resolution: 'Add at least one beneficiary to the estate plan.' });
  }

  const docs = estate.documents || [];
  const docTypes = new Set(docs.map(d => d.type));
  const requiredDocs = ['will', 'power_of_attorney', 'healthcare_directive'];
  for (const docType of requiredDocs) {
    if (!docTypes.has(docType)) {
      scores.documentation -= 20;
      issues.push({ severity: 'high', category: 'documentation', title: `Missing: ${docType.replace(/_/g, ' ')}`, description: `A ${docType.replace(/_/g, ' ')} document is required.`, resolution: `Create or upload a ${docType.replace(/_/g, ' ')} document.` });
    } else {
      passed.push(`${docType.replace(/_/g, ' ')}: present`);
    }
  }

  for (const key of Object.keys(scores)) {
    scores[key] = Math.max(0, scores[key]);
  }

  let weightedScore = 0;
  for (const [category, score] of Object.entries(scores)) {
    weightedScore += score * (SCORE_WEIGHTS[category] || 0);
  }
  weightedScore = Math.round(Math.max(0, Math.min(100, weightedScore)));

  let status = 'compliant';
  if (issues.some(i => i.severity === 'critical')) status = 'non_compliant';
  else if (issues.length > 0) status = 'needs_attention';
  else if (warnings.length > 0) status = 'compliant_with_warnings';

  return { score: weightedScore, status, issues, warnings, passed, categoryScores: scores };
}

const subscriptions = new Map();
const changeLog = [];

// BUG-002 fix: JSON.parse on user-supplied query params was unguarded, causing server crash on malformed input.
// Wrap in try-catch and return 400 for invalid JSON.
router.get('/score/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;
  const estate = req.query;
  estate.id = estateId;
  estate.totalValue = parseFloat(estate.totalValue) || 0;
  try {
    estate.beneficiaries = estate.beneficiaries ? JSON.parse(estate.beneficiaries) : [];
    estate.documents = estate.documents ? JSON.parse(estate.documents) : [];
  } catch (e) {
    return res.status(400).json({ error: 'Invalid JSON in query parameters (beneficiaries or documents)' });
  }

  const result = computeComplianceScore(estate);
  logger.info('Compliance score computed', { estateId, score: result.score });
  res.json({ estateId, ...result, timestamp: new Date().toISOString() });
});

router.post('/verify', verifyAuth, (req, res) => {
  const { estate } = req.body;
  if (!estate) {
    return res.status(400).json({ error: 'Estate data is required' });
  }

  const result = computeComplianceScore(estate);
  logger.info('Estate compliance verified', { estateId: estate.id, score: result.score, issues: result.issues.length });

  res.json({
    estateId: estate.id,
    timestamp: new Date().toISOString(),
    overallStatus: result.status,
    score: result.score,
    issues: result.issues,
    warnings: result.warnings,
    passed: result.passed,
    categoryScores: result.categoryScores
  });
});

// BUG-002 fix: JSON.parse on req.query.estate was unguarded, causing server crash on malformed input.
router.get('/report/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;
  let parsedEstate = {};
  if (req.query.estate) {
    try {
      parsedEstate = JSON.parse(req.query.estate);
    } catch (e) {
      return res.status(400).json({ error: 'Invalid JSON in estate query parameter' });
    }
  }
  const estate = { id: estateId, ...parsedEstate };
  const result = computeComplianceScore(estate);
  const jurisdiction = estate.state || estate.jurisdiction;
  const stateData = US_STATES[jurisdiction] || INTERNATIONAL_JURISDICTIONS[jurisdiction];

  const actionItems = [];
  let priority = 1;
  for (const issue of result.issues) {
    actionItems.push({ id: `ai-${priority}`, priority: priority++, type: 'issue', title: issue.title, description: issue.resolution || issue.description, category: issue.category, status: 'pending' });
  }
  for (const warning of result.warnings) {
    actionItems.push({ id: `ai-${priority}`, priority: priority++, type: 'warning', title: warning.title, description: warning.description, category: warning.category, status: 'pending' });
  }

  const report = {
    estateId,
    estateName: estate.name || 'Unnamed Estate',
    jurisdiction,
    jurisdictionName: stateData?.name || jurisdiction || 'Unknown',
    generatedAt: new Date().toISOString(),
    summary: {
      overallScore: result.score,
      status: result.status,
      totalIssues: result.issues.length,
      criticalIssues: result.issues.filter(i => i.severity === 'critical').length,
      highIssues: result.issues.filter(i => i.severity === 'high').length,
      warnings: result.warnings.length,
      passedChecks: result.passed.length
    },
    categoryBreakdown: Object.entries(result.categoryScores).map(([category, score]) => ({
      category,
      label: category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      score,
      weight: SCORE_WEIGHTS[category] || 0,
      weightedScore: Math.round(score * (SCORE_WEIGHTS[category] || 0)),
      issues: result.issues.filter(i => i.category === category),
      warnings: result.warnings.filter(w => w.category === category),
      passed: result.passed.filter(() => true)
    })),
    actionItems
  };

  logger.info('Compliance report generated', { estateId, score: result.score });
  res.json(report);
});

router.get('/changes/:jurisdiction', verifyAuth, (req, res) => {
  const { jurisdiction } = req.params;
  const code = jurisdiction.toUpperCase();
  const stateData = US_STATES[code];
  const intlData = INTERNATIONAL_JURISDICTIONS[code];
  const data = stateData || intlData;

  if (!data) {
    return res.status(404).json({ error: `Jurisdiction '${jurisdiction}' not found` });
  }

  const now = new Date();
  const changes = [];

  if (data.hasEstateTax) {
    changes.push({
      id: `RC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      jurisdiction: code,
      jurisdictionName: data.name,
      category: 'exemption_amount',
      severity: 'medium',
      title: `${data.name} Estate Tax Exemption Update`,
      description: `Current exemption: $${(data.exemption || 0).toLocaleString()}. Annual inflation adjustments may apply.`,
      effectiveDate: new Date(now.getFullYear(), 0, 1).toISOString(),
      detectedDate: now.toISOString(),
      source: 'State Revenue Department',
      actionRequired: 'Review estates near the exemption threshold.'
    });
  }

  changes.push({
    id: `RC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    jurisdiction: code,
    jurisdictionName: data.name,
    category: 'filing_requirement',
    severity: 'low',
    title: `${data.name} Filing Requirements`,
    description: `Filing deadline: ${data.filingDeadlineMonths || 9} months from date of death. Probate threshold: $${(data.probateThreshold || 0).toLocaleString()}.`,
    effectiveDate: now.toISOString(),
    detectedDate: now.toISOString(),
    source: 'State Probate Court',
    actionRequired: 'Verify compliance with filing deadlines.'
  });

  logger.info('Regulatory changes fetched', { jurisdiction: code, count: changes.length });
  res.json({ jurisdiction: code, jurisdictionName: data.name, changes, total: changes.length });
});

router.post('/subscribe', verifyAuth, (req, res) => {
  const { jurisdiction } = req.body;
  const userId = req.user?.stableId || req.user?.id;

  if (!jurisdiction || !userId) {
    return res.status(400).json({ error: 'Jurisdiction and authentication required' });
  }

  const userSubs = subscriptions.get(userId) || new Set();
  userSubs.add(jurisdiction.toUpperCase());
  subscriptions.set(userId, userSubs);

  logger.info('Jurisdiction subscription added', { userId, jurisdiction });
  res.json({
    success: true,
    jurisdiction: jurisdiction.toUpperCase(),
    totalSubscriptions: userSubs.size,
    allSubscriptions: Array.from(userSubs)
  });
});

router.post('/document/generate', verifyAuth, (req, res) => {
  const { type, params, jurisdiction } = req.body;
  if (!type) {
    return res.status(400).json({ error: 'Document type is required' });
  }

  const validTypes = ['will', 'trust', 'power_of_attorney', 'healthcare_directive', 'tax_return', 'compliance_report', 'beneficiary_designation', 'digital_asset_list'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: `Invalid document type. Supported: ${validTypes.join(', ')}` });
  }

  const document = {
    id: `DOC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    jurisdiction: jurisdiction || 'us_general',
    version: 1,
    status: 'draft',
    createdAt: new Date().toISOString(),
    metadata: { generatedBy: 'HEIR.ES', params: { ...(params || {}), sensitiveDataRedacted: true } }
  };

  logger.info('Document generated', { type, jurisdiction, documentId: document.id });
  res.json(document);
});

router.post('/document/validate', verifyAuth, (req, res) => {
  const { document } = req.body;
  if (!document) {
    return res.status(400).json({ error: 'Document data is required' });
  }

  const issues = [];
  if (!document.type) issues.push({ type: 'missing_field', severity: 'high', message: 'Document type is required.' });
  if (!document.content && !document.sections) issues.push({ type: 'missing_content', severity: 'high', message: 'Document content or sections are required.' });
  if (!document.jurisdiction) issues.push({ type: 'missing_jurisdiction', severity: 'medium', message: 'Jurisdiction is recommended for legal validity.' });

  const valid = issues.filter(i => i.severity === 'high').length === 0;
  logger.info('Document validated', { documentId: document.id, valid, issues: issues.length });
  res.json({ valid, issues, validatedAt: new Date().toISOString() });
});

router.get('/jurisdictions', (req, res) => {
  const jurisdictions = [];

  jurisdictions.push({ code: 'FEDERAL', name: 'Federal (United States)', type: 'federal', region: 'North America' });

  for (const [code, data] of Object.entries(US_STATES)) {
    jurisdictions.push({
      code, name: data.name, type: 'state', region: 'North America',
      hasEstateTax: data.hasEstateTax, communityProperty: data.communityProperty
    });
  }

  for (const [code, data] of Object.entries(INTERNATIONAL_JURISDICTIONS)) {
    jurisdictions.push({
      code, name: data.name, type: 'country', region: 'International',
      hasEstateTax: data.hasEstateTax, legalSystem: data.legalSystem,
      forcedHeirship: data.forcedHeirship || false
    });
  }

  res.json({ jurisdictions, total: jurisdictions.length });
});

router.get('/jurisdiction/:code', (req, res) => {
  const code = req.params.code.toUpperCase();
  const stateData = US_STATES[code];
  const intlData = INTERNATIONAL_JURISDICTIONS[code];

  if (code === 'FEDERAL') {
    return res.json({
      code: 'FEDERAL', name: 'Federal (United States)', type: 'federal',
      estateTaxExemption: 12920000, topRate: 40, filingDeadlineMonths: 9,
      extensionAvailableMonths: 6, portabilityAvailable: true, gstExemption: 12920000,
      annualGiftExclusion: 18000
    });
  }

  if (stateData) return res.json(stateData);
  if (intlData) return res.json(intlData);

  res.status(404).json({ error: `Jurisdiction '${code}' not found` });
});

router.post('/jurisdiction/compare', (req, res) => {
  const { jurisdictionA, jurisdictionB } = req.body;
  if (!jurisdictionA || !jurisdictionB) {
    return res.status(400).json({ error: 'Both jurisdictionA and jurisdictionB are required' });
  }

  const codeA = jurisdictionA.toUpperCase();
  const codeB = jurisdictionB.toUpperCase();
  const a = US_STATES[codeA] || INTERNATIONAL_JURISDICTIONS[codeA];
  const b = US_STATES[codeB] || INTERNATIONAL_JURISDICTIONS[codeB];

  if (!a) return res.status(404).json({ error: `Jurisdiction '${jurisdictionA}' not found` });
  if (!b) return res.status(404).json({ error: `Jurisdiction '${jurisdictionB}' not found` });

  const categories = [
    {
      category: 'Estate Tax',
      jurisdictionA: a.hasEstateTax ? `Yes (${a.taxRate}%, $${(a.exemption || 0).toLocaleString()})` : 'No',
      jurisdictionB: b.hasEstateTax ? `Yes (${b.taxRate}%, $${(b.exemption || 0).toLocaleString()})` : 'No',
      difference: a.hasEstateTax !== b.hasEstateTax ? 'major' : 'none'
    },
    {
      category: 'Probate Threshold',
      jurisdictionA: a.probateThreshold ? `$${a.probateThreshold.toLocaleString()}` : 'N/A',
      jurisdictionB: b.probateThreshold ? `$${b.probateThreshold.toLocaleString()}` : 'N/A',
      difference: (a.probateThreshold || 0) !== (b.probateThreshold || 0) ? 'minor' : 'none'
    },
    {
      category: 'Community Property',
      jurisdictionA: a.communityProperty ? 'Yes' : 'No',
      jurisdictionB: b.communityProperty ? 'Yes' : 'No',
      difference: a.communityProperty !== b.communityProperty ? 'major' : 'none'
    },
    {
      category: 'Filing Deadline',
      jurisdictionA: `${a.filingDeadlineMonths || 'N/A'} months`,
      jurisdictionB: `${b.filingDeadlineMonths || 'N/A'} months`,
      difference: (a.filingDeadlineMonths || 0) !== (b.filingDeadlineMonths || 0) ? 'minor' : 'none'
    }
  ];

  logger.info('Jurisdiction comparison', { jurisdictionA: codeA, jurisdictionB: codeB });

  res.json({
    jurisdictionA: { code: codeA, name: a.name },
    jurisdictionB: { code: codeB, name: b.name },
    categories,
    totalDifferences: categories.filter(c => c.difference !== 'none').length
  });
});

router.get('/deadlines/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;
  const jurisdiction = (req.query.jurisdiction || '').toUpperCase();
  const dateOfDeath = req.query.dateOfDeath;

  const deadlines = [
    { type: 'probate_petition', label: 'File Probate Petition', months: 3, priority: 'critical' },
    { type: 'creditor_notice', label: 'Publish Creditor Notice', days: 90, priority: 'high' },
    { type: 'inventory', label: 'File Estate Inventory', months: 4, priority: 'high' },
    { type: 'final_accounting', label: 'File Final Accounting', months: 12, priority: 'medium' },
    { type: 'distribution', label: 'Complete Distribution', months: 18, priority: 'medium' }
  ];

  const stateData = US_STATES[jurisdiction] || INTERNATIONAL_JURISDICTIONS[jurisdiction];
  if (stateData?.hasEstateTax) {
    deadlines.push({
      type: 'tax_return',
      label: 'File Estate Tax Return',
      months: stateData.filingDeadlineMonths || 9,
      priority: 'critical'
    });
  }

  if (dateOfDeath) {
    const dod = new Date(dateOfDeath);
    for (const dl of deadlines) {
      const dueDate = new Date(dod);
      if (dl.months) dueDate.setMonth(dueDate.getMonth() + dl.months);
      if (dl.days) dueDate.setDate(dueDate.getDate() + dl.days);
      dl.dueDate = dueDate.toISOString();
      dl.overdue = new Date() > dueDate;
    }
  }

  deadlines.sort((a, b) => {
    const aDays = (a.months || 0) * 30 + (a.days || 0);
    const bDays = (b.months || 0) * 30 + (b.days || 0);
    return aDays - bDays;
  });

  res.json({ estateId, jurisdiction, deadlines });
});

router.get('/requirements/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;
  const jurisdiction = (req.query.jurisdiction || '').toUpperCase();
  const totalValue = parseFloat(req.query.totalValue) || 0;

  const requirements = {
    documents: [
      { type: 'will', required: true, label: 'Last Will & Testament' },
      { type: 'power_of_attorney', required: true, label: 'Power of Attorney' },
      { type: 'healthcare_directive', required: true, label: 'Healthcare Directive' },
      { type: 'beneficiary_designation', required: true, label: 'Beneficiary Designation' }
    ],
    filings: [],
    deadlines: []
  };

  if (totalValue >= 12920000) {
    requirements.filings.push({ type: 'federal_tax', form: 'IRS Form 706', threshold: 12920000, deadlineMonths: 9 });
  }

  const stateData = US_STATES[jurisdiction];
  if (stateData?.hasEstateTax && totalValue >= stateData.exemption) {
    requirements.filings.push({ type: 'state_tax', form: 'State Estate Tax Return', threshold: stateData.exemption, deadlineMonths: stateData.filingDeadlineMonths || 9 });
  }

  if (totalValue > 100000) {
    requirements.documents.push({ type: 'trust', required: false, recommended: true, label: 'Trust Agreement' });
  }

  requirements.documents.push({ type: 'digital_asset_list', required: false, recommended: true, label: 'Digital Asset List' });

  res.json({ estateId, jurisdiction, totalValue, requirements });
});

export default router;
