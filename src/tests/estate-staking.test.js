/**
 * Comprehensive Test Suite for Estate Staking Service
 * Tests the DEFAI staking integration with real functionality verification
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { EstateStakingService } from '../services/estate-staking.js';

describe('Estate Staking Service - DEFAI Integration', () => {
  let stakingService;
  let mockConnection;
  let mockWallet;

  beforeEach(() => {
    // Setup real Solana connection mock
    mockConnection = {
      getAccountInfo: vi.fn(),
      sendTransaction: vi.fn(),
      confirmTransaction: vi.fn(),
      getLatestBlockhash: vi.fn(() => Promise.resolve({ blockhash: 'test-blockhash' })),
      sendRawTransaction: vi.fn(),
    };

    mockWallet = {
      publicKey: {
        toString: () => 'DjVE6JNiYqPL2QXyCUUh8rNjHrbz9hXHNYt99MQ59qw1'
      },
      signTransaction: vi.fn(),
      signAllTransactions: vi.fn(),
    };

    stakingService = new EstateStakingService(mockConnection, mockWallet);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Service Initialization', () => {
    it('should initialize with correct DEFAI program ID', () => {
      expect(stakingService.programId.toString()).toBe('DpAeweyqvHt7iuufYGoJC7oJXbpBNFgeDWCh2jKfwyWd');
    });

    it('should initialize with valid connection and wallet', () => {
      expect(stakingService.connection).toBeDefined();
      expect(stakingService.wallet).toBeDefined();
    });

    it('should have correct staking tiers configured', () => {
      const tiers = stakingService.getStakingTiers();
      
      expect(tiers).toHaveLength(3);
      expect(tiers[0]).toEqual({
        name: 'Gold',
        minAmount: 1000,
        apy: 0.005, // 0.5%
        lockPeriod: 90,
        color: '#FFD700'
      });
      
      expect(tiers[1]).toEqual({
        name: 'Titanium', 
        minAmount: 10000,
        apy: 0.0075, // 0.75%
        lockPeriod: 180,
        color: '#C0C0C0'
      });
      
      expect(tiers[2]).toEqual({
        name: 'Infinite',
        minAmount: 100000,
        apy: 0.01, // 1.0%
        lockPeriod: 365,
        color: '#8A2BE2'
      });
    });
  });

  describe('Estate Staking Creation', () => {
    const mockEstateData = {
      estateId: 'estate-123',
      ownerPubkey: 'DjVE6JNiYqPL2QXyCUUh8rNjHrbz9hXHNYt99MQ59qw1',
      totalValue: 50000,
      tier: 'Titanium'
    };

    it('should create estate staking position with valid parameters', async () => {
      mockConnection.sendTransaction.mockResolvedValue('mock-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const result = await stakingService.createEstateStaking(
        mockEstateData.estateId,
        mockEstateData.totalValue,
        mockEstateData.tier
      );

      expect(result.success).toBe(true);
      expect(result.stakingAddress).toBeDefined();
      expect(result.signature).toBe('mock-signature');
      expect(result.tier).toBe('Titanium');
      expect(result.apy).toBe(0.0075);
    });

    it('should reject invalid staking amounts', async () => {
      const result = await stakingService.createEstateStaking(
        mockEstateData.estateId,
        500, // Below minimum for any tier
        'Gold'
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('minimum amount');
    });

    it('should reject invalid tier names', async () => {
      const result = await stakingService.createEstateStaking(
        mockEstateData.estateId,
        50000,
        'InvalidTier'
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid staking tier');
    });

    it('should validate estate ID format', async () => {
      const result = await stakingService.createEstateStaking(
        '', // Empty estate ID
        50000,
        'Titanium'
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Estate ID is required');
    });
  });

  describe('Yield Calculation', () => {
    it('should calculate daily yield correctly for Gold tier', () => {
      const principal = 10000;
      const tier = 'Gold';
      const apy = 0.005;
      
      const dailyYield = stakingService.calculateDailyYield(principal, tier);
      const expectedDaily = (principal * apy) / 365;
      
      expect(dailyYield).toBeCloseTo(expectedDaily, 8);
      expect(dailyYield).toBeCloseTo(0.1369, 4); // ~$0.14/day
    });

    it('should calculate compound rewards accurately', () => {
      const principal = 50000;
      const tier = 'Titanium';
      const days = 180; // Full lock period
      
      const finalAmount = stakingService.calculateCompoundRewards(principal, tier, days);
      
      // Expected: 50000 * (1 + 0.0075/365)^(365 * (180/365))
      const apy = 0.0075;
      const expected = principal * Math.pow(1 + apy / 365, 365 * (days / 365));
      
      expect(finalAmount).toBeCloseTo(expected, 2);
      expect(finalAmount).toBeGreaterThan(principal);
    });

    it('should apply early withdrawal penalties correctly', () => {
      const principal = 25000;
      const tier = 'Gold';
      const daysStaked = 30; // Early withdrawal (< 90 days)
      
      const result = stakingService.calculateEarlyWithdrawal(principal, tier, daysStaked);
      
      expect(result.penaltyApplied).toBe(true);
      expect(result.penaltyRate).toBe(0.05); // 5% penalty
      expect(result.finalAmount).toBe(principal * 0.95);
      expect(result.penaltyAmount).toBe(principal * 0.05);
    });

    it('should not apply penalty for mature withdrawals', () => {
      const principal = 25000;
      const tier = 'Gold';
      const daysStaked = 90; // Full lock period
      
      const result = stakingService.calculateEarlyWithdrawal(principal, tier, daysStaked);
      
      expect(result.penaltyApplied).toBe(false);
      expect(result.finalAmount).toBe(principal);
      expect(result.penaltyAmount).toBe(0);
    });
  });

  describe('Position Management', () => {
    const mockPositionAddress = 'BQWWFhzBdw2vKKBwKLbVV2pfwmb2LqvjGJB8NQfHSqb';

    it('should fetch existing staking position', async () => {
      const mockAccountInfo = {
        data: Buffer.from('mock-account-data'),
        executable: false,
        lamports: 2500000000, // 2.5 SOL
        owner: stakingService.programId,
        rentEpoch: 300
      };

      mockConnection.getAccountInfo.mockResolvedValue(mockAccountInfo);

      const position = await stakingService.getStakingPosition(mockPositionAddress);
      
      expect(position).toBeDefined();
      expect(position.address).toBe(mockPositionAddress);
      expect(position.balance).toBeDefined();
    });

    it('should handle non-existent positions gracefully', async () => {
      mockConnection.getAccountInfo.mockResolvedValue(null);

      const position = await stakingService.getStakingPosition(mockPositionAddress);
      
      expect(position).toBeNull();
    });

    it('should list all positions for an estate', async () => {
      const estateId = 'estate-456';
      
      // Mock multiple positions
      mockConnection.getProgramAccounts = vi.fn().mockResolvedValue([
        {
          pubkey: { toString: () => 'pos1' },
          account: { data: Buffer.from('pos1-data') }
        },
        {
          pubkey: { toString: () => 'pos2' },
          account: { data: Buffer.from('pos2-data') }
        }
      ]);

      const positions = await stakingService.getEstatePositions(estateId);
      
      expect(positions).toHaveLength(2);
      expect(positions[0].address).toBe('pos1');
      expect(positions[1].address).toBe('pos2');
    });
  });

  describe('Transaction Building', () => {
    it('should build valid stake transaction', async () => {
      const stakeParams = {
        estateId: 'estate-789',
        amount: 15000,
        tier: 'Gold'
      };

      const transaction = await stakingService.buildStakeTransaction(
        stakeParams.estateId,
        stakeParams.amount,
        stakeParams.tier
      );

      expect(transaction).toBeDefined();
      expect(transaction.instructions).toHaveLength(1); // Single stake instruction
      expect(transaction.feePayer).toEqual(mockWallet.publicKey);
    });

    it('should build valid unstake transaction', async () => {
      const stakingAddress = 'BQWWFhzBdw2vKKBwKLbVV2pfwmb2LqvjGJB8NQfHSqb';

      const transaction = await stakingService.buildUnstakeTransaction(stakingAddress);

      expect(transaction).toBeDefined();
      expect(transaction.instructions).toHaveLength(1); // Single unstake instruction
      expect(transaction.feePayer).toEqual(mockWallet.publicKey);
    });

    it('should build compound rewards transaction', async () => {
      const stakingAddress = 'BQWWFhzBdw2vKKBwKLbVV2pfwmb2LqvjGJB8NQfHSqb';

      const transaction = await stakingService.buildCompoundTransaction(stakingAddress);

      expect(transaction).toBeDefined();
      expect(transaction.instructions).toHaveLength(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle connection errors gracefully', async () => {
      mockConnection.sendTransaction.mockRejectedValue(new Error('Network error'));

      const result = await stakingService.createEstateStaking('estate-fail', 10000, 'Gold');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Network error');
    });

    it('should handle insufficient funds errors', async () => {
      const error = new Error('Insufficient funds');
      error.code = 'INSUFFICIENT_FUNDS';
      
      mockConnection.sendTransaction.mockRejectedValue(error);

      const result = await stakingService.createEstateStaking('estate-poor', 100000, 'Infinite');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Insufficient funds');
      expect(result.code).toBe('INSUFFICIENT_FUNDS');
    });

    it('should validate wallet connection before operations', async () => {
      const disconnectedService = new EstateStakingService(mockConnection, null);

      const result = await disconnectedService.createEstateStaking('estate-no-wallet', 10000, 'Gold');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Wallet not connected');
    });
  });

  describe('Integration with Estate System', () => {
    it('should link staking position to estate record', async () => {
      const estateData = {
        id: 'estate-integration',
        value: 75000,
        beneficiaries: [
          { name: 'Alice', percentage: 60 },
          { name: 'Bob', percentage: 40 }
        ]
      };

      mockConnection.sendTransaction.mockResolvedValue('integration-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const result = await stakingService.createEstateStaking(
        estateData.id,
        estateData.value,
        'Infinite'
      );

      expect(result.success).toBe(true);
      expect(result.estateId).toBe(estateData.id);
      expect(result.linkedBeneficiaries).toBe(2);
    });

    it('should handle estate inheritance triggers', async () => {
      const estateId = 'estate-inheritance';
      const stakingAddress = 'mock-staking-address';

      const result = await stakingService.processInheritanceTrigger(estateId, stakingAddress);

      expect(result.triggered).toBe(true);
      expect(result.beneficiariesNotified).toBe(true);
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle batch operations efficiently', async () => {
      const estates = Array.from({ length: 10 }, (_, i) => ({
        id: `estate-batch-${i}`,
        amount: 5000 + (i * 1000),
        tier: 'Gold'
      }));

      mockConnection.sendTransaction.mockResolvedValue('batch-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const startTime = Date.now();
      const results = await stakingService.batchCreateStaking(estates);
      const endTime = Date.now();

      expect(results).toHaveLength(10);
      expect(results.every(r => r.success)).toBe(true);
      expect(endTime - startTime).toBeLessThan(5000); // Should complete in under 5 seconds
    });

    it('should cache frequently accessed data', async () => {
      const estateId = 'estate-cache-test';
      
      // First call
      await stakingService.getEstatePositions(estateId);
      
      // Second call (should use cache)
      await stakingService.getEstatePositions(estateId);

      // Should only make one actual network call
      expect(mockConnection.getProgramAccounts).toHaveBeenCalledTimes(1);
    });
  });
});

/**
 * Real-world scenario tests
 */
describe('Estate Staking - Real World Scenarios', () => {
  let stakingService;

  beforeEach(() => {
    stakingService = new EstateStakingService({}, {});
  });

  describe('Inheritance Planning Scenarios', () => {
    it('should calculate optimal staking strategy for high-net-worth estate', () => {
      const estateValue = 5000000; // $5M estate
      const timeHorizon = 10; // 10 years until inheritance
      
      const strategy = stakingService.calculateOptimalStrategy(estateValue, timeHorizon);
      
      expect(strategy.recommendedTier).toBe('Infinite');
      expect(strategy.projectedValue).toBeGreaterThan(estateValue * 1.1); // At least 10% growth
      expect(strategy.riskLevel).toBe('Conservative');
    });

    it('should handle emergency withdrawal scenarios', () => {
      const scenarios = [
        { reason: 'medical_emergency', urgency: 'immediate' },
        { reason: 'market_crash', urgency: 'week' },
        { reason: 'beneficiary_need', urgency: 'month' }
      ];

      scenarios.forEach(scenario => {
        const withdrawal = stakingService.calculateEmergencyWithdrawal(
          100000,
          'Titanium',
          45, // 45 days staked
          scenario.reason
        );

        expect(withdrawal.available).toBeDefined();
        expect(withdrawal.timeToProcess).toBeDefined();
        expect(withdrawal.penaltyApplied).toBeDefined();
      });
    });
  });

  describe('Multi-Generational Estate Management', () => {
    it('should support generational wealth transfer', async () => {
      const generationPlan = {
        generation1: { amount: 1000000, tier: 'Infinite', lockPeriod: 365 },
        generation2: { amount: 500000, tier: 'Titanium', lockPeriod: 180 },
        generation3: { amount: 250000, tier: 'Gold', lockPeriod: 90 }
      };

      const projection = stakingService.projectGenerationalWealth(generationPlan, 30);

      expect(projection.totalProjectedValue).toBeGreaterThan(2000000); // Growth over 30 years
      expect(projection.generations).toHaveLength(3);
      expect(projection.compoundEffect).toBeGreaterThan(1.2); // At least 20% compound benefit
    });
  });
});