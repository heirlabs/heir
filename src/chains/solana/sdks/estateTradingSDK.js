/**
 * Estate Trading SDK for HEIR Platform
 *
 * Ported from defai-monorepo/apps/frontend/src/utils/sdks/estateTradingSDK.ts
 * Handles estate creation, trading configuration, beneficiary management,
 * RWA creation, and vault operations on Solana.
 *
 * @module chains/solana/sdks/estateTradingSDK
 */

import * as anchor from '@coral-xyz/anchor';
import { AnchorProvider, BN, Program } from '@coral-xyz/anchor';
import {
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddress,
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
} from '@solana/spl-token';
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import EstateIDL from '../../../idl/solana/defai_estate.json';
import { sanitizeWallet } from './swapSDK';
import { StakingSDK } from './stakingSDK';

/**
 * Estate program ID - can be overridden via environment variable
 */
export const ESTATE_PROGRAM_ID = new PublicKey(
  import.meta.env.VITE_ESTATE_PROGRAM_ID || 'H6BFx3aTj4WE6uqtPdJ1HK3hJ71Q4mTuSxLUQUYGhBFQ'
);

/** Seeds for PDA derivation */
export const ESTATE_SEED = 'estate';
export const ESTATE_VAULT_SEED = 'estate_vault';

/**
 * @typedef {Object} TradingHours
 * @property {number} startHourUtc - Start hour in UTC (0-23)
 * @property {number} endHourUtc - End hour in UTC (0-23)
 * @property {number} activeDays - Bitmask of active days (1=Sun, 2=Mon, etc.)
 */

/**
 * @typedef {Object} StrategyMix
 * @property {number} cashAndCarryBps - Cash & carry strategy allocation (basis points)
 * @property {number} coveredOptionsBps - Covered options allocation
 * @property {number} liquidityProvisionBps - LP allocation
 * @property {number} optionsTradingBps - Options trading allocation
 * @property {number} lpWithRebalancingBps - LP with rebalancing allocation
 * @property {number} lowLeveragePerpsBps - Low leverage perps allocation
 * @property {number} highLeveragePerpsBps - High leverage perps allocation
 * @property {number} nakedOptionsBps - Naked options allocation
 * @property {number} volatileLpPairsBps - Volatile LP pairs allocation
 * @property {number} arbitrageBps - Arbitrage allocation
 */

/**
 * @typedef {Object} RiskManagementSettings
 * @property {number} maxDrawdownBps - Maximum drawdown in basis points
 * @property {number} maxDailyLossBps - Maximum daily loss in basis points
 * @property {number} maxPositionSizeBps - Maximum position size in basis points
 * @property {number} minLiquidityBuffer - Minimum liquidity buffer
 * @property {StrategyMix} strategyMix - Strategy allocation mix
 * @property {number} maxOpenPositions - Maximum open positions
 * @property {number} positionTimeoutHours - Position timeout in hours
 * @property {boolean} useStopLoss - Whether to use stop loss
 * @property {number} stopLossBps - Stop loss in basis points
 * @property {boolean} useTakeProfit - Whether to use take profit
 * @property {number} takeProfitBps - Take profit in basis points
 * @property {TradingHours} [tradingEnabledHours] - Trading hours restriction
 * @property {number} currentDrawdownBps - Current drawdown in basis points
 * @property {number} dailyLossBps - Daily loss in basis points
 * @property {number} lastRiskReset - Last risk reset timestamp
 */

/**
 * @typedef {Object} TradingStrategy
 * @property {'conservative' | 'balanced' | 'aggressive'} preset - Strategy preset
 * @property {Array<{type: string, allocation: number, params: any}>} strategies - Strategy list
 * @property {RiskManagementSettings} riskSettings - Risk management settings
 */

/**
 * @typedef {Object} CreateBeneficiary
 * @property {string} address - Beneficiary wallet address
 * @property {number} sharePercentage - Share percentage (1-100)
 * @property {boolean} [isAIAgent] - Whether this is an AI agent
 * @property {boolean} [tradingEnabled] - Whether trading is enabled
 * @property {number} [profitSharePercentage] - Profit share for AI agent
 * @property {number} [performanceFee] - Performance fee percentage
 */

/**
 * @typedef {Object} EstateConfig
 * @property {number} inactivityPeriod - Inactivity period in days
 * @property {number} gracePeriod - Grace period in days
 * @property {CreateBeneficiary[]} beneficiaries - List of beneficiaries
 * @property {boolean} tradingEnabled - Whether trading is enabled
 * @property {number} initialDeposit - Initial SOL deposit (in lamports)
 * @property {TradingStrategy} [tradingStrategy] - Trading strategy configuration
 */

/**
 * @typedef {Object} TradingPerformance
 * @property {number} totalValue - Total value
 * @property {number} realizedPnl - Realized PnL
 * @property {number} unrealizedPnl - Unrealized PnL
 * @property {number} dailyPnl - Daily PnL
 * @property {number} weeklyPnl - Weekly PnL
 * @property {number} monthlyPnl - Monthly PnL
 * @property {number} sharpeRatio - Sharpe ratio
 * @property {number} winRate - Win rate percentage
 * @property {number} totalTrades - Total number of trades
 * @property {number} openPositions - Open positions count
 * @property {number} maxDrawdown - Maximum drawdown
 * @property {number} currentDrawdown - Current drawdown
 */

/**
 * @typedef {Object} UserTier
 * @property {number} tier - Tier number (0-3)
 * @property {string} tierName - Tier name (Free/Gold/Titanium/Infinite)
 * @property {number} stakedAmount - Staked amount in HEIR
 * @property {Object} features - Available features for this tier
 */

/**
 * @typedef {Object} RWAData
 * @property {string} estate - Estate PDA address
 * @property {string} rwaType - RWA type
 * @property {string} name - RWA name
 * @property {string} description - RWA description
 * @property {string} value - RWA value
 * @property {string} metadataUri - Metadata URI
 * @property {number} createdAt - Creation timestamp
 * @property {boolean} isActive - Whether RWA is active
 * @property {number} rwaNumber - RWA number within estate
 * @property {string} currentOwner - Current owner address
 */

/**
 * @typedef {Object} CreateRWAParams
 * @property {string} rwaType - RWA type
 * @property {string} name - RWA name
 * @property {string} description - RWA description
 * @property {string} value - RWA value
 * @property {string} [metadataUri] - Metadata URI
 */

/**
 * @typedef {Object} WalletToken
 * @property {string} mint - Token mint address
 * @property {boolean} isNative - Whether this is native SOL
 * @property {PublicKey} [tokenProgramId] - Token program ID
 */

/**
 * Estate Trading SDK
 * Handles estate creation, trading, beneficiaries, and RWAs
 */
export class EstateTradingSDK {
  /**
   * Create a new EstateTradingSDK instance
   *
   * @param {Connection} connection - Solana RPC connection
   * @param {Object} wallet - Wallet interface
   */
  constructor(connection, wallet) {
    if (!connection) {
      throw new Error('Connection is required');
    }
    if (!wallet?.publicKey) {
      throw new Error('Wallet with publicKey is required');
    }

    this.connection = connection;
    this.wallet = wallet;
    this.provider = new AnchorProvider(
      connection,
      sanitizeWallet(wallet),
      { commitment: 'confirmed' }
    );

    this.program = new Program(EstateIDL, ESTATE_PROGRAM_ID, this.provider);
    this.stakingSDK = new StakingSDK(connection, wallet);
  }

  /**
   * Get user's current tier information based on staking
   *
   * @returns {Promise<UserTier>} User tier data
   */
  async getUserTier() {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const userStake = await this.stakingSDK.getUserStake(this.wallet.publicKey);
    const stakedAmount = userStake?.stakedAmount ? Number(userStake.stakedAmount) : 0;

    // Calculate tier based on staked amount
    const GOLD_MIN = 10_000_000 * 1e6;
    const TITANIUM_MIN = 100_000_000 * 1e6;
    const INFINITE_MIN = 1_000_000_000 * 1e6;

    let tier = 0;
    if (stakedAmount >= INFINITE_MIN) {
      tier = 3;
    } else if (stakedAmount >= TITANIUM_MIN) {
      tier = 2;
    } else if (stakedAmount >= GOLD_MIN) {
      tier = 1;
    }

    const tierNames = ['Free', 'Gold', 'Titanium', 'Infinite'];
    const tierFeatures = {
      0: {
        maxEstates: 1,
        maxBeneficiaries: 3,
        maxRWAs: 0,
        tradingEnabled: false,
        availableStrategies: [],
      },
      1: {
        maxEstates: 3,
        maxBeneficiaries: 10,
        maxRWAs: 10,
        tradingEnabled: false,
        availableStrategies: ['conservative'],
      },
      2: {
        maxEstates: 10,
        maxBeneficiaries: 'unlimited',
        maxRWAs: 50,
        tradingEnabled: true,
        availableStrategies: ['conservative', 'balanced'],
      },
      3: {
        maxEstates: 'unlimited',
        maxBeneficiaries: 'unlimited',
        maxRWAs: 'unlimited',
        tradingEnabled: true,
        availableStrategies: ['conservative', 'balanced', 'aggressive', 'custom'],
      },
    };

    return {
      tier,
      tierName: tierNames[tier],
      stakedAmount: stakedAmount / 1e6, // Convert from lamports to HEIR units
      features: tierFeatures[tier],
    };
  }

  /**
   * Check if a feature is available for the user's tier
   *
   * @param {'trading' | 'ai_agents' | 'aggressive_strategy'} feature - Feature to check
   * @returns {Promise<{allowed: boolean, requiredTier: number, userTier: number, message: string}>}
   */
  async checkTierRequirement(feature) {
    const userTier = await this.getUserTier();

    const requirements = {
      trading: { minTier: 2, name: 'Titanium' },
      ai_agents: { minTier: 2, name: 'Titanium' },
      aggressive_strategy: { minTier: 3, name: 'Infinite' },
    };

    const req = requirements[feature];
    const allowed = userTier.tier >= req.minTier;

    return {
      allowed,
      requiredTier: req.minTier,
      userTier: userTier.tier,
      message: allowed
        ? `You have access to ${feature.replace('_', ' ')}`
        : `${feature.replace('_', ' ')} requires ${req.name} tier (${req.minTier}). You are currently ${userTier.tierName} tier (${userTier.tier}).`,
    };
  }

  /**
   * Create a new estate with optional trading configuration
   *
   * @param {EstateConfig} config - Estate configuration
   * @returns {Promise<string>} Transaction signature
   */
  async createEstate(config) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');
    console.log('CREATE ESTATE', { config });

    // Get global counter PDA and current count
    const [globalCounterPda] = PublicKey.findProgramAddressSync(
      [Buffer.from('counter')],
      this.program.programId
    );
    const globalCounterAccount = await this.program.account.globalCounter.fetch(globalCounterPda);
    const currentCount = globalCounterAccount.count;

    // Derive estate PDA
    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        currentCount.toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    // Generate mint keypair
    const estateMint = Keypair.generate();

    try {
      // Create transaction with multiple instructions
      const transaction = new Transaction();

      // Add create estate instruction
      const createEstateIx = await this.program.methods
        .createEstate(
          new BN(config.inactivityPeriod * 86400),
          new BN(config.gracePeriod * 86400),
          Array(32).fill(0)
        )
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
          estateMint: estateMint.publicKey,
          systemProgram: SystemProgram.programId,
          globalCounter: globalCounterPda,
        })
        .instruction();

      transaction.add(createEstateIx);

      // Add update beneficiaries instruction if any beneficiaries
      if (config.beneficiaries.length > 0) {
        const beneficiariesOnChain = config.beneficiaries.map((b) => ({
          address: new PublicKey(b.address),
          emailHash: Array(32).fill(0),
          sharePercentage: b.sharePercentage,
          claimed: false,
          notificationSent: false,
        }));

        const updateBeneficiariesIx = await this.program.methods
          .updateBeneficiaries(beneficiariesOnChain)
          .accounts({
            owner: this.wallet.publicKey,
            estate: estatePda,
          })
          .instruction();

        transaction.add(updateBeneficiariesIx);
      }

      // Handle trading and multisig setup
      if (config.tradingEnabled) {
        // Find the AI agent from beneficiaries
        const aiAgentBeneficiary = config.beneficiaries.find((b) => b.isAIAgent);
        if (!aiAgentBeneficiary) {
          throw new Error('AI agent beneficiary not found but trading is enabled');
        }

        const aiAgentPubkey = new PublicKey(aiAgentBeneficiary.address);

        // Derive multisig PDA
        const [multisigPda] = PublicKey.findProgramAddressSync(
          [Buffer.from('multisig'), this.wallet.publicKey.toBuffer()],
          this.program.programId
        );

        // Check if multisig already exists
        let multisigExists = false;
        try {
          await this.program.account.multisig.fetch(multisigPda);
          multisigExists = true;
          console.log('Multisig already exists:', multisigPda.toString());
        } catch (error) {
          console.log('Multisig does not exist, will create new one');
        }

        // Initialize multisig if it doesn't exist
        if (!multisigExists) {
          const signers = [this.wallet.publicKey, aiAgentPubkey];
          const threshold = 2;

          if (threshold < 1 || threshold > signers.length) {
            throw new Error(`Invalid threshold: ${threshold}. Must be between 1 and ${signers.length}`);
          }

          console.log('Creating multisig with signers:', signers.map((s) => s.toString()));
          console.log('Threshold:', threshold);

          const initMultisigIx = await this.program.methods
            .initializeMultisig(signers, threshold)
            .accounts({
              admin: this.wallet.publicKey,
              multisig: multisigPda,
              systemProgram: SystemProgram.programId,
            })
            .instruction();

          transaction.add(initMultisigIx);
        }

        // Convert strategy preset to enum
        const strategyEnum = this._mapTradingStrategy(config.tradingStrategy?.preset ?? 'balanced');

        // Use profitSharePercentage from AI agent config, human gets the remainder
        const humanTradingShare = 100 - (aiAgentBeneficiary.profitSharePercentage || 20);

        const enableTradingIx = await this.program.methods
          .enableTrading(
            aiAgentPubkey,
            humanTradingShare,
            strategyEnum,
            config.tradingStrategy?.riskSettings?.stopLossBps
              ? Math.round(config.tradingStrategy.riskSettings.stopLossBps / 100)
              : null,
            24 // emergency delay hours
          )
          .accounts({
            owner: this.wallet.publicKey,
            estate: estatePda,
            systemProgram: SystemProgram.programId,
          })
          .instruction();

        transaction.add(enableTradingIx);

        // Attach multisig to estate
        const attachMultisigIx = await this.program.methods
          .attachMultisig()
          .accounts({
            owner: this.wallet.publicKey,
            estate: estatePda,
            multisig: multisigPda,
          })
          .instruction();

        transaction.add(attachMultisigIx);

        // Add risk settings update instruction if trading strategy is configured
        if (config.tradingStrategy?.riskSettings) {
          console.log('Adding risk settings to estate creation transaction');

          const settingsOnChain = this._convertRiskSettingsToOnChain(config.tradingStrategy.riskSettings);

          const updateRiskSettingsIx = await this.program.methods
            .updateRiskSettings(settingsOnChain)
            .accounts({
              owner: this.wallet.publicKey,
              estate: estatePda,
            })
            .instruction();

          transaction.add(updateRiskSettingsIx);
        }

        console.log('Added multisig and trading setup to transaction');
      }

      // Handle initial SOL deposit
      if (config.initialDeposit && config.initialDeposit > 0) {
        const solTransferIx = SystemProgram.transfer({
          fromPubkey: this.wallet.publicKey,
          toPubkey: estatePda,
          lamports: config.initialDeposit,
        });

        transaction.add(solTransferIx);
      }

      if (!this.provider.sendAndConfirm) {
        throw new Error('Provider does not support transaction sending');
      }

      // Send combined transaction
      const txSignature = await this.provider.sendAndConfirm(transaction);

      console.log('Estate created successfully with all configurations applied');
      return txSignature;
    } catch (error) {
      console.error('Estate creation error:', error);
      throw error;
    }
  }

  /**
   * Update beneficiaries for an existing estate
   *
   * @param {number} estateNumber - Estate number
   * @param {CreateBeneficiary[]} beneficiaries - New beneficiaries list
   * @returns {Promise<string>} Transaction signature
   */
  async updateBeneficiaries(estateNumber, beneficiaries) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    // Validate input
    if (beneficiaries.length === 0) {
      throw new Error('At least one beneficiary is required');
    }

    if (beneficiaries.length > 10) {
      throw new Error('Maximum 10 beneficiaries allowed');
    }

    // Validate percentages sum to 100
    const totalPercentage = beneficiaries.reduce((sum, b) => sum + b.sharePercentage, 0);
    if (totalPercentage !== 100) {
      throw new Error(`Beneficiary shares must sum to 100%. Current total: ${totalPercentage}%`);
    }

    // Validate individual percentages
    for (const beneficiary of beneficiaries) {
      if (beneficiary.sharePercentage <= 0 || beneficiary.sharePercentage > 100) {
        throw new Error(`Invalid share percentage: ${beneficiary.sharePercentage}%. Must be between 1 and 100.`);
      }
    }

    // Derive estate PDA
    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      // Convert TypeScript beneficiaries to on-chain format
      const beneficiariesOnChain = beneficiaries.map((b) => ({
        address: new PublicKey(b.address),
        emailHash: Array(32).fill(0),
        sharePercentage: b.sharePercentage,
        claimed: false,
        notificationSent: false,
      }));

      // Call the program method
      const tx = await this.program.methods
        .updateBeneficiaries(beneficiariesOnChain)
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
        })
        .rpc();

      console.log(`Successfully updated ${beneficiaries.length} beneficiaries for estate #${estateNumber}`);

      return tx;
    } catch (error) {
      console.error('Update beneficiaries error:', error);

      // Provide more specific error messages
      if (error.message?.includes('EstateLocked')) {
        throw new Error('Cannot update beneficiaries: Estate is locked');
      } else if (error.message?.includes('EstateClaimable')) {
        throw new Error('Cannot update beneficiaries: Estate is claimable');
      } else if (error.message?.includes('UnauthorizedAccess')) {
        throw new Error('Cannot update beneficiaries: You are not the estate owner');
      } else if (error.message?.includes('TooManyBeneficiaries')) {
        throw new Error('Cannot update beneficiaries: Maximum 10 beneficiaries allowed');
      } else if (error.message?.includes('InvalidBeneficiaryShares')) {
        throw new Error('Cannot update beneficiaries: Shares must sum to exactly 100%');
      }

      throw error;
    }
  }

  /**
   * Enable trading for an existing estate
   *
   * @param {number} estateNumber - Estate number
   * @param {PublicKey} aiAgent - AI agent public key
   * @param {number} humanShare - Human profit share percentage
   * @param {Object} strategy - Trading strategy enum
   * @param {number|null} stopLoss - Stop loss percentage
   * @param {number} emergencyDelay - Emergency delay in hours
   * @returns {Promise<string>} Transaction signature
   */
  async enableTrading(estateNumber, aiAgent, humanShare, strategy, stopLoss, emergencyDelay) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    return await this.program.methods
      .enableTrading(aiAgent, humanShare, strategy, stopLoss, emergencyDelay)
      .accounts({
        owner: this.wallet.publicKey,
        estate: estatePda,
      })
      .rpc();
  }

  /**
   * Update risk management settings for an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {RiskManagementSettings} settings - New risk settings
   * @returns {Promise<string>} Transaction signature
   */
  async updateRiskSettings(estateNumber, settings) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      const settingsOnChain = this._convertRiskSettingsToOnChain(settings);

      const tx = await this.program.methods
        .updateRiskSettings(settingsOnChain)
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
        })
        .rpc();

      console.log(`Successfully updated risk settings for estate #${estateNumber}`);
      return tx;
    } catch (error) {
      console.error('Update risk settings error:', error);

      if (error.message?.includes('InvalidRiskParameter')) {
        throw new Error('Invalid risk parameter - values exceed allowed limits');
      } else if (error.message?.includes('UnauthorizedAccess')) {
        throw new Error('Cannot update risk settings: You are not the estate owner');
      } else if (error.message?.includes('EstateLocked')) {
        throw new Error('Cannot update risk settings: Estate is locked');
      } else if (error.message?.includes('TradingNotEnabled')) {
        throw new Error('Cannot update risk settings: Trading is not enabled for this estate');
      }

      throw error;
    }
  }

  /**
   * Update strategy mix for an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {StrategyMix} strategyMix - New strategy mix
   * @returns {Promise<string>} Transaction signature
   */
  async updateStrategyMix(estateNumber, strategyMix) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      // Validate strategy mix sums to 10000 basis points (100%)
      const total = Object.values(strategyMix).reduce((sum, val) => sum + val, 0);
      if (total !== 10000) {
        throw new Error(`Strategy mix must sum to 10000 basis points (100%). Current total: ${total}`);
      }

      const strategyMixOnChain = this._convertStrategyMixToOnChain(strategyMix);

      const tx = await this.program.methods
        .updateStrategyMix(strategyMixOnChain)
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
        })
        .rpc();

      console.log(`Successfully updated strategy mix for estate #${estateNumber}`);
      return tx;
    } catch (error) {
      console.error('Update strategy mix error:', error);

      if (error.message?.includes('InvalidStrategyMix')) {
        throw new Error('Invalid strategy mix - allocations must sum to 100%');
      } else if (error.message?.includes('UnauthorizedAccess')) {
        throw new Error('Cannot update strategy mix: You are not the estate owner');
      } else if (error.message?.includes('EstateLocked')) {
        throw new Error('Cannot update strategy mix: Estate is locked');
      } else if (error.message?.includes('TradingNotEnabled')) {
        throw new Error('Cannot update strategy mix: Trading is not enabled for this estate');
      }

      throw error;
    }
  }

  /**
   * Get trading performance for an estate
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<TradingPerformance>} Trading performance data
   */
  async getTradingPerformance(estateNumber) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    const [tradingAccountPda] = PublicKey.findProgramAddressSync(
      [Buffer.from('trading_account'), estatePda.toBuffer()],
      this.program.programId
    );

    try {
      const tradingAccount = await this.program.account.tradingAccount.fetch(tradingAccountPda);
      const estate = await this.program.account.estate.fetch(estatePda);

      const totalValue = (Number(estate.totalDeposits) || 0) + (Number(estate.realizedPnl) || 0);

      return {
        totalValue,
        realizedPnl: Number(estate.realizedPnl) || 0,
        unrealizedPnl: Number(tradingAccount.unrealizedPnl) || 0,
        dailyPnl: this._calculateDailyPnL(tradingAccount),
        weeklyPnl: this._calculateWeeklyPnL(tradingAccount),
        monthlyPnl: this._calculateMonthlyPnL(tradingAccount),
        sharpeRatio: Number(tradingAccount.sharpeRatio) || 0,
        winRate: Number(tradingAccount.winRate) || 0,
        totalTrades: Number(tradingAccount.totalTrades) || 0,
        openPositions: Array.isArray(tradingAccount.openPositions) ? tradingAccount.openPositions.length : 0,
        maxDrawdown: Number(tradingAccount.maxDrawdown) || 0,
        currentDrawdown: Number(tradingAccount.currentDrawdown) || 0,
      };
    } catch (error) {
      // Return default data if trading account doesn't exist yet
      return {
        totalValue: 0,
        realizedPnl: 0,
        unrealizedPnl: 0,
        dailyPnl: 0,
        weeklyPnl: 0,
        monthlyPnl: 0,
        sharpeRatio: 0,
        winRate: 0,
        totalTrades: 0,
        openPositions: 0,
        maxDrawdown: 0,
        currentDrawdown: 0,
      };
    }
  }

  /**
   * Pause trading for an estate
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<string>} Transaction signature
   */
  async pauseTrading(estateNumber) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      const estate = await this.program.account.estate.fetch(estatePda);

      if (!estate.tradingEnabled) {
        throw new Error('Trading is already paused for this estate');
      }

      if (estate.isLocked) {
        throw new Error('Cannot pause trading: Estate is locked');
      }

      if (estate.isClaimable) {
        throw new Error('Cannot pause trading: Estate is claimable');
      }

      const tx = await this.program.methods
        .pauseTrading()
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
        })
        .rpc();

      console.log(`Successfully paused trading for estate #${estateNumber}`);
      return tx;
    } catch (error) {
      console.error('Pause trading error:', error);
      throw error;
    }
  }

  /**
   * Resume trading for an estate
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<string>} Transaction signature
   */
  async resumeTrading(estateNumber) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      const estate = await this.program.account.estate.fetch(estatePda);

      if (estate.tradingEnabled) {
        throw new Error('Trading is already active for this estate');
      }

      if (estate.isLocked) {
        throw new Error('Cannot resume trading: Estate is locked');
      }

      if (estate.isClaimable) {
        throw new Error('Cannot resume trading: Estate is claimable');
      }

      if (!estate.aiAgent) {
        throw new Error('Cannot resume trading: AI agent not configured for this estate');
      }

      const tx = await this.program.methods
        .resumeTrading()
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
        })
        .rpc();

      console.log(`Successfully resumed trading for estate #${estateNumber}`);
      return tx;
    } catch (error) {
      console.error('Resume trading error:', error);
      throw error;
    }
  }

  /**
   * Emergency lock an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {string} reason - Lock reason (5-200 chars)
   * @returns {Promise<string>} Transaction signature
   */
  async emergencyLock(estateNumber, reason) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    if (!reason || reason.trim().length < 5) {
      throw new Error('Lock reason must be at least 5 characters long');
    }

    if (reason.length > 200) {
      throw new Error('Lock reason must be no more than 200 characters');
    }

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      const estate = await this.program.account.estate.fetch(estatePda);

      if (estate.isLocked) {
        throw new Error('Estate is already locked');
      }

      if (estate.isClaimable) {
        throw new Error('Cannot lock estate: Estate is claimable');
      }

      const tx = await this.program.methods
        .emergencyLock(reason.trim())
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
        })
        .rpc();

      console.log(`Successfully locked estate #${estateNumber} with reason: ${reason}`);
      return tx;
    } catch (error) {
      console.error('Emergency lock error:', error);
      throw error;
    }
  }

  /**
   * Emergency unlock an estate
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<string>} Transaction signature
   */
  async emergencyUnlock(estateNumber) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      const estate = await this.program.account.estate.fetch(estatePda);

      if (!estate.isLocked) {
        throw new Error('Estate is not currently locked');
      }

      if (estate.isClaimable) {
        throw new Error('Cannot unlock estate: Estate is claimable');
      }

      const tx = await this.program.methods
        .emergencyUnlock()
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
        })
        .rpc();

      console.log(`Successfully unlocked estate #${estateNumber}`);
      return tx;
    } catch (error) {
      console.error('Emergency unlock error:', error);
      throw error;
    }
  }

  /**
   * Check in to reset the estate's inactivity timer
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<string>} Transaction signature
   */
  async checkIn(estateNumber) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('estate'),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      const tx = await this.program.methods
        .checkIn()
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
        })
        .rpc();

      console.log(`Successfully checked in to estate #${estateNumber}`);
      return tx;
    } catch (error) {
      console.error('Check-in error:', error);
      throw error;
    }
  }

  /**
   * Deposit tokens to an estate vault
   *
   * @param {number} estateNumber - Estate number
   * @param {number} amount - Amount to deposit (in token units)
   * @param {WalletToken} token - Token info
   * @returns {Promise<string>} Transaction signature
   */
  async depositToEstate(estateNumber, amount, token) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    try {
      console.log(`Depositing ${amount} of token to estate #${estateNumber}`, { token });

      if (token.isNative) {
        return await this._depositSolToEstate(estateNumber, amount);
      } else {
        return await this._depositSplTokenToEstate(estateNumber, amount, token);
      }
    } catch (error) {
      console.error('Deposit to estate error:', error);
      throw error;
    }
  }

  /**
   * Get token balances from estate vault
   *
   * @param {number} estateNumber - Estate number
   * @param {Connection} [connectionOverride] - Optional connection override
   * @returns {Promise<WalletToken[]>} Token balances
   */
  async getTokensFromEstateVault(estateNumber, connectionOverride) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    try {
      const [estatePda] = PublicKey.findProgramAddressSync(
        [
          Buffer.from('estate'),
          this.wallet.publicKey.toBuffer(),
          new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
        ],
        this.program.programId
      );

      const connection = connectionOverride ?? this.connection;

      // Get all token accounts owned by estate
      const tokenAccounts = await connection.getParsedTokenAccountsByOwner(estatePda, {
        programId: TOKEN_PROGRAM_ID,
      });

      const token2022Accounts = await connection.getParsedTokenAccountsByOwner(estatePda, {
        programId: TOKEN_2022_PROGRAM_ID,
      });

      const allAccounts = [...tokenAccounts.value, ...token2022Accounts.value];

      const tokens = allAccounts.map((acc) => ({
        mint: acc.account.data.parsed.info.mint,
        amount: acc.account.data.parsed.info.tokenAmount.uiAmountString,
        decimals: acc.account.data.parsed.info.tokenAmount.decimals,
        isNative: false,
        tokenProgramId: acc.account.owner,
      }));

      // Add native SOL balance
      const solBalance = await connection.getBalance(estatePda);
      if (solBalance > 0) {
        tokens.push({
          mint: 'So11111111111111111111111111111111111111112',
          amount: (solBalance / LAMPORTS_PER_SOL).toString(),
          decimals: 9,
          isNative: true,
        });
      }

      console.log(`Found ${tokens.length} tokens in estate #${estateNumber} vault`);
      return tokens;
    } catch (error) {
      console.error('Error fetching estate vault tokens:', error);
      throw error;
    }
  }

  /**
   * Create a Real World Asset (RWA) for an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {CreateRWAParams} rwaParams - RWA parameters
   * @returns {Promise<string>} Transaction signature
   */
  async createRWA(estateNumber, rwaParams) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    // Validate input parameters
    if (!rwaParams.rwaType?.trim()) {
      throw new Error('RWA type is required');
    }
    if (!rwaParams.name?.trim()) {
      throw new Error('RWA name is required');
    }
    if (!rwaParams.description?.trim()) {
      throw new Error('RWA description is required');
    }
    if (!rwaParams.value?.trim()) {
      throw new Error('RWA value is required');
    }

    // Derive estate PDA
    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from(ESTATE_SEED),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      // Get current estate data to determine RWA number
      const estate = await this.program.account.estate.fetch(estatePda);

      // Derive RWA PDA
      const [rwaPda] = PublicKey.findProgramAddressSync(
        [Buffer.from('rwa'), estatePda.toBuffer(), new BN(estate.totalRwas).toArrayLike(Buffer, 'le', 4)],
        this.program.programId
      );

      // Call the program method
      const tx = await this.program.methods
        .createRwa(
          rwaParams.rwaType.trim(),
          rwaParams.name.trim(),
          rwaParams.description.trim(),
          rwaParams.value.trim(),
          rwaParams.metadataUri?.trim() || ''
        )
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
          rwa: rwaPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      console.log(`Successfully created RWA "${rwaParams.name}" for estate #${estateNumber}`);
      return tx;
    } catch (error) {
      console.error('Create RWA error:', { error });

      if (error.message?.includes('EstateLocked')) {
        throw new Error('Cannot create RWA: Estate is locked');
      } else if (error.message?.includes('EstateClaimable')) {
        throw new Error('Cannot create RWA: Estate is claimable');
      } else if (error.message?.includes('UnauthorizedAccess')) {
        throw new Error('Cannot create RWA: You are not the estate owner');
      }

      throw error;
    }
  }

  /**
   * Delete (deactivate) an RWA from an estate
   *
   * @param {number} estateNumber - Estate number
   * @param {number} rwaNumber - RWA number
   * @returns {Promise<string>} Transaction signature
   */
  async deleteRWA(estateNumber, rwaNumber) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from(ESTATE_SEED),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    const [rwaPda] = PublicKey.findProgramAddressSync(
      [Buffer.from('rwa'), estatePda.toBuffer(), new BN(rwaNumber).toArrayLike(Buffer, 'le', 4)],
      this.program.programId
    );

    try {
      const rwa = await this.program.account.rwa.fetch(rwaPda);

      if (!rwa.isActive) {
        throw new Error('RWA is already deleted');
      }

      const tx = await this.program.methods
        .deleteRwa()
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
          rwa: rwaPda,
        })
        .rpc();

      console.log(`Successfully deleted RWA #${rwaNumber} from estate #${estateNumber}`);
      return tx;
    } catch (error) {
      console.error('Delete RWA error:', error);
      throw error;
    }
  }

  /**
   * Get all RWAs for an estate
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<RWAData[]>} Array of RWA data
   */
  async getEstateRWAs(estateNumber) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from(ESTATE_SEED),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    try {
      const estate = await this.program.account.estate.fetch(estatePda);
      const totalRwas = estate.totalRwas || 0;

      if (totalRwas === 0) {
        return [];
      }

      const rwaPromises = [];

      for (let i = 0; i < totalRwas; i++) {
        const [rwaPda] = PublicKey.findProgramAddressSync(
          [Buffer.from('rwa'), estatePda.toBuffer(), new BN(i).toArrayLike(Buffer, 'le', 4)],
          this.program.programId
        );

        rwaPromises.push(
          this.program.account.rwa
            .fetch(rwaPda)
            .then((rwa) => ({
              estate: rwa.estate.toString(),
              rwaType: rwa.rwaType,
              name: rwa.name,
              description: rwa.description,
              value: rwa.value,
              metadataUri: rwa.metadataUri,
              createdAt: rwa.createdAt?.toNumber() || 0,
              isActive: rwa.isActive,
              rwaNumber: rwa.rwaNumber,
              currentOwner: rwa.currentOwner.toString(),
            }))
            .catch((error) => {
              console.warn(`Could not fetch RWA #${i}:`, error);
              return null;
            })
        );
      }

      const results = await Promise.all(rwaPromises);
      const rwas = results.filter((r) => r !== null);

      console.log(`Found ${rwas.length} RWAs for estate #${estateNumber}`);
      return rwas;
    } catch (error) {
      console.error('Get estate RWAs error:', error);
      throw error;
    }
  }

  /**
   * Get a specific RWA by number
   *
   * @param {number} estateNumber - Estate number
   * @param {number} rwaNumber - RWA number
   * @returns {Promise<RWAData|null>} RWA data or null
   */
  async getRWA(estateNumber, rwaNumber) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from(ESTATE_SEED),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    const [rwaPda] = PublicKey.findProgramAddressSync(
      [Buffer.from('rwa'), estatePda.toBuffer(), new BN(rwaNumber).toArrayLike(Buffer, 'le', 4)],
      this.program.programId
    );

    try {
      const rwa = await this.program.account.rwa.fetch(rwaPda);

      return {
        estate: rwa.estate.toString(),
        rwaType: rwa.rwaType,
        name: rwa.name,
        description: rwa.description,
        value: rwa.value,
        metadataUri: rwa.metadataUri,
        createdAt: rwa.createdAt?.toNumber() || 0,
        isActive: rwa.isActive,
        rwaNumber: rwa.rwaNumber,
        currentOwner: rwa.currentOwner.toString(),
      };
    } catch (error) {
      console.error('Get RWA error:', error);
      return null;
    }
  }

  /**
   * Derive estate PDA for a given owner and estate number
   *
   * @param {PublicKey} owner - Owner public key
   * @param {number} estateNumber - Estate number
   * @returns {[PublicKey, number]} PDA and bump
   */
  getEstatePDA(owner, estateNumber) {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from(ESTATE_SEED),
        owner.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );
  }

  /**
   * Fetch estate account data
   *
   * @param {number} estateNumber - Estate number
   * @returns {Promise<Object>} Estate account data
   */
  async getEstate(estateNumber) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = this.getEstatePDA(this.wallet.publicKey, estateNumber);
    return await this.program.account.estate.fetch(estatePda);
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  /**
   * Deposit SOL to estate
   * @private
   */
  async _depositSolToEstate(estateNumber, amountInLamports) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from(ESTATE_SEED),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: this.wallet.publicKey,
        toPubkey: estatePda,
        lamports: amountInLamports,
      })
    );

    const signature = await this.provider.sendAndConfirm(transaction);

    console.log(`Successfully deposited ${amountInLamports / LAMPORTS_PER_SOL} SOL to estate ${estateNumber}`);
    return signature;
  }

  /**
   * Deposit SPL token to estate
   * @private
   */
  async _depositSplTokenToEstate(estateNumber, amount, token) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const tokenMint = new PublicKey(token.mint);
    const [estatePda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from(ESTATE_SEED),
        this.wallet.publicKey.toBuffer(),
        new BN(estateNumber).toArrayLike(Buffer, 'le', 8),
      ],
      this.program.programId
    );

    const [estateVault] = PublicKey.findProgramAddressSync(
      [Buffer.from(ESTATE_VAULT_SEED), estatePda.toBuffer(), tokenMint.toBuffer()],
      this.program.programId
    );

    const depositorTokenAccount = await getAssociatedTokenAddress(
      tokenMint,
      this.wallet.publicKey,
      false,
      token.tokenProgramId ?? TOKEN_PROGRAM_ID
    );

    const depositorAtaInfo = await this.connection.getAccountInfo(depositorTokenAccount);
    const vaultInfo = await this.connection.getAccountInfo(estateVault);

    const transaction = new Transaction();

    // Create depositor ATA if needed
    if (!depositorAtaInfo) {
      console.log('Creating Associated Token Account...');
      const createAtaIx = createAssociatedTokenAccountInstruction(
        this.wallet.publicKey,
        depositorTokenAccount,
        this.wallet.publicKey,
        tokenMint,
        token.tokenProgramId ?? TOKEN_PROGRAM_ID
      );
      transaction.add(createAtaIx);
    }

    // Initialize vault if needed
    if (!vaultInfo) {
      console.log('Estate vault does not exist, initializing...');
      const initVaultIx = await this.program.methods
        .initEstateVault()
        .accounts({
          owner: this.wallet.publicKey,
          estate: estatePda,
          estateVault: estateVault,
          tokenMint: tokenMint,
          tokenProgram: token.tokenProgramId ?? TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .instruction();

      transaction.add(initVaultIx);
    }

    // Add deposit instruction
    const depositIx = await this.program.methods
      .depositTokenToEstate(new BN(amount))
      .accounts({
        depositor: this.wallet.publicKey,
        estate: estatePda,
        depositorTokenAccount: depositorTokenAccount,
        estateVault: estateVault,
        tokenMint: tokenMint,
        tokenProgram: token.tokenProgramId ?? TOKEN_PROGRAM_ID,
      })
      .instruction();

    transaction.add(depositIx);

    const signature = await this.provider.sendAndConfirm(transaction);

    console.log(`Successfully deposited ${amount} tokens to estate ${estateNumber}`);
    return signature;
  }

  /**
   * Convert risk settings to on-chain format
   * @private
   */
  _convertRiskSettingsToOnChain(settings) {
    return {
      maxDrawdownBps: settings.maxDrawdownBps,
      maxDailyLossBps: settings.maxDailyLossBps,
      maxPositionSizeBps: settings.maxPositionSizeBps,
      minLiquidityBuffer: new BN(settings.minLiquidityBuffer),
      strategyMix: this._convertStrategyMixToOnChain(settings.strategyMix),
      maxOpenPositions: settings.maxOpenPositions,
      positionTimeoutHours: settings.positionTimeoutHours,
      useStopLoss: settings.useStopLoss,
      stopLossBps: settings.stopLossBps,
      useTakeProfit: settings.useTakeProfit,
      takeProfitBps: settings.takeProfitBps,
      tradingEnabledHours: settings.tradingEnabledHours
        ? {
            startHourUtc: settings.tradingEnabledHours.startHourUtc,
            endHourUtc: settings.tradingEnabledHours.endHourUtc,
            activeDays: settings.tradingEnabledHours.activeDays,
          }
        : null,
      currentDrawdownBps: settings.currentDrawdownBps,
      dailyLossBps: settings.dailyLossBps,
      lastRiskReset: new BN(settings.lastRiskReset),
    };
  }

  /**
   * Convert strategy mix to on-chain format
   * @private
   */
  _convertStrategyMixToOnChain(strategyMix) {
    return {
      cashAndCarryBps: strategyMix.cashAndCarryBps,
      coveredOptionsBps: strategyMix.coveredOptionsBps,
      liquidityProvisionBps: strategyMix.liquidityProvisionBps,
      optionsTradingBps: strategyMix.optionsTradingBps,
      lpWithRebalancingBps: strategyMix.lpWithRebalancingBps,
      lowLeveragePerpsBps: strategyMix.lowLeveragePerpsBps,
      highLeveragePerpsBps: strategyMix.highLeveragePerpsBps,
      nakedOptionsBps: strategyMix.nakedOptionsBps,
      volatileLpPairsBps: strategyMix.volatileLpPairsBps,
      arbitrageBps: strategyMix.arbitrageBps,
    };
  }

  /**
   * Map trading strategy preset to enum
   * @private
   */
  _mapTradingStrategy(preset) {
    switch (preset.toLowerCase()) {
      case 'conservative':
        return { conservative: {} };
      case 'balanced':
        return { balanced: {} };
      case 'aggressive':
        return { aggressive: {} };
      default:
        return { balanced: {} };
    }
  }

  /**
   * Calculate daily PnL
   * @private
   */
  _calculateDailyPnL(tradingAccount) {
    // Implementation would calculate based on recent trades
    return 0;
  }

  /**
   * Calculate weekly PnL
   * @private
   */
  _calculateWeeklyPnL(tradingAccount) {
    // Implementation would calculate based on recent trades
    return 0;
  }

  /**
   * Calculate monthly PnL
   * @private
   */
  _calculateMonthlyPnL(tradingAccount) {
    // Implementation would calculate based on recent trades
    return 0;
  }
}

/**
 * Risk portfolio presets for estate creation
 */
export const RISK_PORTFOLIOS = {
  conservative: {
    strategy: 'conservative',
    riskScore: 0.2,
    allocation: {
      stablecoins: 60,
      bluechip: 30,
      growth: 10,
      highRisk: 0,
    },
    description: 'Low risk, steady returns. Focus on capital preservation.',
    expectedApy: '3-6%',
  },
  balanced: {
    strategy: 'balanced',
    riskScore: 0.5,
    allocation: {
      stablecoins: 30,
      bluechip: 40,
      growth: 25,
      highRisk: 5,
    },
    description: 'Moderate risk, balanced growth. Mix of stability and opportunity.',
    expectedApy: '8-15%',
  },
  aggressive: {
    strategy: 'aggressive',
    riskScore: 0.8,
    allocation: {
      stablecoins: 10,
      bluechip: 20,
      growth: 45,
      highRisk: 25,
    },
    description: 'High risk, high reward. Seeking maximum growth.',
    expectedApy: '20-50%',
  },
};

export default EstateTradingSDK;
