/**
 * Swap SDK for HEIR Token Operations
 *
 * Ported from defai-monorepo/apps/frontend/src/utils/sdks/swapSDK.ts
 * Handles NFT purchases, vesting claims, rerolls, and token swaps on Solana.
 *
 * @module chains/solana/sdks/swapSDK
 */

import { AnchorProvider, BN, Program } from '@coral-xyz/anchor';
import * as anchor from '@coral-xyz/anchor';
import {
  MINT_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createInitializeMint2Instruction,
  createMintToCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import {
  Connection,
  PublicKey,
  SYSVAR_RECENT_BLOCKHASHES_PUBKEY,
  SystemProgram,
  Transaction,
  Keypair,
} from '@solana/web3.js';
import SwapIDL from '../../../idl/solana/defai_swap.json';

/**
 * Swap program ID - can be overridden via environment variable
 */
export const SWAP_PROGRAM_ID = new PublicKey(
  import.meta.env.VITE_SWAP_PROGRAM_ID || '5pmceM9vG9gpLCM8W7wTC92m8GsXnZEpE7wmbbHpFUeT'
);

/**
 * @typedef {Object} WalletLike
 * @property {PublicKey|null} publicKey - Wallet's public key
 * @property {Function} [signTransaction] - Sign a single transaction
 * @property {Function} [signAllTransactions] - Sign multiple transactions
 */

/**
 * Sanitize wallet object to ensure consistent interface
 * Handles various wallet adapter implementations
 *
 * @param {Object} raw - Raw wallet object from adapter
 * @returns {WalletLike} Sanitized wallet interface
 */
export function sanitizeWallet(raw) {
  if (!raw) return { publicKey: null };

  if (typeof raw.signTransaction === 'function') {
    return raw;
  }

  if (raw.adapter) {
    return {
      publicKey: raw.adapter.publicKey ?? raw.publicKey ?? null,
      signTransaction: raw.adapter.signTransaction?.bind(raw.adapter),
      signAllTransactions: raw.adapter.signAllTransactions?.bind(raw.adapter),
    };
  }

  return {
    publicKey: raw.publicKey ?? null,
  };
}

/**
 * Find Associated Token Address for a mint and owner
 *
 * @param {PublicKey} mint - Token mint address
 * @param {PublicKey} owner - Owner address
 * @param {PublicKey} [tokenProgram=TOKEN_PROGRAM_ID] - Token program to use
 * @returns {PublicKey} Associated token address
 */
export const findAta = (mint, owner, tokenProgram = TOKEN_PROGRAM_ID) => {
  return getAssociatedTokenAddressSync(mint, owner, true, tokenProgram);
};

/**
 * @typedef {Object} TaxData
 * @property {number} globalTaxBps - Global tax rate in basis points
 * @property {number|null} userTaxBps - User-specific tax rate in basis points
 * @property {boolean} hasUserTaxState - Whether user has initialized tax state
 */

/**
 * @typedef {Object} OgWhitelistStatus
 * @property {boolean} isWhitelisted - Whether user is on OG whitelist
 * @property {boolean} hasClaimed - Whether user has claimed OG benefits
 * @property {bigint} vestingAmount - Amount vested for OG users
 * @property {string[]} [proof] - Merkle proof for whitelist verification
 */

/**
 * @typedef {Object} PurchaseParams
 * @property {number} tier - NFT tier to purchase
 * @property {string} metadataUri - URI for NFT metadata
 * @property {string} name - NFT name
 * @property {string} symbol - NFT symbol
 */

/**
 * @typedef {Object} RerollParams
 * @property {PublicKey} nftMint - NFT mint address
 * @property {PublicKey} userNftAta - User's NFT token account
 */

/**
 * @typedef {Object} RedeemParams
 * @property {PublicKey} nftMint - NFT mint address
 * @property {PublicKey} userNftAta - User's NFT token account
 */

/**
 * @typedef {Object} ClaimVestedParams
 * @property {PublicKey} nftMint - NFT mint address
 * @property {PublicKey} userNftAta - User's NFT token account
 * @property {PublicKey} vestingStateAddress - The vesting state account address
 */

/**
 * @typedef {Object} VestingPosition
 * @property {PublicKey} address - Vesting state account address
 * @property {PublicKey} nftMint - Associated NFT mint
 * @property {PublicKey} nftTokenAccount - User's NFT token account
 * @property {bigint} total - Total vesting amount
 * @property {bigint} claimed - Amount already claimed
 * @property {bigint} claimable - Amount currently claimable
 * @property {number} startTs - Vesting start timestamp
 * @property {number} endTs - Vesting end timestamp
 * @property {PublicKey} user - User who owns this position
 */

/**
 * @typedef {Object} VaultInfo
 * @property {PublicKey} tokenAccount - Token account address
 * @property {PublicKey} mint - Token mint address
 * @property {string} amount - Token amount as string
 * @property {number} decimals - Token decimals
 * @property {boolean} isNft - Whether this is an NFT
 * @property {string} [name] - Token name
 */

/**
 * Swap SDK for HEIR token operations
 * Handles NFT purchases, vesting, rerolls, and redemptions
 */
export class SwapSDK {
  /**
   * Create a new SwapSDK instance
   *
   * @param {Connection} connection - Solana RPC connection
   * @param {WalletLike} wallet - Wallet interface
   */
  constructor(connection, wallet) {
    this.connection = connection;
    this.wallet = wallet;
    this.provider = new AnchorProvider(
      connection,
      sanitizeWallet(wallet),
      { commitment: 'confirmed' }
    );
    this.program = new Program(SwapIDL, SWAP_PROGRAM_ID, this.provider);
  }

  // ===== PDA Helpers =====

  /**
   * Get config PDA
   * @returns {[PublicKey, number]} PDA and bump
   */
  getConfigPDA() {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('config')],
      this.program.programId
    );
  }

  /**
   * Get escrow PDA
   * @returns {[PublicKey, number]} PDA and bump
   */
  getEscrowPDA() {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('escrow')],
      this.program.programId
    );
  }

  /**
   * Get redeemed PDA for an NFT
   * @param {PublicKey} nftMint - NFT mint address
   * @returns {[PublicKey, number]} PDA and bump
   */
  getRedeemedPDA(nftMint) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('redeemed'), nftMint.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get tax state PDA
   * @returns {[PublicKey, number]} PDA and bump
   */
  getTaxStatePDA() {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('tax_state')],
      this.program.programId
    );
  }

  /**
   * Get bonus state PDA for an NFT
   * @param {PublicKey} nftMint - NFT mint address
   * @returns {[PublicKey, number]} PDA and bump
   */
  getBonusStatePDA(nftMint) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('bonus'), nftMint.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get stats PDA
   * @returns {[PublicKey, number]} PDA and bump
   */
  getStatsPDA() {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('stats')],
      this.program.programId
    );
  }

  /**
   * Get listing PDA for an NFT
   * @param {PublicKey} nftMint - NFT mint address
   * @returns {[PublicKey, number]} PDA and bump
   */
  getListingPDA(nftMint) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('listing'), nftMint.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get vesting state PDA for user and NFT
   * @param {PublicKey} user - User address
   * @param {PublicKey} nftMint - NFT mint address
   * @returns {[PublicKey, number]} PDA and bump
   */
  getVestingStatePDA(user, nftMint) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('vesting'), user.toBuffer(), nftMint.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get V6 vesting state PDA for NFT
   * @param {PublicKey} nftMint - NFT mint address
   * @returns {[PublicKey, number]} PDA and bump
   */
  getVestingStateV6PDA(nftMint) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('vesting_v6'), nftMint.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get collection config PDA
   * @returns {[PublicKey, number]} PDA and bump
   */
  getCollectionConfigPDA() {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('collection_config')],
      this.program.programId
    );
  }

  /**
   * Get user tax state PDA
   * @param {PublicKey} user - User address
   * @returns {[PublicKey, number]} PDA and bump
   */
  getUserTaxStatePDA(user) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('user_tax'), user.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get V6 bonus state PDA for NFT
   * @param {PublicKey} nftMint - NFT mint address
   * @returns {[PublicKey, number]} PDA and bump
   */
  getBonusStateV6PDA(nftMint) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('bonus_v6'), nftMint.toBuffer()],
      this.program.programId
    );
  }

  /**
   * Get randomness state PDA
   * @returns {[PublicKey, number]} PDA and bump
   */
  getRandomnessStatePDA() {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('randomness_state')],
      this.program.programId
    );
  }

  /**
   * Get OG claim PDA for user
   * @param {PublicKey} user - User address
   * @returns {[PublicKey, number]} PDA and bump
   */
  getOgClaimPDA(user) {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('og_tier0_claim'), user.toBuffer()],
      this.program.programId
    );
  }

  // ===== Fetch Methods =====

  /**
   * Fetch swap config
   * @returns {Promise<Object|null>} Config data or null if not found
   */
  async getConfig() {
    try {
      const [configPDA] = this.getConfigPDA();
      return await this.program.account.config.fetch(configPDA);
    } catch (error) {
      console.error('Error fetching swap config:', error);
      return null;
    }
  }

  /**
   * Fetch user tax state
   * @param {PublicKey} user - User address
   * @returns {Promise<Object|null>} User tax state or null
   */
  async getUserTaxState(user) {
    try {
      const [userTaxPDA] = this.getUserTaxStatePDA(user);
      return await this.program.account.userTaxState.fetch(userTaxPDA);
    } catch (error) {
      return null;
    }
  }

  /**
   * Fetch V6 bonus state for NFT
   * @param {PublicKey} nftMint - NFT mint address
   * @returns {Promise<Object|null>} Bonus state or null
   */
  async getBonusStateV6(nftMint) {
    try {
      const [bonusStateV6Pda] = this.getBonusStateV6PDA(nftMint);
      return await this.program.account.bonusStateV6.fetch(bonusStateV6Pda);
    } catch (error) {
      return null;
    }
  }

  /**
   * Fetch V6 vesting state for NFT
   * @param {PublicKey} nftMint - NFT mint address
   * @returns {Promise<Object|null>} Vesting state or null
   */
  async getVestingStateV6(nftMint) {
    try {
      const [vestingStateV6Pda] = this.getVestingStateV6PDA(nftMint);
      return await this.program.account.vestingStateV6.fetch(vestingStateV6Pda);
    } catch (error) {
      return null;
    }
  }

  /**
   * Initialize the program (admin only)
   *
   * @param {Object} params - Initialization parameters
   * @param {PublicKey} params.oldMint - Old HEIR token mint
   * @param {PublicKey} params.newMint - New HEIR token mint
   * @param {PublicKey} params.collection - NFT collection address
   * @param {number[]} params.prices - Tier prices array
   * @returns {Promise<string>} Transaction signature
   */
  async initialize(params) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [configPda] = this.getConfigPDA();
    const [escrowPda] = this.getEscrowPDA();

    const pricesVec = params.prices.map((p) => new BN(p));

    const signature = await this.program.methods
      .initialize(pricesVec)
      .accounts({
        admin: this.wallet.publicKey,
        oldMint: params.oldMint,
        newMint: params.newMint,
        collection: params.collection,
        config: configPda,
        escrow: escrowPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return signature;
  }

  /**
   * Update tier prices (admin only)
   *
   * @param {number[]} prices - New prices array
   * @returns {Promise<string>} Transaction signature
   */
  async updatePrices(prices) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [configPda] = this.getConfigPDA();
    const pricesVec = prices.map((p) => new BN(p));

    const signature = await this.program.methods
      .updatePrices(pricesVec)
      .accounts({
        admin: this.wallet.publicKey,
        config: configPda,
      })
      .rpc();

    return signature;
  }

  /**
   * Pause protocol (admin only)
   * @returns {Promise<string>} Transaction signature
   */
  async pauseProtocol() {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [configPda] = this.getConfigPDA();

    const signature = await this.program.methods
      .pause()
      .accounts({
        admin: this.wallet.publicKey,
        config: configPda,
      })
      .rpc();

    return signature;
  }

  /**
   * Unpause protocol (admin only)
   * @returns {Promise<string>} Transaction signature
   */
  async unpauseProtocol() {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [configPda] = this.getConfigPDA();

    const signature = await this.program.methods
      .unpause()
      .accounts({
        admin: this.wallet.publicKey,
        config: configPda,
      })
      .rpc();

    return signature;
  }

  /**
   * Reset user tax state
   * @returns {Promise<string>} Transaction signature
   */
  async resetTax() {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [taxStatePda] = this.getTaxStatePDA();

    const signature = await this.program.methods
      .resetUserTax()
      .accounts({
        user: this.wallet.publicKey,
        userTaxState: taxStatePda,
      })
      .rpc();

    return signature;
  }

  /**
   * Admin withdraw from escrow
   *
   * @param {Object} params - Withdrawal parameters
   * @param {PublicKey} params.sourceVault - Source vault address
   * @param {PublicKey} params.destination - Destination address
   * @param {number} params.amount - Amount to withdraw
   * @returns {Promise<string>} Transaction signature
   */
  async adminWithdraw(params) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const [configPda] = this.getConfigPDA();
    const [escrowPda] = this.getEscrowPDA();

    const signature = await this.program.methods
      .adminWithdraw(new BN(params.amount))
      .accounts({
        admin: this.wallet.publicKey,
        sourceVault: params.sourceVault,
        dest: params.destination,
        config: configPda,
        escrow: escrowPda,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    return signature;
  }

  /**
   * Get escrow vault information
   * @returns {Promise<VaultInfo[]>} Array of vault info objects
   */
  async getEscrowVaults() {
    const [escrowPda] = this.getEscrowPDA();

    const tokenAccounts = await this.connection.getParsedTokenAccountsByOwner(escrowPda, {
      programId: TOKEN_PROGRAM_ID,
    });

    const vaultInfos = [];
    const config = await this.getConfig();

    for (const acc of tokenAccounts.value) {
      const info = acc.account.data.parsed.info;
      const amount = info.tokenAmount.amount;
      const decimals = info.tokenAmount.decimals;
      const isNft = amount === '1' && decimals === 0;

      vaultInfos.push({
        tokenAccount: acc.pubkey,
        mint: new PublicKey(info.mint),
        amount: amount,
        decimals: decimals,
        isNft,
        name: isNft
          ? 'NFT'
          : config && info.mint === config.oldMint.toString()
            ? 'OLD HEIR'
            : config && info.mint === config.newMint.toString()
              ? 'NEW HEIR'
              : 'Unknown Token',
      });
    }

    // Sort: tokens first, then NFTs
    vaultInfos.sort((a, b) => {
      if (a.isNft !== b.isNft) return a.isNft ? 1 : -1;
      return 0;
    });

    return vaultInfos;
  }

  /**
   * Get global tax state
   * @returns {Promise<{currentBps: number, lastReset: Date}|null>} Tax state or null
   */
  async getTaxState() {
    try {
      const [taxStatePda] = this.getTaxStatePDA();
      const taxState = await this.program.account.taxState.fetch(taxStatePda);

      return {
        currentBps: Number(taxState.currentBps),
        lastReset: new Date(Number(taxState.lastResetTs) * 1000),
      };
    } catch (error) {
      console.error('Failed to load tax state:', error);
      return null;
    }
  }

  // ===== Business Logic Methods =====

  /**
   * Load tax data for a user
   *
   * @param {PublicKey} user - User address
   * @returns {Promise<TaxData>} Tax data object
   */
  async loadTaxData(user) {
    try {
      // Load global tax state
      const [taxStatePda] = this.getTaxStatePDA();
      let globalTaxBps = 500; // Default 5%

      try {
        const taxState = await this.program.account.taxState.fetch(taxStatePda);
        globalTaxBps = Number(taxState.currentBps);
      } catch {
        // Use default
      }

      // Load user tax state
      const userTaxState = await this.getUserTaxState(user);

      return {
        globalTaxBps,
        userTaxBps: userTaxState ? Number(userTaxState.taxRateBps) : null,
        hasUserTaxState: !!userTaxState,
      };
    } catch (err) {
      console.error('Failed to load tax data:', err);
      return {
        globalTaxBps: 500,
        userTaxBps: null,
        hasUserTaxState: false,
      };
    }
  }

  /**
   * Check OG whitelist status for a user
   *
   * @param {PublicKey} user - User address
   * @returns {Promise<OgWhitelistStatus>} Whitelist status
   */
  async checkOgWhitelistStatus(user) {
    try {
      // Check API for whitelist status
      const response = await fetch('/api/og-whitelist-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallet: user.toBase58() }),
      });

      let isWhitelisted = false;
      let vestingAmount = 0n;
      let proof;

      if (response.ok) {
        const data = await response.json();
        isWhitelisted = data.isWhitelisted;
        vestingAmount = BigInt(data.vestingAmount || 0);
        proof = data.proof;
      }

      // Check if user has already claimed
      const [ogClaimPda] = this.getOgClaimPDA(user);
      let hasClaimed = false;

      try {
        const ogClaim = await this.program.account.ogTier0Claim.fetch(ogClaimPda);
        hasClaimed = !!ogClaim.claimed;
      } catch {
        hasClaimed = false;
      }

      return {
        isWhitelisted,
        hasClaimed,
        vestingAmount,
        proof,
      };
    } catch (err) {
      console.error('Failed to check OG whitelist status:', err);
      return {
        isWhitelisted: false,
        hasClaimed: false,
        vestingAmount: 0n,
      };
    }
  }

  /**
   * Load user's NFT holdings count
   *
   * @param {PublicKey} user - User address
   * @returns {Promise<number>} Number of NFTs held
   */
  async loadUserNftHoldings(user) {
    try {
      const tokenAccounts = await this.connection.getParsedTokenAccountsByOwner(user, {
        programId: TOKEN_2022_PROGRAM_ID,
      });

      let totalHoldings = 0;

      for (const account of tokenAccounts.value) {
        const data = account.account.data.parsed.info;
        // Check if it's an NFT (decimals = 0, amount = 1)
        if (data.tokenAmount.decimals === 0 && data.tokenAmount.amount === '1') {
          totalHoldings++;
        }
      }

      return totalHoldings;
    } catch (err) {
      console.error('Failed to load user NFT holdings:', err);
      return 0;
    }
  }

  /**
   * Get all V6 vesting positions for a user
   * Uses manual decoding for reliability
   *
   * @param {PublicKey} user - User address
   * @returns {Promise<VestingPosition[]>} Array of vesting positions
   */
  async getVestingPositionsV6(user) {
    try {
      const positions = [];

      // Based on actual Rust struct: 8 (discriminator) + 32 (mint) + 8*5 (u64 fields) = 80 bytes
      const ACTUAL_VESTING_STATE_SIZE = 80;

      // Get all VestingStateV6 accounts
      const vestingV6Accounts = await this.connection.getProgramAccounts(this.program.programId, {
        filters: [{ dataSize: ACTUAL_VESTING_STATE_SIZE }],
      });

      // Process each account
      for (const acc of vestingV6Accounts) {
        try {
          // Manual decode based on actual Rust struct
          const data = acc.account.data;
          const mint = new PublicKey(data.slice(8, 40));
          const totalAmount = data.readBigUInt64LE(40);
          const releasedAmount = data.readBigUInt64LE(48);
          const startTimestamp = data.readBigInt64LE(56);
          const endTimestamp = data.readBigInt64LE(64);

          // Check if this vesting belongs to the current user by checking if they own the NFT
          try {
            const userNftAta = findAta(mint, user, TOKEN_2022_PROGRAM_ID);
            const nftBalance = await this.connection.getTokenAccountBalance(userNftAta);

            if (nftBalance.value.amount === '1') {
              // User owns this NFT, so this vesting position belongs to them

              // Compute claimable using vesting formula
              const now = Math.floor(Date.now() / 1000);
              const cliffTs = Number(startTimestamp) + 2 * 24 * 60 * 60; // 2 day cliff
              let claimable = 0n;

              if (now < cliffTs) {
                // Still in cliff period
                claimable = 0n;
              } else if (now >= Number(endTimestamp)) {
                // Fully vested
                claimable = totalAmount - releasedAmount;
              } else {
                // Partially vested (linear from startTs to endTs)
                const elapsed = now - Number(startTimestamp);
                const duration = Number(endTimestamp) - Number(startTimestamp);
                const vested = (totalAmount * BigInt(elapsed)) / BigInt(duration);
                claimable = vested > releasedAmount ? vested - releasedAmount : 0n;
              }

              // Only include positions that have remaining vesting (total > claimed)
              if (totalAmount > releasedAmount) {
                const position = {
                  address: acc.pubkey,
                  nftMint: mint,
                  nftTokenAccount: userNftAta, // Store the user's NFT token account
                  total: totalAmount,
                  claimed: releasedAmount,
                  startTs: Number(startTimestamp),
                  endTs: Number(endTimestamp),
                  claimable,
                  user,
                };

                positions.push(position);
              }
            }
          } catch (e) {
            // User doesn't have an ATA for this NFT, skip
          }
        } catch (e) {
          console.error('Error decoding vesting state:', e);
        }
      }

      return positions;
    } catch (error) {
      console.error('Error fetching V6 vesting positions:', error);
      return [];
    }
  }

  /**
   * Calculate claimable amount for a vesting position
   *
   * @param {VestingPosition} position - Vesting position
   * @param {number} [currentTime] - Current timestamp (defaults to now)
   * @returns {bigint} Claimable amount
   */
  calculateClaimable(position, currentTime) {
    const now = currentTime ?? Math.floor(Date.now() / 1000);
    const cliffEnd = position.startTs + 2 * 24 * 60 * 60; // 2 day cliff

    if (now < cliffEnd) {
      return 0n; // Still in cliff period
    }

    const elapsed = now - position.startTs;
    const duration = position.endTs - position.startTs;

    if (elapsed >= duration) {
      return position.total - position.claimed; // Fully vested
    }

    // Linear vesting using actual timestamps
    const vestedAmount = (position.total * BigInt(elapsed)) / BigInt(duration);
    return vestedAmount > position.claimed ? vestedAmount - position.claimed : 0n;
  }

  /**
   * Purchase NFT with OLD HEIR (tax-free)
   *
   * @param {PurchaseParams} params - Purchase parameters
   * @returns {Promise<string>} Transaction signature
   */
  async purchaseWithOldDefai(params) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const config = await this.getConfig();
    if (!config) throw new Error('Failed to load config');

    const nftMint = Keypair.generate();

    // Get PDAs
    const [configPda] = this.getConfigPDA();
    const [escrowPda] = this.getEscrowPDA();
    const [collectionConfigPda] = this.getCollectionConfigPDA();
    const [userTaxStatePda] = this.getUserTaxStatePDA(this.wallet.publicKey);
    const [bonusStatePda] = this.getBonusStateV6PDA(nftMint.publicKey);
    const [vestingStatePda] = this.getVestingStateV6PDA(nftMint.publicKey);
    const [randomnessStatePda] = this.getRandomnessStatePDA();

    const userNftAta = findAta(nftMint.publicKey, this.wallet.publicKey, TOKEN_2022_PROGRAM_ID);
    const oldDefaiMint = new PublicKey(config.oldMint);
    const userOldDefaiAta = findAta(oldDefaiMint, this.wallet.publicKey, TOKEN_PROGRAM_ID);
    const burnOldDefaiAta = findAta(oldDefaiMint, escrowPda, TOKEN_PROGRAM_ID);

    const instructions = [];

    // Initialize user tax state if needed
    const userTaxInfo = await this.connection.getAccountInfo(userTaxStatePda);
    if (!userTaxInfo) {
      instructions.push(
        await this.program.methods
          .initializeUserTax()
          .accounts({
            user: this.wallet.publicKey,
            userTaxState: userTaxStatePda,
            systemProgram: SystemProgram.programId,
          })
          .instruction()
      );
    }

    // Generate randomness
    instructions.push(
      await this.program.methods
        .generateSimpleRandomness()
        .accounts({
          authority: this.wallet.publicKey,
          randomnessState: randomnessStatePda,
          recentBlockhashes: SYSVAR_RECENT_BLOCKHASHES_PUBKEY,
        })
        .instruction()
    );

    // Create and initialize NFT mint
    const lamports = await this.connection.getMinimumBalanceForRentExemption(MINT_SIZE);
    instructions.push(
      SystemProgram.createAccount({
        fromPubkey: this.wallet.publicKey,
        newAccountPubkey: nftMint.publicKey,
        space: MINT_SIZE,
        lamports,
        programId: TOKEN_2022_PROGRAM_ID,
      }),
      createInitializeMint2Instruction(
        nftMint.publicKey,
        0,
        this.wallet.publicKey,
        this.wallet.publicKey,
        TOKEN_2022_PROGRAM_ID
      ),
      createAssociatedTokenAccountInstruction(
        this.wallet.publicKey,
        userNftAta,
        this.wallet.publicKey,
        nftMint.publicKey,
        TOKEN_2022_PROGRAM_ID
      ),
      createMintToCheckedInstruction(
        nftMint.publicKey,
        userNftAta,
        this.wallet.publicKey,
        1,
        0,
        [],
        TOKEN_2022_PROGRAM_ID
      )
    );

    // Swap instruction
    instructions.push(
      await this.program.methods
        .swapOldDefaiForPnftV6(params.tier, params.metadataUri, params.name, params.symbol)
        .accounts({
          user: this.wallet.publicKey,
          userOld: userOldDefaiAta,
          escrowOld: burnOldDefaiAta,
          oldDefaiMint: oldDefaiMint,
          config: configPda,
          collectionConfig: collectionConfigPda,
          nftMint: nftMint.publicKey,
          nftTokenAccount: userNftAta,
          bonusState: bonusStatePda,
          vestingState: vestingStatePda,
          escrow: escrowPda,
          userTaxState: userTaxStatePda,
          randomnessState: randomnessStatePda,
          systemProgram: SystemProgram.programId,
          tokenProgram: TOKEN_PROGRAM_ID,
          tokenProgram2022: TOKEN_2022_PROGRAM_ID,
          recentBlockhashes: SYSVAR_RECENT_BLOCKHASHES_PUBKEY,
        })
        .instruction()
    );

    // Build and send transaction
    const transaction = new Transaction().add(...instructions);
    transaction.feePayer = this.wallet.publicKey;
    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;

    if (!this.provider.sendAndConfirm) {
      throw new Error('Provider does not support transaction sending');
    }

    const signature = await this.provider.sendAndConfirm(transaction, [nftMint]);
    return signature;
  }

  /**
   * Purchase NFT with NEW HEIR (with tax)
   *
   * @param {PurchaseParams} params - Purchase parameters
   * @returns {Promise<string>} Transaction signature
   */
  async purchaseWithNewDefai(params) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const config = await this.getConfig();
    if (!config) throw new Error('Failed to load config');

    const nftMint = Keypair.generate();

    // Get PDAs
    const [configPda] = this.getConfigPDA();
    const [escrowPda] = this.getEscrowPDA();
    const [collectionConfigPda] = this.getCollectionConfigPDA();
    const [userTaxStatePda] = this.getUserTaxStatePDA(this.wallet.publicKey);
    const [bonusStatePda] = this.getBonusStateV6PDA(nftMint.publicKey);
    const [vestingStatePda] = this.getVestingStateV6PDA(nftMint.publicKey);
    const [randomnessStatePda] = this.getRandomnessStatePDA();

    const userNftAta = getAssociatedTokenAddressSync(
      nftMint.publicKey,
      this.wallet.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID
    );

    const defaiMintPk = new PublicKey(config.newMint);
    const userDefaiAta = findAta(defaiMintPk, this.wallet.publicKey, TOKEN_2022_PROGRAM_ID);
    const escrowDefaiAta = findAta(defaiMintPk, escrowPda, TOKEN_2022_PROGRAM_ID);
    const treasuryPk = new PublicKey(config.treasury);
    const treasuryDefaiAta = findAta(defaiMintPk, treasuryPk, TOKEN_2022_PROGRAM_ID);

    const instructions = [];

    // Initialize user tax state if needed
    const userTaxInfo = await this.connection.getAccountInfo(userTaxStatePda);
    if (!userTaxInfo) {
      instructions.push(
        await this.program.methods
          .initializeUserTax()
          .accounts({
            user: this.wallet.publicKey,
            userTaxState: userTaxStatePda,
            systemProgram: SystemProgram.programId,
          })
          .instruction()
      );
    }

    // Create treasury ATA if needed
    const treasuryAtaInfo = await this.connection.getAccountInfo(treasuryDefaiAta);
    if (!treasuryAtaInfo) {
      instructions.push(
        createAssociatedTokenAccountInstruction(
          this.wallet.publicKey,
          treasuryDefaiAta,
          treasuryPk,
          defaiMintPk,
          TOKEN_2022_PROGRAM_ID
        )
      );
    }

    // Create escrow ATA if needed
    const escrowAtaInfo = await this.connection.getAccountInfo(escrowDefaiAta);
    if (!escrowAtaInfo) {
      instructions.push(
        createAssociatedTokenAccountInstruction(
          this.wallet.publicKey,
          escrowDefaiAta,
          escrowPda,
          defaiMintPk,
          TOKEN_2022_PROGRAM_ID
        )
      );
    }

    // Generate randomness
    instructions.push(
      await this.program.methods
        .generateSimpleRandomness()
        .accounts({
          authority: this.wallet.publicKey,
          randomnessState: randomnessStatePda,
          recentBlockhashes: SYSVAR_RECENT_BLOCKHASHES_PUBKEY,
        })
        .instruction()
    );

    // Create and initialize NFT mint
    const lamports = await this.connection.getMinimumBalanceForRentExemption(MINT_SIZE);
    instructions.push(
      SystemProgram.createAccount({
        fromPubkey: this.wallet.publicKey,
        newAccountPubkey: nftMint.publicKey,
        space: MINT_SIZE,
        lamports,
        programId: TOKEN_2022_PROGRAM_ID,
      }),
      createInitializeMint2Instruction(
        nftMint.publicKey,
        0,
        this.wallet.publicKey,
        this.wallet.publicKey,
        TOKEN_2022_PROGRAM_ID
      ),
      createAssociatedTokenAccountInstruction(
        this.wallet.publicKey,
        userNftAta,
        this.wallet.publicKey,
        nftMint.publicKey,
        TOKEN_2022_PROGRAM_ID
      ),
      createMintToCheckedInstruction(
        nftMint.publicKey,
        userNftAta,
        this.wallet.publicKey,
        1,
        0,
        [],
        TOKEN_2022_PROGRAM_ID
      )
    );

    // Swap instruction
    instructions.push(
      await this.program.methods
        .swapDefaiForPnftV6(params.tier, params.metadataUri, params.name, params.symbol)
        .accounts({
          user: this.wallet.publicKey,
          userDefaiAta,
          treasuryDefaiAta,
          escrowDefaiAta,
          defaiMint: defaiMintPk,
          config: configPda,
          collectionConfig: collectionConfigPda,
          nftMint: nftMint.publicKey,
          nftTokenAccount: userNftAta,
          bonusState: bonusStatePda,
          vestingState: vestingStatePda,
          escrow: escrowPda,
          userTaxState: userTaxStatePda,
          randomnessState: randomnessStatePda,
          systemProgram: SystemProgram.programId,
          tokenProgram2022: TOKEN_2022_PROGRAM_ID,
          recentBlockhashes: SYSVAR_RECENT_BLOCKHASHES_PUBKEY,
        })
        .instruction()
    );

    // Build and send transaction
    const transaction = new Transaction().add(...instructions);
    transaction.feePayer = this.wallet.publicKey;
    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;

    if (!this.provider.sendAndConfirm) {
      throw new Error('Provider does not support transaction sending');
    }

    const signature = await this.provider.sendAndConfirm(transaction, [nftMint]);
    return signature;
  }

  /**
   * Mint OG Tier 0 NFT for whitelisted users
   *
   * @param {Object} params - Mint parameters
   * @param {bigint} params.vestingAmount - Vesting amount
   * @param {string[]} params.proof - Merkle proof
   * @param {string} params.name - NFT name
   * @param {string} params.symbol - NFT symbol
   * @returns {Promise<string>} Transaction signature
   */
  async mintOgTier0(params) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const nftMint = Keypair.generate();

    // Get PDAs
    const [configPda] = this.getConfigPDA();
    const [escrowPda] = this.getEscrowPDA();
    const [collectionConfigPda] = this.getCollectionConfigPDA();
    const [bonusStatePda] = this.getBonusStateV6PDA(nftMint.publicKey);
    const [vestingStatePda] = this.getVestingStateV6PDA(nftMint.publicKey);
    const [ogClaimPda] = this.getOgClaimPDA(this.wallet.publicKey);
    const [randomnessStatePda] = this.getRandomnessStatePDA();

    const userNftAta = getAssociatedTokenAddressSync(
      nftMint.publicKey,
      this.wallet.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID
    );

    const instructions = [];

    // Generate randomness
    instructions.push(
      await this.program.methods
        .generateSimpleRandomness()
        .accounts({
          authority: this.wallet.publicKey,
          randomnessState: randomnessStatePda,
          recentBlockhashes: SYSVAR_RECENT_BLOCKHASHES_PUBKEY,
        })
        .instruction()
    );

    // Create mint account
    const lamports = await this.connection.getMinimumBalanceForRentExemption(MINT_SIZE);
    instructions.push(
      SystemProgram.createAccount({
        fromPubkey: this.wallet.publicKey,
        newAccountPubkey: nftMint.publicKey,
        space: MINT_SIZE,
        lamports,
        programId: TOKEN_2022_PROGRAM_ID,
      })
    );

    // Initialize mint
    instructions.push(
      createInitializeMint2Instruction(
        nftMint.publicKey,
        0,
        this.wallet.publicKey,
        this.wallet.publicKey,
        TOKEN_2022_PROGRAM_ID
      )
    );

    // Create user's ATA
    instructions.push(
      createAssociatedTokenAccountInstruction(
        this.wallet.publicKey,
        userNftAta,
        this.wallet.publicKey,
        nftMint.publicKey,
        TOKEN_2022_PROGRAM_ID
      )
    );

    // Mint 1 token to user
    instructions.push(
      createMintToCheckedInstruction(
        nftMint.publicKey,
        userNftAta,
        this.wallet.publicKey,
        1,
        0,
        [],
        TOKEN_2022_PROGRAM_ID
      )
    );

    // Convert proof strings to byte arrays
    const merkleProof = params.proof.map((proofElem) =>
      Array.from(Buffer.from(proofElem.replace('0x', ''), 'hex'))
    );

    // Call OG tier 0 swap instruction
    instructions.push(
      await this.program.methods
        .swapOgTier0ForPnftV6(
          new BN(params.vestingAmount.toString()),
          merkleProof,
          `https://arweave.net/${nftMint.publicKey.toBase58()}.json`,
          params.name,
          params.symbol
        )
        .accounts({
          user: this.wallet.publicKey,
          config: configPda,
          collectionConfig: collectionConfigPda,
          nftMint: nftMint.publicKey,
          nftTokenAccount: userNftAta,
          bonusState: bonusStatePda,
          vestingState: vestingStatePda,
          escrow: escrowPda,
          ogTier0Claim: ogClaimPda,
          randomnessState: randomnessStatePda,
          systemProgram: SystemProgram.programId,
          tokenProgram2022: TOKEN_2022_PROGRAM_ID,
          recentBlockhashes: SYSVAR_RECENT_BLOCKHASHES_PUBKEY,
        })
        .instruction()
    );

    // Build and send transaction
    const transaction = new Transaction().add(...instructions);
    transaction.feePayer = this.wallet.publicKey;
    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;

    if (!this.provider.sendAndConfirm) {
      throw new Error('Provider does not support transaction sending');
    }

    const signature = await this.provider.sendAndConfirm(transaction, [nftMint]);
    return signature;
  }

  /**
   * Reroll NFT bonus (with tax)
   *
   * @param {RerollParams} params - Reroll parameters
   * @returns {Promise<string>} Transaction signature
   */
  async rerollBonus(params) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const config = await this.getConfig();
    if (!config) throw new Error('Failed to load config');

    // Get PDAs
    const [configPda] = this.getConfigPDA();
    const [userTaxStatePda] = this.getUserTaxStatePDA(this.wallet.publicKey);
    const [bonusStatePda] = this.getBonusStateV6PDA(params.nftMint);
    const [vestingStatePda] = this.getVestingStateV6PDA(params.nftMint);
    const [randomnessStatePda] = this.getRandomnessStatePDA();

    const defaiMint = new PublicKey(config.newMint);
    const userDefaiAta = findAta(defaiMint, this.wallet.publicKey, TOKEN_2022_PROGRAM_ID);

    const instructions = [];

    // Initialize user tax state if needed
    const userTaxInfo = await this.connection.getAccountInfo(userTaxStatePda);
    if (!userTaxInfo) {
      instructions.push(
        await this.program.methods
          .initializeUserTax()
          .accounts({
            user: this.wallet.publicKey,
            userTaxState: userTaxStatePda,
            systemProgram: SystemProgram.programId,
          })
          .instruction()
      );
    }

    // Generate randomness
    instructions.push(
      await this.program.methods
        .generateSimpleRandomness()
        .accounts({
          authority: this.wallet.publicKey,
          randomnessState: randomnessStatePda,
          recentBlockhashes: SYSVAR_RECENT_BLOCKHASHES_PUBKEY,
        })
        .instruction()
    );

    // Reroll instruction
    instructions.push(
      await this.program.methods
        .rerollBonusV6()
        .accounts({
          user: this.wallet.publicKey,
          nftMint: params.nftMint,
          userNftAta: params.userNftAta,
          userDefaiAta,
          defaiMint,
          bonusState: bonusStatePda,
          vestingState: vestingStatePda,
          config: configPda,
          userTaxState: userTaxStatePda,
          randomnessState: randomnessStatePda,
          systemProgram: SystemProgram.programId,
          recentBlockhashes: SYSVAR_RECENT_BLOCKHASHES_PUBKEY,
        })
        .instruction()
    );

    // Build and send transaction
    const transaction = new Transaction().add(...instructions);
    transaction.feePayer = this.wallet.publicKey;
    const { blockhash } = await this.connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;

    if (!this.provider.sendAndConfirm) {
      throw new Error('Provider does not support transaction sending');
    }

    const signature = await this.provider.sendAndConfirm(transaction, []);
    return signature;
  }

  /**
   * Claim from V6 vesting position (requires NFT ownership)
   *
   * @param {ClaimVestedParams} params - Claim parameters
   * @returns {Promise<string>} Transaction signature
   */
  async claimVestedV6(params) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const config = await this.getConfig();
    if (!config) throw new Error('Failed to load config');

    // Get PDAs
    const [configPda] = this.getConfigPDA();
    const [escrowPda] = this.getEscrowPDA();

    const defaiMint = new PublicKey(config.newMint);
    const userDefaiAta = findAta(defaiMint, this.wallet.publicKey, TOKEN_2022_PROGRAM_ID);
    const escrowDefaiAta = findAta(defaiMint, escrowPda, TOKEN_2022_PROGRAM_ID);

    // Build and send transaction
    const signature = await this.program.methods
      .claimVestedV6()
      .accounts({
        user: this.wallet.publicKey,
        nftMint: params.nftMint,
        userNftAta: params.userNftAta,
        userDefaiAta: userDefaiAta,
        escrowDefaiAta: escrowDefaiAta,
        defaiMint: defaiMint,
        config: configPda,
        escrow: escrowPda,
        vestingState: params.vestingStateAddress,
        tokenProgram2022: TOKEN_2022_PROGRAM_ID,
      })
      .rpc();

    return signature;
  }

  /**
   * Redeem NFT V6 - Burns NFT and releases tokens from vesting
   *
   * @param {RedeemParams} params - Redeem parameters
   * @returns {Promise<string>} Transaction signature
   */
  async redeemV6(params) {
    if (!this.wallet.publicKey) throw new Error('Wallet not connected');

    const config = await this.getConfig();
    if (!config) throw new Error('Failed to load config');

    // Get PDAs
    const [configPda] = this.getConfigPDA();
    const [escrowPda] = this.getEscrowPDA();
    const [bonusStatePda] = this.getBonusStateV6PDA(params.nftMint);
    const [vestingStatePda] = this.getVestingStateV6PDA(params.nftMint);

    const defaiMint = new PublicKey(config.newMint);
    const userDefaiAta = findAta(defaiMint, this.wallet.publicKey, TOKEN_2022_PROGRAM_ID);
    const escrowDefaiAta = findAta(defaiMint, escrowPda, TOKEN_2022_PROGRAM_ID);

    // Build and send transaction
    const signature = await this.program.methods
      .redeemV6()
      .accounts({
        user: this.wallet.publicKey,
        nftMint: params.nftMint,
        userNftAta: params.userNftAta,
        userDefaiAta: userDefaiAta,
        escrowDefaiAta: escrowDefaiAta,
        defaiMint: defaiMint,
        config: configPda,
        escrow: escrowPda,
        bonusState: bonusStatePda,
        vestingState: vestingStatePda,
        systemProgram: SystemProgram.programId,
        tokenProgram2022: TOKEN_2022_PROGRAM_ID,
      })
      .rpc();

    return signature;
  }
}
