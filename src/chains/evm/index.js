/**
 * EVM Chain Module
 *
 * Exports all EVM-related adapters and utilities
 * for the chain abstraction layer.
 *
 * @module chains/evm
 */

// Main adapter
export { EVMAdapter, default } from './adapter';

// Contract ABIs
export {
  HEIR_STAKING_ABI,
  HEIR_TOKEN_ABI,
  HEIR_ESTATE_ABI,
  TRADING_STRATEGY_ENUM,
  STAKING_TIER_ENUM,
} from './contracts/abis';
