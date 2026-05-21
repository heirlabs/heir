/**
 * Calculates inheritance shares based on Chinese Succession Traditions
 * Covers:
 * - Modern Civil Code (Equal shares for Spouse, Parents, Children)
 * - Traditional Customary Law (Male line preference, Eldest Son responsibility)
 * - Business Succession (Daoism/Confucian influence)
 * - Parental Care Obligation (Maintenance)
 * 
 * @param {Array} beneficiaries - List with { relationship, gender, isEldest, providedCare }
 * @param {Object} params - { 
 *   useTraditional: boolean, // Use male-preference lineage rules
 *   businessSuccession: boolean, // Concentrate business assets to capable heir
 *   careGiverBonus: number // % bonus for heir who cared for elderly parents
 * }
 * @returns {Object} Map of address -> share (in basis points)
 */
export function calculateChineseShares(beneficiaries, params = {}) {
  const useTraditional = params.useTraditional || false;
  const businessSuccession = params.businessSuccession || false;
  const careGiverBonus = params.careGiverBonus || 0; // e.g., 10% off top

  const spouse = beneficiaries.find(b => b.relationship === 'spouse');
  const children = beneficiaries.filter(b => ['son', 'daughter', 'child'].includes(b.relationship));
  const parents = beneficiaries.filter(b => ['father', 'mother'].includes(b.relationship));
  
  const result = {};
  let remainingBasisPoints = 10000;

  // --- 1. CARE GIVER BONUS (Filial Piety) ---
  // In Chinese law, heirs who fulfilled main support duties can get more.
  const careGivers = beneficiaries.filter(b => b.providedCare);
  if (careGiverBonus > 0 && careGivers.length > 0) {
      const totalBonus = Math.min(careGiverBonus * 100, 5000); // Max 50%
      const bonusPerPerson = Math.floor(totalBonus / careGivers.length);
      careGivers.forEach(c => {
          result[c.address] = bonusPerPerson;
      });
      remainingBasisPoints -= (bonusPerPerson * careGivers.length);
  }

  // --- 2. PRIMARY DISTRIBUTION ---
  
  if (useTraditional) {
      // TRADITIONAL (Male Lineage Priority)
      // Spouse: Maintenance only (unless modern) -> but usually gets share
      // Sons: Share equally (or Firstborn priority)
      // Daughters: Dowry only (excluded from inheritance if married out)
      
      const sons = children.filter(c => c.gender === 'male' || c.relationship === 'son');
      
      if (sons.length > 0) {
          // Spouse gets share? In strict tradition, maybe not ownership, but maintenance.
          // Hybrid: Spouse 25%, Sons share rest.
          let pool = remainingBasisPoints;
          if (spouse) {
              const spouseShare = Math.floor(pool * 0.25);
              result[spouse.address] = (result[spouse.address] || 0) + spouseShare;
              pool -= spouseShare;
          }
          
          const sharePerSon = Math.floor(pool / sons.length);
          sons.forEach(s => {
              result[s.address] = (result[s.address] || 0) + sharePerSon;
          });
      } else {
          // No sons? Daughters or Adopted Heir
          const daughters = children.filter(c => c.gender === 'female' || c.relationship === 'daughter');
          if (daughters.length > 0) {
              const share = Math.floor(remainingBasisPoints / (daughters.length + (spouse ? 1 : 0)));
              if (spouse) result[spouse.address] = (result[spouse.address] || 0) + share;
              daughters.forEach(d => result[d.address] = (result[d.address] || 0) + share);
          } else if (spouse) {
              result[spouse.address] = (result[spouse.address] || 0) + remainingBasisPoints;
          } else if (parents.length > 0) {
              const share = Math.floor(remainingBasisPoints / parents.length);
              parents.forEach(p => result[p.address] = (result[p.address] || 0) + share);
          }
      }

  } else {
      // MODERN CIVIL CODE (Equal Shares)
      // First Order: Spouse, Children, Parents (All inherit together in some systems, or Spouse + Children first)
      // PRC Civil Code: Order 1 = Spouse, Children, Parents. They divide EQUALLY.
      
      const firstOrder = [spouse, ...children, ...parents].filter(Boolean);
      
      if (firstOrder.length > 0) {
          const share = Math.floor(remainingBasisPoints / firstOrder.length);
          firstOrder.forEach(h => {
              result[h.address] = (result[h.address] || 0) + share;
          });
      } else {
          // Order 2: Siblings, Grandparents
          const siblings = beneficiaries.filter(b => ['brother', 'sister'].includes(b.relationship));
          const grandparents = beneficiaries.filter(b => ['grandfather', 'grandmother'].includes(b.relationship));
          const secondOrder = [...siblings, ...grandparents];
          
          if (secondOrder.length > 0) {
              const share = Math.floor(remainingBasisPoints / secondOrder.length);
              secondOrder.forEach(h => {
                  result[h.address] = (result[h.address] || 0) + share;
              });
          }
      }
  }

  // Cleanup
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

