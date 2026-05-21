/**
 * Real Islamic Inheritance Calculations (Mirath)
 * Based on authentic Sharia law principles from Quran and Sunnah
 * 
 * References:
 * - Quran 4:11-12 (inheritance verses)
 * - Hadith collections on inheritance
 * - Classical Islamic jurisprudence texts
 */

/**
 * Fraction utilities for precise calculations
 */
class Fraction {
  constructor(numerator, denominator = 1) {
    if (denominator === 0) {
      throw new Error('Denominator cannot be zero');
    }
    
    const gcd = this.gcd(Math.abs(numerator), Math.abs(denominator));
    this.numerator = numerator / gcd;
    this.denominator = denominator / gcd;
    
    if (this.denominator < 0) {
      this.numerator = -this.numerator;
      this.denominator = -this.denominator;
    }
  }
  
  gcd(a, b) {
    return b === 0 ? a : this.gcd(b, a % b);
  }
  
  add(other) {
    const num = this.numerator * other.denominator + other.numerator * this.denominator;
    const den = this.denominator * other.denominator;
    return new Fraction(num, den);
  }
  
  multiply(other) {
    return new Fraction(
      this.numerator * other.numerator,
      this.denominator * other.denominator
    );
  }
  
  toDecimal() {
    return this.numerator / this.denominator;
  }
  
  toString() {
    return `${this.numerator}/${this.denominator}`;
  }
  
  equals(other) {
    return this.numerator === other.numerator && this.denominator === other.denominator;
  }
}

/**
 * Islamic inheritance calculator
 */
export class IslamicInheritanceCalculator {
  constructor() {
    // Fixed shares (Fara'id) from Quran
    this.fixedShares = {
      // Spouse shares
      husband: {
        withChildren: new Fraction(1, 4),
        withoutChildren: new Fraction(1, 2)
      },
      wife: {
        withChildren: new Fraction(1, 8),
        withoutChildren: new Fraction(1, 4)
      },
      
      // Parent shares
      father: {
        withMaleChildren: new Fraction(1, 6),
        withoutMaleChildren: new Fraction(1, 6) // Plus remainder after fixed shares
      },
      mother: {
        withChildren: new Fraction(1, 6),
        withoutChildrenButSiblings: new Fraction(1, 6),
        withoutChildrenOrSiblings: new Fraction(1, 3),
        withSpouseOnly: new Fraction(1, 3)
      },
      
      // Sibling shares (when no children or father)
      fullBrother: {
        // Asabah (residuary)
        base: 'residuary'
      },
      fullSister: {
        alone: new Fraction(1, 2),
        twoOrMore: new Fraction(2, 3),
        withBrothers: 'half_of_brother_share'
      },
      
      // Paternal grandfather (when no father)
      paternalGrandfather: {
        withChildren: new Fraction(1, 6),
        withoutChildren: 'residuary'
      },
      
      // Paternal grandmother
      paternalGrandmother: {
        base: new Fraction(1, 6) // Shared with maternal grandmother if both exist
      },
      
      // Maternal grandmother
      maternalGrandmother: {
        base: new Fraction(1, 6) // Shared with paternal grandmother if both exist
      }
    };
  }
  
  /**
   * Calculate Islamic inheritance shares
   * @param {Object} heirs - Object describing all heirs
   * @param {number} totalEstate - Total value of estate
   * @returns {Object} Calculated shares for each heir
   */
  calculateInheritance(heirs, totalEstate = 1) {
    // Validate input
    const validation = this.validateHeirs(heirs);
    if (!validation.isValid) {
      throw new Error(`Invalid heirs configuration: ${validation.errors.join(', ')}`);
    }
    
    // Step 1: Calculate fixed shares (Fara'id)
    const fixedSharesResult = this.calculateFixedShares(heirs);
    
    // Step 2: Calculate residuary shares (Asabah)
    const residuaryResult = this.calculateResiduaryShares(heirs, fixedSharesResult);
    
    // Step 3: Handle Awl (shortfall) if fixed shares exceed 100%
    const finalResult = this.handleAwl(fixedSharesResult, residuaryResult, totalEstate);
    
    // Step 4: Apply estate value
    const monetaryResult = this.applyEstateValue(finalResult, totalEstate);
    
    return {
      shares: monetaryResult,
      calculations: {
        fixedShares: fixedSharesResult,
        residuaryShares: residuaryResult,
        totalAllocated: finalResult.totalAllocated,
        hasAwl: finalResult.hasAwl,
        awlMultiplier: finalResult.awlMultiplier
      },
      summary: this.generateSummary(monetaryResult, totalEstate)
    };
  }
  
  /**
   * Validate heirs configuration according to Islamic law
   */
  validateHeirs(heirs) {
    const errors = [];
    
    // Basic validations
    if (!heirs || typeof heirs !== 'object') {
      return { isValid: false, errors: ['Heirs must be provided as an object'] };
    }
    
    // Check for negative numbers
    for (const [category, count] of Object.entries(heirs)) {
      if (typeof count === 'number' && count < 0) {
        errors.push(`${category} cannot be negative`);
      }
    }
    
    // Specific Islamic law validations
    
    // Only one spouse allowed
    if ((heirs.husband && heirs.wife) || 
        (heirs.husband > 1) || 
        (heirs.wife > 1)) {
      errors.push('Only one spouse (husband OR wife) is allowed');
    }
    
    // Father and paternal grandfather cannot both inherit
    if (heirs.father && heirs.paternalGrandfather) {
      errors.push('Father and paternal grandfather cannot both be present (father excludes paternal grandfather)');
    }
    
    // Validate maximum number of grandmothers
    if ((heirs.paternalGrandmother || 0) + (heirs.maternalGrandmother || 0) > 2) {
      errors.push('Maximum of 2 grandmothers (1 paternal, 1 maternal) allowed');
    }
    
    // Check if there are any heirs at all
    const totalHeirs = Object.values(heirs).reduce((sum, count) => 
      sum + (typeof count === 'number' ? count : 0), 0);
    
    if (totalHeirs === 0) {
      errors.push('At least one heir must be specified');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
  
  /**
   * Calculate fixed shares (Fara'id) according to Quranic injunctions
   */
  calculateFixedShares(heirs) {
    const shares = {};
    let totalFixedShares = new Fraction(0, 1);
    
    const hasChildren = (heirs.sons || 0) + (heirs.daughters || 0) > 0;
    const hasSiblings = (heirs.fullBrothers || 0) + (heirs.fullSisters || 0) + 
                        (heirs.paternalBrothers || 0) + (heirs.paternalSisters || 0) + 
                        (heirs.maternalBrothers || 0) + (heirs.maternalSisters || 0) > 0;
    const hasMaleChildren = (heirs.sons || 0) > 0;
    
    // Spouse shares
    if (heirs.husband) {
      const share = hasChildren 
        ? this.fixedShares.husband.withChildren
        : this.fixedShares.husband.withoutChildren;
      shares.husband = { share, count: 1 };
      totalFixedShares = totalFixedShares.add(share);
    }
    
    if (heirs.wife) {
      const share = hasChildren 
        ? this.fixedShares.wife.withChildren
        : this.fixedShares.wife.withoutChildren;
      shares.wife = { share, count: 1 };
      totalFixedShares = totalFixedShares.add(share);
    }
    
    // Mother's share
    if (heirs.mother) {
      let motherShare;
      if (hasChildren) {
        motherShare = this.fixedShares.mother.withChildren;
      } else if (hasSiblings) {
        motherShare = this.fixedShares.mother.withoutChildrenButSiblings;
      } else if (heirs.husband || heirs.wife) {
        // Special case: with spouse only, mother gets 1/3 of remainder after spouse
        motherShare = this.fixedShares.mother.withSpouseOnly;
      } else {
        motherShare = this.fixedShares.mother.withoutChildrenOrSiblings;
      }
      
      shares.mother = { share: motherShare, count: 1 };
      totalFixedShares = totalFixedShares.add(motherShare);
    }
    
    // Father's share (fixed portion only)
    if (heirs.father && hasChildren) {
      const fatherShare = this.fixedShares.father.withMaleChildren;
      shares.father = { share: fatherShare, count: 1, isPartial: true };
      totalFixedShares = totalFixedShares.add(fatherShare);
    }
    
    // Daughters' shares (when no sons)
    if (heirs.daughters && !hasMaleChildren) {
      let daughterShare;
      if (heirs.daughters === 1) {
        daughterShare = new Fraction(1, 2);
      } else {
        daughterShare = new Fraction(2, 3);
      }
      shares.daughters = { 
        share: daughterShare, 
        count: heirs.daughters,
        individualShare: new Fraction(daughterShare.numerator, daughterShare.denominator * heirs.daughters)
      };
      totalFixedShares = totalFixedShares.add(daughterShare);
    }
    
    // Full sisters' shares (when no brothers and no male children)
    if (heirs.fullSisters && !heirs.fullBrothers && !hasMaleChildren && !heirs.father) {
      let sisterShare;
      if (heirs.fullSisters === 1) {
        sisterShare = this.fixedShares.fullSister.alone;
      } else {
        sisterShare = this.fixedShares.fullSister.twoOrMore;
      }
      shares.fullSisters = { 
        share: sisterShare, 
        count: heirs.fullSisters,
        individualShare: new Fraction(sisterShare.numerator, sisterShare.denominator * heirs.fullSisters)
      };
      totalFixedShares = totalFixedShares.add(sisterShare);
    }
    
    // Grandmothers' shares
    const grandmothersCount = (heirs.paternalGrandmother || 0) + (heirs.maternalGrandmother || 0);
    if (grandmothersCount > 0 && !heirs.mother) {
      const grandmotherTotalShare = new Fraction(1, 6);
      const individualGrandmotherShare = new Fraction(1, 6 * grandmothersCount);
      
      if (heirs.paternalGrandmother) {
        shares.paternalGrandmother = {
          share: individualGrandmotherShare,
          count: 1
        };
      }
      
      if (heirs.maternalGrandmother) {
        shares.maternalGrandmother = {
          share: individualGrandmotherShare,
          count: 1
        };
      }
      
      totalFixedShares = totalFixedShares.add(grandmotherTotalShare);
    }
    
    return {
      shares,
      totalFixedShares
    };
  }
  
  /**
   * Calculate residuary shares (Asabah) for those who inherit the remainder
   */
  calculateResiduaryShares(heirs, fixedResult) {
    const residuaryShares = {};
    const remainder = new Fraction(1, 1).add(new Fraction(-fixedResult.totalFixedShares.numerator, fixedResult.totalFixedShares.denominator));
    
    const hasMaleChildren = (heirs.sons || 0) > 0;
    
    // Sons and daughters inherit as residuary when sons are present
    if (heirs.sons || (heirs.daughters && hasMaleChildren)) {
      const totalChildren = (heirs.sons || 0) + (heirs.daughters || 0);
      const maleUnits = (heirs.sons || 0) * 2; // Each son gets 2 units
      const femaleUnits = (heirs.daughters || 0) * 1; // Each daughter gets 1 unit
      const totalUnits = maleUnits + femaleUnits;
      
      if (heirs.sons) {
        const sonShare = remainder.multiply(new Fraction(maleUnits, totalUnits));
        residuaryShares.sons = {
          share: sonShare,
          count: heirs.sons,
          individualShare: new Fraction(sonShare.numerator, sonShare.denominator * heirs.sons)
        };
      }
      
      if (heirs.daughters && hasMaleChildren) {
        const daughterShare = remainder.multiply(new Fraction(femaleUnits, totalUnits));
        residuaryShares.daughters = {
          share: daughterShare,
          count: heirs.daughters,
          individualShare: new Fraction(daughterShare.numerator, daughterShare.denominator * heirs.daughters)
        };
      }
      
      return { shares: residuaryShares, remainderUsed: remainder };
    }
    
    // Father as residuary (when he doesn't just get 1/6)
    if (heirs.father && !hasMaleChildren) {
      const fatherFixedShare = fixedResult.shares.father?.share || new Fraction(0, 1);
      const fatherResiduaryShare = remainder.add(new Fraction(-fatherFixedShare.numerator, fatherFixedShare.denominator));
      
      residuaryShares.father = {
        share: fatherResiduaryShare,
        count: 1,
        isResiduaryPortion: true
      };
      
      // Update the fixed shares to include total father share
      if (fixedResult.shares.father) {
        fixedResult.shares.father.share = fatherFixedShare.add(fatherResiduaryShare);
        fixedResult.shares.father.isPartial = false;
      }
      
      return { shares: residuaryShares, remainderUsed: remainder };
    }
    
    // Full brothers and sisters as residuary
    if ((heirs.fullBrothers || heirs.fullSisters) && !heirs.father && !hasMaleChildren) {
      const brothersCount = heirs.fullBrothers || 0;
      const sistersCount = heirs.fullSisters || 0;
      
      const maleUnits = brothersCount * 2;
      const femaleUnits = sistersCount * 1;
      const totalUnits = maleUnits + femaleUnits;
      
      if (totalUnits > 0) {
        if (heirs.fullBrothers) {
          const brotherShare = remainder.multiply(new Fraction(maleUnits, totalUnits));
          residuaryShares.fullBrothers = {
            share: brotherShare,
            count: brothersCount,
            individualShare: new Fraction(brotherShare.numerator, brotherShare.denominator * brothersCount)
          };
        }
        
        if (heirs.fullSisters) {
          const sisterShare = remainder.multiply(new Fraction(femaleUnits, totalUnits));
          // Remove from fixed shares if they were there
          delete fixedResult.shares.fullSisters;
          fixedResult.totalFixedShares = fixedResult.totalFixedShares.add(new Fraction(-sisterShare.numerator, sisterShare.denominator));
          
          residuaryShares.fullSisters = {
            share: sisterShare,
            count: sistersCount,
            individualShare: new Fraction(sisterShare.numerator, sisterShare.denominator * sistersCount)
          };
        }
        
        return { shares: residuaryShares, remainderUsed: remainder };
      }
    }
    
    return { shares: residuaryShares, remainderUsed: new Fraction(0, 1) };
  }
  
  /**
   * Handle Awl (proportional reduction when fixed shares exceed 100%)
   */
  handleAwl(fixedResult, residuaryResult, totalEstate) {
    const totalAllocated = fixedResult.totalFixedShares.add(residuaryResult.remainderUsed || new Fraction(0, 1));
    const hasAwl = totalAllocated.toDecimal() > 1.0001; // Small tolerance for floating point
    
    let awlMultiplier = new Fraction(1, 1);
    let adjustedShares = { ...fixedResult.shares };
    
    if (hasAwl) {
      // Apply Awl - reduce all fixed shares proportionally
      awlMultiplier = new Fraction(1, 1).multiply(new Fraction(totalAllocated.denominator, totalAllocated.numerator));
      
      // Adjust all fixed shares
      for (const [heir, shareInfo] of Object.entries(fixedResult.shares)) {
        adjustedShares[heir] = {
          ...shareInfo,
          share: shareInfo.share.multiply(awlMultiplier),
          originalShare: shareInfo.share
        };
      }
      
      // Residuary heirs get nothing in Awl situation
      for (const [heir, shareInfo] of Object.entries(residuaryResult.shares)) {
        adjustedShares[heir] = {
          ...shareInfo,
          share: new Fraction(0, 1),
          originalShare: shareInfo.share
        };
      }
    } else {
      // No Awl, include residuary shares
      adjustedShares = { ...fixedResult.shares, ...residuaryResult.shares };
    }
    
    return {
      shares: adjustedShares,
      totalAllocated,
      hasAwl,
      awlMultiplier
    };
  }
  
  /**
   * Apply monetary value to calculated shares
   */
  applyEstateValue(calculationResult, totalEstate) {
    const monetaryShares = {};
    
    for (const [heir, shareInfo] of Object.entries(calculationResult.shares)) {
      const monetaryValue = shareInfo.share.toDecimal() * totalEstate;
      const individualValue = shareInfo.individualShare 
        ? shareInfo.individualShare.toDecimal() * totalEstate
        : monetaryValue / shareInfo.count;
      
      monetaryShares[heir] = {
        ...shareInfo,
        monetaryValue,
        individualMonetaryValue: individualValue,
        percentage: shareInfo.share.toDecimal() * 100
      };
    }
    
    return monetaryShares;
  }
  
  /**
   * Generate human-readable summary
   */
  generateSummary(shares, totalEstate) {
    const summary = {
      totalEstate,
      totalDistributed: 0,
      heirCount: 0,
      categories: {}
    };
    
    for (const [heirType, shareInfo] of Object.entries(shares)) {
      summary.totalDistributed += shareInfo.monetaryValue;
      summary.heirCount += shareInfo.count;
      
      const category = this.getHeirCategory(heirType);
      if (!summary.categories[category]) {
        summary.categories[category] = { count: 0, totalValue: 0 };
      }
      summary.categories[category].count += shareInfo.count;
      summary.categories[category].totalValue += shareInfo.monetaryValue;
    }
    
    summary.distributionPercentage = (summary.totalDistributed / totalEstate) * 100;
    
    return summary;
  }
  
  /**
   * Categorize heir types
   */
  getHeirCategory(heirType) {
    const categories = {
      'husband': 'spouse',
      'wife': 'spouse',
      'sons': 'children',
      'daughters': 'children',
      'father': 'parents',
      'mother': 'parents',
      'fullBrothers': 'siblings',
      'fullSisters': 'siblings',
      'paternalBrothers': 'siblings',
      'paternalSisters': 'siblings',
      'maternalBrothers': 'siblings',
      'maternalSisters': 'siblings',
      'paternalGrandfather': 'grandparents',
      'paternalGrandmother': 'grandparents',
      'maternalGrandmother': 'grandparents'
    };
    
    return categories[heirType] || 'other';
  }
}

/**
 * Validate Islamic inheritance configuration
 */
export function validateIslamicInheritance(heirs) {
  const calculator = new IslamicInheritanceCalculator();
  return calculator.validateHeirs(heirs);
}

/**
 * Calculate Islamic inheritance shares
 */
export function calculateIslamicInheritance(heirs, totalEstate = 1) {
  const calculator = new IslamicInheritanceCalculator();
  return calculator.calculateInheritance(heirs, totalEstate);
}

export default IslamicInheritanceCalculator;