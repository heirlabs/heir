/**
 * Chain Abstraction Types
 *
 * Base interfaces and classes for multi-chain support.
 * All chain adapters must extend ChainAdapter and implement its methods.
 */

/**
 * @typedef {Object} ChainConfig
 * @property {string} id - Unique chain identifier (e.g., 'solana', 'ethereum', 'ton')
 * @property {string} name - Display name
 * @property {string} logo - Chain logo/emoji
 * @property {string} currency - Native currency symbol
 * @property {string} language - Smart contract language
 * @property {string} rpcUrl - RPC endpoint
 * @property {string} explorerUrl - Block explorer URL
 * @property {number} [chainId] - EVM chain ID (optional, for EVM chains)
 * @property {Object} colors - Chain brand colors
 * @property {string} colors.primary - Primary brand color
 * @property {string} colors.secondary - Secondary brand color
 * @property {string} colors.gradient - CSS gradient string
 * @property {string} status - Chain status: 'production' | 'beta' | 'coming-soon' | 'planned'
 * @property {string[]} features - Available features: 'staking' | 'ai-agent' | 'workspace' | 'portfolio'
 * @property {Object} [contracts] - Contract addresses (chain-specific)
 */

/**
 * @typedef {Object} WalletState
 * @property {string|null} address - Connected wallet address
 * @property {boolean} connected - Connection status
 * @property {string|null} chainId - Current chain ID
 */

/**
 * @typedef {Object} StakingPosition
 * @property {string} stakedAmount - Amount staked (human readable)
 * @property {string} stakedAmountRaw - Amount staked (raw units)
 * @property {string} pendingRewards - Pending rewards (human readable)
 * @property {string|null} tier - Current tier (Gold/Titanium/Infinite or null)
 * @property {number} apy - Current APY percentage
 * @property {boolean} isLocked - Whether stake is locked
 * @property {number|null} lockedUntil - Lock expiry timestamp (unix seconds)
 * @property {string} remainingLockTime - Human readable lock time remaining
 */

/**
 * @typedef {Object} PortfolioStats
 * @property {string} tokenBalance - HEIR token balance (human readable)
 * @property {number} nftCount - Number of NFTs owned
 * @property {number} vestingPositions - Active vesting positions count
 * @property {string} pendingRewards - Total pending rewards (human readable)
 * @property {string} totalValue - Total portfolio value (human readable)
 */

/**
 * @typedef {Object} StakingTier
 * @property {string} name - Tier name (Gold, Titanium, Infinite)
 * @property {string} minAmount - Minimum stake amount (human readable)
 * @property {number} minAmountRaw - Minimum stake amount (raw units)
 * @property {number} apy - APY percentage
 * @property {number} apyBps - APY in basis points
 * @property {string} color - Tier color for UI
 */

/**
 * @typedef {Object} TransactionResult
 * @property {string} hash - Transaction hash/signature
 * @property {string} status - 'pending' | 'confirmed' | 'failed'
 * @property {string} [error] - Error message if failed
 */

/**
 * Base class all chain adapters must extend.
 * Provides a unified interface for interacting with different blockchains.
 */
export class ChainAdapter {
  /**
   * @param {ChainConfig} config - Chain configuration
   */
  constructor(config) {
    this.config = config;
  }

  // ============================================
  // Wallet Operations
  // ============================================

  /**
   * Connect wallet for this chain
   * @returns {Promise<WalletState>}
   */
  async connectWallet() {
    throw new Error('ChainAdapter.connectWallet() not implemented');
  }

  /**
   * Disconnect wallet
   * @returns {Promise<void>}
   */
  async disconnectWallet() {
    throw new Error('ChainAdapter.disconnectWallet() not implemented');
  }

  /**
   * Get current wallet state
   * @returns {WalletState}
   */
  getWalletState() {
    throw new Error('ChainAdapter.getWalletState() not implemented');
  }

  /**
   * Initialize the adapter with a wallet instance
   * @param {Object} wallet - Wallet instance (chain-specific)
   */
  initializeWithWallet(wallet) {
    throw new Error('ChainAdapter.initializeWithWallet() not implemented');
  }

  // ============================================
  // Staking Operations
  // ============================================

  /**
   * Get user's staking position
   * @param {string} address - User's wallet address
   * @returns {Promise<StakingPosition>}
   */
  async getStakingPosition(address) {
    throw new Error('ChainAdapter.getStakingPosition() not implemented');
  }

  /**
   * Stake tokens
   * @param {string} amount - Amount to stake (human readable)
   * @returns {Promise<string>} Transaction hash/signature
   */
  async stake(amount) {
    throw new Error('ChainAdapter.stake() not implemented');
  }

  /**
   * Unstake tokens
   * @param {string} amount - Amount to unstake (human readable)
   * @returns {Promise<string>} Transaction hash/signature
   */
  async unstake(amount) {
    throw new Error('ChainAdapter.unstake() not implemented');
  }

  /**
   * Claim staking rewards
   * @returns {Promise<string>} Transaction hash/signature
   */
  async claimRewards() {
    throw new Error('ChainAdapter.claimRewards() not implemented');
  }

  /**
   * Get staking tier configuration
   * @returns {Promise<StakingTier[]>}
   */
  async getStakingTiers() {
    throw new Error('ChainAdapter.getStakingTiers() not implemented');
  }

  // ============================================
  // Portfolio Operations
  // ============================================

  /**
   * Get user's portfolio statistics
   * @param {string} address - User's wallet address
   * @returns {Promise<PortfolioStats>}
   */
  async getPortfolioStats(address) {
    throw new Error('ChainAdapter.getPortfolioStats() not implemented');
  }

  /**
   * Get token balance for a specific token
   * @param {string} address - User's wallet address
   * @param {string} [tokenAddress] - Token address (optional, defaults to HEIR)
   * @returns {Promise<string>} Token balance (human readable)
   */
  async getTokenBalance(address, tokenAddress) {
    throw new Error('ChainAdapter.getTokenBalance() not implemented');
  }

  /**
   * Get user's NFTs
   * @param {string} address - User's wallet address
   * @returns {Promise<Array>} Array of NFT objects
   */
  async getNFTs(address) {
    throw new Error('ChainAdapter.getNFTs() not implemented');
  }

  // ============================================
  // Transaction Operations
  // ============================================

  /**
   * Send a transaction
   * @param {Object} tx - Transaction object (chain-specific)
   * @returns {Promise<string>} Transaction hash/signature
   */
  async sendTransaction(tx) {
    throw new Error('ChainAdapter.sendTransaction() not implemented');
  }

  /**
   * Wait for transaction confirmation
   * @param {string} txHash - Transaction hash/signature
   * @param {number} [timeout=60000] - Timeout in milliseconds
   * @returns {Promise<TransactionResult>}
   */
  async waitForConfirmation(txHash, timeout = 60000) {
    throw new Error('ChainAdapter.waitForConfirmation() not implemented');
  }

  /**
   * Get block explorer URL for a transaction
   * @param {string} txHash - Transaction hash/signature
   * @returns {string} Explorer URL
   */
  getExplorerUrl(txHash) {
    throw new Error('ChainAdapter.getExplorerUrl() not implemented');
  }

  /**
   * Get block explorer URL for an address
   * @param {string} address - Wallet address
   * @returns {string} Explorer URL
   */
  getAddressExplorerUrl(address) {
    return `${this.config.explorerUrl}/address/${address}`;
  }

  // ============================================
  // Utility Methods
  // ============================================

  /**
   * Format an amount from raw units to human readable
   * @param {string|number|bigint} amount - Raw amount
   * @param {number} [decimals] - Token decimals (chain-specific default)
   * @returns {string} Formatted amount
   */
  formatAmount(amount, decimals) {
    throw new Error('ChainAdapter.formatAmount() not implemented');
  }

  /**
   * Parse an amount from human readable to raw units
   * @param {string} amount - Human readable amount
   * @param {number} [decimals] - Token decimals (chain-specific default)
   * @returns {bigint} Raw amount
   */
  parseAmount(amount, decimals) {
    throw new Error('ChainAdapter.parseAmount() not implemented');
  }

  /**
   * Format a large number with K/M/B suffixes
   * @param {number} num - Number to format
   * @returns {string} Formatted string
   */
  formatLargeNumber(num) {
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return num.toFixed(2);
  }

  /**
   * Format lock time remaining
   * @param {number} lockEndTimestamp - Unix timestamp when lock ends
   * @returns {string} Human readable time remaining
   */
  formatLockTime(lockEndTimestamp) {
    const now = Math.floor(Date.now() / 1000);
    const remaining = lockEndTimestamp - now;

    if (remaining <= 0) return 'Unlocked';

    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }

  /**
   * Get the chain's native currency symbol
   * @returns {string}
   */
  getNativeCurrency() {
    return this.config.currency;
  }

  /**
   * Get chain configuration
   * @returns {ChainConfig}
   */
  getConfig() {
    return this.config;
  }

  /**
   * Check if a feature is supported on this chain
   * @param {string} feature - Feature name
   * @returns {boolean}
   */
  supportsFeature(feature) {
    return this.config.features?.includes(feature) ?? false;
  }

  /**
   * Check if the chain is in production status
   * @returns {boolean}
   */
  isProduction() {
    return this.config.status === 'production';
  }

  /**
   * Check if the chain is available (not 'planned')
   * @returns {boolean}
   */
  isAvailable() {
    return this.config.status !== 'planned';
  }
}

// Staking tier thresholds (consistent across all chains)
export const STAKING_TIER_THRESHOLDS = {
  GOLD: {
    name: 'Gold',
    minTokens: 10_000_000,
    apyBps: 50, // 0.5%
    color: '#FFD700'
  },
  TITANIUM: {
    name: 'Titanium',
    minTokens: 100_000_000,
    apyBps: 75, // 0.75%
    color: '#C0C0C0'
  },
  INFINITE: {
    name: 'Infinite',
    minTokens: 1_000_000_000,
    apyBps: 100, // 1.0%
    color: '#9945FF'
  }
};

/**
 * Determine staking tier based on staked amount
 * @param {number} amount - Staked amount in tokens (not raw units)
 * @returns {string|null} Tier name or null if below minimum
 */
export function getStakingTierForAmount(amount) {
  if (amount >= STAKING_TIER_THRESHOLDS.INFINITE.minTokens) return 'Infinite';
  if (amount >= STAKING_TIER_THRESHOLDS.TITANIUM.minTokens) return 'Titanium';
  if (amount >= STAKING_TIER_THRESHOLDS.GOLD.minTokens) return 'Gold';
  return null;
}

/**
 * Get APY for a staking tier
 * @param {string|null} tier - Tier name
 * @returns {number} APY as a decimal (e.g., 0.5 for 0.5%)
 */
export function getApyForTier(tier) {
  if (!tier) return 0;
  const tierConfig = STAKING_TIER_THRESHOLDS[tier.toUpperCase()];
  return tierConfig ? tierConfig.apyBps / 100 : 0;
}
