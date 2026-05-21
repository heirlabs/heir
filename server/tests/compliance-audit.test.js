import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';

// --- Test fixtures ---
const testUser = {
  _id: '507f1f77bcf86cd799439011',
  email: 'test@heir.es',
  wallets: [{ address: '0xabc1230000000000000000000000000000000099' }]
};

// --- Register mocks before importing routes ---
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

const { default: complianceRouter } = await import('../routes/compliance.js');

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/compliance', complianceRouter);
  return app;
}

describe('BUG-002: Compliance score endpoint should not crash on malformed JSON in query params', () => {
  let app;
  beforeEach(() => { app = createApp(); });

  it('should return 400 instead of crashing when beneficiaries query param contains invalid JSON', async () => {
    const res = await request(app)
      .get('/api/compliance/score/test-estate-1?beneficiaries={invalid-json')
      .set('Authorization', 'Bearer test-token');

    // The correct behaviour is to return a 400 error, not crash with 500
    expect(res.status).not.toBe(500);
    expect(res.status).toBe(400);
  });

  it('should return 400 instead of crashing when documents query param contains invalid JSON', async () => {
    const res = await request(app)
      .get('/api/compliance/score/test-estate-1?documents=not-valid-json')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).not.toBe(500);
    expect(res.status).toBe(400);
  });

  it('should still work correctly with valid JSON in query params', async () => {
    const beneficiaries = JSON.stringify([{ name: 'Jane', percentage: 100 }]);
    const res = await request(app)
      .get(`/api/compliance/score/test-estate-1?beneficiaries=${encodeURIComponent(beneficiaries)}&totalValue=100000`)
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('score');
  });
});

describe('BUG-010: Compliance report endpoint should not crash on malformed JSON in query params', () => {
  let app;
  beforeEach(() => { app = createApp(); });

  it('should return 400 instead of crashing when estate query param contains invalid JSON', async () => {
    const res = await request(app)
      .get('/api/compliance/report/test-estate-1?estate={broken')
      .set('Authorization', 'Bearer test-token');

    expect(res.status).not.toBe(500);
    expect(res.status).toBe(400);
  });

  it('should still work correctly with valid JSON estate param', async () => {
    const estate = JSON.stringify({ state: 'CA', totalValue: 500000 });
    const res = await request(app)
      .get(`/api/compliance/report/test-estate-1?estate=${encodeURIComponent(estate)}`)
      .set('Authorization', 'Bearer test-token');

    expect(res.status).toBe(200);
  });
});