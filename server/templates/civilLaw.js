/**
 * Civil Law Inheritance Distribution
 * Implements forced heirship rules (reserved portion for reserved heirs)
 */

export function calculateCivilLawDistribution(beneficiaries, params = {}) {
  const distribution = {};
  
  // Civil law typically reserves a portion for "reserved heirs" (children, spouse)
  // The rest is the "disposable portion"
  const reservedPortion = params.reservedPortion || 0.5; // Default 50%
  const disposablePortion = 1 - reservedPortion;
  
  // Identify reserved heirs
  const reservedHeirs = beneficiaries.filter(ben => ben.isReservedHeir !== false);
  const otherBeneficiaries = beneficiaries.filter(ben => ben.isReservedHeir === false);
  
  // Calculate shares
  const reservedShare = Math.floor(reservedPortion * 10000);
  const disposableShare = 10000 - reservedShare;
  
  // Distribute reserved portion equally among reserved heirs
  if (reservedHeirs.length > 0) {
    const sharePerReservedHeir = Math.floor(reservedShare / reservedHeirs.length);
    const reservedRemainder = reservedShare - (sharePerReservedHeir * reservedHeirs.length);
    
    reservedHeirs.forEach((ben, index) => {
      distribution[ben.address] = sharePerReservedHeir + (index < reservedRemainder ? 1 : 0);
    });
  }
  
  // Distribute disposable portion
  if (otherBeneficiaries.length > 0) {
    const sharePerOther = Math.floor(disposableShare / otherBeneficiaries.length);
    const disposableRemainder = disposableShare - (sharePerOther * otherBeneficiaries.length);
    
    otherBeneficiaries.forEach((ben, index) => {
      const existingShare = distribution[ben.address] || 0;
      distribution[ben.address] = existingShare + sharePerOther + (index < disposableRemainder ? 1 : 0);
    });
  }
  
  // If no reserved heirs specified, use provided percentages or equal distribution
  if (reservedHeirs.length === 0) {
    beneficiaries.forEach(ben => {
      if (ben.percentage !== undefined) {
        distribution[ben.address] = Math.round(ben.percentage * 100);
      } else {
        const sharePerBeneficiary = Math.floor(10000 / beneficiaries.length);
        distribution[ben.address] = sharePerBeneficiary;
      }
    });
  }
  
  return distribution;
}

