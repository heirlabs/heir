/**
 * Midnight API Routes Tests
 * 
 * Tests for the Midnight privacy layer API endpoints.
 */

import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';

// Mock environment
const originalEnv = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { 
    ...originalEnv,
    MIDNIGHT_ENABLED: 'true',
    MIDNIGHT_ADMIN_MNEMONIC: 'test mnemonic for route testing',
    MIDNIGHT_NETWORK_URL: 'https://testnet-02.midnight.network'
  };
});

afterEach(() => {
  process.env = originalEnv;
});

// Mock auth middleware
jest.unstable_mockModule('../middleware/auth.js', () => ({
  verifyAuth: (req, res, next) => {
    req.user = {
      _id: 'test-user-id',
      stableId: 'test-stable-id-123',
      email: 'test@example.com'
    };
    next();
  }
}));

// Mock logger
jest.unstable_mockModule('../utils/logger.js', () => ({
  createLogger: () => ({
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
  })
}));

describe('Midnight API Routes', () => {
  let app;
  let midnightRoutes;

  beforeEach(async () => {
    // Dynamic import after mocks are set up
    const routeModule = await import('../routes/midnight.js');
    midnightRoutes = routeModule.default;

    app = express();
    app.use(express.json());
    app.use('/api/midnight', midnightRoutes);
  });

  describe('GET /api/midnight/health', () => {
    it('should return health status when Midnight is enabled', async () => {
      const response = await request(app)
        .get('/api/midnight/health')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.midnight).toBeDefined();
      expect(response.body.midnight.enabled).toBe(true);
      expect(response.body.midnight.hasMnemonic).toBe(true);
      expect(response.body.timestamp).toBeDefined();
    });

    it('should return disabled status when Midnight is not enabled', async () => {
      process.env.MIDNIGHT_ENABLED = 'false';
      
      // Re-import to get new state
      jest.resetModules();
      const routeModule = await import('../routes/midnight.js');
      const newApp = express();
      newApp.use(express.json());
      newApp.use('/api/midnight', routeModule.default);

      const response = await request(newApp)
        .get('/api/midnight/health')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.midnight.enabled).toBe(false);
    });
  });

  describe('GET /api/midnight/status', () => {
    it('should return detailed status (requires auth)', async () => {
      const response = await request(app)
        .get('/api/midnight/status')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.status).toBe('operational');
      expect(response.body.health).toBeDefined();
      expect(response.body.features).toBeDefined();
      expect(response.body.features.vaultStorage).toBe(true);
      expect(response.body.features.zkProofs).toBe(true);
    });
  });

  describe('POST /api/midnight/vault/store', () => {
    it('should store vault data', async () => {
      const response = await request(app)
        .post('/api/midnight/vault/store')
        .send({
          vaultId: 'vault-001',
          vaultData: { beneficiaries: [], assets: [] }
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.commitment).toBeDefined();
      expect(response.body.message).toContain('Vault stored');
    });

    it('should return 400 if vaultId is missing', async () => {
      const response = await request(app)
        .post('/api/midnight/vault/store')
        .send({
          vaultData: { beneficiaries: [] }
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Missing required fields');
    });

    it('should return 400 if vaultData is missing', async () => {
      const response = await request(app)
        .post('/api/midnight/vault/store')
        .send({
          vaultId: 'vault-001'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Missing required fields');
    });
  });

  describe('POST /api/midnight/vault/retrieve', () => {
    it('should retrieve vault data', async () => {
      const response = await request(app)
        .post('/api/midnight/vault/retrieve')
        .send({
          vaultId: 'vault-001'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.source).toBe('midnight');
    });

    it('should return 400 if vaultId is missing', async () => {
      const response = await request(app)
        .post('/api/midnight/vault/retrieve')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/midnight/vault/exists', () => {
    it('should check vault existence', async () => {
      const response = await request(app)
        .post('/api/midnight/vault/exists')
        .send({
          vaultId: 'vault-001'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.exists).toBeDefined();
      expect(response.body.vaultId).toBe('vault-001');
    });
  });

  describe('POST /api/midnight/proof/beneficiary', () => {
    it('should generate beneficiary proof', async () => {
      const response = await request(app)
        .post('/api/midnight/proof/beneficiary')
        .send({
          vaultId: 'vault-001',
          claimantAddress: '0x1234567890abcdef1234567890abcdef12345678'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.proof).toBeDefined();
      expect(response.body.commitment).toBeDefined();
      expect(response.body.message).toContain('proof generated');
    });

    it('should return 400 if vaultId is missing', async () => {
      const response = await request(app)
        .post('/api/midnight/proof/beneficiary')
        .send({
          claimantAddress: '0x1234567890abcdef1234567890abcdef12345678'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should return 400 if claimantAddress is missing', async () => {
      const response = await request(app)
        .post('/api/midnight/proof/beneficiary')
        .send({
          vaultId: 'vault-001'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/midnight/proof/share-range', () => {
    it('should generate share range proof', async () => {
      const response = await request(app)
        .post('/api/midnight/proof/share-range')
        .send({
          vaultId: 'vault-001',
          claimantAddress: '0x1234567890abcdef1234567890abcdef12345678',
          minShare: 1000,
          maxShare: 5000
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.proof).toBeDefined();
      expect(response.body.inRange).toBeDefined();
    });

    it('should return 400 for invalid share range', async () => {
      const response = await request(app)
        .post('/api/midnight/proof/share-range')
        .send({
          vaultId: 'vault-001',
          claimantAddress: '0x1234567890abcdef1234567890abcdef12345678',
          minShare: 5000,
          maxShare: 1000 // Invalid: min > max
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid share range');
    });

    it('should return 400 for out-of-bounds share range', async () => {
      const response = await request(app)
        .post('/api/midnight/proof/share-range')
        .send({
          vaultId: 'vault-001',
          claimantAddress: '0x1234567890abcdef1234567890abcdef12345678',
          minShare: 0,
          maxShare: 15000 // Invalid: > 10000
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/midnight/pol/record', () => {
    it('should record proof-of-life', async () => {
      const response = await request(app)
        .post('/api/midnight/pol/record')
        .send({
          vaultId: 'vault-001'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.commitment).toBeDefined();
      expect(response.body.message).toContain('Proof-of-life recorded');
    });

    it('should return 400 if vaultId is missing', async () => {
      const response = await request(app)
        .post('/api/midnight/pol/record')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/midnight/pol/check', () => {
    it('should check proof-of-life expiration', async () => {
      const response = await request(app)
        .post('/api/midnight/pol/check')
        .send({
          vaultId: 'vault-001',
          lockupPeriod: 31536000
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.expired).toBeDefined();
      expect(response.body.proof).toBeDefined();
    });

    it('should return 400 if lockupPeriod is missing', async () => {
      const response = await request(app)
        .post('/api/midnight/pol/check')
        .send({
          vaultId: 'vault-001'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/midnight/kyc/prove', () => {
    it('should generate selective disclosure proof for valid claim', async () => {
      const response = await request(app)
        .post('/api/midnight/kyc/prove')
        .send({
          claim: 'age_over_18'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.proof).toBeDefined();
      expect(response.body.claim).toBe('age_over_18');
    });

    it('should return 400 for invalid claim type', async () => {
      const response = await request(app)
        .post('/api/midnight/kyc/prove')
        .send({
          claim: 'invalid_claim_type'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid claim');
    });

    it('should return 400 if claim is missing', async () => {
      const response = await request(app)
        .post('/api/midnight/kyc/prove')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should accept all valid claim types', async () => {
      const validClaims = [
        'age_over_18',
        'age_over_21',
        'jurisdiction_us',
        'jurisdiction_eu',
        'accredited_investor',
        'kyc_verified',
        'identity_verified'
      ];

      for (const claim of validClaims) {
        const response = await request(app)
          .post('/api/midnight/kyc/prove')
          .send({ claim })
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.claim).toBe(claim);
      }
    });
  });

  describe('Midnight disabled behavior', () => {
    beforeEach(async () => {
      process.env.MIDNIGHT_ENABLED = 'false';
      jest.resetModules();
      
      const routeModule = await import('../routes/midnight.js');
      app = express();
      app.use(express.json());
      app.use('/api/midnight', routeModule.default);
    });

    it('should return 503 for vault operations when disabled', async () => {
      const response = await request(app)
        .post('/api/midnight/vault/store')
        .send({
          vaultId: 'vault-001',
          vaultData: {}
        })
        .expect(503);

      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe('MIDNIGHT_DISABLED');
    });

    it('should return 503 for proof generation when disabled', async () => {
      const response = await request(app)
        .post('/api/midnight/proof/beneficiary')
        .send({
          vaultId: 'vault-001',
          claimantAddress: '0x123'
        })
        .expect(503);

      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe('MIDNIGHT_DISABLED');
    });

    it('should still return health check when disabled', async () => {
      const response = await request(app)
        .get('/api/midnight/health')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.midnight.enabled).toBe(false);
    });
  });
});

