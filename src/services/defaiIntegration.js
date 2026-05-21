/**
 * DeFAI Integration Service
 * 
 * Client-side service for interacting with the DeFAI Platform
 * Handles multi-chain operations across Solana and Base
 */

import { API } from '../config';

const DEFAI_API = API.BASE_URL ? `${API.BASE_URL}/api/defai` : '/api/defai';

/**
 * Chain configuration constants
 */
export const CHAINS = {
  SOLANA: 'solana',
  BASE: 'base',
  BASE_SEPOLIA: 'base-sepolia'
};

/**
 * Staking tier constants
 */
export const STAKING_TIERS = {
  GOLD: 'Gold',
  TITANIUM: 'Titanium',
  INFINITE: 'Infinite'
};

/**
 * AI Agent strategy constants
 */
export const AI_STRATEGIES = {
  CONSERVATIVE: 'conservative',
  BALANCED: 'balanced',
  AGGRESSIVE: 'aggressive'
};

class DeFAIIntegrationService {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 30000; // 30 seconds
  }

  /**
   * Generic fetch wrapper with error handling
   */
  async _fetch(endpoint, options = {}) {
    try {
      const response = await fetch(`${DEFAI_API}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        credentials: 'include'
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Request failed');
      }

      return await response.json();
    } catch (error) {
      console.error(`DeFAI API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  /**
   * Get cached data or fetch fresh
   */
  async _getCached(key, fetcher) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }

    const data = await fetcher();
    this.cache.set(key, { data, timestamp: Date.now() });
    return data;
  }

  /**
   * Get platform integration status
   */
  async getStatus() {
    return this._getCached('status', () => this._fetch('/status'));
  }

  /**
   * Get available chains
   */
  async getChains() {
    return this._getCached('chains', () => this._fetch('/chains'));
  }

  /**
   * Verify estate on specified chain
   */
  async verifyEstate(chain, walletAddress) {
    return this._fetch('/verify-estate', {
      method: 'POST',
      body: JSON.stringify({ chain, walletAddress })
    });
  }

  /**
   * Link HEIR account with DeFAI platform
   */
  async linkAccount(userId, wallets) {
    return this._fetch('/link-account', {
      method: 'POST',
      body: JSON.stringify({
        userId,
        solanaWallet: wallets.solana,
        evmWallet: wallets.evm
      })
    });
  }

  /**
   * Get aggregated positions across all chains
   */
  async getPositions(walletAddress, chains = []) {
    const chainParam = chains.length > 0 ? `?chains=${chains.join(',')}` : '';
    return this._fetch(`/positions/${walletAddress}${chainParam}`);
  }

  /**
   * Get staking tier configuration
   */
  async getStakingTiers() {
    return this._getCached('staking-tiers', () => this._fetch('/staking/tiers'));
  }

  /**
   * Get token bridge status
   */
  async getBridgeStatus() {
    return this._getCached('bridge-status', () => this._fetch('/bridge/status'));
  }

  /**
   * Setup AI agent collaboration
   */
  async setupAIAgent(userId, walletAddress, strategy, initialCapital = 0) {
    return this._fetch('/ai-agent/setup', {
      method: 'POST',
      body: JSON.stringify({
        userId,
        walletAddress,
        strategy,
        initialCapital
      })
    });
  }

  /**
   * Get AI agent status
   */
  async getAIAgentStatus(userId) {
    return this._fetch(`/ai-agent/${userId}`);
  }

  /**
   * Calculate staking rewards estimate
   */
  calculateStakingRewards(amount, tier, chain = CHAINS.SOLANA) {
    const tierAPY = {
      solana: { Gold: 0.5, Titanium: 0.75, Infinite: 1.0 },
      base: { Gold: 0.45, Titanium: 0.65, Infinite: 0.85 }
    };

    const apy = tierAPY[chain]?.[tier] || 0;
    const dailyRate = apy / 100 / 365;
    
    return {
      daily: amount * dailyRate,
      weekly: amount * dailyRate * 7,
      monthly: amount * dailyRate * 30,
      yearly: amount * (apy / 100),
      apy
    };
  }

  /**
   * Determine staking tier based on amount
   */
  getStakingTier(amount) {
    if (amount >= 1000000000) return STAKING_TIERS.INFINITE;
    if (amount >= 100000000) return STAKING_TIERS.TITANIUM;
    if (amount >= 10000000) return STAKING_TIERS.GOLD;
    return null;
  }

  /**
   * Format large numbers for display
   */
  formatAmount(num) {
    if (num >= 1000000000) return (num / 1000000000).toFixed(2) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(2) + 'K';
    return num.toFixed(2);
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
  }
}

// Export singleton instance
export const defaiService = new DeFAIIntegrationService();
export default defaiService;
