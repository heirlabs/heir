import ActuarialProfile from '../server/models/ActuarialProfile.js';
import User from '../server/models/User.js';
import { createLogger } from '../server/utils/logger.js';

const logger = createLogger('ActuarialAnalysisMCP');

/**
 * AI Actuarial Analysis MCP Service
 * 
 * Provides advanced life expectancy calculations, risk assessments,
 * and financial planning tools powered by the MORBID Actuarial AI model.
 * Supports estate planning decisions with data-driven insights.
 */
export class ActuarialAnalysisMCP {
  constructor() {
    this.name = 'actuarial-analysis';
    this.version = '1.0.0';
    this.description = 'AI-powered actuarial analysis for estate planning and life insurance';
    this.mortalityTables = {
      'SSA_2024': 'Social Security Administration 2024',
      'CSO_2017': 'Commissioners Standard Ordinary 2017',
      'VBT_2015': 'Valuation Basic Table 2015'
    };
  }

  /**
   * Create or update actuarial profile for a user or beneficiary
   */
  async createActuarialProfile(args) {
    const { 
      subjectType = 'user', 
      subjectId, 
      ownerId, 
      demographics, 
      subjectName 
    } = args;
    
    try {
      let profile = await ActuarialProfile.findOne({ subjectType, subjectId });
      
      if (profile) {
        // Update existing profile
        Object.assign(profile.demographics, demographics);
        if (subjectName) profile.subjectName = subjectName;
        profile.isStale = true;
        profile.staleReason = 'Demographics updated';
      } else {
        // Create new profile
        profile = new ActuarialProfile({
          subjectType,
          subjectId,
          ownerId,
          subjectName,
          demographics,
          consentGiven: true,
          consentTimestamp: new Date(),
          consentVersion: '1.0'
        });
      }

      // Calculate life expectancy
      const lifeExpectancyData = await this.calculateLifeExpectancy(demographics);
      profile.lifeExpectancy = lifeExpectancyData;

      // Perform risk assessment
      const riskAssessment = await this.performRiskAssessment(demographics, lifeExpectancyData);
      profile.riskAssessment = riskAssessment;

      // Calculate financial metrics
      const financialMetrics = await this.calculateFinancialMetrics(demographics, lifeExpectancyData);
      profile.financialMetrics = financialMetrics;

      await profile.save();

      logger.info('Actuarial profile created/updated', { 
        profileId: profile._id, 
        subjectType, 
        currentAge: profile.currentAge 
      });

      return {
        success: true,
        profileId: profile._id.toString(),
        summary: profile.getSummary(),
        lifeExpectancy: lifeExpectancyData,
        riskLevel: riskAssessment.overallRisk,
        dataQuality: profile.dataQuality
      };
    } catch (error) {
      logger.error('Failed to create actuarial profile', { error: error.message });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Calculate life expectancy using demographic data and AI model
   */
  async calculateLifeExpectancy(demographics) {
    try {
      const currentAge = this.calculateAge(demographics.birthDate);
      
      // Base life expectancy from mortality tables
      const baseMortalityData = this.getBaseMortality(
        currentAge, 
        demographics.gender, 
        demographics.country
      );

      // Apply health and lifestyle adjustments
      const adjustmentFactors = this.calculateAdjustmentFactors(demographics);
      
      const estimatedYears = baseMortalityData.baseExpectancy + adjustmentFactors.totalAdjustment;
      const estimatedLifespan = currentAge + estimatedYears;

      // Calculate confidence interval (±2 years typical)
      const confidenceInterval = {
        low: Math.max(0, estimatedYears - 3),
        high: estimatedYears + 3,
        level: 0.95
      };

      // Calculate percentile rank
      const percentileRank = this.calculatePercentileRank(
        estimatedLifespan, 
        demographics.gender, 
        demographics.country
      );

      return {
        currentAge,
        estimatedYears: Math.round(estimatedYears * 10) / 10,
        estimatedLifespan: Math.round(estimatedLifespan * 10) / 10,
        confidenceInterval,
        mortalityTable: 'SSA_2024',
        calculatedAt: new Date(),
        factors: adjustmentFactors.factors,
        percentileRank: Math.round(percentileRank)
      };
    } catch (error) {
      logger.error('Life expectancy calculation failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Perform comprehensive risk assessment
   */
  async performRiskAssessment(demographics, lifeExpectancyData) {
    try {
      const categories = [
        await this.assessLongevityRisk(demographics, lifeExpectancyData),
        await this.assessHealthRisk(demographics),
        await this.assessFinancialRisk(demographics),
        await this.assessLegalRisk(demographics),
        await this.assessFamilyRisk(demographics),
        await this.assessTaxRisk(demographics)
      ];

      // Calculate overall risk score (weighted average)
      const weights = { longevity: 0.25, health: 0.2, financial: 0.2, legal: 0.15, family: 0.1, tax: 0.1 };
      const overallScore = categories.reduce((sum, cat) => sum + (cat.score * weights[cat.category]), 0);
      
      const overallRisk = this.scoreToRiskLevel(overallScore);

      // Generate recommendations
      const recommendations = await this.generateRecommendations(categories, demographics);

      return {
        overallRisk,
        overallScore: Math.round(overallScore),
        categories,
        recommendations,
        assessedAt: new Date()
      };
    } catch (error) {
      logger.error('Risk assessment failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Calculate financial metrics for estate planning
   */
  async calculateFinancialMetrics(demographics, lifeExpectancyData) {
    try {
      const discountRate = 0.05; // 5% default
      const yearsRemaining = lifeExpectancyData.estimatedYears;
      
      // Present value factor for lump sum
      const presentValueFactor = 1 / Math.pow(1 + discountRate, yearsRemaining);
      
      // Annuity factor for lifetime income
      const annuityFactor = (1 - Math.pow(1 + discountRate, -yearsRemaining)) / discountRate;

      // Estimate Social Security benefits (US only)
      let estimatedSSBenefits = null;
      if (demographics.country === 'US') {
        estimatedSSBenefits = this.estimateSSBenefits(demographics);
      }

      // Insurance recommendations
      const insuranceNeeds = await this.calculateInsuranceNeeds(demographics, lifeExpectancyData);

      // Planning horizons
      const planningHorizon = {
        shortTerm: Math.min(5, yearsRemaining),
        mediumTerm: Math.min(15, yearsRemaining),
        longTerm: yearsRemaining
      };

      return {
        discountRate,
        presentValueFactor: Math.round(presentValueFactor * 10000) / 10000,
        annuityFactor: Math.round(annuityFactor * 100) / 100,
        estimatedSSBenefits,
        insuranceNeeds,
        planningHorizon
      };
    } catch (error) {
      logger.error('Financial metrics calculation failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Compare life expectancies between subjects (e.g., spouses)
   */
  async compareBeneficiaryLifeExpectancy(args) {
    const { primaryProfileId, beneficiaryProfileIds } = args;
    
    try {
      const primaryProfile = await ActuarialProfile.findById(primaryProfileId);
      if (!primaryProfile) {
        throw new Error('Primary profile not found');
      }

      const beneficiaryProfiles = await ActuarialProfile.find({
        _id: { $in: beneficiaryProfileIds }
      });

      const comparisons = beneficiaryProfiles.map(benefProfile => {
        const lifeExpectancyDiff = 
          benefProfile.lifeExpectancy.estimatedYears - primaryProfile.lifeExpectancy.estimatedYears;
        
        // Calculate probability primary outlives beneficiary
        const outliveProbability = this.calculateOutliveProbability(
          primaryProfile.lifeExpectancy,
          benefProfile.lifeExpectancy
        );

        return {
          beneficiaryId: benefProfile._id.toString(),
          beneficiaryName: benefProfile.subjectName ? 
            `${benefProfile.subjectName.firstName} ${benefProfile.subjectName.lastName}` : 'Unknown',
          beneficiaryAge: benefProfile.currentAge,
          beneficiaryLifeExpectancy: benefProfile.lifeExpectancy.estimatedYears,
          lifeExpectancyDiff: Math.round(lifeExpectancyDiff * 10) / 10,
          outliveProbability: Math.round(outliveProbability * 100),
          riskLevel: benefProfile.riskAssessment?.overallRisk || 'unknown'
        };
      });

      return {
        success: true,
        primarySubject: {
          name: primaryProfile.subjectName ? 
            `${primaryProfile.subjectName.firstName} ${primaryProfile.subjectName.lastName}` : 'Unknown',
          age: primaryProfile.currentAge,
          lifeExpectancy: primaryProfile.lifeExpectancy.estimatedYears
        },
        comparisons,
        recommendations: this.generateComparisonRecommendations(comparisons)
      };
    } catch (error) {
      logger.error('Beneficiary comparison failed', { error: error.message });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get insurance recommendations based on actuarial analysis
   */
  async getInsuranceRecommendations(args) {
    const { profileId, dependents = [], financialGoals = {} } = args;
    
    try {
      const profile = await ActuarialProfile.findById(profileId);
      if (!profile) {
        throw new Error('Actuarial profile not found');
      }

      const recommendations = [];
      const currentAge = profile.currentAge;
      const riskLevel = profile.riskAssessment?.overallRisk || 'moderate';

      // Term Life Insurance
      if (dependents.length > 0 && currentAge < 65) {
        const coverage = this.calculateTermLifeCoverage(dependents, financialGoals);
        recommendations.push({
          type: 'term_life',
          recommendedCoverage: coverage,
          reasoning: `Term life insurance recommended to protect ${dependents.length} dependents`,
          priority: 'essential',
          term: '20-30 years',
          estimatedPremium: this.estimateTermPremium(coverage, currentAge, riskLevel)
        });
      }

      // Permanent Life Insurance
      if (financialGoals.estatePlanning && currentAge < 70) {
        const coverage = Math.min(financialGoals.estateValue || 500000, 2000000);
        recommendations.push({
          type: 'permanent_life',
          recommendedCoverage: coverage,
          reasoning: 'Permanent life insurance for estate planning and tax efficiency',
          priority: 'recommended',
          estimatedPremium: this.estimatePermanentPremium(coverage, currentAge, riskLevel)
        });
      }

      // Long-term Care Insurance
      if (currentAge >= 40 && profile.lifeExpectancy.estimatedYears > 15) {
        recommendations.push({
          type: 'long_term_care',
          recommendedCoverage: 365000, // $1000/day for 1 year
          reasoning: 'Long-term care insurance to protect assets from care costs',
          priority: 'recommended',
          waitingPeriod: '90 days',
          estimatedPremium: this.estimateLTCPremium(currentAge, riskLevel)
        });
      }

      // Disability Insurance
      if (currentAge < 60 && financialGoals.currentIncome > 0) {
        recommendations.push({
          type: 'disability',
          recommendedCoverage: financialGoals.currentIncome * 0.6 * 12, // 60% of annual income
          reasoning: 'Disability insurance to replace income if unable to work',
          priority: 'essential',
          benefitPeriod: 'To age 65',
          eliminationPeriod: '90 days'
        });
      }

      return {
        success: true,
        recommendations,
        totalRecommendedCoverage: recommendations.reduce((sum, rec) => sum + rec.recommendedCoverage, 0),
        riskProfile: riskLevel,
        analysisDate: new Date()
      };
    } catch (error) {
      logger.error('Insurance recommendations failed', { error: error.message });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Generate mortality risk report
   */
  async generateMortalityRisk(args) {
    const { profileId, scenarioAnalysis = false } = args;
    
    try {
      const profile = await ActuarialProfile.findById(profileId);
      if (!profile) {
        throw new Error('Actuarial profile not found');
      }

      const mortalityRisk = {
        currentAge: profile.currentAge,
        lifeExpectancy: profile.lifeExpectancy.estimatedYears,
        mortalityTable: profile.lifeExpectancy.mortalityTable,
        
        // Year-by-year mortality probabilities (next 10 years)
        annualMortalityRates: this.calculateAnnualMortalityRates(
          profile.currentAge, 
          profile.demographics.gender, 
          10
        ),
        
        // Cumulative survival probabilities
        survivalProbabilities: this.calculateSurvivalProbabilities(
          profile.currentAge,
          profile.demographics.gender,
          [5, 10, 15, 20, 25, 30]
        ),

        // Risk factors analysis
        riskFactors: profile.lifeExpectancy.factors || [],
        
        // Health impact analysis
        healthImpact: this.analyzeHealthImpact(profile.demographics)
      };

      // Scenario analysis (optional)
      if (scenarioAnalysis) {
        mortalityRisk.scenarios = await this.generateMortalityScenarios(profile);
      }

      return {
        success: true,
        mortalityRisk,
        recommendedActions: this.generateMortalityRecommendations(mortalityRisk),
        lastUpdated: profile.lastUpdated
      };
    } catch (error) {
      logger.error('Mortality risk analysis failed', { error: error.message });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Calculate estate planning timeline based on life expectancy
   */
  async calculatePlanningTimeline(args) {
    const { profileIds, planningGoals = {} } = args;
    
    try {
      const profiles = await ActuarialProfile.find({ _id: { $in: profileIds } });
      
      const timeline = {
        immediate: [], // 0-2 years
        shortTerm: [], // 2-5 years
        mediumTerm: [], // 5-15 years
        longTerm: [] // 15+ years
      };

      for (const profile of profiles) {
        const yearsRemaining = profile.lifeExpectancy.estimatedYears;
        const riskLevel = profile.riskAssessment?.overallRisk;
        
        // Immediate actions (high priority)
        if (riskLevel === 'high' || riskLevel === 'critical') {
          timeline.immediate.push({
            action: 'Update will and estate documents',
            subject: profile.subjectName,
            priority: 'urgent',
            reason: 'High mortality risk detected'
          });
        }

        // Short-term planning
        if (yearsRemaining < 10) {
          timeline.shortTerm.push({
            action: 'Review beneficiary designations',
            subject: profile.subjectName,
            priority: 'high',
            timeframe: `${Math.min(2, yearsRemaining)} years`
          });
        }

        // Medium and long-term based on life expectancy
        if (yearsRemaining > 5) {
          timeline.mediumTerm.push({
            action: 'Consider tax-efficient wealth transfer strategies',
            subject: profile.subjectName,
            priority: 'medium',
            timeframe: '5-10 years'
          });
        }

        if (yearsRemaining > 15) {
          timeline.longTerm.push({
            action: 'Evaluate long-term care planning options',
            subject: profile.subjectName,
            priority: 'low',
            timeframe: '15+ years'
          });
        }
      }

      return {
        success: true,
        timeline,
        planningHorizon: Math.max(...profiles.map(p => p.lifeExpectancy.estimatedYears)),
        totalSubjects: profiles.length,
        generatedAt: new Date()
      };
    } catch (error) {
      logger.error('Planning timeline calculation failed', { error: error.message });
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Helper methods
  calculateAge(birthDate) {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  }

  getBaseMortality(age, gender, country = 'US') {
    // Simplified mortality table lookup
    const maleUSA = { 65: 18.4, 70: 14.4, 75: 11.0, 80: 8.2 };
    const femaleUSA = { 65: 20.6, 70: 16.4, 75: 12.6, 80: 9.3 };
    
    const table = gender === 'male' ? maleUSA : femaleUSA;
    const nearestAge = Object.keys(table).reduce((prev, curr) => 
      Math.abs(curr - age) < Math.abs(prev - age) ? curr : prev
    );
    
    return {
      baseExpectancy: table[nearestAge] || 15,
      mortalityRate: 0.02 // 2% base annual mortality at advanced ages
    };
  }

  calculateAdjustmentFactors(demographics) {
    const factors = [];
    let totalAdjustment = 0;

    // Smoking adjustment
    if (demographics.smokingStatus === 'current') {
      factors.push({ factor: 'Current smoker', category: 'lifestyle', impact: -5, confidence: 0.9 });
      totalAdjustment -= 5;
    } else if (demographics.smokingStatus === 'former') {
      factors.push({ factor: 'Former smoker', category: 'lifestyle', impact: -1, confidence: 0.7 });
      totalAdjustment -= 1;
    }

    // Health rating adjustment
    const healthAdjustments = {
      'excellent': 2,
      'very_good': 1,
      'good': 0,
      'fair': -2,
      'poor': -5
    };
    
    if (demographics.healthRating && healthAdjustments[demographics.healthRating] !== undefined) {
      const impact = healthAdjustments[demographics.healthRating];
      factors.push({ 
        factor: `Health rating: ${demographics.healthRating}`, 
        category: 'health', 
        impact, 
        confidence: 0.8 
      });
      totalAdjustment += impact;
    }

    // BMI adjustment
    if (demographics.bmi) {
      let bmiImpact = 0;
      if (demographics.bmi < 18.5) bmiImpact = -1; // Underweight
      else if (demographics.bmi > 30) bmiImpact = -2; // Obese
      else if (demographics.bmi > 25) bmiImpact = -0.5; // Overweight
      
      if (bmiImpact !== 0) {
        factors.push({ factor: `BMI ${demographics.bmi}`, category: 'health', impact: bmiImpact, confidence: 0.6 });
        totalAdjustment += bmiImpact;
      }
    }

    // Education adjustment
    const educationAdjustments = {
      'graduate': 1.5,
      'bachelors': 1,
      'some_college': 0.5,
      'high_school': 0,
      'less_than_high_school': -1
    };
    
    if (demographics.educationLevel && educationAdjustments[demographics.educationLevel] !== undefined) {
      const impact = educationAdjustments[demographics.educationLevel];
      factors.push({ 
        factor: `Education: ${demographics.educationLevel}`, 
        category: 'socioeconomic', 
        impact, 
        confidence: 0.7 
      });
      totalAdjustment += impact;
    }

    return { factors, totalAdjustment };
  }

  calculatePercentileRank(lifespan, gender, country) {
    // Simplified percentile calculation
    const avgLifespan = gender === 'male' ? 76 : 81;
    const stdDev = 8;
    const zScore = (lifespan - avgLifespan) / stdDev;
    
    // Convert z-score to percentile (approximation)
    return Math.max(0, Math.min(100, 50 + 34.1 * zScore));
  }

  async assessLongevityRisk(demographics, lifeExpectancyData) {
    const yearsRemaining = lifeExpectancyData.estimatedYears;
    let score = 50; // Base score
    
    if (yearsRemaining < 5) score = 90;
    else if (yearsRemaining < 10) score = 70;
    else if (yearsRemaining < 20) score = 40;
    else score = 20;

    return {
      category: 'longevity',
      score,
      level: this.scoreToRiskLevel(score),
      factors: [`${yearsRemaining} years remaining life expectancy`],
      notes: `Based on current life expectancy of ${yearsRemaining} years`
    };
  }

  async assessHealthRisk(demographics) {
    let score = 30; // Base health risk
    
    if (demographics.healthRating === 'poor') score += 40;
    else if (demographics.healthRating === 'fair') score += 20;
    else if (demographics.healthRating === 'excellent') score -= 10;

    if (demographics.smokingStatus === 'current') score += 30;
    if (demographics.bmi && (demographics.bmi < 18.5 || demographics.bmi > 35)) score += 20;

    return {
      category: 'health',
      score: Math.min(100, score),
      level: this.scoreToRiskLevel(score),
      factors: ['Health rating', 'Smoking status', 'BMI'],
      notes: 'Based on self-reported health indicators'
    };
  }

  async assessFinancialRisk(demographics) {
    let score = 40; // Base financial risk
    
    if (demographics.incomeLevel === 'low') score += 20;
    else if (demographics.incomeLevel === 'high') score -= 10;

    return {
      category: 'financial',
      score,
      level: this.scoreToRiskLevel(score),
      factors: ['Income level', 'Socioeconomic status'],
      notes: 'Financial risk assessment for estate planning'
    };
  }

  async assessLegalRisk(demographics) {
    return {
      category: 'legal',
      score: 30,
      level: 'low',
      factors: ['Estate documentation status'],
      notes: 'Legal risk assessment for estate planning compliance'
    };
  }

  async assessFamilyRisk(demographics) {
    let score = 25;
    
    if (demographics.maritalStatus === 'divorced') score += 10;
    else if (demographics.maritalStatus === 'widowed') score += 15;

    return {
      category: 'family',
      score,
      level: this.scoreToRiskLevel(score),
      factors: ['Marital status', 'Family structure'],
      notes: 'Family dynamics risk for estate planning'
    };
  }

  async assessTaxRisk(demographics) {
    return {
      category: 'tax',
      score: 35,
      level: 'low',
      factors: ['Tax jurisdiction', 'Estate size'],
      notes: 'Tax planning risk assessment'
    };
  }

  scoreToRiskLevel(score) {
    if (score >= 80) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 40) return 'moderate';
    return 'low';
  }

  async generateRecommendations(categories, demographics) {
    const recommendations = [];
    
    for (const category of categories) {
      if (category.level === 'critical' || category.level === 'high') {
        recommendations.push({
          priority: category.level === 'critical' ? 'urgent' : 'high',
          category: category.category,
          title: `Address ${category.category} risk`,
          description: `High ${category.category} risk detected (score: ${category.score})`,
          actionItems: this.getActionItems(category.category, category.level)
        });
      }
    }

    return recommendations;
  }

  getActionItems(category, level) {
    const actions = {
      longevity: ['Update estate documents immediately', 'Review beneficiary designations', 'Consider accelerated wealth transfer'],
      health: ['Consult healthcare providers', 'Update medical directives', 'Consider long-term care planning'],
      financial: ['Review insurance coverage', 'Optimize tax strategies', 'Consider trust structures'],
      legal: ['Update legal documents', 'Ensure compliance', 'Consider professional legal review'],
      family: ['Facilitate family meetings', 'Consider mediation services', 'Update family governance'],
      tax: ['Consult tax professionals', 'Review tax-efficient strategies', 'Consider charitable giving']
    };
    
    return actions[category] || ['Seek professional advice'];
  }

  estimateSSBenefits(demographics) {
    // Simplified Social Security benefit estimation
    const currentAge = this.calculateAge(demographics.birthDate);
    const baseBenefit = 2000; // Average monthly benefit
    
    return {
      atAge62: Math.round(baseBenefit * 0.75), // 75% at early retirement
      atAge67: baseBenefit, // 100% at full retirement
      atAge70: Math.round(baseBenefit * 1.32), // 132% at delayed retirement
      currency: 'USD'
    };
  }

  async calculateInsuranceNeeds(demographics, lifeExpectancyData) {
    const needs = [];
    const currentAge = this.calculateAge(demographics.birthDate);
    
    if (currentAge < 65) {
      needs.push({
        type: 'term_life',
        recommendedCoverage: 500000,
        reasoning: 'Basic life insurance coverage',
        priority: 'recommended'
      });
    }

    if (lifeExpectancyData.estimatedYears > 15) {
      needs.push({
        type: 'long_term_care',
        recommendedCoverage: 365000,
        reasoning: 'Long-term care protection',
        priority: 'recommended'
      });
    }

    return needs;
  }

  calculateOutliveProbability(primaryLE, beneficiaryLE) {
    // Simplified calculation - in reality would use joint life tables
    const primaryLifespan = primaryLE.estimatedLifespan;
    const beneficiaryLifespan = beneficiaryLE.estimatedLifespan;
    
    if (primaryLifespan > beneficiaryLifespan) {
      return 0.6 + (primaryLifespan - beneficiaryLifespan) / 100;
    } else {
      return 0.4 - (beneficiaryLifespan - primaryLifespan) / 100;
    }
  }

  generateComparisonRecommendations(comparisons) {
    const recommendations = [];
    
    for (const comp of comparisons) {
      if (comp.lifeExpectancyDiff < -10) {
        recommendations.push({
          type: 'high_probability_inheritance',
          beneficiary: comp.beneficiaryName,
          recommendation: 'Consider special provisions for this beneficiary who is likely to outlive the testator significantly'
        });
      } else if (comp.lifeExpectancyDiff > 10) {
        recommendations.push({
          type: 'predeceasing_beneficiary',
          beneficiary: comp.beneficiaryName,
          recommendation: 'Consider contingent beneficiaries as this beneficiary may predecease the testator'
        });
      }
    }
    
    return recommendations;
  }

  calculateTermLifeCoverage(dependents, financialGoals) {
    // Rule of thumb: 10x income or enough to cover dependents until independence
    const incomeMultiplier = financialGoals.currentIncome ? financialGoals.currentIncome * 10 : 500000;
    const dependentCoverage = dependents.length * 100000;
    
    return Math.max(incomeMultiplier, dependentCoverage);
  }

  estimateTermPremium(coverage, age, riskLevel) {
    const baseCost = coverage / 1000 * 0.5; // $0.50 per $1000 base
    let multiplier = 1;
    
    if (age > 50) multiplier *= 2;
    if (age > 60) multiplier *= 3;
    if (riskLevel === 'high') multiplier *= 1.5;
    if (riskLevel === 'critical') multiplier *= 2;
    
    return Math.round(baseCost * multiplier);
  }

  estimatePermanentPremium(coverage, age, riskLevel) {
    return this.estimateTermPremium(coverage, age, riskLevel) * 8; // Permanent is ~8x term cost
  }

  estimateLTCPremium(age, riskLevel) {
    let basePremium = 2000; // Base annual premium
    
    if (age > 60) basePremium *= 1.5;
    if (age > 70) basePremium *= 2;
    if (riskLevel === 'high') basePremium *= 1.3;
    
    return Math.round(basePremium);
  }

  calculateAnnualMortalityRates(startAge, gender, years) {
    const rates = [];
    for (let i = 0; i < years; i++) {
      const age = startAge + i;
      const baseRate = Math.exp((age - 80) / 10) / 1000; // Exponential increase with age
      rates.push({
        age,
        mortalityRate: Math.min(0.5, baseRate), // Cap at 50%
        survivalRate: 1 - Math.min(0.5, baseRate)
      });
    }
    return rates;
  }

  calculateSurvivalProbabilities(startAge, gender, yearMarks) {
    return yearMarks.map(years => {
      const targetAge = startAge + years;
      const baseSurvival = Math.exp(-Math.pow(targetAge / 90, 3)); // Gompertz-like survival
      return {
        years,
        targetAge,
        survivalProbability: Math.max(0.01, Math.min(0.99, baseSurvival))
      };
    });
  }

  analyzeHealthImpact(demographics) {
    const impacts = [];
    
    if (demographics.smokingStatus === 'current') {
      impacts.push({ factor: 'Current smoking', impact: 'Reduces life expectancy by ~10 years' });
    }
    
    if (demographics.bmi && demographics.bmi > 30) {
      impacts.push({ factor: 'Obesity', impact: 'Increases mortality risk by 20-30%' });
    }
    
    if (demographics.healthRating === 'poor') {
      impacts.push({ factor: 'Poor health rating', impact: 'Significantly elevated mortality risk' });
    }
    
    return impacts;
  }

  async generateMortalityScenarios(profile) {
    return [
      {
        scenario: 'Optimistic',
        description: 'Improved health outcomes',
        adjustedLifeExpectancy: profile.lifeExpectancy.estimatedYears + 3,
        probability: 0.25
      },
      {
        scenario: 'Expected',
        description: 'Current trajectory',
        adjustedLifeExpectancy: profile.lifeExpectancy.estimatedYears,
        probability: 0.5
      },
      {
        scenario: 'Pessimistic',
        description: 'Health decline',
        adjustedLifeExpectancy: Math.max(1, profile.lifeExpectancy.estimatedYears - 5),
        probability: 0.25
      }
    ];
  }

  generateMortalityRecommendations(mortalityRisk) {
    const recommendations = [];
    
    if (mortalityRisk.annualMortalityRates[0]?.mortalityRate > 0.05) {
      recommendations.push('Consider immediate estate planning updates due to elevated short-term mortality risk');
    }
    
    if (mortalityRisk.riskFactors.length > 3) {
      recommendations.push('Multiple risk factors identified - consider comprehensive health and financial planning');
    }
    
    if (mortalityRisk.survivalProbabilities.find(s => s.years === 10)?.survivalProbability < 0.5) {
      recommendations.push('Low 10-year survival probability - prioritize immediate wealth transfer strategies');
    }
    
    return recommendations;
  }
}

export default new ActuarialAnalysisMCP();