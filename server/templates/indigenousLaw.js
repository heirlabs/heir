/**
 * Calculates inheritance shares based on Indigenous Stewardship Principles
 * Covers:
 * - Collective Custodianship (vs Individual Ownership)
 * - 7th Generation Principle (Future generations provision)
 * - Community Council / Elder governance
 * - Potlatch / Redistribution traditions
 * 
 * @param {Array} beneficiaries - List with { relationship, role: 'custodian'|'elder'|'youth' }
 * @param {Object} params - { 
 *   seventhGenerationReserve: number, // % reserved for future
 *   communityPot: number // % for immediate community redistribution
 * }
 * @returns {Object} Map of address -> share (in basis points)
 */
export function calculateIndigenousShares(beneficiaries, params = {}) {
  const seventhGenReserve = params.seventhGenerationReserve || 15; // Default 15% for future
  const communityPot = params.communityPot || 0;

  const result = {};
  let remainingBasisPoints = 10000;

  // --- 1. SEVENTH GENERATION RESERVE ---
  // Typically goes to a Trust, Youth Fund, or Land Conservancy
  const futureFund = beneficiaries.find(b => b.relationship === 'future_generation_fund' || b.role === 'youth_trust');
  
  if (futureFund && seventhGenReserve > 0) {
      const reserveAmount = seventhGenReserve * 100;
      result[futureFund.address] = reserveAmount;
      remainingBasisPoints -= reserveAmount;
  }

  // --- 2. COMMUNITY REDISTRIBUTION ---
  const community = beneficiaries.filter(b => b.relationship === 'community');
  if (community.length > 0 && communityPot > 0) {
      const potAmount = communityPot * 100;
      const sharePer = Math.floor(potAmount / community.length);
      community.forEach(c => result[c.address] = sharePer);
      remainingBasisPoints -= (sharePer * community.length);
  }

  // --- 3. FAMILY STEWARDS ---
  // Remaining assets entrusted to family members as "Stewards" rather than "Owners"
  const stewards = beneficiaries.filter(b => !['future_generation_fund', 'community'].includes(b.relationship));
  
  if (stewards.length > 0) {
      const share = Math.floor(remainingBasisPoints / stewards.length);
      stewards.forEach(s => {
          result[s.address] = (result[s.address] || 0) + share;
      });
  }

  return normalize(result);
}

function normalize(result) {
    const currentTotal = Object.values(result).reduce((a, b) => a + b, 0);
    if (currentTotal > 0 && currentTotal !== 10000) {
        const diff = 10000 - currentTotal;
        const keys = Object.keys(result);
        if(keys.length > 0) result[keys[0]] += diff;
    }
    return result;
}

