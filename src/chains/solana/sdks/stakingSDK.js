/**
 * Solana Staking SDK
 *
 * Production-grade staking SDK ported from defai-monorepo.
 * Handles HEIR token staking with 3-tier rewards system.
 */

import { AnchorProvider, BN, Program } from '@coral-xyz/anchor';
import {
  createAssociatedTokenAccountInstruction,
  getAccount,
  getAssociatedTokenAddress,
  TOKEN_2022_PROGRAM_ID,
} from '@solana/spl-token';
import { Connection, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import StakingIDL from '../../../idl/solana/defai_staking.json';
import { SwapSDK, sanitizeWallet } from './swapSDK.js';

/**
 * Staking program ID
 * @type {PublicKey}
 */
export const STAKING_PROGRAM_ID = new PublicKey(
  import.meta.env.VITE_STAKING_PROGRAM_ID || '4x2F7kaJ66og63Hq31G1ddtmNV5uJMt8ys8v2Ewtt9CZ'
);

/**
 * Staking tier thresholds (in raw token units with 6 decimals)
 */
export const STAKING_TIERS = {
  GOLD: {
    name: 'Gold',
    minAmount: 10_000_000 * 1e6,  // 10M HEIR
    apyBps: 50,  // 0.5%
  },
  TITANIUM: {
    name: 'Titanium',
    minAmount: 100_000_000 * 1e6,  // 100M HEIR
    apyBps: 75,  // 0.75%
  },
  INFINITE: {
    name: 'Infinite',
    minAmount: 1_000_000_000 * 1e6,  // 1B HEIR
    apyBps: 100,  // 1.0%
  },
};

/**
 * Staking SDK for Solana HEIR token staking
 */
export class StakingSDK {
  /**
   * @param {Connection} connection - Solana connection
   * @param {Object} wallet - Wallet adapter
   */
  constructor(connection, wallet) {
    this.connection = connection;
    this.provider = new AnchorProvider(connection, sanitizeWallet(wallet), {
      commitment: 'confirmed',
    });
    this.wallet = wallet;
    this.program = new Program(StakingIDL, STAKING_PROGRAM_ID, this.provider);
    this.defaiMint = null;
    this.swapSDK = new SwapSDK(connection, wallet);
  }

  /**
   * Get HEIR mint from staking program state
   * @returns {Promise<PublicKey>}
   * @private
   */
  async getDefaiMint() {
    if (this.defaiMint) return this.defaiMint;

    try {
      // Get the NEW HEIR mint from swap program config
      const [configPda] = this.swapSDK.getConfigPDA();
      const config = await this.swapSDK.program.account.config.fetch(configPda);

      if (config && config.newMint) {
        this.defaiMint = new PublicKey(config.newMint);
        return this.defaiMint;
      }
    } catch (error) {
      console.error('Error fetching HEIR mint from swap config:', error);
    }

    // Fallback to environment variable
    const fallbackMint = import.meta.env.VITE_HEIR_MINT || 'DefAiyqJJP9U9nB3n8sjXBHpPckXFHBtw7qzPn9tq1m';
    this.defaiMint = new PublicKey(fallbackMint);
    return this.defaiMint;
  }

  // ============================================
  // PDA Derivations
  // ============================================

  /**
   * Get program state PDA
   * @returns {[PublicKey, number]}
   */
  getProgramStatePDA() {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('program-state')],
      this.program.programId
    );
  }

  /**
   * Get stake vault PDA
   * @param {PublicKey} programStatePubkey - Program state public key
   * @returns {[PublicKey, number]}
   */
  getStakeVaultPDA(programStatePubkey) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('stake-vault'), programStatePubkey.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get user stake PDA
   * @param {PublicKey} userPubkey - User's public key
   * @returns {[PublicKey, number]}
   */
  getUserStakePDA(userPubkey) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('user-stake'), userPubkey.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get reward escrow PDA
   * @param {PublicKey} programStatePubkey - Program state public key
   * @returns {[PublicKey, number]}
   */
  getRewardEscrowPDA(programStatePubkey) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('reward-escrow'), programStatePubkey.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get escrow vault PDA
   * @param {PublicKey} programStatePubkey - Program state public key
   * @returns {[PublicKey, number]}
   */
  getEscrowVaultPDA(programStatePubkey) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('escrow-vault'), programStatePubkey.toBuffer()],
      this.program.programId
    );
  }

  // ============================================
  // Read Operations
  // ============================================

  /**
   * Fetch program state
   * @returns {Promise<Object|null>}
   */
  async getProgramState() {
    try {
      const [programStatePDA] = this.getProgramStatePDA();
      return await this.program.account.programState.fetch(programStatePDA);
    } catch (error) {
      console.error('Error fetching program state:', error);
      return null;
    }
  }

  /**
   * Fetch user stake
   * @param {PublicKey} userPubkey - User's public key
   * @returns {Promise<Object|null>}
   */
  async getUserStake(userPubkey) {
    try {
      const [userStakePDA] = this.getUserStakePDA(userPubkey);
      return await this.program.account.userStake.fetch(userStakePDA);
    } catch (error) {
      return null;
    }
  }

  /**
   * Fetch reward escrow
   * @returns {Promise<Object>}
   */
  async getRewardEscrow() {
    try {
      const [programStatePDA] = this.getProgramStatePDA();
      const [escrowPDA] = this.getRewardEscrowPDA(programStatePDA);
      return await this.program.account.rewardEscrow.fetch(escrowPDA);
    } catch (error) {
      console.error('Error fetching reward escrow:', error);
      return {
        totalBalance: new BN(0),
        totalDistributed: new BN(0),
        authority: PublicKey.default,
        bump: 0,
      };
    }
  }

  /**
   * Get escrow vault balance
   * @returns {Promise<number>}
   */
  async getEscrowVaultBalance() {
    try {
      const [programStatePDA] = this.getProgramStatePDA();
      const [escrowVaultPDA] = this.getEscrowVaultPDA(programStatePDA);

      const vaultAccount = await getAccount(
        this.connection,
        escrowVaultPDA,
        undefined,
        TOKEN_2022_PROGRAM_ID
      );
      return Number(vaultAccount.amount) / 1e6;
    } catch (error) {
      console.error('Error fetching escrow vault balance:', error);
      return 0;
    }
  }

  /**
   * Calculate pending rewards for a user
   * @param {PublicKey} userPubkey - User's public key
   * @returns {Promise<number>}
   */
  async getPendingRewards(userPubkey) {
    try {
      const userStake = await this.getUserStake(userPubkey);
      if (!userStake || !userStake.stakedAmount) return 0;

      const now = Math.floor(Date.now() / 1000);
      const lastClaim = userStake.lastClaimTimestamp
        ? Number(userStake.lastClaimTimestamp)
        : Number(userStake.stakeTimestamp);
      const elapsed = now - lastClaim;

      // Get APY based on staked amount
      const apyBps = this.getApyForAmount(Number(userStake.stakedAmount));

      // Calculate rewards: amount * apy * time / (year * basis_points)
      const rewards = (Number(userStake.stakedAmount) * apyBps * elapsed) / (31536000 * 10000);

      // Add to already earned but unclaimed rewards
      const totalPending = Number(userStake.rewardsEarned) - Number(userStake.rewardsClaimed) + rewards;

      return totalPending / 1e6; // Convert to HEIR units
    } catch (error) {
      console.error('Error calculating pending rewards:', error);
      return 0;
    }
  }

  /**
   * Get APY for staked amount (in basis points)
   * @param {number} amount - Staked amount in raw units
   * @returns {number}
   */
  getApyForAmount(amount) {
    if (amount >= STAKING_TIERS.INFINITE.minAmount) {
      return STAKING_TIERS.INFINITE.apyBps;
    } else if (amount >= STAKING_TIERS.TITANIUM.minAmount) {
      return STAKING_TIERS.TITANIUM.apyBps;
    } else if (amount >= STAKING_TIERS.GOLD.minAmount) {
      return STAKING_TIERS.GOLD.apyBps;
    }
    return 0;
  }

  /**
   * Get tier name for staked amount
   * @param {number} amount - Staked amount in raw units
   * @returns {string|null}
   */
  getTierName(amount) {
    if (amount >= STAKING_TIERS.INFINITE.minAmount) return 'Infinite';
    if (amount >= STAKING_TIERS.TITANIUM.minAmount) return 'Titanium';
    if (amount >= STAKING_TIERS.GOLD.minAmount) return 'Gold';
    return null;
  }

  /**
   * Check if user's stake is locked
   * @param {PublicKey} [userPubkey] - User's public key (defaults to connected wallet)
   * @returns {Promise<Object>}
   */
  async getStakeLockedData(userPubkey) {
    const pubkey = userPubkey || this.provider.wallet.publicKey;
    const userStake = await this.getUserStake(pubkey);

    if (!userStake || !userStake.stakedAmount || Number(userStake.stakedAmount) === 0) {
      return {
        isLocked: false,
        lockedUntil: null,
        remainingSeconds: 0,
        remainingTimeString: 'No active stake',
      };
    }

    if (!userStake.lockedUntil) {
      console.warn('User stake exists but lockedUntil is not set');
      return {
        isLocked: false,
        lockedUntil: null,
        remainingSeconds: 0,
        remainingTimeString: 'Lock status unknown',
      };
    }

    const currentTime = Math.floor(Date.now() / 1000);
    const lockedUntil = Number(userStake.lockedUntil);
    const remainingSeconds = Math.max(0, lockedUntil - currentTime);
    const isLocked = remainingSeconds > 0;

    // Format remaining time
    let remainingTimeString = 'Unlocked';
    if (isLocked) {
      const days = Math.floor(remainingSeconds / (24 * 60 * 60));
      const hours = Math.floor((remainingSeconds % (24 * 60 * 60)) / (60 * 60));
      const minutes = Math.floor((remainingSeconds % (60 * 60)) / 60);
      const seconds = remainingSeconds % 60;

      if (days > 0) {
        remainingTimeString = `${days}d ${hours}h ${minutes}m`;
      } else if (hours > 0) {
        remainingTimeString = `${hours}h ${minutes}m`;
      } else if (minutes > 0) {
        remainingTimeString = `${minutes}m ${seconds}s`;
      } else {
        remainingTimeString = `${seconds}s`;
      }
    }

    return {
      isLocked,
      lockedUntil: userStake.lockedUntil,
      remainingSeconds,
      remainingTimeString,
    };
  }

  // ============================================
  // Write Operations
  // ============================================

  /**
   * Stake tokens
   * @param {number} amount - Amount to stake (human readable)
   * @returns {Promise<string>} Transaction signature
   */
  async stakeTokens(amount) {
    const userPubkey = this.provider.wallet.publicKey;
    const [programStatePDA] = this.getProgramStatePDA();
    const [stakeVaultPDA] = this.getStakeVaultPDA(programStatePDA);
    const [userStakePDA] = this.getUserStakePDA(userPubkey);

    const defaiMint = await this.getDefaiMint();

    // HEIR uses Token-2022 program
    const userTokenAccount = await getAssociatedTokenAddress(
      defaiMint,
      userPubkey,
      false,
      TOKEN_2022_PROGRAM_ID
    );

    // Check if user token account exists, create if not
    try {
      await getAccount(this.connection, userTokenAccount, undefined, TOKEN_2022_PROGRAM_ID);
    } catch (error) {
      // Account doesn't exist, create it
      const createATAIx = createAssociatedTokenAccountInstruction(
        userPubkey,
        userTokenAccount,
        userPubkey,
        defaiMint,
        TOKEN_2022_PROGRAM_ID
      );

      const transaction = new Transaction().add(createATAIx);
      await this.provider.sendAndConfirm(transaction);
    }

    const amountBN = new BN(amount * 1e6); // Convert to smallest units (6 decimals)

    try {
      const tx = await this.program.methods
        .stakeTokens(amountBN)
        .accounts({
          programState: programStatePDA,
          userStake: userStakePDA,
          stakeVault: stakeVaultPDA,
          userTokenAccount,
          defaiMint,
          user: userPubkey,
          tokenProgram: TOKEN_2022_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .rpc();
      return tx;
    } catch (error) {
      if (error.error?.errorMessage) {
        throw new Error(error.error.errorMessage);
      }
      throw new Error('Failed to stake tokens. Please try again.');
    }
  }

  /**
   * Unstake tokens
   * @param {number} amount - Amount to unstake (human readable)
   * @returns {Promise<string>} Transaction signature
   */
  async unstakeTokens(amount) {
    if (amount <= 0) {
      throw new Error('Invalid amount to unstake');
    }

    const currentStake = await this.getUserStake(this.provider.wallet.publicKey);
    if (!currentStake || !currentStake.stakedAmount || Number(currentStake.stakedAmount) < amount * 1e6) {
      throw new Error('Insufficient staked amount to unstake');
    }

    // Check lock status
    const lockStatus = await this.getStakeLockedData(this.provider.wallet.publicKey);
    if (lockStatus.isLocked) {
      throw new Error(`Stake is still locked. Time remaining: ${lockStatus.remainingTimeString}`);
    }

    const userPubkey = this.provider.wallet.publicKey;
    const [programStatePDA] = this.getProgramStatePDA();
    const [stakeVaultPDA] = this.getStakeVaultPDA(programStatePDA);
    const [userStakePDA] = this.getUserStakePDA(userPubkey);
    const [rewardEscrowPDA] = this.getRewardEscrowPDA(programStatePDA);
    const [escrowVaultPDA] = this.getEscrowVaultPDA(programStatePDA);

    const defaiMint = await this.getDefaiMint();
    const userTokenAccount = await getAssociatedTokenAddress(
      defaiMint,
      userPubkey,
      false,
      TOKEN_2022_PROGRAM_ID
    );

    const amountBN = new BN(amount * 1e6);

    try {
      const tx = await this.program.methods
        .unstakeTokens(amountBN)
        .accounts({
          programState: programStatePDA,
          userStake: userStakePDA,
          stakeVault: stakeVaultPDA,
          userTokenAccount,
          rewardEscrow: rewardEscrowPDA,
          escrowTokenAccount: escrowVaultPDA,
          defaiMint,
          user: userPubkey,
          owner: userPubkey,
          tokenProgram: TOKEN_2022_PROGRAM_ID,
        })
        .rpc();
      return tx;
    } catch (error) {
      if (error.error?.errorMessage) {
        throw new Error(error.error.errorMessage);
      }
      throw new Error('Failed to unstake tokens. Please try again.');
    }
  }

  /**
   * Claim staking rewards
   * @returns {Promise<string>} Transaction signature
   */
  async claimRewards() {
    const userPubkey = this.provider.wallet.publicKey;
    const [programStatePDA] = this.getProgramStatePDA();
    const [userStakePDA] = this.getUserStakePDA(userPubkey);
    const [rewardEscrowPDA] = this.getRewardEscrowPDA(programStatePDA);
    const [escrowVaultPDA] = this.getEscrowVaultPDA(programStatePDA);

    const defaiMint = await this.getDefaiMint();
    const userTokenAccount = await getAssociatedTokenAddress(
      defaiMint,
      userPubkey,
      false,
      TOKEN_2022_PROGRAM_ID
    );

    // Check if user token account exists, create if it doesn't
    const userTokenAccountInfo = await this.connection.getAccountInfo(userTokenAccount);

    if (!userTokenAccountInfo) {
      // Create associated token account first
      const createAtaIx = createAssociatedTokenAccountInstruction(
        userPubkey,
        userTokenAccount,
        userPubkey,
        defaiMint,
        TOKEN_2022_PROGRAM_ID
      );

      const createAtaTx = new Transaction().add(createAtaIx);
      await this.provider.sendAndConfirm(createAtaTx);

      // Wait a bit to ensure the account is created
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    // Verify the token account exists now
    const verifyAccountInfo = await this.connection.getAccountInfo(userTokenAccount);
    if (!verifyAccountInfo) {
      throw new Error('Token account creation failed. Please try again.');
    }

    // Create claim transaction
    const claimTx = new Transaction();

    const claimIx = await this.program.methods
      .claimRewards()
      .accounts({
        programState: programStatePDA,
        userStake: userStakePDA,
        rewardEscrow: rewardEscrowPDA,
        escrowTokenAccount: escrowVaultPDA,
        userTokenAccount,
        defaiMint,
        user: userPubkey,
        owner: userPubkey,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
      })
      .instruction();

    claimTx.add(claimIx);

    try {
      const signature = await this.provider.sendAndConfirm(claimTx);
      return signature;
    } catch (error) {
      console.error('Claim transaction failed:', error);
      throw error;
    }
  }

  // ============================================
  // Utility Methods
  // ============================================

  /**
   * Format amount from raw units to human readable
   * @param {bigint|number} amount - Raw amount
   * @param {number} [decimals=6] - Token decimals
   * @returns {string}
   */
  formatAmount(amount, decimals = 6) {
    const num = Number(amount) / Math.pow(10, decimals);
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return num.toFixed(2);
  }

  /**
   * Parse amount from human readable to raw units
   * @param {string|number} amount - Human readable amount
   * @param {number} [decimals=6] - Token decimals
   * @returns {bigint}
   */
  parseAmount(amount, decimals = 6) {
    return BigInt(Math.floor(parseFloat(amount) * Math.pow(10, decimals)));
  }

  /**
   * Parse tier name from bytes array
   * @param {number[]} nameBytes - Bytes array
   * @returns {string}
   */
  static parseTierName(nameBytes) {
    const bytes = new Uint8Array(nameBytes);
    const nullIndex = bytes.indexOf(0);
    const validBytes = nullIndex === -1 ? bytes : bytes.slice(0, nullIndex);
    return new TextDecoder().decode(validBytes);
  }
}
