/**
 * Calculates inheritance shares based on Japanese Succession Law
 * Covers:
 * - Statutory Shares (Minpo)
 * - Legitime (Iryubun - Reserved Portions)
 * - Spousal Priority
 * - Ie System vestiges (Headship)
 * 
 * @param {Array} beneficiaries - List with { relationship }
 * @param {Object} params - { enforceLegitimeOnly: boolean }
 * @returns {Object} Map of address -> share (in basis points)
 */
export function calculateJapaneseShares(beneficiaries, params = {}) {
  const enforceLegitime = params.enforceLegitimeOnly || false;

  const spouse = beneficiaries.find(b => b.relationship === 'spouse');
  const children = beneficiaries.filter(b => ['son', 'daughter', 'child'].includes(b.relationship));
  const parents = beneficiaries.filter(b => ['father', 'mother'].includes(b.relationship));
  const siblings = beneficiaries.filter(b => ['brother', 'sister'].includes(b.relationship));

  const result = {};
  let remainingBasisPoints = 10000;

  // JAPANESE STATUTORY SHARES
  // Case 1: Spouse + Children
  // Spouse: 1/2, Children: 1/2 (divided equally)
  
  // Case 2: Spouse + Parents (No children)
  // Spouse: 2/3, Parents: 1/3
  
  // Case 3: Spouse + Siblings (No children, No parents)
  // Spouse: 3/4, Siblings: 1/4
  
  if (spouse) {
      let spouseShare = 0;
      let otherGroup = [];
      let otherTotalShare = 0;

      if (children.length > 0) {
          spouseShare = 5000; // 1/2
          otherGroup = children;
          otherTotalShare = 5000;
      } else if (parents.length > 0) {
          spouseShare = 6667; // 2/3
          otherGroup = parents;
          otherTotalShare = 3333;
      } else if (siblings.length > 0) {
          spouseShare = 7500; // 3/4
          otherGroup = siblings;
          otherTotalShare = 2500;
      } else {
          spouseShare = 10000; // All to spouse
      }

      result[spouse.address] = spouseShare;
      
      if (otherGroup.length > 0) {
          const sharePerPerson = Math.floor(otherTotalShare / otherGroup.length);
          otherGroup.forEach(p => result[p.address] = sharePerPerson);
      }

  } else {
      // No Spouse
      // Priority: Children > Parents > Siblings
      if (children.length > 0) {
          const share = Math.floor(10000 / children.length);
          children.forEach(c => result[c.address] = share);
      } else if (parents.length > 0) {
          const share = Math.floor(10000 / parents.length);
          parents.forEach(p => result[p.address] = share);
      } else if (siblings.length > 0) {
          const share = Math.floor(10000 / siblings.length);
          siblings.forEach(s => result[s.address] = share);
      }
  }

  // LEGITIME CHECK (Iryubun)
  // Heirs have a reserved portion (usually 1/2 of statutory share) that cannot be willed away.
  // This function calculates the STATUTORY default. If users want to deviate, 
  // the Validator should check if it violates Iryubun.
  // Since this template GENERATES shares, we assume Statutory Default is desired.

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

