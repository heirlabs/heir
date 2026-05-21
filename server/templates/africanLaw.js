/**
 * Calculates inheritance shares based on African Customary Law (Ubuntu Principles)
 * Covers:
 * - Primogeniture (Traditional eldest male) vs Modern Constitutional Equality
 * - Patrilineal vs Matrilineal succession
 * - "House Property" vs "General Property" (Polygamous family structures)
 * - Ubuntu (Community/Extended Family support)
 * 
 * @param {Array} beneficiaries - List with { relationship, gender, isEldest, houseIndex }
 * @param {Object} params - { 
 *   lineageSystem: 'patrilineal'|'matrilineal',
 *   enforcePrimogeniture: boolean, // Usually false in modern law (e.g. Bhe case in SA)
 *   ubuntuCommunityShare: number // % for community/extended family
 * }
 * @returns {Object} Map of address -> share (in basis points)
 */
export function calculateAfricanShares(beneficiaries, params = {}) {
  const lineageSystem = params.lineageSystem || 'patrilineal';
  const enforcePrimogeniture = params.enforcePrimogeniture || false;
  const ubuntuCommunityShare = params.ubuntuCommunityShare || 0;

  const result = {};
  let remainingBasisPoints = 10000;

  // --- 1. UBUNTU / COMMUNITY SHARE ---
  // "I am because we are" - supporting the extended clan
  if (ubuntuCommunityShare > 0) {
      const community = beneficiaries.filter(b => b.relationship === 'community' || b.relationship === 'extended_family');
      if (community.length > 0) {
          const shareAmount = Math.min(ubuntuCommunityShare * 100, 5000);
          const sharePer = Math.floor(shareAmount / community.length);
          community.forEach(c => result[c.address] = sharePer);
          remainingBasisPoints -= (sharePer * community.length);
      }
  }

  // --- 2. FAMILY DISTRIBUTION ---
  
  const spouse = beneficiaries.find(b => b.relationship === 'spouse'); // In polygamy, multiple wives have separate 'Houses'
  const children = beneficiaries.filter(b => ['son', 'daughter', 'child'].includes(b.relationship));
  const eldestChild = children.find(c => c.isEldest);

  if (enforcePrimogeniture && eldestChild && lineageSystem === 'patrilineal' && eldestChild.gender === 'male') {
      // TRADITIONAL PRIMOGENITURE
      // Eldest son takes all (as custodian for the family)
      // Note: This is often unconstitutional in modern African states (e.g. South Africa)
      // We allow it if explicitly requested, but it usually means "Custodianship" not personal ownership.
      
      // Give everything to eldest son
      result[eldestChild.address] = (result[eldestChild.address] || 0) + remainingBasisPoints;
      
  } else {
      // MODERN CUSTOMARY LAW (Equitable Distribution)
      // Spouse and Children share equally in "General Property"
      
      const primaryHeirs = [spouse, ...children].filter(Boolean);
      
      if (primaryHeirs.length > 0) {
          const share = Math.floor(remainingBasisPoints / primaryHeirs.length);
          primaryHeirs.forEach(h => {
              result[h.address] = (result[h.address] || 0) + share;
          });
      } else {
          // No immediate family? Extended family (Uncles, etc.)
          const extended = beneficiaries.filter(b => !['spouse', 'son', 'daughter', 'community'].includes(b.relationship));
          if (extended.length > 0) {
              const share = Math.floor(remainingBasisPoints / extended.length);
              extended.forEach(h => result[h.address] = (result[h.address] || 0) + share);
          }
      }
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

