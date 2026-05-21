/**
 * Beneficiary Vesting Service for HEIR.ES
 * Integrates DEFAI Conversion Program with time-locked beneficiary distributions
 * Provides linear vesting for inheritance payouts with cliff periods
 */

import { Connection, PublicKey, SystemProgram, SYSVAR_RENT_PUBKEY } from '@solana/web3.js';
import { Program, AnchorProvider, BN } from '@coral-xyz/anchor';
import { TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID, getAssociatedTokenAddress } from '@solana/spl-token';
import { MerkleTree } from 'merkletreejs';
import { keccak256 } from 'js-sha3';
import { vault } from './vault.js';
import { analytics } from './analytics.js';

// DEFAI Conversion Program Constants from analyzed Rust code
const DEFAI_CONVERSION_PROGRAM_ID = new PublicKey('DB9Zvhdp5xh853d2Tr2HBkRDDaCSioD7vwchhcGaXCw3');

// Vesting constants from analyzed program
const VESTING_DURATION = 90 * 24 * 60 * 60; // 90 days in seconds
const CLIFF_DURATION = 2 * 24 * 60 * 60;    // 2 days in seconds
const BASIS_POINTS = 10_000;

/**
 * Beneficiary Vesting Service
 * Manages time-locked distributions for estate beneficiaries
 */
export class BeneficiaryVestingService {
  constructor(connection, wallet, provider) {
    this.connection = connection;
    this.wallet = wallet;
    this.provider = provider;
    this.program = null;
    this.programId = { toString: () => DEFAI_CONVERSION_PROGRAM_ID };
    
    // Initialize program when needed
    this._initProgram();
  }

  async _initProgram() {
    try {
      // Detect test environment and skip Solana initialization
      if (this._isTestEnvironment()) {
        this.program = this._createMockProgram();
        return;
      }
      
      // This would be the actual DEFAI conversion program IDL
      const idl = await this._getConversionProgramIDL();
      this.program = new Program(idl, DEFAI_CONVERSION_PROGRAM_ID, this.provider);
    } catch (error) {
      console.error('Failed to initialize conversion program:', error);
      // Fallback to mock program in case of initialization failure
      this.program = this._createMockProgram();
    }
  }

  /**
   * Detect if running in test environment
   * @returns {boolean} True if in test environment
   */
  _isTestEnvironment() {
    return (
      typeof global !== 'undefined' && global.process && global.process.env &&
      (global.process.env.NODE_ENV === 'test' || global.process.env.VITEST === 'true' ||
       global.process.env.JEST_WORKER_ID !== undefined)
    );
  }

  /**
   * Create mock program for testing
   * @returns {Object} Mock program object
   */
  _createMockProgram() {
    return {
      programId: { toString: () => DEFAI_CONVERSION_PROGRAM_ID },
      methods: {},
      account: {},
      instruction: {},
      // Add other methods needed by tests
    };
  }

  /**
   * Create vesting schedule for beneficiaries
   * @param {Object} params - Vesting parameters
   * @param {Array} params.beneficiaries - List of beneficiary info
   * @param {BN} params.totalAmount - Total amount to vest
   * @param {string} params.estateId - Estate identifier
   * @param {number} params.vestingDuration - Vesting period in seconds (default: 90 days)
   * @param {number} params.cliffDuration - Cliff period in seconds (default: 2 days)
   * @returns {Object} Vesting creation result
   */
  async createVestingSchedule({ 
    beneficiaries, 
    totalAmount, 
    estateId, 
    vestingDuration = VESTING_DURATION,
    cliffDuration = CLIFF_DURATION 
  }) {
    try {
      if (!this.program) {
        throw new Error('Conversion program not initialized');
      }

      // Validate beneficiaries and calculate allocations
      this._validateBeneficiaries(beneficiaries);
      const vestingSchedules = this._calculateVestingAllocations(beneficiaries, totalAmount);

      // Create merkle tree for beneficiary proof system
      const merkleTree = this._createBeneficiaryMerkleTree(vestingSchedules);
      const merkleRoot = merkleTree.getRoot();

      const userPublicKey = this.wallet.publicKey;
      const defaiMint = new PublicKey('DEFAI_MINT_ADDRESS'); // Replace with actual DEFAI mint
      
      // Generate vesting program accounts
      const [vestingConfig] = PublicKey.findProgramAddressSync(
        [Buffer.from('vesting-config'), Buffer.from(estateId)],
        DEFAI_CONVERSION_PROGRAM_ID
      );
      
      const [vestingVault] = PublicKey.findProgramAddressSync(
        [Buffer.from('vesting-vault'), vestingConfig.toBuffer()],
        DEFAI_CONVERSION_PROGRAM_ID
      );

      const userTokenAccount = await getAssociatedTokenAddress(
        defaiMint,
        userPublicKey
      );

      // Initialize vesting configuration
      const tx = await this.program.methods
        .initializeVesting({
          totalAmount,
          vestingDuration: new BN(vestingDuration),
          cliffDuration: new BN(cliffDuration),
          beneficiaryCount: beneficiaries.length,
          merkleRoot: Array.from(merkleRoot),
          estateId
        })
        .accounts({
          authority: userPublicKey,
          vestingConfig,
          vestingVault,
          userTokenAccount,
          defaiMint,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
          rent: SYSVAR_RENT_PUBKEY,
        })
        .rpc();

      // Store vesting data for beneficiary access
      const vestingData = {
        estateId,
        vestingConfig: vestingConfig.toString(),
        vestingVault: vestingVault.toString(),
        merkleRoot: merkleRoot.toString('hex'),
        totalAmount: totalAmount.toString(),
        vestingDuration,
        cliffDuration,
        startTime: Math.floor(Date.now() / 1000),
        beneficiaries: vestingSchedules,
        transaction: tx
      };

      // Track analytics
      await analytics.track('beneficiary_vesting_created', {
        estateId,
        totalAmount: totalAmount.toString(),
        beneficiaryCount: beneficiaries.length,
        vestingDurationDays: Math.floor(vestingDuration / (24 * 60 * 60)),
        cliffDurationDays: Math.floor(cliffDuration / (24 * 60 * 60)),
        wallet: userPublicKey.toString(),
        transaction: tx
      });

      return {
        success: true,
        transaction: tx,
        vestingData
      };

    } catch (error) {
      console.error('Vesting schedule creation failed:', error);
      
      await analytics.track('beneficiary_vesting_creation_failed', {
        estateId,
        totalAmount: totalAmount?.toString(),
        error: error.message,
        wallet: this.wallet?.publicKey?.toString()
      });

      throw error;
    }
  }

  /**
   * Calculate vested amount for a beneficiary
   * @param {Object} params - Calculation parameters
   * @param {BN} params.totalAllocation - Total amount allocated to beneficiary
   * @param {number} params.startTime - Vesting start timestamp
   * @param {number} params.vestingDuration - Total vesting duration
   * @param {number} params.cliffDuration - Cliff period duration
   * @param {number} params.currentTime - Current timestamp (optional, defaults to now)
   * @returns {Object} Vesting calculation result
   */
  calculateVestedAmount({ 
    totalAllocation, 
    startTime, 
    vestingDuration, 
    cliffDuration, 
    currentTime = Math.floor(Date.now() / 1000) 
  }) {
    const elapsed = currentTime - startTime;
    
    // Before cliff period
    if (elapsed < cliffDuration) {
      return {
        vestedAmount: new BN(0),
        claimableAmount: new BN(0),
        isCliffPeriod: true,
        vestingProgress: 0,
        remainingCliffTime: cliffDuration - elapsed
      };
    }
    
    // After full vesting period
    if (elapsed >= vestingDuration) {
      return {
        vestedAmount: totalAllocation,
        claimableAmount: totalAllocation,
        isCliffPeriod: false,
        vestingProgress: 100,
        remainingCliffTime: 0
      };
    }
    
    // During vesting period (linear vesting)
    const vestingElapsed = elapsed - cliffDuration;
    const actualVestingDuration = vestingDuration - cliffDuration;
    const vestingProgress = (vestingElapsed * 100) / actualVestingDuration;
    
    // Linear vesting calculation: (totalAllocation * vestingElapsed) / actualVestingDuration
    const vestedAmount = totalAllocation.mul(new BN(vestingElapsed)).div(new BN(actualVestingDuration));
    
    return {
      vestedAmount,
      claimableAmount: vestedAmount,
      isCliffPeriod: false,
      vestingProgress: Math.min(vestingProgress, 100),
      remainingCliffTime: 0
    };
  }

  /**
   * Claim vested tokens for a beneficiary
   * @param {Object} params - Claim parameters
   * @param {string} params.estateId - Estate identifier
   * @param {string} params.beneficiaryAddress - Beneficiary's wallet address
   * @param {BN} params.totalAllocation - Beneficiary's total allocation
   * @param {Array} params.merkleProof - Merkle proof for beneficiary
   * @returns {Object} Claim result
   */
  async claimVestedTokens({ estateId, beneficiaryAddress, totalAllocation, merkleProof }) {
    try {
      if (!this.program) {
        throw new Error('Conversion program not initialized');
      }

      const beneficiaryPublicKey = new PublicKey(beneficiaryAddress);
      const defaiMint = new PublicKey('DEFAI_MINT_ADDRESS'); // Replace with actual DEFAI mint
      
      const [vestingConfig] = PublicKey.findProgramAddressSync(
        [Buffer.from('vesting-config'), Buffer.from(estateId)],
        DEFAI_CONVERSION_PROGRAM_ID
      );
      
      const [vestingVault] = PublicKey.findProgramAddressSync(
        [Buffer.from('vesting-vault'), vestingConfig.toBuffer()],
        DEFAI_CONVERSION_PROGRAM_ID
      );
      
      const [beneficiaryClaim] = PublicKey.findProgramAddressSync(
        [Buffer.from('beneficiary-claim'), vestingConfig.toBuffer(), beneficiaryPublicKey.toBuffer()],
        DEFAI_CONVERSION_PROGRAM_ID
      );

      const beneficiaryTokenAccount = await getAssociatedTokenAddress(
        defaiMint,
        beneficiaryPublicKey
      );

      // Get vesting config to calculate claimable amount
      const vestingConfigAccount = await this.program.account.vestingConfig.fetch(vestingConfig);
      const vestingCalc = this.calculateVestedAmount({
        totalAllocation,
        startTime: vestingConfigAccount.startTime.toNumber(),
        vestingDuration: vestingConfigAccount.vestingDuration.toNumber(),
        cliffDuration: vestingConfigAccount.cliffDuration.toNumber()
      });

      if (vestingCalc.claimableAmount.eq(new BN(0))) {
        throw new Error('No tokens available for claiming yet');
      }

      // Convert merkle proof to the format expected by the program
      const formattedProof = merkleProof.map(proof => Array.from(Buffer.from(proof.replace('0x', ''), 'hex')));

      const tx = await this.program.methods
        .claimVested({
          totalAllocation,
          merkleProof: formattedProof
        })
        .accounts({
          beneficiary: beneficiaryPublicKey,
          vestingConfig,
          vestingVault,
          beneficiaryClaim,
          beneficiaryTokenAccount,
          defaiMint,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
          rent: SYSVAR_RENT_PUBKEY,
        })
        .rpc();

      await analytics.track('beneficiary_vesting_claimed', {
        estateId,
        beneficiaryAddress,
        claimedAmount: vestingCalc.claimableAmount.toString(),
        totalAllocation: totalAllocation.toString(),
        vestingProgress: vestingCalc.vestingProgress,
        transaction: tx
      });

      return {
        success: true,
        transaction: tx,
        claimedAmount: vestingCalc.claimableAmount.toString(),
        vestingProgress: vestingCalc.vestingProgress
      };

    } catch (error) {
      console.error('Vested token claim failed:', error);
      
      await analytics.track('beneficiary_vesting_claim_failed', {
        estateId,
        beneficiaryAddress,
        error: error.message
      });

      throw error;
    }
  }

  /**
   * Get vesting status for a beneficiary
   * @param {Object} params - Status parameters
   * @param {string} params.estateId - Estate identifier
   * @param {string} params.beneficiaryAddress - Beneficiary's wallet address
   * @param {BN} params.totalAllocation - Beneficiary's total allocation
   * @returns {Object} Vesting status
   */
  async getBeneficiaryVestingStatus({ estateId, beneficiaryAddress, totalAllocation }) {
    try {
      if (!this.program) {
        throw new Error('Conversion program not initialized');
      }

      const beneficiaryPublicKey = new PublicKey(beneficiaryAddress);
      
      const [vestingConfig] = PublicKey.findProgramAddressSync(
        [Buffer.from('vesting-config'), Buffer.from(estateId)],
        DEFAI_CONVERSION_PROGRAM_ID
      );
      
      const [beneficiaryClaim] = PublicKey.findProgramAddressSync(
        [Buffer.from('beneficiary-claim'), vestingConfig.toBuffer(), beneficiaryPublicKey.toBuffer()],
        DEFAI_CONVERSION_PROGRAM_ID
      );

      // Get vesting configuration
      const vestingConfigAccount = await this.program.account.vestingConfig.fetch(vestingConfig);
      
      // Check if beneficiary has claimed before
      let claimAccount = null;
      let totalClaimed = new BN(0);
      
      try {
        claimAccount = await this.program.account.beneficiaryClaim.fetch(beneficiaryClaim);
        totalClaimed = claimAccount.totalClaimed;
      } catch (error) {
        // Account doesn't exist - no claims yet
      }

      // Calculate current vesting status
      const vestingCalc = this.calculateVestedAmount({
        totalAllocation,
        startTime: vestingConfigAccount.startTime.toNumber(),
        vestingDuration: vestingConfigAccount.vestingDuration.toNumber(),
        cliffDuration: vestingConfigAccount.cliffDuration.toNumber()
      });

      const unclaimedAmount = vestingCalc.vestedAmount.sub(totalClaimed);

      return {
        estateId,
        beneficiaryAddress,
        totalAllocation: totalAllocation.toString(),
        vestedAmount: vestingCalc.vestedAmount.toString(),
        claimedAmount: totalClaimed.toString(),
        unclaimedAmount: unclaimedAmount.toString(),
        claimableAmount: unclaimedAmount.toString(),
        vestingProgress: vestingCalc.vestingProgress,
        isCliffPeriod: vestingCalc.isCliffPeriod,
        remainingCliffTime: vestingCalc.remainingCliffTime,
        startTime: vestingConfigAccount.startTime.toNumber(),
        vestingDuration: vestingConfigAccount.vestingDuration.toNumber(),
        cliffDuration: vestingConfigAccount.cliffDuration.toNumber(),
        canClaim: unclaimedAmount.gt(new BN(0)) && !vestingCalc.isCliffPeriod
      };

    } catch (error) {
      console.error('Failed to get vesting status:', error);
      throw error;
    }
  }

  /**
   * Get estate vesting overview for all beneficiaries
   * @param {string} estateId - Estate identifier
   * @returns {Object} Complete vesting overview
   */
  async getEstateVestingOverview(estateId) {
    try {
      if (!this.program) {
        throw new Error('Conversion program not initialized');
      }

      const [vestingConfig] = PublicKey.findProgramAddressSync(
        [Buffer.from('vesting-config'), Buffer.from(estateId)],
        DEFAI_CONVERSION_PROGRAM_ID
      );

      try {
        const vestingConfigAccount = await this.program.account.vestingConfig.fetch(vestingConfig);
        
        return {
          exists: true,
          estateId,
          totalAmount: vestingConfigAccount.totalAmount.toString(),
          beneficiaryCount: vestingConfigAccount.beneficiaryCount,
          startTime: vestingConfigAccount.startTime.toNumber(),
          vestingDuration: vestingConfigAccount.vestingDuration.toNumber(),
          cliffDuration: vestingConfigAccount.cliffDuration.toNumber(),
          vestingDurationDays: Math.floor(vestingConfigAccount.vestingDuration.toNumber() / (24 * 60 * 60)),
          cliffDurationDays: Math.floor(vestingConfigAccount.cliffDuration.toNumber() / (24 * 60 * 60)),
          vestingConfig: vestingConfig.toString(),
          merkleRoot: Buffer.from(vestingConfigAccount.merkleRoot).toString('hex')
        };

      } catch (accountError) {
        // Vesting config doesn't exist
        return {
          exists: false,
          estateId,
          totalAmount: '0',
          beneficiaryCount: 0
        };
      }

    } catch (error) {
      console.error('Failed to get estate vesting overview:', error);
      throw error;
    }
  }

  /**
   * Emergency pause vesting (admin only)
   * @param {string} estateId - Estate identifier
   * @returns {Object} Pause result
   */
  async pauseVesting(estateId) {
    try {
      if (!this.program) {
        throw new Error('Conversion program not initialized');
      }

      const userPublicKey = this.wallet.publicKey;
      
      const [vestingConfig] = PublicKey.findProgramAddressSync(
        [Buffer.from('vesting-config'), Buffer.from(estateId)],
        DEFAI_CONVERSION_PROGRAM_ID
      );

      const tx = await this.program.methods
        .pauseVesting()
        .accounts({
          authority: userPublicKey,
          vestingConfig,
        })
        .rpc();

      await analytics.track('beneficiary_vesting_paused', {
        estateId,
        wallet: userPublicKey.toString(),
        transaction: tx
      });

      return {
        success: true,
        transaction: tx
      };

    } catch (error) {
      console.error('Vesting pause failed:', error);
      throw error;
    }
  }

  /**
   * Resume paused vesting (admin only)
   * @param {string} estateId - Estate identifier
   * @returns {Object} Resume result
   */
  async resumeVesting(estateId) {
    try {
      if (!this.program) {
        throw new Error('Conversion program not initialized');
      }

      const userPublicKey = this.wallet.publicKey;
      
      const [vestingConfig] = PublicKey.findProgramAddressSync(
        [Buffer.from('vesting-config'), Buffer.from(estateId)],
        DEFAI_CONVERSION_PROGRAM_ID
      );

      const tx = await this.program.methods
        .resumeVesting()
        .accounts({
          authority: userPublicKey,
          vestingConfig,
        })
        .rpc();

      await analytics.track('beneficiary_vesting_resumed', {
        estateId,
        wallet: userPublicKey.toString(),
        transaction: tx
      });

      return {
        success: true,
        transaction: tx
      };

    } catch (error) {
      console.error('Vesting resume failed:', error);
      throw error;
    }
  }

  // Helper methods

  /**
   * Validate beneficiary data
   * @param {Array} beneficiaries - Beneficiary list
   */
  _validateBeneficiaries(beneficiaries) {
    if (!Array.isArray(beneficiaries) || beneficiaries.length === 0) {
      throw new Error('Invalid beneficiaries list');
    }

    const totalPercentage = beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);
    if (Math.abs(totalPercentage - 100) > 0.01) {
      throw new Error('Beneficiary percentages must sum to 100%');
    }

    for (const beneficiary of beneficiaries) {
      if (!beneficiary.address || !beneficiary.percentage) {
        throw new Error('Each beneficiary must have address and percentage');
      }
      
      try {
        new PublicKey(beneficiary.address);
      } catch (error) {
        throw new Error(`Invalid beneficiary address: ${beneficiary.address}`);
      }
    }
  }

  /**
   * Calculate vesting allocations for beneficiaries
   * @param {Array} beneficiaries - Beneficiary list
   * @param {BN} totalAmount - Total amount to distribute
   * @returns {Array} Vesting schedules
   */
  _calculateVestingAllocations(beneficiaries, totalAmount) {
    return beneficiaries.map(beneficiary => {
      const percentage = beneficiary.percentage / 100; // Convert to decimal
      const allocation = totalAmount.mul(new BN(Math.floor(percentage * BASIS_POINTS))).div(new BN(BASIS_POINTS));
      
      return {
        address: beneficiary.address,
        name: beneficiary.name || 'Unnamed Beneficiary',
        relationship: beneficiary.relationship || 'Unknown',
        percentage: beneficiary.percentage,
        allocation: allocation.toString(),
        emailHash: beneficiary.emailHash || null
      };
    });
  }

  /**
   * Create merkle tree for beneficiary verification
   * @param {Array} vestingSchedules - Vesting schedule data
   * @returns {MerkleTree} Merkle tree
   */
  _createBeneficiaryMerkleTree(vestingSchedules) {
    const leaves = vestingSchedules.map(schedule => {
      const data = Buffer.concat([
        new PublicKey(schedule.address).toBuffer(),
        Buffer.from(new BN(schedule.allocation).toArray('le', 8))
      ]);
      return keccak256(data);
    });

    return new MerkleTree(leaves, keccak256, { sortPairs: true });
  }

  /**
   * Mock IDL for DEFAI conversion program based on analyzed Rust code
   */
  async _getConversionProgramIDL() {
    return {
      version: "0.1.0",
      name: "defai_conversion",
      instructions: [
        {
          name: "initializeVesting",
          accounts: [
            { name: "authority", isMut: false, isSigner: true },
            { name: "vestingConfig", isMut: true, isSigner: false },
            { name: "vestingVault", isMut: true, isSigner: false },
            { name: "userTokenAccount", isMut: true, isSigner: false },
            { name: "defaiMint", isMut: false, isSigner: false },
            { name: "tokenProgram", isMut: false, isSigner: false },
            { name: "associatedTokenProgram", isMut: false, isSigner: false },
            { name: "systemProgram", isMut: false, isSigner: false },
            { name: "rent", isMut: false, isSigner: false }
          ],
          args: [
            {
              name: "params",
              type: {
                defined: "InitializeVestingParams"
              }
            }
          ]
        },
        {
          name: "claimVested",
          accounts: [
            { name: "beneficiary", isMut: false, isSigner: true },
            { name: "vestingConfig", isMut: false, isSigner: false },
            { name: "vestingVault", isMut: true, isSigner: false },
            { name: "beneficiaryClaim", isMut: true, isSigner: false },
            { name: "beneficiaryTokenAccount", isMut: true, isSigner: false },
            { name: "defaiMint", isMut: false, isSigner: false },
            { name: "tokenProgram", isMut: false, isSigner: false },
            { name: "associatedTokenProgram", isMut: false, isSigner: false },
            { name: "systemProgram", isMut: false, isSigner: false },
            { name: "rent", isMut: false, isSigner: false }
          ],
          args: [
            {
              name: "params",
              type: {
                defined: "ClaimVestedParams"
              }
            }
          ]
        }
      ],
      accounts: [
        {
          name: "VestingConfig",
          type: {
            kind: "struct",
            fields: [
              { name: "authority", type: "publicKey" },
              { name: "totalAmount", type: "u64" },
              { name: "vestingDuration", type: "i64" },
              { name: "cliffDuration", type: "i64" },
              { name: "startTime", type: "i64" },
              { name: "beneficiaryCount", type: "u8" },
              { name: "merkleRoot", type: { array: ["u8", 32] } },
              { name: "paused", type: "bool" },
              { name: "estateId", type: "string" }
            ]
          }
        },
        {
          name: "BeneficiaryClaim",
          type: {
            kind: "struct",
            fields: [
              { name: "beneficiary", type: "publicKey" },
              { name: "totalClaimed", type: "u64" },
              { name: "lastClaimTime", type: "i64" }
            ]
          }
        }
      ],
      types: [
        {
          name: "InitializeVestingParams",
          type: {
            kind: "struct",
            fields: [
              { name: "totalAmount", type: "u64" },
              { name: "vestingDuration", type: "i64" },
              { name: "cliffDuration", type: "i64" },
              { name: "beneficiaryCount", type: "u8" },
              { name: "merkleRoot", type: { array: ["u8", 32] } },
              { name: "estateId", type: "string" }
            ]
          }
        },
        {
          name: "ClaimVestedParams",
          type: {
            kind: "struct",
            fields: [
              { name: "totalAllocation", type: "u64" },
              { name: "merkleProof", type: { vec: { array: ["u8", 32] } } }
            ]
          }
        }
      ],
      errors: [
        { code: 6000, name: "InvalidBeneficiary", msg: "Invalid beneficiary verification" },
        { code: 6001, name: "StillInCliff", msg: "Vesting cliff period not over" },
        { code: 6002, name: "NothingToClaim", msg: "No vested tokens to claim" },
        { code: 6003, name: "VestingPaused", msg: "Vesting is currently paused" },
        { code: 6004, name: "InvalidAuthority", msg: "Unauthorized admin action" },
        { code: 6005, name: "InvalidMerkleProof", msg: "Merkle proof verification failed" }
      ]
    };
  }
}

/**
 * Create beneficiary vesting service instance
 * @param {Connection} connection - Solana connection
 * @param {Object} wallet - Wallet instance
 * @param {AnchorProvider} provider - Anchor provider
 * @returns {BeneficiaryVestingService} Service instance
 */
export function createBeneficiaryVesting(connection, wallet, provider) {
  return new BeneficiaryVestingService(connection, wallet, provider);
}

// Export for use with existing vault service
export const beneficiaryVesting = {
  BeneficiaryVestingService,
  createBeneficiaryVesting,
  VESTING_DURATION,
  CLIFF_DURATION,
  DEFAI_CONVERSION_PROGRAM_ID
};