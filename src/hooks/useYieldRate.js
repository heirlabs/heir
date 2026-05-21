import { useState, useEffect, useCallback } from 'react';
import { fetchYield, calculateYield, calculateTimeToGoal } from '../services/yield';
import { ELYSIUM_CONFIG } from '../config/elysium';

/**
 * Hook to fetch current yield rate for a chain
 * @param {string} chain - Chain identifier (base, solana, ton)
 * @param {string} asset - Asset symbol (USDC, USDe, etc.)
 * @returns {Object} Yield data and loading state
 */
export function useYieldRate(chain = 'base', asset = 'USDC') {
  const [yieldData, setYieldData] = useState({
    apy: ELYSIUM_CONFIG.yieldSources[chain]?.estimatedAPY || 4.0,
    protocol: ELYSIUM_CONFIG.yieldSources[chain]?.protocol || 'Unknown',
    asset: asset,
    chain: chain,
    isLoading: true,
    isFallback: true,
    error: null,
    lastUpdated: null
  });

  const fetchRate = useCallback(async () => {
    setYieldData(prev => ({ ...prev, isLoading: true }));

    try {
      const result = await fetchYield(chain, asset);

      setYieldData({
        apy: result.apy,
        protocol: result.protocol,
        asset: result.asset,
        chain: chain,
        isLoading: false,
        isFallback: result.isFallback || false,
        error: result.error || null,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      // Fall back to config values
      const fallback = ELYSIUM_CONFIG.yieldSources[chain];

      setYieldData({
        apy: fallback?.estimatedAPY || 4.0,
        protocol: fallback?.protocol || 'Unknown',
        asset: asset,
        chain: chain,
        isLoading: false,
        isFallback: true,
        error: error.message,
        lastUpdated: new Date().toISOString()
      });
    }
  }, [chain, asset]);

  useEffect(() => {
    fetchRate();

    // Refresh every 5 minutes
    const interval = setInterval(fetchRate, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [fetchRate]);

  // Provide helper functions with current APY
  const projectedYield = useCallback((balance, months = 12) => {
    return calculateYield(balance, yieldData.apy, months);
  }, [yieldData.apy]);

  const timeToGoal = useCallback((currentBalance, goal, monthlyDeposit) => {
    return calculateTimeToGoal(currentBalance, goal, monthlyDeposit, yieldData.apy);
  }, [yieldData.apy]);

  return {
    ...yieldData,
    refetch: fetchRate,
    projectedYield,
    timeToGoal
  };
}

/**
 * Hook to get all supported yield rates
 * @returns {Object} All yield rates by chain
 */
export function useAllYieldRates() {
  const [rates, setRates] = useState({
    base: { apy: 4.5, isLoading: true },
    solana: { apy: 6.0, isLoading: true },
    ton: { apy: 12.0, isLoading: true }
  });

  useEffect(() => {
    const fetchAllRates = async () => {
      const chains = ['base', 'solana', 'ton'];

      const results = await Promise.all(
        chains.map(async (chain) => {
          try {
            const result = await fetchYield(chain);
            return { chain, ...result };
          } catch {
            const fallback = ELYSIUM_CONFIG.yieldSources[chain];
            return {
              chain,
              apy: fallback?.estimatedAPY || 4.0,
              protocol: fallback?.protocol || 'Unknown',
              isFallback: true
            };
          }
        })
      );

      const newRates = {};
      results.forEach(result => {
        newRates[result.chain] = {
          apy: result.apy,
          protocol: result.protocol,
          isFallback: result.isFallback,
          isLoading: false
        };
      });

      setRates(newRates);
    };

    fetchAllRates();

    // Refresh every 5 minutes
    const interval = setInterval(fetchAllRates, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  return rates;
}

/**
 * Hook to calculate savings projections
 * @param {number} currentBalance - Current vault balance
 * @param {number} savingsGoal - Target savings goal
 * @param {number} monthlyDeposit - Planned monthly deposit
 * @param {string} chain - Chain for yield rate
 */
export function useSavingsProjection(currentBalance, savingsGoal, monthlyDeposit, chain = 'base') {
  const { apy, protocol, isLoading } = useYieldRate(chain);

  const [projection, setProjection] = useState({
    monthsToGoal: Infinity,
    projectedYield12Months: 0,
    projectedBalance12Months: 0,
    progressPercent: 0,
    isLoading: true
  });

  useEffect(() => {
    if (isLoading) return;

    const monthsToGoal = calculateTimeToGoal(currentBalance, savingsGoal, monthlyDeposit, apy);
    const projectedYield = calculateYield(currentBalance, apy, 12);
    const projectedBalance = currentBalance + projectedYield + (monthlyDeposit * 12);
    const progressPercent = savingsGoal > 0 ? (currentBalance / savingsGoal) * 100 : 0;

    setProjection({
      monthsToGoal,
      projectedYield12Months: projectedYield,
      projectedBalance12Months: Math.round(projectedBalance),
      progressPercent: Math.min(100, progressPercent),
      apy,
      protocol,
      isLoading: false
    });
  }, [currentBalance, savingsGoal, monthlyDeposit, apy, protocol, isLoading]);

  return projection;
}

export default useYieldRate;
