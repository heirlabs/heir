// Unified Yield Service - Multi-chain yield data fetching

import { fetchAaveYield } from './aave';
import { fetchKaminoYield } from './kamino';
import { fetchStonfiYield } from './stonfi';

// Chain-specific yield fetchers
const YIELD_FETCHERS = {
  base: fetchAaveYield,
  ethereum: fetchAaveYield,
  polygon: fetchAaveYield,
  solana: fetchKaminoYield,
  ton: fetchStonfiYield
};

// Fallback APY values if API calls fail
const FALLBACK_APY = {
  base: 4.5,
  ethereum: 3.5,
  polygon: 4.0,
  solana: 6.0,
  ton: 12.0
};

/**
 * Fetch current APY for a given chain
 * @param {string} chain - Chain identifier (base, solana, ton, etc.)
 * @param {string} asset - Asset to check (USDC, USDT, etc.)
 * @returns {Promise<{apy: number, protocol: string, asset: string}>}
 */
export async function fetchYield(chain, asset = 'USDC') {
  const fetcher = YIELD_FETCHERS[chain];

  if (!fetcher) {
    console.warn(`No yield fetcher for chain: ${chain}, using fallback`);
    return {
      apy: FALLBACK_APY[chain] || 4.0,
      protocol: 'Unknown',
      asset,
      isFallback: true
    };
  }

  try {
    const result = await fetcher(asset);
    return {
      ...result,
      isFallback: false
    };
  } catch (error) {
    console.error(`Error fetching yield for ${chain}:`, error);
    return {
      apy: FALLBACK_APY[chain] || 4.0,
      protocol: getProtocolName(chain),
      asset,
      isFallback: true,
      error: error.message
    };
  }
}

/**
 * Fetch yields for all supported chains
 * @returns {Promise<Record<string, {apy: number, protocol: string}>>}
 */
export async function fetchAllYields() {
  const chains = Object.keys(YIELD_FETCHERS);
  const results = {};

  await Promise.all(
    chains.map(async (chain) => {
      results[chain] = await fetchYield(chain);
    })
  );

  return results;
}

/**
 * Get protocol name for a chain
 */
function getProtocolName(chain) {
  const protocols = {
    base: 'Aave V3',
    ethereum: 'Aave V3',
    polygon: 'Aave V3',
    solana: 'Kamino Finance',
    ton: 'STON.fi'
  };
  return protocols[chain] || 'Unknown';
}

/**
 * Calculate projected yield over time
 * @param {number} principal - Initial amount
 * @param {number} apy - Annual percentage yield
 * @param {number} months - Time period in months
 * @returns {number} Projected yield amount
 */
export function calculateYield(principal, apy, months = 12) {
  const monthlyRate = apy / 100 / 12;
  const periods = months;
  const futureValue = principal * Math.pow(1 + monthlyRate, periods);
  return Math.round(futureValue - principal);
}

/**
 * Calculate time to reach goal with yield
 * @param {number} currentBalance - Current balance
 * @param {number} goal - Target amount
 * @param {number} monthlyDeposit - Monthly deposit amount
 * @param {number} apy - Annual percentage yield
 * @returns {number} Months to reach goal
 */
export function calculateTimeToGoal(currentBalance, goal, monthlyDeposit, apy) {
  if (monthlyDeposit <= 0) return Infinity;
  if (currentBalance >= goal) return 0;

  const monthlyRate = apy / 100 / 12;
  let balance = currentBalance;
  let months = 0;
  const maxMonths = 600; // 50 years cap

  while (balance < goal && months < maxMonths) {
    balance = balance * (1 + monthlyRate) + monthlyDeposit;
    months++;
  }

  return months >= maxMonths ? Infinity : months;
}

export default {
  fetchYield,
  fetchAllYields,
  calculateYield,
  calculateTimeToGoal
};
