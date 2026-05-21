/**
 * Calculates inheritance shares based on German Civil Law (BGB) - Pflichtteil (Compulsory Portion).
 * 
 * Rules:
 * - Statutory Share (Intestacy): 
 *   - Spouse: 50% (assuming Zugewinngemeinschaft default).
 *   - Children: 50% (shared equally).
 *   - If no children: Spouse 75%, Parents 25%.
 * 
 * - Compulsory Portion (Pflichtteil):
 *   - Exactly 50% of the Statutory Share.
 *   - Applies to Descendants, Spouse, and Parents (if no descendants).
 * 
 * - Disposable Portion:
 *   - The rest (usually 50% of the estate).
 * 
 * @param {Array} beneficiaries 
 * @returns {Object} Map of address -> share (in basis points 0-10000)
 */
export function calculateGermanyShares(beneficiaries) {
  const spouse = beneficiaries.find(b => b.relationship === 'spouse');
  const children = beneficiaries.filter(b => ['son', 'daughter', 'child'].includes(b.relationship));
  const parents = beneficiaries.filter(b => ['father', 'mother', 'parent'].includes(b.relationship));
  
  // 1. Calculate Theoretical Statutory Shares
  let statSpouse = 0;
  let statChildrenTotal = 0;
  let statParentsTotal = 0;
  
  if (children.length > 0) {
    // Spouse + Children
    if (spouse) {
      statSpouse = 5000; // 50%
      statChildrenTotal = 5000; // 50%
    } else {
      statChildrenTotal = 10000; // 100%
    }
  } else if (parents.length > 0) {
    // Spouse + Parents
    if (spouse) {
      statSpouse = 7500; // 75%
      statParentsTotal = 2500; // 25%
    } else {
      statParentsTotal = 10000; // 100%
    }
  } else if (spouse) {
    // Spouse only
    statSpouse = 10000; // 100%
  }
  
  // 2. Calculate Compulsory Portions (Pflichtteil = 50% of Statutory)
  const result = {};
  let totalReserved = 0;
  
  if (spouse) {
    const reserved = Math.floor(statSpouse / 2);
    result[spouse.address] = reserved;
    totalReserved += reserved;
  }
  
  if (children.length > 0 && statChildrenTotal > 0) {
    const totalChildrenReserved = Math.floor(statChildrenTotal / 2);
    const sharePerChild = Math.floor(totalChildrenReserved / children.length);
    children.forEach(c => {
      result[c.address] = sharePerChild;
      totalReserved += sharePerChild;
    });
  } else if (parents.length > 0 && statParentsTotal > 0) {
    const totalParentsReserved = Math.floor(statParentsTotal / 2);
    const sharePerParent = Math.floor(totalParentsReserved / parents.length);
    parents.forEach(p => {
      result[p.address] = sharePerParent;
      totalReserved += sharePerParent;
    });
  }
  
  // 3. Distribute Disposable Portion
  const disposable = 10000 - totalReserved;
  
  // Check for user-defined percentages for disposable
  // If defined, normalize to disposable portion. If not, equal split among all?
  // Or equal split among heirs?
  // Germany allows testamentary freedom for disposable.
  
  const hasPercentages = beneficiaries.some(b => b.percentage > 0);
  
  if (hasPercentages && disposable > 0) {
    let totalUserPct = beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);
    if (totalUserPct === 0) totalUserPct = 100;
    
    beneficiaries.forEach(b => {
      const share = Math.floor(((b.percentage || 0) / totalUserPct) * disposable);
      result[b.address] = (result[b.address] || 0) + share;
    });
  } else if (disposable > 0) {
    // Default: Split disposable equally among everyone listed
    const sharePer = Math.floor(disposable / beneficiaries.length);
    beneficiaries.forEach(b => {
      result[b.address] = (result[b.address] || 0) + sharePer;
    });
  }
  
  // Rounding adjustment
  const currentTotal = Object.values(result).reduce((a, b) => a + b, 0);
  if (currentTotal !== 10000 && Object.keys(result).length > 0) {
    const diff = 10000 - currentTotal;
    const keys = Object.keys(result);
    result[keys[0]] += diff;
  }
  
  return result;
}

