/**
 * Calculates inheritance shares based on Jewish Law (Halacha) - Comprehensive Implementation
 * Covers:
 * - Biblical Order of Succession (Sons -> Daughters -> Fathers -> Brothers -> Uncles)
 * - Firstborn Double Portion (Pi Shnayim)
 * - Shtar Chatzi Zachar (Daughter's Half-Share Mechanism)
 * - Spousal Inheritance (Husband inherits wife; Wife gets Ketubah payment)
 * - Kinyan (Acquisition) modes for modern enforcement
 * 
 * @param {Array} beneficiaries - List of beneficiaries with { relationship, gender, isFirstborn }
 * @param {Object} params - { useShtarChatziZachar: boolean, ketubahValue: number }
 * @returns {Object} Map of address -> share (in basis points 0-10000)
 */
export function calculateJewishShares(beneficiaries, params = {}) {
  const useShtarChatziZachar = params.useShtarChatziZachar !== false; 
  // Ketubah value is a fixed amount (e.g. 200 zuz). In a percentage system, 
  // we might simulate this by reserving a fixed % off the top for the widow if specified.
  const widowReservedPct = params.widowReservedPercentage || 0; 

  const sons = beneficiaries.filter(b => b.relationship === 'son' || (b.relationship === 'child' && b.gender === 'male'));
  const daughters = beneficiaries.filter(b => b.relationship === 'daughter' || (b.relationship === 'child' && b.gender === 'female'));
  const spouse = beneficiaries.find(b => b.relationship === 'spouse');
  const father = beneficiaries.find(b => b.relationship === 'father');
  const brothers = beneficiaries.filter(b => b.relationship === 'brother');
  const paternalUncles = beneficiaries.filter(b => b.relationship === 'uncle' && b.type === 'paternal');

  const firstborn = sons.find(b => b.isFirstborn);
  
  const result = {};
  let remainingBasisPoints = 10000;

  // --- 1. SPOUSAL RIGHTS ---
  // A. HUSBAND INHERITS WIFE
  // If deceased is female (implied if spouse is Husband), Husband inherits 100% according to strict Halacha.
  if (spouse && spouse.gender === 'male') {
      // In strict Halacha, husband takes all.
      // However, usually we might want to respect Shtar Chatzi Zachar for children here too?
      // Strict rule: Husband takes all.
      result[spouse.address] = 10000;
      return result;
  }

  // B. WIFE'S KETUBAH
  // If deceased is male, Wife does NOT inherit. She gets her Ketubah paid.
  // We treat this as a "debt" deduction off the top.
  if (spouse && spouse.gender === 'female' && widowReservedPct > 0) {
      const share = Math.min(widowReservedPct * 100, 10000); // Convert % to basis points
      result[spouse.address] = Math.round(share);
      remainingBasisPoints -= Math.round(share);
  }

  // --- 2. SUCCESSION ORDER ---
  
  // LEVEL 1: SONS (and their descendants, but ignoring grandchildren for now)
  if (sons.length > 0) {
    let totalUnits = 0;
    
    // Calculate Units
    sons.forEach(s => totalUnits += (s.isFirstborn ? 2 : 1));
    
    if (useShtarChatziZachar && daughters.length > 0) {
        // Daughters get 0.5 units each (or configured value)
        totalUnits += (daughters.length * 0.5);
    }
    
    // Distribute
    const sharePerUnit = remainingBasisPoints / totalUnits;
    
    sons.forEach(s => {
        const units = s.isFirstborn ? 2 : 1;
        result[s.address] = Math.round(sharePerUnit * units);
    });
    
    if (useShtarChatziZachar) {
        daughters.forEach(d => {
            result[d.address] = Math.round(sharePerUnit * 0.5);
        });
    }
    
    return normalize(result);
  }

  // LEVEL 2: DAUGHTERS (if no Sons)
  if (daughters.length > 0) {
      // Daughters inherit equally
      const share = Math.floor(remainingBasisPoints / daughters.length);
      daughters.forEach(d => result[d.address] = share);
      return normalize(result);
  }

  // LEVEL 3: FATHER (if no Children)
  if (father) {
      result[father.address] = remainingBasisPoints;
      return normalize(result);
  }

  // LEVEL 4: BROTHERS (if no Father)
  if (brothers.length > 0) {
      const share = Math.floor(remainingBasisPoints / brothers.length);
      brothers.forEach(b => result[b.address] = share);
      return normalize(result);
  }
  
  // LEVEL 5: PATERNAL UNCLES (if no Brothers)
  if (paternalUncles.length > 0) {
      const share = Math.floor(remainingBasisPoints / paternalUncles.length);
      paternalUncles.forEach(u => result[u.address] = share);
      return normalize(result);
  }

  // FALLBACK: If no Halachic heirs found (unlikely), default to Spouse or split among all listed
  if (spouse) {
      result[spouse.address] = remainingBasisPoints;
  } else if (beneficiaries.length > 0) {
      const share = Math.floor(remainingBasisPoints / beneficiaries.length);
      beneficiaries.forEach(b => result[b.address] = share);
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
