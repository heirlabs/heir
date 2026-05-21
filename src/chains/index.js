/**
 * Chain Abstraction Layer
 *
 * Main entry point for the multi-chain architecture.
 * Provides unified access to all chain adapters, types, and utilities.
 *
 * @module chains
 */

// Core types and utilities
export {
  ChainAdapter,
  STAKING_TIER_THRESHOLDS,
  getStakingTierForAmount,
  getApyForTier,
} from './types';

// Chain registry and configuration
export {
  CHAIN_CONFIGS,
  getChainAdapter,
  getChainAdapterSync,
  preloadAdapters,
  clearAdapterCache,
  getAllChains,
  getChainsByStatus,
  getAvailableChains,
  getProductionChains,
  getChainsByLanguage,
  getEVMChains,
  getChainsByFeature,
  getChainConfig,
  isChainSupported,
  isChainAvailable,
  getChainByEvmId,
  EVM_CHAIN_ID_MAP,
  DEFAULT_CHAIN_ID,
  TESTNET_CHAIN_IDS,
  MAINNET_CHAIN_IDS,
  getMainnetEquivalent,
  getTestnetEquivalent,
} from './registry';

// Chain-specific adapters (lazy loaded via registry)
// Import directly only if needed:
// import { SolanaAdapter } from './chains/solana';
// import { EVMAdapter } from './chains/evm';
// import { TONAdapter } from './chains/ton';
