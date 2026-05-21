/**
 * TON Chain Module
 *
 * Exports all TON-related adapters and utilities
 * for the chain abstraction layer.
 *
 * @module chains/ton
 */

// Main adapter
export { TONAdapter, default } from './adapter';

// Contract opcodes
export {
  STAKING_OP_CODES,
  JETTON_OP_CODES,
  ESTATE_OP_CODES,
  TRADING_STRATEGY_CODES,
  STAKING_TIER_CODES,
  EXIT_CODES,
} from './contracts/opcodes';
