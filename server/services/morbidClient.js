/**
 * MorbidClient Service
 * 
 * Client for interacting with the MORBID Actuarial AI model.
 * Supports both the morbid.ai API (managed service) and 
 * HuggingFace Inference API for flexibility.
 * 
 * Model: MORBID-Actuarial-v010-Conversational
 * Accuracy: 97.8% on actuarial exams
 */

// Mortality tables data (US Social Security 2024)
const SSA_MORTALITY_2024 = {
  male: {
    0: 76.1, 10: 66.8, 20: 57.1, 30: 47.6, 40: 38.3, 50: 29.4,
    55: 25.2, 60: 21.3, 65: 17.5, 70: 14.0, 75: 10.8, 80: 8.0,
    85: 5.7, 90: 3.9, 95: 2.6, 100: 1.8
  },
  female: {
    0: 81.1, 10: 71.6, 20: 61.8, 30: 52.0, 40: 42.4, 50: 33.1,
    55: 28.6, 60: 24.3, 65: 20.1, 70: 16.2, 75: 12.5, 80: 9.2,
    85: 6.5, 90: 4.4, 95: 2.9, 100: 2.0
  }
};

// Life expectancy adjustment factors
const ADJUSTMENT_FACTORS = {
  smoking: {
    never: 0,
    former: -2.5,
    current: -7.0
  },
  health: {
    excellent: 3.0,
    very_good: 1.5,
    good: 0,
    fair: -3.0,
    poor: -7.0
  },
  education: {
    graduate: 2.0,
    bachelors: 1.5,
    some_college: 0.5,
    high_school: 0,
    less_than_high_school: -2.0
  },
  income: {
    high: 2.5,
    upper_middle: 1.5,
    middle: 0,
    lower_middle: -1.5,
    low: -3.0
  },
  marital: {
    married: 1.5,
    single: -1.0,
    divorced: -1.5,
    widowed: -2.0
  },
  bmi: (bmi) => {
    if (bmi < 18.5) return -2.0;  // Underweight
    if (bmi < 25) return 0;       // Normal
    if (bmi < 30) return -1.0;    // Overweight
    if (bmi < 35) return -2.5;    // Obese I
    if (bmi < 40) return -4.0;    // Obese II
    return -6.0;                   // Obese III
  }
};

// Country-specific life expectancy adjustments (relative to US)
const COUNTRY_ADJUSTMENTS = {
  US: 0, CA: 2.5, GB: 0.5, AU: 2.0, NZ: 1.5, JP: 4.0, CH: 3.0,
  DE: 0.5, FR: 1.5, IT: 2.0, ES: 2.5, SE: 2.0, NO: 2.0, DK: 0.5,
  NL: 1.0, BE: 0.5, AT: 1.0, IE: 1.0, SG: 3.5, HK: 4.0, KR: 2.0,
  IL: 2.5, PT: 1.5, CZ: -0.5, PL: -2.0, MX: -1.5, BR: -3.0,
  AR: -1.0, CL: 0, CO: -2.0, IN: -6.0, CN: -1.0, RU: -5.0,
  SA: -1.0, AE: 0, ZA: -6.0, EG: -4.0, NG: -10.0, KE: -8.0
};

class MorbidClient {
  constructor() {
    this.apiKey = process.env.MORBID_API_KEY;
    this.hfToken = process.env.HF_TOKEN;
    this.baseUrl = process.env.MORBID_API_URL || 'https://api.morbid.ai/v1';
    this.hfModelUrl = 'https://olaa3vpq1ocb4kz7.us-east-1.aws.endpoints.huggingface.cloud';
    this.useFallback = process.env.MORBID_USE_FALLBACK === 'true';
    this.modelVersion = process.env.MORBID_MODEL_VERSION || 'v010';
  }

  /**
   * Check if the API is available
   */
  async isAvailable() {
    try {
      if (this.apiKey) {
        const response = await fetch(`${this.baseUrl}/health`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${this.apiKey}` }
        });
        return response.ok;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Send a chat message to MORBID for actuarial analysis
   * @param {Array} messages - Array of {role, content} messages
   * @param {Object} context - Additional context for the model
   */
  async chat(messages, context = {}) {
    // Try MORBID API first, then HuggingFace, then fallback to local calculation
    if (this.apiKey && !this.useFallback) {
      try {
        return await this._chatMorbidAPI(messages, context);
      } catch (err) {
        console.warn('MORBID API call failed, trying HuggingFace:', err.message);
      }
    }

    if (this.hfToken) {
      try {
        return await this._chatHuggingFace(messages, context);
      } catch (err) {
        console.warn('HuggingFace inference failed, using local fallback:', err.message);
      }
    }

    // Fallback to local response generation
    return this._generateLocalResponse(messages, context);
  }

  /**
   * Call MORBID API for chat
   */
  async _chatMorbidAPI(messages, context) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: `morbid-actuarial-${this.modelVersion}`,
        messages: messages.map(m => ({
          role: m.role,
          content: m.content
        })),
        context: context,
        temperature: 0.3,  // Lower temperature for more factual responses
        max_tokens: 2000
      })
    });

    if (!response.ok) {
      throw new Error(`MORBID API error: ${response.status}`);
    }

    const data = await response.json();
    return {
      content: data.choices[0].message.content,
      usage: data.usage,
      source: 'morbid_api'
    };
  }

  /**
   * Call HuggingFace Inference API
   */
  async _chatHuggingFace(messages, context) {
    // Format messages for the model
    const prompt = this._formatMessagesForHF(messages, context);

    const response = await fetch(this.hfModelUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.hfToken}`
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: 1000,
          temperature: 0.3,
          return_full_text: false
        }
      })
    });

    if (!response.ok) {
      throw new Error(`HuggingFace API error: ${response.status}`);
    }

    const data = await response.json();
    return {
      content: Array.isArray(data) ? data[0].generated_text : data.generated_text,
      source: 'huggingface'
    };
  }

  /**
   * Format messages for HuggingFace model
   */
  _formatMessagesForHF(messages, context) {
    let prompt = '';
    
    // Add system context
    if (context.demographics) {
      prompt += `[System: Subject demographics - Age: ${context.demographics.age}, Gender: ${context.demographics.gender}, Country: ${context.demographics.country}]\n\n`;
    }

    // Add conversation history
    for (const msg of messages) {
      if (msg.role === 'user') {
        prompt += `User: ${msg.content}\n`;
      } else if (msg.role === 'assistant') {
        prompt += `Actuary: ${msg.content}\n`;
      }
    }

    prompt += 'Actuary:';
    return prompt;
  }

  /**
   * Generate local response when APIs are unavailable
   */
  _generateLocalResponse(messages, context) {
    const lastMessage = messages[messages.length - 1];
    const query = lastMessage?.content?.toLowerCase() || '';

    // Simple pattern matching for common queries
    let response = '';

    if (query.includes('life expectancy') || query.includes('how long')) {
      if (context.lifeExpectancy) {
        response = `Based on actuarial analysis, the estimated life expectancy is approximately ${context.lifeExpectancy.estimatedYears} more years (to age ${context.lifeExpectancy.estimatedLifespan}). This estimate is based on ${context.lifeExpectancy.mortalityTable} mortality tables and accounts for demographic and lifestyle factors.`;
      } else {
        response = 'To calculate life expectancy, I need demographic information including age, gender, and country. Additional factors like smoking status and general health can improve accuracy.';
      }
    } else if (query.includes('risk') || query.includes('assessment')) {
      if (context.riskAssessment) {
        response = `The overall risk assessment is ${context.riskAssessment.overallRisk} with a score of ${context.riskAssessment.overallScore}/100. Key areas of focus include: ${context.riskAssessment.categories?.map(c => c.category).join(', ') || 'various factors'}.`;
      } else {
        response = 'A comprehensive risk assessment requires information about health status, financial situation, and estate planning goals.';
      }
    } else if (query.includes('insurance')) {
      response = 'Insurance needs typically depend on age, dependents, assets, and liabilities. Common recommendations include term life insurance for income replacement and permanent life insurance for estate planning purposes.';
    } else if (query.includes('annuity') || query.includes('retirement')) {
      response = 'Annuity valuations depend on life expectancy, discount rates, and payment timing. I can calculate present values for various annuity structures based on actuarial principles.';
    } else {
      response = 'I can help with life expectancy calculations, risk assessments, annuity valuations, and estate planning projections. What specific actuarial analysis would you like me to perform?';
    }

    return {
      content: response,
      source: 'local_fallback'
    };
  }

  /**
   * Calculate life expectancy using mortality tables and adjustment factors
   * @param {Object} demographics - Demographic data for calculation
   */
  calculateLifeExpectancy(demographics) {
    const { birthDate, gender, country, state, smokingStatus, healthRating, bmi, educationLevel, incomeLevel, maritalStatus } = demographics;

    // Calculate current age
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }

    // Get base life expectancy from mortality table
    const genderKey = gender === 'female' ? 'female' : 'male';
    const ageKey = Math.min(Math.floor(age / 5) * 5, 100);
    const baseExpectancy = SSA_MORTALITY_2024[genderKey][ageKey] || 0;

    // Track all factors
    const factors = [];
    let adjustment = 0;

    // Smoking adjustment
    if (smokingStatus && smokingStatus !== 'unknown') {
      const smokingAdj = ADJUSTMENT_FACTORS.smoking[smokingStatus] || 0;
      adjustment += smokingAdj;
      factors.push({
        factor: `Smoking: ${smokingStatus}`,
        category: 'lifestyle',
        impact: smokingAdj,
        confidence: 0.95
      });
    }

    // Health rating adjustment
    if (healthRating && healthRating !== 'unknown') {
      const healthAdj = ADJUSTMENT_FACTORS.health[healthRating] || 0;
      adjustment += healthAdj;
      factors.push({
        factor: `Self-rated health: ${healthRating}`,
        category: 'health',
        impact: healthAdj,
        confidence: 0.85
      });
    }

    // BMI adjustment
    if (bmi && bmi > 0) {
      const bmiAdj = ADJUSTMENT_FACTORS.bmi(bmi);
      adjustment += bmiAdj;
      factors.push({
        factor: `BMI: ${bmi.toFixed(1)}`,
        category: 'health',
        impact: bmiAdj,
        confidence: 0.9
      });
    }

    // Education adjustment
    if (educationLevel && educationLevel !== 'unknown') {
      const eduAdj = ADJUSTMENT_FACTORS.education[educationLevel] || 0;
      adjustment += eduAdj;
      factors.push({
        factor: `Education: ${educationLevel}`,
        category: 'socioeconomic',
        impact: eduAdj,
        confidence: 0.8
      });
    }

    // Income adjustment
    if (incomeLevel && incomeLevel !== 'unknown') {
      const incomeAdj = ADJUSTMENT_FACTORS.income[incomeLevel] || 0;
      adjustment += incomeAdj;
      factors.push({
        factor: `Income level: ${incomeLevel}`,
        category: 'socioeconomic',
        impact: incomeAdj,
        confidence: 0.75
      });
    }

    // Marital status adjustment
    if (maritalStatus && maritalStatus !== 'unknown') {
      const maritalAdj = ADJUSTMENT_FACTORS.marital[maritalStatus] || 0;
      adjustment += maritalAdj;
      factors.push({
        factor: `Marital status: ${maritalStatus}`,
        category: 'demographic',
        impact: maritalAdj,
        confidence: 0.7
      });
    }

    // Country adjustment
    const countryAdj = COUNTRY_ADJUSTMENTS[country] || 0;
    if (countryAdj !== 0) {
      adjustment += countryAdj;
      factors.push({
        factor: `Country: ${country}`,
        category: 'demographic',
        impact: countryAdj,
        confidence: 0.85
      });
    }

    // Calculate final expectancy
    const adjustedExpectancy = Math.max(0, baseExpectancy + adjustment);
    const estimatedLifespan = age + adjustedExpectancy;

    // Calculate confidence interval (roughly +/- 5-10 years depending on data quality)
    const dataQualityFactor = factors.length / 7;  // 7 possible factors
    const intervalWidth = 10 - (dataQualityFactor * 4);  // Better data = narrower interval

    return {
      currentAge: age,
      estimatedYears: Math.round(adjustedExpectancy * 10) / 10,
      estimatedLifespan: Math.round(estimatedLifespan * 10) / 10,
      confidenceInterval: {
        low: Math.round((adjustedExpectancy - intervalWidth) * 10) / 10,
        high: Math.round((adjustedExpectancy + intervalWidth) * 10) / 10,
        level: 0.95
      },
      mortalityTable: 'SSA_2024',
      calculatedAt: new Date(),
      factors,
      percentileRank: this._calculatePercentileRank(adjustedExpectancy, baseExpectancy)
    };
  }

  /**
   * Calculate percentile rank relative to baseline
   */
  _calculatePercentileRank(adjusted, baseline) {
    const diff = adjusted - baseline;
    // Rough approximation: +/- 5 years = +/- 25 percentile points
    const percentile = 50 + (diff * 5);
    return Math.max(1, Math.min(99, Math.round(percentile)));
  }

  /**
   * Perform risk assessment based on profile data
   * @param {Object} profileData - Full actuarial profile data
   */
  assessRisk(profileData) {
    const categories = [];
    let totalScore = 0;
    let categoryCount = 0;

    // Longevity risk
    const longevityRisk = this._assessLongevityRisk(profileData);
    categories.push(longevityRisk);
    totalScore += longevityRisk.score;
    categoryCount++;

    // Health risk
    const healthRisk = this._assessHealthRisk(profileData);
    categories.push(healthRisk);
    totalScore += healthRisk.score;
    categoryCount++;

    // Financial risk
    const financialRisk = this._assessFinancialRisk(profileData);
    categories.push(financialRisk);
    totalScore += financialRisk.score;
    categoryCount++;

    // Legal/estate risk
    const legalRisk = this._assessLegalRisk(profileData);
    categories.push(legalRisk);
    totalScore += legalRisk.score;
    categoryCount++;

    // Tax risk
    const taxRisk = this._assessTaxRisk(profileData);
    categories.push(taxRisk);
    totalScore += taxRisk.score;
    categoryCount++;

    // Calculate overall
    const overallScore = Math.round(totalScore / categoryCount);
    const overallRisk = this._scoreToLevel(overallScore);

    // Generate recommendations
    const recommendations = this._generateRecommendations(categories, profileData);

    // Estate-specific risks
    const estatePlanningRisks = this._identifyEstatePlanningRisks(profileData);

    return {
      overallRisk,
      overallScore,
      categories,
      recommendations,
      estatePlanningRisks
    };
  }

  _assessLongevityRisk(data) {
    let score = 50;
    const factors = [];

    const lifeExp = data.lifeExpectancy;
    if (lifeExp) {
      // Younger people have lower longevity risk for estate planning
      if (lifeExp.estimatedYears > 30) {
        score = 30;
        factors.push('Long expected lifespan');
      } else if (lifeExp.estimatedYears > 20) {
        score = 50;
        factors.push('Moderate expected lifespan');
      } else if (lifeExp.estimatedYears > 10) {
        score = 70;
        factors.push('Shorter expected lifespan - planning urgency');
      } else {
        score = 90;
        factors.push('Immediate planning needed');
      }
    }

    return {
      category: 'longevity',
      score,
      level: this._scoreToLevel(score),
      factors,
      notes: 'Based on life expectancy projections'
    };
  }

  _assessHealthRisk(data) {
    let score = 50;
    const factors = [];
    const demo = data.demographics;

    if (demo) {
      if (demo.smokingStatus === 'current') {
        score += 20;
        factors.push('Current smoker');
      }
      if (demo.healthRating === 'poor' || demo.healthRating === 'fair') {
        score += 15;
        factors.push(`Self-rated health: ${demo.healthRating}`);
      }
      if (demo.bmi && (demo.bmi > 35 || demo.bmi < 18.5)) {
        score += 10;
        factors.push('BMI outside healthy range');
      }
    }

    score = Math.min(100, score);

    return {
      category: 'health',
      score,
      level: this._scoreToLevel(score),
      factors,
      notes: 'Based on lifestyle and health indicators'
    };
  }

  _assessFinancialRisk(data) {
    let score = 50;
    const factors = [];
    const demo = data.demographics;

    if (demo) {
      if (demo.incomeLevel === 'low' || demo.incomeLevel === 'lower_middle') {
        score += 15;
        factors.push('Limited income resources');
      }
      if (demo.maritalStatus === 'single' || demo.maritalStatus === 'widowed') {
        score += 10;
        factors.push('Single financial responsibility');
      }
    }

    // Assumed moderate if no data
    if (factors.length === 0) {
      factors.push('Insufficient data for detailed assessment');
    }

    score = Math.min(100, score);

    return {
      category: 'financial',
      score,
      level: this._scoreToLevel(score),
      factors,
      notes: 'Based on income and financial situation'
    };
  }

  _assessLegalRisk(data) {
    let score = 40;
    const factors = [];

    // Without detailed estate information, assume moderate risk
    factors.push('Estate planning status unknown');
    factors.push('Recommend legal document review');

    return {
      category: 'legal',
      score,
      level: this._scoreToLevel(score),
      factors,
      notes: 'Based on estate planning documentation'
    };
  }

  _assessTaxRisk(data) {
    let score = 40;
    const factors = [];
    const demo = data.demographics;

    if (demo) {
      if (demo.incomeLevel === 'high' || demo.incomeLevel === 'upper_middle') {
        score += 20;
        factors.push('Higher income may indicate larger estate');
      }
    }

    if (factors.length === 0) {
      factors.push('Insufficient data for tax risk assessment');
    }

    return {
      category: 'tax',
      score,
      level: this._scoreToLevel(score),
      factors,
      notes: 'Based on estimated estate value and jurisdiction'
    };
  }

  _scoreToLevel(score) {
    if (score >= 75) return 'critical';
    if (score >= 55) return 'high';
    if (score >= 35) return 'moderate';
    return 'low';
  }

  _generateRecommendations(categories, data) {
    const recommendations = [];

    // Find high-risk categories
    const highRiskCategories = categories.filter(c => c.score >= 55);

    for (const cat of highRiskCategories) {
      const rec = {
        priority: cat.score >= 75 ? 'urgent' : 'high',
        category: cat.category,
        title: '',
        description: '',
        actionItems: []
      };

      switch (cat.category) {
        case 'longevity':
          rec.title = 'Review Estate Planning Timeline';
          rec.description = 'Your life expectancy suggests prioritizing estate planning activities.';
          rec.actionItems = [
            'Schedule estate planning attorney consultation',
            'Review and update beneficiary designations',
            'Ensure powers of attorney are in place'
          ];
          break;
        case 'health':
          rec.title = 'Address Health-Related Estate Risks';
          rec.description = 'Health factors may impact your estate planning needs.';
          rec.actionItems = [
            'Establish healthcare directives',
            'Consider long-term care insurance',
            'Review life insurance coverage'
          ];
          break;
        case 'financial':
          rec.title = 'Strengthen Financial Foundation';
          rec.description = 'Financial situation may require additional planning.';
          rec.actionItems = [
            'Build emergency fund',
            'Review retirement savings',
            'Consult with financial advisor'
          ];
          break;
        case 'legal':
          rec.title = 'Update Legal Documentation';
          rec.description = 'Estate planning documents may need review.';
          rec.actionItems = [
            'Create or update will',
            'Establish trust if appropriate',
            'Review property titling'
          ];
          break;
        case 'tax':
          rec.title = 'Optimize Tax Strategy';
          rec.description = 'Estate may benefit from tax planning strategies.';
          rec.actionItems = [
            'Consult with tax professional',
            'Consider gift strategies',
            'Review estate tax exposure'
          ];
          break;
      }

      if (rec.title) {
        recommendations.push(rec);
      }
    }

    return recommendations;
  }

  _identifyEstatePlanningRisks(data) {
    const risks = [];
    const demo = data.demographics;
    const lifeExp = data.lifeExpectancy;

    // Age-related risks
    if (lifeExp?.currentAge > 65) {
      risks.push({
        risk: 'Age-related planning urgency',
        severity: lifeExp.currentAge > 75 ? 'high' : 'medium',
        mitigation: 'Prioritize estate planning activities and ensure documents are current'
      });
    }

    // Health-related risks
    if (demo?.healthRating === 'poor' || demo?.healthRating === 'fair') {
      risks.push({
        risk: 'Health concerns may accelerate planning needs',
        severity: demo.healthRating === 'poor' ? 'critical' : 'high',
        mitigation: 'Establish healthcare directives and review beneficiary designations immediately'
      });
    }

    // Smoking risk
    if (demo?.smokingStatus === 'current') {
      risks.push({
        risk: 'Reduced life expectancy due to smoking',
        severity: 'medium',
        mitigation: 'Consider life insurance while insurable and prioritize estate planning'
      });
    }

    // Single/widowed risk
    if (demo?.maritalStatus === 'single' || demo?.maritalStatus === 'widowed') {
      risks.push({
        risk: 'No spouse for automatic inheritance',
        severity: 'medium',
        mitigation: 'Clearly designate beneficiaries and consider trust arrangements'
      });
    }

    return risks;
  }

  /**
   * Calculate annuity present value
   * @param {Object} params - Annuity parameters
   */
  calculateAnnuityValue(params) {
    const {
      payment,
      frequency = 'annual',  // annual, monthly
      startAge,
      currentAge,
      lifeExpectancy,
      discountRate = 0.05,
      type = 'immediate'  // immediate, deferred
    } = params;

    // Adjust payment for frequency
    let periodicPayment = payment;
    let periods = lifeExpectancy;
    let rate = discountRate;

    if (frequency === 'monthly') {
      periodicPayment = payment;
      periods = lifeExpectancy * 12;
      rate = discountRate / 12;
    }

    // Calculate deferral factor if deferred
    let deferralFactor = 1;
    if (type === 'deferred' && startAge > currentAge) {
      const deferralYears = startAge - currentAge;
      deferralFactor = 1 / Math.pow(1 + discountRate, deferralYears);
    }

    // Present value of annuity formula: PV = PMT × [(1 - (1 + r)^-n) / r]
    const annuityFactor = (1 - Math.pow(1 + rate, -periods)) / rate;
    const presentValue = periodicPayment * annuityFactor * deferralFactor;

    return {
      presentValue: Math.round(presentValue * 100) / 100,
      annuityFactor: Math.round(annuityFactor * 10000) / 10000,
      deferralFactor: Math.round(deferralFactor * 10000) / 10000,
      periodsUsed: periods,
      discountRateUsed: rate,
      parameters: params
    };
  }

  /**
   * Calculate insurance needs
   * @param {Object} params - Insurance calculation parameters
   */
  calculateInsuranceNeeds(params) {
    const {
      currentAge,
      lifeExpectancy,
      annualIncome = 0,
      currentDebts = 0,
      currentAssets = 0,
      dependents = [],
      existingCoverage = 0
    } = params;

    const recommendations = [];

    // Income replacement needs (for working years)
    const workingYearsLeft = Math.max(0, 65 - currentAge);
    const incomeReplacementNeed = annualIncome * Math.min(workingYearsLeft, 20) * 0.7;

    if (incomeReplacementNeed > existingCoverage) {
      recommendations.push({
        type: 'term_life',
        recommendedCoverage: Math.round(incomeReplacementNeed - existingCoverage),
        reasoning: `Cover ${workingYearsLeft} years of income replacement (70% of current income)`,
        priority: dependents.length > 0 ? 'essential' : 'recommended'
      });
    }

    // Debt coverage
    if (currentDebts > 0) {
      recommendations.push({
        type: 'term_life',
        recommendedCoverage: currentDebts,
        reasoning: 'Cover outstanding debts to prevent burden on heirs',
        priority: 'recommended'
      });
    }

    // Estate liquidity (for larger estates)
    if (currentAssets > 1000000) {
      const estateTaxEstimate = (currentAssets - 12920000) * 0.4; // 2024 exemption
      if (estateTaxEstimate > 0) {
        recommendations.push({
          type: 'permanent_life',
          recommendedCoverage: Math.round(estateTaxEstimate),
          reasoning: 'Provide estate liquidity for potential estate taxes',
          priority: 'recommended'
        });
      }
    }

    // Long-term care (age 50+)
    if (currentAge >= 50) {
      recommendations.push({
        type: 'long_term_care',
        recommendedCoverage: 200000,  // Average LTC costs
        reasoning: 'Protect against long-term care costs',
        priority: currentAge >= 60 ? 'essential' : 'recommended'
      });
    }

    return {
      recommendations,
      totalRecommendedCoverage: recommendations.reduce((sum, r) => sum + (r.recommendedCoverage || 0), 0),
      existingCoverage,
      gap: recommendations.reduce((sum, r) => sum + (r.recommendedCoverage || 0), 0)
    };
  }
}

export default new MorbidClient();
export { MorbidClient };

