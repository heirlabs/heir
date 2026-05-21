/**
 * Multi-Religion Distribution Service
 * 
 * Handles complex estates that require multiple religious/legal frameworks.
 * Supports combining frameworks like:
 * - Islamic Faraid (2/3) + Wasiyyah (1/3)
 * - Civil Law forced heirship + Religious charitable giving
 * - Interfaith family distributions
 * 
 * @module multiReligionDistributor
 */

import { calculateIslamicShares } from '../templates/islamicLaw.js';
import { calculateJewishShares } from '../templates/jewishLaw.js';
import { calculateChristianShares } from '../templates/christianLaw.js';
import { calculateHinduShares } from '../templates/hinduLaw.js';
import { calculateChineseShares } from '../templates/chineseLaw.js';
import { calculateJapaneseShares } from '../templates/japaneseLaw.js';
import { calculateAfricanShares } from '../templates/africanLaw.js';
import { calculateIndigenousShares } from '../templates/indigenousLaw.js';
import { calculateCommonLawDistribution } from '../templates/commonLaw.js';
import { calculateCivilLawDistribution } from '../templates/civilLaw.js';
import { loadJurisdictionRules, extractForcedHeirship } from './jurisdictionLoader.js';

/**
 * Calculate distribution for a single template
 * @param {Array} beneficiaries - List of beneficiaries
 * @param {Object} template - Template config { type, params }
 * @returns {Object} Distribution map { address: basisPoints }
 */
function calculateSingleTemplateDistribution(beneficiaries, template) {
  if (!template || !template.type) {
    console.warn('[MultiReligion] No template type provided, using equal distribution');
    return equalDistribution(beneficiaries);
  }

  switch (template.type) {
    case 'islamic-mirth':
    case 'islamic-wasiyyah':
    case 'islamic-waqf':
      return calculateIslamicShares(beneficiaries, template.params);
    
    case 'jewish':
      return calculateJewishShares(beneficiaries, template.params);
    
    case 'christian':
      return calculateChristianShares(beneficiaries, template.params);
    
    case 'hindu':
      return calculateHinduShares(beneficiaries, template.params);
    
    case 'chinese':
      return calculateChineseShares(beneficiaries, template.params);
    
    case 'japanese':
      return calculateJapaneseShares(beneficiaries, template.params);
    
    case 'african':
      return calculateAfricanShares(beneficiaries, template.params);
    
    case 'indigenous':
      return calculateIndigenousShares(beneficiaries, template.params);
    
    case 'civil-law':
      return calculateCivilLawDistribution(beneficiaries, template.params);
    
    case 'common-law':
    default:
      return calculateCommonLawDistribution(beneficiaries, template.params);
  }
}

/**
 * Simple equal distribution among all beneficiaries
 */
function equalDistribution(beneficiaries) {
  const result = {};
  if (!beneficiaries || beneficiaries.length === 0) return result;
  
  const shareEach = Math.floor(10000 / beneficiaries.length);
  beneficiaries.forEach((ben, idx) => {
    if (ben.address) {
      result[ben.address] = shareEach;
      // Add remainder to first beneficiary
      if (idx === 0) {
        result[ben.address] += 10000 - (shareEach * beneficiaries.length);
      }
    }
  });
  return result;
}

/**
 * Filter beneficiaries based on template type
 * Some templates have specific heir requirements
 * 
 * @param {Array} beneficiaries - All beneficiaries
 * @param {string} templateType - Template type
 * @returns {Array} Filtered beneficiaries appropriate for the template
 */
function filterBeneficiariesForTemplate(beneficiaries, templateType) {
  if (!beneficiaries) return [];
  
  switch (templateType) {
    case 'islamic-wasiyyah':
      // Wasiyyah can only go to non-heirs (non-family)
      // Filter out family members who are legal heirs under Faraid
      const familyRelationships = ['spouse', 'son', 'daughter', 'father', 'mother', 'child', 
                                    'brother', 'sister', 'grandfather', 'grandmother'];
      return beneficiaries.filter(b => 
        !familyRelationships.includes(b.relationship?.toLowerCase()) ||
        b.type === 'charity' || b.type === 'church'
      );
    
    case 'islamic-waqf':
      // Waqf goes to charitable/religious causes
      return beneficiaries.filter(b => 
        b.type === 'charity' || b.type === 'church' || 
        b.relationship === 'charity' || b.relationship === 'waqf'
      );
    
    case 'christian':
      // Christian stewardship includes church/charity for tithing
      return beneficiaries;
    
    default:
      return beneficiaries;
  }
}

/**
 * Calculate multi-religion distribution by combining multiple frameworks
 * 
 * The combination logic:
 * 1. Split the estate by allocation percentages (e.g., 67% primary, 33% secondary)
 * 2. Calculate distribution within each pool using appropriate template
 * 3. Merge distributions - same beneficiary may receive from both pools
 * 4. Apply jurisdiction's forced heirship as a floor for protected heirs
 * 5. Normalize to 10000 basis points
 * 
 * @param {Array} beneficiaries - List of all beneficiaries
 * @param {Object} inheritanceTemplate - Combined template config
 * @param {string} jurisdiction - Jurisdiction ID for forced heirship check
 * @returns {Object} Combined distribution { pools: [...], combined: { address: bps } }
 */
export function calculateMultiReligionDistribution(beneficiaries, inheritanceTemplate, jurisdiction) {
  console.log('[MultiReligion] Starting multi-religion distribution calculation');
  console.log('[MultiReligion] Template:', JSON.stringify(inheritanceTemplate));
  
  // Check if this is a combined mode template
  if (!inheritanceTemplate?.combinedMode) {
    console.log('[MultiReligion] Not combined mode, delegating to single template');
    return {
      combinedMode: false,
      pools: [],
      combined: calculateSingleTemplateDistribution(beneficiaries, inheritanceTemplate)
    };
  }

  const { primary, secondary } = inheritanceTemplate;
  
  if (!primary || !secondary) {
    console.warn('[MultiReligion] Combined mode missing primary or secondary template');
    return {
      combinedMode: false,
      pools: [],
      combined: calculateSingleTemplateDistribution(beneficiaries, inheritanceTemplate)
    };
  }

  console.log(`[MultiReligion] Primary: ${primary.type} (${primary.allocation}%)`);
  console.log(`[MultiReligion] Secondary: ${secondary.type} (${secondary.allocation}%)`);

  // Calculate distribution for each pool
  const primaryBeneficiaries = filterBeneficiariesForTemplate(beneficiaries, primary.type);
  const secondaryBeneficiaries = filterBeneficiariesForTemplate(beneficiaries, secondary.type);

  console.log(`[MultiReligion] Primary beneficiaries: ${primaryBeneficiaries.length}`);
  console.log(`[MultiReligion] Secondary beneficiaries: ${secondaryBeneficiaries.length}`);

  // Calculate raw distribution for each template (each sums to 10000 within its pool)
  const primaryDistribution = calculateSingleTemplateDistribution(primaryBeneficiaries, primary);
  const secondaryDistribution = calculateSingleTemplateDistribution(secondaryBeneficiaries, secondary);

  console.log('[MultiReligion] Primary distribution:', primaryDistribution);
  console.log('[MultiReligion] Secondary distribution:', secondaryDistribution);

  // Scale each distribution by its allocation percentage
  const primaryAllocationBps = (primary.allocation / 100) * 10000;
  const secondaryAllocationBps = (secondary.allocation / 100) * 10000;

  const scaledPrimary = scaleDistribution(primaryDistribution, primaryAllocationBps);
  const scaledSecondary = scaleDistribution(secondaryDistribution, secondaryAllocationBps);

  console.log('[MultiReligion] Scaled primary:', scaledPrimary);
  console.log('[MultiReligion] Scaled secondary:', scaledSecondary);

  // Merge distributions - same beneficiary may appear in both
  const mergedDistribution = mergeDistributions(scaledPrimary, scaledSecondary);

  console.log('[MultiReligion] Merged distribution:', mergedDistribution);

  // Apply forced heirship floor if applicable
  const jurisdictionRules = loadJurisdictionRules(jurisdiction);
  const forcedHeirship = extractForcedHeirship(jurisdictionRules);

  let finalDistribution = mergedDistribution;
  if (forcedHeirship.hasForcedHeirship) {
    console.log(`[MultiReligion] Applying forced heirship floor: ${forcedHeirship.reservedPortion}%`);
    finalDistribution = applyForcedHeirshipFloor(mergedDistribution, beneficiaries, forcedHeirship);
  }

  // Normalize to ensure exactly 10000 total
  finalDistribution = normalizeDistribution(finalDistribution);

  console.log('[MultiReligion] Final distribution:', finalDistribution);

  return {
    combinedMode: true,
    pools: [
      {
        ruleType: primary.type,
        allocationBps: primaryAllocationBps,
        distribution: scaledPrimary
      },
      {
        ruleType: secondary.type,
        allocationBps: secondaryAllocationBps,
        distribution: scaledSecondary
      }
    ],
    combined: finalDistribution
  };
}

/**
 * Scale a distribution by a factor (allocation percentage in basis points)
 * @param {Object} distribution - { address: bps }
 * @param {number} allocationBps - Allocation in basis points (e.g., 6700 for 67%)
 * @returns {Object} Scaled distribution
 */
function scaleDistribution(distribution, allocationBps) {
  const scaled = {};
  for (const [address, share] of Object.entries(distribution)) {
    // share is out of 10000, allocationBps is out of 10000
    // Final share = (share / 10000) * allocationBps
    scaled[address] = Math.round((share / 10000) * allocationBps);
  }
  return scaled;
}

/**
 * Merge two distributions, summing shares for same beneficiaries
 * @param {Object} dist1 - First distribution
 * @param {Object} dist2 - Second distribution
 * @returns {Object} Merged distribution
 */
function mergeDistributions(dist1, dist2) {
  const merged = { ...dist1 };
  
  for (const [address, share] of Object.entries(dist2)) {
    if (merged[address]) {
      merged[address] += share;
    } else {
      merged[address] = share;
    }
  }
  
  return merged;
}

/**
 * Apply forced heirship as a minimum floor for protected heirs
 * @param {Object} distribution - Current distribution
 * @param {Array} beneficiaries - All beneficiaries
 * @param {Object} forcedHeirship - Forced heirship rules
 * @returns {Object} Adjusted distribution
 */
function applyForcedHeirshipFloor(distribution, beneficiaries, forcedHeirship) {
  const result = { ...distribution };
  
  // Identify protected heirs (spouse, children, parents)
  const protectedRelationships = ['spouse', 'child', 'son', 'daughter', 'parent', 'father', 'mother'];
  const protectedBeneficiaries = beneficiaries.filter(b => 
    protectedRelationships.some(rel => b.relationship?.toLowerCase()?.includes(rel))
  );

  if (protectedBeneficiaries.length === 0) return result;

  // Calculate current share going to protected heirs
  let protectedShareTotal = 0;
  protectedBeneficiaries.forEach(b => {
    if (b.address && result[b.address]) {
      protectedShareTotal += result[b.address];
    }
  });

  // Minimum required for protected heirs (in basis points)
  const minimumRequired = forcedHeirship.reservedPortion * 100;

  if (protectedShareTotal >= minimumRequired) {
    return result; // Already meeting forced heirship requirements
  }

  // Need to adjust: increase protected heirs' shares
  const shortfall = minimumRequired - protectedShareTotal;
  
  // Get non-protected beneficiaries to reduce their shares
  const nonProtectedBeneficiaries = beneficiaries.filter(b => 
    !protectedRelationships.some(rel => b.relationship?.toLowerCase()?.includes(rel))
  );

  // Calculate total non-protected share
  let nonProtectedTotal = 0;
  nonProtectedBeneficiaries.forEach(b => {
    if (b.address && result[b.address]) {
      nonProtectedTotal += result[b.address];
    }
  });

  if (nonProtectedTotal < shortfall) {
    console.warn('[MultiReligion] Cannot fully meet forced heirship from non-protected shares');
  }

  // Reduce from non-protected beneficiaries proportionally
  if (nonProtectedTotal > 0) {
    nonProtectedBeneficiaries.forEach(b => {
      if (b.address && result[b.address] > 0) {
        const reduction = Math.min(result[b.address], Math.floor((result[b.address] / nonProtectedTotal) * shortfall));
        result[b.address] -= reduction;
      }
    });
  }

  // Add to protected beneficiaries proportionally
  const protectedAddition = shortfall / protectedBeneficiaries.length;
  protectedBeneficiaries.forEach(b => {
    if (b.address) {
      result[b.address] = (result[b.address] || 0) + Math.floor(protectedAddition);
    }
  });

  return result;
}

/**
 * Normalize distribution to ensure total equals exactly 10000 basis points
 * @param {Object} distribution - Distribution to normalize
 * @returns {Object} Normalized distribution
 */
function normalizeDistribution(distribution) {
  const result = { ...distribution };
  const addresses = Object.keys(result);
  
  if (addresses.length === 0) return result;

  const currentTotal = Object.values(result).reduce((sum, val) => sum + val, 0);
  
  if (currentTotal === 0) return result;
  
  if (currentTotal !== 10000) {
    const diff = 10000 - currentTotal;
    // Add/subtract difference from the largest share holder
    const largestHolder = addresses.reduce((max, addr) => 
      result[addr] > result[max] ? addr : max
    , addresses[0]);
    result[largestHolder] += diff;
  }

  return result;
}

/**
 * Validate multi-religion template configuration
 * @param {Object} inheritanceTemplate - Template config
 * @returns {Object} { isValid: boolean, errors: string[] }
 */
export function validateMultiReligionTemplate(inheritanceTemplate) {
  const errors = [];

  if (!inheritanceTemplate) {
    errors.push('No inheritance template provided');
    return { isValid: false, errors };
  }

  if (!inheritanceTemplate.combinedMode) {
    // Single template mode - no multi-religion validation needed
    return { isValid: true, errors: [] };
  }

  const { primary, secondary } = inheritanceTemplate;

  // Validate primary template
  if (!primary || !primary.type) {
    errors.push('Primary template is required');
  }

  // Validate secondary template
  if (!secondary || !secondary.type) {
    errors.push('Secondary template is required in combined mode');
  }

  // Validate allocations sum to 100
  if (primary && secondary) {
    const totalAllocation = (primary.allocation || 0) + (secondary.allocation || 0);
    if (totalAllocation !== 100) {
      errors.push(`Allocations must sum to 100%. Current total: ${totalAllocation}%`);
    }
  }

  // Validate Wasiyyah limit (max 33.33% when combined with Faraid)
  if (primary?.type === 'islamic-mirth' && secondary?.type === 'islamic-wasiyyah') {
    if (secondary.allocation > 33.33) {
      errors.push(`Wasiyyah cannot exceed 33.33% when combined with Faraid. Current: ${secondary.allocation}%`);
    }
  }

  // Validate incompatible combinations
  const incompatiblePairs = [
    ['islamic-mirth', 'jewish'],  // Different religious frameworks for same heirs
    ['jewish', 'islamic-mirth'],
  ];
  
  if (primary && secondary) {
    const pair = [primary.type, secondary.type];
    const isIncompatible = incompatiblePairs.some(
      ([a, b]) => pair[0] === a && pair[1] === b
    );
    if (isIncompatible) {
      errors.push(`${primary.type} and ${secondary.type} are incompatible primary/secondary combinations for the same estate`);
    }
  }

  return { isValid: errors.length === 0, errors };
}

export default {
  calculateMultiReligionDistribution,
  validateMultiReligionTemplate
};
