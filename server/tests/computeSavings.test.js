import { jest, describe, test, expect, beforeEach, beforeAll, afterAll, afterEach } from '@jest/globals';
import mongoose from 'mongoose';
import ComputeSavingsPlan from '../models/ComputeSavingsPlan.js';
import ComputeSavingsLedgerEntry from '../models/ComputeSavingsLedgerEntry.js';
import ComputeSavingsApproval from '../models/ComputeSavingsApproval.js';
import { DeployedContract } from '../models/DeployedContract.js';
import User from '../models/User.js';
import computeSavingsService from '../services/computeSavingsService.js';
import shroudComputeService from '../services/shroudComputeService.js';
import stablecoinVaultService from '../services/stablecoinVaultService.js';
import {
  createPlanSchema,
  attachVaultSchema,
  shroudInferenceSchema,
  requestApprovalSchema,
  approvalDecisionSchema,
  lifecycleSchema,
  parseOrThrow
} from '../validators/computeSavingsValidator.js';

const MONGODB_TEST_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/heir_test_compute_savings';

const TEST_VAULT = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const TEST_PARENT = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const TEST_DEST = '0xcccccccccccccccccccccccccccccccccccccccc';
const USDC_BASE_SEPOLIA = '0x036cbd53842c5426634e7929541ec2318f3dcf7e';
const TX_HASH = '0x' + 'a'.repeat(64);

describe('Compute Savings - validators', () => {
  test('createPlanSchema requires estate ref with vaultId or contractAddress', () => {
    expect(() =>
      parseOrThrow(createPlanSchema, {
        estate: {},
        name: 'Plan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' }
      })
    ).toThrow(/estate must include vaultId or contractAddress/);
  });

  test('createPlanSchema accepts a minimal valid payload', () => {
    const parsed = parseOrThrow(createPlanSchema, {
      estate: { vaultId: 'vault-1' },
      name: 'Plan',
      beneficiary: { name: 'Naomi' },
      compliance: { disclosuresVersion: 'v1' }
    });
    expect(parsed.estate.vaultId).toBe('vault-1');
  });

  test('attachVaultSchema rejects invalid addresses', () => {
    expect(() =>
      parseOrThrow(attachVaultSchema, {
        network: 'base-sepolia',
        stablecoinSymbol: 'USDC',
        stablecoinAddress: 'not-an-address',
        vaultAddress: 'nope'
      })
    ).toThrow(/Invalid request/);
  });

  test('shroudInferenceSchema enforces message limits', () => {
    expect(() =>
      parseOrThrow(shroudInferenceSchema, {
        model: 'm',
        messages: []
      })
    ).toThrow(/Invalid request/);
  });
});

describe('Compute Savings - stablecoin vault service', () => {
  test('resolves a registered stablecoin', () => {
    const r = stablecoinVaultService.resolveStablecoin(
      'base-sepolia',
      'USDC',
      USDC_BASE_SEPOLIA
    );
    expect(r.symbol).toBe('USDC');
    expect(r.address).toBe(USDC_BASE_SEPOLIA);
  });

  test('rejects mismatched stablecoin address', () => {
    expect(() =>
      stablecoinVaultService.resolveStablecoin(
        'base-sepolia',
        'USDC',
        '0x' + '1'.repeat(40)
      )
    ).toThrow(/does not match canonical address/);
  });

  test('prepareWithdrawalTransaction returns valid encoded transfer data', () => {
    const tx = stablecoinVaultService.prepareWithdrawalTransaction({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      destinationAddress: TEST_DEST,
      amountRaw: '1000000'
    });
    expect(tx.from).toBe(TEST_VAULT);
    expect(tx.to).toBe(USDC_BASE_SEPOLIA);
    expect(tx.data).toMatch(/^0xa9059cbb/);
    expect(tx.requiresSignerWithControl).toBe(true);
  });

  test('usdToRawAssumingPeg / rawToUsdAssumingPeg are inverses', () => {
    const raw = stablecoinVaultService.usdToRawAssumingPeg(123.45, 6);
    expect(raw).toBe('123450000');
    expect(stablecoinVaultService.rawToUsdAssumingPeg(raw, 6)).toBe(123.45);
  });
});

describe('Compute Savings - shroud compute service', () => {
  test('quoteCu rejects non-positive amounts', () => {
    expect(() => shroudComputeService.quoteCu({ amountUsd: 0 })).toThrow();
  });

  test('quoteCu returns a labelled estimate', () => {
    const q = shroudComputeService.quoteCu({ amountUsd: 10 });
    expect(q.cuQuoted).toBeGreaterThan(0);
    expect(q.isEstimate).toBe(true);
    expect(typeof q.expiresAt).toBe('string');
  });

  test('estimateCuForTokens scales with token count', () => {
    const a = shroudComputeService.estimateCuForTokens(1000);
    const b = shroudComputeService.estimateCuForTokens(2000);
    expect(b).toBeGreaterThan(a);
  });
});

const dbAvailable = await (async () => {
  try {
    await mongoose.connect(MONGODB_TEST_URI, { serverSelectionTimeoutMS: 1500 });
    await mongoose.connection.db.admin().ping();
    return true;
  } catch (error) {
    return false;
  }
})();

const describeIfDb = dbAvailable ? describe : describe.skip;

describeIfDb('Compute Savings - service integration with Mongo', () => {
  let testUser;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(MONGODB_TEST_URI);
    }
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
  });

  beforeEach(async () => {
    await ComputeSavingsLedgerEntry.deleteMany({});
    await ComputeSavingsPlan.deleteMany({});
    await User.deleteMany({});
    testUser = await User.create({
      email: `compute-${Date.now()}@example.com`,
      vaults: [{ id: 'vault-abc', name: 'Estate A' }],
      profile: { kycStatus: 'approved', kycVerified: true }
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('createPlan refuses estates the user does not own (vaultId branch)', async () => {
    await expect(
      computeSavingsService.createPlan({
        user: testUser,
        payload: {
          estate: { vaultId: 'someone-elses-vault' },
          name: 'Plan',
          beneficiary: { name: 'B' },
          compliance: { disclosuresVersion: 'v1' }
        }
      })
    ).rejects.toThrow(/Estate not owned/);
  });

  test('createPlan accepts a deployed-contract estate when the user owns the wallet', async () => {
    await DeployedContract.deleteMany({});
    const ownerWallet = '0x' + 'f'.repeat(40);
    const contractAddr = '0x' + '1'.repeat(40);
    const owner = await User.create({
      email: `owner-dep-${Date.now()}@x.com`,
      wallets: [{ address: ownerWallet, chain: 'base' }],
      profile: { kycStatus: 'approved', kycVerified: true }
    });
    await DeployedContract.create({
      userAddress: ownerWallet,
      contractAddress: contractAddr,
      network: 'base-sepolia',
      type: 'inheritance',
      deploymentTx: '0x' + '2'.repeat(64)
    });

    const plan = await computeSavingsService.createPlan({
      user: owner,
      payload: {
        estate: { contractAddress: contractAddr, network: 'base-sepolia' },
        name: 'DepPlan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    expect(plan.estate.contractAddress).toBe(contractAddr);
    expect(plan.status).toBe('active');
  });

  test('createPlan rejects a deployed-contract estate when the user does NOT own the wallet', async () => {
    await DeployedContract.deleteMany({});
    const otherWallet = '0x' + 'a'.repeat(40);
    const contractAddr = '0x' + '3'.repeat(40);
    await DeployedContract.create({
      userAddress: otherWallet,
      contractAddress: contractAddr,
      network: 'base-sepolia',
      type: 'inheritance',
      deploymentTx: '0x' + '4'.repeat(64)
    });
    await expect(
      computeSavingsService.createPlan({
        user: testUser,
        payload: {
          estate: { contractAddress: contractAddr, network: 'base-sepolia' },
          name: 'NotMine',
          beneficiary: { name: 'B' },
          compliance: { disclosuresVersion: 'v1' }
        }
      })
    ).rejects.toThrow(/Estate not owned/);
  });

  test('createPlan rejects when the network has no RPC configured', async () => {
    const original = process.env.EVM_RPC_URL_OPTIMISM;
    delete process.env.EVM_RPC_URL_OPTIMISM;
    try {
      await expect(
        computeSavingsService.createPlan({
          user: testUser,
          payload: {
            estate: { vaultId: 'vault-abc' },
            name: 'NoRPC',
            beneficiary: { name: 'B' },
            compliance: { disclosuresVersion: 'v1' },
            vault: {
              network: 'optimism',
              stablecoinSymbol: 'USDC',
              stablecoinAddress: '0x0b2c639c533813f4aa9d7837caf62653d097ff85',
              vaultAddress: TEST_VAULT
            }
          }
        })
      ).rejects.toMatchObject({
        statusCode: 503,
        code: 'NETWORK_RPC_UNCONFIGURED'
      });
    } finally {
      if (original) process.env.EVM_RPC_URL_OPTIMISM = original;
    }
  });

  test('createPlan rejects when the deployed contract does not exist at all', async () => {
    await DeployedContract.deleteMany({});
    await expect(
      computeSavingsService.createPlan({
        user: testUser,
        payload: {
          estate: { contractAddress: '0x' + '9'.repeat(40), network: 'base-sepolia' },
          name: 'NoSuchContract',
          beneficiary: { name: 'B' },
          compliance: { disclosuresVersion: 'v1' }
        }
      })
    ).rejects.toThrow(/Estate not owned/);
  });

  test('createPlan persists with active status when KYC is approved and vault attached', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'Naomi Compute',
        beneficiary: { name: 'Naomi' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    expect(plan.status).toBe('active');
    expect(plan.vault.vaultAddress).toBe(TEST_VAULT);
  });

  test('verifyAndRecordContribution is idempotent on repeat tx hashes', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'Plan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });

    jest.spyOn(stablecoinVaultService, 'verifyContribution').mockResolvedValue({
      txHash: TX_HASH,
      network: 'base-sepolia',
      blockNumber: 1,
      confirmations: 5,
      fromAddress: TEST_PARENT,
      toVaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      amountRaw: '5000000',
      amountFormatted: '5.0',
      amountUsdAssumingPeg: 5
    });
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '5000000',
      balanceFormatted: '5.0',
      balanceUsdAssumingPeg: 5,
      readAt: new Date().toISOString()
    });

    const r1 = await computeSavingsService.verifyAndRecordContribution({
      planId: plan._id,
      user: testUser,
      payload: { txHash: TX_HASH }
    });
    expect(r1.alreadyRecorded).toBe(false);

    const r2 = await computeSavingsService.verifyAndRecordContribution({
      planId: plan._id,
      user: testUser,
      payload: { txHash: TX_HASH }
    });
    expect(r2.alreadyRecorded).toBe(true);

    const entries = await ComputeSavingsLedgerEntry.find({ planId: plan._id, type: 'contribution' });
    expect(entries.length).toBe(1);
  });

  test('purchaseShroudCu requires KYC and sufficient vault balance', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'Plan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });

    await expect(
      computeSavingsService.purchaseShroudCu({
        planId: plan._id,
        user: testUser,
        payload: { amountUsd: 5 }
      })
    ).rejects.toThrow(/Insufficient vault balance/);
  });

  test('reconcilePlan records drift when on-chain balance disagrees with ledger', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'Plan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    plan.financials.principalContributedRaw = '1000000';
    await plan.save();

    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '5000000',
      balanceFormatted: '5.0',
      balanceUsdAssumingPeg: 5,
      readAt: new Date().toISOString()
    });

    const result = await computeSavingsService.reconcilePlan({ plan });
    expect(result.recordedDrift).toBe(true);
    const recon = await ComputeSavingsLedgerEntry.findOne({ planId: plan._id, type: 'reconciliation' });
    expect(recon).toBeTruthy();
    expect(recon.direction).toBe('credit');
  });

  // ---------- Lifecycle ----------

  test('transitionStatus enforces allowed transitions', async () => {
    const plan = await ComputeSavingsPlan.create({
      ownerUserId: testUser._id,
      estate: { vaultId: 'vault-abc' },
      name: 'L',
      beneficiary: { name: 'B' },
      status: 'active'
    });

    await computeSavingsService.transitionStatus({ plan, target: 'paused' });
    expect(plan.status).toBe('paused');

    await computeSavingsService.transitionStatus({ plan, target: 'active' });
    expect(plan.status).toBe('active');

    await expect(
      computeSavingsService.transitionStatus({ plan, target: 'matured' })
    ).rejects.toThrow(/maturity/);

    await computeSavingsService.transitionStatus({
      plan,
      target: 'closed',
      reason: 'parent request'
    });
    expect(plan.status).toBe('closed');
    expect(plan.closedReason).toBe('parent request');
    await expect(
      computeSavingsService.transitionStatus({ plan, target: 'active' })
    ).rejects.toThrow(/Cannot transition/);
  });

  // ---------- Approvals ----------

  async function createPlanWithGuardians(guardianUsers, opts = {}) {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: opts.name || 'Plan w/ guardians',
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
          guardianApprovalsRequiredForWithdrawal: opts.requiredApprovals || 1,
          ...(opts.policy || {})
        }
      }
    });
    plan.guardians = guardianUsers.map((u) => ({
      userId: u._id,
      name: u.email,
      email: u.email,
      role: 'co_guardian',
      acceptedAt: new Date()
    }));
    await plan.save();
    return plan;
  }

  test('withdrawal requires approvals when policy demands and consumes approval exactly once', async () => {
    const guardianA = await User.create({
      email: `g1-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const guardianB = await User.create({
      email: `g2-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const plan = await createPlanWithGuardians([guardianA, guardianB], {
      requiredApprovals: 2
    });

    plan.financials.currentVaultBalanceRaw = '10000000';
    plan.financials.currentVaultBalanceUsd = 10;
    await plan.save();
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '10000000',
      balanceFormatted: '10.0',
      balanceUsdAssumingPeg: 10,
      readAt: new Date().toISOString()
    });

    await expect(
      computeSavingsService.prepareWithdrawal({
        planId: plan._id,
        user: testUser,
        payload: { destinationAddress: TEST_DEST, amountRaw: '1000000' }
      })
    ).rejects.toMatchObject({ statusCode: 412 });

    const approval = await computeSavingsService.requestApproval({
      plan,
      user: testUser,
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
      requiredApprovals: 2
    });
    expect(approval.status).toBe('pending');

    // First guardian approves -> still pending
    const after1 = await computeSavingsService.recordApprovalDecision({
      plan,
      approvalId: approval._id,
      user: guardianA,
      decision: 'approve'
    });
    expect(after1.status).toBe('pending');

    // Same guardian cannot vote twice
    await expect(
      computeSavingsService.recordApprovalDecision({
        plan,
        approvalId: approval._id,
        user: guardianA,
        decision: 'approve'
      })
    ).rejects.toThrow(/already decided/);

    // Second guardian approves -> approved
    const after2 = await computeSavingsService.recordApprovalDecision({
      plan,
      approvalId: approval._id,
      user: guardianB,
      decision: 'approve'
    });
    expect(after2.status).toBe('approved');

    // Approval can be consumed exactly once
    const result = await computeSavingsService.prepareWithdrawal({
      planId: plan._id,
      user: testUser,
      payload: {
        destinationAddress: TEST_DEST,
        amountRaw: '1000000',
        approvalId: after2._id
      }
    });
    expect(result.approvalConsumed).toBe(true);

    await expect(
      computeSavingsService.prepareWithdrawal({
        planId: plan._id,
        user: testUser,
        payload: {
          destinationAddress: TEST_DEST,
          amountRaw: '1000000',
          approvalId: after2._id
        }
      })
    ).rejects.toThrow(/cannot be consumed/);
  });

  test('rejecting a guardian flips approval status to rejected', async () => {
    const guardian = await User.create({
      email: `gr-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const plan = await createPlanWithGuardians([guardian], { requiredApprovals: 1 });

    const approval = await computeSavingsService.requestApproval({
      plan,
      user: testUser,
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '500000' },
      requiredApprovals: 1
    });
    const decided = await computeSavingsService.recordApprovalDecision({
      plan,
      approvalId: approval._id,
      user: guardian,
      decision: 'reject',
      note: 'no'
    });
    expect(decided.status).toBe('rejected');
  });

  test('approval payload mismatch is rejected', async () => {
    const guardian = await User.create({
      email: `gm-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const plan = await createPlanWithGuardians([guardian], { requiredApprovals: 1 });

    const approval = await computeSavingsService.requestApproval({
      plan,
      user: testUser,
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
      requiredApprovals: 1
    });
    await computeSavingsService.recordApprovalDecision({
      plan,
      approvalId: approval._id,
      user: guardian,
      decision: 'approve'
    });

    plan.financials.currentVaultBalanceRaw = '10000000';
    plan.financials.currentVaultBalanceUsd = 10;
    await plan.save();
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '10000000',
      balanceFormatted: '10.0',
      balanceUsdAssumingPeg: 10,
      readAt: new Date().toISOString()
    });

    // Submit different amount than approved -> rejected
    await expect(
      computeSavingsService.prepareWithdrawal({
        planId: plan._id,
        user: testUser,
        payload: {
          destinationAddress: TEST_DEST,
          amountRaw: '9999999',
          approvalId: approval._id
        }
      })
    ).rejects.toThrow(/payload does not match/);
  });

  // ---------- Monthly cap ----------

  test('runShroudInference rejects when monthly cap is exceeded', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'CapPlan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { monthlyComputeSpendCapUsd: 0.10 }
      }
    });
    plan.shroud.cuBalanceCache = 1000;
    await plan.save();

    // Pre-existing usage entry already at the cap
    await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'shroud_compute_usage',
      status: 'settled',
      idempotencyKey: 'pre-1',
      asset: { symbol: 'USDC', address: USDC_BASE_SEPOLIA, decimals: 6 },
      network: 'base-sepolia',
      amountRaw: '0',
      amountUsd: 0.09,
      direction: 'debit',
      settledAt: new Date()
    });

    await expect(
      computeSavingsService.runShroudInference({
        planId: plan._id,
        user: testUser,
        payload: {
          model: 'Qwen/Qwen3-32B',
          messages: [{ role: 'user', content: 'a'.repeat(8000) }],
          maxTokens: 2000
        }
      })
    ).rejects.toThrow(/Monthly compute cap/);
  });

  // ---------- Webhook ingestion ----------

  test('ingestShroudUsageEvent records a usage entry idempotently', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'WebPlan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    plan.shroud.cuBalanceCache = 100;
    await plan.save();

    const r1 = await computeSavingsService.ingestShroudUsageEvent({
      planId: plan._id,
      requestId: 'req_abc',
      model: 'Qwen/Qwen3-32B',
      cuCharged: 5,
      usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 }
    });
    expect(r1.alreadyRecorded).toBe(false);

    const r2 = await computeSavingsService.ingestShroudUsageEvent({
      planId: plan._id,
      requestId: 'req_abc',
      model: 'Qwen/Qwen3-32B',
      cuCharged: 5,
      usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 }
    });
    expect(r2.alreadyRecorded).toBe(true);

    const usageEntries = await ComputeSavingsLedgerEntry.find({
      planId: plan._id,
      type: 'shroud_compute_usage'
    });
    expect(usageEntries.length).toBe(1);
    expect(usageEntries[0].shroudUsage.requestId).toBe('req_abc');
  });

  // ---------- Admin adjustment ----------

  test('recordAdjustment writes a ledger entry with reason', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'AdjPlan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    const entry = await computeSavingsService.recordAdjustment({
      plan,
      payload: { amountUsd: 1.23, direction: 'credit', reason: 'reconciliation correction' },
      actorUserId: testUser._id
    });
    expect(entry.type).toBe('adjustment');
    expect(entry.amountUsd).toBe(1.23);
    expect(entry.description).toBe('reconciliation correction');
  });

  // ---------- prepareWithdrawal happy + boundary ----------

  test('prepareWithdrawal succeeds without approval when policy permits', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'NoApproval',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { earlyWithdrawalAllowed: true, earlyWithdrawalRequiresGuardians: false }
      }
    });
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '5000000',
      balanceFormatted: '5.0',
      balanceUsdAssumingPeg: 5,
      readAt: new Date().toISOString()
    });

    const r = await computeSavingsService.prepareWithdrawal({
      planId: plan._id,
      user: testUser,
      payload: { destinationAddress: TEST_DEST, amountRaw: '1000000' }
    });
    expect(r.approvalConsumed).toBe(false);
    expect(r.preparedTx.from).toBe(TEST_VAULT);
    expect(r.preparedTx.to).toBe(USDC_BASE_SEPOLIA);
    expect(r.entry.type).toBe('withdrawal_prepared');
    expect(r.entry.status).toBe('pending');
  });

  test('prepareWithdrawal rejects when amount exceeds vault balance', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'OverBal',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { earlyWithdrawalAllowed: true, earlyWithdrawalRequiresGuardians: false }
      }
    });
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '100',
      balanceFormatted: '0.0001',
      balanceUsdAssumingPeg: 0.0001,
      readAt: new Date().toISOString()
    });
    await expect(
      computeSavingsService.prepareWithdrawal({
        planId: plan._id,
        user: testUser,
        payload: { destinationAddress: TEST_DEST, amountRaw: '1000000' }
      })
    ).rejects.toThrow(/exceeds vault balance/);
  });

  test('prepareWithdrawal rejects when no vault attached', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'NoVault',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' }
      }
    });
    await expect(
      computeSavingsService.prepareWithdrawal({
        planId: plan._id,
        user: testUser,
        payload: { destinationAddress: TEST_DEST, amountRaw: '1000000' }
      })
    ).rejects.toThrow(/no vault attached/);
  });

  test('prepareWithdrawal rejects when early withdrawal disallowed and not matured', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'Locked',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { earlyWithdrawalAllowed: false }
      }
    });
    await expect(
      computeSavingsService.prepareWithdrawal({
        planId: plan._id,
        user: testUser,
        payload: { destinationAddress: TEST_DEST, amountRaw: '1' }
      })
    ).rejects.toThrow(/Early withdrawal is not allowed/);
  });

  // ---------- confirmWithdrawal ----------

  test('confirmWithdrawal records settlement and is idempotent on replay', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'Settle',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { earlyWithdrawalAllowed: true, earlyWithdrawalRequiresGuardians: false }
      }
    });

    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '5000000',
      balanceFormatted: '5.0',
      balanceUsdAssumingPeg: 5,
      readAt: new Date().toISOString()
    });
    const prep = await computeSavingsService.prepareWithdrawal({
      planId: plan._id,
      user: testUser,
      payload: { destinationAddress: TEST_DEST, amountRaw: '1000000' }
    });

    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue({
      getTransactionReceipt: async () => ({ status: 1, blockNumber: 100 })
    });

    const r1 = await computeSavingsService.confirmWithdrawal({
      planId: plan._id,
      user: testUser,
      ledgerEntryId: prep.entry._id,
      txHash: TX_HASH
    });
    expect(r1.alreadySettled).toBe(false);
    expect(r1.entry.type).toBe('withdrawal_settled');

    const r2 = await computeSavingsService.confirmWithdrawal({
      planId: plan._id,
      user: testUser,
      ledgerEntryId: prep.entry._id,
      txHash: TX_HASH
    });
    expect(r2.alreadySettled).toBe(true);

    const settled = await ComputeSavingsLedgerEntry.find({
      planId: plan._id,
      type: 'withdrawal_settled'
    });
    expect(settled.length).toBe(1);
  });

  test('confirmWithdrawal rejects unconfirmed transactions', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'NotConfirmed',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { earlyWithdrawalAllowed: true, earlyWithdrawalRequiresGuardians: false }
      }
    });
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockResolvedValue({
      network: 'base-sepolia',
      vaultAddress: TEST_VAULT,
      stablecoinAddress: USDC_BASE_SEPOLIA,
      balanceRaw: '5000000',
      balanceFormatted: '5.0',
      balanceUsdAssumingPeg: 5,
      readAt: new Date().toISOString()
    });
    const prep = await computeSavingsService.prepareWithdrawal({
      planId: plan._id,
      user: testUser,
      payload: { destinationAddress: TEST_DEST, amountRaw: '1000000' }
    });

    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue({
      getTransactionReceipt: async () => null
    });
    await expect(
      computeSavingsService.confirmWithdrawal({
        planId: plan._id,
        user: testUser,
        ledgerEntryId: prep.entry._id,
        txHash: TX_HASH
      })
    ).rejects.toThrow(/not confirmed/);
  });

  // ---------- runShroudInference happy + boundaries ----------

  test('runShroudInference debits CU, persists usage, and returns completion', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'InfPlan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    plan.shroud.cuBalanceCache = 100;
    await plan.save();

    jest.spyOn(shroudComputeService, 'chatCompletion').mockResolvedValue({
      requestId: 'req-1',
      model: 'Qwen/Qwen3-32B',
      choice: { role: 'assistant', content: 'Hello.' },
      finishReason: 'stop',
      usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
      cuEstimated: 0.5,
      usdEstimated: 0.01,
      isEstimate: true,
      receivedAt: new Date().toISOString()
    });

    const r = await computeSavingsService.runShroudInference({
      planId: plan._id,
      user: testUser,
      payload: {
        model: 'Qwen/Qwen3-32B',
        messages: [{ role: 'user', content: 'hi' }],
        maxTokens: 64
      }
    });
    expect(r.completion.message.content).toBe('Hello.');
    expect(r.entry.type).toBe('shroud_compute_usage');
    expect(r.entry.shroudUsage.requestId).toBe('req-1');
    const reloaded = await ComputeSavingsPlan.findById(plan._id);
    expect(reloaded.shroud.cuBalanceCache).toBeCloseTo(99.5, 4);
    expect(reloaded.financials.computeSpentUsd).toBeCloseTo(0.01, 4);
  });

  test('runShroudInference refuses to record usage when Shroud omits request id', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'NoId',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    plan.shroud.cuBalanceCache = 100;
    await plan.save();
    jest.spyOn(shroudComputeService, 'chatCompletion').mockResolvedValue({
      requestId: null,
      model: 'm',
      choice: { role: 'assistant', content: 'x' },
      finishReason: 'stop',
      usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 },
      cuEstimated: 0.01,
      usdEstimated: 0.0002
    });
    await expect(
      computeSavingsService.runShroudInference({
        planId: plan._id,
        user: testUser,
        payload: {
          model: 'm',
          messages: [{ role: 'user', content: 'hi' }],
          maxTokens: 64
        }
      })
    ).rejects.toMatchObject({ code: 'SHROUD_MISSING_REQUEST_ID', statusCode: 502 });
  });

  test('runShroudInference rejects when no CU reserved', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'NoCU',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    await expect(
      computeSavingsService.runShroudInference({
        planId: plan._id,
        user: testUser,
        payload: {
          model: 'Qwen/Qwen3-32B',
          messages: [{ role: 'user', content: 'hi' }],
          maxTokens: 64
        }
      })
    ).rejects.toThrow(/No CU balance/);
  });

  test('runShroudInference rejects when per-request cap exceeded', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'PerReqCap',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        },
        policy: { perRequestComputeCapUsd: 0.0001 }
      }
    });
    plan.shroud.cuBalanceCache = 1000;
    await plan.save();
    await expect(
      computeSavingsService.runShroudInference({
        planId: plan._id,
        user: testUser,
        payload: {
          model: 'Qwen/Qwen3-32B',
          messages: [{ role: 'user', content: 'a'.repeat(8000) }],
          maxTokens: 2000
        }
      })
    ).rejects.toThrow(/per-request cap/);
  });

  // ---------- purchaseShroudCu ----------

  test('purchaseShroudCu credits CU balance after sufficient vault balance', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'BuyCU',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    plan.financials.currentVaultBalanceUsd = 100;
    await plan.save();

    jest.spyOn(shroudComputeService, 'recordCuReservation').mockResolvedValue({
      amountUsd: 10,
      cuQuoted: 500,
      usdPerCu: 0.02,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      isEstimate: true,
      planId: plan._id.toString(),
      externalReference: null,
      partnerResponse: null
    });

    const r = await computeSavingsService.purchaseShroudCu({
      planId: plan._id,
      user: testUser,
      payload: { amountUsd: 10 }
    });
    expect(r.alreadyRecorded).toBe(false);
    expect(r.entry.type).toBe('shroud_cu_purchase');
    expect(r.reservation.cuQuoted).toBe(500);
    const reloaded = await ComputeSavingsPlan.findById(plan._id);
    expect(reloaded.shroud.cuBalanceCache).toBe(500);
    expect(reloaded.shroud.cuPriceUsdCache).toBe(0.02);
  });

  test('purchaseShroudCu rejects when KYC not approved', async () => {
    const unkycedUser = await User.create({
      email: `nokyc-${Date.now()}@example.com`,
      vaults: [{ id: 'unkyced', name: 'X' }],
      profile: { kycStatus: 'pending' }
    });
    const plan = await computeSavingsService.createPlan({
      user: unkycedUser,
      payload: {
        estate: { vaultId: 'unkyced' },
        name: 'KycBlock',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    plan.financials.currentVaultBalanceUsd = 100;
    await plan.save();
    await expect(
      computeSavingsService.purchaseShroudCu({
        planId: plan._id,
        user: unkycedUser,
        payload: { amountUsd: 10 }
      })
    ).rejects.toThrow(/KYC must be approved/);
  });

  // ---------- Approval lifecycle edge cases ----------

  test('requestApproval rejects when fewer accepted guardians than required', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'NoGuards',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    await expect(
      computeSavingsService.requestApproval({
        plan,
        user: testUser,
        operation: 'withdrawal',
        operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
        requiredApprovals: 1
      })
    ).rejects.toMatchObject({ statusCode: 412 });
  });

  test('requestApproval returns existing pending approval (deduplicates by hash)', async () => {
    const guardian = await User.create({
      email: `dup-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const plan = await createPlanWithGuardians([guardian], { requiredApprovals: 1 });

    const a1 = await computeSavingsService.requestApproval({
      plan,
      user: testUser,
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
      requiredApprovals: 1
    });
    const a2 = await computeSavingsService.requestApproval({
      plan,
      user: testUser,
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
      requiredApprovals: 1
    });
    expect(a2._id.toString()).toBe(a1._id.toString());
  });

  test('requestApproval refuses to silently change requiredApprovals on re-request', async () => {
    const g1 = await User.create({
      email: `dt-1-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const g2 = await User.create({
      email: `dt-2-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const plan = await createPlanWithGuardians([g1, g2], { requiredApprovals: 2 });

    await computeSavingsService.requestApproval({
      plan,
      user: testUser,
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
      requiredApprovals: 2
    });
    await expect(
      computeSavingsService.requestApproval({
        plan,
        user: testUser,
        operation: 'withdrawal',
        operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
        requiredApprovals: 1
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  test('cancelApproval forbids non-requester', async () => {
    const guardian = await User.create({
      email: `cancel-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const plan = await createPlanWithGuardians([guardian], { requiredApprovals: 1 });
    const approval = await computeSavingsService.requestApproval({
      plan,
      user: testUser,
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
      requiredApprovals: 1
    });
    await expect(
      computeSavingsService.cancelApproval({ plan, approvalId: approval._id, user: guardian })
    ).rejects.toThrow(/Only the requester/);
  });

  test('recordApprovalDecision rejects ineligible voters', async () => {
    const guardian = await User.create({
      email: `eg-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const stranger = await User.create({
      email: `stranger-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const plan = await createPlanWithGuardians([guardian], { requiredApprovals: 1 });
    const approval = await computeSavingsService.requestApproval({
      plan,
      user: testUser,
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
      requiredApprovals: 1
    });
    await expect(
      computeSavingsService.recordApprovalDecision({
        plan,
        approvalId: approval._id,
        user: stranger,
        decision: 'approve'
      })
    ).rejects.toThrow(/not an eligible guardian/);
  });

  test('recordApprovalDecision rejects expired approvals', async () => {
    const guardian = await User.create({
      email: `exp-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const plan = await createPlanWithGuardians([guardian], { requiredApprovals: 1 });
    const approval = await computeSavingsService.requestApproval({
      plan,
      user: testUser,
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '1000000' },
      requiredApprovals: 1
    });
    approval.expiresAt = new Date(Date.now() - 1000);
    await approval.save();
    await expect(
      computeSavingsService.recordApprovalDecision({
        plan,
        approvalId: approval._id,
        user: guardian,
        decision: 'approve'
      })
    ).rejects.toThrow(/expired/);
    const reloaded = await ComputeSavingsApproval.findById(approval._id);
    expect(reloaded.status).toBe('expired');
  });

  // ---------- loadPlanForUser auth ----------

  test('loadPlanForUser rejects invalid object id', async () => {
    await expect(
      computeSavingsService.loadPlanForUser({ planId: 'not-an-objectid', user: testUser })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('loadPlanForUser rejects another user', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'Mine',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    const stranger = await User.create({
      email: `nope-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    await expect(
      computeSavingsService.loadPlanForUser({ planId: plan._id, user: stranger })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  // ---------- Guardians ----------

  test('setGuardians replaces the guardian list verbatim', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'Replace',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' }
      }
    });
    const u = await User.create({
      email: `g-replace-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    await computeSavingsService.setGuardians({
      plan,
      guardians: [{ userId: u._id.toString(), name: 'A', role: 'primary', acceptedAt: new Date().toISOString() }]
    });
    expect(plan.guardians.length).toBe(1);
    expect(plan.guardians[0].role).toBe('primary');
    expect(plan.guardians[0].acceptedAt).toBeTruthy();

    await computeSavingsService.setGuardians({ plan, guardians: [] });
    expect(plan.guardians.length).toBe(0);
  });

  // ---------- KYC refresh ----------

  test('refreshKycSnapshot lifts pending_kyc to active when owner becomes approved', async () => {
    const u = await User.create({
      email: `kyc-${Date.now()}@x.com`,
      vaults: [{ id: 'kvault', name: 'K' }],
      profile: { kycStatus: 'pending' }
    });
    const plan = await computeSavingsService.createPlan({
      user: u,
      payload: {
        estate: { vaultId: 'kvault' },
        name: 'KycPlan',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    expect(plan.status).toBe('pending_kyc');

    await User.findByIdAndUpdate(u._id, { 'profile.kycStatus': 'approved' });
    await computeSavingsService.refreshKycSnapshot(plan);
    expect(plan.compliance.kycStatusSnapshot).toBe('approved');
    expect(plan.status).toBe('active');
  });

  // ---------- Monthly aggregation ----------

  test('computeSpendThisMonth sums settled usage in current month only', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'Agg',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    const now = new Date();
    const firstOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const lastMonth = new Date(firstOfMonth.getTime() - 24 * 60 * 60 * 1000);

    await ComputeSavingsLedgerEntry.create([
      {
        planId: plan._id,
        type: 'shroud_compute_usage',
        status: 'settled',
        idempotencyKey: 'thismonth-1',
        asset: { symbol: 'USDC', address: USDC_BASE_SEPOLIA, decimals: 6 },
        network: 'base-sepolia',
        amountRaw: '0',
        amountUsd: 1.5,
        direction: 'debit',
        settledAt: now,
        createdAt: now
      },
      {
        planId: plan._id,
        type: 'shroud_compute_usage',
        status: 'settled',
        idempotencyKey: 'thismonth-2',
        asset: { symbol: 'USDC', address: USDC_BASE_SEPOLIA, decimals: 6 },
        network: 'base-sepolia',
        amountRaw: '0',
        amountUsd: 2.5,
        direction: 'debit',
        settledAt: now,
        createdAt: now
      },
      {
        planId: plan._id,
        type: 'shroud_compute_usage',
        status: 'settled',
        idempotencyKey: 'lastmonth',
        asset: { symbol: 'USDC', address: USDC_BASE_SEPOLIA, decimals: 6 },
        network: 'base-sepolia',
        amountRaw: '0',
        amountUsd: 99,
        direction: 'debit',
        settledAt: lastMonth,
        createdAt: lastMonth
      }
    ]);
    const total = await computeSavingsService.computeSpendThisMonth(plan._id);
    expect(total).toBeCloseTo(4.0, 4);
  });

  // ---------- Operation hash determinism ----------

  test('hashOperationPayload rejects BigInt/Date/Map/Set/undefined/non-finite numbers', () => {
    const cases = [
      { v: { x: 1n }, msg: /BigInt/ },
      { v: { x: new Date() }, msg: /Date/ },
      { v: { x: new Map() }, msg: /Map\/Set/ },
      { v: { x: new Set() }, msg: /Map\/Set/ },
      { v: { x: undefined }, msg: /undefined/ },
      { v: { x: NaN }, msg: /non-finite/ },
      { v: { x: Infinity }, msg: /non-finite/ },
      { v: { x: () => {} }, msg: /function/ },
      { v: { x: Symbol('s') }, msg: /symbol/ }
    ];
    for (const c of cases) {
      expect(() =>
        computeSavingsService.hashOperationPayload('op', c.v)
      ).toThrow(c.msg);
    }
  });

  test('hashOperationPayload is deterministic regardless of key order, recursively', () => {
    const a = computeSavingsService.hashOperationPayload('withdrawal', { x: 1, y: 2 });
    const b = computeSavingsService.hashOperationPayload('withdrawal', { y: 2, x: 1 });
    expect(a).toBe(b);
    const c = computeSavingsService.hashOperationPayload('withdrawal', { x: 1, y: 3 });
    expect(c).not.toBe(a);

    // Regression for the JSON.stringify-replacer-array bug: nested keys must
    // affect the hash and must be order-independent at every depth.
    const nestedA = computeSavingsService.hashOperationPayload('op', {
      destination: { wallet: '0xabc', label: 'A' },
      amount: '1'
    });
    const nestedB = computeSavingsService.hashOperationPayload('op', {
      amount: '1',
      destination: { label: 'A', wallet: '0xabc' }
    });
    expect(nestedA).toBe(nestedB);

    const nestedDifferent = computeSavingsService.hashOperationPayload('op', {
      destination: { wallet: '0xdef', label: 'A' },
      amount: '1'
    });
    expect(nestedDifferent).not.toBe(nestedA);

    // Operation name is part of the hash
    expect(
      computeSavingsService.hashOperationPayload('op1', { x: 1 })
    ).not.toBe(computeSavingsService.hashOperationPayload('op2', { x: 1 }));

    // Arrays preserve order
    const arrA = computeSavingsService.hashOperationPayload('op', { items: [1, 2, 3] });
    const arrB = computeSavingsService.hashOperationPayload('op', { items: [3, 2, 1] });
    expect(arrA).not.toBe(arrB);
  });

  // ---------- Idempotency constraint ----------

  test('ComputeSavingsLedgerEntry enforces (planId, idempotencyKey) uniqueness', async () => {
    const plan = await computeSavingsService.createPlan({
      user: testUser,
      payload: {
        estate: { vaultId: 'vault-abc' },
        name: 'UniqIdx',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'v1' },
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          vaultAddress: TEST_VAULT
        }
      }
    });
    await ComputeSavingsLedgerEntry.syncIndexes();
    await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'adjustment',
      status: 'settled',
      idempotencyKey: 'dup-key',
      asset: { symbol: 'USDC', address: USDC_BASE_SEPOLIA, decimals: 6 },
      network: 'base-sepolia',
      amountRaw: '0',
      amountUsd: 1,
      direction: 'credit',
      settledAt: new Date()
    });
    await expect(
      ComputeSavingsLedgerEntry.create({
        planId: plan._id,
        type: 'adjustment',
        status: 'settled',
        idempotencyKey: 'dup-key',
        asset: { symbol: 'USDC', address: USDC_BASE_SEPOLIA, decimals: 6 },
        network: 'base-sepolia',
        amountRaw: '0',
        amountUsd: 2,
        direction: 'credit',
        settledAt: new Date()
      })
    ).rejects.toThrow(/E11000|duplicate key/);
  });
});

describe('Compute Savings - stablecoin vault service (extended)', () => {
  const network = 'base-sepolia';

  function makeReceipt({
    status = 1,
    blockNumber = 100,
    fromAddress = TEST_PARENT,
    vaultAddress = TEST_VAULT,
    stablecoinAddress = USDC_BASE_SEPOLIA,
    amountRaw = '5000000',
    extraLogs = []
  } = {}) {
    return {
      status,
      blockNumber,
      logs: [
        {
          address: stablecoinAddress,
          topics: [
            '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
            '0x' + fromAddress.replace(/^0x/, '').toLowerCase().padStart(64, '0'),
            '0x' + vaultAddress.replace(/^0x/, '').toLowerCase().padStart(64, '0')
          ],
          data: '0x' + BigInt(amountRaw).toString(16).padStart(64, '0')
        },
        ...extraLogs
      ]
    };
  }

  function mockProvider({ receipt, currentBlock = 110 }) {
    return {
      getTransactionReceipt: async () => receipt,
      getBlockNumber: async () => currentBlock
    };
  }

  test('verifyContribution accepts a valid USDC transfer to the vault', async () => {
    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue(
      mockProvider({ receipt: makeReceipt() })
    );
    const r = await stablecoinVaultService.verifyContribution({
      network,
      txHash: TX_HASH,
      expectedToVaultAddress: TEST_VAULT,
      expectedStablecoinAddress: USDC_BASE_SEPOLIA,
      decimals: 6
    });
    expect(r.amountRaw).toBe('5000000');
    expect(r.amountUsdAssumingPeg).toBe(5);
    expect(r.fromAddress).toBe(TEST_PARENT);
    expect(r.toVaultAddress).toBe(TEST_VAULT);
    expect(r.confirmations).toBe(11);
  });

  test('verifyContribution sums multiple transfer logs to the same vault', async () => {
    const extra = {
      address: USDC_BASE_SEPOLIA,
      topics: [
        '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
        '0x' + TEST_PARENT.replace(/^0x/, '').toLowerCase().padStart(64, '0'),
        '0x' + TEST_VAULT.replace(/^0x/, '').toLowerCase().padStart(64, '0')
      ],
      data: '0x' + BigInt('1000000').toString(16).padStart(64, '0')
    };
    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue(
      mockProvider({ receipt: makeReceipt({ extraLogs: [extra] }) })
    );
    const r = await stablecoinVaultService.verifyContribution({
      network,
      txHash: TX_HASH,
      expectedToVaultAddress: TEST_VAULT,
      expectedStablecoinAddress: USDC_BASE_SEPOLIA,
      decimals: 6
    });
    expect(r.amountRaw).toBe('6000000');
  });

  test('verifyContribution rejects reverted transactions', async () => {
    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue(
      mockProvider({ receipt: makeReceipt({ status: 0 }) })
    );
    await expect(
      stablecoinVaultService.verifyContribution({
        network,
        txHash: TX_HASH,
        expectedToVaultAddress: TEST_VAULT,
        expectedStablecoinAddress: USDC_BASE_SEPOLIA,
        decimals: 6
      })
    ).rejects.toThrow(/reverted/);
  });

  test('verifyContribution rejects under-confirmed transactions', async () => {
    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue(
      mockProvider({ receipt: makeReceipt({ blockNumber: 100 }), currentBlock: 100 })
    );
    await expect(
      stablecoinVaultService.verifyContribution({
        network,
        txHash: TX_HASH,
        expectedToVaultAddress: TEST_VAULT,
        expectedStablecoinAddress: USDC_BASE_SEPOLIA,
        decimals: 6,
        minConfirmations: 5
      })
    ).rejects.toMatchObject({ statusCode: 409, confirmations: 1 });
  });

  test('verifyContribution rejects when no transfer log targets the vault', async () => {
    const log = {
      address: USDC_BASE_SEPOLIA,
      topics: [
        '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
        '0x' + TEST_PARENT.replace(/^0x/, '').toLowerCase().padStart(64, '0'),
        '0x' + TEST_DEST.replace(/^0x/, '').toLowerCase().padStart(64, '0')
      ],
      data: '0x' + BigInt('1000000').toString(16).padStart(64, '0')
    };
    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue({
      getTransactionReceipt: async () => ({ status: 1, blockNumber: 100, logs: [log] }),
      getBlockNumber: async () => 110
    });
    await expect(
      stablecoinVaultService.verifyContribution({
        network,
        txHash: TX_HASH,
        expectedToVaultAddress: TEST_VAULT,
        expectedStablecoinAddress: USDC_BASE_SEPOLIA,
        decimals: 6
      })
    ).rejects.toThrow(/does not contain a stablecoin transfer to the vault/);
  });

  test('verifyContribution rejects logs from a different token contract', async () => {
    const wrongToken = {
      address: '0x' + 'd'.repeat(40),
      topics: [
        '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
        '0x' + TEST_PARENT.replace(/^0x/, '').toLowerCase().padStart(64, '0'),
        '0x' + TEST_VAULT.replace(/^0x/, '').toLowerCase().padStart(64, '0')
      ],
      data: '0x' + BigInt('1000000').toString(16).padStart(64, '0')
    };
    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue({
      getTransactionReceipt: async () => ({
        status: 1,
        blockNumber: 100,
        logs: [wrongToken]
      }),
      getBlockNumber: async () => 110
    });
    await expect(
      stablecoinVaultService.verifyContribution({
        network,
        txHash: TX_HASH,
        expectedToVaultAddress: TEST_VAULT,
        expectedStablecoinAddress: USDC_BASE_SEPOLIA,
        decimals: 6
      })
    ).rejects.toThrow(/does not contain a stablecoin transfer/);
  });

  test('verifyContribution rejects when sender does not match expected', async () => {
    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue(
      mockProvider({ receipt: makeReceipt({ fromAddress: TEST_PARENT }) })
    );
    await expect(
      stablecoinVaultService.verifyContribution({
        network,
        txHash: TX_HASH,
        expectedToVaultAddress: TEST_VAULT,
        expectedStablecoinAddress: USDC_BASE_SEPOLIA,
        decimals: 6,
        expectedFromAddress: TEST_DEST
      })
    ).rejects.toThrow(/sender does not match/);
  });

  test('verifyContribution rejects missing receipts', async () => {
    jest.spyOn(stablecoinVaultService, 'getProvider').mockReturnValue({
      getTransactionReceipt: async () => null,
      getBlockNumber: async () => 1
    });
    await expect(
      stablecoinVaultService.verifyContribution({
        network,
        txHash: TX_HASH,
        expectedToVaultAddress: TEST_VAULT,
        expectedStablecoinAddress: USDC_BASE_SEPOLIA,
        decimals: 6
      })
    ).rejects.toThrow(/not found or not yet mined/);
  });

  test('readVaultBalance rejects invalid vault addresses', async () => {
    await expect(
      stablecoinVaultService.readVaultBalance({
        network,
        vaultAddress: 'not-an-address',
        stablecoinAddress: USDC_BASE_SEPOLIA,
        decimals: 6
      })
    ).rejects.toThrow(/Invalid vault address/);
  });

  test('prepareWithdrawalTransaction rejects bad inputs', () => {
    expect(() =>
      stablecoinVaultService.prepareWithdrawalTransaction({
        network,
        vaultAddress: 'bad',
        stablecoinAddress: USDC_BASE_SEPOLIA,
        destinationAddress: TEST_DEST,
        amountRaw: '1'
      })
    ).toThrow(/Invalid vault address/);
    expect(() =>
      stablecoinVaultService.prepareWithdrawalTransaction({
        network,
        vaultAddress: TEST_VAULT,
        stablecoinAddress: USDC_BASE_SEPOLIA,
        destinationAddress: 'bad',
        amountRaw: '1'
      })
    ).toThrow(/Invalid destination address/);
    expect(() =>
      stablecoinVaultService.prepareWithdrawalTransaction({
        network,
        vaultAddress: TEST_VAULT,
        stablecoinAddress: USDC_BASE_SEPOLIA,
        destinationAddress: TEST_DEST,
        amountRaw: '0'
      })
    ).toThrow(/must be positive/);
    expect(() =>
      stablecoinVaultService.prepareWithdrawalTransaction({
        network,
        vaultAddress: TEST_VAULT,
        stablecoinAddress: USDC_BASE_SEPOLIA,
        destinationAddress: TEST_DEST,
        amountRaw: 'not-a-bigint'
      })
    ).toThrow(/base units integer/);
  });

  test('usdToRawAssumingPeg rejects negative or non-finite numbers', () => {
    expect(() => stablecoinVaultService.usdToRawAssumingPeg(-1, 6)).toThrow(/non-negative/);
    expect(() => stablecoinVaultService.usdToRawAssumingPeg(Number.NaN, 6)).toThrow(/non-negative/);
    expect(() => stablecoinVaultService.usdToRawAssumingPeg(Infinity, 6)).toThrow(/non-negative/);
  });

  test('isNetworkSupported reflects current RPC env vars (re-read on every call)', () => {
    const originalOp = process.env.EVM_RPC_URL_OPTIMISM;
    const originalEth = process.env.EVM_RPC_URL_ETHEREUM;
    process.env.EVM_RPC_URL_OPTIMISM = 'https://example/op';
    delete process.env.EVM_RPC_URL_ETHEREUM;
    try {
      expect(stablecoinVaultService.isNetworkSupported('optimism')).toBe(true);
      expect(stablecoinVaultService.isNetworkSupported('ethereum')).toBe(false);
      expect(stablecoinVaultService.isNetworkSupported('does-not-exist')).toBe(false);
    } finally {
      if (originalOp) process.env.EVM_RPC_URL_OPTIMISM = originalOp;
      else delete process.env.EVM_RPC_URL_OPTIMISM;
      if (originalEth) process.env.EVM_RPC_URL_ETHEREUM = originalEth;
    }
  });

  test('getProvider throws 503 when network is unconfigured', () => {
    expect(() => stablecoinVaultService.getProvider('does-not-exist')).toThrow(/No RPC/);
  });

  test('getProvider rebuilds the cached provider when the env URL rotates', () => {
    stablecoinVaultService.resetProviders();
    const original = process.env.EVM_RPC_URL_OPTIMISM;
    try {
      process.env.EVM_RPC_URL_OPTIMISM = 'https://example.invalid/op-1';
      const p1 = stablecoinVaultService.getProvider('optimism');
      expect(p1).toBeDefined();

      // Same URL -> same instance (cache hit).
      const p1Again = stablecoinVaultService.getProvider('optimism');
      expect(p1Again).toBe(p1);

      // Rotate the URL -> we must get a NEW provider instance.
      process.env.EVM_RPC_URL_OPTIMISM = 'https://example.invalid/op-2';
      const p2 = stablecoinVaultService.getProvider('optimism');
      expect(p2).not.toBe(p1);
    } finally {
      stablecoinVaultService.resetProviders();
      if (original) process.env.EVM_RPC_URL_OPTIMISM = original;
      else delete process.env.EVM_RPC_URL_OPTIMISM;
    }
  });

  test('listSupportedAssets includes a known stablecoin entry per supported network', () => {
    const assets = stablecoinVaultService.listSupportedAssets();
    const baseSepoliaUsdc = assets.find((a) => a.network === 'base-sepolia' && a.symbol === 'USDC');
    expect(baseSepoliaUsdc).toMatchObject({
      address: USDC_BASE_SEPOLIA,
      decimals: 6,
      chainId: 84532
    });
  });
});

describe('Compute Savings - shroud compute service (extended)', () => {
  function mockFetch(handlers) {
    return jest.spyOn(globalThis, 'fetch').mockImplementation(async (url, init = {}) => {
      const path = typeof url === 'string' ? url : url.toString();
      for (const [matcher, handler] of handlers) {
        if (path.includes(matcher)) {
          return handler({ url: path, init });
        }
      }
      throw new Error(`Unmocked fetch: ${path}`);
    });
  }

  test('chatCompletion returns parsed usage and CU estimate', async () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = 'shroud_dev_test';
    mockFetch([
      [
        '/v1/chat/completions',
        async () => ({
          ok: true,
          status: 200,
          json: async () => ({
            id: 'chatcmpl-1',
            model: 'Qwen/Qwen3-32B',
            choices: [{ message: { role: 'assistant', content: 'Hi' }, finish_reason: 'stop' }],
            usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 }
          })
        })
      ]
    ]);
    const r = await shroudComputeService.chatCompletion({
      model: 'Qwen/Qwen3-32B',
      messages: [{ role: 'user', content: 'hi' }]
    });
    expect(r.requestId).toBe('chatcmpl-1');
    expect(r.usage.totalTokens).toBe(150);
    expect(r.cuEstimated).toBe(0.15);
    expect(r.usdEstimated).toBeCloseTo(0.003, 4);
    shroudComputeService.apiKey = original;
  });

  test('chatCompletion maps 401 to SHROUD_UNAUTHORIZED', async () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = 'shroud_dev_test';
    mockFetch([['/v1/chat/completions', async () => ({ ok: false, status: 401, text: async () => '' })]]);
    await expect(
      shroudComputeService.chatCompletion({
        model: 'm',
        messages: [{ role: 'user', content: 'x' }]
      })
    ).rejects.toMatchObject({ code: 'SHROUD_UNAUTHORIZED', statusCode: 502 });
    shroudComputeService.apiKey = original;
  });

  test('chatCompletion maps 429 to SHROUD_RATE_LIMIT', async () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = 'shroud_dev_test';
    mockFetch([['/v1/chat/completions', async () => ({ ok: false, status: 429, text: async () => '' })]]);
    await expect(
      shroudComputeService.chatCompletion({
        model: 'm',
        messages: [{ role: 'user', content: 'x' }]
      })
    ).rejects.toMatchObject({ code: 'SHROUD_RATE_LIMIT', statusCode: 429 });
    shroudComputeService.apiKey = original;
  });

  test('chatCompletion translates network errors to 503', async () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = 'shroud_dev_test';
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('econnrefused'));
    await expect(
      shroudComputeService.chatCompletion({
        model: 'm',
        messages: [{ role: 'user', content: 'x' }]
      })
    ).rejects.toMatchObject({ statusCode: 503 });
    shroudComputeService.apiKey = original;
  });

  test('chatCompletion rejects empty messages and missing model', async () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = 'shroud_dev_test';
    await expect(
      shroudComputeService.chatCompletion({ model: '', messages: [{ role: 'user', content: 'x' }] })
    ).rejects.toThrow(/model required/);
    await expect(
      shroudComputeService.chatCompletion({ model: 'm', messages: [] })
    ).rejects.toThrow(/messages required/);
    shroudComputeService.apiKey = original;
  });

  test('listModels returns the data array on success', async () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = 'shroud_dev_test';
    mockFetch([
      [
        '/v1/models',
        async () => ({
          ok: true,
          status: 200,
          json: async () => ({ data: [{ id: 'Qwen/Qwen3-32B' }] })
        })
      ]
    ]);
    const r = await shroudComputeService.listModels();
    expect(r).toEqual([{ id: 'Qwen/Qwen3-32B' }]);
    shroudComputeService.apiKey = original;
  });

  test('ensureAvailable throws when API key missing', () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = null;
    expect(() => shroudComputeService.ensureAvailable()).toThrow(/not configured/);
    shroudComputeService.apiKey = original;
  });

  test('detectEnvironment maps known prefixes and returns "unknown" otherwise', async () => {
    const { detectEnvironment } = await import('../services/shroudComputeService.js');
    expect(detectEnvironment('shroud_dev_abcdef')).toBe('dev');
    expect(detectEnvironment('shroud_stage_abcdef')).toBe('stage');
    expect(detectEnvironment('shroud_prod_abcdef')).toBe('prod');
    expect(detectEnvironment('something_else')).toBe('unknown');
    expect(detectEnvironment('')).toBe('unknown');
    expect(detectEnvironment(null)).toBe('unknown');
    expect(detectEnvironment(undefined)).toBe('unknown');
  });

  test('cuToUsd rounds to four decimals', () => {
    expect(shroudComputeService.cuToUsd(1)).toBeCloseTo(0.02, 4);
    expect(shroudComputeService.cuToUsd(0.01)).toBeCloseTo(0.0002, 4);
  });

  test('recordCuReservation reports partnerWebhookOk=null when no webhook configured', async () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = 'shroud_dev_test';
    delete process.env.SHROUD_PURCHASE_WEBHOOK;
    const r = await shroudComputeService.recordCuReservation({
      planId: 'p1',
      amountUsd: 1
    });
    expect(r.partnerWebhookConfigured).toBe(false);
    expect(r.partnerWebhookOk).toBeNull();
    expect(r.partnerResponse).toBeNull();
    shroudComputeService.apiKey = original;
  });

  test('recordCuReservation reports partnerWebhookOk=true on 200 and =false on 5xx', async () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = 'shroud_dev_test';
    process.env.SHROUD_PURCHASE_WEBHOOK = 'https://example.invalid/wh';

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ ack: true }),
      text: async () => ''
    });
    let r = await shroudComputeService.recordCuReservation({ planId: 'p2', amountUsd: 5 });
    expect(r.partnerWebhookConfigured).toBe(true);
    expect(r.partnerWebhookOk).toBe(true);
    expect(r.partnerResponse).toEqual({ ack: true });

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 502,
      json: async () => null,
      text: async () => 'gateway down'
    });
    r = await shroudComputeService.recordCuReservation({ planId: 'p3', amountUsd: 5 });
    expect(r.partnerWebhookOk).toBe(false);
    expect(r.partnerWebhookError).toMatch(/status 502/);

    delete process.env.SHROUD_PURCHASE_WEBHOOK;
    shroudComputeService.apiKey = original;
  });

  test('fetchUsageSnapshot returns null when SHROUD_USAGE_PATH is not set', async () => {
    const original = shroudComputeService.apiKey;
    shroudComputeService.apiKey = 'shroud_dev_test';
    delete process.env.SHROUD_USAGE_PATH;
    expect(await shroudComputeService.fetchUsageSnapshot()).toBeNull();
    shroudComputeService.apiKey = original;
  });
});

describe('Compute Savings - model methods', () => {
  test('Plan canManage / canView reflect ownership and primary guardian acceptance', async () => {
    if (mongoose.connection.readyState === 0) {
      try {
        await mongoose.connect(MONGODB_TEST_URI, { serverSelectionTimeoutMS: 1500 });
      } catch {
        return;
      }
    }
    const owner = await User.create({
      email: `pm-owner-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const primary = await User.create({
      email: `pm-primary-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const viewer = await User.create({
      email: `pm-viewer-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    const plan = await ComputeSavingsPlan.create({
      ownerUserId: owner._id,
      estate: { vaultId: 'pm-vault' },
      name: 'PM',
      beneficiary: { name: 'B' },
      guardians: [
        { userId: primary._id, name: 'P', role: 'primary', acceptedAt: new Date() },
        { userId: viewer._id, name: 'V', role: 'co_guardian' }
      ]
    });
    expect(plan.canManage(owner._id)).toBe(true);
    expect(plan.canManage(primary._id)).toBe(true);
    expect(plan.canManage(viewer._id)).toBe(false);
    expect(plan.canView(viewer._id)).toBe(true);
    const stranger = await User.create({
      email: `pm-stranger-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
    expect(plan.canView(stranger._id)).toBe(false);
  });

  test('Plan requireOpen rejects closed/matured plans', async () => {
    const plan = new ComputeSavingsPlan({
      ownerUserId: new mongoose.Types.ObjectId(),
      estate: { vaultId: 'r-vault' },
      name: 'R',
      beneficiary: { name: 'B' },
      status: 'closed'
    });
    expect(() => plan.requireOpen()).toThrow(/closed/);
    plan.status = 'active';
    expect(() => plan.requireOpen()).not.toThrow();
  });

  test('Approval helpers count decisions and detect expiry', () => {
    const a = new ComputeSavingsApproval({
      planId: new mongoose.Types.ObjectId(),
      requestedByUserId: new mongoose.Types.ObjectId(),
      operation: 'withdrawal',
      operationPayload: {},
      operationHash: 'hash',
      requiredApprovals: 2,
      expiresAt: new Date(Date.now() + 1000)
    });
    const u1 = new mongoose.Types.ObjectId();
    a.decisions.push({ userId: u1, decision: 'approve' });
    a.decisions.push({ userId: new mongoose.Types.ObjectId(), decision: 'reject' });
    expect(a.approveCount()).toBe(1);
    expect(a.rejectCount()).toBe(1);
    expect(a.guardianHasDecided(u1)).toBe(true);
    expect(a.guardianHasDecided(new mongoose.Types.ObjectId())).toBe(false);
    expect(a.isExpired()).toBe(false);
    a.expiresAt = new Date(Date.now() - 1);
    expect(a.isExpired()).toBe(true);
  });
});

describe('Compute Savings - validators (extended)', () => {
  test('requestApprovalSchema accepts withdrawal payload', () => {
    const out = parseOrThrow(requestApprovalSchema, {
      operation: 'withdrawal',
      operationPayload: { destinationAddress: TEST_DEST, amountRaw: '100' }
    });
    expect(out.operation).toBe('withdrawal');
  });

  test('approvalDecisionSchema rejects unknown decisions', () => {
    expect(() => parseOrThrow(approvalDecisionSchema, { decision: 'maybe' })).toThrow();
  });

  test('lifecycleSchema rejects unknown targets', () => {
    expect(() => parseOrThrow(lifecycleSchema, { target: 'archived' })).toThrow();
  });

  test('createPlanSchema lowercases addresses (transformer)', () => {
    const parsed = parseOrThrow(createPlanSchema, {
      estate: { vaultId: 'v' },
      name: 'Up',
      beneficiary: { name: 'B', walletAddress: '0xABCDEFABCDEFABCDEFABCDEFABCDEFABCDEFABCD' },
      compliance: { disclosuresVersion: 'v1' }
    });
    expect(parsed.beneficiary.walletAddress).toBe('0xabcdefabcdefabcdefabcdefabcdefabcdefabcd');
  });

  test('shroudInferenceSchema rejects too-large messages and bad maxTokens', () => {
    expect(() =>
      parseOrThrow(shroudInferenceSchema, {
        model: 'm',
        messages: Array.from({ length: 51 }, () => ({ role: 'user', content: 'a' }))
      })
    ).toThrow(/Invalid request/);
    expect(() =>
      parseOrThrow(shroudInferenceSchema, {
        model: 'm',
        messages: [{ role: 'user', content: 'a' }],
        maxTokens: 100000
      })
    ).toThrow(/Invalid request/);
  });

  test('attachVaultSchema accepts only registered networks', () => {
    expect(() =>
      parseOrThrow(attachVaultSchema, {
        network: 'mars-net',
        stablecoinSymbol: 'USDC',
        stablecoinAddress: USDC_BASE_SEPOLIA,
        vaultAddress: TEST_VAULT
      })
    ).toThrow(/Invalid request/);
  });

  test('createPlanSchema validates compliance disclosures version length', () => {
    expect(() =>
      parseOrThrow(createPlanSchema, {
        estate: { vaultId: 'v' },
        name: 'X',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: '' }
      })
    ).toThrow();
    expect(() =>
      parseOrThrow(createPlanSchema, {
        estate: { vaultId: 'v' },
        name: 'X',
        beneficiary: { name: 'B' },
        compliance: { disclosuresVersion: 'a'.repeat(50) }
      })
    ).toThrow();
  });
});
