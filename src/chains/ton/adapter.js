/**
 * TON Chain Adapter
 *
 * Implements the ChainAdapter interface for The Open Network (TON).
 * Uses FunC smart contracts and TON Connect for wallet integration.
 *
 * @module chains/ton/adapter
 */

import { TonClient, Address, toNano, fromNano, beginCell, Cell } from '@ton/ton';
import { TonConnectUI } from '@tonconnect/ui';
import { ChainAdapter, STAKING_TIER_THRESHOLDS, getStakingTierForAmount, getApyForTier } from '../types';
import {
  STAKING_OP_CODES,
  JETTON_OP_CODES,
  ESTATE_OP_CODES,
  TRADING_STRATEGY_CODES,
  STAKING_TIER_CODES,
} from './contracts/opcodes';

/**
 * TON token decimals (9 decimals, nanotons)
 */
const DEFAULT_DECIMALS = 9;

/**
 * Gas amount for typical operations (in nanotons)
 */
const DEFAULT_GAS = toNano('0.1');

/**
 * TON Adapter implementing ChainAdapter interface
 *
 * Provides unified access to:
 * - Staking operations via FunC staking contract
 * - Estate management via FunC estate contract
 * - Jetton (token) operations
 */
export class TONAdapter extends ChainAdapter {
  /**
   * Create TON adapter instance
   *
   * @param {import('../types').ChainConfig} config - Chain configuration
   */
  constructor(config) {
    super(config);

    /** @type {TonClient} */
    this.client = new TonClient({
      endpoint: config.rpcUrl,
    });

    /** @type {TonConnectUI|null} */
    this.tonConnect = null;

    /** @type {string|null} */
    this.address = null;

    /** @type {Object} */
    this.contracts = {
      staking: config.contracts?.staking || null,
      jetton: config.contracts?.jetton || null,
      estate: config.contracts?.estate || null,
    };

    /** @type {boolean} */
    this.initialized = false;
  }

  // ============================================
  // Wallet Operations
  // ============================================

  /**
   * Initialize TON Connect
   *
   * @returns {Promise<TonConnectUI>}
   */
  async initializeTonConnect() {
    if (this.tonConnect) {
      return this.tonConnect;
    }

    this.tonConnect = new TonConnectUI({
      manifestUrl: import.meta.env.VITE_TON_MANIFEST_URL || 'https://heir.es/tonconnect-manifest.json',
    });

    // Listen for connection changes
    this.tonConnect.onStatusChange((wallet) => {
      if (wallet) {
        this.address = wallet.account.address;
        this.initialized = true;
      } else {
        this.address = null;
        this.initialized = false;
      }
    });

    return this.tonConnect;
  }

  /**
   * Initialize the adapter with a wallet instance
   *
   * @param {Object} wallet - Wallet object with address
   * @returns {Promise<void>}
   */
  async initializeWithWallet(wallet) {
    if (!wallet || !wallet.address) {
      throw new Error('Invalid wallet: must have address');
    }

    this.address = wallet.address;
    this.initialized = true;

    // Initialize TON Connect if provided
    if (wallet.tonConnect) {
      this.tonConnect = wallet.tonConnect;
    }
  }

  /**
   * Connect wallet for this chain
   *
   * @returns {Promise<import('../types').WalletState>}
   */
  async connectWallet() {
    if (!this.tonConnect) {
      await this.initializeTonConnect();
    }

    // Open TON Connect modal
    await this.tonConnect.openModal();

    return this.getWalletState();
  }

  /**
   * Disconnect wallet
   *
   * @returns {Promise<void>}
   */
  async disconnectWallet() {
    if (this.tonConnect) {
      await this.tonConnect.disconnect();
    }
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
      const stakingAddress = Address.parse(this.contracts.staking);
      const userAddress = Address.parse(address);

      // Call get_stake_info getter
      const result = await this.client.runMethod(stakingAddress, 'get_stake_info', [
        { type: 'slice', cell: beginCell().storeAddress(userAddress).endCell() },
      ]);

      const stakedAmount = result.stack.readBigNumber();
      const pendingRewards = result.stack.readBigNumber();
      const lockEndTime = result.stack.readNumber();
      const tierCode = result.stack.readNumber();

      const stakedAmountNum = Number(fromNano(stakedAmount));
      const tier = this.getTierFromCode(tierCode);
      const apy = getApyForTier(tier);
      const now = Math.floor(Date.now() / 1000);
      const isLocked = lockEndTime > now;

      return {
        stakedAmount: this.formatAmount(stakedAmount, DEFAULT_DECIMALS),
        stakedAmountRaw: stakedAmount.toString(),
        pendingRewards: fromNano(pendingRewards),
        tier,
        apy,
        isLocked,
        lockedUntil: lockEndTime,
        remainingLockTime: this.formatLockTime(lockEndTime),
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
   * @returns {Promise<string>} Transaction BOC
   */
  async stake(amount) {
    this.ensureInitialized();
    this.ensureContract('staking');

    const stakingAddress = Address.parse(this.contracts.staking);
    const amountNano = toNano(amount);

    // Build stake message
    const payload = beginCell()
      .storeUint(STAKING_OP_CODES.STAKE, 32) // op code
      .storeUint(0, 64) // query_id
      .storeCoins(amountNano)
      .endCell();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: stakingAddress.toString(),
          amount: (amountNano + DEFAULT_GAS).toString(),
          payload: payload.toBoc().toString('base64'),
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);
    return result.boc;
  }

  /**
   * Unstake tokens
   *
   * @param {string} amount - Amount to unstake (human readable)
   * @returns {Promise<string>} Transaction BOC
   */
  async unstake(amount) {
    this.ensureInitialized();
    this.ensureContract('staking');

    const stakingAddress = Address.parse(this.contracts.staking);
    const amountNano = toNano(amount);

    const payload = beginCell()
      .storeUint(STAKING_OP_CODES.UNSTAKE, 32)
      .storeUint(0, 64)
      .storeCoins(amountNano)
      .endCell();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: stakingAddress.toString(),
          amount: DEFAULT_GAS.toString(),
          payload: payload.toBoc().toString('base64'),
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);
    return result.boc;
  }

  /**
   * Claim staking rewards
   *
   * @returns {Promise<string>} Transaction BOC
   */
  async claimRewards() {
    this.ensureInitialized();
    this.ensureContract('staking');

    const stakingAddress = Address.parse(this.contracts.staking);

    const payload = beginCell()
      .storeUint(STAKING_OP_CODES.CLAIM_REWARDS, 32)
      .storeUint(0, 64)
      .endCell();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: stakingAddress.toString(),
          amount: DEFAULT_GAS.toString(),
          payload: payload.toBoc().toString('base64'),
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);
    return result.boc;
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
   * Convert tier code to name
   *
   * @private
   * @param {number} tierCode - Tier code
   * @returns {string|null} Tier name
   */
  getTierFromCode(tierCode) {
    const tiers = { 0: null, 1: 'Gold', 2: 'Titanium', 3: 'Infinite' };
    return tiers[tierCode] || null;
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
      const tonBalance = await this.getNativeBalance(address);
      const stakingPosition = await this.getStakingPosition(address);

      // Get jetton balance if configured
      let tokenBalance = '0';
      if (this.contracts.jetton) {
        tokenBalance = await this.getTokenBalance(address);
      }

      const tokenBalanceNum = parseFloat(tokenBalance.replace(/[^0-9.]/g, '')) || 0;
      const stakedNum = parseFloat(stakingPosition.stakedAmount.replace(/[^0-9.]/g, '')) || 0;

      return {
        tokenBalance,
        nftCount: 0, // NFT fetching requires separate implementation
        vestingPositions: 0,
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
   * Get jetton (token) balance
   *
   * @param {string} address - User's wallet address
   * @param {string} [jettonMaster] - Jetton master address (defaults to HEIR)
   * @returns {Promise<string>} Token balance (human readable)
   */
  async getTokenBalance(address, jettonMaster) {
    const jetton = jettonMaster || this.contracts.jetton;

    if (!jetton) {
      return '0';
    }

    try {
      const userAddress = Address.parse(address);
      const jettonAddress = Address.parse(jetton);

      // Get jetton wallet address
      const result = await this.client.runMethod(jettonAddress, 'get_wallet_address', [
        { type: 'slice', cell: beginCell().storeAddress(userAddress).endCell() },
      ]);

      const walletAddress = result.stack.readAddress();

      // Get balance from jetton wallet
      const walletResult = await this.client.runMethod(walletAddress, 'get_wallet_data');
      const balance = walletResult.stack.readBigNumber();

      return this.formatAmount(balance, DEFAULT_DECIMALS);
    } catch (error) {
      console.error('Error fetching jetton balance:', error);
      return '0';
    }
  }

  /**
   * Get native TON balance
   *
   * @param {string} address - User's wallet address
   * @returns {Promise<string>} TON balance (human readable)
   */
  async getNativeBalance(address) {
    try {
      const tonAddress = Address.parse(address);
      const balance = await this.client.getBalance(tonAddress);
      return fromNano(balance);
    } catch (error) {
      console.error('Error fetching TON balance:', error);
      return '0';
    }
  }

  /**
   * Get user's NFTs (placeholder)
   *
   * @param {string} address - User's wallet address
   * @returns {Promise<Array>} Array of NFT objects
   */
  async getNFTs(address) {
    // NFT fetching on TON requires parsing NFT collections
    // This is a placeholder
    return [];
  }

  // ============================================
  // Estate Operations
  // ============================================

  /**
   * Get user's estate
   *
   * @param {number} [estateNumber=0] - Estate number
   * @returns {Promise<Object|null>} Estate data or null
   */
  async getEstate(estateNumber = 0) {
    this.ensureContract('estate');

    try {
      const estateAddress = Address.parse(this.contracts.estate);
      const userAddress = Address.parse(this.address);

      const result = await this.client.runMethod(estateAddress, 'get_estate', [
        { type: 'slice', cell: beginCell().storeAddress(userAddress).endCell() },
        { type: 'int', value: BigInt(estateNumber) },
      ]);

      const exists = result.stack.readBoolean();
      if (!exists) {
        return null;
      }

      const name = result.stack.readString();
      const agent = result.stack.readAddress();
      const strategy = result.stack.readNumber();
      const tradingEnabled = result.stack.readBoolean();
      const isLocked = result.stack.readBoolean();
      const createdAt = result.stack.readNumber();

      return {
        name,
        owner: this.address,
        agent: agent.toString(),
        tradingStrategy: this.getTradingStrategyName(strategy),
        tradingEnabled,
        isLocked,
        createdAt,
      };
    } catch (error) {
      if (error.message?.includes('exit_code')) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Get all estates for user
   *
   * @returns {Promise<Object[]>} Array of estates
   */
  async getAllEstates() {
    const estates = [];
    let estateNumber = 0;

    while (true) {
      const estate = await this.getEstate(estateNumber);
      if (!estate) break;
      estates.push({ ...estate, estateNumber });
      estateNumber++;
    }

    return estates;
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

    const estateAddress = Address.parse(this.contracts.estate);
    const agentAddress = Address.parse(config.agentPublicKey);
    const strategyCode = TRADING_STRATEGY_CODES[config.tradingStrategy] || 0;

    const payload = beginCell()
      .storeUint(ESTATE_OP_CODES.CREATE_ESTATE, 32)
      .storeUint(0, 64)
      .storeStringTail(config.name)
      .storeAddress(agentAddress)
      .storeUint(strategyCode, 8)
      .endCell();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: estateAddress.toString(),
          amount: toNano('0.5').toString(), // Higher gas for complex operation
          payload: payload.toBoc().toString('base64'),
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);

    return {
      signature: result.boc,
      estate: await this.getEstate(0),
    };
  }

  /**
   * Update estate trading strategy
   *
   * @param {number} estateNumber - Estate number
   * @param {string} strategy - New trading strategy
   * @returns {Promise<string>} Transaction BOC
   */
  async updateEstateTradingStrategy(estateNumber, strategy) {
    this.ensureInitialized();
    this.ensureContract('estate');

    const estateAddress = Address.parse(this.contracts.estate);
    const strategyCode = TRADING_STRATEGY_CODES[strategy] || 0;

    const payload = beginCell()
      .storeUint(ESTATE_OP_CODES.UPDATE_STRATEGY, 32)
      .storeUint(0, 64)
      .storeUint(estateNumber, 32)
      .storeUint(strategyCode, 8)
      .endCell();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: estateAddress.toString(),
          amount: DEFAULT_GAS.toString(),
          payload: payload.toBoc().toString('base64'),
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);
    return result.boc;
  }

  /**
   * Deposit tokens to estate vault
   *
   * @param {number} estateNumber - Estate number
   * @param {string} amount - Amount to deposit
   * @param {string} [jettonMaster] - Jetton master (null for TON)
   * @returns {Promise<string>} Transaction BOC
   */
  async depositToVault(estateNumber, amount, jettonMaster = null) {
    this.ensureInitialized();
    this.ensureContract('estate');

    const estateAddress = Address.parse(this.contracts.estate);
    const amountNano = toNano(amount);

    const payload = beginCell()
      .storeUint(ESTATE_OP_CODES.DEPOSIT, 32)
      .storeUint(0, 64)
      .storeUint(estateNumber, 32)
      .storeCoins(amountNano)
      .storeAddress(jettonMaster ? Address.parse(jettonMaster) : null)
      .endCell();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: estateAddress.toString(),
          amount: (amountNano + DEFAULT_GAS).toString(),
          payload: payload.toBoc().toString('base64'),
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);
    return result.boc;
  }

  /**
   * Withdraw tokens from estate vault
   *
   * @param {number} estateNumber - Estate number
   * @param {string} amount - Amount to withdraw
   * @param {string} [jettonMaster] - Jetton master (null for TON)
   * @returns {Promise<string>} Transaction BOC
   */
  async withdrawFromVault(estateNumber, amount, jettonMaster = null) {
    this.ensureInitialized();
    this.ensureContract('estate');

    const estateAddress = Address.parse(this.contracts.estate);
    const amountNano = toNano(amount);

    const payload = beginCell()
      .storeUint(ESTATE_OP_CODES.WITHDRAW, 32)
      .storeUint(0, 64)
      .storeUint(estateNumber, 32)
      .storeCoins(amountNano)
      .storeAddress(jettonMaster ? Address.parse(jettonMaster) : null)
      .endCell();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: estateAddress.toString(),
          amount: DEFAULT_GAS.toString(),
          payload: payload.toBoc().toString('base64'),
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);
    return result.boc;
  }

  /**
   * Get estate vault balances
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<Object[]>} Array of token balances
   */
  async getVaultBalances(estateNumber) {
    this.ensureContract('estate');

    const balances = [];

    try {
      const estateAddress = Address.parse(this.contracts.estate);
      const userAddress = Address.parse(this.address);

      const result = await this.client.runMethod(estateAddress, 'get_vault_balance', [
        { type: 'slice', cell: beginCell().storeAddress(userAddress).endCell() },
        { type: 'int', value: BigInt(estateNumber) },
      ]);

      const tonBalance = result.stack.readBigNumber();

      if (tonBalance > 0n) {
        balances.push({
          token: 'native',
          symbol: 'TON',
          amount: fromNano(tonBalance),
          decimals: 9,
        });
      }
    } catch (error) {
      console.error('Error fetching vault balances:', error);
    }

    return balances;
  }

  /**
   * Get trading strategy name from code
   *
   * @private
   * @param {number} code - Strategy code
   * @returns {string} Strategy name
   */
  getTradingStrategyName(code) {
    const strategies = { 0: 'Conservative', 1: 'Balanced', 2: 'Aggressive' };
    return strategies[code] || 'Conservative';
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
        description: 'Low risk, steady returns.',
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
   * @param {number} estateNumber - Estate number
   * @param {Object} rwaParams - RWA parameters
   * @returns {Promise<string>} Transaction BOC
   */
  async createRWA(estateNumber, rwaParams) {
    this.ensureInitialized();
    this.ensureContract('estate');

    const estateAddress = Address.parse(this.contracts.estate);

    const payload = beginCell()
      .storeUint(ESTATE_OP_CODES.CREATE_RWA, 32)
      .storeUint(0, 64)
      .storeUint(estateNumber, 32)
      .storeStringTail(rwaParams.rwaType)
      .storeStringTail(rwaParams.name)
      .storeStringTail(rwaParams.description)
      .storeStringTail(rwaParams.value)
      .storeStringTail(rwaParams.metadataUri || '')
      .endCell();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: estateAddress.toString(),
          amount: toNano('0.3').toString(),
          payload: payload.toBoc().toString('base64'),
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);
    return result.boc;
  }

  /**
   * Delete an RWA from an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {number} rwaNumber - RWA number
   * @returns {Promise<string>} Transaction BOC
   */
  async deleteRWA(estateNumber, rwaNumber) {
    this.ensureInitialized();
    this.ensureContract('estate');

    const estateAddress = Address.parse(this.contracts.estate);

    const payload = beginCell()
      .storeUint(ESTATE_OP_CODES.DELETE_RWA, 32)
      .storeUint(0, 64)
      .storeUint(estateNumber, 32)
      .storeUint(rwaNumber, 32)
      .endCell();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: estateAddress.toString(),
          amount: DEFAULT_GAS.toString(),
          payload: payload.toBoc().toString('base64'),
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);
    return result.boc;
  }

  /**
   * Get all RWAs for an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {Object} [options] - Query options
   * @returns {Promise<Object[]>} Array of RWAs
   */
  async getEstateRWAs(estateNumber, options = {}) {
    this.ensureContract('estate');

    const rwas = [];

    try {
      const estateAddress = Address.parse(this.contracts.estate);
      const userAddress = Address.parse(this.address);

      // Get RWA count
      const countResult = await this.client.runMethod(estateAddress, 'get_rwa_count', [
        { type: 'slice', cell: beginCell().storeAddress(userAddress).endCell() },
        { type: 'int', value: BigInt(estateNumber) },
      ]);

      const count = countResult.stack.readNumber();

      for (let i = 0; i < count; i++) {
        try {
          const rwaResult = await this.client.runMethod(estateAddress, 'get_rwa', [
            { type: 'slice', cell: beginCell().storeAddress(userAddress).endCell() },
            { type: 'int', value: BigInt(estateNumber) },
            { type: 'int', value: BigInt(i) },
          ]);

          const isActive = rwaResult.stack.readBoolean();

          if (options.activeOnly === false || isActive) {
            rwas.push({
              rwaNumber: i,
              rwaType: rwaResult.stack.readString(),
              name: rwaResult.stack.readString(),
              description: rwaResult.stack.readString(),
              value: rwaResult.stack.readString(),
              metadataUri: rwaResult.stack.readString(),
              createdAt: rwaResult.stack.readNumber(),
              isActive,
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
   * @returns {Promise<string>} Transaction BOC
   */
  async sendTransaction(tx) {
    this.ensureInitialized();

    const transaction = {
      validUntil: Math.floor(Date.now() / 1000) + 60,
      messages: [
        {
          address: tx.to,
          amount: tx.value || DEFAULT_GAS.toString(),
          payload: tx.data,
        },
      ],
    };

    const result = await this.tonConnect.sendTransaction(transaction);
    return result.boc;
  }

  /**
   * Wait for transaction confirmation
   *
   * @param {string} boc - Transaction BOC
   * @param {number} [timeout=60000] - Timeout in milliseconds
   * @returns {Promise<import('../types').TransactionResult>}
   */
  async waitForConfirmation(boc, timeout = 60000) {
    // TON transactions are confirmed quickly
    // In production, you would parse the BOC and track the transaction
    return {
      hash: boc,
      status: 'confirmed',
    };
  }

  /**
   * Get block explorer URL for a transaction
   *
   * @param {string} txHash - Transaction hash or BOC
   * @returns {string} Explorer URL
   */
  getExplorerUrl(txHash) {
    return `${this.config.explorerUrl}/transaction/${txHash}`;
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
   * @param {number} [decimals=9] - Token decimals
   * @returns {string} Formatted amount
   */
  formatAmount(amount, decimals = DEFAULT_DECIMALS) {
    const num = Number(amount) / Math.pow(10, decimals);

    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return num.toFixed(2);
  }

  /**
   * Parse an amount from human readable to raw units
   *
   * @param {string} amount - Human readable amount
   * @param {number} [decimals=9] - Token decimals
   * @returns {bigint} Raw amount
   */
  parseAmount(amount, decimals = DEFAULT_DECIMALS) {
    return toNano(amount);
  }

  /**
   * Get the TON client instance
   *
   * @returns {TonClient}
   */
  getClient() {
    return this.client;
  }

  /**
   * Get the TON Connect instance
   *
   * @returns {TonConnectUI|null}
   */
  getTonConnect() {
    return this.tonConnect;
  }

  /**
   * Check if this is testnet
   *
   * @returns {boolean}
   */
  isTestnet() {
    return this.config.id.includes('testnet');
  }
}

// Export as named and default
export default TONAdapter;
