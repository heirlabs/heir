/**
 * useChain Hook
 *
 * Provides chain context and switching functionality for the multi-chain architecture.
 * Manages the current chain selection and provides the appropriate adapter.
 *
 * @module hooks/useChain
 */

import { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import {
  getChainAdapter,
  getChainConfig,
  getAvailableChains,
  DEFAULT_CHAIN_ID,
  CHAIN_CONFIGS,
} from '../chains/registry';

/**
 * @typedef {Object} ChainContextValue
 * @property {string} chainId - Current chain ID
 * @property {import('../chains/types').ChainConfig} chain - Current chain configuration
 * @property {import('../chains/types').ChainAdapter|null} adapter - Current chain adapter
 * @property {boolean} loading - Whether adapter is loading
 * @property {Error|null} error - Loading error if any
 * @property {Function} switchChain - Function to switch chains
 * @property {import('../chains/types').ChainConfig[]} supportedChains - Available chains
 * @property {Function} getChainColors - Get colors for a chain
 */

/** @type {React.Context<ChainContextValue|null>} */
const ChainContext = createContext(null);

/**
 * Chain Provider Component
 *
 * Wraps the application to provide chain context.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children
 * @param {string} [props.defaultChain] - Default chain ID
 */
export function ChainProvider({ children, defaultChain = DEFAULT_CHAIN_ID }) {
  const [chainId, setChainId] = useState(defaultChain);
  const [adapter, setAdapter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Get current chain config
  const chain = useMemo(() => getChainConfig(chainId) || CHAIN_CONFIGS[DEFAULT_CHAIN_ID], [chainId]);

  // Get supported chains
  const supportedChains = useMemo(() => getAvailableChains(), []);

  // Load adapter for current chain
  useEffect(() => {
    let mounted = true;

    async function loadAdapter() {
      setLoading(true);
      setError(null);

      try {
        const loadedAdapter = await getChainAdapter(chainId);
        if (mounted) {
          setAdapter(loadedAdapter);
        }
      } catch (err) {
        console.error('Failed to load chain adapter:', err);
        if (mounted) {
          setError(err);
          setAdapter(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadAdapter();

    return () => {
      mounted = false;
    };
  }, [chainId]);

  // Switch to a different chain
  const switchChain = useCallback(
    async (newChainId) => {
      if (newChainId === chainId) return;

      const config = getChainConfig(newChainId);
      if (!config) {
        throw new Error(`Unsupported chain: ${newChainId}`);
      }

      // Store preference
      try {
        localStorage.setItem('heir_preferred_chain', newChainId);
      } catch {
        // Ignore storage errors
      }

      setChainId(newChainId);
    },
    [chainId]
  );

  // Get chain colors
  const getChainColors = useCallback((targetChainId) => {
    const config = getChainConfig(targetChainId);
    return config?.colors || chain.colors;
  }, [chain]);

  // Load preferred chain from storage on mount
  useEffect(() => {
    try {
      const preferred = localStorage.getItem('heir_preferred_chain');
      if (preferred && getChainConfig(preferred)) {
        setChainId(preferred);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo(
    () => ({
      chainId,
      chain,
      adapter,
      loading,
      error,
      switchChain,
      supportedChains,
      getChainColors,
    }),
    [chainId, chain, adapter, loading, error, switchChain, supportedChains, getChainColors]
  );

  return <ChainContext.Provider value={value}>{children}</ChainContext.Provider>;
}

/**
 * useChain Hook
 *
 * Access the current chain context including adapter and switching functionality.
 *
 * @returns {ChainContextValue}
 * @throws {Error} If used outside of ChainProvider
 *
 * @example
 * const { chainId, chain, adapter, switchChain } = useChain();
 *
 * // Switch to Ethereum
 * switchChain('ethereum');
 *
 * // Get chain-specific colors
 * const colors = chain.colors;
 */
export function useChain() {
  const context = useContext(ChainContext);

  if (!context) {
    throw new Error('useChain must be used within a ChainProvider');
  }

  return context;
}

export default useChain;
