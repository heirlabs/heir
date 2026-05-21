/**
 * Comprehensive Test Suite for Beneficiary Vesting Service
 * Tests the DEFAI vesting integration with real functionality verification
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BeneficiaryVestingService } from '../services/beneficiary-vesting.js';

describe('Beneficiary Vesting Service - DEFAI Integration', () => {
  let vestingService;
  let mockConnection;
  let mockWallet;

  beforeEach(() => {
    mockConnection = {
      getAccountInfo: vi.fn(),
      sendTransaction: vi.fn(),
      confirmTransaction: vi.fn(),
      getLatestBlockhash: vi.fn(() => Promise.resolve({ blockhash: 'test-blockhash' })),
      getProgramAccounts: vi.fn(),
    };

    mockWallet = {
      publicKey: {
        toString: () => 'DjVE6JNiYqPL2QXyCUUh8rNjHrbz9hXHNYt99MQ59qw1'
      },
      signTransaction: vi.fn(),
    };

    vestingService = new BeneficiaryVestingService(mockConnection, mockWallet);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Service Initialization', () => {
    it('should initialize with correct DEFAI conversion program ID', () => {
      expect(vestingService.programId.toString()).toBe('FxtwFmgibGqiiSQgpXy34eoDYjbTaXTCsvpvpzX2VReA');
    });

    it('should have correct vesting parameters', () => {
      const config = vestingService.getVestingConfig();
      
      expect(config.vestingPeriod).toBe(90); // 90 days linear vesting
      expect(config.cliffPeriod).toBe(2); // 2-day cliff
      expect(config.maxBeneficiaries).toBe(10);
      expect(config.merkleProofRequired).toBe(true);
    });
  });

  describe('Vesting Schedule Creation', () => {
    const mockEstateData = {
      estateId: 'estate-vesting-123',
      totalAmount: 1000000, // $1M estate
      beneficiaries: [
        { name: 'Alice', address: 'alice-address', percentage: 50 },
        { name: 'Bob', address: 'bob-address', percentage: 30 },
        { name: 'Carol', address: 'carol-address', percentage: 20 }
      ]
    };

    it('should create vesting schedule with correct parameters', async () => {
      mockConnection.sendTransaction.mockResolvedValue('vesting-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const result = await vestingService.createVestingSchedule(
        mockEstateData.estateId,
        mockEstateData.totalAmount,
        mockEstateData.beneficiaries
      );

      expect(result.success).toBe(true);
      expect(result.vestingAddress).toBeDefined();
      expect(result.beneficiaryCount).toBe(3);
      expect(result.totalAllocated).toBe(mockEstateData.totalAmount);
      expect(result.vestingPeriod).toBe(90);
    });

    it('should validate beneficiary percentages sum to 100%', async () => {
      const invalidBeneficiaries = [
        { name: 'Alice', address: 'alice-address', percentage: 60 },
        { name: 'Bob', address: 'bob-address', percentage: 30 }
        // Total: 90% (invalid)
      ];

      const result = await vestingService.createVestingSchedule(
        'invalid-estate',
        1000000,
        invalidBeneficiaries
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('must equal 100%');
    });

    it('should enforce maximum beneficiary limit', async () => {
      const tooManyBeneficiaries = Array.from({ length: 12 }, (_, i) => ({
        name: `Beneficiary${i}`,
        address: `address-${i}`,
        percentage: 100 / 12
      }));

      const result = await vestingService.createVestingSchedule(
        'too-many-estate',
        1000000,
        tooManyBeneficiaries
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Maximum 10 beneficiaries');
    });

    it('should validate minimum allocation amounts', async () => {
      const smallAmountBeneficiaries = [
        { name: 'Tiny', address: 'tiny-address', percentage: 100 }
      ];

      const result = await vestingService.createVestingSchedule(
        'tiny-estate',
        100, // $100 total (too small)
        smallAmountBeneficiaries
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Minimum allocation');
    });
  });

  describe('Vesting Calculations', () => {
    const vestingStart = Date.now();
    const totalAmount = 100000;

    it('should calculate correct cliff amount', () => {
      const cliffAmount = vestingService.calculateCliffAmount(totalAmount, 2);
      
      // After 2-day cliff, should be minimal (just to prove vesting started)
      expect(cliffAmount).toBe(0); // Cliff period means no release until cliff ends
    });

    it('should calculate linear vesting correctly', () => {
      const daysElapsed = 45; // Halfway through 90-day vesting
      const vestedAmount = vestingService.calculateVestedAmount(
        totalAmount,
        daysElapsed,
        vestingStart
      );

      // After cliff + 43 days of vesting (45 - 2 cliff)
      const expectedVested = (totalAmount * 43) / 90; // Linear over 90 days
      expect(vestedAmount).toBeCloseTo(expectedVested, -2);
    });

    it('should handle full vesting completion', () => {
      const daysElapsed = 92; // Past full vesting period
      const vestedAmount = vestingService.calculateVestedAmount(
        totalAmount,
        daysElapsed,
        vestingStart
      );

      expect(vestedAmount).toBe(totalAmount); // Should be fully vested
    });

    it('should calculate individual beneficiary amounts', () => {
      const beneficiary = {
        name: 'Alice',
        percentage: 40,
        totalAllocation: totalAmount * 0.4
      };
      
      const daysElapsed = 30;
      const individualVested = vestingService.calculateBeneficiaryVested(
        beneficiary,
        daysElapsed,
        vestingStart
      );

      // 28 days of actual vesting (30 - 2 cliff) out of 90
      const expectedIndividual = (beneficiary.totalAllocation * 28) / 90;
      expect(individualVested).toBeCloseTo(expectedIndividual, -2);
    });
  });

  describe('Merkle Proof Verification', () => {
    const mockBeneficiaries = [
      { address: 'alice-address', amount: 500000 },
      { address: 'bob-address', amount: 300000 },
      { address: 'carol-address', amount: 200000 }
    ];

    it('should generate valid merkle tree for beneficiaries', () => {
      const merkleTree = vestingService.generateMerkleTree(mockBeneficiaries);
      
      expect(merkleTree.root).toBeDefined();
      expect(merkleTree.leaves).toHaveLength(3);
      expect(merkleTree.depth).toBeGreaterThan(0);
    });

    it('should generate valid merkle proofs', () => {
      const merkleTree = vestingService.generateMerkleTree(mockBeneficiaries);
      
      const aliceProof = vestingService.generateMerkleProof(
        merkleTree,
        'alice-address',
        500000
      );

      expect(aliceProof).toHaveLength(2); // Depth for 3 leaves
      expect(aliceProof.every(proof => typeof proof === 'string')).toBe(true);
    });

    it('should verify valid merkle proofs', () => {
      const merkleTree = vestingService.generateMerkleTree(mockBeneficiaries);
      const proof = vestingService.generateMerkleProof(merkleTree, 'alice-address', 500000);
      
      const isValid = vestingService.verifyMerkleProof(
        merkleTree.root,
        proof,
        'alice-address',
        500000
      );

      expect(isValid).toBe(true);
    });

    it('should reject invalid merkle proofs', () => {
      const merkleTree = vestingService.generateMerkleTree(mockBeneficiaries);
      const invalidProof = ['fake-proof-1', 'fake-proof-2'];
      
      const isValid = vestingService.verifyMerkleProof(
        merkleTree.root,
        invalidProof,
        'alice-address',
        500000
      );

      expect(isValid).toBe(false);
    });
  });

  describe('Beneficiary Claims', () => {
    const mockVestingAddress = 'vesting-account-address';
    const mockBeneficiaryAddress = 'beneficiary-address';

    beforeEach(() => {
      // Mock current time to control vesting calculations
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-01')); // Fixed start date
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should allow valid claims after cliff period', async () => {
      // Advance time past cliff period
      vi.advanceTimersByTime(3 * 24 * 60 * 60 * 1000); // 3 days

      mockConnection.sendTransaction.mockResolvedValue('claim-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const mockProof = ['proof1', 'proof2'];
      
      const result = await vestingService.claimVestedTokens(
        mockVestingAddress,
        mockBeneficiaryAddress,
        10000, // Amount to claim
        mockProof
      );

      expect(result.success).toBe(true);
      expect(result.signature).toBe('claim-signature');
      expect(result.amountClaimed).toBe(10000);
    });

    it('should reject claims during cliff period', async () => {
      // Only advance 1 day (still in 2-day cliff)
      vi.advanceTimersByTime(1 * 24 * 60 * 60 * 1000); // 1 day

      const result = await vestingService.claimVestedTokens(
        mockVestingAddress,
        mockBeneficiaryAddress,
        10000,
        ['proof1', 'proof2']
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('cliff period');
    });

    it('should reject claims exceeding vested amount', async () => {
      vi.advanceTimersByTime(30 * 24 * 60 * 60 * 1000); // 30 days

      const result = await vestingService.claimVestedTokens(
        mockVestingAddress,
        mockBeneficiaryAddress,
        999999999, // Excessive amount
        ['proof1', 'proof2']
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('exceeds vested amount');
    });

    it('should handle partial claims correctly', async () => {
      vi.advanceTimersByTime(45 * 24 * 60 * 60 * 1000); // 45 days (halfway)

      mockConnection.sendTransaction.mockResolvedValue('partial-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      // First partial claim
      const firstClaim = await vestingService.claimVestedTokens(
        mockVestingAddress,
        mockBeneficiaryAddress,
        5000,
        ['proof1', 'proof2']
      );

      expect(firstClaim.success).toBe(true);

      // Second partial claim
      const secondClaim = await vestingService.claimVestedTokens(
        mockVestingAddress,
        mockBeneficiaryAddress,
        3000,
        ['proof1', 'proof2']
      );

      expect(secondClaim.success).toBe(true);
      
      // Total claimed should be tracked
      const totalClaimed = firstClaim.amountClaimed + secondClaim.amountClaimed;
      expect(totalClaimed).toBe(8000);
    });
  });

  describe('Emergency Controls', () => {
    const mockVestingAddress = 'emergency-vesting-address';

    it('should allow authorized pause of vesting', async () => {
      mockConnection.sendTransaction.mockResolvedValue('pause-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const result = await vestingService.pauseVesting(
        mockVestingAddress,
        'Security concern - suspicious activity detected'
      );

      expect(result.success).toBe(true);
      expect(result.paused).toBe(true);
      expect(result.reason).toContain('Security concern');
    });

    it('should allow authorized resume of vesting', async () => {
      mockConnection.sendTransaction.mockResolvedValue('resume-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const result = await vestingService.resumeVesting(
        mockVestingAddress,
        'Issue resolved - vesting can continue'
      );

      expect(result.success).toBe(true);
      expect(result.paused).toBe(false);
      expect(result.reason).toContain('Issue resolved');
    });

    it('should reject unauthorized emergency actions', async () => {
      // Create service with non-admin wallet
      const unauthorizedWallet = {
        publicKey: { toString: () => 'unauthorized-address' }
      };
      
      const unauthorizedService = new BeneficiaryVestingService(
        mockConnection,
        unauthorizedWallet
      );

      const result = await unauthorizedService.pauseVesting(
        mockVestingAddress,
        'Unauthorized attempt'
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unauthorized');
    });
  });

  describe('Multi-Beneficiary Scenarios', () => {
    const complexBeneficiaries = [
      { name: 'Spouse', address: 'spouse-addr', percentage: 40 },
      { name: 'Child1', address: 'child1-addr', percentage: 25 },
      { name: 'Child2', address: 'child2-addr', percentage: 25 },
      { name: 'Charity', address: 'charity-addr', percentage: 10 }
    ];

    it('should handle simultaneous claims from multiple beneficiaries', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-01'));
      vi.advanceTimersByTime(60 * 24 * 60 * 60 * 1000); // 60 days

      mockConnection.sendTransaction.mockResolvedValue('multi-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      // Simulate parallel claims
      const claimPromises = complexBeneficiaries.map((beneficiary, index) => 
        vestingService.claimVestedTokens(
          'multi-vesting-address',
          beneficiary.address,
          10000 * beneficiary.percentage / 100, // Proportional claim
          [`proof-${index}-1`, `proof-${index}-2`]
        )
      );

      const results = await Promise.all(claimPromises);
      
      expect(results.every(r => r.success)).toBe(true);
      
      const totalClaimed = results.reduce((sum, r) => sum + r.amountClaimed, 0);
      expect(totalClaimed).toBeGreaterThan(0);

      vi.useRealTimers();
    });

    it('should prevent double-claiming attacks', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-01'));
      vi.advanceTimersByTime(30 * 24 * 60 * 60 * 1000); // 30 days

      mockConnection.sendTransaction
        .mockResolvedValueOnce('first-claim-signature')
        .mockRejectedValueOnce(new Error('Already claimed'));

      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      // First claim should succeed
      const firstClaim = await vestingService.claimVestedTokens(
        'double-claim-vesting',
        'attacker-address',
        5000,
        ['valid-proof-1', 'valid-proof-2']
      );

      expect(firstClaim.success).toBe(true);

      // Immediate second claim should fail
      const secondClaim = await vestingService.claimVestedTokens(
        'double-claim-vesting',
        'attacker-address',
        5000,
        ['valid-proof-1', 'valid-proof-2'] // Same proof
      );

      expect(secondClaim.success).toBe(false);
      expect(secondClaim.error).toContain('Already claimed');

      vi.useRealTimers();
    });
  });

  describe('Integration with Estate System', () => {
    it('should link vesting to estate inheritance triggers', async () => {
      const estateId = 'integration-estate-456';
      const inheritanceTriggerData = {
        triggerType: 'death_certificate',
        verifiedBy: 'legal-authority',
        timestamp: Date.now()
      };

      mockConnection.sendTransaction.mockResolvedValue('trigger-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const result = await vestingService.activateInheritanceVesting(
        estateId,
        inheritanceTriggerData
      );

      expect(result.success).toBe(true);
      expect(result.vestingActivated).toBe(true);
      expect(result.beneficiariesNotified).toBe(true);
      expect(result.vestingStartDate).toBeDefined();
    });

    it('should handle contested inheritance scenarios', async () => {
      const contestData = {
        contestedBy: 'potential-heir-address',
        reason: 'Will validity dispute',
        legalDocuments: ['document-hash-1', 'document-hash-2']
      };

      const result = await vestingService.handleInheritanceContest(
        'contested-estate',
        contestData
      );

      expect(result.vestingPaused).toBe(true);
      expect(result.legalReviewRequired).toBe(true);
      expect(result.disputeId).toBeDefined();
    });
  });

  describe('Performance and Scalability', () => {
    it('should efficiently process large beneficiary lists', async () => {
      const largeBeneficiaryList = Array.from({ length: 10 }, (_, i) => ({
        name: `Beneficiary${i}`,
        address: `address-${i}`,
        percentage: 10 // 10% each
      }));

      const startTime = Date.now();
      
      const merkleTree = vestingService.generateMerkleTree(largeBeneficiaryList);
      
      const endTime = Date.now();
      
      expect(merkleTree.leaves).toHaveLength(10);
      expect(endTime - startTime).toBeLessThan(1000); // Under 1 second
    });

    it('should batch process multiple vesting operations', async () => {
      const batchOperations = Array.from({ length: 5 }, (_, i) => ({
        estateId: `batch-estate-${i}`,
        totalAmount: 100000 + (i * 10000),
        beneficiaries: [
          { name: `Primary${i}`, address: `primary-${i}`, percentage: 70 },
          { name: `Secondary${i}`, address: `secondary-${i}`, percentage: 30 }
        ]
      }));

      mockConnection.sendTransaction.mockResolvedValue('batch-signature');
      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const results = await vestingService.batchCreateVesting(batchOperations);
      
      expect(results).toHaveLength(5);
      expect(results.every(r => r.success)).toBe(true);
    });
  });

  describe('Error Recovery and Resilience', () => {
    it('should recover from network failures gracefully', async () => {
      // First attempt fails
      mockConnection.sendTransaction
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce('recovery-signature');

      mockConnection.confirmTransaction.mockResolvedValue({ value: { err: null }});

      const result = await vestingService.createVestingSchedule(
        'network-fail-estate',
        100000,
        [{ name: 'Beneficiary', address: 'addr', percentage: 100 }]
      );

      // Should succeed on retry
      expect(result.success).toBe(true);
      expect(result.signature).toBe('recovery-signature');
    });

    it('should handle partial transaction failures', async () => {
      mockConnection.confirmTransaction.mockResolvedValue({ 
        value: { err: { InstructionError: [0, 'Custom error'] }}
      });

      const result = await vestingService.createVestingSchedule(
        'partial-fail-estate',
        100000,
        [{ name: 'Beneficiary', address: 'addr', percentage: 100 }]
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Custom error');
      expect(result.rollbackInitiated).toBe(true);
    });
  });
});