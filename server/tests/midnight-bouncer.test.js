/**
 * Midnight Bouncer Service Tests
 * 
 * Tests for the Midnight privacy layer bouncer service.
 */

import { jest } from '@jest/globals';

// Mock environment before importing the service
const originalEnv = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { ...originalEnv };
});

afterEach(() => {
  process.env = originalEnv;
});

describe('Midnight Bouncer Service', () => {
  
  describe('isMidnightEnabled', () => {
    it('should return false when MIDNIGHT_ENABLED is not set', async () => {
      delete process.env.MIDNIGHT_ENABLED;
      delete process.env.MIDNIGHT_ADMIN_MNEMONIC;
      
      const { isMidnightEnabled } = await import('../services/midnightBouncer.js');
      expect(isMidnightEnabled()).toBe(false);
    });

    it('should return false when MIDNIGHT_ENABLED is false', async () => {
      process.env.MIDNIGHT_ENABLED = 'false';
      process.env.MIDNIGHT_ADMIN_MNEMONIC = 'test mnemonic';
      
      const { isMidnightEnabled } = await import('../services/midnightBouncer.js');
      expect(isMidnightEnabled()).toBe(false);
    });

    it('should return false when MIDNIGHT_ADMIN_MNEMONIC is not set', async () => {
      process.env.MIDNIGHT_ENABLED = 'true';
      delete process.env.MIDNIGHT_ADMIN_MNEMONIC;
      
      const { isMidnightEnabled } = await import('../services/midnightBouncer.js');
      expect(isMidnightEnabled()).toBe(false);
    });

    it('should return true when both MIDNIGHT_ENABLED and MIDNIGHT_ADMIN_MNEMONIC are set', async () => {
      process.env.MIDNIGHT_ENABLED = 'true';
      process.env.MIDNIGHT_ADMIN_MNEMONIC = 'word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12 word13 word14 word15 word16 word17 word18 word19 word20 word21 word22 word23 word24';
      
      const { isMidnightEnabled } = await import('../services/midnightBouncer.js');
      expect(isMidnightEnabled()).toBe(true);
    });
  });

  describe('getMidnightBouncer', () => {
    it('should return null when Midnight is disabled', async () => {
      process.env.MIDNIGHT_ENABLED = 'false';
      
      const { getMidnightBouncer } = await import('../services/midnightBouncer.js');
      expect(getMidnightBouncer()).toBeNull();
    });

    it('should return bouncer instance when Midnight is enabled', async () => {
      process.env.MIDNIGHT_ENABLED = 'true';
      process.env.MIDNIGHT_ADMIN_MNEMONIC = 'test mnemonic words here';
      process.env.MIDNIGHT_RPC_URL = 'https://testnet-02.midnight.network';
      
      const { getMidnightBouncer } = await import('../services/midnightBouncer.js');
      const bouncer = getMidnightBouncer();
      
      expect(bouncer).not.toBeNull();
      expect(bouncer).toHaveProperty('storeVault');
      expect(bouncer).toHaveProperty('retrieveVault');
      expect(bouncer).toHaveProperty('generateBeneficiaryProof');
    });

    it('should return singleton instance', async () => {
      process.env.MIDNIGHT_ENABLED = 'true';
      process.env.MIDNIGHT_ADMIN_MNEMONIC = 'test mnemonic words here';
      
      const { getMidnightBouncer } = await import('../services/midnightBouncer.js');
      const bouncer1 = getMidnightBouncer();
      const bouncer2 = getMidnightBouncer();
      
      expect(bouncer1).toBe(bouncer2);
    });
  });

  describe('getMidnightHealth', () => {
    it('should return disabled status when Midnight is not enabled', async () => {
      process.env.MIDNIGHT_ENABLED = 'false';
      
      const { getMidnightHealth } = await import('../services/midnightBouncer.js');
      const health = await getMidnightHealth();
      
      expect(health.enabled).toBe(false);
      expect(health.initialized).toBe(false);
      expect(health.connected).toBe(false);
    });

    it('should return proper health when Midnight is enabled', async () => {
      process.env.MIDNIGHT_ENABLED = 'true';
      process.env.MIDNIGHT_ADMIN_MNEMONIC = 'test mnemonic words here';
      process.env.MIDNIGHT_RPC_URL = 'https://testnet-02.midnight.network';
      
      const { getMidnightHealth } = await import('../services/midnightBouncer.js');
      const health = await getMidnightHealth();
      
      expect(health.enabled).toBe(true);
      expect(health.hasMnemonic).toBe(true);
      expect(health.rpcUrl).toBe('https://testnet-02.midnight.network');
    });
  });

  describe('MidnightBouncerService operations', () => {
    let bouncer;

    beforeEach(async () => {
      process.env.MIDNIGHT_ENABLED = 'true';
      process.env.MIDNIGHT_ADMIN_MNEMONIC = 'test mnemonic for bouncer service testing';
      process.env.MIDNIGHT_RPC_URL = 'https://testnet-02.midnight.network';
      
      const { getMidnightBouncer } = await import('../services/midnightBouncer.js');
      bouncer = getMidnightBouncer();
    });

    describe('storeVault', () => {
      it('should store vault and return commitment', async () => {
        const userStableId = 'test-stable-id-123';
        const vaultId = 'vault-001';
        const vaultData = { beneficiaries: [], assets: [] };

        const result = await bouncer.storeVault(userStableId, vaultId, vaultData);

        expect(result.success).toBe(true);
        expect(result.commitment).toBeDefined();
        expect(result.commitment).toMatch(/^0x[a-f0-9]+$/);
        expect(result.timestamp).toBeDefined();
      });

      it('should generate different commitments for different vaults', async () => {
        const userStableId = 'test-stable-id-123';
        
        const result1 = await bouncer.storeVault(userStableId, 'vault-001', {});
        const result2 = await bouncer.storeVault(userStableId, 'vault-002', {});

        expect(result1.commitment).not.toBe(result2.commitment);
      });
    });

    describe('retrieveVault', () => {
      it('should return null data for non-existent vault (mock behavior)', async () => {
        const userStableId = 'test-stable-id-123';
        const vaultId = 'vault-001';

        const result = await bouncer.retrieveVault(userStableId, vaultId);

        expect(result.success).toBe(true);
        expect(result.data).toBeNull(); // Mock returns null
        expect(result.source).toBe('midnight');
      });
    });

    describe('vaultExists', () => {
      it('should return false for non-existent vault (mock behavior)', async () => {
        const userStableId = 'test-stable-id-123';
        const vaultId = 'vault-001';

        const exists = await bouncer.vaultExists(userStableId, vaultId);

        expect(exists).toBe(false);
      });
    });

    describe('generateBeneficiaryProof', () => {
      it('should generate proof with correct structure', async () => {
        const vaultId = 'vault-001';
        const claimantAddress = '0x1234567890abcdef1234567890abcdef12345678';

        const result = await bouncer.generateBeneficiaryProof(vaultId, claimantAddress);

        expect(result.proof).toBeDefined();
        expect(result.proof).toMatch(/^0x[a-f0-9]+$/);
        expect(result.commitment).toBeDefined();
        expect(result.verified).toBe(false); // Mock returns false
        expect(result.timestamp).toBeDefined();
        expect(result.expiresAt).toBeDefined();
        expect(result.expiresAt).toBeGreaterThan(result.timestamp);
      });
    });

    describe('generateShareRangeProof', () => {
      it('should generate range proof with correct structure', async () => {
        const vaultId = 'vault-001';
        const claimantAddress = '0x1234567890abcdef1234567890abcdef12345678';
        const minShare = 1000; // 10%
        const maxShare = 5000; // 50%

        const result = await bouncer.generateShareRangeProof(vaultId, claimantAddress, minShare, maxShare);

        expect(result.proof).toBeDefined();
        expect(result.proof).toMatch(/^0x[a-f0-9]+$/);
        expect(result.inRange).toBe(true); // Mock returns true
        expect(result.timestamp).toBeDefined();
      });
    });

    describe('recordProofOfLife', () => {
      it('should record POL and return commitment', async () => {
        const vaultId = 'vault-001';
        const userStableId = 'test-stable-id-123';

        const result = await bouncer.recordProofOfLife(vaultId, userStableId);

        expect(result.success).toBe(true);
        expect(result.commitment).toBeDefined();
        expect(result.commitment).toMatch(/^0x[a-f0-9]+$/);
        expect(result.timestamp).toBeDefined();
      });
    });

    describe('checkProofOfLifeExpired', () => {
      it('should check POL expiration', async () => {
        const vaultId = 'vault-001';
        const lockupPeriod = 31536000; // 1 year

        const result = await bouncer.checkProofOfLifeExpired(vaultId, lockupPeriod);

        expect(result.expired).toBe(false); // Mock returns false
        expect(result.proof).toBeDefined();
        expect(result.timestamp).toBeDefined();
      });
    });

    describe('generateSelectiveDisclosureProof', () => {
      it('should generate selective disclosure proof', async () => {
        const userStableId = 'test-stable-id-123';
        const claim = 'age_over_18';

        const result = await bouncer.generateSelectiveDisclosureProof(userStableId, claim);

        expect(result.proof).toBeDefined();
        expect(result.proof).toMatch(/^0x[a-f0-9]+$/);
        expect(result.claim).toBe(claim);
        expect(result.verified).toBe(false); // Mock returns false
        expect(result.timestamp).toBeDefined();
      });
    });
  });
});

