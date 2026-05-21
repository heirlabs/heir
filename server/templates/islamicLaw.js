// Internal Fraction class to avoid dependency issues
class Fraction {
  constructor(numerator, denominator) {
    this.numerator = numerator;
    this.denominator = denominator;
  }

  add(other) {
    return new Fraction(
      this.numerator * other.denominator + other.numerator * this.denominator,
      this.denominator * other.denominator
    );
  }

  subtract(other) {
    return new Fraction(
      this.numerator * other.denominator - other.numerator * this.denominator,
      this.denominator * other.denominator
    );
  }

  multiply(other) {
    return new Fraction(
      this.numerator * other.numerator,
      this.denominator * other.denominator
    );
  }

  divide(scalar) {
    return new Fraction(this.numerator, this.denominator * scalar);
  }

  valueOf() {
    if (this.denominator === 0) return 0;
    return this.numerator / this.denominator;
  }
}

/**
 * Calculates inheritance shares based on Islamic Law (Fara'id/Mirath) - Comprehensive Implementation
 * Covers:
 * - Primary Heirs (Spouse, Parents, Children)
 * - Secondary Heirs (Grandparents, Siblings)
 * - Hajb (Blocking) Rules
 * - 'Awl (Reduction) & Radd (Return)
 * - Residuary ('Asabah) Hierarchy
 * 
 * @param {Array} beneficiaries - List of beneficiaries with { relationship, gender }
 * @param {Object} params - { deceasedGender: 'male'|'female', madhab: 'hanafi'|'shafi'|'maliki'|'hanbali' }
 * @returns {Object} Map of address -> share (in basis points 0-10000)
 */
export function calculateIslamicShares(beneficiaries, params = {}) {
  const deceasedGender = params.deceasedGender || 'male';
  const madhab = params.madhab || 'hanafi'; 

  // --- 1. CLASSIFY HEIRS ---
  const heirs = {
    husband: beneficiaries.find(b => b.relationship === 'spouse' && deceasedGender === 'female'),
    wives: beneficiaries.filter(b => b.relationship === 'spouse' && deceasedGender === 'male'),
    sons: beneficiaries.filter(b => b.relationship === 'son' || (b.relationship === 'child' && b.gender === 'male')),
    daughters: beneficiaries.filter(b => b.relationship === 'daughter' || (b.relationship === 'child' && b.gender === 'female')),
    father: beneficiaries.find(b => b.relationship === 'father'),
    mother: beneficiaries.find(b => b.relationship === 'mother'),
    
    paternalGrandfather: beneficiaries.find(b => b.relationship === 'paternal_grandfather'),
    paternalGrandmother: beneficiaries.find(b => b.relationship === 'paternal_grandmother'),
    maternalGrandmother: beneficiaries.find(b => b.relationship === 'maternal_grandmother'),
    
    fullBrothers: beneficiaries.filter(b => b.relationship === 'brother' && b.type === 'full'),
    fullSisters: beneficiaries.filter(b => b.relationship === 'sister' && b.type === 'full'),
    paternalBrothers: beneficiaries.filter(b => b.relationship === 'brother' && b.type === 'paternal'),
    paternalSisters: beneficiaries.filter(b => b.relationship === 'sister' && b.type === 'paternal'),
    maternalSiblings: beneficiaries.filter(b => (b.relationship === 'brother' || b.relationship === 'sister') && b.type === 'maternal'),
    
    uncles: beneficiaries.filter(b => b.relationship === 'uncle'), 
    others: beneficiaries.filter(b => b.relationship === 'other') 
  };

  // --- 2. ESTABLISH STATE ---
  const hasChildren = heirs.sons.length > 0 || heirs.daughters.length > 0;
  const hasMaleDescendants = heirs.sons.length > 0; 
  const hasFather = !!heirs.father;
  const hasMother = !!heirs.mother;
  
  // Siblings exist? 
  const siblingCount = heirs.fullBrothers.length + heirs.fullSisters.length + 
                       heirs.paternalBrothers.length + heirs.paternalSisters.length + 
                       heirs.maternalSiblings.length;
  const hasMultipleSiblings = siblingCount > 1;

  // Use array to track shares to avoid Map key issues
  // [{ beneficiary: Object, share: Fraction }]
  let shareList = []; 
  let totalFixedShare = new Fraction(0, 1);

  const addShare = (beneficiary, fraction) => {
      shareList.push({ beneficiary, share: fraction });
  };

  // --- 3. APPLY HAJB (BLOCKING) RULES ---
  const eligible = {
    spouse: true, 
    parents: true, 
    children: true, 
    
    grandfathers: !hasFather, 
    grandmothers: !hasMother, 
    
    fullSiblings: !hasMaleDescendants && !hasFather, 
    paternalSiblings: !hasMaleDescendants && !hasFather && heirs.fullBrothers.length === 0, 
    maternalSiblings: !hasChildren && !hasFather && !hasFather, // Simplified Kalala
  };

  // --- 4. CALCULATE FIXED SHARES (ASHAB AL-FARA'ID) ---

  // A. SPOUSE
  if (heirs.husband) {
    const share = hasChildren ? new Fraction(1, 4) : new Fraction(1, 2);
    addShare(heirs.husband, share);
    totalFixedShare = totalFixedShare.add(share);
  }
  if (heirs.wives.length > 0) {
    const totalWifeShare = hasChildren ? new Fraction(1, 8) : new Fraction(1, 4);
    const sharePerWife = totalWifeShare.divide(heirs.wives.length);
    heirs.wives.forEach(w => {
      addShare(w, sharePerWife);
      totalFixedShare = totalFixedShare.add(sharePerWife);
    });
  }

  // B. PARENTS
  if (heirs.father) {
    if (hasChildren) {
      const share = new Fraction(1, 6);
      addShare(heirs.father, share);
      totalFixedShare = totalFixedShare.add(share);
    }
  }

  if (heirs.mother) {
    let isGharrawain = !hasChildren && !hasMultipleSiblings && hasFather && (heirs.husband || heirs.wives.length > 0);
    
    if (isGharrawain) {
        let share;
        if (heirs.husband) share = new Fraction(1, 6);
        else share = new Fraction(1, 4);
        addShare(heirs.mother, share);
        totalFixedShare = totalFixedShare.add(share);
    } else {
        const share = (hasChildren || hasMultipleSiblings) ? new Fraction(1, 6) : new Fraction(1, 3);
        addShare(heirs.mother, share);
        totalFixedShare = totalFixedShare.add(share);
    }
  }

  // C. GRANDPARENTS
  if (eligible.grandfathers && heirs.paternalGrandfather) {
    if (hasMaleDescendants) {
        const share = new Fraction(1, 6);
        addShare(heirs.paternalGrandfather, share);
        totalFixedShare = totalFixedShare.add(share);
    }
  }
  
  if (eligible.grandmothers) {
    let eligibleGMs = [];
    if (heirs.paternalGrandmother) eligibleGMs.push(heirs.paternalGrandmother);
    if (heirs.maternalGrandmother) eligibleGMs.push(heirs.maternalGrandmother);
    
    if (eligibleGMs.length > 0) {
        const totalGMShare = new Fraction(1, 6);
        const sharePerGM = totalGMShare.divide(eligibleGMs.length);
        eligibleGMs.forEach(gm => {
            addShare(gm, sharePerGM);
            totalFixedShare = totalFixedShare.add(sharePerGM);
        });
    }
  }

  // D. DAUGHTERS (if no Sons)
  if (!hasMaleDescendants && heirs.daughters.length > 0) {
    let share;
    if (heirs.daughters.length === 1) {
        share = new Fraction(1, 2);
    } else {
        share = new Fraction(2, 3);
    }
    const sharePerDaughter = share.divide(heirs.daughters.length);
    heirs.daughters.forEach(d => {
        addShare(d, sharePerDaughter);
        totalFixedShare = totalFixedShare.add(sharePerDaughter);
    });
  }

  // E. SISTERS (Full)
  if (eligible.fullSiblings && heirs.fullBrothers.length === 0 && heirs.daughters.length === 0 && heirs.sons.length === 0) {
    if (heirs.fullSisters.length > 0) {
        const share = heirs.fullSisters.length === 1 ? new Fraction(1, 2) : new Fraction(2, 3);
        const sharePer = share.divide(heirs.fullSisters.length);
        heirs.fullSisters.forEach(s => {
            addShare(s, sharePer);
            totalFixedShare = totalFixedShare.add(sharePer);
        });
    }
  }

  // F. MATERNAL SIBLINGS
  if (eligible.maternalSiblings && heirs.maternalSiblings.length > 0) {
    const share = heirs.maternalSiblings.length === 1 ? new Fraction(1, 6) : new Fraction(1, 3);
    const sharePer = share.divide(heirs.maternalSiblings.length);
    heirs.maternalSiblings.forEach(s => {
        addShare(s, sharePer);
        totalFixedShare = totalFixedShare.add(sharePer);
    });
  }

  // --- 5. CALCULATE RESIDUE ('ASABAH) ---
  
  let residue = new Fraction(1, 1).subtract(totalFixedShare);
  
  // If Residue > 0 (and valid), distribute
  if (residue.numerator > 0) {
    
    // Priority 1: Sons (+ Daughters)
    if (heirs.sons.length > 0) {
        const totalUnits = (heirs.sons.length * 2) + heirs.daughters.length;
        heirs.sons.forEach(s => addShare(s, residue.multiply(new Fraction(2, totalUnits))));
        heirs.daughters.forEach(d => addShare(d, residue.multiply(new Fraction(1, totalUnits))));
    }
    
    // Priority 2: Father
    else if (hasFather) {
        addShare(heirs.father, residue);
    }
    
    // Priority 3: Paternal Grandfather
    else if (eligible.grandfathers && heirs.paternalGrandfather) {
        addShare(heirs.paternalGrandfather, residue);
    }
    
    // Priority 4: Full Siblings
    else if (heirs.fullBrothers.length > 0) {
        const totalUnits = (heirs.fullBrothers.length * 2) + heirs.fullSisters.length;
        heirs.fullBrothers.forEach(b => addShare(b, residue.multiply(new Fraction(2, totalUnits))));
        heirs.fullSisters.forEach(s => addShare(s, residue.multiply(new Fraction(1, totalUnits))));
    }
    
    // Priority 5: Paternal Siblings
    else if (heirs.paternalBrothers.length > 0) {
         const totalUnits = (heirs.paternalBrothers.length * 2) + heirs.paternalSisters.length;
         heirs.paternalBrothers.forEach(b => addShare(b, residue.multiply(new Fraction(2, totalUnits))));
         heirs.paternalSisters.forEach(s => addShare(s, residue.multiply(new Fraction(1, totalUnits))));
    }
    
    // Priority 6: Uncles
    else if (heirs.uncles.length > 0) {
        const sharePer = residue.divide(heirs.uncles.length);
        heirs.uncles.forEach(u => addShare(u, sharePer));
    }
  }

  // --- 6. NORMALIZE AND EXPORT ---
  
  const result = {};
  let totalRawScore = 0;
  
  // Sum up multiple entries for same person (e.g. Father fixed + residue)
  const consolidatedShares = new Map();
  
  shareList.forEach(item => {
      const current = consolidatedShares.get(item.beneficiary) || new Fraction(0, 1);
      consolidatedShares.set(item.beneficiary, current.add(item.share));
  });

  for (const frac of consolidatedShares.values()) {
      totalRawScore += frac.valueOf();
  }

  if (totalRawScore === 0) return {};

  for (const [beneficiary, frac] of consolidatedShares.entries()) {
    const val = frac.valueOf();
    // (Share / Total) * 10000
    const normalized = (val / totalRawScore) * 10000;
    result[beneficiary.address] = Math.round(normalized);
  }

  // Final Rounding Check
  let currentTotal = Object.values(result).reduce((a, b) => a + b, 0);
  if (currentTotal !== 10000 && Object.keys(result).length > 0) {
    const diff = 10000 - currentTotal;
    const keys = Object.keys(result);
    result[keys[0]] += diff;
  }

  return result;
}
