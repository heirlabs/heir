/**
 * TON Contract Op Codes
 *
 * Operation codes for TON FunC smart contracts.
 * These are used in TL-B encoded messages to identify operations.
 *
 * @module chains/ton/contracts/opcodes
 */

/**
 * Staking Contract Op Codes
 *
 * Used in the HEIR staking FunC contract
 */
export const STAKING_OP_CODES = {
  /** Stake tokens */
  STAKE: 0x7362d09c,
  /** Unstake tokens */
  UNSTAKE: 0x595f07bc,
  /** Claim staking rewards */
  CLAIM_REWARDS: 0x636c6169,
  /** Update tier */
  UPDATE_TIER: 0x75706474,
  /** Emergency withdraw */
  EMERGENCY_WITHDRAW: 0x656d7767,
};

/**
 * Jetton (Token) Contract Op Codes
 *
 * Standard TON Jetton operations
 */
export const JETTON_OP_CODES = {
  /** Transfer jettons */
  TRANSFER: 0xf8a7ea5,
  /** Internal transfer (wallet to wallet) */
  INTERNAL_TRANSFER: 0x178d4519,
  /** Transfer notification */
  TRANSFER_NOTIFICATION: 0x7362d09c,
  /** Burn jettons */
  BURN: 0x595f07bc,
  /** Burn notification */
  BURN_NOTIFICATION: 0x7bdd97de,
  /** Mint jettons (admin only) */
  MINT: 0x1674b0a0,
  /** Change admin */
  CHANGE_ADMIN: 0x4dc3891,
  /** Change content */
  CHANGE_CONTENT: 0x5773d1f5,
};

/**
 * Estate Contract Op Codes
 *
 * Used in the HEIR estate FunC contract
 */
export const ESTATE_OP_CODES = {
  /** Create estate */
  CREATE_ESTATE: 0x63726561,
  /** Update estate */
  UPDATE_ESTATE: 0x75706465,
  /** Deposit to vault */
  DEPOSIT: 0x6465706f,
  /** Withdraw from vault */
  WITHDRAW: 0x77697468,
  /** Create RWA */
  CREATE_RWA: 0x63727761,
  /** Delete RWA */
  DELETE_RWA: 0x64727761,
  /** Update trading strategy */
  UPDATE_STRATEGY: 0x75737472,
  /** Enable trading */
  ENABLE_TRADING: 0x656e7472,
  /** Disable trading */
  DISABLE_TRADING: 0x64697374,
  /** Lock estate (emergency) */
  LOCK_ESTATE: 0x6c6f636b,
  /** Unlock estate */
  UNLOCK_ESTATE: 0x756e6c6b,
  /** Add beneficiary */
  ADD_BENEFICIARY: 0x61646462,
  /** Remove beneficiary */
  REMOVE_BENEFICIARY: 0x726d7662,
};

/**
 * Trading Strategy Codes
 */
export const TRADING_STRATEGY_CODES = {
  CONSERVATIVE: 0,
  BALANCED: 1,
  AGGRESSIVE: 2,
};

/**
 * Staking Tier Codes
 */
export const STAKING_TIER_CODES = {
  NONE: 0,
  GOLD: 1,
  TITANIUM: 2,
  INFINITE: 3,
};

/**
 * Common Exit Codes
 *
 * Error codes used in FunC contracts
 */
export const EXIT_CODES = {
  /** Success */
  OK: 0,
  /** Invalid opcode */
  INVALID_OP: 0xffff,
  /** Unauthorized */
  UNAUTHORIZED: 0x100,
  /** Insufficient balance */
  INSUFFICIENT_BALANCE: 0x101,
  /** Invalid amount */
  INVALID_AMOUNT: 0x102,
  /** Locked */
  LOCKED: 0x103,
  /** Already exists */
  ALREADY_EXISTS: 0x104,
  /** Not found */
  NOT_FOUND: 0x105,
};
