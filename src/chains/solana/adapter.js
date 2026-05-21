/**
 * Solana Chain Adapter
 *
 * Implements the ChainAdapter interface for Solana blockchain.
 * Integrates all Solana SDKs (staking, swap, estate, RWA, agent keypair)
 * into a unified API for the chain abstraction layer.
 *
 * @module chains/solana/adapter
 */

import { Connection, PublicKey, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import { ChainAdapter, STAKING_TIER_THRESHOLDS, getStakingTierForAmount, getApyForTier } from '../types';
import { StakingSDK } from './sdks/stakingSDK';
import { SwapSDK } from './sdks/swapSDK';
import { EstateTradingSDK, RISK_PORTFOLIOS } from './sdks/estateTradingSDK';
import { RWASDK, RWA_TYPES, RWA_CATEGORIES } from './sdks/rwaSDK';
import { AgentKeypairSDK } from './sdks/agentKeypairSDK';

/**
 * Default token decimals for Solana SPL tokens
 */
const DEFAULT_DECIMALS = 6;

/**
 * HEIR token mint address
 */
const HEIR_MINT = new PublicKey(
  import.meta.env.VITE_HEIR_MINT || 'DefAiyqJJP9U9nB3n8sjXBHpPckXFHBtw7qzPn9tq1m'
);

/**
 * Solana Adapter implementing ChainAdapter interface
 *
 * Provides unified access to:
 * - Staking operations via StakingSDK
 * - Token swaps via SwapSDK
 * - Estate management via EstateTradingSDK
 * - RWA management via RWASDK
 * - AI Agent wallet management via AgentKeypairSDK
 */
export class SolanaAdapter extends ChainAdapter {
  /**
   * Create Solana adapter instance
   *
   * @param {import('../types').ChainConfig} config - Chain configuration
   */
  constructor(config) {
    super(config);

    /** @type {Connection} */
    this.connection = new Connection(config.rpcUrl, {
      commitment: 'confirmed',
      confirmTransactionInitialTimeout: 60000,
    });

    /** @type {Object|null} */
    this.wallet = null;

    /** @type {StakingSDK|null} */
    this.stakingSDK = null;

    /** @type {SwapSDK|null} */
    this.swapSDK = null;

    /** @type {EstateTradingSDK|null} */
    this.estateSDK = null;

    /** @type {RWASDK|null} */
    this.rwaSDK = null;

    /** @type {boolean} */
    this.initialized = false;
  }

  // ============================================
  // Wallet Operations
  // ============================================

  /**
   * Initialize the adapter with a wallet instance
   *
   * @param {Object} wallet - Solana wallet adapter instance
   * @returns {Promise<void>}
   */
  async initializeWithWallet(wallet) {
    if (!wallet || !wallet.publicKey) {
      throw new Error('Invalid wallet: must have publicKey');
    }

    this.wallet = wallet;

    // Initialize all SDKs
    this.stakingSDK = new StakingSDK(this.connection, wallet);
    this.swapSDK = new SwapSDK(this.connection, wallet);
    this.estateSDK = new EstateTradingSDK(this.connection, wallet);
    this.rwaSDK = new RWASDK(this.connection, wallet);

    // Initialize SDKs that require async setup
    await Promise.all([
      this.stakingSDK.initialize(),
      this.estateSDK.initialize(),
      this.rwaSDK.initialize(),
    ]);

    this.initialized = true;
  }

  /**
   * Connect wallet for this chain
   * Note: Actual wallet connection is handled by the wallet adapter
   *
   * @returns {Promise<import('../types').WalletState>}
   */
  async connectWallet() {
    // Wallet connection is typically handled by the wallet adapter provider
    // This method returns the current state
    return this.getWalletState();
  }

  /**
   * Disconnect wallet
   *
   * @returns {Promise<void>}
   */
  async disconnectWallet() {
    if (this.wallet && this.wallet.disconnect) {
      await this.wallet.disconnect();
    }
    this.wallet = null;
    this.stakingSDK = null;
    this.swapSDK = null;
    this.estateSDK = null;
    this.rwaSDK = null;
    this.initialized = false;
  }

  /**
   * Get current wallet state
   *
   * @returns {import('../types').WalletState}
   */
  getWalletState() {
    return {
      address: this.wallet?.publicKey?.toBase58() || null,
      connected: !!this.wallet?.publicKey,
      chainId: this.config.id,
    };
  }

  /**
   * Ensure wallet is connected and SDKs are initialized
   *
   * @private
   * @throws {Error} If not initialized
   */
  ensureInitialized() {
    if (!this.initialized || !this.wallet) {
      throw new Error('Adapter not initialized. Call initializeWithWallet first.');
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
    this.ensureInitialized();

    const pubkey = new PublicKey(address);

    try {
      const userStake = await this.stakingSDK.getUserStake(pubkey);

      if (!userStake) {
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

      const stakedAmountNumber = Number(userStake.stakedAmount) / Math.pow(10, DEFAULT_DECIMALS);
      const pendingRewards = await this.stakingSDK.getPendingRewards(pubkey);
      const lockData = await this.stakingSDK.getStakeLockedData(pubkey);
      const tier = getStakingTierForAmount(stakedAmountNumber);
      const apy = getApyForTier(tier);

      return {
        stakedAmount: this.formatAmount(userStake.stakedAmount, DEFAULT_DECIMALS),
        stakedAmountRaw: userStake.stakedAmount.toString(),
        pendingRewards: pendingRewards.toFixed(6),
        tier,
        apy,
        isLocked: lockData.isLocked,
        lockedUntil: lockData.lockedUntil ? Number(lockData.lockedUntil) : null,
        remainingLockTime: lockData.remainingTimeString || (lockData.isLocked ? 'Locked' : 'Unlocked'),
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
        remainingLockTime: 'Error loading',
      };
    }
  }

  /**
   * Stake tokens
   *
   * @param {string} amount - Amount to stake (human readable)
   * @returns {Promise<string>} Transaction signature
   */
  async stake(amount) {
    this.ensureInitialized();

    const amountNumber = parseFloat(amount);
    if (isNaN(amountNumber) || amountNumber <= 0) {
      throw new Error('Invalid stake amount');
    }

    const signature = await this.stakingSDK.stakeTokens(amountNumber);
    return signature;
  }

  /**
   * Unstake tokens
   *
   * @param {string} amount - Amount to unstake (human readable)
   * @returns {Promise<string>} Transaction signature
   */
  async unstake(amount) {
    this.ensureInitialized();

    const amountNumber = parseFloat(amount);
    if (isNaN(amountNumber) || amountNumber <= 0) {
      throw new Error('Invalid unstake amount');
    }

    const signature = await this.stakingSDK.unstakeTokens(amountNumber);
    return signature;
  }

  /**
   * Claim staking rewards
   *
   * @returns {Promise<string>} Transaction signature
   */
  async claimRewards() {
    this.ensureInitialized();
    const signature = await this.stakingSDK.claimRewards();
    return signature;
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
    this.ensureInitialized();

    const pubkey = new PublicKey(address);

    try {
      // Get HEIR token balance
      const tokenBalance = await this.getTokenBalance(address, HEIR_MINT.toBase58());

      // Get staking position for pending rewards
      const stakingPosition = await this.getStakingPosition(address);

      // Get vesting positions count
      let vestingPositions = 0;
      try {
        const positions = await this.swapSDK.getVestingPositionsV6(pubkey);
        vestingPositions = positions.length;
      } catch {
        // Vesting may not be available
      }

      // Get NFT count
      let nftCount = 0;
      try {
        const nfts = await this.getNFTs(address);
        nftCount = nfts.length;
      } catch {
        // NFT fetch may fail
      }

      // Calculate total value (simplified)
      const tokenBalanceNum = parseFloat(tokenBalance.replace(/[^0-9.]/g, '')) || 0;
      const stakedNum = parseFloat(stakingPosition.stakedAmount.replace(/[^0-9.]/g, '')) || 0;
      const totalValue = this.formatLargeNumber(tokenBalanceNum + stakedNum);

      return {
        tokenBalance,
        nftCount,
        vestingPositions,
        pendingRewards: stakingPosition.pendingRewards,
        totalValue,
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
   * Get token balance for a specific token
   *
   * @param {string} address - User's wallet address
   * @param {string} [tokenAddress] - Token mint address (defaults to HEIR)
   * @returns {Promise<string>} Token balance (human readable)
   */
  async getTokenBalance(address, tokenAddress) {
    const owner = new PublicKey(address);
    const mint = tokenAddress ? new PublicKey(tokenAddress) : HEIR_MINT;

    try {
      // Get all token accounts for this mint
      const tokenAccounts = await this.connection.getParsedTokenAccountsByOwner(owner, {
        mint,
      });

      if (tokenAccounts.value.length === 0) {
        return '0';
      }

      // Sum up all balances
      let totalBalance = 0;
      for (const account of tokenAccounts.value) {
        const balance = account.account.data.parsed.info.tokenAmount.uiAmount;
        totalBalance += balance || 0;
      }

      return this.formatAmount(totalBalance.toString(), 0);
    } catch (error) {
      console.error('Error fetching token balance:', error);
      return '0';
    }
  }

  /**
   * Get native SOL balance
   *
   * @param {string} address - User's wallet address
   * @returns {Promise<string>} SOL balance (human readable)
   */
  async getSolBalance(address) {
    const pubkey = new PublicKey(address);

    try {
      const balance = await this.connection.getBalance(pubkey);
      return (balance / LAMPORTS_PER_SOL).toFixed(4);
    } catch (error) {
      console.error('Error fetching SOL balance:', error);
      return '0';
    }
  }

  /**
   * Get user's NFTs
   *
   * @param {string} address - User's wallet address
   * @returns {Promise<Array>} Array of NFT objects
   */
  async getNFTs(address) {
    const owner = new PublicKey(address);

    try {
      // Get all token accounts
      const tokenAccounts = await this.connection.getParsedTokenAccountsByOwner(owner, {
        programId: TOKEN_PROGRAM_ID,
      });

      const token2022Accounts = await this.connection.getParsedTokenAccountsByOwner(owner, {
        programId: TOKEN_2022_PROGRAM_ID,
      });

      const allAccounts = [...tokenAccounts.value, ...token2022Accounts.value];

      // Filter for NFTs (amount = 1, decimals = 0)
      const nfts = allAccounts.filter((account) => {
        const amount = account.account.data.parsed.info.tokenAmount;
        return amount.uiAmount === 1 && amount.decimals === 0;
      });

      return nfts.map((nft) => ({
        mint: nft.account.data.parsed.info.mint,
        owner: address,
        amount: 1,
      }));
    } catch (error) {
      console.error('Error fetching NFTs:', error);
      return [];
    }
  }

  // ============================================
  // Estate Operations
  // ============================================

  /**
   * Get user's estate
   *
   * @param {number} [estateNumber=0] - Estate number (default 0)
   * @returns {Promise<Object|null>} Estate data or null
   */
  async getEstate(estateNumber = 0) {
    this.ensureInitialized();

    try {
      const estate = await this.estateSDK.getEstate(estateNumber);
      return estate;
    } catch (error) {
      if (error.message?.includes('Account does not exist')) {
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
    this.ensureInitialized();
    return this.estateSDK.getUserEstates();
  }

  /**
   * Create a new estate with AI agent
   *
   * @param {Object} config - Estate configuration
   * @param {string} config.name - Estate name
   * @param {string} config.tradingStrategy - Trading strategy ('Conservative', 'Balanced', 'Aggressive')
   * @param {string} config.agentPublicKey - AI agent's public key
   * @param {Object} [config.multisigConfig] - Optional multisig configuration
   * @param {Object} [config.beneficiaryConfig] - Optional beneficiary configuration
   * @returns {Promise<Object>} Created estate data
   */
  async createEstate(config) {
    this.ensureInitialized();

    const result = await this.estateSDK.createEstate(config);
    return result;
  }

  /**
   * Update estate trading strategy
   *
   * @param {number} estateNumber - Estate number
   * @param {string} strategy - New trading strategy
   * @returns {Promise<string>} Transaction signature
   */
  async updateEstateTradingStrategy(estateNumber, strategy) {
    this.ensureInitialized();
    return this.estateSDK.updateTradingStrategy(estateNumber, strategy);
  }

  /**
   * Deposit tokens to estate vault
   *
   * @param {number} estateNumber - Estate number
   * @param {string} amount - Amount to deposit
   * @param {string} [tokenMint] - Token mint (null for SOL)
   * @returns {Promise<string>} Transaction signature
   */
  async depositToVault(estateNumber, amount, tokenMint = null) {
    this.ensureInitialized();
    return this.estateSDK.depositToEstate(estateNumber, amount, tokenMint);
  }

  /**
   * Withdraw tokens from estate vault
   *
   * @param {number} estateNumber - Estate number
   * @param {string} amount - Amount to withdraw
   * @param {string} [tokenMint] - Token mint (null for SOL)
   * @returns {Promise<string>} Transaction signature
   */
  async withdrawFromVault(estateNumber, amount, tokenMint = null) {
    this.ensureInitialized();
    return this.estateSDK.withdrawFromEstate(estateNumber, amount, tokenMint);
  }

  /**
   * Get estate vault balances
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<Object[]>} Array of token balances
   */
  async getVaultBalances(estateNumber) {
    this.ensureInitialized();
    return this.estateSDK.getEstateTokens(estateNumber);
  }

  /**
   * Get risk portfolio presets
   *
   * @returns {Object} Risk portfolio configurations
   */
  getRiskPortfolios() {
    return RISK_PORTFOLIOS;
  }

  // ============================================
  // RWA Operations
  // ============================================

  /**
   * Create a new RWA in an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {Object} rwaParams - RWA parameters
   * @returns {Promise<string>} Transaction signature
   */
  async createRWA(estateNumber, rwaParams) {
    this.ensureInitialized();
    return this.rwaSDK.createRWA(estateNumber, rwaParams);
  }

  /**
   * Delete an RWA from an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {number} rwaNumber - RWA number
   * @returns {Promise<string>} Transaction signature
   */
  async deleteRWA(estateNumber, rwaNumber) {
    this.ensureInitialized();
    return this.rwaSDK.deleteRWA(estateNumber, rwaNumber);
  }

  /**
   * Get all RWAs for an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {Object} [options] - Query options
   * @returns {Promise<Object[]>} Array of RWAs
   */
  async getEstateRWAs(estateNumber, options = {}) {
    this.ensureInitialized();
    return this.rwaSDK.getEstateRWAs(estateNumber, options);
  }

  /**
   * Get RWA type definitions
   *
   * @returns {Object} RWA types configuration
   */
  getRWATypes() {
    return RWA_TYPES;
  }

  /**
   * Get RWA categories
   *
   * @returns {Object} RWA categories configuration
   */
  getRWACategories() {
    return RWA_CATEGORIES;
  }

  // ============================================
  // AI Agent Operations
  // ============================================

  /**
   * Generate a new AI agent keypair
   *
   * @param {string} password - Password for encryption
   * @param {Object} [options] - Generation options
   * @returns {Promise<Object>} Generated wallet data with mnemonic
   */
  async generateAgentKeypair(password, options = {}) {
    const result = await AgentKeypairSDK.generateWallet(password, options);
    return {
      publicKey: result.wallet.publicKey,
      mnemonic: result.mnemonic,
      encryptedData: result.wallet,
    };
  }

  /**
   * Recover agent keypair from mnemonic
   *
   * @param {string} mnemonic - Recovery phrase
   * @param {string} password - New password for encryption
   * @param {Object} [options] - Recovery options
   * @returns {Promise<Object>} Recovered wallet data
   */
  async recoverAgentFromMnemonic(mnemonic, password, options = {}) {
    return AgentKeypairSDK.recoverFromMnemonic(mnemonic, password, options);
  }

  /**
   * Decrypt agent keypair for signing
   *
   * @param {string} publicKey - Agent's public key
   * @param {string} password - Decryption password
   * @returns {Promise<import('@solana/web3.js').Keypair>} Decrypted keypair
   */
  async decryptAgentKeypair(publicKey, password) {
    return AgentKeypairSDK.decryptKeypair(publicKey, password);
  }

  /**
   * Get stored agent wallets
   *
   * @returns {Object} Map of public keys to wallet data
   */
  getStoredAgentWallets() {
    return AgentKeypairSDK.getAllWallets();
  }

  /**
   * Get agent wallets by estate
   *
   * @param {string} estateId - Estate ID
   * @returns {Object[]} Array of agent wallets
   */
  getAgentWalletsByEstate(estateId) {
    return AgentKeypairSDK.getWalletsByEstate(estateId);
  }

  /**
   * Validate a mnemonic phrase
   *
   * @param {string} mnemonic - Mnemonic to validate
   * @returns {boolean} Whether mnemonic is valid
   */
  validateMnemonic(mnemonic) {
    return AgentKeypairSDK.validateMnemonic(mnemonic);
  }

  /**
   * Generate verification indices for mnemonic backup
   *
   * @param {number} [wordCount=12] - Number of words in mnemonic
   * @param {number} [verifyCount=3] - Number of words to verify
   * @returns {number[]} Indices to verify
   */
  generateVerificationIndices(wordCount = 12, verifyCount = 3) {
    return AgentKeypairSDK.generateVerificationIndices(wordCount, verifyCount);
  }

  /**
   * Verify mnemonic backup
   *
   * @param {string} mnemonic - Full mnemonic
   * @param {number[]} indices - Indices to verify
   * @param {Object} inputs - User inputs for each index
   * @returns {boolean} Whether verification passed
   */
  verifyMnemonicBackup(mnemonic, indices, inputs) {
    return AgentKeypairSDK.verifyMnemonicBackup(mnemonic, indices, inputs);
  }

  // ============================================
  // Swap Operations
  // ============================================

  /**
   * Get vesting positions
   *
   * @param {string} address - User's wallet address
   * @returns {Promise<Object[]>} Array of vesting positions
   */
  async getVestingPositions(address) {
    this.ensureInitialized();
    const pubkey = new PublicKey(address);
    return this.swapSDK.getVestingPositionsV6(pubkey);
  }

  /**
   * Claim vested tokens
   *
   * @param {string} nftMint - Vesting NFT mint address
   * @returns {Promise<string>} Transaction signature
   */
  async claimVestedTokens(nftMint) {
    this.ensureInitialized();
    const mint = new PublicKey(nftMint);
    return this.swapSDK.claimVestedV6(mint);
  }

  /**
   * Purchase with DEFAI (swap)
   *
   * @param {string} amount - Amount to swap
   * @param {string} nftMint - NFT mint address
   * @returns {Promise<string>} Transaction signature
   */
  async purchaseWithDefai(amount, nftMint) {
    this.ensureInitialized();
    const mint = new PublicKey(nftMint);
    return this.swapSDK.purchaseWithNewDefai(parseFloat(amount), mint);
  }

  // ============================================
  // Transaction Operations
  // ============================================

  /**
   * Send a transaction
   *
   * @param {Transaction} tx - Transaction object
   * @returns {Promise<string>} Transaction signature
   */
  async sendTransaction(tx) {
    this.ensureInitialized();

    if (!this.wallet.signTransaction) {
      throw new Error('Wallet does not support transaction signing');
    }

    const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;
    tx.feePayer = this.wallet.publicKey;

    const signedTx = await this.wallet.signTransaction(tx);
    const signature = await this.connection.sendRawTransaction(signedTx.serialize());

    return signature;
  }

  /**
   * Wait for transaction confirmation
   *
   * @param {string} signature - Transaction signature
   * @param {number} [timeout=60000] - Timeout in milliseconds
   * @returns {Promise<import('../types').TransactionResult>}
   */
  async waitForConfirmation(signature, timeout = 60000) {
    try {
      const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash();

      const result = await this.connection.confirmTransaction(
        {
          signature,
          blockhash,
          lastValidBlockHeight,
        },
        'confirmed'
      );

      if (result.value.err) {
        return {
          hash: signature,
          status: 'failed',
          error: JSON.stringify(result.value.err),
        };
      }

      return {
        hash: signature,
        status: 'confirmed',
      };
    } catch (error) {
      return {
        hash: signature,
        status: 'failed',
        error: error.message,
      };
    }
  }

  /**
   * Get block explorer URL for a transaction
   *
   * @param {string} signature - Transaction signature
   * @returns {string} Explorer URL
   */
  getExplorerUrl(signature) {
    const cluster = this.config.id === 'solana-devnet' ? '?cluster=devnet' : '';
    return `${this.config.explorerUrl}/tx/${signature}${cluster}`;
  }

  /**
   * Get block explorer URL for an address
   *
   * @param {string} address - Wallet address
   * @returns {string} Explorer URL
   */
  getAddressExplorerUrl(address) {
    const cluster = this.config.id === 'solana-devnet' ? '?cluster=devnet' : '';
    return `${this.config.explorerUrl}/account/${address}${cluster}`;
  }

  // ============================================
  // Utility Methods
  // ============================================

  /**
   * Format an amount from raw units to human readable
   *
   * @param {string|number|bigint} amount - Raw amount
   * @param {number} [decimals=6] - Token decimals
   * @returns {string} Formatted amount
   */
  formatAmount(amount, decimals = DEFAULT_DECIMALS) {
    const num = typeof amount === 'string' ? parseFloat(amount) : Number(amount);
    const adjusted = decimals > 0 ? num / Math.pow(10, decimals) : num;

    if (adjusted >= 1e9) return (adjusted / 1e9).toFixed(2) + 'B';
    if (adjusted >= 1e6) return (adjusted / 1e6).toFixed(2) + 'M';
    if (adjusted >= 1e3) return (adjusted / 1e3).toFixed(2) + 'K';
    return adjusted.toFixed(2);
  }

  /**
   * Parse an amount from human readable to raw units
   *
   * @param {string} amount - Human readable amount
   * @param {number} [decimals=6] - Token decimals
   * @returns {bigint} Raw amount
   */
  parseAmount(amount, decimals = DEFAULT_DECIMALS) {
    const num = parseFloat(amount);
    if (isNaN(num)) throw new Error('Invalid amount');
    return BigInt(Math.floor(num * Math.pow(10, decimals)));
  }

  /**
   * Get the Solana connection instance
   *
   * @returns {Connection}
   */
  getConnection() {
    return this.connection;
  }

  /**
   * Get the current RPC URL
   *
   * @returns {string}
   */
  getRpcUrl() {
    return this.config.rpcUrl;
  }

  /**
   * Check if connected to devnet
   *
   * @returns {boolean}
   */
  isDevnet() {
    return this.config.id === 'solana-devnet';
  }

  /**
   * Get HEIR token mint address
   *
   * @returns {PublicKey}
   */
  getHeirMint() {
    return HEIR_MINT;
  }

  /**
   * Airdrop SOL (devnet only)
   *
   * @param {string} address - Address to airdrop to
   * @param {number} [amount=1] - Amount of SOL
   * @returns {Promise<string>} Transaction signature
   */
  async requestAirdrop(address, amount = 1) {
    if (!this.isDevnet()) {
      throw new Error('Airdrop only available on devnet');
    }

    const pubkey = new PublicKey(address);
    const signature = await this.connection.requestAirdrop(pubkey, amount * LAMPORTS_PER_SOL);

    await this.waitForConfirmation(signature);
    return signature;
  }
}

// Export as named and default
export default SolanaAdapter;
