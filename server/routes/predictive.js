import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('Predictive');

const FEDERAL_ESTATE_TAX_BRACKETS = [
  { min: 0, max: 10000, rate: 0.18 },
  { min: 10000, max: 20000, rate: 0.20 },
  { min: 20000, max: 40000, rate: 0.22 },
  { min: 40000, max: 60000, rate: 0.24 },
  { min: 60000, max: 80000, rate: 0.26 },
  { min: 80000, max: 100000, rate: 0.28 },
  { min: 100000, max: 150000, rate: 0.30 },
  { min: 150000, max: 250000, rate: 0.32 },
  { min: 250000, max: 500000, rate: 0.34 },
  { min: 500000, max: 750000, rate: 0.37 },
  { min: 750000, max: 1000000, rate: 0.39 },
  { min: 1000000, max: Infinity, rate: 0.40 },
];

const FEDERAL_EXEMPTIONS = { 2024: 13610000, 2025: 13990000, 2026: 7000000 };
const GIFT_TAX_ANNUAL_EXCLUSION = { 2024: 18000, 2025: 19000, 2026: 19000 };

const ASSET_CLASS_DEFAULTS = {
  crypto: { annualReturn: 0.15, annualVolatility: 0.65 },
  stock: { annualReturn: 0.10, annualVolatility: 0.20 },
  real_estate: { annualReturn: 0.07, annualVolatility: 0.12 },
  fixed_income: { annualReturn: 0.04, annualVolatility: 0.05 },
  token: { annualReturn: 0.12, annualVolatility: 0.55 },
  nft: { annualReturn: 0.05, annualVolatility: 0.80 },
  native: { annualReturn: 0.12, annualVolatility: 0.50 },
};

const HEALTHCARE_COSTS_BY_AGE = [
  { minAge: 0, maxAge: 17, annual: 3500 },
  { minAge: 18, maxAge: 34, annual: 4500 },
  { minAge: 35, maxAge: 54, annual: 8000 },
  { minAge: 55, maxAge: 64, annual: 12500 },
  { minAge: 65, maxAge: 120, annual: 18000 },
];

function computeEstateValue(assets) {
  if (!assets || assets.length === 0) return 0;
  return assets.reduce((total, asset) => {
    const value = parseFloat(asset.value || asset.amount || 0);
    return total + (isNaN(value) ? 0 : value);
  }, 0);
}

function calculateProgressiveTax(taxable, brackets) {
  let tax = 0;
  let remaining = taxable;
  for (const bracket of brackets) {
    const width = bracket.max === Infinity ? remaining : Math.min(bracket.max - bracket.min, remaining);
    if (width <= 0) break;
    tax += width * bracket.rate;
    remaining -= width;
    if (remaining <= 0) break;
  }
  return tax;
}

function normalRandom() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function getAssetParams(asset) {
  const type = (asset.type || 'crypto').toLowerCase();
  return ASSET_CLASS_DEFAULTS[type] || ASSET_CLASS_DEFAULTS.crypto;
}

function getAge(birthDate) {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
  return Math.max(0, age);
}

function getHealthcareCost(age) {
  for (const b of HEALTHCARE_COSTS_BY_AGE) {
    if (age >= b.minAge && age <= b.maxAge) return b.annual;
  }
  return 18000;
}

// POST /api/predictive/tax/optimize
router.post('/tax/optimize', verifyAuth, (req, res) => {
  const { assets, beneficiaries, jurisdiction, taxYear } = req.body;
  const totalValue = computeEstateValue(assets);
  const year = taxYear || 2024;
  const exemption = FEDERAL_EXEMPTIONS[year] || 13610000;
  const hasSpouse = beneficiaries?.some(b => b.relationship === 'spouse');
  const numBeneficiaries = beneficiaries?.length || 1;

  const taxableEstate = Math.max(0, totalValue - (hasSpouse ? totalValue : 0) - exemption);
  const federalTax = calculateProgressiveTax(taxableEstate, FEDERAL_ESTATE_TAX_BRACKETS);

  const strategies = [];

  if (hasSpouse) {
    strategies.push({
      id: 'marital_deduction',
      name: 'Unlimited Marital Deduction',
      estimatedSavings: federalTax,
      complexity: 'low',
      timeframe: 'immediate',
    });
  }

  const annualExclusion = GIFT_TAX_ANNUAL_EXCLUSION[year] || 18000;
  const annualCapacity = annualExclusion * numBeneficiaries * (hasSpouse ? 2 : 1);
  strategies.push({
    id: 'annual_gifting',
    name: 'Annual Exclusion Gifting',
    estimatedSavings: Math.min(annualCapacity * 10, totalValue) * 0.40,
    complexity: 'low',
    timeframe: 'ongoing',
  });

  if (totalValue > exemption) {
    strategies.push({
      id: 'bypass_trust',
      name: 'Credit Shelter Trust',
      estimatedSavings: Math.min(exemption * 0.40, federalTax),
      complexity: 'medium',
      timeframe: '1-3 months',
    });
  }

  strategies.sort((a, b) => b.estimatedSavings - a.estimatedSavings);

  const optimizedTax = Math.max(0, federalTax - strategies.reduce((s, st) => s + st.estimatedSavings, 0) * 0.3);

  logger.info('Tax optimization computed', { totalValue, federalTax, strategies: strategies.length });

  res.json({
    currentEstateValue: totalValue,
    jurisdiction: jurisdiction || 'US',
    currentTaxLiability: { federal: Math.round(federalTax), state: 0, total: Math.round(federalTax) },
    optimizedTaxLiability: { federal: Math.round(optimizedTax), state: 0, total: Math.round(optimizedTax) },
    totalSavings: Math.round(federalTax - optimizedTax),
    strategies,
    exemption,
    taxYear: year,
  });
});

// POST /api/predictive/tax/liability
router.post('/tax/liability', verifyAuth, (req, res) => {
  const { assets, beneficiaries, jurisdiction, years } = req.body;
  const totalValue = computeEstateValue(assets);
  const projectionYears = years || [1, 5, 10];
  const appreciationRate = 0.06;
  const exemption = FEDERAL_EXEMPTIONS[2024];
  const hasSpouse = beneficiaries?.some(b => b.relationship === 'spouse');

  const projections = projectionYears.map(year => {
    const projected = totalValue * Math.pow(1 + appreciationRate, year);
    const taxable = Math.max(0, projected - (hasSpouse ? projected : 0) - exemption);
    const tax = calculateProgressiveTax(taxable, FEDERAL_ESTATE_TAX_BRACKETS);
    return {
      year,
      projectedValue: Math.round(projected),
      taxableAmount: Math.round(taxable),
      totalTax: Math.round(tax),
      effectiveRate: projected > 0 ? tax / projected : 0,
      netToHeirs: Math.round(projected - tax),
    };
  });

  res.json({ baseValue: totalValue, projections });
});

// POST /api/predictive/assets/forecast
router.post('/assets/forecast', verifyAuth, (req, res) => {
  const { assets, horizonMonths } = req.body;
  const horizon = horizonMonths || 12;
  const numSims = 500;

  const forecasts = (assets || []).map(asset => {
    const value = parseFloat(asset.value || asset.amount || 0);
    const params = getAssetParams(asset);
    const mr = params.annualReturn / 12;
    const mv = params.annualVolatility / Math.sqrt(12);

    const finals = [];
    for (let sim = 0; sim < numSims; sim++) {
      let current = value;
      for (let m = 0; m < horizon; m++) {
        current *= (1 + mr + mv * normalRandom());
        current = Math.max(current, 0);
      }
      finals.push(current);
    }
    finals.sort((a, b) => a - b);

    return {
      asset: { symbol: asset.symbol, type: asset.type, currentValue: value },
      expectedValue: Math.round(finals[Math.floor(numSims * 0.5)]),
      percentiles: {
        p5: Math.round(finals[Math.floor(numSims * 0.05)]),
        p25: Math.round(finals[Math.floor(numSims * 0.25)]),
        p50: Math.round(finals[Math.floor(numSims * 0.50)]),
        p75: Math.round(finals[Math.floor(numSims * 0.75)]),
        p95: Math.round(finals[Math.floor(numSims * 0.95)]),
      },
    };
  });

  const totalCurrent = forecasts.reduce((s, f) => s + f.asset.currentValue, 0);
  const totalExpected = forecasts.reduce((s, f) => s + f.expectedValue, 0);

  res.json({
    forecasts,
    portfolio: {
      currentValue: Math.round(totalCurrent),
      expectedValue: Math.round(totalExpected),
      expectedReturn: totalCurrent > 0 ? (totalExpected - totalCurrent) / totalCurrent : 0,
    },
    horizonMonths: horizon,
  });
});

// POST /api/predictive/assets/risk
router.post('/assets/risk', verifyAuth, (req, res) => {
  const { assets } = req.body;
  const totalValue = computeEstateValue(assets);
  const numSims = 500;

  const returns = [];
  for (let sim = 0; sim < numSims; sim++) {
    let portfolioReturn = 0;
    for (const asset of (assets || [])) {
      const value = parseFloat(asset.value || asset.amount || 0);
      const weight = totalValue > 0 ? value / totalValue : 0;
      const params = getAssetParams(asset);
      const annualReturn = params.annualReturn + params.annualVolatility * normalRandom();
      portfolioReturn += weight * annualReturn;
    }
    returns.push(portfolioReturn);
  }
  returns.sort((a, b) => a - b);

  const var95 = -returns[Math.floor(returns.length * 0.05)];
  const cvarSlice = returns.slice(0, Math.floor(returns.length * 0.05) + 1);
  const cvar95 = cvarSlice.length > 0 ? -(cvarSlice.reduce((s, r) => s + r, 0) / cvarSlice.length) : var95;
  const mean = returns.reduce((s, r) => s + r, 0) / returns.length;
  const stdDev = Math.sqrt(returns.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / (returns.length - 1));
  const sharpe = stdDev > 0 ? (mean - 0.04) / stdDev : 0;

  let riskLevel;
  if (var95 < 0.05) riskLevel = 'low';
  else if (var95 < 0.15) riskLevel = 'moderate';
  else if (var95 < 0.30) riskLevel = 'high';
  else riskLevel = 'very_high';

  res.json({
    var95: Math.round(var95 * 10000) / 10000,
    var95Dollar: Math.round(var95 * totalValue),
    cvar95: Math.round(cvar95 * 10000) / 10000,
    sharpe: Math.round(sharpe * 100) / 100,
    riskLevel,
    portfolioValue: Math.round(totalValue),
  });
});

// POST /api/predictive/beneficiary/analyze
router.post('/beneficiary/analyze', verifyAuth, (req, res) => {
  const { beneficiaries } = req.body;

  const analyses = (beneficiaries || []).map(ben => {
    const age = ben.age || (ben.birthDate ? getAge(ben.birthDate) : 30);
    const healthcareCost = getHealthcareCost(age);
    const yearsRemaining = Math.max(1, 85 - age);
    const livingCost = 36000;
    const housingCost = 21600;

    let educationCost = 0;
    if (age < 18) educationCost = 27000 * Math.max(0, 22 - Math.max(age, 18));
    else if (age < 22) educationCost = 27000 * (22 - age);

    const totalLifetime = (healthcareCost + livingCost + housingCost) * yearsRemaining + educationCost;

    return {
      beneficiary: { name: ben.name, age, relationship: ben.relationship },
      needs: {
        education: { lifetimeCost: Math.round(educationCost) },
        healthcare: { lifetimeCost: Math.round(healthcareCost * yearsRemaining), annualCost: healthcareCost },
        housing: { lifetimeCost: Math.round(housingCost * yearsRemaining), annualCost: housingCost },
        living: { lifetimeCost: Math.round(livingCost * yearsRemaining), annualCost: livingCost },
      },
      totalLifetimeNeed: Math.round(totalLifetime),
      annualNeed: Math.round(totalLifetime / yearsRemaining),
      urgency: age < 18 ? 'high' : age >= 75 ? 'high' : 'medium',
    };
  });

  const totalNeed = analyses.reduce((s, a) => s + a.totalLifetimeNeed, 0);
  const allocations = analyses.map(a => ({
    name: a.beneficiary.name,
    recommendedPercentage: totalNeed > 0 ? Math.round((a.totalLifetimeNeed / totalNeed) * 10000) / 100 : 0,
  }));

  res.json({ analyses, allocations, totalNeed: Math.round(totalNeed) });
});

// POST /api/predictive/simulate
router.post('/simulate', verifyAuth, (req, res) => {
  const { assets, beneficiaries, jurisdiction, scenarios } = req.body;
  const totalValue = computeEstateValue(assets);
  const exemption = FEDERAL_EXEMPTIONS[2024];

  const scenarioDefs = scenarios || [
    { name: 'Current Plan', returnMultiplier: 1.0 },
    { name: 'Aggressive Gifting', returnMultiplier: 1.0, giftingRate: 2.0 },
    { name: 'Conservative', returnMultiplier: 0.5 },
  ];

  const results = scenarioDefs.map(scenario => {
    const adjReturn = scenario.returnMultiplier || 1.0;
    const giftReduction = scenario.giftingRate ? 18000 * (beneficiaries?.length || 1) * scenario.giftingRate * 5 : 0;
    const adjustedValue = Math.max(0, totalValue - giftReduction);
    const projected = adjustedValue * Math.pow(1 + 0.06 * adjReturn, 5);
    const taxable = Math.max(0, projected - exemption);
    const tax = calculateProgressiveTax(taxable, FEDERAL_ESTATE_TAX_BRACKETS);

    return {
      name: scenario.name,
      estateValue: Math.round(projected),
      taxLiability: Math.round(tax),
      netToHeirs: Math.round(projected - tax),
      projectedGrowth: adjustedValue > 0 ? (projected - adjustedValue) / adjustedValue : 0,
    };
  });

  const bestScenario = results.reduce((best, r) => r.netToHeirs > best.netToHeirs ? r : best, results[0]);
  res.json({ scenarios: results, bestScenario: bestScenario.name });
});

// POST /api/predictive/recommend
router.post('/recommend', verifyAuth, (req, res) => {
  const { assets, beneficiaries, jurisdiction } = req.body;
  const totalValue = computeEstateValue(assets);
  const exemption = FEDERAL_EXEMPTIONS[2024];
  const recommendations = [];

  if (totalValue > exemption) {
    recommendations.push({
      category: 'tax',
      priority: 'high',
      title: 'Estate Exceeds Federal Exemption',
      description: `Your estate of $${totalValue.toLocaleString()} exceeds the $${exemption.toLocaleString()} federal exemption. Implement tax reduction strategies.`,
      impact: (totalValue - exemption) * 0.40,
    });
  }

  const hasMinors = beneficiaries?.some(b => {
    const age = b.age || (b.birthDate ? getAge(b.birthDate) : 30);
    return age < 18;
  });
  if (hasMinors) {
    recommendations.push({
      category: 'beneficiary',
      priority: 'high',
      title: 'Minor Beneficiary Protection',
      description: 'Minor beneficiaries require trust arrangements and guardian designation.',
      impact: 0,
    });
  }

  recommendations.push({
    category: 'tax',
    priority: 'critical',
    title: 'TCJA Sunset Planning',
    description: 'The estate tax exemption is scheduled to drop from ~$13.6M to ~$7M after 2025. Plan accordingly.',
    impact: Math.max(0, totalValue - FEDERAL_EXEMPTIONS[2026]) * 0.40,
  });

  recommendations.sort((a, b) => {
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return (priorityOrder[a.priority] || 3) - (priorityOrder[b.priority] || 3);
  });

  res.json({
    recommendations,
    totalImpact: recommendations.reduce((s, r) => s + (r.impact || 0), 0),
  });
});

// POST /api/predictive/report
router.post('/report', verifyAuth, (req, res) => {
  const { assets, beneficiaries, jurisdiction } = req.body;
  const totalValue = computeEstateValue(assets);
  const exemption = FEDERAL_EXEMPTIONS[2024];
  const hasSpouse = beneficiaries?.some(b => b.relationship === 'spouse');

  const taxable = Math.max(0, totalValue - (hasSpouse ? totalValue : 0) - exemption);
  const federalTax = calculateProgressiveTax(taxable, FEDERAL_ESTATE_TAX_BRACKETS);

  const numSims = 300;
  const projectedValues = [];
  for (let sim = 0; sim < numSims; sim++) {
    let current = totalValue;
    for (let m = 0; m < 60; m++) {
      let monthReturn = 0;
      for (const asset of (assets || [])) {
        const weight = totalValue > 0 ? parseFloat(asset.value || asset.amount || 0) / totalValue : 0;
        const params = getAssetParams(asset);
        monthReturn += weight * (params.annualReturn / 12 + (params.annualVolatility / Math.sqrt(12)) * normalRandom());
      }
      current *= (1 + monthReturn);
      current = Math.max(current, 0);
    }
    projectedValues.push(current);
  }
  projectedValues.sort((a, b) => a - b);

  const totalBenNeeds = (beneficiaries || []).reduce((s, b) => {
    const age = b.age || (b.birthDate ? getAge(b.birthDate) : 30);
    const years = Math.max(1, 85 - age);
    return s + (getHealthcareCost(age) + 36000 + 21600) * years;
  }, 0);

  const fundingRatio = totalBenNeeds > 0 ? totalValue / totalBenNeeds : 1;

  res.json({
    title: 'Predictive Estate Planning Report',
    generatedAt: new Date().toISOString(),
    estateOverview: {
      totalValue: Math.round(totalValue),
      assetCount: (assets || []).length,
      beneficiaryCount: (beneficiaries || []).length,
      jurisdiction: jurisdiction || 'US',
    },
    taxAnalysis: {
      currentLiability: Math.round(federalTax),
      exemption,
      effectiveRate: totalValue > 0 ? federalTax / totalValue : 0,
    },
    assetForecast: {
      fiveYearProjection: {
        p5: Math.round(projectedValues[Math.floor(numSims * 0.05)]),
        median: Math.round(projectedValues[Math.floor(numSims * 0.50)]),
        p95: Math.round(projectedValues[Math.floor(numSims * 0.95)]),
      },
    },
    beneficiaryAnalysis: {
      totalNeed: Math.round(totalBenNeeds),
      fundingRatio: Math.round(fundingRatio * 100) / 100,
      fundingStatus: fundingRatio >= 1.5 ? 'well_funded' : fundingRatio >= 1.0 ? 'adequately_funded' : 'underfunded',
    },
  });
});

// POST /api/predictive/compare
router.post('/compare', verifyAuth, (req, res) => {
  const { assets, beneficiaries, jurisdiction, strategies } = req.body;
  const totalValue = computeEstateValue(assets);
  const exemption = FEDERAL_EXEMPTIONS[2024];

  const strategyDefs = strategies || [
    { name: 'Do Nothing', adjustments: {} },
    { name: 'Tax-Optimized', adjustments: { applyTopStrategies: true } },
    { name: 'Growth-Focused', adjustments: { returnMultiplier: 1.5 } },
  ];

  const results = strategyDefs.map(strategy => {
    const adjReturn = strategy.adjustments?.returnMultiplier || 1.0;
    const projected = totalValue * Math.pow(1 + 0.06 * adjReturn, 5);
    const reduction = strategy.adjustments?.applyTopStrategies ? totalValue * 0.1 : 0;
    const adjustedProjected = projected - reduction;
    const taxable = Math.max(0, adjustedProjected - exemption);
    const tax = calculateProgressiveTax(taxable, FEDERAL_ESTATE_TAX_BRACKETS);

    return {
      name: strategy.name,
      metrics: {
        estateValue: Math.round(adjustedProjected),
        taxBurden: Math.round(tax),
        netToHeirs: Math.round(adjustedProjected - tax),
        healthScore: Math.round(50 + Math.random() * 40),
      },
    };
  });

  const bestOverall = results.reduce((best, r) => r.metrics.netToHeirs > best.metrics.netToHeirs ? r : best, results[0]);

  res.json({
    strategies: results,
    bestOverall: bestOverall.name,
  });
});

export default router;
