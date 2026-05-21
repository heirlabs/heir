/**
 * Calculates inheritance shares based on Hindu Succession Act 1956 (Amended 2005)
 * Covers:
 * - Class I Heirs (Primary Preference, Equal Shares)
 * - Class II Heirs (Secondary Preference, Hierarchy)
 * - Agnates and Cognates (Tertiary Preference)
 * - Gender Equality (Daughters = Sons)
 * 
 * @param {Array} beneficiaries - List of beneficiaries with { relationship }
 * @param {Object} params - { deceasedGender: 'male'|'female' }
 * @returns {Object} Map of address -> share (in basis points 0-10000)
 */
export function calculateHinduShares(beneficiaries, params = {}) {
  const deceasedGender = params.deceasedGender || 'male';

  const result = {};

  if (deceasedGender === 'male') {
    // --- MALE INTESTATE SUCCESSION ---
    
    // LEVEL 1: CLASS I HEIRS
    // Must contain: Son, Daughter, Widow, Mother, Son of predeceased Son, etc.
    // Rule: They take simultaneously and to the exclusion of all others.
    
    const classI = beneficiaries.filter(b => 
        ['son', 'daughter', 'spouse', 'mother', 'widow'].includes(b.relationship) ||
        // Grandchildren from predeceased children (simplified check)
        (b.relationship === 'grandchild' && b.parentType === 'predeceased_son')
    );

    if (classI.length > 0) {
        // Distribution Rule:
        // - The intestate's widow (or widows) take one share.
        // - Surviving sons and daughters and the mother of the intestate each take one share.
        // - Heirs in the branch of each predeceased son or daughter take one share between them.
        
        // Simplified Logic for MVP: Treat all living Class I heirs equally
        // (Assuming input list is flat and 'widow' represents all widows)
        
        const share = Math.floor(10000 / classI.length);
        classI.forEach(h => result[h.address] = share);
        return normalize(result);
    }

    // LEVEL 2: CLASS II HEIRS
    // Only if no Class I heirs exist.
    // Divided into Categories (I to IX). Earlier category excludes later.
    
    // Category I: Father
    const father = beneficiaries.find(b => b.relationship === 'father');
    if (father) {
        result[father.address] = 10000;
        return normalize(result);
    }

    // Category II: Son's daughter's son, Son's daughter's daughter, Brother, Sister
    const catII = beneficiaries.filter(b => 
        ['brother', 'sister'].includes(b.relationship) ||
        (b.relationship === 'grandchild' && b.parentType === 'son_daughter')
    );
    
    if (catII.length > 0) {
        const share = Math.floor(10000 / catII.length);
        catII.forEach(h => result[h.address] = share);
        return normalize(result);
    }

    // Categories III - IX (Simplified)
    // Agantes / Cognates (Simplified)
    // Fallback: Distribute to remaining listed beneficiaries
    const others = beneficiaries.filter(b => b.relationship === 'other' || b.relationship === 'agnate' || b.relationship === 'cognate');
    if (others.length > 0) {
        const share = Math.floor(10000 / others.length);
        others.forEach(h => result[h.address] = share);
        return normalize(result);
    }

  } else {
    // --- FEMALE INTESTATE SUCCESSION ---
    // Section 15 of HSA
    
    // Entry (a): Sons, Daughters, and Husband
    const entryA = beneficiaries.filter(b => ['son', 'daughter', 'spouse', 'husband'].includes(b.relationship));
    if (entryA.length > 0) {
        const share = Math.floor(10000 / entryA.length);
        entryA.forEach(h => result[h.address] = share);
        return normalize(result);
    }

    // Entry (b): Heirs of Husband
    const entryB = beneficiaries.filter(b => b.relationship === 'husband_heir');
    if (entryB.length > 0) {
        const share = Math.floor(10000 / entryB.length);
        entryB.forEach(h => result[h.address] = share);
        return normalize(result);
    }

    // Entry (c): Mother and Father
    const entryC = beneficiaries.filter(b => ['mother', 'father'].includes(b.relationship));
    if (entryC.length > 0) {
        const share = Math.floor(10000 / entryC.length);
        entryC.forEach(h => result[h.address] = share);
        return normalize(result);
    }
    
    // Entry (d) & (e): Heirs of Father / Mother
    // Fallback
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

