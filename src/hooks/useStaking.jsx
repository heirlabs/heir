/**
 * useStaking Hook
 *
 * Chain-agnostic staking hook that works across all supported blockchains.
 * Provides staking position data and actions (stake, unstake, claim).
 *
 * @module hooks/useStaking
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useChain } from './useChain';

/**
 * @typedef {Object} UseStakingResult
 * @property {import('../chains/types').StakingPosition|null} position - Current staking position
 * @property {import('../chains/types').StakingTier[]} tiers - Available staking tiers
 * @property {boolean} loading - Whether data is loading
 * @property {Error|null} error - Error if any
 * @property {boolean} staking - Whether a stake transaction is in progress
 * @property {boolean} unstaking - Whether an unstake transaction is in progress
 * @property {boolean} claiming - Whether a claim transaction is in progress
 * @property {Function} stake - Stake tokens
 * @property {Function} unstake - Unstake tokens
 * @property {Function} claimRewards - Claim pending rewards
 * @property {Function} refresh - Refresh staking data
 * @property {import('../chains/types').ChainConfig} chain - Current chain
 * @property {Function} getExplorerUrl - Get explorer URL for a transaction
 */

/**
 * useStaking Hook
 *
 * Provides unified staking operations across all chains.
 *
 * @param {string} [address] - Wallet address (optional, uses connected wallet if not provided)
 * @returns {UseStakingResult}
 *
 * @example
 * const { position, stake, unstake, claimRewards, loading } = useStaking();
 *
 * // Stake 1000 tokens
 * await stake('1000');
 *
 * // Check staking tier
 * console.log(position?.tier); // 'Gold', 'Titanium', or 'Infinite'
 */
export function useStaking(address) {
  const { adapter, chain, loading: chainLoading } = useChain();

  const [position, setPosition] = useState(null);
  const [tiers, setTiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [staking, setStaking] = useState(false);
  const [unstaking, setUnstaking] = useState(false);
  const [claiming, setClaiming] = useState(false);

  // Get connected address from adapter if not provided
  const walletAddress = useMemo(() => {
    if (address) return address;
    const state = adapter?.getWalletState();
    return state?.address || null;
  }, [address, adapter]);

  // Fetch staking position
  const fetchPosition = useCallback(async () => {
    if (!adapter || !walletAddress) {
      setPosition(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [positionData, tiersData] = await Promise.all([
        adapter.getStakingPosition(walletAddress),
        adapter.getStakingTiers(),
      ]);

      setPosition(positionData);
      setTiers(tiersData);
    } catch (err) {
      console.error('Error fetching staking position:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [adapter, walletAddress]);

  // Fetch on mount and when dependencies change
  useEffect(() => {
    if (!chainLoading) {
      fetchPosition();
    }
  }, [fetchPosition, chainLoading]);

  // Stake tokens
  const stake = useCallback(
    async (amount) => {
      if (!adapter) {
        throw new Error('Adapter not initialized');
      }

      setStaking(true);
      setError(null);

      try {
        const txHash = await adapter.stake(amount);
        await adapter.waitForConfirmation(txHash);
        await fetchPosition();
        return txHash;
      } catch (err) {
        console.error('Stake failed:', err);
        setError(err);
        throw err;
      } finally {
        setStaking(false);
      }
    },
    [adapter, fetchPosition]
  );

  // Unstake tokens
  const unstake = useCallback(
    async (amount) => {
      if (!adapter) {
        throw new Error('Adapter not initialized');
      }

      setUnstaking(true);
      setError(null);

      try {
        const txHash = await adapter.unstake(amount);
        await adapter.waitForConfirmation(txHash);
        await fetchPosition();
        return txHash;
      } catch (err) {
        console.error('Unstake failed:', err);
        setError(err);
        throw err;
      } finally {
        setUnstaking(false);
      }
    },
    [adapter, fetchPosition]
  );

  // Claim rewards
  const claimRewards = useCallback(async () => {
    if (!adapter) {
      throw new Error('Adapter not initialized');
    }

    setClaiming(true);
    setError(null);

    try {
      const txHash = await adapter.claimRewards();
      await adapter.waitForConfirmation(txHash);
      await fetchPosition();
      return txHash;
    } catch (err) {
      console.error('Claim rewards failed:', err);
      setError(err);
      throw err;
    } finally {
      setClaiming(false);
    }
  }, [adapter, fetchPosition]);

  // Get explorer URL
  const getExplorerUrl = useCallback(
    (txHash) => {
      return adapter?.getExplorerUrl(txHash) || '#';
    },
    [adapter]
  );

  return {
    position,
    tiers,
    loading: loading || chainLoading,
    error,
    staking,
    unstaking,
    claiming,
    stake,
    unstake,
    claimRewards,
    refresh: fetchPosition,
    chain,
    getExplorerUrl,
  };
}

export default useStaking;
