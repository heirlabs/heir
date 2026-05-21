import { calculateCommonLawDistribution } from '../commonLaw.js';

/**
 * Calculates inheritance shares based on USA rules (Common Law).
 * Generally Testamentary Freedom, except for spousal elective share in some states (not enforced here for simplicity, assumed user choice).
 */
export function calculateUSAShares(beneficiaries, params) {
  return calculateCommonLawDistribution(beneficiaries, params);
}

