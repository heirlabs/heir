/**
 * Reconciler tests. Exercises runOnce against a real Mongo instance with mocked
 * chain reads, asserting summary correctness and ledger writes.
 */
import { describe, test, expect, beforeAll, afterAll, beforeEach, jest } from '@jest/globals';
import mongoose from 'mongoose';
import ComputeSavingsPlan from '../models/ComputeSavingsPlan.js';
import ComputeSavingsLedgerEntry from '../models/ComputeSavingsLedgerEntry.js';
import User from '../models/User.js';
import computeSavingsReconciler from '../services/computeSavingsReconciler.js';
import stablecoinVaultService from '../services/stablecoinVaultService.js';
import shroudComputeService from '../services/shroudComputeService.js';

const MONGODB_TEST_URI =
  process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/heir_test_compute_reconciler';

const TEST_VAULT_A = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const TEST_VAULT_B = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const USDC_BASE_SEPOLIA = '0x036cbd53842c5426634e7929541ec2318f3dcf7e';

describe('Compute Savings - reconciler', () => {
  let dbReady = false;
  let owner;

  beforeAll(async () => {
    try {
      if (mongoose.connection.readyState === 0) {
        await mongoose.connect(MONGODB_TEST_URI, { serverSelectionTimeoutMS: 1500 });
      }
      await mongoose.connection.db.admin().ping();
      dbReady = true;
    } catch {
      dbReady = false;
    }
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) await mongoose.connection.close();
  });

  beforeEach(async () => {
    if (!dbReady) return;
    await ComputeSavingsLedgerEntry.deleteMany({});
    await ComputeSavingsPlan.deleteMany({});
    await User.deleteMany({});
    owner = await User.create({
      email: `recon-${Date.now()}@x.com`,
      profile: { kycStatus: 'approved' }
    });
  });

  function skipIfNoDb() {
    if (!dbReady) {
      console.warn('Mongo unavailable; skipping reconciler tests');
      return true;
    }
    return false;
  }

  test('isEnabled honors ENABLE_COMPUTE_SAVINGS_RECONCILER=false', () => {
    process.env.ENABLE_COMPUTE_SAVINGS_RECONCILER = 'false';
    expect(computeSavingsReconciler.isEnabled()).toBe(false);
    delete process.env.ENABLE_COMPUTE_SAVINGS_RECONCILER;
    expect(computeSavingsReconciler.isEnabled()).toBe(true);
  });

  test('runOnce checks every active plan with a vault and returns a summary', async () => {
    if (skipIfNoDb()) return;

    await ComputeSavingsPlan.create([
      {
        ownerUserId: owner._id,
        estate: { vaultId: 'a' },
        name: 'A',
        beneficiary: { name: 'B' },
        status: 'active',
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          stablecoinDecimals: 6,
          vaultAddress: TEST_VAULT_A
        },
        financials: { principalContributedRaw: '1000000', withdrawalsRaw: '0' }
      },
      {
        ownerUserId: owner._id,
        estate: { vaultId: 'b' },
        name: 'B',
        beneficiary: { name: 'B' },
        status: 'active',
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          stablecoinDecimals: 6,
          vaultAddress: TEST_VAULT_B
        },
        financials: { principalContributedRaw: '0', withdrawalsRaw: '0' }
      },
      {
        ownerUserId: owner._id,
        estate: { vaultId: 'closed' },
        name: 'C',
        beneficiary: { name: 'B' },
        status: 'closed',
        vault: {
          network: 'base-sepolia',
          stablecoinSymbol: 'USDC',
          stablecoinAddress: USDC_BASE_SEPOLIA,
          stablecoinDecimals: 6,
          vaultAddress: '0x' + 'c'.repeat(40)
        }
      }
    ]);

    // Plan A: ledger says 1 USDC, chain says 5 USDC -> drift recorded
    // Plan B: chain says 0 -> no drift
    jest
      .spyOn(stablecoinVaultService, 'readVaultBalance')
      .mockImplementation(async ({ vaultAddress }) => {
        const balanceRaw = vaultAddress === TEST_VAULT_A ? '5000000' : '0';
        return {
          network: 'base-sepolia',
          vaultAddress,
          stablecoinAddress: USDC_BASE_SEPOLIA,
          balanceRaw,
          balanceFormatted: vaultAddress === TEST_VAULT_A ? '5.0' : '0',
          balanceUsdAssumingPeg: vaultAddress === TEST_VAULT_A ? 5 : 0,
          readAt: new Date().toISOString()
        };
      });

    const summary = await computeSavingsReconciler.runOnce();
    expect(summary.plansChecked).toBe(2);
    expect(summary.plansWithDrift).toBe(1);
    expect(summary.vaultErrors).toBe(0);
    expect(typeof summary.startedAt).toBe('string');
    expect(typeof summary.completedAt).toBe('string');
    expect(summary.durationMs).toBeGreaterThanOrEqual(0);

    const reconLedger = await ComputeSavingsLedgerEntry.find({ type: 'reconciliation' });
    expect(reconLedger.length).toBe(1);
    expect(reconLedger[0].direction).toBe('credit');
  });

  test('runOnce records vaultErrors when chain reads fail', async () => {
    if (skipIfNoDb()) return;
    await ComputeSavingsPlan.create({
      ownerUserId: owner._id,
      estate: { vaultId: 'broken' },
      name: 'broken',
      beneficiary: { name: 'B' },
      status: 'active',
      vault: {
        network: 'base-sepolia',
        stablecoinSymbol: 'USDC',
        stablecoinAddress: USDC_BASE_SEPOLIA,
        stablecoinDecimals: 6,
        vaultAddress: TEST_VAULT_A
      }
    });
    jest.spyOn(stablecoinVaultService, 'readVaultBalance').mockRejectedValue(new Error('rpc down'));
    const summary = await computeSavingsReconciler.runOnce();
    expect(summary.plansChecked).toBe(1);
    expect(summary.vaultErrors).toBe(1);
  });

  test('runOnce attempts shroud snapshot only when configured', async () => {
    if (skipIfNoDb()) return;
    jest.spyOn(shroudComputeService, 'isAvailable').mockReturnValue(true);
    jest
      .spyOn(shroudComputeService, 'fetchUsageSnapshot')
      .mockResolvedValue({ fetchedAt: new Date().toISOString(), data: { ok: true } });
    const summary = await computeSavingsReconciler.runOnce();
    expect(summary.shroudSnapshotFetched).toBe(true);
  });
});
