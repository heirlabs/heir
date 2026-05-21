/**
 * ActuarialService
 * 
 * Business logic layer for actuarial profile management.
 * Orchestrates the MorbidClient for calculations and manages
 * profile persistence and updates.
 */

import ActuarialProfile from '../models/ActuarialProfile.js';
import morbidClient from './morbidClient.js';
import User from '../models/User.js';
import { FilingService } from './filing/index.js';

class ActuarialService {
  /**
   * Build a complete actuarial profile for a subject
   * @param {Object} subjectData - Data about the subject (user or beneficiary)
   * @param {ObjectId} ownerId - The user who owns this profile
   * @param {Object} options - Additional options
   */
  async buildProfile(subjectData, ownerId, options = {}) {
    const {
      subjectType = 'user',
      subjectId,
      firstName,
      lastName,
      demographics,
      consentGiven = false
    } = subjectData;

    // Validate required fields
    if (!demographics?.birthDate || !demographics?.gender) {
      throw new Error('Birth date and gender are required for actuarial calculations');
    }

    // Calculate life expectancy
    const lifeExpectancy = morbidClient.calculateLifeExpectancy(demographics);

    // Perform risk assessment
    const riskAssessment = morbidClient.assessRisk({
      demographics,
      lifeExpectancy
    });

    // Calculate financial metrics
    const financialMetrics = this._calculateFinancialMetrics(
      lifeExpectancy,
      demographics,
      options
    );

    // Create or update the profile
    const profileData = {
      subjectType,
      subjectId: subjectId || ownerId,
      ownerId,
      subjectName: { firstName, lastName },
      demographics: {
        birthDate: new Date(demographics.birthDate),
        gender: demographics.gender,
        country: demographics.country || 'US',
        state: demographics.state,
        smokingStatus: demographics.smokingStatus || 'unknown',
        healthRating: demographics.healthRating || 'unknown',
        bmi: demographics.bmi,
        occupation: demographics.occupation,
        educationLevel: demographics.educationLevel || 'unknown',
        maritalStatus: demographics.maritalStatus || 'unknown',
        incomeLevel: demographics.incomeLevel || 'unknown'
      },
      lifeExpectancy,
      financialMetrics,
      riskAssessment,
      consentGiven,
      consentTimestamp: consentGiven ? new Date() : undefined,
      consentVersion: consentGiven ? '1.0' : undefined,
      modelVersion: 'MORBID-v010',
      isStale: false,
      staleReason: null
    };

    // Check for existing profile
    let profile = await ActuarialProfile.findOne({
      subjectType,
      subjectId: profileData.subjectId
    });

    if (profile) {
      // Update existing profile
      Object.assign(profile, profileData);
      profile.conversationHistory = profile.conversationHistory || [];
    } else {
      // Create new profile
      profile = new ActuarialProfile(profileData);
    }

    await profile.save();
    return profile;
  }

  /**
   * Get a quick estimate without persisting a full profile
   * @param {Object} demographics - Basic demographic information
   */
  async quickEstimate(demographics) {
    if (!demographics?.birthDate || !demographics?.gender) {
      throw new Error('Birth date and gender are required');
    }

    const lifeExpectancy = morbidClient.calculateLifeExpectancy(demographics);

    // Basic risk level based on life expectancy
    let riskLevel = 'low';
    if (lifeExpectancy.estimatedYears < 10) {
      riskLevel = 'critical';
    } else if (lifeExpectancy.estimatedYears < 20) {
      riskLevel = 'high';
    } else if (lifeExpectancy.estimatedYears < 30) {
      riskLevel = 'moderate';
    }

    return {
      currentAge: lifeExpectancy.currentAge,
      estimatedYears: lifeExpectancy.estimatedYears,
      estimatedLifespan: lifeExpectancy.estimatedLifespan,
      confidenceInterval: lifeExpectancy.confidenceInterval,
      riskLevel,
      factors: lifeExpectancy.factors.slice(0, 3),  // Top 3 factors
      dataQuality: this._assessDataQuality(demographics),
      disclaimer: 'This is an estimate based on population averages. Individual outcomes vary.'
    };
  }

  /**
   * Refresh an existing profile with updated calculations
   * @param {ObjectId} profileId - The profile to refresh
   */
  async refreshProfile(profileId) {
    const profile = await ActuarialProfile.findById(profileId);
    if (!profile) {
      throw new Error('Profile not found');
    }

    // Recalculate with existing demographics
    const lifeExpectancy = morbidClient.calculateLifeExpectancy(profile.demographics);
    const riskAssessment = morbidClient.assessRisk({
      demographics: profile.demographics,
      lifeExpectancy
    });
    const financialMetrics = this._calculateFinancialMetrics(
      lifeExpectancy,
      profile.demographics
    );

    // Update profile
    profile.lifeExpectancy = lifeExpectancy;
    profile.riskAssessment = riskAssessment;
    profile.financialMetrics = financialMetrics;
    profile.isStale = false;
    profile.staleReason = null;
    profile.lastUpdated = new Date();

    await profile.save();
    return profile;
  }

  /**
   * Compare multiple profiles (e.g., testator vs beneficiaries)
   * @param {Array} profileIds - Array of profile IDs to compare
   */
  async compareProfiles(profileIds) {
    if (!profileIds || profileIds.length < 2) {
      throw new Error('At least 2 profiles required for comparison');
    }

    const profiles = await ActuarialProfile.find({
      _id: { $in: profileIds }
    });

    if (profiles.length < 2) {
      throw new Error('Could not find all requested profiles');
    }

    // Sort by subject type (user first, then beneficiaries)
    profiles.sort((a, b) => {
      if (a.subjectType === 'user') return -1;
      if (b.subjectType === 'user') return 1;
      return 0;
    });

    const comparison = {
      profiles: profiles.map(p => ({
        id: p._id,
        subjectType: p.subjectType,
        name: p.subjectName ? `${p.subjectName.firstName} ${p.subjectName.lastName}`.trim() : 'Unknown',
        currentAge: p.lifeExpectancy?.currentAge,
        estimatedYears: p.lifeExpectancy?.estimatedYears,
        estimatedLifespan: p.lifeExpectancy?.estimatedLifespan,
        riskLevel: p.riskAssessment?.overallRisk
      })),
      matrix: []
    };

    // Build comparison matrix
    for (let i = 0; i < profiles.length; i++) {
      for (let j = i + 1; j < profiles.length; j++) {
        const profileA = profiles[i];
        const profileB = profiles[j];

        const yearsDiff = (profileA.lifeExpectancy?.estimatedYears || 0) - 
                          (profileB.lifeExpectancy?.estimatedYears || 0);

        // Calculate probability that A outlives B (simplified)
        const outliveProbability = this._calculateOutliveProbability(
          profileA.lifeExpectancy,
          profileB.lifeExpectancy
        );

        comparison.matrix.push({
          profileA: {
            id: profileA._id,
            name: profileA.subjectName ? `${profileA.subjectName.firstName} ${profileA.subjectName.lastName}`.trim() : 'Unknown'
          },
          profileB: {
            id: profileB._id,
            name: profileB.subjectName ? `${profileB.subjectName.firstName} ${profileB.subjectName.lastName}`.trim() : 'Unknown'
          },
          yearsDifference: Math.round(yearsDiff * 10) / 10,
          outliveProbabilityAB: Math.round(outliveProbability * 100),
          outliveProbabilityBA: Math.round((1 - outliveProbability) * 100)
        });
      }
    }

    // Summary insights
    comparison.insights = this._generateComparisonInsights(comparison);

    return comparison;
  }

  /**
   * Get estate planning recommendations based on actuarial data
   * @param {ObjectId} profileId - The profile to analyze
   * @param {Object} estateData - Additional estate information
   */
  async getEstateRecommendations(profileId, estateData = {}) {
    const profile = await ActuarialProfile.findById(profileId);
    if (!profile) {
      throw new Error('Profile not found');
    }

    const recommendations = [];
    const lifeExp = profile.lifeExpectancy;
    const risk = profile.riskAssessment;

    // Urgency-based recommendations
    if (lifeExp?.estimatedYears < 10) {
      recommendations.push({
        category: 'urgency',
        priority: 'critical',
        title: 'Immediate Estate Planning Required',
        description: 'Based on actuarial projections, estate planning should be prioritized immediately.',
        actions: [
          'Create or update will within 30 days',
          'Establish healthcare directives',
          'Review all beneficiary designations',
          'Consider simplified trust structures'
        ]
      });
    } else if (lifeExp?.estimatedYears < 20) {
      recommendations.push({
        category: 'urgency',
        priority: 'high',
        title: 'Prioritize Estate Planning',
        description: 'Estate planning should be a priority within the next year.',
        actions: [
          'Schedule comprehensive estate planning review',
          'Update will and trust documents',
          'Consider asset protection strategies'
        ]
      });
    }

    // Risk-based recommendations
    if (risk?.overallRisk === 'critical' || risk?.overallRisk === 'high') {
      const highRiskCategories = risk.categories?.filter(c => 
        c.level === 'high' || c.level === 'critical'
      );

      for (const category of highRiskCategories || []) {
        recommendations.push({
          category: category.category,
          priority: category.level === 'critical' ? 'urgent' : 'high',
          title: `Address ${category.category.charAt(0).toUpperCase() + category.category.slice(1)} Risk`,
          description: `${category.category} risk score is ${category.score}/100`,
          actions: category.factors || []
        });
      }
    }

    // Insurance recommendations
    if (estateData.annualIncome || estateData.currentAssets) {
      const insuranceNeeds = morbidClient.calculateInsuranceNeeds({
        currentAge: lifeExp?.currentAge,
        lifeExpectancy: lifeExp?.estimatedYears,
        annualIncome: estateData.annualIncome,
        currentDebts: estateData.currentDebts,
        currentAssets: estateData.currentAssets,
        dependents: estateData.dependents,
        existingCoverage: estateData.existingCoverage
      });

      if (insuranceNeeds.recommendations?.length > 0) {
        recommendations.push({
          category: 'insurance',
          priority: 'high',
          title: 'Review Insurance Coverage',
          description: `Recommended additional coverage: $${insuranceNeeds.gap.toLocaleString()}`,
          actions: insuranceNeeds.recommendations.map(r => 
            `${r.type.replace(/_/g, ' ')}: $${r.recommendedCoverage.toLocaleString()} - ${r.reasoning}`
          )
        });
      }
    }

    // Add timeline recommendations
    const planningHorizon = {
      shortTerm: Math.min(5, lifeExp?.estimatedYears || 5),
      mediumTerm: Math.min(15, lifeExp?.estimatedYears || 15),
      longTerm: lifeExp?.estimatedYears || 30
    };

    recommendations.push({
      category: 'timeline',
      priority: 'medium',
      title: 'Estate Planning Timeline',
      description: 'Suggested milestones for estate planning activities',
      timeline: {
        immediate: ['Update beneficiary designations', 'Create/review healthcare proxy'],
        shortTerm: [`${planningHorizon.shortTerm} years: Major document review`],
        mediumTerm: [`${planningHorizon.mediumTerm} years: Asset restructuring consideration`],
        longTerm: [`${planningHorizon.longTerm} years: Full estate plan evaluation`]
      }
    });

    return {
      profileSummary: profile.getSummary(),
      recommendations,
      planningHorizon,
      generatedAt: new Date()
    };
  }

  /**
   * Create a draft life insurance policy filing from actuarial context
   * @param {Object} params - Filing parameters
   */
  async createInsurancePolicyFilingDraft({
    userId,
    profileId = null,
    jurisdiction,
    filingData,
    options = {}
  }) {
    if (!filingData?.consentGiven) {
      throw new Error('Consent is required to create an insurance policy filing');
    }

    let profile = null;
    if (profileId) {
      profile = await ActuarialProfile.findOne({
        _id: profileId,
        ownerId: userId
      });
    }

    const user = await User.findById(userId).select('firstName lastName profile');
    const policyholderName = filingData.policyholder || {
      firstName: user?.profile?.firstName || user?.firstName || '',
      lastName: user?.profile?.lastName || user?.lastName || ''
    };

    const draftData = {
      policyholder: policyholderName,
      insurer: filingData.insurer,
      policyType: filingData.policyType,
      coverageAmount: filingData.coverageAmount,
      premium: filingData.premium,
      issueDate: filingData.issueDate,
      beneficiaries: filingData.beneficiaries,
      consentGiven: true,
      consentTimestamp: filingData.consentTimestamp || new Date().toISOString(),
      actuarialContext: profile ? {
        profileId: profile._id,
        currentAge: profile.lifeExpectancy?.currentAge,
        estimatedYears: profile.lifeExpectancy?.estimatedYears,
        overallRisk: profile.riskAssessment?.overallRisk
      } : undefined
    };

    const filing = await FilingService.createFiling({
      userId,
      category: 'insurance_policy_filing',
      filingType: 'life_insurance_policy',
      jurisdiction,
      data: draftData,
      options,
      linkedEntities: profile ? { actuarialProfileId: profile._id } : {}
    });

    filing.addEvent(
      'created',
      'Filing draft created from actuarial chat',
      { source: 'actuarial_chat', profileId: profile?._id },
      { type: 'system', id: 'actuarial_chat' }
    );
    await filing.save();

    return filing;
  }

  /**
   * Handle chat interaction with MORBID
   * @param {ObjectId} profileId - Profile for context (optional)
   * @param {Array} messages - Chat messages
   * @param {ObjectId} userId - User making the request
   */
  async chat(profileId, messages, userId) {
    let context = {};
    let profile = null;

    // Load profile context if provided
    if (profileId) {
      profile = await ActuarialProfile.findOne({
        _id: profileId,
        ownerId: userId
      });

      if (profile) {
        context = {
          demographics: {
            age: profile.lifeExpectancy?.currentAge,
            gender: profile.demographics?.gender,
            country: profile.demographics?.country
          },
          lifeExpectancy: profile.lifeExpectancy,
          riskAssessment: profile.riskAssessment
        };
      }
    }

    // Get response from MORBID
    const response = await morbidClient.chat(messages, context);

    // Save conversation to profile if available
    if (profile) {
      // Add user message
      const lastUserMessage = messages[messages.length - 1];
      if (lastUserMessage?.role === 'user') {
        profile.conversationHistory.push({
          role: 'user',
          content: lastUserMessage.content,
          timestamp: new Date()
        });
      }

      // Add assistant response
      profile.conversationHistory.push({
        role: 'assistant',
        content: response.content,
        timestamp: new Date(),
        metadata: { source: response.source }
      });

      // Keep only last 50 messages
      if (profile.conversationHistory.length > 50) {
        profile.conversationHistory = profile.conversationHistory.slice(-50);
      }

      await profile.save();
    }

    return {
      response: response.content,
      source: response.source,
      profileId: profile?._id
    };
  }

  /**
   * Get all profiles for a user
   * @param {ObjectId} userId - The user's ID
   */
  async getUserProfiles(userId) {
    const profiles = await ActuarialProfile.findByOwner(userId);
    return profiles.map(p => p.getSummary());
  }

  /**
   * Get a specific profile
   * @param {ObjectId} profileId - Profile ID
   * @param {ObjectId} userId - User ID for authorization
   */
  async getProfile(profileId, userId) {
    const profile = await ActuarialProfile.findOne({
      _id: profileId,
      ownerId: userId
    });

    if (!profile) {
      throw new Error('Profile not found');
    }

    return profile;
  }

  /**
   * Delete a profile
   * @param {ObjectId} profileId - Profile ID
   * @param {ObjectId} userId - User ID for authorization
   */
  async deleteProfile(profileId, userId) {
    const result = await ActuarialProfile.findOneAndDelete({
      _id: profileId,
      ownerId: userId
    });

    if (!result) {
      throw new Error('Profile not found or not authorized');
    }

    return { deleted: true, profileId };
  }

  /**
   * Update demographics and recalculate
   * @param {ObjectId} profileId - Profile ID
   * @param {Object} demographics - New demographic data
   * @param {ObjectId} userId - User ID for authorization
   */
  async updateDemographics(profileId, demographics, userId) {
    const profile = await ActuarialProfile.findOne({
      _id: profileId,
      ownerId: userId
    });

    if (!profile) {
      throw new Error('Profile not found');
    }

    // Merge new demographics
    Object.assign(profile.demographics, demographics);

    // Recalculate
    profile.lifeExpectancy = morbidClient.calculateLifeExpectancy(profile.demographics);
    profile.riskAssessment = morbidClient.assessRisk({
      demographics: profile.demographics,
      lifeExpectancy: profile.lifeExpectancy
    });
    profile.financialMetrics = this._calculateFinancialMetrics(
      profile.lifeExpectancy,
      profile.demographics
    );

    profile.isStale = false;
    profile.lastUpdated = new Date();

    await profile.save();
    return profile;
  }

  // Private helper methods

  _calculateFinancialMetrics(lifeExpectancy, demographics, options = {}) {
    const discountRate = options.discountRate || 0.05;
    const yearsRemaining = lifeExpectancy.estimatedYears;

    // Present value factor
    const presentValueFactor = 1 / Math.pow(1 + discountRate, yearsRemaining);

    // Annuity factor
    const annuityFactor = (1 - presentValueFactor) / discountRate;

    // Estimated Social Security benefits (US only)
    let estimatedSSBenefits = null;
    if (demographics.country === 'US') {
      const currentAge = lifeExpectancy.currentAge;
      // Rough estimates based on average benefits
      const avgBenefit = 1800; // 2024 average
      
      estimatedSSBenefits = {
        atAge62: Math.round(avgBenefit * 0.70),
        atAge67: Math.round(avgBenefit),
        atAge70: Math.round(avgBenefit * 1.24),
        currency: 'USD'
      };
    }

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
      planningHorizon,
      insuranceNeeds: []  // Calculated separately when asset data available
    };
  }

  _assessDataQuality(demographics) {
    const optionalFields = [
      'smokingStatus', 'healthRating', 'bmi', 'occupation',
      'educationLevel', 'maritalStatus', 'incomeLevel'
    ];

    let filled = 0;
    optionalFields.forEach(field => {
      if (demographics[field] && demographics[field] !== 'unknown') {
        filled++;
      }
    });

    const ratio = filled / optionalFields.length;
    if (ratio >= 0.8) return 'comprehensive';
    if (ratio >= 0.5) return 'detailed';
    if (ratio >= 0.2) return 'basic';
    return 'minimal';
  }

  _calculateOutliveProbability(lifeExpA, lifeExpB) {
    if (!lifeExpA || !lifeExpB) return 0.5;

    // Simplified calculation based on expected remaining years
    const yearsA = lifeExpA.estimatedYears || 0;
    const yearsB = lifeExpB.estimatedYears || 0;

    // Use normal distribution approximation
    const diff = yearsA - yearsB;
    const stdDev = 10; // Assumed standard deviation

    // Probability that A outlives B
    const zScore = diff / (stdDev * Math.sqrt(2));
    const probability = 0.5 * (1 + this._erf(zScore));

    return Math.max(0.01, Math.min(0.99, probability));
  }

  // Error function approximation
  _erf(x) {
    const a1 = 0.254829592;
    const a2 = -0.284496736;
    const a3 = 1.421413741;
    const a4 = -1.453152027;
    const a5 = 1.061405429;
    const p = 0.3275911;

    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);

    const t = 1.0 / (1.0 + p * x);
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

    return sign * y;
  }

  _generateComparisonInsights(comparison) {
    const insights = [];

    // Find the profile with longest life expectancy
    const byLifeExp = [...comparison.profiles].sort(
      (a, b) => (b.estimatedYears || 0) - (a.estimatedYears || 0)
    );

    if (byLifeExp.length >= 2) {
      const longest = byLifeExp[0];
      const shortest = byLifeExp[byLifeExp.length - 1];
      
      insights.push(
        `${longest.name} has the highest projected life expectancy (${longest.estimatedYears} years remaining).`
      );

      if (longest.subjectType === 'user') {
        insights.push(
          'The testator is expected to outlive most beneficiaries, which is typical.'
        );
      } else {
        insights.push(
          'Consider estate planning strategies where beneficiaries may have longer lifespans than the testator.'
        );
      }

      const diff = (longest.estimatedYears || 0) - (shortest.estimatedYears || 0);
      if (diff > 20) {
        insights.push(
          `Significant life expectancy gap of ${Math.round(diff)} years between longest and shortest projections.`
        );
      }
    }

    return insights;
  }
}

export default new ActuarialService();
export { ActuarialService };

