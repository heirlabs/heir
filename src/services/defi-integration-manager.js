/**
 * DeFi Integration Manager for HEIR.ES
 * Central orchestrator for all DeFi operations within estates
 * Manages the integration between estate management and DeFi services
 */

import { defiBridge } from './defi-bridge-adapter.js';
import { vault } from './vault.js';
import { analytics } from './analytics.js';
import { BN } from '@coral-xyz/anchor';
import { FeatureFlags } from '../config/featureFlags.js';

/**
 * DeFi Integration Manager
 * Coordinates DeFi operations across the HEIR.ES platform
 */
export class DefIntegrationManager {
  constructor() {
    this.bridgeAdapter = defiBridge;
    this.activeEstates = new Map();
    this.initialized = false;
  }

  /**
   * Initialize DeFi integration for the platform
   * @param {Object} config - Configuration options
   */
  async initialize(config = {}) {
    // Check if DeFi features are enabled
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      console.warn('DeFi features are disabled. Skipping initialization.');
      this.initialized = false;
      return;
    }

    try {
      // Initialize bridge adapter with default networks
      const defaultNetworks = config.networks || ['SOLANA_MAINNET', 'SOLANA_DEVNET'];
      
      for (const network of defaultNetworks) {
        if (config.wallets && config.wallets[network]) {
          await this.bridgeAdapter.setupNetwork(network, config.wallets[network]);
        }
      }

      this.initialized = true;
      
      await analytics.track('defi_integration_initialized', {
        supportedNetworks: defaultNetworks,
        timestamp: Date.now()
      });

    } catch (error) {
      console.error('DeFi integration initialization failed:', error);
      throw error;
    }
  }

  /**
   * Create a comprehensive DeFi-enabled estate
   * @param {Object} params - Estate creation parameters
   * @param {Object} params.estateConfig - Basic estate configuration
   * @param {Object} params.defiConfig - DeFi-specific configuration
   * @returns {Object} Complete estate creation result
   */
  async createDefiEstate({ estateConfig, defiConfig }) {
    // Check if DeFi features are enabled
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      const message = FeatureFlags.getMessage('DEFI_INTEGRATION');
      throw new Error(message || 'DeFi features are currently disabled');
    }

    if (!this.initialized) {
      throw new Error('DeFi integration not initialized');
    }

    try {
      // 1. Create basic estate through existing vault service
      const estateResult = await vault.createVault({
        ...estateConfig,
        defiEnabled: true
      });

      const estateId = estateResult.id;

      // 2. Setup staking if configured
      let stakingResults = {};
      if (defiConfig.staking && defiConfig.staking.enabled) {
        stakingResults = await this._setupEstateStaking(estateId, defiConfig.staking);
      }

      // 3. Setup vesting if configured
      let vestingResults = {};
      if (defiConfig.vesting && defiConfig.vesting.enabled) {
        vestingResults = await this._setupBeneficiaryVesting(estateId, defiConfig.vesting);
      }

      // 4. Store DeFi configuration
      const defiData = {
        estateId,
        staking: stakingResults,
        vesting: vestingResults,
        networks: defiConfig.networks || ['SOLANA_MAINNET'],
        createdAt: Date.now(),
        status: 'active'
      };

      this.activeEstates.set(estateId, defiData);

      // 5. Track analytics
      await analytics.track('defi_estate_created', {
        estateId,
        stakingEnabled: !!defiConfig.staking?.enabled,
        vestingEnabled: !!defiConfig.vesting?.enabled,
        networks: defiConfig.networks,
        totalValue: defiConfig.staking?.amount || 0
      });

      return {
        success: true,
        estate: estateResult,
        defi: defiData,
        transactions: {
          staking: stakingResults.transaction || null,
          vesting: vestingResults.transaction || null
        }
      };

    } catch (error) {
      console.error('DeFi estate creation failed:', error);
      
      await analytics.track('defi_estate_creation_failed', {
        estateConfig: estateConfig?.name || 'unknown',
        error: error.message
      });

      throw error;
    }
  }

  /**
   * Get comprehensive DeFi status for an estate
   * @param {string} estateId - Estate identifier
   * @returns {Object} Complete DeFi status
   */
  async getEstateDefiStatus(estateId) {
    try {
      // Get cached data
      const cachedData = this.activeEstates.get(estateId);
      
      // Get live status from bridge adapter
      const liveStatus = await this.bridgeAdapter.getEstateDefiOverview(estateId);

      return {
        estateId,
        cached: cachedData || null,
        live: liveStatus,
        summary: {
          hasStaking: liveStatus.activeNetworks.length > 0,
          hasVesting: Object.values(liveStatus.networks).some(n => n.vesting?.exists),
          activeNetworks: liveStatus.activeNetworks,
          totalNetworks: Object.keys(liveStatus.networks).length
        }
      };

    } catch (error) {
      console.error(`Failed to get DeFi status for estate ${estateId}:`, error);
      throw error;
    }
  }

  /**
   * Execute cross-chain reward claiming for an estate
   * @param {string} estateId - Estate identifier
   * @param {Array} networks - Networks to claim from (optional)
   * @returns {Object} Claim results
   */
  async claimEstateRewards(estateId, networks = null) {
    // Check if DeFi features are enabled
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      const message = FeatureFlags.getMessage('DEFI_INTEGRATION');
      throw new Error(message || 'DeFi features are currently disabled');
    }

    try {
      const results = await this.bridgeAdapter.claimRewardsMultiChain({
        estateId,
        networks
      });

      // Update cached data
      if (this.activeEstates.has(estateId)) {
        const estateData = this.activeEstates.get(estateId);
        estateData.lastRewardClaim = Date.now();
        estateData.rewardClaimHistory = estateData.rewardClaimHistory || [];
        estateData.rewardClaimHistory.push({
          timestamp: Date.now(),
          networks: results.claimedNetworks,
          results: results.results
        });
        this.activeEstates.set(estateId, estateData);
      }

      await analytics.track('estate_rewards_claimed_multichain', {
        estateId,
        claimedNetworks: results.claimedNetworks.length,
        totalNetworks: Object.keys(results.results).length
      });

      return results;

    } catch (error) {
      console.error(`Multi-chain reward claiming failed for estate ${estateId}:`, error);
      throw error;
    }
  }

  /**
   * Handle estate inheritance trigger with DeFi considerations
   * @param {string} estateId - Estate identifier
   * @returns {Object} Inheritance trigger result
   */
  async triggerEstateInheritance(estateId) {
    try {
      // 1. Trigger standard inheritance through vault service
      const inheritanceResult = await vault.triggerInheritance(estateId);

      // 2. Handle DeFi-specific inheritance actions
      const defiData = this.activeEstates.get(estateId);
      if (defiData) {
        // Pause any ongoing staking rewards
        if (defiData.staking?.active) {
          // Note: In production, this would pause reward accrual
          defiData.staking.pausedForInheritance = true;
        }

        // Activate vesting schedules
        if (defiData.vesting?.active) {
          defiData.vesting.inheritanceTriggered = true;
          defiData.vesting.inheritanceTriggerTime = Date.now();
        }

        defiData.status = 'inheritance_active';
        this.activeEstates.set(estateId, defiData);
      }

      await analytics.track('estate_inheritance_triggered_with_defi', {
        estateId,
        hasStaking: !!defiData?.staking?.active,
        hasVesting: !!defiData?.vesting?.active,
        inheritanceValue: inheritanceResult.totalValue || 0
      });

      return {
        ...inheritanceResult,
        defiActions: {
          stakingPaused: defiData?.staking?.active || false,
          vestingActivated: defiData?.vesting?.active || false
        }
      };

    } catch (error) {
      console.error(`Estate inheritance trigger failed for ${estateId}:`, error);
      throw error;
    }
  }

  /**
   * Get DeFi integration statistics
   * @returns {Object} Platform DeFi statistics
   */
  async getDefiStatistics() {
    try {
      const stats = {
        totalEstatesWithDefi: this.activeEstates.size,
        activeStakingPositions: 0,
        activeVestingSchedules: 0,
        supportedNetworks: Object.keys(this.bridgeAdapter.getSupportedNetworks()),
        totalValueLocked: '0'
      };

      // Calculate statistics from active estates
      for (const [estateId, data] of this.activeEstates.entries()) {
        if (data.staking?.active) stats.activeStakingPositions++;
        if (data.vesting?.active) stats.activeVestingSchedules++;
      }

      return stats;

    } catch (error) {
      console.error('Failed to get DeFi statistics:', error);
      throw error;
    }
  }

  // Private helper methods

  /**
   * Setup estate staking configuration
   * @private
   */
  async _setupEstateStaking(estateId, stakingConfig) {
    try {
      const amount = new BN(stakingConfig.amount.toString());
      const network = stakingConfig.network || 'SOLANA_MAINNET';

      const result = await this.bridgeAdapter.createCrossChainStaking({
        network,
        amount,
        estateId
      });

      return {
        active: true,
        network,
        amount: amount.toString(),
        tier: result.stakeInfo?.tier,
        expectedAnnualYield: result.stakeInfo?.expectedAnnualYield,
        transaction: result.transaction,
        createdAt: Date.now()
      };

    } catch (error) {
      console.error(`Estate staking setup failed for ${estateId}:`, error);
      throw error;
    }
  }

  /**
   * Setup beneficiary vesting configuration
   * @private
   */
  async _setupBeneficiaryVesting(estateId, vestingConfig) {
    try {
      const totalAmount = new BN(vestingConfig.totalAmount.toString());
      const network = vestingConfig.network || 'SOLANA_MAINNET';

      const result = await this.bridgeAdapter.createCrossChainVesting({
        network,
        beneficiaries: vestingConfig.beneficiaries,
        totalAmount,
        estateId
      });

      return {
        active: true,
        network,
        totalAmount: totalAmount.toString(),
        beneficiaryCount: vestingConfig.beneficiaries.length,
        vestingDuration: vestingConfig.vestingDuration || 90 * 24 * 60 * 60,
        transaction: result.transaction,
        createdAt: Date.now()
      };

    } catch (error) {
      console.error(`Beneficiary vesting setup failed for ${estateId}:`, error);
      throw error;
    }
  }
}

/**
 * Create DeFi integration manager instance
 * @returns {DefIntegrationManager} Manager instance
 */
export function createDefiIntegrationManager() {
  return new DefIntegrationManager();
}

// Export singleton instance for global use
export const defiIntegrationManager = createDefiIntegrationManager();

// Export utilities for frontend integration
export const defiUtils = {
  /**
   * Format staking tier display
   */
  formatStakingTier(tier) {
    const tierNames = {
      'GOLD': { name: 'Gold', apy: '0.5%', color: '#FFD700' },
      'TITANIUM': { name: 'Titanium', apy: '0.75%', color: '#C0C0C0' },
      'INFINITE': { name: 'Infinite', apy: '1.0%', color: '#800080' }
    };
    return tierNames[tier] || { name: 'Unknown', apy: '0%', color: '#666' };
  },

  /**
   * Calculate vesting progress
   */
  calculateVestingProgress(startTime, duration, cliffDuration) {
    const now = Math.floor(Date.now() / 1000);
    const elapsed = now - startTime;
    
    if (elapsed < cliffDuration) {
      return { progress: 0, stage: 'cliff', canClaim: false };
    }
    
    if (elapsed >= duration) {
      return { progress: 100, stage: 'completed', canClaim: true };
    }
    
    const vestingElapsed = elapsed - cliffDuration;
    const actualDuration = duration - cliffDuration;
    const progress = (vestingElapsed / actualDuration) * 100;
    
    return { progress: Math.min(progress, 100), stage: 'vesting', canClaim: true };
  },

  /**
   * Format token amounts with proper decimals
   */
  formatTokenAmount(amount, decimals = 6, symbol = 'DEFAI') {
    const bn = new BN(amount.toString());
    const divisor = new BN(10).pow(new BN(decimals));
    const whole = bn.div(divisor);
    const fraction = bn.mod(divisor);
    
    if (fraction.isZero()) {
      return `${whole.toString()} ${symbol}`;
    }
    
    const fractionStr = fraction.toString().padStart(decimals, '0').replace(/0+$/, '');
    return `${whole.toString()}.${fractionStr} ${symbol}`;
  }
};