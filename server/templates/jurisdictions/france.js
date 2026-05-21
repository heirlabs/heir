/**
 * Calculates inheritance shares based on French Civil Law (Code Civil).
 * 
 * Rules (Réserve Héréditaire):
 * - 1 Child: 50% Reserved
 * - 2 Children: 66.66% Reserved
 * - 3+ Children: 75% Reserved
 * - If no children but spouse: 25% Reserved for spouse.
 * 
 * @param {Array} beneficiaries 
 * @returns {Object} Map of address -> share (in basis points 0-10000)
 */
export function calculateFranceShares(beneficiaries) {
  const descendants = beneficiaries.filter(b => ['son', 'daughter', 'child'].includes(b.relationship));
  const spouse = beneficiaries.find(b => b.relationship === 'spouse');
  
  let reservedPortion = 0;
  
  if (descendants.length === 1) {
    reservedPortion = 5000;
  } else if (descendants.length === 2) {
    reservedPortion = 6666;
  } else if (descendants.length >= 3) {
    reservedPortion = 7500;
  } else if (spouse) {
    reservedPortion = 2500;
  }
  
  const disposablePortion = 10000 - reservedPortion;
  
  const result = {};
  
  // 1. Distribute Reserved
  if (descendants.length > 0) {
    const sharePer = Math.floor(reservedPortion / descendants.length);
    descendants.forEach(d => result[d.address] = sharePer);
  } else if (spouse && reservedPortion > 0) {
    result[spouse.address] = reservedPortion;
  }
  
  // 2. Distribute Disposable
  // We apply user-defined percentages to the disposable portion, or split equally among all
  
  // Check if user defined percentages
  const hasDefinedPercents = beneficiaries.some(b => b.percentage > 0);
  
  if (hasDefinedPercents) {
    // Normalize user percents to disposable portion
    let totalUserPct = beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);
    if (totalUserPct === 0) totalUserPct = 100;
    
    beneficiaries.forEach(b => {
      const share = Math.floor(((b.percentage || 0) / totalUserPct) * disposablePortion);
      result[b.address] = (result[b.address] || 0) + share;
    });
  } else {
    // Equal split of disposable among ALL beneficiaries
    const sharePer = Math.floor(disposablePortion / beneficiaries.length);
    beneficiaries.forEach(b => {
      result[b.address] = (result[b.address] || 0) + sharePer;
    });
  }
  
  return result;
}

