/**
 * DeFi Bridge Adapter for HEIR.ES
 * Provides unified interface for Solana and EVM DeFi operations
 * Bridges DEFAI programs with multi-chain estate management
 */

import { Connection, PublicKey } from '@solana/web3.js';
import { AnchorProvider, BN } from '@coral-xyz/anchor';
import { ethers } from 'ethers';
import { createEstateStaking } from './estate-staking.js';
import { createBeneficiaryVesting } from './beneficiary-vesting.js';
import { vault } from './vault.js';
import { analytics } from './analytics.js';

// Supported blockchain networks
const SUPPORTED_NETWORKS = {
  // Solana
  SOLANA_MAINNET: {
    type: 'solana',
    rpcUrl: 'https://api.mainnet-beta.solana.com',
    chainId: 'solana-mainnet',
    name: 'Solana Mainnet',
    defaiSupported: true
  },
  SOLANA_DEVNET: {
    type: 'solana',
    rpcUrl: 'https://api.devnet.solana.com',
    chainId: 'solana-devnet',
    name: 'Solana Devnet',
    defaiSupported: true
  },
  
  // EVM Networks
  ETHEREUM: {
    type: 'evm',
    rpcUrl: 'https://mainnet.infura.io/v3/',
    chainId: 1,
    name: 'Ethereum',
    defaiSupported: false // Will be supported after porting
  },
  POLYGON: {
    type: 'evm',
    rpcUrl: 'https://polygon-rpc.com',
    chainId: 137,
    name: 'Polygon',
    defaiSupported: false
  },
  BASE: {
    type: 'evm',
    rpcUrl: 'https://mainnet.base.org',
    chainId: 8453,
    name: 'Base',
    defaiSupported: false
  },
  AVALANCHE: {
    type: 'evm',
    rpcUrl: 'https://api.avax.network/ext/bc/C/rpc',
    chainId: 43114,
    name: 'Avalanche',
    defaiSupported: false
  }
};

/**
 * Unified DeFi Bridge Adapter
 * Manages cross-chain DeFi operations for estates
 */
export class DeFiBridgeAdapter {
  constructor() {
    this.connections = new Map();
    this.providers = new Map();
    this.services = new Map();
    
    // Initialize default connections
    this._initializeConnections();
  }

  /**
   * Initialize blockchain connections
   */
  async _initializeConnections() {
    try {
      // Initialize Solana connections
      for (const [networkKey, config] of Object.entries(SUPPORTED_NETWORKS)) {
        if (config.type === 'solana') {
          const connection = new Connection(config.rpcUrl, 'confirmed');
          this.connections.set(networkKey, connection);
        }
      }
    } catch (error) {
      console.error('Failed to initialize connections:', error);
    }
  }

  /**
   * Setup wallet and provider for a specific network
   * @param {string} network - Network identifier
   * @param {Object} wallet - Wallet instance
   * @returns {Promise<Object>} Provider and service instances
   */
  async setupNetwork(network, wallet) {
    const networkConfig = SUPPORTED_NETWORKS[network];
    if (!networkConfig) {
      throw new Error(`Unsupported network: ${network}`);
    }

    try {
      if (networkConfig.type === 'solana') {
        return await this._setupSolanaNetwork(network, wallet, networkConfig);
      } else if (networkConfig.type === 'evm') {
        return await this._setupEVMNetwork(network, wallet, networkConfig);
      }
    } catch (error) {
      console.error(`Failed to setup network ${network}:`, error);
      throw error;
    }
  }

  /**
   * Setup Solana network with DeFi services
   * @param {string} network - Network key
   * @param {Object} wallet - Solana wallet
   * @param {Object} config - Network configuration
   * @returns {Object} Solana services
   */
  async _setupSolanaNetwork(network, wallet, config) {
    const connection = this.connections.get(network);
    if (!connection) {
      throw new Error(`Connection not found for network: ${network}`);
    }

    // Create Anchor provider
    const provider = new AnchorProvider(connection, wallet, {
      commitment: 'confirmed',
      preflightCommitment: 'confirmed'
    });

    // Initialize DeFi services if supported
    let stakingService = null;
    let vestingService = null;

    if (config.defaiSupported) {
      stakingService = createEstateStaking(connection, wallet, provider);
      vestingService = createBeneficiaryVesting(connection, wallet, provider);
    }

    const networkServices = {
      type: 'solana',
      network,
      connection,
      provider,
      wallet,
      stakingService,
      vestingService,
      defaiSupported: config.defaiSupported
    };

    this.services.set(network, networkServices);
    return networkServices;
  }

  /**
   * Setup EVM network (placeholder for future implementation)
   * @param {string} network - Network key
   * @param {Object} wallet - EVM wallet
   * @param {Object} config - Network configuration
   * @returns {Object} EVM services
   */
  async _setupEVMNetwork(network, wallet, config) {
    // For now, create a basic EVM setup without DeFi services
    const provider = new ethers.JsonRpcProvider(config.rpcUrl);
    
    const networkServices = {
      type: 'evm',
      network,
      provider,
      wallet,
      chainId: config.chainId,
      defaiSupported: config.defaiSupported,
      // Future: EVM-ported staking/vesting contracts
      stakingService: null,
      vestingService: null
    };

    this.services.set(network, networkServices);
    return networkServices;
  }

  /**
   * Get network services for a specific blockchain
   * @param {string} network - Network identifier
   * @returns {Object} Network services
   */
  getNetworkServices(network) {
    const services = this.services.get(network);
    if (!services) {
      throw new Error(`Network ${network} not initialized. Call setupNetwork first.`);
    }
    return services;
  }

  /**
   * Create staking position across supported networks
   * @param {Object} params - Staking parameters
   * @param {string} params.network - Target network
   * @param {BN} params.amount - Amount to stake
   * @param {string} params.estateId - Estate identifier
   * @returns {Object} Cross-chain staking result
   */
  async createCrossChainStaking({ network, amount, estateId }) {
    const services = this.getNetworkServices(network);
    
    if (!services.defaiSupported) {
      throw new Error(`DeFi staking not supported on ${network} yet`);
    }

    if (!services.stakingService) {
      throw new Error(`Staking service not available for ${network}`);
    }

    try {
      const result = await services.stakingService.stakeForEstate({ amount, estateId });
      
      // Track cross-chain analytics
      await analytics.track('cross_chain_staking_created', {
        network,
        amount: amount.toString(),
        estateId,
        transaction: result.transaction
      });

      return {
        ...result,
        network,
        type: services.type
      };

    } catch (error) {
      console.error(`Cross-chain staking failed on ${network}:`, error);
      throw error;
    }
  }

  /**
   * Create vesting schedule across supported networks
   * @param {Object} params - Vesting parameters
   * @param {string} params.network - Target network
   * @param {Array} params.beneficiaries - Beneficiary list
   * @param {BN} params.totalAmount - Total vesting amount
   * @param {string} params.estateId - Estate identifier
   * @returns {Object} Cross-chain vesting result
   */
  async createCrossChainVesting({ network, beneficiaries, totalAmount, estateId }) {
    const services = this.getNetworkServices(network);
    
    if (!services.defaiSupported) {
      throw new Error(`DeFi vesting not supported on ${network} yet`);
    }

    if (!services.vestingService) {
      throw new Error(`Vesting service not available for ${network}`);
    }

    try {
      const result = await services.vestingService.createVestingSchedule({
        beneficiaries,
        totalAmount,
        estateId
      });
      
      // Track cross-chain analytics
      await analytics.track('cross_chain_vesting_created', {
        network,
        totalAmount: totalAmount.toString(),
        beneficiaryCount: beneficiaries.length,
        estateId,
        transaction: result.transaction
      });

      return {
        ...result,
        network,
        type: services.type
      };

    } catch (error) {
      console.error(`Cross-chain vesting failed on ${network}:`, error);
      throw error;
    }
  }

  /**
   * Get estate DeFi overview across all networks
   * @param {string} estateId - Estate identifier
   * @returns {Object} Multi-chain estate DeFi status
   */
  async getEstateDefiOverview(estateId) {
    const overview = {
      estateId,
      networks: {},
      totalStaked: '0',
      totalVesting: '0',
      activeNetworks: []
    };

    const activeNetworks = [];

    for (const [networkKey, services] of this.services.entries()) {
      if (!services.defaiSupported) continue;

      try {
        const networkOverview = {
          network: networkKey,
          type: services.type,
          staking: null,
          vesting: null
        };

        // Get staking info if available
        if (services.stakingService) {
          try {
            networkOverview.staking = await services.stakingService.getEstateStakingOverview(estateId);
            if (networkOverview.staking.hasStake) {
              activeNetworks.push(networkKey);
            }
          } catch (error) {
            console.warn(`Failed to get staking overview for ${networkKey}:`, error.message);
          }
        }

        // Get vesting info if available
        if (services.vestingService) {
          try {
            networkOverview.vesting = await services.vestingService.getEstateVestingOverview(estateId);
            if (networkOverview.vesting.exists) {
              activeNetworks.push(networkKey);
            }
          } catch (error) {
            console.warn(`Failed to get vesting overview for ${networkKey}:`, error.message);
          }
        }

        overview.networks[networkKey] = networkOverview;

      } catch (error) {
        console.error(`Error getting overview for ${networkKey}:`, error);
        overview.networks[networkKey] = {
          network: networkKey,
          type: services.type,
          error: error.message
        };
      }
    }

    overview.activeNetworks = [...new Set(activeNetworks)];
    return overview;
  }

  /**
   * Claim rewards across multiple networks
   * @param {Object} params - Claim parameters
   * @param {string} params.estateId - Estate identifier
   * @param {Array} params.networks - Networks to claim from (optional, defaults to all)
   * @returns {Object} Multi-chain claim results
   */
  async claimRewardsMultiChain({ estateId, networks = null }) {
    const targetNetworks = networks || Array.from(this.services.keys());
    const results = {};

    for (const network of targetNetworks) {
      const services = this.getNetworkServices(network);
      
      if (!services.defaiSupported || !services.stakingService) {
        continue;
      }

      try {
        const result = await services.stakingService.claimEstateRewards(estateId);
        results[network] = {
          success: true,
          ...result,
          network,
          type: services.type
        };
      } catch (error) {
        results[network] = {
          success: false,
          error: error.message,
          network,
          type: services.type
        };
      }
    }

    return {
      estateId,
      claimedNetworks: Object.keys(results).filter(n => results[n].success),
      results
    };
  }

  /**
   * Get supported networks list
   * @returns {Object} Networks configuration
   */
  getSupportedNetworks() {
    return SUPPORTED_NETWORKS;
  }

  /**
   * Check if network supports DeFi features
   * @param {string} network - Network identifier
   * @returns {boolean} DeFi support status
   */
  isDefiSupported(network) {
    const config = SUPPORTED_NETWORKS[network];
    return config ? config.defaiSupported : false;
  }

  /**
   * Prepare for EVM porting - analyze requirements
   * @returns {Object} EVM porting analysis
   */
  analyzeEVMPortingRequirements() {
    return {
      solanaPrograms: {
        staking: {
          programId: 'DpAeweyqvHt7iuufYGoJC7oJXbpBNFgeDWCh2jKfwyWd',
          features: [
            'Tiered APY staking (Gold/Titanium/Infinite)',
            'Linear reward accrual',
            'Early unstaking penalties',
            '48-hour admin timelock',
            'Escrow-based reward distribution'
          ],
          evmEquivalents: [
            'ERC-20 token staking contract',
            'Time-based reward calculation',
            'Penalty mechanism for early withdrawal',
            'Multisig or timelock admin controls',
            'Reward pool management'
          ]
        },
        conversion: {
          programId: 'FxtwFmgibGqiiSQgpXy34eoDYjbTaXTCsvpvpzX2VReA',
          features: [
            '90-day linear vesting',
            '2-day cliff period',
            'Merkle proof beneficiary verification',
            'Multiple beneficiary support',
            'Pause/resume functionality'
          ],
          evmEquivalents: [
            'TokenVesting contract',
            'Cliff and vesting duration logic',
            'MerkleDistributor pattern',
            'Multi-beneficiary token distribution',
            'Pausable contract functionality'
          ]
        },
        estate: {
          programId: '3WN7Eiq5pCGdoCXJW4jf8NygqPv8FzTvwXZArHtYFKYV',
          features: [
            'Dead mans switch inheritance',
            'Multi-signature support',
            'Real-world asset tracking',
            'Beneficiary management',
            'Emergency controls'
          ],
          evmEquivalents: [
            'Inheritance smart contract',
            'Gnosis Safe or similar multisig',
            'Metadata storage (IPFS)',
            'Beneficiary distribution logic',
            'Emergency pause mechanisms'
          ]
        }
      },
      evmPortingPlan: {
        phase1: [
          'Port core staking logic to Solidity',
          'Implement tiered reward system',
          'Add penalty calculations',
          'Test on testnets'
        ],
        phase2: [
          'Port vesting mechanism',
          'Implement merkle proof system',
          'Add multi-beneficiary support',
          'Integration testing'
        ],
        phase3: [
          'Port estate management features',
          'Add multisig support',
          'Implement dead mans switch',
          'Full system testing'
        ],
        phase4: [
          'Deploy to production networks',
          'Bridge integration',
          'Cross-chain functionality',
          'Security audits'
        ]
      },
      estimatedTimeline: '3-6 months for full EVM port',
      securityConsiderations: [
        'Reentrancy protection required',
        'SafeMath for all calculations',
        'Access control patterns',
        'Emergency pause mechanisms',
        'Comprehensive testing suite'
      ]
    };
  }
}

/**
 * Create DeFi bridge adapter instance
 * @returns {DeFiBridgeAdapter} Bridge adapter instance
 */
export function createDefiBridge() {
  return new DeFiBridgeAdapter();
}

// Export singleton instance for global use
export const defiBridge = createDefiBridge();

// Export types and constants
export {
  SUPPORTED_NETWORKS
};