import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';

// --- Test fixtures ---
const testUser = {
  _id: '507f1f77bcf86cd799439011',
  email: 'test@heir.es',
  wallets: [{ address: '0xabc1230000000000000000000000000000000099' }]
};

const testDao = {
  _id: 'dao-test-001',
  name: 'Test DAO',
  members: [{ address: '0xabc1230000000000000000000000000000000099', votingWeight: 1 }],
  delegations: [],
  treasury: {
    assets: [
      { type: 'native', address: null, symbol: 'ETH', decimals: 18, balance: '1000', valueUSD: 0 }
    ],
    transactions: []
  },
  save: jest.fn().mockResolvedValue(true)
};

// --- Register mocks ---
jest.unstable_mockModule('../middleware/auth.js', () => ({
  verifyAuth: (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || authHeader !== 'Bearer test-token') {
      return res.status(401).json({ error: 'No authentication token provided' });
    }
    req.user = { ...testUser };
    next();
  }
}));

jest.unstable_mockModule('../utils/logger.js', () => ({
  createLogger: () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  })
}));

const daoFindByIdMock = jest.fn();
const proposalFindByIdMock = jest.fn();

jest.unstable_mockModule('../models/DAO.js', () => ({
  default: {
    findById: daoFindByIdMock,
    find: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue([]) }),
  }
}));

jest.unstable_mockModule('../models/Proposal.js', () => ({
  default: {
    findById: proposalFindByIdMock,
    find: jest.fn().mockReturnValue({
      sort: jest.fn().mockReturnValue({
        skip: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue([])
          })
        })
      })
    }),
    countDocuments: jest.fn().mockResolvedValue(0),
  }
}));

jest.unstable_mockModule('mongoose', () => ({
  default: { Types: { ObjectId: { isValid: jest.fn().mockReturnValue(true) } } }
}));

const { default: governanceRouter } = await import('../routes/governance.js');

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/governance', governanceRouter);
  return app;
}

describe('BUG-003: Treasury deposit should validate amount parameter', () => {
  let app;

  beforeEach(() => {
    app = createApp();
    jest.clearAllMocks();
  });

  it('should reject negative deposit amounts', async () => {
    const dao = JSON.parse(JSON.stringify(testDao));
    dao.save = jest.fn().mockResolvedValue(true);
    daoFindByIdMock.mockResolvedValue(dao);

    const res = await request(app)
      .post('/api/governance/treasury/deposit')
      .set('Authorization', 'Bearer test-token')
      .send({ daoId: 'dao-test-001', amount: '-500', asset: { symbol: 'ETH' } });

    // Correct behaviour: reject negative amounts
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('should reject NaN deposit amounts', async () => {
    const dao = JSON.parse(JSON.stringify(testDao));
    dao.save = jest.fn().mockResolvedValue(true);
    daoFindByIdMock.mockResolvedValue(dao);

    const res = await request(app)
      .post('/api/governance/treasury/deposit')
      .set('Authorization', 'Bearer test-token')
      .send({ daoId: 'dao-test-001', amount: 'not-a-number', asset: { symbol: 'ETH' } });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('should reject zero deposit amounts', async () => {
    const dao = JSON.parse(JSON.stringify(testDao));
    dao.save = jest.fn().mockResolvedValue(true);
    daoFindByIdMock.mockResolvedValue(dao);

    const res = await request(app)
      .post('/api/governance/treasury/deposit')
      .set('Authorization', 'Bearer test-token')
      .send({ daoId: 'dao-test-001', amount: '0', asset: { symbol: 'ETH' } });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('should reject Infinity deposit amounts', async () => {
    const dao = JSON.parse(JSON.stringify(testDao));
    dao.save = jest.fn().mockResolvedValue(true);
    daoFindByIdMock.mockResolvedValue(dao);

    const res = await request(app)
      .post('/api/governance/treasury/deposit')
      .set('Authorization', 'Bearer test-token')
      .send({ daoId: 'dao-test-001', amount: 'Infinity', asset: { symbol: 'ETH' } });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('should accept valid positive deposit amounts', async () => {
    const dao = JSON.parse(JSON.stringify(testDao));
    dao.save = jest.fn().mockResolvedValue(true);
    daoFindByIdMock.mockResolvedValue(dao);

    const res = await request(app)
      .post('/api/governance/treasury/deposit')
      .set('Authorization', 'Bearer test-token')
      .send({ daoId: 'dao-test-001', amount: '100', asset: { symbol: 'ETH' } });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('BUG-003: Treasury withdraw should validate amount parameter', () => {
  let app;

  beforeEach(() => {
    app = createApp();
    jest.clearAllMocks();
  });

  it('should reject negative withdrawal amounts', async () => {
    const dao = JSON.parse(JSON.stringify(testDao));
    dao.save = jest.fn().mockResolvedValue(true);
    daoFindByIdMock.mockResolvedValue(dao);
    proposalFindByIdMock.mockReturnValue({
      lean: jest.fn().mockResolvedValue({ _id: 'prop-1', executed: true })
    });

    const res = await request(app)
      .post('/api/governance/treasury/withdraw')
      .set('Authorization', 'Bearer test-token')
      .send({ daoId: 'dao-test-001', amount: '-100', asset: { symbol: 'ETH' }, proposalId: 'prop-1' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});