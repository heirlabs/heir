/**
 * Common Law Inheritance Distribution
 * Supports per stirpes (by branch) and per capita (by head) distribution
 */

export function calculateCommonLawDistribution(beneficiaries, params = {}) {
  const distribution = {};
  const method = params.method || 'per-capita'; // 'per-capita' or 'per-stirpes'
  
  if (method === 'per-capita') {
    // Equal distribution to all beneficiaries
    const sharePerBeneficiary = Math.floor(10000 / beneficiaries.length);
    const remainder = 10000 - (sharePerBeneficiary * beneficiaries.length);
    
    beneficiaries.forEach((ben, index) => {
      distribution[ben.address] = sharePerBeneficiary + (index < remainder ? 1 : 0);
    });
  } else if (method === 'per-stirpes') {
    // Distribution by family branch
    const branches = params.branches || {};
    
    // Group beneficiaries by branch
    const branchGroups = {};
    beneficiaries.forEach(ben => {
      const branch = branches[ben.address] || 'default';
      if (!branchGroups[branch]) {
        branchGroups[branch] = [];
      }
      branchGroups[branch].push(ben);
    });
    
    // Distribute equally among branches
    const branchesList = Object.keys(branchGroups);
    const sharePerBranch = Math.floor(10000 / branchesList.length);
    const remainder = 10000 - (sharePerBranch * branchesList.length);
    
    branchesList.forEach((branch, branchIndex) => {
      const branchBeneficiaries = branchGroups[branch];
      const branchShare = sharePerBranch + (branchIndex < remainder ? 1 : 0);
      const sharePerPerson = Math.floor(branchShare / branchBeneficiaries.length);
      const branchRemainder = branchShare - (sharePerPerson * branchBeneficiaries.length);
      
      branchBeneficiaries.forEach((ben, personIndex) => {
        distribution[ben.address] = sharePerPerson + (personIndex < branchRemainder ? 1 : 0);
      });
    });
  } else {
    // Use provided percentages
    beneficiaries.forEach(ben => {
      if (ben.percentage !== undefined) {
        distribution[ben.address] = Math.round(ben.percentage * 100); // Convert to basis points
      } else {
        // Equal distribution fallback
        const sharePerBeneficiary = Math.floor(10000 / beneficiaries.length);
        distribution[ben.address] = sharePerBeneficiary;
      }
    });
  }
  
  return distribution;
}

