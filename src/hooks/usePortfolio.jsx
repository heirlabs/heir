/**
 * usePortfolio Hook
 *
 * Chain-agnostic portfolio hook that works across all supported blockchains.
 * Provides portfolio statistics, token balances, and NFT holdings.
 *
 * @module hooks/usePortfolio
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useChain } from './useChain';

/**
 * @typedef {Object} UsePortfolioResult
 * @property {import('../chains/types').PortfolioStats|null} stats - Portfolio statistics
 * @property {string} tokenBalance - HEIR token balance
 * @property {string} nativeBalance - Native currency balance (SOL, ETH, TON)
 * @property {Array} nfts - NFT holdings
 * @property {boolean} loading - Whether data is loading
 * @property {Error|null} error - Error if any
 * @property {Function} refresh - Refresh portfolio data
 * @property {Function} getTokenBalance - Get balance for a specific token
 * @property {import('../chains/types').ChainConfig} chain - Current chain
 */

/**
 * usePortfolio Hook
 *
 * Provides unified portfolio data across all chains.
 *
 * @param {string} [address] - Wallet address (optional, uses connected wallet if not provided)
 * @returns {UsePortfolioResult}
 *
 * @example
 * const { stats, tokenBalance, nfts, loading } = usePortfolio();
 *
 * // Display total value
 * console.log(stats?.totalValue);
 *
 * // Check NFT count
 * console.log(stats?.nftCount);
 */
export function usePortfolio(address) {
  const { adapter, chain, loading: chainLoading } = useChain();

  const [stats, setStats] = useState(null);
  const [tokenBalance, setTokenBalance] = useState('0');
  const [nativeBalance, setNativeBalance] = useState('0');
  const [nfts, setNfts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Get connected address from adapter if not provided
  const walletAddress = useMemo(() => {
    if (address) return address;
    const state = adapter?.getWalletState();
    return state?.address || null;
  }, [address, adapter]);

  // Fetch portfolio data
  const fetchPortfolio = useCallback(async () => {
    if (!adapter || !walletAddress) {
      setStats(null);
      setTokenBalance('0');
      setNativeBalance('0');
      setNfts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [portfolioStats, nativeBalanceResult, nftList] = await Promise.all([
        adapter.getPortfolioStats(walletAddress),
        // Get native balance based on chain type
        adapter.getSolBalance
          ? adapter.getSolBalance(walletAddress)
          : adapter.getNativeBalance
            ? adapter.getNativeBalance(walletAddress)
            : Promise.resolve('0'),
        adapter.getNFTs(walletAddress).catch(() => []),
      ]);

      setStats(portfolioStats);
      setTokenBalance(portfolioStats.tokenBalance);
      setNativeBalance(nativeBalanceResult);
      setNfts(nftList);
    } catch (err) {
      console.error('Error fetching portfolio:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [adapter, walletAddress]);

  // Fetch on mount and when dependencies change
  useEffect(() => {
    if (!chainLoading) {
      fetchPortfolio();
    }
  }, [fetchPortfolio, chainLoading]);

  // Get balance for a specific token
  const getTokenBalance = useCallback(
    async (tokenAddress) => {
      if (!adapter || !walletAddress) {
        return '0';
      }

      try {
        return await adapter.getTokenBalance(walletAddress, tokenAddress);
      } catch (err) {
        console.error('Error fetching token balance:', err);
        return '0';
      }
    },
    [adapter, walletAddress]
  );

  return {
    stats,
    tokenBalance,
    nativeBalance,
    nfts,
    loading: loading || chainLoading,
    error,
    refresh: fetchPortfolio,
    getTokenBalance,
    chain,
  };
}

export default usePortfolio;
