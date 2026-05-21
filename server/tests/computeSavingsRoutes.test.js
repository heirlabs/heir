/**
 * Route-level integration tests using a minimal express app that mounts only
 * the compute-savings router. This avoids the rest of server.js (which has
 * unrelated import dependencies) while still exercising the real router,
 * validators, and services against an in-memory MongoDB.
 */
import { describe, test, expect, beforeAll, afterAll, beforeEach, jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ComputeSavingsPlan from '../models/ComputeSavingsPlan.js';
import ComputeSavingsLedgerEntry from '../models/ComputeSavingsLedgerEntry.js';
import ComputeSavingsApproval from '../models/ComputeSavingsApproval.js';
import computeSavingsRoutes from '../routes/compute-savings.js';
import { initializeSecrets } from '../config/secrets.js';
import stablecoinVaultService from '../services/stablecoinVaultService.js';
import shroudComputeService from '../services/shroudComputeService.js';
import AuditLog from '../models/AuditLog.js';

const MONGODB_TEST_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/heir_test_compute_routes';
const JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_min_32_chars_123456';

const TEST_VAULT = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const TEST_DEST = '0xcccccccccccccccccccccccccccccccccccccccc';
const USDC_BASE_SEPOLIA = '0x036cbd53842c5426634e7929541ec2318f3dcf7e';

describe('Compute Savings - HTTP routes', () => {
  let app;
  let testUser;
  let token;
  let dbReady = false;

  beforeAll(async () => {
    process.env.MONGODB_URI = MONGODB_TEST_URI;
    process.env.JWT_SECRET = JWT_SECRET;
    initializeSecrets();
    try {
      if (mongoose.connection.readyState === 0) {
        await mongoose.connect(MONGODB_TEST_URI, { serverSelectionTimeoutMS: 2000 });
      }
      await mongoose.connection.db.admin().ping();
      dbReady = true;
    } catch {
      dbReady = false;
      return;
    }
    app = express();
    // Raw body parser for the webhook path BEFORE the JSON parser, so HMAC bytes are preserved
    app.use('/api/compute-savings/webhooks/shroud', express.raw({ type: '*/*' }));
    app.use(express.json());
    app.use('/api/compute-savings', computeSavingsRoutes);
    app.use((err, _req, res, _next) => {
      res.status(err.statusCode || 500).json({ error: err.message });
    });
  });

  function skipIfNoDb() {
    if (!dbReady) {
      console.warn('Mongo unavailable; skipping HTTP route tests');
      return true;
    }
    return false;
  }

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
  });

  beforeEach(async () => {
    if (!dbReady) return;
    await ComputeSavingsApproval.deleteMany({});
    await ComputeSavingsLedgerEntry.deleteMany({});
    await ComputeSavingsPlan.deleteMany({});
    await AuditLog.deleteMany({});
    await User.deleteMany({});
    testUser = await User.create({
      email: `route-${Date.now()}@example.com`,
      vaults: [{ id: 'vault-route', name: 'Estate' }],
      profile: { kycStatus: 'approved', kycVerified: true }
    });
    token = jwt.sign({ id: testUser._id }, JWT_SECRET, { expiresIn: '1h' });
  });

  function authed(req) {
    return req.set('Authorization', `Bearer ${token}`);
  }

  test('GET /config returns supported assets and disclosure version', async () => {
    if (skipIfNoDb()) return;
    const r = await request(app).get('/api/compute-savings/config');
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body.assets)).toBe(true);
    expect(r.body.disclosures.currentVersion).toBeDefined();
  });

  test('GET /status reports reconciler + shroud state for monitoring probes', async () => {
    if (skipIfNoDb()) return;
    const r = await request(app).get('/api/compute-savings/status');
    expect(r.status).toBe(200);
    expect(r.body).toHaveProperty('healthy');
    expect(r.body).toHaveProperty('reconciler');
    expect(r.body.reconciler).toHaveProperty('enabled');
    expect(r.body.reconciler).toHaveProperty('lastRunAt');
    expect(r.body.reconciler).toHaveProperty('lastSummary');
    expect(r.body.reconciler).toHaveProperty('lastRunAgeMs');
    expect(r.body).toHaveProperty('shroud');
    expect(r.body.shroud).toHaveProperty('available');
  });

  test('GET /plans without auth returns 401', async () => {
    if (skipIfNoDb()) return;
    const r = await request(app).get('/api/compute-savings/plans');
    expect(r.status).toBe(401);
  });

  test('POST /plans creates a plan and returns it', async () => {
    if (skipIfNoDb()) return;
    const r = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Route plan',
        beneficiary: { name: 'Naomi', relationship: 'child' },
        compliance: { disclosuresVersion: 'csp-2026-01' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    expect(r.status).toBe(201);
    expect(r.body.plan.status).toBe('active');
    expect(r.body.plan.vault.vaultAddress).toBe(TEST_VAULT);
  });

  test('POST /plans rejects estates not owned by the user', async () => {
    if (skipIfNoDb()) return;
    const r = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'someone-elses-vault' },
        name: 'Plan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' }
      })
    );
    expect(r.status).toBe(403);
  });

  test('lifecycle endpoint pauses then closes a plan', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Lifecycle plan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const planId = create.body.plan._id;

    const pause = await authed(
      request(app).post(`/api/compute-savings/plans/${planId}/lifecycle`).send({
        target: 'paused',
        reason: 'unit test'
      })
    );
    expect(pause.status).toBe(200);
    expect(pause.body.plan.status).toBe('paused');

    const close = await authed(
      request(app).post(`/api/compute-savings/plans/${planId}/lifecycle`).send({
        target: 'closed',
        reason: 'unit test'
      })
    );
    expect(close.status).toBe(200);
    expect(close.body.plan.status).toBe('closed');
  });

  test('approval workflow happy-path via HTTP', async () => {
    if (skipIfNoDb()) return;
    const guardian = await User.create({
      email: `g-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const guardianToken = jwt.sign({ id: guardian._id }, JWT_SECRET, { expiresIn: '1h' });

    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Approval plan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: {
          earlyWithdrawalAllowed: true,
          earlyWithdrawalRequiresGuardians: true,
          guardianApprovalsRequiredForWithdrawal: 1
        }
      })
    );
    const planId = create.body.plan._id;

    const guardiansResp = await authed(
      request(app).put(`/api/compute-savings/plans/${planId}/guardians`).send({
        guardians: [
          {
            userId: guardian._id.toString(),
            name: guardian.email,
            email: guardian.email,
            role: 'co_guardian',
            acceptedAt: new Date().toISOString()
          }
        ]
      })
    );
    expect(guardiansResp.status).toBe(200);

    const reqApproval = await authed(
      request(app).post(`/api/compute-savings/plans/${planId}/approvals`).send({
        operation: 'withdrawal',
        operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
        requiredApprovals: 1
      })
    );
    expect(reqApproval.status).toBe(201);
    const approvalId = reqApproval.body.approval._id;

    const decideResp = await request(app)
      .post(`/api/compute-savings/plans/${planId}/approvals/${approvalId}/decide`)
      .set('Authorization', `Bearer ${guardianToken}`)
      .send({ decision: 'approve' });
    expect(decideResp.status).toBe(200);
    expect(decideResp.body.approval.status).toBe('approved');

    // Mock vault read for the prepare step
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '5000000',
      balanceFormatted: '5.0',
      balanceUsdAssumingPeg: 5,
      readAt: new Date().toISOString()
    });

    const prepare = await authed(
      request(app)
        .post(`/api/compute-savings/plans/${planId}/withdrawals/prepare`)
        .send({
          destinationAddress: TEST_DEST,
          amountRaw: '1000000',
          approvalId
        })
    );
    expect(prepare.status).toBe(200);
    expect(prepare.body.approvalConsumed).toBe(true);
  });

  test('admin adjustment endpoint requires admin role', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Admin plan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const planId = create.body.plan._id;

    const denied = await authed(
      request(app).post(`/api/compute-savings/plans/${planId}/admin/adjustment`).send({
        amountUsd: 1,
        direction: 'credit',
        reason: 'manual'
      })
    );
    expect(denied.status).toBe(403);

    // Promote and retry
    await User.findByIdAndUpdate(testUser._id, { role: 'admin' });
    const allowed = await authed(
      request(app).post(`/api/compute-savings/plans/${planId}/admin/adjustment`).send({
        amountUsd: 1,
        direction: 'credit',
        reason: 'manual'
      })
    );
    expect(allowed.status).toBe(200);
    expect(allowed.body.entry.type).toBe('adjustment');
  });

  test('webhook accepts valid signature and ingests usage', async () => {
    if (skipIfNoDb()) return;
    process.env.SHROUD_WEBHOOK_SECRET = 'test-secret';

    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Webhook plan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const planId = create.body.plan._id;

    const body = JSON.stringify({
      type: 'usage.recorded',
      planId,
      data: {
        requestId: 'req_xyz',
        model: 'Qwen/Qwen3-32B',
        cuCharged: 4,
        usage: { prompt_tokens: 30, completion_tokens: 70, total_tokens: 100 }
      }
    });
    const crypto = await import('node:crypto');
    const sig = crypto
      .createHmac('sha256', 'test-secret')
      .update(body)
      .digest('hex');

    const r = await request(app)
      .post('/api/compute-savings/webhooks/shroud')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Shroud-Signature', `sha256=${sig}`)
      .send(body);
    expect(r.status).toBe(200);
    expect(r.body.success).toBe(true);
    expect(r.body.ingested).toBe(true);

    const entries = await ComputeSavingsLedgerEntry.find({ planId, type: 'shroud_compute_usage' });
    expect(entries.length).toBe(1);

    const replay = await request(app)
      .post('/api/compute-savings/webhooks/shroud')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Shroud-Signature', `sha256=${sig}`)
      .send(body);
    expect(replay.status).toBe(200);
    expect(replay.body.alreadyRecorded).toBe(true);

    delete process.env.SHROUD_WEBHOOK_SECRET;
  });

  test('webhook rejects invalid signature', async () => {
    if (skipIfNoDb()) return;
    process.env.SHROUD_WEBHOOK_SECRET = 'test-secret';
    const r = await request(app)
      .post('/api/compute-savings/webhooks/shroud')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Shroud-Signature', 'sha256=deadbeef')
      .send(JSON.stringify({ type: 'noop' }));
    expect(r.status).toBe(401);
    delete process.env.SHROUD_WEBHOOK_SECRET;
  });

  // ---------- Plan creation edge cases ----------

  test('POST /plans rejects malformed payload (zod errors surface as 400)', async () => {
    if (skipIfNoDb()) return;
    const r = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'P',
        compliance: { disclosuresVersion: 'v1' }
      })
    );
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/beneficiary/);
  });

  test('GET /plans/:id?refresh=true gracefully handles unconfigured RPC', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'RefreshPlan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const r = await authed(
      request(app).get(`/api/compute-savings/plans/${create.body.plan._id}?refresh=true`)
    );
    expect(r.status).toBe(200);
    expect(r.body.plan._id).toBe(create.body.plan._id);
  });

  test('POST /plans/:id/vault attaches a vault and unlocks active status', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'NoVault',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' }
      })
    );
    expect(create.body.plan.status).toBe('pending_vault');

    const attach = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/vault`).send({
        network: 'base-sepolia',
        stablecoinSymbol: 'USDC',
        stablecoinAddress: USDC_BASE_SEPOLIA,
        vaultAddress: TEST_VAULT
      })
    );
    expect(attach.status).toBe(200);
    expect(attach.body.plan.vault.vaultAddress).toBe(TEST_VAULT);
    expect(attach.body.plan.status).toBe('active');
  });

  // ---------- Contributions ----------

  test('POST /contributions/verify accepts a verified contribution and rejects replay', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Contrib',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    jest.spyOn(stablecoinVaultService, 'verifyContribution').mockResolvedValue({
      txHash: '0x' + 'b'.repeat(64),
      network: 'base-sepolia',
      blockNumber: 1,
      confirmations: 5,
      fromAddress: '0x' + '1'.repeat(40),
      toVaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      amountRaw: '7500000',
      amountFormatted: '7.5',
      amountUsdAssumingPeg: 7.5
    });
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '7500000',
      balanceFormatted: '7.5',
      balanceUsdAssumingPeg: 7.5,
      readAt: new Date().toISOString()
    });
    const planId = create.body.plan._id;

    const first = await authed(
      request(app)
        .post(`/api/compute-savings/plans/${planId}/contributions/verify`)
        .send({ txHash: '0x' + 'b'.repeat(64) })
    );
    expect(first.status).toBe(200);
    expect(first.body.alreadyRecorded).toBe(false);
    expect(first.body.entry.amountUsd).toBe(7.5);

    const replay = await authed(
      request(app)
        .post(`/api/compute-savings/plans/${planId}/contributions/verify`)
        .send({ txHash: '0x' + 'b'.repeat(64) })
    );
    expect(replay.status).toBe(200);
    expect(replay.body.alreadyRecorded).toBe(true);
    const entries = await ComputeSavingsLedgerEntry.find({ planId, type: 'contribution' });
    expect(entries.length).toBe(1);
  });

  // ---------- Withdrawal prepare + confirm via HTTP ----------

  test('POST /withdrawals/prepare and /confirm settle the ledger', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'WPrep',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { earlyWithdrawalAllowed: true, earlyWithdrawalRequiresGuardians: false }
      })
    );
    const planId = create.body.plan._id;

    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '5000000',
      balanceFormatted: '5.0',
      balanceUsdAssumingPeg: 5,
      readAt: new Date().toISOString()
    });

    const prep = await authed(
      request(app).post(`/api/compute-savings/plans/${planId}/withdrawals/prepare`).send({
        destinationAddress: TEST_DEST,
        amountRaw: '1000000'
      })
    );
    expect(prep.status).toBe(200);
    expect(prep.body.preparedTx.data).toMatch(/^0xa9059cbb/);

    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue({
      getTransactionReceipt: async () => ({ status: 1, blockNumber: 1 })
    });
    const confirm = await authed(
      request(app)
        .post(`/api/compute-savings/plans/${planId}/withdrawals/${prep.body.entry._id}/confirm`)
        .send({ txHash: '0x' + 'd'.repeat(64) })
    );
    expect(confirm.status).toBe(200);
    expect(confirm.body.entry.type).toBe('withdrawal_settled');
  });

  test('POST /withdrawals/:id/confirm rejects bad txHash', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'BadConfirm',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { earlyWithdrawalAllowed: true, earlyWithdrawalRequiresGuardians: false }
      })
    );
    const r = await authed(
      request(app)
        .post(`/api/compute-savings/plans/${create.body.plan._id}/withdrawals/000000000000000000000000/confirm`)
        .send({ txHash: 'not-a-hash' })
    );
    expect(r.status).toBe(400);
  });

  // ---------- Shroud quote / purchase / inference HTTP ----------

  test('POST /shroud/quote returns CU quote', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Quote',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const r = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/shroud/quote`).send({
        amountUsd: 25
      })
    );
    expect(r.status).toBe(200);
    expect(r.body.quote.cuQuoted).toBeGreaterThan(0);
    expect(r.body.quote.isEstimate).toBe(true);
  });

  test('POST /shroud/purchase reserves CU after vault has balance', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Buy',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    await ComputeSavingsPlan.findByIdAndUpdate(create.body.plan._id, {
      'financials.currentVaultBalanceUsd': 100
    });
    jest.spyOn(shroudComputeService, 'recordCuReservation').mockResolvedValue({
      amountUsd: 5,
      cuQuoted: 250,
      usdPerCu: 0.02,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      isEstimate: true,
      planId: create.body.plan._id,
      externalReference: null,
      partnerResponse: null
    });
    const r = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/shroud/purchase`).send({
        amountUsd: 5
      })
    );
    expect(r.status).toBe(200);
    expect(r.body.entry.type).toBe('shroud_cu_purchase');
    expect(r.body.reservation.cuQuoted).toBe(250);
  });

  test('POST /shroud/inference debits CU and returns content', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Inf',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    await ComputeSavingsPlan.findByIdAndUpdate(create.body.plan._id, {
      'shroud.cuBalanceCache': 500
    });
    jest.spyOn(shroudComputeService, 'chatCompletion').mockResolvedValue({
      requestId: 'r-route',
      model: 'Qwen/Qwen3-32B',
      choice: { role: 'assistant', content: 'Reply.' },
      finishReason: 'stop',
      usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
      cuEstimated: 0.5,
      usdEstimated: 0.01
    });
    const r = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/shroud/inference`).send({
        model: 'Qwen/Qwen3-32B',
        messages: [{ role: 'user', content: 'hi' }],
        maxTokens: 64
      })
    );
    expect(r.status).toBe(200);
    expect(r.body.completion.message.content).toBe('Reply.');
    expect(r.body.entry.type).toBe('shroud_compute_usage');
  });

  // ---------- Ledger filtering ----------

  test('GET /ledger filters by entry type', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Ledg',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const planId = create.body.plan._id;
    await ComputeSavingsLedgerEntry.create([
      {
        planId,
        type: 'contribution',
        status: 'settled',
        idempotencyKey: 'L1',
        asset: { symbol: 'USDC', address: USDC_BASE_SEPOLIA, decimals: 6 },
        network: 'base-sepolia',
        amountRaw: '0',
        amountUsd: 1,
        direction: 'credit',
        settledAt: new Date()
      },
      {
        planId,
        type: 'adjustment',
        status: 'settled',
        idempotencyKey: 'L2',
        asset: { symbol: 'USDC', address: USDC_BASE_SEPOLIA, decimals: 6 },
        network: 'base-sepolia',
        amountRaw: '0',
        amountUsd: 2,
        direction: 'credit',
        settledAt: new Date()
      }
    ]);

    const all = await authed(request(app).get(`/api/compute-savings/plans/${planId}/ledger`));
    expect(all.body.ledger.length).toBe(2);
    const filtered = await authed(
      request(app).get(`/api/compute-savings/plans/${planId}/ledger?type=adjustment`)
    );
    expect(filtered.body.ledger.length).toBe(1);
    expect(filtered.body.ledger[0].type).toBe('adjustment');
  });

  // ---------- Monthly usage, KYC refresh, reconcile ----------

  test('GET /usage/month returns monthly spend with cap details', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Cap',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { monthlyComputeSpendCapUsd: 50 }
      })
    );
    await ComputeSavingsLedgerEntry.create({
      planId: create.body.plan._id,
      type: 'shroud_compute_usage',
      status: 'settled',
      idempotencyKey: 'usage-1',
      asset: { symbol: 'USDC', address: USDC_BASE_SEPOLIA, decimals: 6 },
      network: 'base-sepolia',
      amountRaw: '0',
      amountUsd: 12.5,
      direction: 'debit',
      settledAt: new Date()
    });
    const r = await authed(request(app).get(`/api/compute-savings/plans/${create.body.plan._id}/usage/month`));
    expect(r.status).toBe(200);
    expect(r.body.monthSpentUsd).toBeCloseTo(12.5, 4);
    expect(r.body.monthlyCapUsd).toBe(50);
    expect(r.body.remainingUsd).toBeCloseTo(37.5, 4);
  });

  test('POST /kyc/refresh and /reconcile work for owner', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'KycRecon',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const kyc = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/kyc/refresh`)
    );
    expect(kyc.status).toBe(200);

    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '0',
      balanceFormatted: '0',
      balanceUsdAssumingPeg: 0,
      readAt: new Date().toISOString()
    });
    const recon = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/reconcile`)
    );
    expect(recon.status).toBe(200);
  });

  // ---------- Guardians ----------

  test('PUT /guardians replaces the guardian list', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Guards',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const guardian = await User.create({
      email: `gd-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const r = await authed(
      request(app).put(`/api/compute-savings/plans/${create.body.plan._id}/guardians`).send({
        guardians: [
          { userId: guardian._id.toString(), name: guardian.email, role: 'co_guardian' }
        ]
      })
    );
    expect(r.status).toBe(200);
    expect(r.body.plan.guardians.length).toBe(1);
  });

  // ---------- Approval HTTP edges ----------

  test('POST /approvals/:id/cancel forbids non-requester', async () => {
    if (skipIfNoDb()) return;
    const guardian = await User.create({
      email: `cn-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const guardianToken = jwt.sign({ id: guardian._id }, JWT_SECRET, { expiresIn: '1h' });

    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'CnP',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: {
          earlyWithdrawalAllowed: true,
          earlyWithdrawalRequiresGuardians: true,
          guardianApprovalsRequiredForWithdrawal: 1
        }
      })
    );
    await authed(
      request(app).put(`/api/compute-savings/plans/${create.body.plan._id}/guardians`).send({
        guardians: [
          {
            userId: guardian._id.toString(),
            name: guardian.email,
            role: 'co_guardian',
            acceptedAt: new Date().toISOString()
          }
        ]
      })
    );
    const a = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/approvals`).send({
        operation: 'withdrawal',
        operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
        requiredApprovals: 1
      })
    );
    expect(a.status).toBe(201);

    const cancel = await request(app)
      .post(`/api/compute-savings/plans/${create.body.plan._id}/approvals/${a.body.approval._id}/cancel`)
      .set('Authorization', `Bearer ${guardianToken}`);
    expect(cancel.status).toBe(403);
  });

  test('POST /approvals validates payload (rejects unknown operation)', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Inv',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const r = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/approvals`).send({
        operation: 'something_else',
        operationPayload: {}
      })
    );
    expect(r.status).toBe(400);
  });

  // ---------- Lifecycle invalid target ----------

  test('POST /lifecycle rejects invalid transitions', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'BadL',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    // active -> matured without policy maturity
    const r = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/lifecycle`).send({
        target: 'matured'
      })
    );
    expect(r.status).toBe(409);
    expect(r.body.error).toMatch(/maturity criteria/);
  });

  // ---------- Cross-user isolation ----------

  test('Another authenticated user cannot view or mutate someone else’s plan', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Mine',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    const stranger = await User.create({
      email: `s-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const strangerToken = jwt.sign({ id: stranger._id }, JWT_SECRET, { expiresIn: '1h' });

    const view = await request(app)
      .get(`/api/compute-savings/plans/${create.body.plan._id}`)
      .set('Authorization', `Bearer ${strangerToken}`);
    expect(view.status).toBe(403);

    const mutate = await request(app)
      .post(`/api/compute-savings/plans/${create.body.plan._id}/vault`)
      .set('Authorization', `Bearer ${strangerToken}`)
      .send({
        network: 'base-sepolia',
        stablecoinSymbol: 'USDC',
        stablecoinAddress: USDC_BASE_SEPOLIA,
        vaultAddress: '0x' + 'e'.repeat(40)
      });
    expect(mutate.status).toBe(403);
  });

  test('GET /plans/:id rejects malformed planId with 400', async () => {
    if (skipIfNoDb()) return;
    const r = await authed(request(app).get('/api/compute-savings/plans/not-an-id'));
    expect(r.status).toBe(400);
  });

  // ---------- Webhook event variations ----------

  test('webhook ignores unknown event types', async () => {
    if (skipIfNoDb()) return;
    process.env.SHROUD_WEBHOOK_SECRET = 'test-secret';
    const body = JSON.stringify({ type: 'noop.demo' });
    const crypto = await import('node:crypto');
    const sig = crypto.createHmac('sha256', 'test-secret').update(body).digest('hex');
    const r = await request(app)
      .post('/api/compute-savings/webhooks/shroud')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Shroud-Signature', `sha256=${sig}`)
      .send(body);
    expect(r.status).toBe(200);
    expect(r.body.ignored).toBe(true);
    delete process.env.SHROUD_WEBHOOK_SECRET;
  });

  test('webhook rejects malformed JSON body', async () => {
    if (skipIfNoDb()) return;
    process.env.SHROUD_WEBHOOK_SECRET = 'test-secret';
    const body = 'not-json';
    const crypto = await import('node:crypto');
    const sig = crypto.createHmac('sha256', 'test-secret').update(body).digest('hex');
    const r = await request(app)
      .post('/api/compute-savings/webhooks/shroud')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Shroud-Signature', `sha256=${sig}`)
      .send(body);
    expect(r.status).toBe(400);
    delete process.env.SHROUD_WEBHOOK_SECRET;
  });

  test('webhook accepts shared-secret header fallback', async () => {
    if (skipIfNoDb()) return;
    process.env.SHROUD_WEBHOOK_SECRET = 'test-secret';
    const body = JSON.stringify({ type: 'noop' });
    const r = await request(app)
      .post('/api/compute-savings/webhooks/shroud')
      .set('Content-Type', 'application/octet-stream')
      .set('X-Shroud-Secret', 'test-secret')
      .send(body);
    expect(r.status).toBe(200);
    delete process.env.SHROUD_WEBHOOK_SECRET;
  });

  test('webhook fails closed by default when no SHROUD_WEBHOOK_SECRET is set', async () => {
    if (skipIfNoDb()) return;
    delete process.env.SHROUD_WEBHOOK_SECRET;
    delete process.env.ALLOW_UNSIGNED_SHROUD_WEBHOOK;
    const body = JSON.stringify({ type: 'noop' });
    const r = await request(app)
      .post('/api/compute-savings/webhooks/shroud')
      .set('Content-Type', 'application/octet-stream')
      .send(body);
    expect(r.status).toBe(503);
  });

  test('webhook accepts unsigned only with explicit ALLOW_UNSIGNED_SHROUD_WEBHOOK=true', async () => {
    if (skipIfNoDb()) return;
    delete process.env.SHROUD_WEBHOOK_SECRET;
    process.env.ALLOW_UNSIGNED_SHROUD_WEBHOOK = 'true';
    try {
      const body = JSON.stringify({ type: 'noop' });
      const r = await request(app)
        .post('/api/compute-savings/webhooks/shroud')
        .set('Content-Type', 'application/octet-stream')
        .send(body);
      expect(r.status).toBe(200);
    } finally {
      delete process.env.ALLOW_UNSIGNED_SHROUD_WEBHOOK;
    }
  });

  test('webhook fails closed for staging/prod variants too (not just NODE_ENV=production)', async () => {
    if (skipIfNoDb()) return;
    delete process.env.SHROUD_WEBHOOK_SECRET;
    delete process.env.ALLOW_UNSIGNED_SHROUD_WEBHOOK;
    const originalEnv = process.env.NODE_ENV;
    try {
      for (const env of ['production', 'prod', 'staging']) {
        process.env.NODE_ENV = env;
        const r = await request(app)
          .post('/api/compute-savings/webhooks/shroud')
          .set('Content-Type', 'application/octet-stream')
          .send(JSON.stringify({ type: 'noop' }));
        expect(r.status).toBe(503);
      }
    } finally {
      if (originalEnv !== undefined) process.env.NODE_ENV = originalEnv;
      else delete process.env.NODE_ENV;
    }
  });

  // ---------- Audit log persistence ----------

  test('Audit log row is written when a plan is created', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'Audited',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      })
    );
    expect(create.status).toBe(201);

    // auditService.log catches errors and returns null, so the route never errors
    // even if audit persistence fails. Verify the row actually landed in Mongo.
    const log = await AuditLog.findOne({
      action: 'compute_savings_plan_create',
      'resource.id': create.body.plan._id
    });
    expect(log).toBeTruthy();
    expect(log.actor.userId.toString()).toBe(testUser._id.toString());
    expect(log.actor.email).toBe(testUser.email);
    expect(log.resource.type).toBe('compute_savings_plan');
    expect(log.status).toBe('success');
    expect(log.details.status).toBe('active');
  });

  test('AuditLog.log static accepts both entityType/Id and resource shapes', async () => {
    if (skipIfNoDb()) return;
    // Old shape used by integrations.js / plugins.js / integrationAudit.js — these
    // calls were silently dropping audit events before the schema + static fix.
    const a = await AuditLog.log({
      action: 'integration.create.test',
      entityType: 'integration',
      entityId: 'conn-123',
      actor: { userId: testUser._id, email: testUser.email, ip: '1.2.3.4' },
      metadata: { provider: 'test' }
    });
    expect(a).toBeTruthy();
    expect(a.resource.type).toBe('integration');
    expect(a.resource.id).toBe('conn-123');
    expect(a.actor.ipAddress).toBe('1.2.3.4');

    // New shape used by routes/compute-savings.js via auditService.log.
    const b = await AuditLog.log({
      action: 'compute_savings.test',
      resource: { type: 'compute_savings_plan', id: 'plan-xyz' },
      actor: { userId: testUser._id }
    });
    expect(b).toBeTruthy();
    expect(b.resource.type).toBe('compute_savings_plan');
    expect(b.resource.id).toBe('plan-xyz');
  });

  test('Audit log row is written when a withdrawal is prepared', async () => {
    if (skipIfNoDb()) return;
    const create = await authed(
      request(app).post('/api/compute-savings/plans').send({
        estate: { vaultId: 'vault-route' },
        name: 'AuditedW',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { earlyWithdrawalAllowed: true, earlyWithdrawalRequiresGuardians: false }
      })
    );
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '5000000',
      balanceFormatted: '5.0',
      balanceUsdAssumingPeg: 5,
      readAt: new Date().toISOString()
    });

    const prep = await authed(
      request(app).post(`/api/compute-savings/plans/${create.body.plan._id}/withdrawals/prepare`).send({
        destinationAddress: TEST_DEST,
        amountRaw: '1000000'
      })
    );
    expect(prep.status).toBe(200);

    const auditRow = await AuditLog.findOne({
      action: 'compute_savings_withdrawal_prepared'
    });
    expect(auditRow).toBeTruthy();
    expect(auditRow.details.destination).toBe(TEST_DEST);
    expect(auditRow.details.amountRaw).toBe('1000000');
    expect(auditRow.details.ledgerEntryId).toBe(prep.body.entry._id);
  });

});
