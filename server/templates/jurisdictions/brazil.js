/**
 * Calculates inheritance shares based on Brazilian Civil Law (Forced Heirship).
 * 
 * Rules:
 * - 50% of the estate is the "Legitimate Portion" (Legítima), reserved for "Necessary Heirs" (Descendants, Ascendants, Spouse).
 * - 50% is the "Disposable Portion" (Parte Disponível), which can be freely bequeathed.
 * - If no Necessary Heirs exist, 100% is disposable.
 * 
 * @param {Array} beneficiaries - List of beneficiaries with { relationship, percentage }
 * @param {Object} params - { hasSpouse, hasChildren, hasParents } - derived or passed explicitly
 * @returns {Object} Map of address -> share (in basis points 0-10000)
 */
export function calculateBrazilShares(beneficiaries, params = {}) {
  const necessaryHeirs = beneficiaries.filter(b => 
    ['spouse', 'son', 'daughter', 'child', 'father', 'mother', 'parent'].includes(b.relationship)
  );

  const hasNecessaryHeirs = necessaryHeirs.length > 0;

  if (!hasNecessaryHeirs) {
    // 100% Disposable - Use Common Law / Percentages
    return calculateDisposableShares(beneficiaries, 10000);
  }

  // 50% Reserved, 50% Disposable
  const RESERVED_PORTION = 5000;
  const DISPOSABLE_PORTION = 5000;

  // 1. Calculate Reserved Shares (Legítima)
  const reservedShares = calculateReservedPortion(necessaryHeirs, RESERVED_PORTION);

  // 2. Calculate Disposable Shares (based on user percentages or equal split among non-necessary)
  // Note: In this simplified model, we assume any 'percentage' set by user applies to the Disposable portion.
  const disposableHeirs = beneficiaries.filter(b => !b.relationship || !['spouse', 'son', 'daughter', 'child', 'father', 'mother', 'parent'].includes(b.relationship));
  
  // If there are no specific disposable heirs, the disposable portion often goes to necessary heirs too, 
  // essentially increasing their share. Or we can strictly follow user inputs.
  // Strategy: 
  // - If user defined percentages, we try to respect them for the Disposable portion.
  // - If not, we assume the user wanted to give everything to the listed beneficiaries.
  
  let disposableShares = {};
  if (disposableHeirs.length > 0) {
    disposableShares = calculateDisposableShares(disposableHeirs, DISPOSABLE_PORTION);
  } else {
    // If only necessary heirs exist, they get the disposable portion too (unless specified otherwise)
    disposableShares = calculateDisposableShares(necessaryHeirs, DISPOSABLE_PORTION);
  }

  // 3. Merge
  const result = {};
  
  // Helper to add
  const add = (addr, amount) => {
    result[addr] = (result[addr] || 0) + amount;
  };

  Object.keys(reservedShares).forEach(addr => add(addr, reservedShares[addr]));
  Object.keys(disposableShares).forEach(addr => add(addr, disposableShares[addr]));

  return result;
}

function calculateReservedPortion(heirs, totalPoints) {
  const shares = {};
  
  // Determine hierarchy
  const descendants = heirs.filter(h => ['son', 'daughter', 'child'].includes(h.relationship));
  const ascendants = heirs.filter(h => ['father', 'mother', 'parent'].includes(h.relationship));
  const spouse = heirs.find(h => h.relationship === 'spouse');

  if (descendants.length > 0) {
    // Descendants + Spouse (concurrently)
    // Brazil: Spouse share depends on regime, but generally competes with children.
    // Simplified: Spouse gets equal share to children, but minimum guaranteed if applicable.
    // We'll use equal split for MVP.
    
    let count = descendants.length;
    if (spouse) count++;
    
    const sharePer = Math.floor(totalPoints / count);
    
    descendants.forEach(d => shares[d.address] = sharePer);
    if (spouse) shares[spouse.address] = sharePer;
    
  } else if (ascendants.length > 0) {
    // Ascendants + Spouse
    if (spouse) {
      // Spouse gets 50% of reserved? Or split?
      // Civil Code Art 1837: Spouse competes. If with parents, 1/3 to spouse. If one parent, 1/2.
      // Simplified: 50/50 split between Spouse group and Parents group for MVP
      const spouseShare = Math.floor(totalPoints / 2);
      const parentsShare = totalPoints - spouseShare;
      
      shares[spouse.address] = spouseShare;
      
      const sharePerParent = Math.floor(parentsShare / ascendants.length);
      ascendants.forEach(p => shares[p.address] = sharePerParent);
    } else {
      // Parents only
      const sharePer = Math.floor(totalPoints / ascendants.length);
      ascendants.forEach(p => shares[p.address] = sharePer);
    }
  } else if (spouse) {
    // Spouse only
    shares[spouse.address] = totalPoints;
  }

  return shares;
}

function calculateDisposableShares(beneficiaries, totalPoints) {
  const shares = {};
  if (beneficiaries.length === 0) return shares;

  // Check if any percentages are defined
  const hasPercentages = beneficiaries.some(b => b.percentage !== null && b.percentage !== undefined);

  if (hasPercentages) {
    // Normalize percentages to totalPoints
    // Note: User percentages are usually 0-100.
    let totalUserPct = 0;
    beneficiaries.forEach(b => totalUserPct += (b.percentage || 0));
    
    if (totalUserPct === 0) totalUserPct = 100; // Prevent div/0

    beneficiaries.forEach(b => {
      const pct = b.percentage || 0;
      const share = Math.floor((pct / totalUserPct) * totalPoints);
      shares[b.address] = share;
    });
  } else {
    // Equal split
    const sharePer = Math.floor(totalPoints / beneficiaries.length);
    beneficiaries.forEach(b => shares[b.address] = sharePer);
  }
  
  return shares;
}

