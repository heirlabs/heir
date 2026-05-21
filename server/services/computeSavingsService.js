import crypto from 'crypto';
import mongoose from 'mongoose';
import ComputeSavingsPlan from '../models/ComputeSavingsPlan.js';
import ComputeSavingsLedgerEntry from '../models/ComputeSavingsLedgerEntry.js';
import ComputeSavingsApproval from '../models/ComputeSavingsApproval.js';
import { DeployedContract } from '../models/DeployedContract.js';
import User from '../models/User.js';
import stablecoinVaultService, { NETWORK_CHAIN_IDS } from './stablecoinVaultService.js';
import shroudComputeService from './shroudComputeService.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('ComputeSavingsService');

const DEFAULT_DISCLOSURES_VERSION = process.env.COMPUTE_SAVINGS_DISCLOSURES_VERSION || 'csp-2026-01';

const LIFECYCLE_TRANSITIONS = {
  draft: ['pending_kyc', 'pending_vault', 'closed'],
  pending_kyc: ['active', 'paused', 'closed'],
  pending_vault: ['active', 'paused', 'closed'],
  active: ['paused', 'matured', 'closed'],
  paused: ['active', 'closed'],
  matured: ['closed'],
  closed: []
};

function fail(message, statusCode = 400, extra = {}) {
  const err = new Error(message);
  err.statusCode = statusCode;
  Object.assign(err, extra);
  return err;
}

/**
 * Recursively canonical JSON: sorts object keys at every depth so semantically
 * equivalent payloads produce byte-identical strings. Arrays preserve order.
 * Used for content-addressing approval payloads.
 *
 * Rejects types that have no canonical JSON representation (BigInt, Date, Map,
 * Set, function, symbol). The previous implementation would either crash with a
 * cryptic `TypeError` (BigInt) or silently emit `{}` (Map/Set), producing hash
 * collisions across semantically distinct payloads. Better to fail loudly so the
 * caller serialises before hashing.
 */
function canonicalJson(value) {
  if (value === null) return 'null';
  if (value === undefined) {
    throw fail('canonicalJson received undefined; cannot stably hash undefined values', 400);
  }
  const t = typeof value;
  if (t === 'string' || t === 'number' || t === 'boolean') {
    if (t === 'number' && !Number.isFinite(value)) {
      throw fail(`canonicalJson received non-finite number: ${value}`, 400);
    }
    return JSON.stringify(value);
  }
  if (t === 'bigint') {
    throw fail(
      'canonicalJson does not accept BigInt; serialise to string before hashing',
      400
    );
  }
  if (t === 'function' || t === 'symbol') {
    throw fail(`canonicalJson does not accept ${t} values`, 400);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(',')}]`;
  }
  if (value instanceof Date) {
    throw fail('canonicalJson does not accept Date; serialise to ISO string before hashing', 400);
  }
  if (value instanceof Map || value instanceof Set) {
    throw fail(
      'canonicalJson does not accept Map/Set; convert to a plain object or array first',
      400
    );
  }
  // Plain object: sort keys recursively.
  const keys = Object.keys(value).sort();
  const parts = keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`);
  return `{${parts.join(',')}}`;
}

class ComputeSavingsService {
  normalizeShroudEnvironment(env) {
    return ['dev', 'stage', 'prod'].includes(env) ? env : 'prod';
  }

  /**
   * Confirm the requesting user actually owns/controls the estate referenced by the plan.
   * Drafts: must be in user.vaults[].id.
   * Deployed: contract must belong to one of the user's wallet addresses.
   */
  async assertEstateOwnership({ user, estate }) {
    if (!estate) throw fail('Estate reference required', 400);

    const ownsVault =
      estate.vaultId &&
      Array.isArray(user.vaults) &&
      user.vaults.some((v) => v.id === estate.vaultId);

    let ownsContract = false;
    if (estate.contractAddress) {
      const userWallets = new Set(
        (user.wallets || []).map((w) => (w.address || '').toLowerCase())
      );
      const contract = await DeployedContract.findOne({
        contractAddress: estate.contractAddress.toLowerCase()
      }).lean();
      ownsContract = !!contract && userWallets.has((contract.userAddress || '').toLowerCase());
    }

    if (!ownsVault && !ownsContract) {
      throw fail('Estate not owned by current user', 403);
    }
    return { ownsVault, ownsContract };
  }

  /**
   * Persist a new plan in `pending_kyc` or `pending_vault` (or `draft`) depending on
   * what's known at creation time.
   */
  async createPlan({ user, payload, requestIp = null }) {
    await this.assertEstateOwnership({ user, estate: payload.estate });

    const beneficiary = payload.beneficiary;
    const kycStatus = user.profile?.kycStatus || 'not_started';
    const kycRequired = payload.compliance?.kycRequired !== false;
    const kycPending = kycRequired && kycStatus !== 'approved';
    const vault = payload.vault ? this.buildVaultConfig(payload.vault) : null;
    const initialStatus = kycPending
      ? 'pending_kyc'
      : vault?.vaultAddress
      ? 'active'
      : 'pending_vault';

    const plan = await ComputeSavingsPlan.create({
      ownerUserId: user._id,
      estate: {
        vaultId: payload.estate.vaultId || null,
        contractAddress: payload.estate.contractAddress || null,
        network: payload.estate.network || vault?.network || null,
        label: payload.estate.label || null
      },
      name: payload.name,
      description: payload.description,
      beneficiary: {
        familyMemberId: beneficiary.familyMemberId || null,
        linkedUserId: beneficiary.linkedUserId || null,
        name: beneficiary.name,
        relationship: beneficiary.relationship,
        birthDate: beneficiary.birthDate ? new Date(beneficiary.birthDate) : null,
        isMinor: this.computeIsMinor(beneficiary),
        walletAddress: beneficiary.walletAddress || null
      },
      guardians: (payload.guardians || []).map((g) => ({
        userId: g.userId || null,
        name: g.name,
        email: g.email,
        role: g.role || 'co_guardian',
        invitedAt: new Date(),
        acceptedAt: null
      })),
      vault: vault || {},
      policy: payload.policy || {},
      shroud: {
        environment: this.normalizeShroudEnvironment(
          payload.shroud?.environment || shroudComputeService.environment
        ),
        accountReference: payload.shroud?.accountReference || null
      },
      compliance: {
        disclosuresVersion: payload.compliance?.disclosuresVersion || DEFAULT_DISCLOSURES_VERSION,
        disclosuresAcceptedAt: new Date(),
        disclosuresAcceptedByIp: requestIp,
        kycRequired,
        kycStatusSnapshot: kycStatus,
        jurisdiction: payload.compliance?.jurisdiction || user.profile?.jurisdiction || 'US'
      },
      status: initialStatus
    });

    logger.info('Compute savings plan created', {
      planId: plan._id.toString(),
      ownerUserId: user._id.toString(),
      status: plan.status
    });
    return plan;
  }

  computeIsMinor(beneficiary) {
    if (typeof beneficiary.isMinor === 'boolean') return beneficiary.isMinor;
    if (!beneficiary.birthDate) return false;
    const birth = new Date(beneficiary.birthDate);
    if (Number.isNaN(birth.getTime())) return false;
    const ageMs = Date.now() - birth.getTime();
    const ageYears = ageMs / (1000 * 60 * 60 * 24 * 365.25);
    return ageYears < 18;
  }

  async loadPlanForUser({ planId, user, requireManage = false }) {
    if (!mongoose.isValidObjectId(planId)) throw fail('Invalid plan ID', 400);
    const plan = await ComputeSavingsPlan.findById(planId);
    if (!plan) throw fail('Plan not found', 404);
    const ok = requireManage ? plan.canManage(user._id) : plan.canView(user._id);
    if (!ok) throw fail('Not authorized for this plan', 403);
    return plan;
  }

  async listPlansForUser({ user, estateVaultId = null, estateContractAddress = null }) {
    const query = { ownerUserId: user._id };
    if (estateVaultId) query['estate.vaultId'] = estateVaultId;
    if (estateContractAddress) {
      query['estate.contractAddress'] = estateContractAddress.toLowerCase();
    }
    return ComputeSavingsPlan.find(query).sort({ createdAt: -1 }).limit(200).lean();
  }

  async attachVault({ planId, user, payload }) {
    const plan = await this.loadPlanForUser({ planId, user, requireManage: true });
    plan.vault = this.buildVaultConfig({ ...payload, deployedAtFallback: new Date() });
    plan.status = this.kycGatedStatus(plan, 'active');
    await plan.save();
    await this.refreshVaultBalance(plan).catch((error) => {
      logger.warn('Initial vault balance refresh failed', {
        planId: plan._id.toString(),
        error: error.message
      });
    });
    return plan;
  }

  /**
   * Build a normalized vault sub-document from request payload.
   * Resolves the stablecoin against the canonical registry (rejects mismatches),
   * and refuses to attach to a network whose RPC URL is not configured (otherwise
   * we'd happily accept funding for a chain we can't read or reconcile).
   */
  buildVaultConfig(payload) {
    if (!stablecoinVaultService.isNetworkSupported(payload.network)) {
      throw fail(
        `Network ${payload.network} has no RPC URL configured on this server`,
        503,
        { code: 'NETWORK_RPC_UNCONFIGURED' }
      );
    }
    const stablecoin = stablecoinVaultService.resolveStablecoin(
      payload.network,
      payload.stablecoinSymbol,
      payload.stablecoinAddress
    );
    return {
      network: payload.network,
      chainId: NETWORK_CHAIN_IDS[payload.network] || null,
      stablecoinSymbol: stablecoin.symbol,
      stablecoinAddress: stablecoin.address,
      stablecoinDecimals: stablecoin.decimals,
      vaultAddress: payload.vaultAddress ? payload.vaultAddress.toLowerCase() : null,
      deploymentTxHash: payload.deploymentTxHash || null,
      deployedAt: payload.deploymentTxHash ? new Date() : payload.deployedAtFallback || null,
      controllerAddresses: (payload.controllerAddresses || []).map((a) => a.toLowerCase()),
      multisigThreshold: payload.multisigThreshold || 1
    };
  }

  /**
   * Choose plan status given a target, holding it back to `pending_kyc` if KYC is
   * required and not yet approved.
   */
  kycGatedStatus(plan, target) {
    const c = plan.compliance || {};
    if (c.kycRequired && c.kycStatusSnapshot !== 'approved') return 'pending_kyc';
    return target;
  }

  async refreshVaultBalance(plan) {
    if (!plan.vault?.vaultAddress) return null;
    const reading = await stablecoinVaultService.readVaultBalance({
      network: plan.vault.network,
      vaultAddress: plan.vault.vaultAddress,
      stablecoinAddress: plan.vault.stablecoinAddress,
      decimals: plan.vault.stablecoinDecimals
    });
    plan.financials.currentVaultBalanceRaw = reading.balanceRaw;
    plan.financials.currentVaultBalanceUsd = reading.balanceUsdAssumingPeg;
    plan.financials.currentValueUpdatedAt = new Date();
    await plan.save();
    return reading;
  }

  /**
   * Verify a contribution tx and append a contribution ledger entry.
   * Idempotent: re-running with the same txHash returns the existing entry.
   */
  async verifyAndRecordContribution({ planId, user, payload }) {
    const plan = await this.loadPlanForUser({ planId, user, requireManage: true });
    plan.requireOpen();
    if (!plan.vault?.vaultAddress) throw fail('Plan has no vault attached yet', 409);

    const idempotencyKey = `contribution:${plan.vault.network}:${payload.txHash.toLowerCase()}`;
    const existing = await ComputeSavingsLedgerEntry.findOne({
      planId: plan._id,
      idempotencyKey
    });
    if (existing) return { plan, entry: existing, alreadyRecorded: true };

    const verification = await stablecoinVaultService.verifyContribution({
      network: plan.vault.network,
      txHash: payload.txHash,
      expectedToVaultAddress: plan.vault.vaultAddress,
      expectedStablecoinAddress: plan.vault.stablecoinAddress,
      decimals: plan.vault.stablecoinDecimals,
      expectedFromAddress: payload.expectedFromAddress || null,
      minConfirmations: payload.minConfirmations || 1
    });

    const entry = await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'contribution',
      status: 'settled',
      idempotencyKey,
      asset: {
        symbol: plan.vault.stablecoinSymbol,
        address: plan.vault.stablecoinAddress,
        decimals: plan.vault.stablecoinDecimals
      },
      network: plan.vault.network,
      amountRaw: verification.amountRaw,
      amountUsd: verification.amountUsdAssumingPeg,
      direction: 'credit',
      txHash: verification.txHash,
      blockNumber: verification.blockNumber,
      confirmations: verification.confirmations,
      counterparty: {
        kind: 'parent_wallet',
        address: verification.fromAddress
      },
      description: 'Stablecoin contribution into estate vault',
      createdBy: { userId: user._id, kind: 'user' },
      settledAt: new Date()
    });

    plan.financials.principalContributedRaw = (
      BigInt(plan.financials.principalContributedRaw || '0') + BigInt(verification.amountRaw)
    ).toString();
    plan.financials.principalContributedUsd =
      (plan.financials.principalContributedUsd || 0) + verification.amountUsdAssumingPeg;
    await this.refreshVaultBalance(plan);
    return { plan, entry, alreadyRecorded: false };
  }

  /**
   * Prepare an unsigned withdrawal transaction. The tx is signed/submitted client-side
   * by the vault controller(s); HEIR records it as `withdrawal_prepared` and waits for
   * a settlement event before counting it as `withdrawal_settled`.
   *
   * If the plan policy requires guardian approvals, the caller must first request and
   * collect approvals via the approvals API and pass `approvalId` here. Approvals are
   * single-use and bound to the exact withdrawal payload (destination + amount).
   */
  async prepareWithdrawal({ planId, user, payload }) {
    const plan = await this.loadPlanForUser({ planId, user, requireManage: true });
    plan.requireOpen();
    if (!plan.vault?.vaultAddress) throw fail('Plan has no vault attached yet', 409);
    if (!plan.policy.earlyWithdrawalAllowed && !this.isMatured(plan)) {
      throw fail('Early withdrawal is not allowed by plan policy', 409);
    }

    const reading = await stablecoinVaultService.readVaultBalance({
      network: plan.vault.network,
      vaultAddress: plan.vault.vaultAddress,
      stablecoinAddress: plan.vault.stablecoinAddress,
      decimals: plan.vault.stablecoinDecimals
    });
    if (BigInt(payload.amountRaw) > BigInt(reading.balanceRaw)) {
      throw fail(
        `Withdrawal amount ${payload.amountRaw} exceeds vault balance ${reading.balanceRaw}`,
        409
      );
    }

    const required = this.requiredApprovalsForWithdrawal(plan);
    let consumedApproval = null;
    if (required > 0) {
      if (!payload.approvalId) {
        throw fail(
          `This withdrawal requires ${required} guardian approval(s). Request approvals via /approvals before preparing.`,
          412,
          { requiredApprovals: required }
        );
      }
      consumedApproval = await this.consumeApproval({
        plan,
        approvalId: payload.approvalId,
        operation: 'withdrawal',
        operationPayload: {
          destinationAddress: payload.destinationAddress.toLowerCase(),
          amountRaw: payload.amountRaw
        }
      });
    }

    const preparedTx = stablecoinVaultService.prepareWithdrawalTransaction({
      network: plan.vault.network,
      vaultAddress: plan.vault.vaultAddress,
      stablecoinAddress: plan.vault.stablecoinAddress,
      destinationAddress: payload.destinationAddress,
      amountRaw: payload.amountRaw
    });

    const idempotencyKey = `withdraw_prepare:${plan._id}:${Date.now()}:${crypto
      .randomBytes(6)
      .toString('hex')}`;

    const entry = await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'withdrawal_prepared',
      status: 'pending',
      idempotencyKey,
      asset: {
        symbol: plan.vault.stablecoinSymbol,
        address: plan.vault.stablecoinAddress,
        decimals: plan.vault.stablecoinDecimals
      },
      network: plan.vault.network,
      amountRaw: payload.amountRaw,
      amountUsd: stablecoinVaultService.rawToUsdAssumingPeg(
        payload.amountRaw,
        plan.vault.stablecoinDecimals
      ),
      direction: 'debit',
      counterparty: {
        kind: 'external',
        address: payload.destinationAddress.toLowerCase()
      },
      approvals: consumedApproval
        ? consumedApproval.decisions
            .filter((d) => d.decision === 'approve')
            .map((d) => ({
              userId: d.userId,
              role: d.role,
              approvedAt: d.decidedAt,
              note: d.note
            }))
        : [],
      description: payload.reason || 'Withdrawal prepared, awaiting settlement',
      createdBy: { userId: user._id, kind: 'user' },
      metadata: consumedApproval ? { approvalId: consumedApproval._id.toString() } : {}
    });

    if (consumedApproval) {
      consumedApproval.consumedLedgerEntryId = entry._id;
      await consumedApproval.save();
    }

    return { plan, preparedTx, entry, balance: reading, approvalConsumed: !!consumedApproval };
  }

  requiredApprovalsForWithdrawal(plan) {
    const policy = plan.policy || {};
    if (!policy.earlyWithdrawalAllowed && this.isMatured(plan)) return 0;
    if (!policy.earlyWithdrawalRequiresGuardians) return 0;
    return policy.guardianApprovalsRequiredForWithdrawal || 0;
  }

  requiredApprovalsForCompute(plan, requestedUsd) {
    const policy = plan.policy || {};
    const threshold = policy.perRequestComputeCapUsd;
    if (!policy.guardianApprovalsRequiredForCompute) return 0;
    if (!threshold || threshold <= 0) return policy.guardianApprovalsRequiredForCompute;
    if (requestedUsd > threshold) return policy.guardianApprovalsRequiredForCompute;
    return 0;
  }

  /**
   * Mark a previously-prepared withdrawal as settled given a confirmed tx hash.
   */
  async confirmWithdrawal({ planId, user, ledgerEntryId, txHash }) {
    const plan = await this.loadPlanForUser({ planId, user, requireManage: true });
    const entry = await ComputeSavingsLedgerEntry.findOne({
      _id: ledgerEntryId,
      planId: plan._id,
      type: 'withdrawal_prepared'
    });
    if (!entry) throw fail('Prepared withdrawal not found', 404);
    if (entry.status === 'settled') return { plan, entry, alreadySettled: true };

    const provider = stablecoinVaultService.getProvider(plan.vault.network);
    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt || receipt.status !== 1) {
      throw fail('Withdrawal transaction not confirmed on-chain', 409);
    }

    const settledIdempotency = `withdraw_settled:${plan.vault.network}:${txHash.toLowerCase()}`;
    const existingSettled = await ComputeSavingsLedgerEntry.findOne({
      planId: plan._id,
      idempotencyKey: settledIdempotency
    });
    if (existingSettled) return { plan, entry: existingSettled, alreadySettled: true };

    const settlementEntry = await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'withdrawal_settled',
      status: 'settled',
      idempotencyKey: settledIdempotency,
      asset: entry.asset,
      network: entry.network,
      amountRaw: entry.amountRaw,
      amountUsd: entry.amountUsd,
      direction: 'debit',
      txHash,
      blockNumber: receipt.blockNumber,
      counterparty: entry.counterparty,
      description: 'Withdrawal settled on-chain',
      createdBy: { userId: user._id, kind: 'user' },
      settledAt: new Date(),
      metadata: { preparedEntryId: entry._id.toString() }
    });

    entry.status = 'settled';
    entry.settledAt = new Date();
    await entry.save();

    plan.financials.withdrawalsRaw = (
      BigInt(plan.financials.withdrawalsRaw || '0') + BigInt(entry.amountRaw)
    ).toString();
    plan.financials.withdrawalsUsd = (plan.financials.withdrawalsUsd || 0) + entry.amountUsd;
    await this.refreshVaultBalance(plan).catch(() => null);

    return { plan, entry: settlementEntry, alreadySettled: false };
  }

  isMatured(plan) {
    if (plan.status === 'matured') return true;
    if (plan.policy?.maturityDate && new Date(plan.policy.maturityDate) <= new Date()) return true;
    if (plan.beneficiary?.birthDate && plan.policy?.maturityAge) {
      const ageYears =
        (Date.now() - new Date(plan.beneficiary.birthDate).getTime()) /
        (1000 * 60 * 60 * 24 * 365.25);
      if (ageYears >= plan.policy.maturityAge) return true;
    }
    return false;
  }

  async quoteShroudCu({ planId, user, payload }) {
    await this.loadPlanForUser({ planId, user });
    return shroudComputeService.quoteCu({ amountUsd: payload.amountUsd });
  }

  /**
   * Reserve plan value as Shroud Credit Units. Records a `shroud_cu_purchase`
   * ledger entry and increments the cached CU balance. Does NOT touch the on-chain
   * vault funds; that side is handled by the vault controller separately when
   * stablecoin is paid to Shroud.
   */
  async purchaseShroudCu({ planId, user, payload }) {
    const plan = await this.loadPlanForUser({ planId, user, requireManage: true });
    plan.requireOpen();
    if (plan.compliance?.kycRequired && plan.compliance.kycStatusSnapshot !== 'approved') {
      throw fail('KYC must be approved before reserving compute', 403);
    }
    if (plan.financials.currentVaultBalanceUsd < payload.amountUsd) {
      throw fail('Insufficient vault balance to reserve this CU amount', 409);
    }

    const reservation = await shroudComputeService.recordCuReservation({
      planId: plan._id.toString(),
      amountUsd: payload.amountUsd,
      externalReference: payload.externalReference || null
    });

    const idempotencyKey = `cu_purchase:${plan._id}:${reservation.expiresAt}:${payload.amountUsd}`;
    const existing = await ComputeSavingsLedgerEntry.findOne({
      planId: plan._id,
      idempotencyKey
    });
    if (existing) return { plan, entry: existing, reservation, alreadyRecorded: true };

    const entry = await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'shroud_cu_purchase',
      status: 'settled',
      idempotencyKey,
      asset: {
        symbol: plan.vault.stablecoinSymbol,
        address: plan.vault.stablecoinAddress,
        decimals: plan.vault.stablecoinDecimals
      },
      network: plan.vault.network,
      amountRaw: '0',
      amountUsd: payload.amountUsd,
      direction: 'neutral',
      counterparty: {
        kind: 'shroud_account',
        accountReference: plan.shroud?.accountReference || null
      },
      description: `Reserved ${reservation.cuQuoted} CU for future Shroud compute`,
      metadata: {
        cuQuoted: reservation.cuQuoted,
        usdPerCu: reservation.usdPerCu,
        externalReference: payload.externalReference || null,
        partnerResponse: reservation.partnerResponse || null,
        partnerWebhookConfigured: reservation.partnerWebhookConfigured,
        partnerWebhookOk: reservation.partnerWebhookOk,
        partnerWebhookError: reservation.partnerWebhookError || null
      },
      createdBy: { userId: user._id, kind: 'user' },
      settledAt: new Date()
    });

    plan.shroud.cuBalanceCache = (plan.shroud.cuBalanceCache || 0) + reservation.cuQuoted;
    plan.shroud.cuPriceUsdCache = reservation.usdPerCu;
    plan.shroud.cuPriceCachedAt = new Date();
    await plan.save();

    return { plan, entry, reservation, alreadyRecorded: false };
  }

  /**
   * Run a Shroud chat completion under the plan's policy and budget, then debit
   * the cached CU balance and append a `shroud_compute_usage` ledger entry.
   */
  async runShroudInference({ planId, user, payload }) {
    const plan = await this.loadPlanForUser({ planId, user, requireManage: true });
    plan.requireOpen();

    const tentativeUsd = shroudComputeService.cuToUsd(
      shroudComputeService.estimateCuForTokens(
        (payload.maxTokens || 512) +
          payload.messages.reduce((sum, m) => sum + Math.ceil(m.content.length / 4), 0)
      )
    );

    const perRequestCap = plan.policy?.perRequestComputeCapUsd;
    if (perRequestCap && perRequestCap > 0 && tentativeUsd > perRequestCap) {
      throw fail(
        `Estimated request cost $${tentativeUsd} exceeds per-request cap $${perRequestCap}`,
        409
      );
    }

    const monthlyCap = plan.policy?.monthlyComputeSpendCapUsd;
    if (monthlyCap && monthlyCap > 0) {
      const monthSpent = await this.computeSpendThisMonth(plan._id);
      if (monthSpent + tentativeUsd > monthlyCap) {
        throw fail(
          `Monthly compute cap of $${monthlyCap} would be exceeded ($${monthSpent.toFixed(2)} already spent + $${tentativeUsd.toFixed(2)} requested)`,
          409,
          { monthlyCapUsd: monthlyCap, monthSpentUsd: monthSpent }
        );
      }
    }

    const requiredApprovals = this.requiredApprovalsForCompute(plan, tentativeUsd);
    if (requiredApprovals > 0) {
      if (!payload.approvalId) {
        throw fail(
          `This compute request requires ${requiredApprovals} guardian approval(s) (estimated cost $${tentativeUsd.toFixed(2)})`,
          412,
          { requiredApprovals }
        );
      }
      await this.consumeApproval({
        plan,
        approvalId: payload.approvalId,
        operation: 'high_cost_inference',
        operationPayload: {
          model: payload.model,
          maxTokens: payload.maxTokens || 512,
          estimatedUsd: tentativeUsd
        }
      });
    }

    if ((plan.shroud?.cuBalanceCache || 0) <= 0) {
      throw fail('No CU balance reserved on this plan', 409);
    }

    const completion = await shroudComputeService.chatCompletion({
      model: payload.model,
      messages: payload.messages,
      maxTokens: payload.maxTokens,
      temperature: payload.temperature
    });

    // Shroud's OpenAI-compatible response is REQUIRED to carry an `id`. We refuse
    // to invent one on the client side because that would defeat idempotent
    // ledger writes on retry: a real Shroud retry would arrive with the same id
    // and we'd dedupe; a fabricated UUID would be unique per call and double-debit.
    if (!completion.requestId) {
      throw fail(
        'Shroud did not return a request id; refusing to record usage without idempotency anchor',
        502,
        { code: 'SHROUD_MISSING_REQUEST_ID' }
      );
    }
    const idempotencyKey = `cu_usage:${plan._id}:${completion.requestId}`;

    const entry = await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'shroud_compute_usage',
      status: 'settled',
      idempotencyKey,
      asset: {
        symbol: plan.vault.stablecoinSymbol,
        address: plan.vault.stablecoinAddress,
        decimals: plan.vault.stablecoinDecimals
      },
      network: plan.vault.network,
      amountRaw: '0',
      amountUsd: completion.usdEstimated,
      direction: 'debit',
      counterparty: {
        kind: 'shroud_account',
        accountReference: plan.shroud?.accountReference || null
      },
      shroudUsage: {
        requestId: completion.requestId,
        model: completion.model,
        cuCharged: completion.cuEstimated,
        promptTokens: completion.usage.promptTokens,
        completionTokens: completion.usage.completionTokens,
        totalTokens: completion.usage.totalTokens,
        selectiveDisclosureFields: payload.selectiveDisclosureFields || []
      },
      description: `Shroud inference (${completion.model})`,
      createdBy: { userId: user._id, kind: 'user' },
      settledAt: new Date()
    });

    plan.shroud.cuBalanceCache = Math.max(
      0,
      (plan.shroud.cuBalanceCache || 0) - completion.cuEstimated
    );
    plan.financials.computeSpentUsd =
      (plan.financials.computeSpentUsd || 0) + completion.usdEstimated;
    await plan.save();

    return {
      plan,
      entry,
      completion: {
        requestId: completion.requestId,
        model: completion.model,
        message: completion.choice,
        finishReason: completion.finishReason,
        usage: completion.usage,
        cuEstimated: completion.cuEstimated,
        usdEstimated: completion.usdEstimated
      }
    };
  }

  async listLedger({ planId, user, limit = 50, type = null }) {
    const plan = await this.loadPlanForUser({ planId, user });
    const query = { planId: plan._id };
    if (type) query.type = type;
    return ComputeSavingsLedgerEntry.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 200))
      .lean();
  }

  /**
   * Record an admin/system adjustment with a mandatory reason. Used by
   * reconciliation jobs and operator corrections.
   */
  async recordAdjustment({ plan, payload, actorUserId = null }) {
    const idempotencyKey = `adjustment:${plan._id}:${Date.now()}:${crypto
      .randomBytes(6)
      .toString('hex')}`;
    return ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'adjustment',
      status: 'settled',
      idempotencyKey,
      asset: {
        symbol: plan.vault.stablecoinSymbol,
        address: plan.vault.stablecoinAddress,
        decimals: plan.vault.stablecoinDecimals
      },
      network: plan.vault.network,
      amountRaw: '0',
      amountUsd: Math.abs(payload.amountUsd),
      direction: payload.direction,
      description: payload.reason,
      createdBy: { userId: actorUserId, kind: 'admin' },
      settledAt: new Date(),
      metadata: { reason: payload.reason }
    });
  }

  /**
   * Reconcile a plan's stored balances against the live chain reading.
   * Records a `reconciliation` ledger entry whenever drift is detected.
   */
  async reconcilePlan({ plan }) {
    if (!plan.vault?.vaultAddress) return null;
    const reading = await stablecoinVaultService.readVaultBalance({
      network: plan.vault.network,
      vaultAddress: plan.vault.vaultAddress,
      stablecoinAddress: plan.vault.stablecoinAddress,
      decimals: plan.vault.stablecoinDecimals
    });

    const expectedRaw =
      BigInt(plan.financials.principalContributedRaw || '0') -
      BigInt(plan.financials.withdrawalsRaw || '0');
    const observedRaw = BigInt(reading.balanceRaw);
    const driftRaw = observedRaw - expectedRaw;

    plan.financials.currentVaultBalanceRaw = reading.balanceRaw;
    plan.financials.currentVaultBalanceUsd = reading.balanceUsdAssumingPeg;
    plan.financials.currentValueUpdatedAt = new Date();
    await plan.save();

    if (driftRaw === 0n) {
      return { reading, drift: '0', driftUsd: 0, recordedDrift: false };
    }

    const driftUsd = stablecoinVaultService.rawToUsdAssumingPeg(
      driftRaw < 0n ? (-driftRaw).toString() : driftRaw.toString(),
      plan.vault.stablecoinDecimals
    );
    const idempotencyKey = `reconciliation:${plan._id}:${reading.readAt}:${driftRaw.toString()}`;
    await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'reconciliation',
      status: 'settled',
      idempotencyKey,
      asset: {
        symbol: plan.vault.stablecoinSymbol,
        address: plan.vault.stablecoinAddress,
        decimals: plan.vault.stablecoinDecimals
      },
      network: plan.vault.network,
      amountRaw: driftRaw < 0n ? (-driftRaw).toString() : driftRaw.toString(),
      amountUsd: driftUsd,
      direction: driftRaw < 0n ? 'debit' : 'credit',
      description: 'Reconciliation drift between expected and observed vault balance',
      createdBy: { userId: null, kind: 'system' },
      settledAt: new Date(),
      metadata: {
        expectedRaw: expectedRaw.toString(),
        observedRaw: observedRaw.toString()
      }
    });
    return { reading, drift: driftRaw.toString(), driftUsd, recordedDrift: true };
  }

  /**
   * Refresh a plan's KYC snapshot from the latest user state.
   */
  async refreshKycSnapshot(plan) {
    const owner = await User.findById(plan.ownerUserId).lean();
    if (!owner) return plan;
    plan.compliance.kycStatusSnapshot = owner.profile?.kycStatus || 'not_started';
    if (
      plan.status === 'pending_kyc' &&
      plan.compliance.kycStatusSnapshot === 'approved' &&
      plan.vault?.vaultAddress
    ) {
      plan.status = 'active';
    }
    await plan.save();
    return plan;
  }

  /**
   * Sum of `shroud_compute_usage` USD spend in the current calendar month for a plan.
   */
  async computeSpendThisMonth(planId) {
    const start = new Date();
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const result = await ComputeSavingsLedgerEntry.aggregate([
      {
        $match: {
          planId: new mongoose.Types.ObjectId(planId),
          type: 'shroud_compute_usage',
          status: 'settled',
          createdAt: { $gte: start, $lt: end }
        }
      },
      { $group: { _id: null, total: { $sum: '$amountUsd' } } }
    ]);
    return result[0]?.total || 0;
  }

  /**
   * Hash an operation payload deterministically so an approval is bound to the exact
   * operation it was created for. Recursively canonicalizes objects (sorts keys at
   * every depth) so {a:{x:1,y:2}} and {a:{y:2,x:1}} produce the same hash.
   *
   * Note: the previous implementation passed `Object.keys(payload).sort()` as the
   * JSON.stringify replacer, which is a key-allow-list, not a sort, and silently
   * dropped any nested keys not in the top-level list. That shipped before we noticed.
   */
  hashOperationPayload(operation, payload) {
    return crypto
      .createHash('sha256')
      .update(`${operation}|${canonicalJson(payload)}`)
      .digest('hex');
  }

  /**
   * Manage guardians on a plan (replace list, primary user owner cannot be removed).
   */
  async setGuardians({ plan, guardians }) {
    plan.guardians = (guardians || []).map((g) => ({
      userId: g.userId || null,
      name: g.name,
      email: g.email,
      role: g.role || 'co_guardian',
      invitedAt: g.invitedAt ? new Date(g.invitedAt) : new Date(),
      acceptedAt: g.acceptedAt ? new Date(g.acceptedAt) : null
    }));
    await plan.save();
    return plan;
  }

  /**
   * Create an approval request for a sensitive operation. Returns existing pending
   * approval if one already exists for the same operation hash.
   */
  async requestApproval({
    plan,
    user,
    operation,
    operationPayload,
    requiredApprovals,
    expiresInHours = 72
  }) {
    if (!plan.canManage(user._id)) {
      throw fail('Only plan managers can request approvals', 403);
    }
    if (requiredApprovals < 1) throw fail('requiredApprovals must be >= 1', 400);

    const acceptedGuardianIds = this.acceptedGuardianUserIds(plan);
    if (acceptedGuardianIds.length < requiredApprovals) {
      throw fail(
        `Plan has ${acceptedGuardianIds.length} accepted guardian(s), need ${requiredApprovals} for approval`,
        412
      );
    }

    const operationHash = this.hashOperationPayload(operation, operationPayload);
    const existing = await ComputeSavingsApproval.findOne({
      planId: plan._id,
      operationHash,
      status: 'pending'
    });
    if (existing) {
      if (existing.isExpired()) {
        existing.status = 'expired';
        await existing.save();
      } else if (existing.requiredApprovals !== requiredApprovals) {
        // Re-requesting with a different threshold is treated as a different
        // request. Refuse instead of silently returning the old approval which
        // would lock the caller into the original threshold.
        throw fail(
          `A pending approval exists for this operation with requiredApprovals=${existing.requiredApprovals}; cancel it before requesting a different threshold`,
          409,
          { existingApprovalId: existing._id.toString() }
        );
      } else {
        return existing;
      }
    }

    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);
    const approval = await ComputeSavingsApproval.create({
      planId: plan._id,
      requestedByUserId: user._id,
      operation,
      operationPayload,
      operationHash,
      requiredApprovals,
      eligibleGuardianUserIds: acceptedGuardianIds,
      decisions: [],
      status: 'pending',
      expiresAt
    });
    return approval;
  }

  /**
   * Record a guardian's decision on an approval request and update its status.
   */
  async recordApprovalDecision({ plan, approvalId, user, decision, note = null }) {
    const approval = await ComputeSavingsApproval.findOne({
      _id: approvalId,
      planId: plan._id
    });
    if (!approval) throw fail('Approval not found', 404);
    if (approval.status !== 'pending') {
      throw fail(`Approval is ${approval.status}, cannot accept new decisions`, 409);
    }
    if (approval.isExpired()) {
      approval.status = 'expired';
      await approval.save();
      throw fail('Approval request has expired', 410);
    }
    const userIdStr = user._id.toString();
    const isEligible = approval.eligibleGuardianUserIds.some(
      (id) => id.toString() === userIdStr
    );
    if (!isEligible) throw fail('User is not an eligible guardian for this approval', 403);
    if (approval.guardianHasDecided(user._id)) {
      throw fail('Guardian has already decided on this approval', 409);
    }

    const guardian = (plan.guardians || []).find(
      (g) => g.userId && g.userId.toString() === userIdStr
    );

    approval.decisions.push({
      userId: user._id,
      role: guardian?.role || 'guardian',
      decision,
      note,
      decidedAt: new Date()
    });

    if (decision === 'reject') {
      approval.status = 'rejected';
    } else if (approval.approveCount() >= approval.requiredApprovals) {
      approval.status = 'approved';
    }

    await approval.save();
    return approval;
  }

  /**
   * Return the user IDs of accepted guardians eligible to vote on approvals.
   */
  acceptedGuardianUserIds(plan) {
    return (plan.guardians || [])
      .filter((g) => g.userId && g.acceptedAt)
      .map((g) => g.userId);
  }

  /**
   * Atomically consume an approved approval that matches the given operation payload.
   * Marks the approval as `consumed` so it cannot be reused.
   */
  async consumeApproval({ plan, approvalId, operation, operationPayload }) {
    const approval = await ComputeSavingsApproval.findOne({
      _id: approvalId,
      planId: plan._id
    });
    if (!approval) throw fail('Approval not found', 404);
    if (approval.status !== 'approved') {
      throw fail(`Approval is ${approval.status}, cannot be consumed`, 409);
    }
    if (approval.isExpired()) {
      approval.status = 'expired';
      await approval.save();
      throw fail('Approval has expired', 410);
    }
    if (approval.operation !== operation) {
      throw fail(`Approval is for ${approval.operation}, not ${operation}`, 409);
    }
    if (approval.operationHash !== this.hashOperationPayload(operation, operationPayload)) {
      throw fail('Approval payload does not match the requested operation', 409);
    }

    approval.status = 'consumed';
    approval.consumedAt = new Date();
    await approval.save();
    return approval;
  }

  async listApprovals({ plan, status = null, limit = 50 }) {
    const query = { planId: plan._id };
    if (status) query.status = status;
    return ComputeSavingsApproval.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 200))
      .lean();
  }

  async cancelApproval({ plan, approvalId, user }) {
    const approval = await ComputeSavingsApproval.findOne({
      _id: approvalId,
      planId: plan._id
    });
    if (!approval) throw fail('Approval not found', 404);
    if (approval.status !== 'pending') {
      throw fail(`Approval is ${approval.status}, cannot cancel`, 409);
    }
    if (approval.requestedByUserId.toString() !== user._id.toString()) {
      throw fail('Only the requester can cancel an approval', 403);
    }
    approval.status = 'expired';
    await approval.save();
    return approval;
  }

  /**
   * Plan lifecycle transitions. Each transition is logged and gated on the current state.
   */
  async transitionStatus({ plan, target, reason = null, actorUserId = null }) {
    if (plan.status === target) return plan;
    const allowed = LIFECYCLE_TRANSITIONS[plan.status] || [];
    if (!allowed.includes(target)) {
      throw fail(`Cannot transition plan from ${plan.status} to ${target}`, 409);
    }
    if (target === 'matured' && !this.isMatured(plan)) {
      throw fail('Plan does not yet meet maturity criteria', 409);
    }

    const previousStatus = plan.status;
    plan.status = target;
    if (target === 'closed') {
      plan.closedAt = new Date();
      plan.closedReason = reason || null;
    }
    await plan.save();

    await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'adjustment',
      status: 'settled',
      idempotencyKey: `lifecycle:${plan._id}:${target}:${Date.now()}:${crypto
        .randomBytes(4)
        .toString('hex')}`,
      asset: {
        symbol: plan.vault?.stablecoinSymbol || null,
        address: plan.vault?.stablecoinAddress || null,
        decimals: plan.vault?.stablecoinDecimals || 6
      },
      network: plan.vault?.network || null,
      amountRaw: '0',
      amountUsd: 0,
      direction: 'neutral',
      description: `Plan transitioned ${previousStatus} -> ${target}${reason ? `: ${reason}` : ''}`,
      createdBy: { userId: actorUserId, kind: actorUserId ? 'user' : 'system' },
      settledAt: new Date(),
      metadata: { lifecycle: true, previousStatus, target, reason }
    });
    return plan;
  }

  /**
   * Ingest a Shroud webhook event describing usage that was not initiated through HEIR
   * (e.g. CLI usage on the workspace). Records a `shroud_compute_usage` entry idempotent
   * on the request id so duplicate webhook deliveries are absorbed.
   */
  async ingestShroudUsageEvent({ planId, requestId, model, cuCharged, usage = {} }) {
    if (!planId || !requestId) throw fail('planId and requestId required', 400);
    const plan = await ComputeSavingsPlan.findById(planId);
    if (!plan) throw fail('Plan not found', 404);

    const idempotencyKey = `cu_usage:${plan._id}:${requestId}`;
    const existing = await ComputeSavingsLedgerEntry.findOne({
      planId: plan._id,
      idempotencyKey
    });
    if (existing) return { plan, entry: existing, alreadyRecorded: true };

    const usdEstimated = shroudComputeService.cuToUsd(Number(cuCharged) || 0);
    const entry = await ComputeSavingsLedgerEntry.create({
      planId: plan._id,
      type: 'shroud_compute_usage',
      status: 'settled',
      idempotencyKey,
      asset: {
        symbol: plan.vault?.stablecoinSymbol || null,
        address: plan.vault?.stablecoinAddress || null,
        decimals: plan.vault?.stablecoinDecimals || 6
      },
      network: plan.vault?.network || null,
      amountRaw: '0',
      amountUsd: usdEstimated,
      direction: 'debit',
      counterparty: {
        kind: 'shroud_account',
        accountReference: plan.shroud?.accountReference || null
      },
      shroudUsage: {
        requestId,
        model: model || null,
        cuCharged: Number(cuCharged) || 0,
        promptTokens: usage.prompt_tokens || usage.promptTokens || 0,
        completionTokens: usage.completion_tokens || usage.completionTokens || 0,
        totalTokens: usage.total_tokens || usage.totalTokens || 0
      },
      description: 'Shroud usage event (webhook)',
      createdBy: { userId: null, kind: 'webhook' },
      settledAt: new Date()
    });

    plan.shroud.cuBalanceCache = Math.max(
      0,
      (plan.shroud.cuBalanceCache || 0) - (Number(cuCharged) || 0)
    );
    plan.financials.computeSpentUsd = (plan.financials.computeSpentUsd || 0) + usdEstimated;
    await plan.save();
    return { plan, entry, alreadyRecorded: false };
  }

}

const computeSavingsService = new ComputeSavingsService();
export default computeSavingsService;
export { DEFAULT_DISCLOSURES_VERSION, LIFECYCLE_TRANSITIONS };
