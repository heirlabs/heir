/**
 * useEstate Hook
 *
 * Chain-agnostic estate management hook that works across all supported blockchains.
 * Provides estate data, vault operations, and RWA management.
 *
 * @module hooks/useEstate
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useChain } from './useChain';

/**
 * @typedef {Object} UseEstateResult
 * @property {Object|null} estate - Current estate data
 * @property {Object[]} allEstates - All user estates
 * @property {Object[]} vaultBalances - Vault token balances
 * @property {Object[]} rwas - Real World Assets
 * @property {Object} riskPortfolios - Available risk portfolio presets
 * @property {boolean} loading - Whether data is loading
 * @property {Error|null} error - Error if any
 * @property {boolean} creating - Whether estate creation is in progress
 * @property {boolean} depositing - Whether a deposit is in progress
 * @property {boolean} withdrawing - Whether a withdrawal is in progress
 * @property {Function} createEstate - Create a new estate
 * @property {Function} deposit - Deposit to vault
 * @property {Function} withdraw - Withdraw from vault
 * @property {Function} updateTradingStrategy - Update trading strategy
 * @property {Function} createRWA - Create a new RWA
 * @property {Function} deleteRWA - Delete an RWA
 * @property {Function} refresh - Refresh estate data
 * @property {import('../chains/types').ChainConfig} chain - Current chain
 */

/**
 * useEstate Hook
 *
 * Provides unified estate management across all chains.
 *
 * @param {number} [estateNumber=0] - Estate number to manage
 * @returns {UseEstateResult}
 *
 * @example
 * const { estate, createEstate, deposit, rwas, loading } = useEstate();
 *
 * // Create a new estate
 * await createEstate({
 *   name: 'My Family Estate',
 *   tradingStrategy: 'Balanced',
 *   agentPublicKey: '...'
 * });
 *
 * // Deposit to vault
 * await deposit('100', null); // 100 native tokens
 */
export function useEstate(estateNumber = 0) {
  const { adapter, chain, loading: chainLoading } = useChain();

  const [estate, setEstate] = useState(null);
  const [allEstates, setAllEstates] = useState([]);
  const [vaultBalances, setVaultBalances] = useState([]);
  const [rwas, setRWAs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [depositing, setDepositing] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  // Get risk portfolios from adapter
  const riskPortfolios = useMemo(() => {
    return adapter?.getRiskPortfolios?.() || {};
  }, [adapter]);

  // Fetch estate data
  const fetchEstate = useCallback(async () => {
    if (!adapter) {
      setEstate(null);
      setAllEstates([]);
      setVaultBalances([]);
      setRWAs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [estateData, estates, balances, rwaList] = await Promise.all([
        adapter.getEstate(estateNumber).catch(() => null),
        adapter.getAllEstates?.().catch(() => []) || [],
        adapter.getVaultBalances?.(estateNumber).catch(() => []) || [],
        adapter.getEstateRWAs?.(estateNumber, { activeOnly: true }).catch(() => []) || [],
      ]);

      setEstate(estateData);
      setAllEstates(estates);
      setVaultBalances(balances);
      setRWAs(rwaList);
    } catch (err) {
      console.error('Error fetching estate:', err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [adapter, estateNumber]);

  // Fetch on mount and when dependencies change
  useEffect(() => {
    if (!chainLoading) {
      fetchEstate();
    }
  }, [fetchEstate, chainLoading]);

  // Create estate
  const createEstate = useCallback(
    async (config) => {
      if (!adapter) {
        throw new Error('Adapter not initialized');
      }

      setCreating(true);
      setError(null);

      try {
        const result = await adapter.createEstate(config);
        await fetchEstate();
        return result;
      } catch (err) {
        console.error('Create estate failed:', err);
        setError(err);
        throw err;
      } finally {
        setCreating(false);
      }
    },
    [adapter, fetchEstate]
  );

  // Deposit to vault
  const deposit = useCallback(
    async (amount, tokenAddress = null) => {
      if (!adapter) {
        throw new Error('Adapter not initialized');
      }

      setDepositing(true);
      setError(null);

      try {
        const txHash = await adapter.depositToVault(estateNumber, amount, tokenAddress);
        await adapter.waitForConfirmation(txHash);
        await fetchEstate();
        return txHash;
      } catch (err) {
        console.error('Deposit failed:', err);
        setError(err);
        throw err;
      } finally {
        setDepositing(false);
      }
    },
    [adapter, estateNumber, fetchEstate]
  );

  // Withdraw from vault
  const withdraw = useCallback(
    async (amount, tokenAddress = null) => {
      if (!adapter) {
        throw new Error('Adapter not initialized');
      }

      setWithdrawing(true);
      setError(null);

      try {
        const txHash = await adapter.withdrawFromVault(estateNumber, amount, tokenAddress);
        await adapter.waitForConfirmation(txHash);
        await fetchEstate();
        return txHash;
      } catch (err) {
        console.error('Withdraw failed:', err);
        setError(err);
        throw err;
      } finally {
        setWithdrawing(false);
      }
    },
    [adapter, estateNumber, fetchEstate]
  );

  // Update trading strategy
  const updateTradingStrategy = useCallback(
    async (strategy) => {
      if (!adapter) {
        throw new Error('Adapter not initialized');
      }

      setError(null);

      try {
        const txHash = await adapter.updateEstateTradingStrategy(estateNumber, strategy);
        await adapter.waitForConfirmation(txHash);
        await fetchEstate();
        return txHash;
      } catch (err) {
        console.error('Update strategy failed:', err);
        setError(err);
        throw err;
      }
    },
    [adapter, estateNumber, fetchEstate]
  );

  // Create RWA
  const createRWA = useCallback(
    async (rwaParams) => {
      if (!adapter) {
        throw new Error('Adapter not initialized');
      }

      setError(null);

      try {
        const txHash = await adapter.createRWA(estateNumber, rwaParams);
        await adapter.waitForConfirmation(txHash);
        await fetchEstate();
        return txHash;
      } catch (err) {
        console.error('Create RWA failed:', err);
        setError(err);
        throw err;
      }
    },
    [adapter, estateNumber, fetchEstate]
  );

  // Delete RWA
  const deleteRWA = useCallback(
    async (rwaNumber) => {
      if (!adapter) {
        throw new Error('Adapter not initialized');
      }

      setError(null);

      try {
        const txHash = await adapter.deleteRWA(estateNumber, rwaNumber);
        await adapter.waitForConfirmation(txHash);
        await fetchEstate();
        return txHash;
      } catch (err) {
        console.error('Delete RWA failed:', err);
        setError(err);
        throw err;
      }
    },
    [adapter, estateNumber, fetchEstate]
  );

  return {
    estate,
    allEstates,
    vaultBalances,
    rwas,
    riskPortfolios,
    loading: loading || chainLoading,
    error,
    creating,
    depositing,
    withdrawing,
    createEstate,
    deposit,
    withdraw,
    updateTradingStrategy,
    createRWA,
    deleteRWA,
    refresh: fetchEstate,
    chain,
  };
}

export default useEstate;
