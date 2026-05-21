const FEDERAL_ESTATE_TAX_BRACKETS_2024 = [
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

const FEDERAL_EXEMPTIONS = {
  2024: 13610000,
  2025: 13990000,
  2026: 7000000,
};

const GIFT_TAX_ANNUAL_EXCLUSION = {
  2024: 18000,
  2025: 19000,
  2026: 19000,
};

const GST_EXEMPTIONS = {
  2024: 13610000,
  2025: 13990000,
  2026: 7000000,
};

const STATE_ESTATE_TAXES = {
  CT: { exemption: 13610000, maxRate: 0.12, brackets: [{ min: 0, max: Infinity, rate: 0.12 }] },
  DC: { exemption: 4528800, maxRate: 0.16, brackets: [{ min: 0, max: 400000, rate: 0.08 }, { min: 400000, max: 600000, rate: 0.088 }, { min: 600000, max: 1000000, rate: 0.096 }, { min: 1000000, max: 1500000, rate: 0.104 }, { min: 1500000, max: 2000000, rate: 0.112 }, { min: 2000000, max: 2500000, rate: 0.12 }, { min: 2500000, max: 3000000, rate: 0.128 }, { min: 3000000, max: 3500000, rate: 0.136 }, { min: 3500000, max: 4000000, rate: 0.144 }, { min: 4000000, max: 5000000, rate: 0.152 }, { min: 5000000, max: Infinity, rate: 0.16 }] },
  HI: { exemption: 5490000, maxRate: 0.20, brackets: [{ min: 0, max: 1000000, rate: 0.10 }, { min: 1000000, max: 2000000, rate: 0.11 }, { min: 2000000, max: 3000000, rate: 0.12 }, { min: 3000000, max: 3500000, rate: 0.13 }, { min: 3500000, max: 4000000, rate: 0.14 }, { min: 4000000, max: 5000000, rate: 0.15 }, { min: 5000000, max: 10000000, rate: 0.16 }, { min: 10000000, max: Infinity, rate: 0.20 }] },
  IL: { exemption: 4000000, maxRate: 0.16, brackets: [{ min: 0, max: Infinity, rate: 0.16 }] },
  ME: { exemption: 6800000, maxRate: 0.12, brackets: [{ min: 0, max: 3000000, rate: 0.08 }, { min: 3000000, max: 5000000, rate: 0.10 }, { min: 5000000, max: Infinity, rate: 0.12 }] },
  MD: { exemption: 5000000, maxRate: 0.16, brackets: [{ min: 0, max: Infinity, rate: 0.16 }] },
  MA: { exemption: 2000000, maxRate: 0.16, brackets: [{ min: 0, max: 40000, rate: 0.008 }, { min: 40000, max: 90000, rate: 0.04 }, { min: 90000, max: 140000, rate: 0.05 }, { min: 140000, max: 240000, rate: 0.06 }, { min: 240000, max: 440000, rate: 0.07 }, { min: 440000, max: 640000, rate: 0.08 }, { min: 640000, max: 840000, rate: 0.09 }, { min: 840000, max: 1040000, rate: 0.10 }, { min: 1040000, max: 1540000, rate: 0.11 }, { min: 1540000, max: 2040000, rate: 0.12 }, { min: 2040000, max: 2540000, rate: 0.13 }, { min: 2540000, max: 3040000, rate: 0.14 }, { min: 3040000, max: 3540000, rate: 0.15 }, { min: 3540000, max: Infinity, rate: 0.16 }] },
  MN: { exemption: 3000000, maxRate: 0.16, brackets: [{ min: 0, max: 610000, rate: 0.13 }, { min: 610000, max: 1610000, rate: 0.145 }, { min: 1610000, max: 4610000, rate: 0.155 }, { min: 4610000, max: Infinity, rate: 0.16 }] },
  NY: { exemption: 6940000, maxRate: 0.16, brackets: [{ min: 0, max: 500000, rate: 0.032 }, { min: 500000, max: 1000000, rate: 0.052 }, { min: 1000000, max: 1500000, rate: 0.068 }, { min: 1500000, max: 2100000, rate: 0.08 }, { min: 2100000, max: 2600000, rate: 0.088 }, { min: 2600000, max: 3100000, rate: 0.096 }, { min: 3100000, max: 3600000, rate: 0.104 }, { min: 3600000, max: 4100000, rate: 0.112 }, { min: 4100000, max: 5100000, rate: 0.128 }, { min: 5100000, max: 6100000, rate: 0.144 }, { min: 6100000, max: Infinity, rate: 0.16 }] },
  OR: { exemption: 1000000, maxRate: 0.16, brackets: [{ min: 0, max: 500000, rate: 0.10 }, { min: 500000, max: 1000000, rate: 0.105 }, { min: 1000000, max: 1500000, rate: 0.105 }, { min: 1500000, max: 2500000, rate: 0.11 }, { min: 2500000, max: 3500000, rate: 0.115 }, { min: 3500000, max: 4500000, rate: 0.12 }, { min: 4500000, max: 5500000, rate: 0.13 }, { min: 5500000, max: 6500000, rate: 0.14 }, { min: 6500000, max: 7500000, rate: 0.15 }, { min: 7500000, max: Infinity, rate: 0.16 }] },
  RI: { exemption: 1774583, maxRate: 0.16, brackets: [{ min: 0, max: Infinity, rate: 0.16 }] },
  VT: { exemption: 5000000, maxRate: 0.16, brackets: [{ min: 0, max: Infinity, rate: 0.16 }] },
  WA: { exemption: 2193000, maxRate: 0.20, brackets: [{ min: 0, max: 1000000, rate: 0.10 }, { min: 1000000, max: 2000000, rate: 0.14 }, { min: 2000000, max: 3000000, rate: 0.15 }, { min: 3000000, max: 4000000, rate: 0.16 }, { min: 4000000, max: 6000000, rate: 0.18 }, { min: 6000000, max: 7000000, rate: 0.19 }, { min: 7000000, max: Infinity, rate: 0.20 }] },
  AL: null, AK: null, AZ: null, AR: null, CA: null, CO: null, DE: null,
  FL: null, GA: null, ID: null, IN: null, IA: null, KS: null, KY: null,
  LA: null, MI: null, MS: null, MO: null, MT: null, NE: null, NV: null,
  NH: null, NJ: null, NM: null, NC: null, ND: null, OH: null, OK: null,
  PA: null, SC: null, SD: null, TN: null, TX: null, UT: null, VA: null,
  WV: null, WI: null, WY: null,
};

// States with separate inheritance taxes (paid by beneficiary, not estate)
const STATE_INHERITANCE_TAXES = {
  IA: { exemptRelationships: ['spouse', 'child', 'parent', 'grandchild'], rates: { sibling: 0.05, other: 0.10 } },
  KY: { exemptRelationships: ['spouse', 'child', 'parent', 'sibling', 'grandchild'], rates: { aunt_uncle: 0.06, other: 0.16 } },
  MD: { exemptRelationships: ['spouse', 'child', 'parent', 'grandchild', 'sibling', 'stepchild'], rates: { other: 0.10 } },
  NE: { exemptRelationships: ['spouse'], rates: { child: 0.01, sibling: 0.13, other: 0.18 }, thresholds: { child: 100000, sibling: 40000, other: 25000 } },
  NJ: { exemptRelationships: ['spouse', 'child', 'parent', 'grandchild', 'stepchild'], rates: { sibling: 0.11, other: 0.16 } },
  PA: { exemptRelationships: ['spouse'], rates: { child: 0.045, sibling: 0.12, other: 0.15 } },
};

function calculateProgressiveTax(taxableAmount, brackets) {
  let totalTax = 0;
  let remaining = taxableAmount;
  for (const bracket of brackets) {
    const bracketWidth = bracket.max === Infinity ? remaining : Math.min(bracket.max - bracket.min, remaining);
    if (bracketWidth <= 0) break;
    totalTax += bracketWidth * bracket.rate;
    remaining -= bracketWidth;
    if (remaining <= 0) break;
  }
  return totalTax;
}

export class TaxOptimizer {
  constructor(taxYear = 2024) {
    this.taxYear = taxYear;
  }

  calculateOptimalStructure(estate) {
    const totalValue = this._computeEstateValue(estate.assets);
    const jurisdiction = estate.jurisdiction || 'US-CA';
    const [country, stateCode] = jurisdiction.split('-');
    const hasSpouse = estate.beneficiaries?.some(b => b.relationship === 'spouse');
    const federalExemption = this.calculateEstateExemption(estate);

    const currentLiability = this._calculateTotalTax(totalValue, stateCode, federalExemption, hasSpouse, estate.spouseExemptionUsed || 0);

    const strategies = [];

    // Strategy: Maximize unified credit
    const unifiedCreditSavings = Math.min(totalValue, federalExemption) * 0.40;
    strategies.push({
      id: 'unified_credit',
      name: 'Maximize Unified Credit',
      description: `Use the full $${this._fmt(federalExemption)} federal estate tax exemption to shelter assets from tax.`,
      estimatedSavings: unifiedCreditSavings > 0 ? Math.min(unifiedCreditSavings, currentLiability.federal) : 0,
      complexity: 'low',
      timeframe: 'immediate',
    });

    // Strategy: Marital deduction
    if (hasSpouse) {
      const maritalDeductionSavings = currentLiability.federal;
      strategies.push({
        id: 'marital_deduction',
        name: 'Unlimited Marital Deduction',
        description: 'Transfer unlimited assets to surviving spouse tax-free, deferring estate tax until the second death.',
        estimatedSavings: maritalDeductionSavings,
        complexity: 'low',
        timeframe: 'immediate',
      });
    }

    // Strategy: Bypass trust (Credit Shelter / AB Trust)
    if (hasSpouse && totalValue > federalExemption) {
      const bypassAmount = federalExemption;
      const bypassSavings = bypassAmount * 0.40;
      strategies.push({
        id: 'bypass_trust',
        name: 'Credit Shelter (Bypass) Trust',
        description: `Fund a bypass trust with $${this._fmt(bypassAmount)} to use both spouses\' exemptions, sheltering up to $${this._fmt(bypassAmount * 2)} total.`,
        estimatedSavings: Math.min(bypassSavings, currentLiability.total),
        complexity: 'medium',
        timeframe: '1-3 months',
      });
    }

    // Strategy: Annual gifting program
    const numBeneficiaries = estate.beneficiaries?.length || 1;
    const annualExclusion = GIFT_TAX_ANNUAL_EXCLUSION[this.taxYear] || 18000;
    const annualGiftCapacity = annualExclusion * numBeneficiaries * (hasSpouse ? 2 : 1);
    const tenYearGiftSavings = Math.min(annualGiftCapacity * 10, totalValue) * 0.40;
    strategies.push({
      id: 'annual_gifting',
      name: 'Annual Exclusion Gifting Program',
      description: `Gift up to $${this._fmt(annualExclusion)} per person per year ($${this._fmt(annualGiftCapacity)}/year total for ${numBeneficiaries} beneficiaries${hasSpouse ? ' with gift-splitting' : ''}).`,
      estimatedSavings: tenYearGiftSavings,
      complexity: 'low',
      timeframe: 'ongoing (10-year projection)',
    });

    // Strategy: Charitable remainder trust
    const charityEligibleAssets = estate.assets?.filter(a => a.type === 'token' || a.type === 'stock') || [];
    if (charityEligibleAssets.length > 0) {
      const charityValue = charityEligibleAssets.reduce((s, a) => s + (parseFloat(a.value || a.amount || 0)), 0);
      const incomeTaxDeduction = charityValue * 0.30;
      strategies.push({
        id: 'charitable_remainder',
        name: 'Charitable Remainder Trust (CRT)',
        description: `Transfer appreciated assets ($${this._fmt(charityValue)}) into a CRT. Receive an income stream, a charitable deduction, and remove assets from your taxable estate.`,
        estimatedSavings: incomeTaxDeduction + charityValue * 0.40,
        complexity: 'high',
        timeframe: '2-6 months',
      });
    }

    // Strategy: GRAT (Grantor Retained Annuity Trust)
    if (totalValue > federalExemption) {
      const gratValue = totalValue * 0.3;
      const appreciationCapture = gratValue * 0.06 * 5;
      strategies.push({
        id: 'grat',
        name: 'Grantor Retained Annuity Trust (GRAT)',
        description: `Transfer $${this._fmt(gratValue)} into a zeroed-out GRAT. Any appreciation above the IRS hurdle rate passes to beneficiaries tax-free.`,
        estimatedSavings: appreciationCapture * 0.40,
        complexity: 'high',
        timeframe: '3-6 months',
      });
    }

    // Strategy: ILIT (Irrevocable Life Insurance Trust)
    if (totalValue > federalExemption * 0.8) {
      strategies.push({
        id: 'ilit',
        name: 'Irrevocable Life Insurance Trust (ILIT)',
        description: 'Remove life insurance proceeds from your taxable estate by placing them in an ILIT.',
        estimatedSavings: totalValue * 0.10 * 0.40,
        complexity: 'medium',
        timeframe: '1-3 months',
      });
    }

    // Strategy: Dynasty trust for GST
    if (totalValue > federalExemption && numBeneficiaries > 0) {
      const gstExemption = GST_EXEMPTIONS[this.taxYear] || 13610000;
      strategies.push({
        id: 'dynasty_trust',
        name: 'Dynasty Trust (GST Planning)',
        description: `Use the $${this._fmt(gstExemption)} generation-skipping transfer tax exemption to create a multi-generational trust.`,
        estimatedSavings: Math.min(gstExemption, totalValue) * 0.40,
        complexity: 'high',
        timeframe: '3-6 months',
      });
    }

    strategies.sort((a, b) => b.estimatedSavings - a.estimatedSavings);

    const optimizedLiability = this._calculateOptimizedLiability(totalValue, stateCode, federalExemption, hasSpouse, strategies);

    return {
      currentEstateValue: totalValue,
      jurisdiction,
      currentTaxLiability: currentLiability,
      optimizedTaxLiability: optimizedLiability,
      totalSavings: currentLiability.total - optimizedLiability.total,
      strategies,
      exemptionUtilization: Math.min(totalValue / federalExemption, 1),
      effectiveTaxRate: totalValue > 0 ? currentLiability.total / totalValue : 0,
      optimizedEffectiveRate: totalValue > 0 ? optimizedLiability.total / totalValue : 0,
    };
  }

  predictTaxLiability(estate, timeline = { years: [1, 5, 10] }) {
    const totalValue = this._computeEstateValue(estate.assets);
    const jurisdiction = estate.jurisdiction || 'US-CA';
    const [, stateCode] = jurisdiction.split('-');
    const hasSpouse = estate.beneficiaries?.some(b => b.relationship === 'spouse');
    const appreciationRate = estate.appreciationRate || 0.06;
    const inflationRate = estate.inflationRate || 0.03;
    const federalExemption = this.calculateEstateExemption(estate);

    const projections = timeline.years.map(year => {
      const projectedValue = totalValue * Math.pow(1 + appreciationRate, year);
      const projectedExemption = federalExemption * Math.pow(1 + inflationRate, year);
      const clampedExemption = year >= 2 && this.taxYear === 2024 ? Math.min(projectedExemption, FEDERAL_EXEMPTIONS[2026] * Math.pow(1 + inflationRate, year - 2)) : projectedExemption;
      const liability = this._calculateTotalTax(projectedValue, stateCode, clampedExemption, hasSpouse, 0);

      return {
        year,
        projectedEstateValue: Math.round(projectedValue),
        projectedExemption: Math.round(clampedExemption),
        taxableAmount: Math.max(0, Math.round(projectedValue - clampedExemption)),
        federalTax: Math.round(liability.federal),
        stateTax: Math.round(liability.state),
        totalTax: Math.round(liability.total),
        effectiveRate: projectedValue > 0 ? liability.total / projectedValue : 0,
        netToHeirs: Math.round(projectedValue - liability.total),
      };
    });

    const sunsetWarning = this.taxYear <= 2025;

    return {
      baseEstateValue: totalValue,
      assumptions: { appreciationRate, inflationRate, taxYear: this.taxYear },
      projections,
      sunsetWarning: sunsetWarning ? {
        message: 'The Tax Cuts and Jobs Act (TCJA) estate tax exemption is scheduled to sunset after 2025, reducing the exemption from ~$13.6M to ~$7M per person.',
        currentExemption: FEDERAL_EXEMPTIONS[this.taxYear],
        postSunsetExemption: FEDERAL_EXEMPTIONS[2026],
        additionalExposure: Math.max(0, totalValue - FEDERAL_EXEMPTIONS[2026]) - Math.max(0, totalValue - FEDERAL_EXEMPTIONS[this.taxYear]),
      } : null,
    };
  }

  suggestTaxStrategies(estate, goals = {}) {
    const optimal = this.calculateOptimalStructure(estate);
    const totalValue = optimal.currentEstateValue;

    const priorityWeights = {
      taxMinimization: goals.taxMinimization || 0.4,
      assetProtection: goals.assetProtection || 0.2,
      flexibility: goals.flexibility || 0.2,
      simplicity: goals.simplicity || 0.2,
    };

    const complexityScores = { low: 1.0, medium: 0.6, high: 0.3 };

    const rankedStrategies = optimal.strategies.map(strategy => {
      const savingsScore = totalValue > 0 ? (strategy.estimatedSavings / totalValue) : 0;
      const complexityScore = complexityScores[strategy.complexity] || 0.5;

      const compositeScore =
        (savingsScore * priorityWeights.taxMinimization) +
        (complexityScore * 0.5 * priorityWeights.assetProtection) +
        (complexityScore * priorityWeights.flexibility) +
        (complexityScore * priorityWeights.simplicity);

      return {
        ...strategy,
        savingsScore: Math.min(savingsScore, 1),
        complexityScore,
        compositeScore,
        priority: compositeScore > 0.5 ? 'high' : compositeScore > 0.25 ? 'medium' : 'low',
        implementationSteps: this._getImplementationSteps(strategy.id),
      };
    });

    rankedStrategies.sort((a, b) => b.compositeScore - a.compositeScore);

    return {
      strategies: rankedStrategies,
      topRecommendation: rankedStrategies[0] || null,
      totalPotentialSavings: rankedStrategies.reduce((s, r) => s + r.estimatedSavings, 0),
      goals: priorityWeights,
    };
  }

  monitorTaxChanges(jurisdiction) {
    const [, stateCode] = (jurisdiction || 'US-CA').split('-');
    const stateInfo = STATE_ESTATE_TAXES[stateCode];

    const alerts = [];

    if (this.taxYear <= 2025) {
      alerts.push({
        severity: 'critical',
        type: 'federal_sunset',
        message: 'TCJA estate tax exemption sunsets after 2025. Federal exemption will drop from ~$13.6M to ~$7M.',
        actionRequired: 'Consider accelerating gifts or establishing trusts before sunset.',
        deadline: '2025-12-31',
      });
    }

    if (stateCode === 'NY') {
      alerts.push({
        severity: 'warning',
        type: 'ny_cliff',
        message: 'New York has a tax cliff: if the estate exceeds 105% of the exemption, the entire estate is taxable (no exemption applies).',
        actionRequired: 'Keep New York estate below $7,287,000 (105% of $6,940,000) or plan for full taxation.',
      });
    }

    if (stateCode === 'OR') {
      alerts.push({
        severity: 'info',
        type: 'or_low_exemption',
        message: 'Oregon has one of the lowest estate tax exemptions at $1,000,000.',
        actionRequired: 'Consider domicile planning if estate exceeds $1M.',
      });
    }

    if (stateCode === 'MA') {
      alerts.push({
        severity: 'info',
        type: 'ma_low_exemption',
        message: 'Massachusetts has a $2,000,000 estate tax exemption with rates up to 16%.',
        actionRequired: 'Consider lifetime gifting or trust strategies for estates over $2M.',
      });
    }

    const hasInheritanceTax = STATE_INHERITANCE_TAXES[stateCode];
    if (hasInheritanceTax) {
      alerts.push({
        severity: 'warning',
        type: 'state_inheritance_tax',
        message: `${stateCode} imposes an inheritance tax on beneficiaries. Non-exempt beneficiaries may owe up to ${Math.max(...Object.values(hasInheritanceTax.rates)) * 100}%.`,
        actionRequired: 'Review beneficiary relationships and consider strategies to minimize inheritance tax exposure.',
      });
    }

    return {
      jurisdiction,
      stateCode,
      hasStateTax: stateInfo !== null && stateInfo !== undefined,
      hasInheritanceTax: !!hasInheritanceTax,
      currentExemption: stateInfo?.exemption || null,
      federalExemption: FEDERAL_EXEMPTIONS[this.taxYear],
      alerts,
      lastUpdated: new Date().toISOString(),
    };
  }

  calculateEstateExemption(estate) {
    const baseExemption = FEDERAL_EXEMPTIONS[this.taxYear] || FEDERAL_EXEMPTIONS[2024];
    const hasSpouse = estate.beneficiaries?.some(b => b.relationship === 'spouse');
    const deceasedSpouseUnusedExemption = estate.portabilityElection ? (estate.spouseUnusedExemption || 0) : 0;

    const totalExemption = baseExemption + (hasSpouse ? 0 : deceasedSpouseUnusedExemption);

    const jurisdiction = estate.jurisdiction || 'US-CA';
    const [, stateCode] = jurisdiction.split('-');
    const stateInfo = STATE_ESTATE_TAXES[stateCode];

    return {
      federal: totalExemption,
      state: stateInfo?.exemption || null,
      portabilityAvailable: !hasSpouse && estate.portabilityElection,
      portabilityAmount: deceasedSpouseUnusedExemption,
      totalFederalExemption: totalExemption,
      taxYear: this.taxYear,
      sunsetRisk: this.taxYear <= 2025,
    };
  }

  optimizeGiftingSchedule(estate) {
    const totalValue = this._computeEstateValue(estate.assets);
    const annualExclusion = GIFT_TAX_ANNUAL_EXCLUSION[this.taxYear] || 18000;
    const numBeneficiaries = estate.beneficiaries?.length || 1;
    const hasSpouse = estate.beneficiaries?.some(b => b.relationship === 'spouse');
    const giftSplitting = hasSpouse;

    const perPersonPerYear = giftSplitting ? annualExclusion * 2 : annualExclusion;
    const totalAnnualCapacity = perPersonPerYear * numBeneficiaries;

    const appreciationRate = estate.appreciationRate || 0.06;
    const yearsToProject = 10;
    const schedule = [];
    let cumulativeGifted = 0;
    let remainingEstate = totalValue;

    for (let year = 1; year <= yearsToProject; year++) {
      const giftAmount = Math.min(totalAnnualCapacity, remainingEstate);
      cumulativeGifted += giftAmount;
      remainingEstate -= giftAmount;

      const appreciationOnGifted = cumulativeGifted * Math.pow(1 + appreciationRate, year) - cumulativeGifted;
      const taxSaved = giftAmount * 0.40;

      schedule.push({
        year,
        annualGift: Math.round(giftAmount),
        cumulativeGifted: Math.round(cumulativeGifted),
        remainingEstate: Math.round(remainingEstate * (1 + appreciationRate)),
        appreciationRemoved: Math.round(appreciationOnGifted),
        taxSaved: Math.round(taxSaved),
        cumulativeTaxSaved: Math.round(cumulativeGifted * 0.40),
        giftPerBeneficiary: Math.round(giftAmount / numBeneficiaries),
      });

      remainingEstate *= (1 + appreciationRate);
    }

    const lifetimeExemptionUsed = estate.lifetimeGiftsUsed || 0;
    const lifetimeExemptionRemaining = (FEDERAL_EXEMPTIONS[this.taxYear] || 13610000) - lifetimeExemptionUsed;

    return {
      annualExclusion,
      giftSplitting,
      perPersonPerYear,
      totalAnnualCapacity,
      numBeneficiaries,
      schedule,
      totalTaxSaved: schedule[schedule.length - 1]?.cumulativeTaxSaved || 0,
      lifetimeExemption: {
        total: FEDERAL_EXEMPTIONS[this.taxYear],
        used: lifetimeExemptionUsed,
        remaining: lifetimeExemptionRemaining,
      },
      recommendations: this._giftingRecommendations(totalValue, totalAnnualCapacity, lifetimeExemptionRemaining),
    };
  }

  calculateCharitableDeductions(estate, donations = []) {
    const totalValue = this._computeEstateValue(estate.assets);
    const agi = estate.adjustedGrossIncome || totalValue * 0.05;

    const results = donations.map(donation => {
      const donationValue = donation.value || 0;
      const assetType = donation.assetType || 'cash';
      const holdingPeriod = donation.holdingPeriodMonths || 12;
      const isLongTerm = holdingPeriod > 12;
      const costBasis = donation.costBasis || donationValue * 0.5;

      let deductionLimit;
      let deductionValue;
      let capitalGainsSaved = 0;

      if (assetType === 'cash') {
        deductionLimit = agi * 0.60;
        deductionValue = Math.min(donationValue, deductionLimit);
      } else if (isLongTerm) {
        deductionLimit = agi * 0.30;
        deductionValue = Math.min(donationValue, deductionLimit);
        capitalGainsSaved = (donationValue - costBasis) * 0.238;
      } else {
        deductionLimit = agi * 0.50;
        deductionValue = Math.min(costBasis, deductionLimit);
      }

      const incomeTaxBenefit = deductionValue * 0.37;
      const estateTaxBenefit = donationValue * 0.40;
      const carryforwardYears = deductionValue < donationValue ? Math.min(5, Math.ceil((donationValue - deductionValue) / deductionLimit)) : 0;

      return {
        organization: donation.organization || 'Unnamed Charity',
        donationType: assetType,
        donationValue: Math.round(donationValue),
        deductionValue: Math.round(deductionValue),
        deductionLimit: Math.round(deductionLimit),
        incomeTaxBenefit: Math.round(incomeTaxBenefit),
        estateTaxBenefit: Math.round(estateTaxBenefit),
        capitalGainsSaved: Math.round(capitalGainsSaved),
        totalBenefit: Math.round(incomeTaxBenefit + estateTaxBenefit + capitalGainsSaved),
        carryforwardYears,
        effectiveCostOfGiving: Math.round(donationValue - incomeTaxBenefit - capitalGainsSaved),
      };
    });

    const totalDonations = results.reduce((s, r) => s + r.donationValue, 0);
    const totalBenefit = results.reduce((s, r) => s + r.totalBenefit, 0);

    return {
      donations: results,
      totalDonations,
      totalBenefit,
      estateReduction: totalDonations,
      effectiveTaxRate: totalDonations > 0 ? (totalDonations - totalBenefit) / totalDonations : 0,
      recommendation: totalValue > (FEDERAL_EXEMPTIONS[this.taxYear] || 13610000)
        ? 'Charitable giving is highly beneficial for your estate size. Consider donor-advised funds or charitable remainder trusts for maximum impact.'
        : 'Charitable giving provides income tax benefits. Consider bunching donations in a single year to exceed the standard deduction.',
    };
  }

  _computeEstateValue(assets) {
    if (!assets || assets.length === 0) return 0;
    return assets.reduce((total, asset) => {
      const value = parseFloat(asset.value || asset.amount || 0);
      return total + (isNaN(value) ? 0 : value);
    }, 0);
  }

  _calculateTotalTax(estateValue, stateCode, federalExemption, hasSpouse, spouseExemptionUsed) {
    const exemption = typeof federalExemption === 'object' ? federalExemption.federal || federalExemption.totalFederalExemption : federalExemption;
    const maritalDeduction = hasSpouse ? estateValue : 0;
    const taxableEstate = Math.max(0, estateValue - maritalDeduction - exemption);
    const federalTax = calculateProgressiveTax(taxableEstate, FEDERAL_ESTATE_TAX_BRACKETS_2024);

    let stateTax = 0;
    const stateInfo = STATE_ESTATE_TAXES[stateCode];
    if (stateInfo) {
      const stateTaxable = Math.max(0, estateValue - (hasSpouse ? estateValue : 0) - stateInfo.exemption);
      if (stateCode === 'NY' && estateValue > stateInfo.exemption * 1.05 && !hasSpouse) {
        stateTax = calculateProgressiveTax(estateValue, stateInfo.brackets);
      } else {
        stateTax = calculateProgressiveTax(stateTaxable, stateInfo.brackets);
      }
    }

    return {
      federal: Math.round(federalTax),
      state: Math.round(stateTax),
      total: Math.round(federalTax + stateTax),
      effectiveRate: estateValue > 0 ? (federalTax + stateTax) / estateValue : 0,
    };
  }

  _calculateOptimizedLiability(totalValue, stateCode, federalExemption, hasSpouse, strategies) {
    const exemption = typeof federalExemption === 'object' ? federalExemption.federal || federalExemption.totalFederalExemption : federalExemption;
    let reducedEstate = totalValue;

    for (const strategy of strategies.slice(0, 3)) {
      if (strategy.id === 'annual_gifting') {
        reducedEstate -= Math.min(strategy.estimatedSavings / 0.40, reducedEstate * 0.15);
      } else if (strategy.id === 'charitable_remainder') {
        reducedEstate -= strategy.estimatedSavings / 0.70;
      } else if (strategy.id === 'grat') {
        reducedEstate -= strategy.estimatedSavings / 0.40;
      }
    }

    reducedEstate = Math.max(0, reducedEstate);
    return this._calculateTotalTax(reducedEstate, stateCode, exemption, hasSpouse, 0);
  }

  _getImplementationSteps(strategyId) {
    const steps = {
      unified_credit: ['Review current lifetime gift usage', 'File IRS Form 706 at death to claim exemption', 'Coordinate with estate attorney for proper election'],
      marital_deduction: ['Ensure assets are titled correctly', 'Review beneficiary designations', 'Consider QTIP trust for control provisions'],
      bypass_trust: ['Draft bypass trust agreement with estate attorney', 'Fund trust with assets up to exemption amount', 'Appoint trustee and define distribution standards', 'File annual trust tax return (Form 1041)'],
      annual_gifting: ['Set up annual gifting calendar', 'Document each gift for records', 'Consider Crummey notices for trust gifts', 'File Form 709 for gifts exceeding annual exclusion'],
      charitable_remainder: ['Select qualified charitable organization', 'Draft CRT agreement with attorney', 'Transfer appreciated assets to trust', 'Set annuity or unitrust payout rate', 'File Form 5227 annually'],
      grat: ['Determine optimal GRAT term and annuity rate', 'Draft GRAT agreement using IRS Section 7520 rate', 'Transfer assets to GRAT', 'Make required annuity payments', 'File Form 709 for remainder interest gift'],
      ilit: ['Create irrevocable life insurance trust', 'Transfer existing policies or purchase new ones', 'Send Crummey notices for premium payments', 'Ensure three-year rule compliance for transferred policies'],
      dynasty_trust: ['Draft dynasty trust in favorable jurisdiction', 'Allocate GST exemption on Form 709', 'Fund trust with assets', 'Select trustee with multigenerational experience'],
    };
    return steps[strategyId] || ['Consult with qualified estate planning attorney'];
  }

  _giftingRecommendations(totalValue, annualCapacity, lifetimeRemaining) {
    const recs = [];
    if (totalValue > (FEDERAL_EXEMPTIONS[this.taxYear] || 13610000)) {
      recs.push('Your estate exceeds the federal exemption. Start an aggressive gifting program immediately.');
    }
    if (this.taxYear <= 2025) {
      recs.push('Consider making larger gifts before the 2026 TCJA sunset reduces the lifetime exemption.');
    }
    if (lifetimeRemaining > annualCapacity * 5) {
      recs.push('You have significant lifetime exemption remaining. Consider large gifts to irrevocable trusts.');
    }
    if (recs.length === 0) {
      recs.push('Maintain annual exclusion gifts to consistently reduce your taxable estate.');
    }
    return recs;
  }

  _fmt(n) {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
  }
}

export default TaxOptimizer;
