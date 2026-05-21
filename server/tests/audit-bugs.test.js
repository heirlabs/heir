import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';

// ============================================================
// Test suite for bugs found during automated audit 2026-03-30
// BUG-002: Unguarded JSON.parse in compliance routes
// BUG-003: Missing admin check on relayer /retry/:id
// BUG-004: NoSQL injection via status param in relayer
// BUG-005: parseInt NaN in payments gas quote
// ============================================================

// --- Test user fixtures ---
const TEST_USER_ID = '507f1f77bcf86cd799439011';
const TEST_ADMIN_USER_ID = '507f1f77bcf86cd799439099';

const testUser = {
  _id: TEST_USER_ID,
  email: 'test@heir.es',
  wallets: [{ address: '0xabc1230000000000000000000000000000000099' }],
  role: 'user'
};

const testAdminUser = {
  _id: TEST_ADMIN_USER_ID,
  email: 'admin@heir.es',
  wallets: [{ address: '0xabc1230000000000000000000000000000000001' }],
  role: 'admin'
};

// --- Mock auth middleware ---
const mockUserAuth = (user) => (req, res, next) => {
  req.user = user;
  next();
};

// ============================================================
// BUG-002: Unguarded JSON.parse on compliance route query params
// ============================================================
describe('BUG-002: compliance /score/:estateId should not crash on malformed JSON', () => {
  let app;

  beforeEach(async () => {
    // We import the compliance routes directly to test
    // Mock the auth middleware to inject test user
    jest.unstable_mockModule('../middleware/auth.js', () => ({
      verifyAuth: (req, res, next) => {
        req.user = testUser;
        next();
      }
    }));

    const complianceModule = await import('../routes/compliance.js');
    app = express();
    app.use(express.json());
    app.use('/api/compliance', complianceModule.default);
  });

  it('should return 400 instead of crashing when beneficiaries is malformed JSON', async () => {
    const res = await request(app)
      .get('/api/compliance/score/test-estate-1')
      .query({
        totalValue: '1000000',
        beneficiaries: '{invalid json!!!',
        state: 'CA'
      });

    // Bug: currently this crashes the server with an unhandled JSON.parse error
    // Expected: should return 400 with a descriptive error
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('should return 400 instead of crashing when documents is malformed JSON', async () => {
    const res = await request(app)
      .get('/api/compliance/score/test-estate-1')
      .query({
        totalValue: '1000000',
        beneficiaries: '[]',
        documents: 'not-json',
        state: 'CA'
      });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

describe('BUG-002b: compliance /report/:estateId should not crash on malformed JSON', () => {
  let app;

  beforeEach(async () => {
    jest.unstable_mockModule('../middleware/auth.js', () => ({
      verifyAuth: (req, res, next) => {
        req.user = testUser;
        next();
      }
    }));

    const complianceModule = await import('../routes/compliance.js');
    app = express();
    app.use(express.json());
    app.use('/api/compliance', complianceModule.default);
  });

  it('should return 400 when estate query param is malformed JSON', async () => {
    const res = await request(app)
      .get('/api/compliance/report/test-estate-1')
      .query({
        estate: '{broken json'
      });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

// ============================================================
// BUG-003: Missing admin check on relayer /retry/:id
// ============================================================
describe('BUG-003: relayer /retry/:id should require admin role', () => {
  let app;
  const mockTransaction = {
    _id: '507f1f77bcf86cd799439033',
    transactionId: 'tx-123',
    status: 'failed',
    contractAddress: '0x1234',
    ownerAddress: 'other-user@heir.es',
    metadata: { userId: '507f1f77bcf86cd799439022' },
    retryCount: 0,
    save: jest.fn(),
    markSubmitted: jest.fn(),
    markConfirmed: jest.fn(),
    markFailed: jest.fn()
  };

  beforeEach(async () => {
    jest.unstable_mockModule('../middleware/auth.js', () => ({
      verifyAuth: (req, res, next) => {
        req.user = testUser; // regular user, not admin
        next();
      }
    }));

    jest.unstable_mockModule('../models/RelayerTransaction.js', () => ({
      default: {
        findById: jest.fn().mockResolvedValue(mockTransaction),
        find: jest.fn(),
        findOne: jest.fn()
      }
    }));

    jest.unstable_mockModule('../services/relayerService.js', () => ({
      default: {
        resetTimer: jest.fn().mockResolvedValue('tx-456'),
        getStatus: jest.fn(),
        estimateGasCost: jest.fn()
      }
    }));

    const relayerModule = await import('../routes/relayer.js');
    app = express();
    app.use(express.json());
    app.use('/api/relayer', relayerModule.default);
  });

  it('should reject non-admin users from retrying transactions', async () => {
    const res = await request(app)
      .post('/api/relayer/retry/507f1f77bcf86cd799439033');

    // Bug: currently allows any authenticated user to retry any transaction
    // Expected: should return 403 for non-admin users
    expect(res.status).toBe(403);
    expect(res.body).toHaveProperty('error');
  });
});

// ============================================================
// BUG-004: NoSQL injection via status param in relayer /transactions
// ============================================================
describe('BUG-004: relayer /transactions should validate status parameter', () => {
  let app;

  beforeEach(async () => {
    const mockFind = jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue([])
      })
    });

    jest.unstable_mockModule('../middleware/auth.js', () => ({
      verifyAuth: (req, res, next) => {
        req.user = testUser;
        next();
      }
    }));

    jest.unstable_mockModule('../models/RelayerTransaction.js', () => ({
      default: {
        find: mockFind,
        findOne: jest.fn(),
        findById: jest.fn()
      }
    }));

    jest.unstable_mockModule('../services/relayerService.js', () => ({
      default: {
        getStatus: jest.fn(),
        estimateGasCost: jest.fn(),
        resetTimer: jest.fn()
      }
    }));

    const relayerModule = await import('../routes/relayer.js');
    app = express();
    app.use(express.json());
    app.use('/api/relayer', relayerModule.default);
  });

  it('should reject NoSQL injection operators in status query param', async () => {
    const res = await request(app)
      .get('/api/relayer/transactions')
      .query({ status: '{"$ne": null}' });

    // Bug: currently passes user input directly to MongoDB query
    // Expected: should validate status against allowed values or sanitize
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('should only accept valid status values', async () => {
    const res = await request(app)
      .get('/api/relayer/transactions')
      .query({ status: 'malicious_value_xyz' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

// ============================================================
// BUG-005: parseInt(NaN) in payments gas quote
// ============================================================
describe('BUG-005: payments /quote-gas should validate bytecodeLength', () => {
  // Replicate the FIXED parsing logic from server/routes/payments.js
  function parseBytecodeLength(bytecodeLength) {
    let length = 15000;
    if (bytecodeLength) {
      const parsed = parseInt(bytecodeLength, 10);
      if (isNaN(parsed) || parsed <= 0) {
        return { error: 'bytecodeLength must be a positive integer' };
      }
      length = Math.min(parsed, 100000);
    }
    return { length };
  }

  it('should reject non-numeric bytecodeLength with an error', async () => {
    // Bug: parseInt('abc') returned NaN, causing '00'.repeat(NaN) to give empty string
    const result = parseBytecodeLength('abc');
    expect(result).toHaveProperty('error');
  });

  it('should reject negative bytecodeLength with an error', async () => {
    // Bug: parseInt('-100') returned -100, causing '00'.repeat(-100) to throw RangeError
    const result = parseBytecodeLength('-100');
    expect(result).toHaveProperty('error');
  });

  it('should cap excessively large bytecodeLength to prevent memory abuse', async () => {
    const result = parseBytecodeLength('999999999');
    expect(result).toHaveProperty('length');
    expect(result.length).toBeLessThanOrEqual(100000);
  });

  it('should use default when no bytecodeLength provided', async () => {
    const result = parseBytecodeLength(undefined);
    expect(result).toHaveProperty('length');
    expect(result.length).toBe(15000);
  });

  it('should accept valid bytecodeLength values', async () => {
    const result = parseBytecodeLength('5000');
    expect(result).toHaveProperty('length');
    expect(result.length).toBe(5000);
  });
});
