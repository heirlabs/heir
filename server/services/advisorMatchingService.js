/**
 * AdvisorMatchingService
 * 
 * Smart matching algorithm to connect users with jurisdictionally appropriate
 * estate planning professionals based on their specific needs.
 */

import AdvisorProfile from '../models/AdvisorProfile.js';
import User from '../models/User.js';
import { 
  COUNTRIES, 
  US_STATES, 
  getJurisdictionRequirements,
  isQualifiedForJurisdiction 
} from '../data/jurisdictions.js';

// Professional type definitions with required credentials by jurisdiction
export const PROFESSIONAL_TYPES = {
  estate_attorney: {
    name: 'Estate Planning Attorney',
    icon: '⚖️',
    description: 'Specializes in wills, trusts, and estate law',
    requiredCredentials: ['bar_license'],
    canDraft: ['will', 'trust', 'poa', 'healthcare_directive'],
    weight: 100 // Higher weight for core estate planning
  },
  tax_attorney: {
    name: 'Tax Attorney',
    icon: '📊',
    description: 'Specializes in estate tax and tax planning',
    requiredCredentials: ['bar_license', 'llm_tax'],
    canDraft: ['trust'],
    weight: 80
  },
  cpa: {
    name: 'Certified Public Accountant',
    icon: '🧮',
    description: 'Tax planning, valuations, and financial reporting',
    requiredCredentials: ['cpa_license'],
    canDraft: [],
    weight: 70
  },
  cfp: {
    name: 'Certified Financial Planner',
    icon: '💼',
    description: 'Comprehensive financial and retirement planning',
    requiredCredentials: ['cfp_certification'],
    canDraft: [],
    weight: 60
  },
  wealth_manager: {
    name: 'Wealth Manager',
    icon: '💰',
    description: 'Investment management and wealth preservation',
    requiredCredentials: ['series_65', 'ria_registration'],
    canDraft: [],
    weight: 50
  },
  insurance_specialist: {
    name: 'Insurance Specialist',
    icon: '🛡️',
    description: 'Life insurance, annuities, and estate liquidity',
    requiredCredentials: ['insurance_license'],
    canDraft: [],
    weight: 40
  },
  notary: {
    name: 'Notary Public',
    icon: '📋',
    description: 'Document authentication and witnessing',
    requiredCredentials: ['notary_commission'],
    canDraft: [],
    weight: 20
  },
  trust_officer: {
    name: 'Trust Officer',
    icon: '🏦',
    description: 'Corporate trustee and trust administration',
    requiredCredentials: ['ctfa_certification'],
    canDraft: [],
    weight: 30
  },
  islamic_scholar: {
    name: 'Islamic Finance Scholar',
    icon: '☪️',
    description: 'Sharia-compliant estate planning and faraid',
    requiredCredentials: ['islamic_finance_cert'],
    canDraft: ['will'],
    weight: 90 // High for users with Islamic inheritance needs
  }
};

// Legal system mappings for jurisdictions
export const LEGAL_SYSTEMS = {
  common_law: {
    countries: ['US', 'UK', 'CA', 'AU', 'NZ', 'IE', 'SG', 'HK', 'IN', 'MY', 'PH', 'NG', 'KE', 'ZA'],
    characteristics: ['testamentary_freedom', 'trust_recognition', 'probate_court']
  },
  civil_law: {
    countries: ['FR', 'DE', 'IT', 'ES', 'PT', 'NL', 'BE', 'AT', 'CH', 'BR', 'MX', 'AR', 'JP', 'KR', 'TW'],
    characteristics: ['forced_heirship', 'notarial_system', 'civil_code']
  },
  islamic_law: {
    countries: ['SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'EG', 'MY', 'ID', 'PK', 'BD'],
    characteristics: ['faraid_rules', 'wasiyyah_limits', 'islamic_court']
  },
  mixed_system: {
    countries: ['ZA', 'LA', 'SC', 'PH'],
    characteristics: ['multiple_inheritance_regimes']
  }
};

// State-specific requirements for US
export const US_STATE_REQUIREMENTS = {
  CA: { communityProperty: true, noContestClause: true, witnessRequirement: 2 },
  TX: { communityProperty: true, independentAdministration: true, witnessRequirement: 2 },
  NY: { elective_share: true, right_of_election: true, witnessRequirement: 2 },
  FL: { homestead_protection: true, elective_share: true, witnessRequirement: 2 },
  // Add more states...
};

class AdvisorMatchingService {
  /**
   * Get personalized advisor recommendations based on user's estate plan and jurisdiction
   * @param {ObjectId|Object} userOrId - Either a user ID or a user object (for dev bypass)
   * @param {Object} options - Options like limit
   */
  static async getRecommendations(userOrId, options = {}) {
    let user;
    
    // Check if we received a user object directly (from dev bypass) or an ID
    if (userOrId && typeof userOrId === 'object' && userOrId.profile) {
      // Already have user object
      user = userOrId;
    } else {
      // Try to find user by ID
      user = await User.findById(userOrId);
      if (!user) {
        // In development, create a mock user for testing
        if (process.env.NODE_ENV !== 'production') {
          user = {
            _id: userOrId,
            email: 'dev@test.com',
            profile: {
              firstName: 'Dev',
              lastName: 'Tester',
              kycVerified: true,
              jurisdiction: 'US-CA'
            },
            vaults: [],
            languageCode: 'en'
          };
          console.log('[DEV] Using mock user for matching');
        } else {
          throw new Error('User not found');
        }
      }
    }

    // Extract user's needs from their vaults/plans
    const userNeeds = await this.analyzeUserNeeds(user);
    
    // Determine which professional types are needed
    const requiredProfessionals = this.determineRequiredProfessionals(userNeeds);
    
    // Find matching advisors for each type
    const recommendations = await this.findMatchingAdvisors(
      requiredProfessionals, 
      userNeeds,
      options
    );
    
    return {
      userNeeds,
      requiredProfessionals,
      recommendations,
      jurisdiction: userNeeds.jurisdiction
    };
  }

  /**
   * Analyze user's estate planning needs from their profile and vaults
   */
  static async analyzeUserNeeds(user) {
    const needs = {
      jurisdiction: {
        country: user.profile?.jurisdiction || 'US',
        state: null,
        legalSystem: 'common_law'
      },
      assetTypes: [],
      totalEstimatedValue: 0,
      beneficiaryCount: 0,
      hasMinors: false,
      hasSpecialNeeds: false,
      hasCryptoAssets: false,
      hasRealEstate: false,
      hasBusinessInterests: false,
      hasInternationalAssets: false,
      inheritanceTemplate: null,
      urgency: 'normal',
      documentTypes: [],
      languages: [user.languageCode || 'en']
    };

    // Parse jurisdiction
    if (needs.jurisdiction.country === 'US' && user.profile?.jurisdiction) {
      const parts = user.profile.jurisdiction.split('-');
      if (parts.length === 2) {
        needs.jurisdiction.state = parts[1];
      }
    }

    // Determine legal system
    needs.jurisdiction.legalSystem = this.getLegalSystem(needs.jurisdiction.country);

    // Analyze vaults for asset information
    if (user.vaults?.length) {
      for (const vault of user.vaults) {
        if (vault.metadata) {
          needs.beneficiaryCount += vault.metadata.beneficiaryCount || 0;
          needs.assetTypes.push(...(vault.metadata.assetTypes || []));
        }
      }
    }

    // Check user profile for nationality (may need Islamic law expertise)
    if (user.profile?.nationality) {
      const islamicNationalities = ['Saudi', 'Emirati', 'Qatari', 'Kuwaiti', 'Pakistani', 'Bangladeshi', 'Indonesian', 'Malaysian'];
      if (islamicNationalities.includes(user.profile.nationality)) {
        needs.mayNeedIslamicLaw = true;
      }
    }

    // Deduplicate asset types
    needs.assetTypes = [...new Set(needs.assetTypes)];

    // Infer needs from asset types
    needs.hasCryptoAssets = needs.assetTypes.some(a => 
      ['cryptocurrency', 'nft', 'digital_asset'].includes(a)
    );
    needs.hasRealEstate = needs.assetTypes.some(a => 
      ['real_estate', 'property'].includes(a)
    );
    needs.hasBusinessInterests = needs.assetTypes.some(a => 
      ['business', 'equity', 'partnership'].includes(a)
    );

    return needs;
  }

  /**
   * Determine which professional types the user needs
   */
  static determineRequiredProfessionals(needs) {
    const required = [];
    
    // Everyone needs an estate planning attorney
    required.push({
      type: 'estate_attorney',
      priority: 'critical',
      reason: 'Core estate planning documents and legal advice',
      specializations: this.getAttorneySpecializations(needs)
    });

    // Tax planning needs
    if (needs.totalEstimatedValue > 1000000 || needs.hasBusinessInterests) {
      required.push({
        type: 'cpa',
        priority: 'high',
        reason: 'Estate tax planning and asset valuation',
        specializations: ['tax_planning', 'estate_planning']
      });
    }

    // High net worth needs wealth management
    if (needs.totalEstimatedValue > 5000000) {
      required.push({
        type: 'wealth_manager',
        priority: 'recommended',
        reason: 'Investment management and wealth preservation',
        specializations: ['wealth_management']
      });
    }

    // Complex tax situations need tax attorney
    if (needs.hasInternationalAssets || needs.hasBusinessInterests) {
      required.push({
        type: 'tax_attorney',
        priority: 'high',
        reason: 'Complex tax planning and international considerations',
        specializations: ['tax_planning', 'international_planning']
      });
    }

    // Life insurance for estate liquidity
    if (needs.totalEstimatedValue > 500000 || needs.hasBusinessInterests) {
      required.push({
        type: 'insurance_specialist',
        priority: 'recommended',
        reason: 'Estate liquidity and wealth transfer strategies',
        specializations: ['estate_planning']
      });
    }

    // Islamic law expertise
    if (needs.mayNeedIslamicLaw || needs.jurisdiction.legalSystem === 'islamic_law') {
      required.push({
        type: 'islamic_scholar',
        priority: 'critical',
        reason: 'Sharia-compliant estate planning',
        specializations: ['islamic_inheritance']
      });
    }

    // Crypto assets need specialized expertise
    if (needs.hasCryptoAssets) {
      // Add crypto specialization to attorney requirement
      const attorney = required.find(r => r.type === 'estate_attorney');
      if (attorney) {
        attorney.specializations.push('crypto_assets');
      }
    }

    return required;
  }

  /**
   * Get attorney specializations based on needs
   */
  static getAttorneySpecializations(needs) {
    const specs = ['estate_planning'];
    
    if (needs.hasBusinessInterests) specs.push('business_succession');
    if (needs.hasRealEstate) specs.push('real_estate');
    if (needs.hasCryptoAssets) specs.push('crypto_assets');
    if (needs.hasInternationalAssets) specs.push('international_planning');
    if (needs.hasMinors || needs.hasSpecialNeeds) specs.push('family_trusts');
    
    // Legal system specific
    if (needs.jurisdiction.legalSystem === 'civil_law') {
      specs.push('civil_law');
    } else if (needs.jurisdiction.legalSystem === 'common_law') {
      specs.push('common_law');
    }
    
    return specs;
  }

  /**
   * Find matching advisors for required professional types
   */
  static async findMatchingAdvisors(requiredProfessionals, userNeeds, options = {}) {
    const results = [];
    
    for (const requirement of requiredProfessionals) {
      const query = {
        verificationStatus: 'verified',
        isActive: true,
        acceptingClients: true,
        professionalType: requirement.type
      };

      // Jurisdiction matching - critical for legal professionals
      if (['estate_attorney', 'tax_attorney', 'notary'].includes(requirement.type)) {
        query['jurisdictions'] = {
          $elemMatch: {
            country: userNeeds.jurisdiction.country,
            isLicensed: true,
            ...(userNeeds.jurisdiction.state && { state: userNeeds.jurisdiction.state })
          }
        };
      } else {
        // For non-legal professionals, just match country
        query['jurisdictions.country'] = userNeeds.jurisdiction.country;
      }

      // Specialization matching
      if (requirement.specializations?.length) {
        query.specializations = { $in: requirement.specializations };
      }

      // Language preference
      if (userNeeds.languages?.length) {
        query.languages = { $in: userNeeds.languages };
      }

      // Find advisors
      let advisors = await AdvisorProfile.find(query)
        .populate('socialProfileId', 'displayName handle avatar bio badges')
        .sort({ 
          isFeatured: -1, 
          'stats.rating': -1, 
          'stats.reviewCount': -1 
        })
        .limit(options.limit || 5);

      // Calculate match scores
      advisors = advisors.map(advisor => ({
        advisor: advisor.toObject(),
        matchScore: this.calculateMatchScore(advisor, requirement, userNeeds),
        matchReasons: this.getMatchReasons(advisor, requirement, userNeeds)
      }));

      // Sort by match score
      advisors.sort((a, b) => b.matchScore - a.matchScore);

      results.push({
        professionalType: requirement.type,
        typeName: PROFESSIONAL_TYPES[requirement.type]?.name || requirement.type,
        typeIcon: PROFESSIONAL_TYPES[requirement.type]?.icon || '👤',
        priority: requirement.priority,
        reason: requirement.reason,
        advisors
      });
    }

    return results;
  }

  /**
   * Calculate match score for an advisor
   */
  static calculateMatchScore(advisor, requirement, userNeeds) {
    let score = 50; // Base score

    // Jurisdiction match (most important for legal)
    const hasExactJurisdiction = advisor.jurisdictions?.some(j => 
      j.country === userNeeds.jurisdiction.country && 
      j.isLicensed &&
      (!userNeeds.jurisdiction.state || j.state === userNeeds.jurisdiction.state)
    );
    if (hasExactJurisdiction) score += 25;

    // Specialization overlap
    const specOverlap = requirement.specializations?.filter(s => 
      advisor.specializations?.includes(s)
    ).length || 0;
    score += specOverlap * 5;

    // Experience bonus
    if (advisor.yearsExperience >= 20) score += 10;
    else if (advisor.yearsExperience >= 10) score += 7;
    else if (advisor.yearsExperience >= 5) score += 4;

    // Rating bonus
    if (advisor.stats?.rating >= 4.5) score += 10;
    else if (advisor.stats?.rating >= 4.0) score += 5;

    // Review count bonus (social proof)
    if (advisor.stats?.reviewCount >= 50) score += 5;
    else if (advisor.stats?.reviewCount >= 20) score += 3;

    // Language match bonus
    const languageMatch = advisor.languages?.some(l => 
      userNeeds.languages?.includes(l)
    );
    if (languageMatch) score += 5;

    // Featured advisors get slight boost
    if (advisor.isFeatured) score += 3;

    // Cap at 100
    return Math.min(100, score);
  }

  /**
   * Get human-readable match reasons
   */
  static getMatchReasons(advisor, requirement, userNeeds) {
    const reasons = [];

    // Jurisdiction
    const jurisdiction = advisor.jurisdictions?.find(j => 
      j.country === userNeeds.jurisdiction.country && j.isLicensed
    );
    if (jurisdiction) {
      if (jurisdiction.state === userNeeds.jurisdiction.state) {
        reasons.push(`Licensed in ${jurisdiction.state}, ${jurisdiction.country}`);
      } else {
        reasons.push(`Licensed in ${jurisdiction.country}`);
      }
    }

    // Specializations
    const matchingSpecs = requirement.specializations?.filter(s => 
      advisor.specializations?.includes(s)
    );
    if (matchingSpecs?.length) {
      reasons.push(`Specializes in ${matchingSpecs.slice(0, 2).join(', ').replace(/_/g, ' ')}`);
    }

    // Experience
    if (advisor.yearsExperience >= 10) {
      reasons.push(`${advisor.yearsExperience}+ years of experience`);
    }

    // Rating
    if (advisor.stats?.rating >= 4.5) {
      reasons.push(`Highly rated (${advisor.stats.rating}/5)`);
    }

    // Response time
    if (advisor.stats?.responseTime === 'within_hour') {
      reasons.push('Responds quickly');
    }

    return reasons;
  }

  /**
   * Get legal system for a country
   */
  static getLegalSystem(countryCode) {
    for (const [system, data] of Object.entries(LEGAL_SYSTEMS)) {
      if (data.countries.includes(countryCode)) {
        return system;
      }
    }
    return 'common_law'; // Default
  }

  /**
   * Search advisors with advanced filters
   */
  static async searchAdvisors(filters = {}) {
    const query = {
      verificationStatus: 'verified',
      isActive: true
    };

    // Professional type filter
    if (filters.professionalType) {
      query.professionalType = filters.professionalType;
    }

    // Jurisdiction filter (exact match for licensed)
    if (filters.country) {
      const jurisdictionMatch = {
        country: filters.country,
        isLicensed: true
      };
      if (filters.state) {
        jurisdictionMatch.state = filters.state;
      }
      query.jurisdictions = { $elemMatch: jurisdictionMatch };
    }

    // Specializations filter
    if (filters.specializations?.length) {
      query.specializations = { $in: filters.specializations };
    }

    // Languages filter
    if (filters.languages?.length) {
      query.languages = { $in: filters.languages };
    }

    // Accepting clients filter
    if (filters.acceptingClients !== undefined) {
      query.acceptingClients = filters.acceptingClients;
    }

    // Consultation type filter
    if (filters.consultationType) {
      query.consultationType = filters.consultationType;
    }

    // Price range filter
    if (filters.maxRate) {
      query.consultationRate = { $lte: filters.maxRate };
    }

    // Sort options
    let sort = { isFeatured: -1 };
    switch (filters.sortBy) {
      case 'rating':
        sort['stats.rating'] = -1;
        break;
      case 'experience':
        sort.yearsExperience = -1;
        break;
      case 'reviews':
        sort['stats.reviewCount'] = -1;
        break;
      case 'price_low':
        sort.consultationRate = 1;
        break;
      case 'price_high':
        sort.consultationRate = -1;
        break;
      default:
        sort['stats.rating'] = -1;
    }

    const advisors = await AdvisorProfile.find(query)
      .populate('socialProfileId', 'displayName handle avatar bio badges')
      .sort(sort)
      .skip(filters.skip || 0)
      .limit(filters.limit || 20);

    const total = await AdvisorProfile.countDocuments(query);

    return { advisors, total };
  }
}

export default AdvisorMatchingService;

