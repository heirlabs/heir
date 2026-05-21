/**
 * EVM Chain Adapter
 *
 * Implements the ChainAdapter interface for EVM-compatible blockchains.
 * Supports Ethereum, Base, Polygon, Avalanche, and other EVM chains.
 *
 * Uses Viem for low-level interactions and integrates with Wagmi/WalletConnect
 * for wallet management.
 *
 * @module chains/evm/adapter
 */

import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  formatUnits,
  parseUnits,
  formatEther,
  parseEther,
  getContract,
} from 'viem';
import { mainnet, base, baseSepolia, polygon, avalanche } from 'viem/chains';
import { ChainAdapter, STAKING_TIER_THRESHOLDS, getStakingTierForAmount, getApyForTier } from '../types';
import {
  HEIR_STAKING_ABI,
  HEIR_TOKEN_ABI,
  HEIR_ESTATE_ABI,
  STAKING_TIER_ENUM,
  TRADING_STRATEGY_ENUM,
} from './contracts/abis';

/**
 * Token decimals for EVM chains (standard ERC20)
 */
const DEFAULT_DECIMALS = 18;

/**
 * Chain ID to Viem chain mapping
 */
const VIEM_CHAINS = {
  1: mainnet,
  8453: base,
  84532: baseSepolia,
  137: polygon,
  43114: avalanche,
};

/**
 * EVM Adapter implementing ChainAdapter interface
 *
 * Provides unified access to:
 * - Staking operations via HeirStaking contract
 * - Estate management via HeirEstate contract
 * - Token operations via ERC20 interface
 */
export class EVMAdapter extends ChainAdapter {
  /**
   * Create EVM adapter instance
   *
   * @param {import('../types').ChainConfig} config - Chain configuration
   */
  constructor(config) {
    super(config);

    /** @type {import('viem').Chain} */
    this.viemChain = VIEM_CHAINS[config.chainId] || mainnet;

    /** @type {import('viem').PublicClient} */
    this.publicClient = createPublicClient({
      chain: this.viemChain,
      transport: http(config.rpcUrl),
    });

    /** @type {import('viem').WalletClient|null} */
    this.walletClient = null;

    /** @type {string|null} */
    this.address = null;

    /** @type {Object} */
    this.contracts = {
      staking: config.contracts?.staking || null,
      token: config.contracts?.token || null,
      estate: config.contracts?.estate || null,
    };

    /** @type {boolean} */
    this.initialized = false;
  }

  // ============================================
  // Wallet Operations
  // ============================================

  /**
   * Initialize the adapter with a wallet instance
   *
   * @param {Object} wallet - Wallet object with provider and account
   * @param {Object} wallet.provider - EIP-1193 provider
   * @param {string} wallet.account - Connected account address
   * @returns {Promise<void>}
   */
  async initializeWithWallet(wallet) {
    if (!wallet || !wallet.account) {
      throw new Error('Invalid wallet: must have account');
    }

    this.address = wallet.account;

    // Create wallet client with provider
    if (wallet.provider) {
      this.walletClient = createWalletClient({
        chain: this.viemChain,
        transport: custom(wallet.provider),
        account: wallet.account,
      });
    }

    this.initialized = true;
  }

  /**
   * Connect wallet for this chain
   *
   * @returns {Promise<import('../types').WalletState>}
   */
  async connectWallet() {
    return this.getWalletState();
  }

  /**
   * Disconnect wallet
   *
   * @returns {Promise<void>}
   */
  async disconnectWallet() {
    this.walletClient = null;
    this.address = null;
    this.initialized = false;
  }

  /**
   * Get current wallet state
   *
   * @returns {import('../types').WalletState}
   */
  getWalletState() {
    return {
      address: this.address,
      connected: !!this.address,
      chainId: this.config.id,
    };
  }

  /**
   * Ensure wallet is connected
   *
   * @private
   * @throws {Error} If not initialized
   */
  ensureInitialized() {
    if (!this.initialized || !this.address) {
      throw new Error('Adapter not initialized. Call initializeWithWallet first.');
    }
  }

  /**
   * Ensure contract address is configured
   *
   * @private
   * @param {string} contractName - Contract name
   * @throws {Error} If contract not configured
   */
  ensureContract(contractName) {
    if (!this.contracts[contractName]) {
      throw new Error(`${contractName} contract address not configured for ${this.config.name}`);
    }
  }

  // ============================================
  // Staking Operations
  // ============================================

  /**
   * Get user's staking position
   *
   * @param {string} address - User's wallet address
   * @returns {Promise<import('../types').StakingPosition>}
   */
  async getStakingPosition(address) {
    this.ensureContract('staking');

    try {
      const [stakeInfo, pendingRewards] = await Promise.all([
        this.publicClient.readContract({
          address: this.contracts.staking,
          abi: HEIR_STAKING_ABI,
          functionName: 'getStakeInfo',
          args: [address],
        }),
        this.publicClient.readContract({
          address: this.contracts.staking,
          abi: HEIR_STAKING_ABI,
          functionName: 'pendingRewards',
          args: [address],
        }),
      ]);

      const stakedAmountNum = Number(formatUnits(stakeInfo.amount, DEFAULT_DECIMALS));
      const tier = this.getTierFromEnum(Number(stakeInfo.tier));
      const apy = getApyForTier(tier);
      const now = Math.floor(Date.now() / 1000);
      const isLocked = Number(stakeInfo.lockEndTime) > now;

      return {
        stakedAmount: this.formatAmount(stakeInfo.amount, DEFAULT_DECIMALS),
        stakedAmountRaw: stakeInfo.amount.toString(),
        pendingRewards: formatUnits(pendingRewards, DEFAULT_DECIMALS),
        tier,
        apy,
        isLocked,
        lockedUntil: Number(stakeInfo.lockEndTime),
        remainingLockTime: this.formatLockTime(Number(stakeInfo.lockEndTime)),
      };
    } catch (error) {
      console.error('Error fetching staking position:', error);
      return {
        stakedAmount: '0',
        stakedAmountRaw: '0',
        pendingRewards: '0',
        tier: null,
        apy: 0,
        isLocked: false,
        lockedUntil: null,
        remainingLockTime: 'No stake',
      };
    }
  }

  /**
   * Stake tokens
   *
   * @param {string} amount - Amount to stake (human readable)
   * @returns {Promise<string>} Transaction hash
   */
  async stake(amount) {
    this.ensureInitialized();
    this.ensureContract('staking');
    this.ensureContract('token');

    const parsedAmount = parseUnits(amount, DEFAULT_DECIMALS);

    // Check allowance
    const allowance = await this.publicClient.readContract({
      address: this.contracts.token,
      abi: HEIR_TOKEN_ABI,
      functionName: 'allowance',
      args: [this.address, this.contracts.staking],
    });

    // Approve if needed
    if (allowance < parsedAmount) {
      const approveTx = await this.walletClient.writeContract({
        address: this.contracts.token,
        abi: HEIR_TOKEN_ABI,
        functionName: 'approve',
        args: [this.contracts.staking, parsedAmount],
      });

      await this.publicClient.waitForTransactionReceipt({ hash: approveTx });
    }

    // Stake
    const stakeTx = await this.walletClient.writeContract({
      address: this.contracts.staking,
      abi: HEIR_STAKING_ABI,
      functionName: 'stake',
      args: [parsedAmount],
    });

    return stakeTx;
  }

  /**
   * Unstake tokens
   *
   * @param {string} amount - Amount to unstake (human readable)
   * @returns {Promise<string>} Transaction hash
   */
  async unstake(amount) {
    this.ensureInitialized();
    this.ensureContract('staking');

    const parsedAmount = parseUnits(amount, DEFAULT_DECIMALS);

    const tx = await this.walletClient.writeContract({
      address: this.contracts.staking,
      abi: HEIR_STAKING_ABI,
      functionName: 'unstake',
      args: [parsedAmount],
    });

    return tx;
  }

  /**
   * Claim staking rewards
   *
   * @returns {Promise<string>} Transaction hash
   */
  async claimRewards() {
    this.ensureInitialized();
    this.ensureContract('staking');

    const tx = await this.walletClient.writeContract({
      address: this.contracts.staking,
      abi: HEIR_STAKING_ABI,
      functionName: 'claimRewards',
      args: [],
    });

    return tx;
  }

  /**
   * Get staking tier configuration
   *
   * @returns {Promise<import('../types').StakingTier[]>}
   */
  async getStakingTiers() {
    return Object.entries(STAKING_TIER_THRESHOLDS).map(([key, tier]) => ({
      name: tier.name,
      minAmount: this.formatLargeNumber(tier.minTokens),
      minAmountRaw: tier.minTokens,
      apy: tier.apyBps / 100,
      apyBps: tier.apyBps,
      color: tier.color,
    }));
  }

  /**
   * Convert tier enum to name
   *
   * @private
   * @param {number} tierEnum - Tier enum value
   * @returns {string|null} Tier name
   */
  getTierFromEnum(tierEnum) {
    const tiers = { 0: null, 1: 'Gold', 2: 'Titanium', 3: 'Infinite' };
    return tiers[tierEnum] || null;
  }

  // ============================================
  // Portfolio Operations
  // ============================================

  /**
   * Get user's portfolio statistics
   *
   * @param {string} address - User's wallet address
   * @returns {Promise<import('../types').PortfolioStats>}
   */
  async getPortfolioStats(address) {
    try {
      const tokenBalance = await this.getTokenBalance(address);
      const stakingPosition = await this.getStakingPosition(address);
      const nfts = await this.getNFTs(address);

      const tokenBalanceNum = parseFloat(tokenBalance.replace(/[^0-9.]/g, '')) || 0;
      const stakedNum = parseFloat(stakingPosition.stakedAmount.replace(/[^0-9.]/g, '')) || 0;

      return {
        tokenBalance,
        nftCount: nfts.length,
        vestingPositions: 0, // EVM doesn't have vesting positions yet
        pendingRewards: stakingPosition.pendingRewards,
        totalValue: this.formatLargeNumber(tokenBalanceNum + stakedNum),
      };
    } catch (error) {
      console.error('Error fetching portfolio stats:', error);
      return {
        tokenBalance: '0',
        nftCount: 0,
        vestingPositions: 0,
        pendingRewards: '0',
        totalValue: '0',
      };
    }
  }

  /**
   * Get token balance
   *
   * @param {string} address - User's wallet address
   * @param {string} [tokenAddress] - Token address (defaults to HEIR)
   * @returns {Promise<string>} Token balance (human readable)
   */
  async getTokenBalance(address, tokenAddress) {
    const token = tokenAddress || this.contracts.token;

    if (!token) {
      return '0';
    }

    try {
      const balance = await this.publicClient.readContract({
        address: token,
        abi: HEIR_TOKEN_ABI,
        functionName: 'balanceOf',
        args: [address],
      });

      return this.formatAmount(balance, DEFAULT_DECIMALS);
    } catch (error) {
      console.error('Error fetching token balance:', error);
      return '0';
    }
  }

  /**
   * Get native token balance (ETH, MATIC, etc.)
   *
   * @param {string} address - User's wallet address
   * @returns {Promise<string>} Native balance (human readable)
   */
  async getNativeBalance(address) {
    try {
      const balance = await this.publicClient.getBalance({ address });
      return formatEther(balance);
    } catch (error) {
      console.error('Error fetching native balance:', error);
      return '0';
    }
  }

  /**
   * Get user's NFTs (placeholder - requires indexer)
   *
   * @param {string} address - User's wallet address
   * @returns {Promise<Array>} Array of NFT objects
   */
  async getNFTs(address) {
    // EVM NFT fetching typically requires an indexer like Alchemy, Moralis, etc.
    // This is a placeholder that returns empty array
    return [];
  }

  // ============================================
  // Estate Operations
  // ============================================

  /**
   * Get user's estate
   *
   * @param {number} [estateNumber=0] - Estate number (unused in EVM, one estate per address)
   * @returns {Promise<Object|null>} Estate data or null
   */
  async getEstate(estateNumber = 0) {
    this.ensureContract('estate');

    try {
      const estate = await this.publicClient.readContract({
        address: this.contracts.estate,
        abi: HEIR_ESTATE_ABI,
        functionName: 'getEstate',
        args: [this.address],
      });

      if (!estate.name || estate.createdAt === 0n) {
        return null;
      }

      return {
        name: estate.name,
        owner: estate.owner,
        agent: estate.agent,
        tradingStrategy: this.getTradingStrategyName(Number(estate.tradingStrategy)),
        tradingEnabled: estate.tradingEnabled,
        isLocked: estate.isLocked,
        createdAt: Number(estate.createdAt),
      };
    } catch (error) {
      if (error.message?.includes('revert')) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Get all estates (EVM has one estate per address)
   *
   * @returns {Promise<Object[]>} Array of estates
   */
  async getAllEstates() {
    const estate = await this.getEstate();
    return estate ? [estate] : [];
  }

  /**
   * Create a new estate
   *
   * @param {Object} config - Estate configuration
   * @returns {Promise<Object>} Created estate data
   */
  async createEstate(config) {
    this.ensureInitialized();
    this.ensureContract('estate');

    const strategyEnum = TRADING_STRATEGY_ENUM[config.tradingStrategy] || 0;

    const tx = await this.walletClient.writeContract({
      address: this.contracts.estate,
      abi: HEIR_ESTATE_ABI,
      functionName: 'createEstate',
      args: [config.name, config.agentPublicKey, strategyEnum],
    });

    await this.publicClient.waitForTransactionReceipt({ hash: tx });

    return {
      signature: tx,
      estate: await this.getEstate(),
    };
  }

  /**
   * Update estate trading strategy
   *
   * @param {number} estateNumber - Estate number (unused in EVM)
   * @param {string} strategy - New trading strategy
   * @returns {Promise<string>} Transaction hash
   */
  async updateEstateTradingStrategy(estateNumber, strategy) {
    this.ensureInitialized();
    this.ensureContract('estate');

    const strategyEnum = TRADING_STRATEGY_ENUM[strategy] || 0;

    const tx = await this.walletClient.writeContract({
      address: this.contracts.estate,
      abi: HEIR_ESTATE_ABI,
      functionName: 'updateTradingStrategy',
      args: [strategyEnum],
    });

    return tx;
  }

  /**
   * Deposit tokens to estate vault
   *
   * @param {number} estateNumber - Estate number (unused in EVM)
   * @param {string} amount - Amount to deposit
   * @param {string} [tokenAddress] - Token address (null for native)
   * @returns {Promise<string>} Transaction hash
   */
  async depositToVault(estateNumber, amount, tokenAddress = null) {
    this.ensureInitialized();
    this.ensureContract('estate');

    if (!tokenAddress) {
      // Deposit native token (ETH/MATIC)
      const tx = await this.walletClient.writeContract({
        address: this.contracts.estate,
        abi: HEIR_ESTATE_ABI,
        functionName: 'depositEthToVault',
        args: [],
        value: parseEther(amount),
      });
      return tx;
    }

    const parsedAmount = parseUnits(amount, DEFAULT_DECIMALS);

    // Check allowance
    const allowance = await this.publicClient.readContract({
      address: tokenAddress,
      abi: HEIR_TOKEN_ABI,
      functionName: 'allowance',
      args: [this.address, this.contracts.estate],
    });

    // Approve if needed
    if (allowance < parsedAmount) {
      const approveTx = await this.walletClient.writeContract({
        address: tokenAddress,
        abi: HEIR_TOKEN_ABI,
        functionName: 'approve',
        args: [this.contracts.estate, parsedAmount],
      });

      await this.publicClient.waitForTransactionReceipt({ hash: approveTx });
    }

    // Deposit
    const tx = await this.walletClient.writeContract({
      address: this.contracts.estate,
      abi: HEIR_ESTATE_ABI,
      functionName: 'depositToVault',
      args: [tokenAddress, parsedAmount],
    });

    return tx;
  }

  /**
   * Withdraw tokens from estate vault
   *
   * @param {number} estateNumber - Estate number (unused in EVM)
   * @param {string} amount - Amount to withdraw
   * @param {string} [tokenAddress] - Token address (null for native)
   * @returns {Promise<string>} Transaction hash
   */
  async withdrawFromVault(estateNumber, amount, tokenAddress = null) {
    this.ensureInitialized();
    this.ensureContract('estate');

    if (!tokenAddress) {
      // Withdraw native token
      const tx = await this.walletClient.writeContract({
        address: this.contracts.estate,
        abi: HEIR_ESTATE_ABI,
        functionName: 'withdrawEthFromVault',
        args: [parseEther(amount)],
      });
      return tx;
    }

    const parsedAmount = parseUnits(amount, DEFAULT_DECIMALS);

    const tx = await this.walletClient.writeContract({
      address: this.contracts.estate,
      abi: HEIR_ESTATE_ABI,
      functionName: 'withdrawFromVault',
      args: [tokenAddress, parsedAmount],
    });

    return tx;
  }

  /**
   * Get estate vault balances
   *
   * @param {number} estateNumber - Estate number (unused in EVM)
   * @returns {Promise<Object[]>} Array of token balances
   */
  async getVaultBalances(estateNumber) {
    this.ensureContract('estate');

    const balances = [];

    // Get native balance
    try {
      const nativeBalance = await this.publicClient.readContract({
        address: this.contracts.estate,
        abi: HEIR_ESTATE_ABI,
        functionName: 'getVaultBalance',
        args: [this.address, '0x0000000000000000000000000000000000000000'],
      });

      if (nativeBalance > 0n) {
        balances.push({
          token: 'native',
          symbol: this.config.currency,
          amount: formatEther(nativeBalance),
          decimals: 18,
        });
      }
    } catch {
      // Ignore errors
    }

    // Get HEIR token balance if configured
    if (this.contracts.token) {
      try {
        const tokenBalance = await this.publicClient.readContract({
          address: this.contracts.estate,
          abi: HEIR_ESTATE_ABI,
          functionName: 'getVaultBalance',
          args: [this.address, this.contracts.token],
        });

        if (tokenBalance > 0n) {
          balances.push({
            token: this.contracts.token,
            symbol: 'HEIR',
            amount: formatUnits(tokenBalance, DEFAULT_DECIMALS),
            decimals: DEFAULT_DECIMALS,
          });
        }
      } catch {
        // Ignore errors
      }
    }

    return balances;
  }

  /**
   * Get trading strategy name from enum
   *
   * @private
   * @param {number} strategyEnum - Strategy enum value
   * @returns {string} Strategy name
   */
  getTradingStrategyName(strategyEnum) {
    const strategies = { 0: 'Conservative', 1: 'Balanced', 2: 'Aggressive' };
    return strategies[strategyEnum] || 'Conservative';
  }

  /**
   * Get risk portfolio presets
   *
   * @returns {Object} Risk portfolio configurations
   */
  getRiskPortfolios() {
    return {
      Conservative: {
        strategy: 'Conservative',
        riskScore: 0.2,
        allocation: { stablecoins: 60, bluechip: 30, growth: 10, highRisk: 0 },
        description: 'Low risk, steady returns. Focus on capital preservation.',
        expectedApy: '3-6%',
      },
      Balanced: {
        strategy: 'Balanced',
        riskScore: 0.5,
        allocation: { stablecoins: 30, bluechip: 40, growth: 25, highRisk: 5 },
        description: 'Moderate risk, balanced growth.',
        expectedApy: '8-15%',
      },
      Aggressive: {
        strategy: 'Aggressive',
        riskScore: 0.8,
        allocation: { stablecoins: 10, bluechip: 20, growth: 45, highRisk: 25 },
        description: 'High risk, high reward.',
        expectedApy: '20-50%',
      },
    };
  }

  // ============================================
  // RWA Operations
  // ============================================

  /**
   * Create a new RWA in an estate
   *
   * @param {number} estateNumber - Estate number (unused in EVM)
   * @param {Object} rwaParams - RWA parameters
   * @returns {Promise<string>} Transaction hash
   */
  async createRWA(estateNumber, rwaParams) {
    this.ensureInitialized();
    this.ensureContract('estate');

    const tx = await this.walletClient.writeContract({
      address: this.contracts.estate,
      abi: HEIR_ESTATE_ABI,
      functionName: 'createRWA',
      args: [
        rwaParams.rwaType,
        rwaParams.name,
        rwaParams.description,
        rwaParams.value,
        rwaParams.metadataUri || '',
      ],
    });

    return tx;
  }

  /**
   * Delete an RWA from an estate
   *
   * @param {number} estateNumber - Estate number (unused in EVM)
   * @param {number} rwaNumber - RWA index
   * @returns {Promise<string>} Transaction hash
   */
  async deleteRWA(estateNumber, rwaNumber) {
    this.ensureInitialized();
    this.ensureContract('estate');

    const tx = await this.walletClient.writeContract({
      address: this.contracts.estate,
      abi: HEIR_ESTATE_ABI,
      functionName: 'deleteRWA',
      args: [rwaNumber],
    });

    return tx;
  }

  /**
   * Get all RWAs for an estate
   *
   * @param {number} estateNumber - Estate number (unused in EVM)
   * @param {Object} [options] - Query options
   * @returns {Promise<Object[]>} Array of RWAs
   */
  async getEstateRWAs(estateNumber, options = {}) {
    this.ensureContract('estate');

    const rwas = [];

    try {
      const count = await this.publicClient.readContract({
        address: this.contracts.estate,
        abi: HEIR_ESTATE_ABI,
        functionName: 'getRWACount',
        args: [this.address],
      });

      for (let i = 0; i < Number(count); i++) {
        try {
          const rwa = await this.publicClient.readContract({
            address: this.contracts.estate,
            abi: HEIR_ESTATE_ABI,
            functionName: 'getRWA',
            args: [this.address, i],
          });

          if (options.activeOnly === false || rwa.isActive) {
            rwas.push({
              rwaNumber: i,
              rwaType: rwa.rwaType,
              name: rwa.name,
              description: rwa.description,
              value: rwa.value,
              metadataUri: rwa.metadataUri,
              createdAt: Number(rwa.createdAt),
              isActive: rwa.isActive,
            });
          }
        } catch {
          // Skip invalid RWAs
        }
      }
    } catch (error) {
      console.error('Error fetching RWAs:', error);
    }

    return rwas;
  }

  // ============================================
  // Transaction Operations
  // ============================================

  /**
   * Send a transaction
   *
   * @param {Object} tx - Transaction object
   * @returns {Promise<string>} Transaction hash
   */
  async sendTransaction(tx) {
    this.ensureInitialized();

    const hash = await this.walletClient.sendTransaction({
      to: tx.to,
      data: tx.data,
      value: tx.value ? BigInt(tx.value) : undefined,
    });

    return hash;
  }

  /**
   * Wait for transaction confirmation
   *
   * @param {string} txHash - Transaction hash
   * @param {number} [timeout=60000] - Timeout in milliseconds
   * @returns {Promise<import('../types').TransactionResult>}
   */
  async waitForConfirmation(txHash, timeout = 60000) {
    try {
      const receipt = await this.publicClient.waitForTransactionReceipt({
        hash: txHash,
        timeout,
      });

      return {
        hash: txHash,
        status: receipt.status === 'success' ? 'confirmed' : 'failed',
        error: receipt.status !== 'success' ? 'Transaction reverted' : undefined,
      };
    } catch (error) {
      return {
        hash: txHash,
        status: 'failed',
        error: error.message,
      };
    }
  }

  /**
   * Get block explorer URL for a transaction
   *
   * @param {string} txHash - Transaction hash
   * @returns {string} Explorer URL
   */
  getExplorerUrl(txHash) {
    return `${this.config.explorerUrl}/tx/${txHash}`;
  }

  /**
   * Get block explorer URL for an address
   *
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
   *
   * @param {string|number|bigint} amount - Raw amount
   * @param {number} [decimals=18] - Token decimals
   * @returns {string} Formatted amount
   */
  formatAmount(amount, decimals = DEFAULT_DECIMALS) {
    const num = Number(formatUnits(BigInt(amount), decimals));

    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return num.toFixed(2);
  }

  /**
   * Parse an amount from human readable to raw units
   *
   * @param {string} amount - Human readable amount
   * @param {number} [decimals=18] - Token decimals
   * @returns {bigint} Raw amount
   */
  parseAmount(amount, decimals = DEFAULT_DECIMALS) {
    return parseUnits(amount, decimals);
  }

  /**
   * Get the public client instance
   *
   * @returns {import('viem').PublicClient}
   */
  getPublicClient() {
    return this.publicClient;
  }

  /**
   * Get the wallet client instance
   *
   * @returns {import('viem').WalletClient|null}
   */
  getWalletClient() {
    return this.walletClient;
  }

  /**
   * Get chain ID
   *
   * @returns {number}
   */
  getChainId() {
    return this.config.chainId;
  }

  /**
   * Check if this is a testnet
   *
   * @returns {boolean}
   */
  isTestnet() {
    return this.config.id.includes('sepolia') || this.config.id.includes('testnet');
  }
}

// Export as named and default
export default EVMAdapter;
