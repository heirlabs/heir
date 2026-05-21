/**
 * Calculates inheritance shares based on Christian Stewardship Principles
 * Covers:
 * - Biblical Stewardship (Tithing & Offerings)
 * - Family Provision (1 Tim 5:8)
 * - Kingdom Investment (Missions, Education, Charity)
 * - Spousal Protection
 * 
 * @param {Array} beneficiaries - List with { relationship, type: 'person'|'church'|'charity'|'mission', needsSupport: boolean }
 * @param {Object} params - { 
 *   tithingPercent: number, // Default 10
 *   offeringPercent: number, // Additional Kingdom investment
 *   spouseMinPercent: number, // Default 50
 *   useMeritBased: boolean // If true, allows unequal distribution based on 'stewardshipScore'
 * }
 * @returns {Object} Map of address -> share (in basis points)
 */
export function calculateChristianShares(beneficiaries, params = {}) {
  const tithingPercent = params.tithingPercent !== undefined ? params.tithingPercent : 10;
  const offeringPercent = params.offeringPercent || 0;
  const spouseMinPercent = params.spouseMinPercent || 50; 
  const useMeritBased = params.useMeritBased || false;

  const totalMinistryDeduction = tithingPercent + offeringPercent;
  let remainingBasisPoints = 10000;
  const result = {};

  // --- 1. KINGDOM FIRST (Tithe & Offerings) ---
  const churches = beneficiaries.filter(b => b.relationship === 'church' || b.type === 'church');
  const ministries = beneficiaries.filter(b => b.type === 'charity' || b.type === 'mission' || b.type === 'education');
  
  // A. TITHE (To Local Church)
  if (tithingPercent > 0) {
      const titheAmount = tithingPercent * 100;
      if (churches.length > 0) {
          // Split equally among churches (usually just one)
          const share = Math.floor(titheAmount / churches.length);
          churches.forEach(c => result[c.address] = share);
      } else if (ministries.length > 0) {
          // Fallback to ministries if no church listed
          const share = Math.floor(titheAmount / ministries.length);
          ministries.forEach(m => result[m.address] = share);
      } else {
          // No Kingdom beneficiary? Warning in real app. Here we return it to family.
          // remainingBasisPoints stays high
      }
      
      if (churches.length > 0 || ministries.length > 0) {
          remainingBasisPoints -= titheAmount;
      }
  }

  // B. OFFERINGS (To Missions/Charities)
  if (offeringPercent > 0 && ministries.length > 0) {
      const offeringAmount = offeringPercent * 100;
      const share = Math.floor(offeringAmount / ministries.length);
      ministries.forEach(m => {
          result[m.address] = (result[m.address] || 0) + share;
      });
      remainingBasisPoints -= offeringAmount;
  }

  // --- 2. FAMILY PROVISION (1 Timothy 5:8) ---
  
  const family = beneficiaries.filter(b => !['church', 'charity', 'mission', 'education'].includes(b.type) && b.relationship !== 'church');
  const spouse = family.find(b => b.relationship === 'spouse');
  const dependents = family.filter(b => b.relationship !== 'spouse'); // Children, parents, etc.

  // A. SPOUSAL PROTECTION
  if (spouse) {
      // Calculate Spouse Share
      // If we have remaining 9000 (after 10% tithe), Spouse gets 50% of ORIGINAL (5000) or 50% of REMAINDER?
      // Usually Stewardship implies 50% of Net Assets.
      // Let's assume spouseMinPercent refers to share of the *family portion*.
      
      const spouseShareBP = Math.floor((remainingBasisPoints * spouseMinPercent) / 100);
      result[spouse.address] = spouseShareBP;
      remainingBasisPoints -= spouseShareBP;
  }

  // B. CHILDREN / DEPENDENTS
  if (dependents.length > 0) {
      if (!useMeritBased) {
          // EQUAL DISTRIBUTION (Standard)
          const share = Math.floor(remainingBasisPoints / dependents.length);
          dependents.forEach(d => result[d.address] = share);
      } else {
          // STEWARDSHIP/MERIT BASED
          // Uses 'stewardshipScore' (1-10) or 'needsSupport' flag from beneficiary data
          // Logic: Calculate total "points" and distribute pro-rata
          
          let totalPoints = 0;
          dependents.forEach(d => {
              let points = 10; // Base
              if (d.stewardshipScore) points += d.stewardshipScore;
              if (d.needsSupport) points += 20; // Extra weight for special needs/minor children
              d._points = points;
              totalPoints += points;
          });
          
          if (totalPoints === 0) totalPoints = 1; // Prevent div/0
          
          dependents.forEach(d => {
              const share = Math.floor((remainingBasisPoints * d._points) / totalPoints);
              result[d.address] = share;
          });
      }
  } else if (spouse) {
      // If no kids, Spouse takes the rest
      result[spouse.address] += remainingBasisPoints;
  } else {
      // No family? Give remainder to Kingdom beneficiaries (Cy-près doctrine style)
      if (churches.length > 0) {
          const extra = Math.floor(remainingBasisPoints / churches.length);
          churches.forEach(c => result[c.address] += extra);
      } else if (ministries.length > 0) {
          const extra = Math.floor(remainingBasisPoints / ministries.length);
          ministries.forEach(m => result[m.address] += extra);
      }
  }

  return normalize(result);
}

function normalize(result) {
    const currentTotal = Object.values(result).reduce((a, b) => a + b, 0);
    // Allow small rounding errors to be fixed
    if (currentTotal > 0 && currentTotal !== 10000) {
        const diff = 10000 - currentTotal;
        const keys = Object.keys(result);
        // Add to largest share or spouse/church to minimize impact
        if(keys.length > 0) result[keys[0]] += diff;
    }
    return result;
}
