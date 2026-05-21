/**
 * Solana Chain Module
 *
 * Exports all Solana-related adapters, SDKs, and utilities
 * for the chain abstraction layer.
 *
 * @module chains/solana
 */

// Main adapter
export { SolanaAdapter, default } from './adapter';

// SDKs
export { StakingSDK, STAKING_PROGRAM_ID } from './sdks/stakingSDK';
export {
  SwapSDK,
  SWAP_PROGRAM_ID,
  sanitizeWallet,
  findAta,
} from './sdks/swapSDK';
export {
  EstateTradingSDK,
  ESTATE_PROGRAM_ID,
  RISK_PORTFOLIOS,
  TRADING_STRATEGIES,
} from './sdks/estateTradingSDK';
export {
  RWASDK,
  RWA_TYPES,
  RWA_CATEGORIES,
} from './sdks/rwaSDK';
export { AgentKeypairSDK } from './sdks/agentKeypairSDK';
