/**
 * useAgentWallet Hook
 *
 * Manages AI agent wallet generation, recovery, and storage.
 * Handles local mnemonic generation and encrypted keypair storage.
 *
 * @module hooks/useAgentWallet
 */

import { useState, useCallback, useMemo } from 'react';
import { useChain } from './useChain';

/**
 * @typedef {Object} UseAgentWalletResult
 * @property {Object|null} currentAgent - Currently selected agent wallet
 * @property {Object[]} agents - All stored agent wallets
 * @property {boolean} loading - Whether an operation is in progress
 * @property {Error|null} error - Error if any
 * @property {Function} generateAgent - Generate a new agent keypair
 * @property {Function} recoverAgent - Recover agent from mnemonic
 * @property {Function} unlockAgent - Unlock agent with password
 * @property {Function} selectAgent - Select an agent as current
 * @property {Function} deleteAgent - Delete an agent
 * @property {Function} validateMnemonic - Validate a mnemonic phrase
 * @property {Function} generateVerificationIndices - Generate indices for backup verification
 * @property {Function} verifyBackup - Verify mnemonic backup
 * @property {import('../chains/types').ChainConfig} chain - Current chain
 */

/**
 * useAgentWallet Hook
 *
 * Provides AI agent wallet management functionality.
 * Only available on Solana chain currently.
 *
 * @returns {UseAgentWalletResult}
 *
 * @example
 * const { generateAgent, agents, currentAgent } = useAgentWallet();
 *
 * // Generate new agent
 * const { mnemonic, publicKey } = await generateAgent('myPassword123', {
 *   name: 'Trading Agent',
 *   estateId: 'estate_123'
 * });
 *
 * // IMPORTANT: Show mnemonic to user only once!
 * console.log('Backup your recovery phrase:', mnemonic);
 */
export function useAgentWallet() {
  const { adapter, chain } = useChain();

  const [currentAgent, setCurrentAgent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Get all stored agents
  const agents = useMemo(() => {
    if (!adapter?.getStoredAgentWallets) {
      return [];
    }

    const wallets = adapter.getStoredAgentWallets();
    return Object.values(wallets);
  }, [adapter]);

  // Check if agent functionality is supported
  const isSupported = useMemo(() => {
    return !!adapter?.generateAgentKeypair;
  }, [adapter]);

  // Generate a new agent keypair
  const generateAgent = useCallback(
    async (password, options = {}) => {
      if (!isSupported) {
        throw new Error('Agent wallet generation not supported on this chain');
      }

      setLoading(true);
      setError(null);

      try {
        const result = await adapter.generateAgentKeypair(password, options);

        // Set as current agent
        setCurrentAgent(result.encryptedData);

        return {
          mnemonic: result.mnemonic,
          publicKey: result.publicKey,
          wallet: result.encryptedData,
        };
      } catch (err) {
        console.error('Agent generation failed:', err);
        setError(err);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [adapter, isSupported]
  );

  // Recover agent from mnemonic
  const recoverAgent = useCallback(
    async (mnemonic, password, options = {}) => {
      if (!isSupported) {
        throw new Error('Agent wallet recovery not supported on this chain');
      }

      setLoading(true);
      setError(null);

      try {
        const result = await adapter.recoverAgentFromMnemonic(mnemonic, password, options);

        // Set as current agent
        setCurrentAgent(result.wallet);

        return {
          publicKey: result.wallet.publicKey,
          wallet: result.wallet,
        };
      } catch (err) {
        console.error('Agent recovery failed:', err);
        setError(err);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [adapter, isSupported]
  );

  // Unlock agent with password
  const unlockAgent = useCallback(
    async (publicKey, password) => {
      if (!isSupported) {
        throw new Error('Agent wallet unlock not supported on this chain');
      }

      setLoading(true);
      setError(null);

      try {
        const keypair = await adapter.decryptAgentKeypair(publicKey, password);
        return keypair;
      } catch (err) {
        console.error('Agent unlock failed:', err);
        setError(err);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [adapter, isSupported]
  );

  // Select an agent as current
  const selectAgent = useCallback(
    (publicKey) => {
      const wallet = agents.find((a) => a.publicKey === publicKey);
      if (wallet) {
        setCurrentAgent(wallet);
      }
      return wallet;
    },
    [agents]
  );

  // Delete an agent (from local storage only)
  const deleteAgent = useCallback(
    (publicKey) => {
      if (!adapter?.getStoredAgentWallets) {
        return false;
      }

      const wallets = adapter.getStoredAgentWallets();
      delete wallets[publicKey];

      try {
        localStorage.setItem('heir_ai_agents', JSON.stringify(wallets));

        // Clear current if deleted
        if (currentAgent?.publicKey === publicKey) {
          setCurrentAgent(null);
        }

        return true;
      } catch (err) {
        console.error('Failed to delete agent:', err);
        return false;
      }
    },
    [adapter, currentAgent]
  );

  // Validate a mnemonic phrase
  const validateMnemonic = useCallback(
    (mnemonic) => {
      if (!adapter?.validateMnemonic) {
        // Basic validation
        const words = mnemonic.trim().split(/\s+/);
        return words.length === 12 || words.length === 24;
      }

      return adapter.validateMnemonic(mnemonic);
    },
    [adapter]
  );

  // Generate verification indices for backup
  const generateVerificationIndices = useCallback(
    (wordCount = 12, verifyCount = 3) => {
      if (adapter?.generateVerificationIndices) {
        return adapter.generateVerificationIndices(wordCount, verifyCount);
      }

      // Default implementation
      const indices = [];
      while (indices.length < verifyCount) {
        const idx = Math.floor(Math.random() * wordCount);
        if (!indices.includes(idx)) {
          indices.push(idx);
        }
      }
      return indices.sort((a, b) => a - b);
    },
    [adapter]
  );

  // Verify mnemonic backup
  const verifyBackup = useCallback(
    (mnemonic, indices, inputs) => {
      if (adapter?.verifyMnemonicBackup) {
        return adapter.verifyMnemonicBackup(mnemonic, indices, inputs);
      }

      // Default implementation
      const words = mnemonic.split(' ');
      return indices.every((idx) => {
        const userInput = inputs[idx]?.toLowerCase().trim();
        const correctWord = words[idx]?.toLowerCase();
        return userInput === correctWord;
      });
    },
    [adapter]
  );

  // Get agents by estate
  const getAgentsByEstate = useCallback(
    (estateId) => {
      if (!adapter?.getAgentWalletsByEstate) {
        return agents.filter((a) => a.estateId === estateId);
      }

      return adapter.getAgentWalletsByEstate(estateId);
    },
    [adapter, agents]
  );

  return {
    currentAgent,
    agents,
    loading,
    error,
    isSupported,
    generateAgent,
    recoverAgent,
    unlockAgent,
    selectAgent,
    deleteAgent,
    validateMnemonic,
    generateVerificationIndices,
    verifyBackup,
    getAgentsByEstate,
    chain,
  };
}

export default useAgentWallet;
