/**
 * Vault Migration Service Tests
 * 
 * Tests for the MongoDB to Midnight vault migration service.
 */

import { jest } from '@jest/globals';

// Mock environment
const originalEnv = process.env;

const registerMocks = ({ midnightEnabled } = { midnightEnabled: true }) => {
  jest.unstable_mockModule('../models/User.js', () => ({
    default: {
      findById: jest.fn().mockResolvedValue(mockUser),
      find: jest.fn().mockReturnValue({
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue([mockUser])
      }),
      countDocuments: jest.fn().mockResolvedValue(1),
      aggregate: jest.fn().mockResolvedValue([{ totalVaults: 2, userCount: 1 }])
    }
  }));

  jest.unstable_mockModule('../utils/logger.js', () => ({
    createLogger: () => ({
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn()
    })
  }));

  jest.unstable_mockModule('../services/midnightBouncer.js', () => ({
    getMidnightBouncer: () => (midnightEnabled ? mockBouncer : null),
    isMidnightEnabled: () => midnightEnabled
  }));
};

beforeEach(() => {
  jest.resetModules();
  process.env = { 
    ...originalEnv,
    MIDNIGHT_ENABLED: 'true',
    MIDNIGHT_ADMIN_MNEMONIC: 'test mnemonic for migration testing'
  };
  registerMocks({ midnightEnabled: true });
});

afterEach(() => {
  process.env = originalEnv;
});

// Mock User model
const mockUser = {
  _id: 'user-123',
  stableId: 'stable-id-123',
  vaults: [
    {
      id: 'vault-001',
      name: 'Primary Vault',
      data: 'encrypted-data-1',
      iv: 'iv-1',
      salt: 'salt-1',
      lastUpdated: new Date(),
      metadata: { type: 'standard' }
    },
    {
      id: 'vault-002',
      name: 'Secondary Vault',
      data: 'encrypted-data-2',
      iv: 'iv-2',
      salt: 'salt-2',
      lastUpdated: new Date(),
      metadata: { type: 'business' }
    }
  ]
};

const mockBouncer = {
  vaultExists: jest.fn().mockResolvedValue(false),
  storeVault: jest.fn().mockResolvedValue({
    success: true,
    commitment: '0x' + '1'.repeat(64),
    timestamp: Date.now()
  }),
  retrieveVault: jest.fn().mockResolvedValue({
    success: true,
    data: null
  })
};


describe('Vault Migration Service', () => {
  
  describe('MigrationStatus', () => {
    it('should export all status values', async () => {
      const { MigrationStatus } = await import('../services/vaultMigration.js');
      
      expect(MigrationStatus.PENDING).toBe('pending');
      expect(MigrationStatus.IN_PROGRESS).toBe('in_progress');
      expect(MigrationStatus.COMPLETED).toBe('completed');
      expect(MigrationStatus.FAILED).toBe('failed');
      expect(MigrationStatus.PARTIAL).toBe('partial');
      expect(MigrationStatus.SKIPPED).toBe('skipped');
    });
  });

  describe('getMigrationStatus', () => {
    it('should return ready status when Midnight is enabled', async () => {
      const { getMigrationStatus } = await import('../services/vaultMigration.js');
      
      const status = getMigrationStatus();
      
      expect(status.ready).toBe(true);
      expect(status.running).toBe(false);
    });

    it('should return not ready when Midnight is disabled', async () => {
      process.env.MIDNIGHT_ENABLED = 'false';
      jest.resetModules();
      registerMocks({ midnightEnabled: false });
      
      const { getMigrationStatus } = await import('../services/vaultMigration.js');
      
      const status = getMigrationStatus();
      
      expect(status.ready).toBe(false);
    });
  });

  describe('migrateVault', () => {
    it('should migrate a single vault successfully', async () => {
      mockBouncer.vaultExists.mockResolvedValueOnce(false);
      mockBouncer.storeVault.mockResolvedValueOnce({
        success: true,
        commitment: '0xabc123',
        timestamp: Date.now()
      });
      
      const { migrateVault } = await import('../services/vaultMigration.js');
      
      const result = await migrateVault('stable-id-123', mockUser.vaults[0]);
      
      expect(result.status).toBe('migrated');
      expect(result.vaultId).toBe('vault-001');
      expect(result.commitment).toBeDefined();
    });

    it('should skip vault that already exists in Midnight', async () => {
      mockBouncer.vaultExists.mockResolvedValueOnce(true);
      
      const { migrateVault } = await import('../services/vaultMigration.js');
      
      const result = await migrateVault('stable-id-123', mockUser.vaults[0]);
      
      expect(result.status).toBe('skipped');
      expect(result.reason).toBe('already_exists');
    });

    it('should handle migration failure', async () => {
      mockBouncer.vaultExists.mockResolvedValueOnce(false);
      mockBouncer.storeVault.mockResolvedValueOnce({
        success: false,
        error: 'Storage failed'
      });
      
      const { migrateVault } = await import('../services/vaultMigration.js');
      
      const result = await migrateVault('stable-id-123', mockUser.vaults[0]);
      
      expect(result.status).toBe('failed');
      expect(result.error).toBeDefined();
    });
  });

  describe('migrateUserVaults', () => {
    it('should migrate all vaults for a user', async () => {
      mockBouncer.vaultExists.mockResolvedValue(false);
      mockBouncer.storeVault.mockResolvedValue({
        success: true,
        commitment: '0xdef456',
        timestamp: Date.now()
      });
      
      const { migrateUserVaults } = await import('../services/vaultMigration.js');
      
      const result = await migrateUserVaults('user-123');
      
      expect(result.status).toBe('completed');
      expect(result.migrated).toBe(2); // Two vaults in mock user
      expect(result.failed).toBe(0);
    });

    it('should return partial status when some vaults fail', async () => {
      mockBouncer.vaultExists.mockResolvedValue(false);
      mockBouncer.storeVault
        .mockResolvedValueOnce({ success: true, commitment: '0x123' })
        .mockResolvedValueOnce({ success: false, error: 'Failed' });
      
      const { migrateUserVaults } = await import('../services/vaultMigration.js');
      
      const result = await migrateUserVaults('user-123');
      
      expect(result.status).toBe('partial');
      expect(result.migrated).toBe(1);
      expect(result.failed).toBe(1);
    });
  });

  describe('verifyMigration', () => {
    it('should verify vault exists in Midnight', async () => {
      mockBouncer.vaultExists.mockResolvedValueOnce(true);
      
      const { verifyMigration } = await import('../services/vaultMigration.js');
      
      const result = await verifyMigration('stable-id-123', 'vault-001');
      
      expect(result.verified).toBe(true);
      expect(result.location).toBe('midnight');
    });

    it('should report not found when vault missing', async () => {
      mockBouncer.vaultExists.mockResolvedValueOnce(false);
      
      const { verifyMigration } = await import('../services/vaultMigration.js');
      
      const result = await verifyMigration('stable-id-123', 'vault-001');
      
      expect(result.verified).toBe(false);
      expect(result.location).toBe('not_found');
    });
  });

  describe('generateMigrationReport', () => {
    it('should generate report with MongoDB stats', async () => {
      const { generateMigrationReport } = await import('../services/vaultMigration.js');
      
      const report = await generateMigrationReport();
      
      expect(report.mongodb).toBeDefined();
      expect(report.mongodb.totalVaults).toBe(2);
      expect(report.mongodb.usersWithVaults).toBe(1);
      expect(report.midnight.enabled).toBe(true);
      expect(report.generatedAt).toBeDefined();
    });
  });

  describe('migrateAllVaults', () => {
    it('should throw when migration already running', async () => {
      const { vaultMigrationService, migrateAllVaults } = await import('../services/vaultMigration.js');
      
      // Manually set running state
      vaultMigrationService.isRunning = true;
      
      await expect(migrateAllVaults())
        .rejects.toThrow('Migration already in progress');
      
      // Reset
      vaultMigrationService.isRunning = false;
    });

    it('should perform dry run without actual migration', async () => {
      const { migrateAllVaults } = await import('../services/vaultMigration.js');
      
      const result = await migrateAllVaults({ dryRun: true, batchSize: 10 });
      
      expect(result.status).toBeDefined();
      // In dry run, vaults should be in skipped
      expect(result.skippedCount).toBeGreaterThan(0);
    });

    it('should include timing information', async () => {
      mockBouncer.vaultExists.mockResolvedValue(false);
      mockBouncer.storeVault.mockResolvedValue({
        success: true,
        commitment: '0xtest',
        timestamp: Date.now()
      });
      
      const { migrateAllVaults } = await import('../services/vaultMigration.js');
      
      const result = await migrateAllVaults({ batchSize: 10 });
      
      expect(result.startTime).toBeDefined();
      expect(result.endTime).toBeDefined();
      expect(result.durationMs).toBeDefined();
    });
  });
});

