const LIFE_STAGES = {
  infant: { minAge: 0, maxAge: 4, label: 'Infant/Toddler' },
  child: { minAge: 5, maxAge: 12, label: 'Child' },
  teenager: { minAge: 13, maxAge: 17, label: 'Teenager' },
  young_adult: { minAge: 18, maxAge: 25, label: 'Young Adult' },
  adult: { minAge: 26, maxAge: 44, label: 'Adult' },
  middle_aged: { minAge: 45, maxAge: 64, label: 'Middle-Aged' },
  senior: { minAge: 65, maxAge: 79, label: 'Senior' },
  elderly: { minAge: 80, maxAge: 120, label: 'Elderly' },
};

const EDUCATION_COSTS = {
  public_k12: { annualCost: 13000, years: 13, inflationRate: 0.04 },
  private_k12: { annualCost: 28000, years: 13, inflationRate: 0.04 },
  public_university: { annualCost: 27000, years: 4, inflationRate: 0.05 },
  private_university: { annualCost: 58000, years: 4, inflationRate: 0.05 },
  graduate: { annualCost: 45000, years: 2, inflationRate: 0.05 },
  professional: { annualCost: 65000, years: 3, inflationRate: 0.05 },
  trade_school: { annualCost: 15000, years: 2, inflationRate: 0.03 },
};

// Annual healthcare costs by age bracket (2024 US averages)
const HEALTHCARE_COSTS_BY_AGE = [
  { minAge: 0, maxAge: 4, annual: 4500, growthRate: 0.055 },
  { minAge: 5, maxAge: 17, annual: 3200, growthRate: 0.055 },
  { minAge: 18, maxAge: 25, annual: 3800, growthRate: 0.055 },
  { minAge: 26, maxAge: 34, annual: 5200, growthRate: 0.055 },
  { minAge: 35, maxAge: 44, annual: 6800, growthRate: 0.055 },
  { minAge: 45, maxAge: 54, annual: 9200, growthRate: 0.06 },
  { minAge: 55, maxAge: 64, annual: 12500, growthRate: 0.065 },
  { minAge: 65, maxAge: 74, annual: 15000, growthRate: 0.07 },
  { minAge: 75, maxAge: 84, annual: 20000, growthRate: 0.07 },
  { minAge: 85, maxAge: 120, annual: 28000, growthRate: 0.07 },
];

const HOUSING_COSTS_BY_REGION = {
  northeast: { monthly: 2200, annualIncrease: 0.04 },
  southeast: { monthly: 1500, annualIncrease: 0.035 },
  midwest: { monthly: 1300, annualIncrease: 0.03 },
  southwest: { monthly: 1600, annualIncrease: 0.04 },
  west: { monthly: 2500, annualIncrease: 0.045 },
  pacific: { monthly: 2800, annualIncrease: 0.05 },
  national: { monthly: 1800, annualIncrease: 0.04 },
};

const LIVING_EXPENSES_BY_STAGE = {
  infant: { monthly: 1200, category: 'childcare & basics' },
  child: { monthly: 1000, category: 'activities & basics' },
  teenager: { monthly: 1400, category: 'activities, clothing, food' },
  young_adult: { monthly: 2200, category: 'living expenses' },
  adult: { monthly: 3000, category: 'full living expenses' },
  middle_aged: { monthly: 3500, category: 'full living expenses' },
  senior: { monthly: 2800, category: 'retirement living' },
  elderly: { monthly: 3200, category: 'assisted living' },
};

function getAge(birthDate) {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

function getLifeStage(age) {
  for (const [key, stage] of Object.entries(LIFE_STAGES)) {
    if (age >= stage.minAge && age <= stage.maxAge) {
      return { key, ...stage };
    }
  }
  return { key: 'adult', ...LIFE_STAGES.adult };
}

function getHealthcareBracket(age) {
  for (const bracket of HEALTHCARE_COSTS_BY_AGE) {
    if (age >= bracket.minAge && age <= bracket.maxAge) {
      return bracket;
    }
  }
  return HEALTHCARE_COSTS_BY_AGE[HEALTHCARE_COSTS_BY_AGE.length - 1];
}

export class BeneficiaryAnalyzer {
  constructor(config = {}) {
    this.inflationRate = config.inflationRate || 0.03;
    this.discountRate = config.discountRate || 0.05;
  }

  assessNeeds(beneficiary) {
    const age = beneficiary.age || (beneficiary.birthDate ? getAge(beneficiary.birthDate) : 30);
    const stage = getLifeStage(age);
    const region = beneficiary.region || 'national';

    const education = this._assessEducationNeeds(age, beneficiary);
    const healthcare = this._assessHealthcareNeeds(age, beneficiary);
    const housing = this._assessHousingNeeds(age, region, beneficiary);
    const living = this._assessLivingExpenseNeeds(stage, beneficiary);

    const totalImmediate = education.immediateNeed + healthcare.immediateNeed + housing.immediateNeed + living.immediateNeed;
    const totalLifetime = education.lifetimeCost + healthcare.lifetimeCost + housing.lifetimeCost + living.lifetimeCost;

    const hasSpecialNeeds = beneficiary.specialNeeds || false;
    const specialNeedsSurcharge = hasSpecialNeeds ? totalLifetime * 0.35 : 0;

    return {
      beneficiary: {
        name: beneficiary.name || 'Unknown',
        age,
        relationship: beneficiary.relationship || 'unknown',
        stage: stage.label,
      },
      needs: {
        education,
        healthcare,
        housing,
        living,
      },
      summary: {
        totalImmediate: Math.round(totalImmediate),
        totalLifetime: Math.round(totalLifetime + specialNeedsSurcharge),
        annualNeed: Math.round((totalLifetime + specialNeedsSurcharge) / Math.max(1, 85 - age)),
        specialNeedsSurcharge: Math.round(specialNeedsSurcharge),
        hasSpecialNeeds,
        urgency: this._calculateUrgency(age, stage, beneficiary),
      },
    };
  }

  predictFutureNeeds(beneficiary, years = 10) {
    const age = beneficiary.age || (beneficiary.birthDate ? getAge(beneficiary.birthDate) : 30);
    const region = beneficiary.region || 'national';

    const projections = [];
    for (let y = 0; y <= years; y++) {
      const futureAge = age + y;
      const stage = getLifeStage(futureAge);
      const inflationMultiplier = Math.pow(1 + this.inflationRate, y);

      const educationCost = this._annualEducationCost(futureAge, beneficiary) * inflationMultiplier;
      const healthcareCost = this._annualHealthcareCost(futureAge) * inflationMultiplier;
      const housingCost = this._annualHousingCost(region, y);
      const livingCost = (LIVING_EXPENSES_BY_STAGE[stage.key]?.monthly || 2500) * 12 * inflationMultiplier;

      const total = educationCost + healthcareCost + housingCost + livingCost;

      projections.push({
        year: y,
        age: futureAge,
        stage: stage.label,
        education: Math.round(educationCost),
        healthcare: Math.round(healthcareCost),
        housing: Math.round(housingCost),
        living: Math.round(livingCost),
        total: Math.round(total),
        inflationMultiplier: Math.round(inflationMultiplier * 1000) / 1000,
      });
    }

    const totalFutureNeeds = projections.reduce((s, p) => s + p.total, 0);
    const pvFutureNeeds = projections.reduce((s, p) => {
      return s + p.total / Math.pow(1 + this.discountRate, p.year);
    }, 0);

    return {
      beneficiary: { name: beneficiary.name, age, relationship: beneficiary.relationship },
      projections,
      totalFutureNeeds: Math.round(totalFutureNeeds),
      presentValueOfNeeds: Math.round(pvFutureNeeds),
      averageAnnualNeed: Math.round(totalFutureNeeds / Math.max(1, years)),
      peakYear: projections.length > 0 ? projections.reduce((max, p) => p.total > max.total ? p : max, projections[0]) : null,
    };
  }

  calculateOptimalAllocation(beneficiaries) {
    if (!beneficiaries || beneficiaries.length === 0) return { allocations: [] };

    const assessments = beneficiaries.map(b => ({
      beneficiary: b,
      assessment: this.assessNeeds(b),
    }));

    const totalNeed = assessments.reduce((s, a) => s + a.assessment.summary.totalLifetime, 0);

    const allocations = assessments.map(({ beneficiary, assessment }) => {
      const needWeight = totalNeed > 0 ? assessment.summary.totalLifetime / totalNeed : 1 / beneficiaries.length;

      const URGENCY_MULTIPLIERS = { critical: 1.3, high: 1.15, medium: 1.0, low: 0.85 };
      const urgencyMultiplier = URGENCY_MULTIPLIERS[assessment.summary.urgency] ?? 0.85;

      const dependencyMultiplier = this._dependencyMultiplier(assessment.beneficiary.age, beneficiary.relationship);

      const rawWeight = needWeight * urgencyMultiplier * dependencyMultiplier;

      return {
        beneficiary: {
          name: beneficiary.name || 'Unknown',
          age: assessment.beneficiary.age,
          relationship: beneficiary.relationship,
          stage: assessment.beneficiary.stage,
        },
        needWeight: Math.round(needWeight * 10000) / 10000,
        urgencyMultiplier,
        dependencyMultiplier,
        rawWeight,
        totalLifetimeNeed: Math.round(assessment.summary.totalLifetime),
        annualNeed: Math.round(assessment.summary.annualNeed),
        urgency: assessment.summary.urgency,
      };
    });

    const totalRawWeight = allocations.reduce((s, a) => s + a.rawWeight, 0);
    allocations.forEach(a => {
      a.recommendedPercentage = totalRawWeight > 0
        ? Math.round((a.rawWeight / totalRawWeight) * 10000) / 100
        : Math.round(10000 / allocations.length) / 100;
    });

    const currentAllocations = beneficiaries.map(b => b.percentage || 0);
    const totalCurrent = currentAllocations.reduce((s, p) => s + p, 0);

    const deviations = allocations.map((a, i) => ({
      name: a.beneficiary.name,
      current: totalCurrent > 0 ? currentAllocations[i] : null,
      recommended: a.recommendedPercentage,
      deviation: totalCurrent > 0 ? a.recommendedPercentage - currentAllocations[i] : null,
    }));

    return {
      allocations,
      deviations,
      totalNeed: Math.round(totalNeed),
      methodology: 'Need-weighted allocation with urgency and dependency adjustments',
    };
  }

  generateNeedReport(beneficiary) {
    const assessment = this.assessNeeds(beneficiary);
    const futureNeeds = this.predictFutureNeeds(beneficiary, 20);

    return {
      ...assessment,
      futureProjections: futureNeeds,
      recommendations: this._generateRecommendations(assessment, futureNeeds),
      riskFactors: this._identifyRiskFactors(beneficiary, assessment),
    };
  }

  rankBeneficiariesByNeed(beneficiaries) {
    if (!beneficiaries || beneficiaries.length === 0) return [];

    const ranked = beneficiaries.map(b => {
      const assessment = this.assessNeeds(b);
      const urgencyScore = assessment.summary.urgency === 'critical' ? 4
        : assessment.summary.urgency === 'high' ? 3
        : assessment.summary.urgency === 'medium' ? 2 : 1;

      const needScore = assessment.summary.totalLifetime;
      const dependencyScore = this._dependencyMultiplier(assessment.beneficiary.age, b.relationship);
      const compositeScore = (urgencyScore * 0.3) + (Math.log10(needScore + 1) * 0.4) + (dependencyScore * 0.3);

      return {
        beneficiary: { name: b.name, age: assessment.beneficiary.age, relationship: b.relationship, stage: assessment.beneficiary.stage },
        urgency: assessment.summary.urgency,
        urgencyScore,
        totalLifetimeNeed: Math.round(assessment.summary.totalLifetime),
        annualNeed: Math.round(assessment.summary.annualNeed),
        dependencyScore,
        compositeScore: Math.round(compositeScore * 100) / 100,
      };
    });

    ranked.sort((a, b) => b.compositeScore - a.compositeScore);
    ranked.forEach((r, i) => { r.rank = i + 1; });

    return ranked;
  }

  projectEducationCosts(beneficiary) {
    const age = beneficiary.age || (beneficiary.birthDate ? getAge(beneficiary.birthDate) : 10);
    const educationPlan = beneficiary.educationPlan || 'public_university';
    const phases = [];

    if (age < 18) {
      const schoolType = beneficiary.privateSchool ? 'private_k12' : 'public_k12';
      const schoolCosts = EDUCATION_COSTS[schoolType];
      const yearsRemaining = Math.max(0, 18 - age);
      const startGrade = Math.max(0, age - 5);

      let totalK12 = 0;
      for (let y = 0; y < yearsRemaining; y++) {
        const inflated = schoolCosts.annualCost * Math.pow(1 + schoolCosts.inflationRate, y);
        totalK12 += inflated;
      }

      phases.push({
        phase: schoolType === 'private_k12' ? 'Private K-12' : 'Public K-12',
        startAge: age,
        endAge: 18,
        yearsRemaining,
        annualCost: schoolCosts.annualCost,
        totalProjectedCost: Math.round(totalK12),
        inflationRate: schoolCosts.inflationRate,
      });
    }

    const higherEdTypes = [];
    if (educationPlan === 'public_university' || educationPlan === 'private_university') {
      higherEdTypes.push(educationPlan);
    } else if (educationPlan === 'graduate') {
      higherEdTypes.push('public_university', 'graduate');
    } else if (educationPlan === 'professional') {
      higherEdTypes.push('public_university', 'professional');
    } else if (educationPlan === 'trade_school') {
      higherEdTypes.push('trade_school');
    }

    let currentStartAge = Math.max(age, 18);
    for (const edType of higherEdTypes) {
      const costs = EDUCATION_COSTS[edType];
      if (!costs) continue;

      const yearsUntilStart = Math.max(0, currentStartAge - age);
      let totalCost = 0;
      for (let y = 0; y < costs.years; y++) {
        const inflated = costs.annualCost * Math.pow(1 + costs.inflationRate, yearsUntilStart + y);
        totalCost += inflated;
      }

      phases.push({
        phase: edType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        startAge: currentStartAge,
        endAge: currentStartAge + costs.years,
        years: costs.years,
        annualCost: costs.annualCost,
        totalProjectedCost: Math.round(totalCost),
        inflationRate: costs.inflationRate,
      });

      currentStartAge += costs.years;
    }

    const grandTotal = phases.reduce((s, p) => s + p.totalProjectedCost, 0);

    return {
      beneficiary: { name: beneficiary.name, age, educationPlan },
      phases,
      totalProjectedCost: Math.round(grandTotal),
      fundingGap: Math.round(grandTotal - (beneficiary.educationSavings || 0)),
      educationSavings: beneficiary.educationSavings || 0,
      monthlyContributionNeeded: this._monthlyContributionFor529(grandTotal, age, beneficiary.educationSavings || 0),
    };
  }

  projectHealthcareCosts(beneficiary, projectionAge = null) {
    const currentAge = beneficiary.age || (beneficiary.birthDate ? getAge(beneficiary.birthDate) : 30);
    const targetAge = projectionAge || 85;
    const years = Math.max(1, targetAge - currentAge);

    const projections = [];
    let cumulativeCost = 0;

    for (let y = 0; y < years; y++) {
      const age = currentAge + y;
      const bracket = getHealthcareBracket(age);
      const inflated = bracket.annual * Math.pow(1 + bracket.growthRate, y);

      const hasChronicCondition = beneficiary.chronicConditions?.length > 0;
      const conditionMultiplier = hasChronicCondition ? 1.5 : 1.0;
      const smokingMultiplier = beneficiary.smokingStatus === 'smoker' ? 1.3 : 1.0;

      const adjustedCost = inflated * conditionMultiplier * smokingMultiplier;
      cumulativeCost += adjustedCost;

      if (y % 5 === 0 || y === years - 1) {
        projections.push({
          age,
          year: y,
          annualCost: Math.round(adjustedCost),
          cumulativeCost: Math.round(cumulativeCost),
          bracket: `${bracket.minAge}-${bracket.maxAge}`,
          growthRate: bracket.growthRate,
        });
      }
    }

    const medicareCoverage = currentAge < 65 ? {
      yearsUntilMedicare: 65 - currentAge,
      preMedicareCost: Math.round(projections.filter(p => p.age < 65).reduce((s, p) => s + p.annualCost, 0)),
    } : { yearsUntilMedicare: 0, preMedicareCost: 0 };

    return {
      beneficiary: { name: beneficiary.name, age: currentAge },
      projectionToAge: targetAge,
      projections,
      totalLifetimeHealthcare: Math.round(cumulativeCost),
      averageAnnualCost: Math.round(cumulativeCost / years),
      peakCostAge: projections.reduce((max, p) => p.annualCost > max.annualCost ? p : max, projections[0]),
      medicare: medicareCoverage,
      adjustments: {
        chronicConditions: beneficiary.chronicConditions || [],
        smokingStatus: beneficiary.smokingStatus || 'non-smoker',
      },
    };
  }

  _assessEducationNeeds(age, beneficiary) {
    if (age >= 30 || beneficiary.educationComplete) {
      return { immediateNeed: 0, lifetimeCost: 0, description: 'Education complete' };
    }

    const projection = this.projectEducationCosts(beneficiary);
    const immediatePhase = projection.phases[0];

    return {
      immediateNeed: immediatePhase ? immediatePhase.annualCost : 0,
      lifetimeCost: projection.totalProjectedCost,
      phases: projection.phases.length,
      description: `${projection.phases.map(p => p.phase).join(' → ')}`,
      fundingGap: projection.fundingGap,
    };
  }

  _assessHealthcareNeeds(age, beneficiary) {
    const bracket = getHealthcareBracket(age);
    const projection = this.projectHealthcareCosts(beneficiary);

    return {
      immediateNeed: bracket.annual,
      lifetimeCost: projection.totalLifetimeHealthcare,
      annualGrowthRate: bracket.growthRate,
      description: `Age ${age}: $${bracket.annual.toLocaleString()}/year, growing at ${(bracket.growthRate * 100).toFixed(1)}%`,
    };
  }

  _assessHousingNeeds(age, region, beneficiary) {
    const regionData = HOUSING_COSTS_BY_REGION[region] || HOUSING_COSTS_BY_REGION.national;
    const annualCost = regionData.monthly * 12;

    const ownsHome = beneficiary.ownsHome || false;
    const adjustedCost = ownsHome ? annualCost * 0.3 : annualCost;

    const yearsOfNeed = Math.max(1, 85 - age);
    let lifetimeCost = 0;
    for (let y = 0; y < yearsOfNeed; y++) {
      lifetimeCost += adjustedCost * Math.pow(1 + regionData.annualIncrease, y);
    }

    return {
      immediateNeed: Math.round(adjustedCost),
      lifetimeCost: Math.round(lifetimeCost),
      monthlyRent: regionData.monthly,
      region,
      ownsHome,
      annualIncrease: regionData.annualIncrease,
      description: ownsHome ? `Homeowner in ${region}: maintenance/taxes` : `Renting in ${region}: $${regionData.monthly}/mo`,
    };
  }

  _assessLivingExpenseNeeds(stage, beneficiary) {
    const stageData = LIVING_EXPENSES_BY_STAGE[stage.key] || LIVING_EXPENSES_BY_STAGE.adult;
    const annualCost = stageData.monthly * 12;
    const age = beneficiary.age || (beneficiary.birthDate ? getAge(beneficiary.birthDate) : 30);
    const yearsOfNeed = Math.max(1, 85 - age);

    let lifetimeCost = 0;
    for (let y = 0; y < yearsOfNeed; y++) {
      const futureStage = getLifeStage(age + y);
      const futureData = LIVING_EXPENSES_BY_STAGE[futureStage.key] || stageData;
      lifetimeCost += futureData.monthly * 12 * Math.pow(1 + this.inflationRate, y);
    }

    return {
      immediateNeed: annualCost,
      lifetimeCost: Math.round(lifetimeCost),
      monthlyExpense: stageData.monthly,
      category: stageData.category,
      description: `${stage.label}: $${stageData.monthly.toLocaleString()}/mo (${stageData.category})`,
    };
  }

  _annualEducationCost(age, beneficiary) {
    if (age >= 30) return 0;
    if (age < 5) return 0;

    if (age >= 5 && age < 18) {
      const type = beneficiary.privateSchool ? 'private_k12' : 'public_k12';
      return EDUCATION_COSTS[type].annualCost;
    }

    if (age >= 18 && age < 22) {
      const plan = beneficiary.educationPlan || 'public_university';
      const costs = EDUCATION_COSTS[plan] || EDUCATION_COSTS.public_university;
      return costs.annualCost;
    }

    if (age >= 22 && age < 25) {
      if (beneficiary.educationPlan === 'graduate') return EDUCATION_COSTS.graduate.annualCost;
      if (beneficiary.educationPlan === 'professional') return EDUCATION_COSTS.professional.annualCost;
    }

    return 0;
  }

  _annualHealthcareCost(age) {
    return getHealthcareBracket(age).annual;
  }

  _annualHousingCost(region, yearsOut) {
    const regionData = HOUSING_COSTS_BY_REGION[region] || HOUSING_COSTS_BY_REGION.national;
    return regionData.monthly * 12 * Math.pow(1 + regionData.annualIncrease, yearsOut);
  }

  _calculateUrgency(age, stage, beneficiary) {
    if (age < 5 || beneficiary.specialNeeds) return 'critical';
    if (age < 18) return 'high';
    if (age < 26) return 'medium';
    if (age >= 75) return 'high';
    return 'low';
  }

  _dependencyMultiplier(age, relationship) {
    let base = 1.0;

    if (age < 18) base = 1.5;
    else if (age < 26) base = 1.2;
    else if (age >= 75) base = 1.3;

    if (relationship === 'child' || relationship === 'minor_child') base *= 1.2;
    else if (relationship === 'spouse') base *= 1.1;
    else if (relationship === 'parent') base *= 1.0;
    else if (relationship === 'sibling') base *= 0.9;

    return Math.round(base * 100) / 100;
  }

  _monthlyContributionFor529(totalCost, currentAge, currentSavings) {
    const yearsUntilCollege = Math.max(1, 18 - currentAge);
    const months = yearsUntilCollege * 12;
    const monthlyRate = 0.06 / 12;

    const futureValueOfSavings = currentSavings * Math.pow(1 + monthlyRate, months);
    const remainingNeed = Math.max(0, totalCost - futureValueOfSavings);

    if (remainingNeed <= 0) return 0;

    const monthlyPayment = remainingNeed * (monthlyRate / (Math.pow(1 + monthlyRate, months) - 1));
    return Math.round(monthlyPayment);
  }

  _generateRecommendations(assessment, futureNeeds) {
    const recs = [];
    const age = assessment.beneficiary.age;

    if (assessment.needs.education.lifetimeCost > 0) {
      recs.push({
        category: 'education',
        priority: age < 10 ? 'high' : 'medium',
        recommendation: `Start or increase 529 plan contributions. Projected education costs: $${assessment.needs.education.lifetimeCost.toLocaleString()}.`,
      });
    }

    if (age < 65 && assessment.needs.healthcare.lifetimeCost > 500000) {
      recs.push({
        category: 'healthcare',
        priority: 'medium',
        recommendation: `Consider an HSA-eligible health plan to build tax-advantaged healthcare savings. Projected lifetime costs: $${assessment.needs.healthcare.lifetimeCost.toLocaleString()}.`,
      });
    }

    if (assessment.summary.hasSpecialNeeds) {
      recs.push({
        category: 'special_needs',
        priority: 'critical',
        recommendation: 'Establish a Special Needs Trust (SNT) to provide for this beneficiary without jeopardizing government benefits eligibility.',
      });
    }

    if (futureNeeds.peakYear) {
      recs.push({
        category: 'planning',
        priority: 'low',
        recommendation: `Peak expenses projected at age ${futureNeeds.peakYear.age} ($${futureNeeds.peakYear.total.toLocaleString()}/year). Plan distributions accordingly.`,
      });
    }

    return recs;
  }

  _identifyRiskFactors(beneficiary, assessment) {
    const risks = [];

    if (assessment.beneficiary.age < 18) {
      risks.push({ factor: 'Minor beneficiary', severity: 'high', mitigation: 'Appoint guardian and establish custodial trust' });
    }

    if (assessment.summary.hasSpecialNeeds) {
      risks.push({ factor: 'Special needs', severity: 'critical', mitigation: 'Use Special Needs Trust to protect benefits eligibility' });
    }

    if (assessment.needs.education.fundingGap > 0) {
      risks.push({ factor: 'Education funding gap', severity: 'medium', mitigation: `$${assessment.needs.education.fundingGap.toLocaleString()} gap - increase savings rate` });
    }

    if (beneficiary.relationship === 'spouse' && assessment.beneficiary.age > 60) {
      risks.push({ factor: 'Surviving spouse care', severity: 'high', mitigation: 'Consider long-term care insurance or dedicated care fund' });
    }

    return risks;
  }
}

export default BeneficiaryAnalyzer;
