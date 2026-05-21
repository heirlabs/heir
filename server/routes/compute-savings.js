import express from 'express';
import crypto from 'crypto';
import { verifyAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import auditService from '../services/auditService.js';
import computeSavingsService, {
  DEFAULT_DISCLOSURES_VERSION
} from '../services/computeSavingsService.js';
import computeSavingsReconciler from '../services/computeSavingsReconciler.js';
import stablecoinVaultService from '../services/stablecoinVaultService.js';
import shroudComputeService from '../services/shroudComputeService.js';
import {
  parseOrThrow,
  createPlanSchema,
  attachVaultSchema,
  verifyContributionSchema,
  prepareWithdrawalSchema,
  shroudQuoteSchema,
  shroudPurchaseSchema,
  shroudInferenceSchema,
  setGuardiansSchema,
  requestApprovalSchema,
  approvalDecisionSchema,
  lifecycleSchema,
  adminAdjustmentSchema,
  shroudWebhookSchema
} from '../validators/computeSavingsValidator.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('ComputeSavingsRoutes');

function actorFromRequest(req) {
  if (req.user) {
    return {
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    };
  }
  return { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
}

async function audit(req, action, planId, details = {}, status = 'success') {
  await auditService.log({
    action,
    actor: actorFromRequest(req),
    resourceType: 'compute_savings_plan',
    resourceId: planId ? planId.toString() : 'unknown',
    details,
    status
  });
}

function isAdminUser(user) {
  return user && (user.role === 'admin' || user.role === 'god');
}

router.get(
  '/config',
  asyncHandler(async (_req, res) => {
    res.json({
      success: true,
      assets: stablecoinVaultService.listSupportedAssets(),
      shroud: {
        available: shroudComputeService.isAvailable(),
        environment: shroudComputeService.environment,
        usdPerCu: shroudComputeService.usdPerCu,
        cuPer1kTokens: shroudComputeService.cuPer1kTokens
      },
      disclosures: {
        currentVersion: DEFAULT_DISCLOSURES_VERSION
      }
    });
  })
);

/**
 * Operational status endpoint for monitoring. Reports reconciler health, last
 * summary, and Shroud connectivity. Designed to be polled by Prometheus, Datadog,
 * or simple `curl` health probes. Public on purpose — exposes no PII; if your
 * monitoring perimeter requires auth, gate at the reverse-proxy layer.
 */
router.get(
  '/status',
  asyncHandler(async (_req, res) => {
    const reconciler = {
      enabled: computeSavingsReconciler.isEnabled(),
      lastRunAt: computeSavingsReconciler.lastRunAt,
      lastSummary: computeSavingsReconciler.lastSummary
    };
    const lastRunAgeMs = reconciler.lastRunAt
      ? Date.now() - new Date(reconciler.lastRunAt).getTime()
      : null;

    // Healthy if: reconciler disabled, OR ran within last 2 hours, AND last summary
    // didn't show widespread failure (>=50% vault errors).
    const within2h = lastRunAgeMs !== null && lastRunAgeMs < 2 * 60 * 60 * 1000;
    const lastFailureRate =
      reconciler.lastSummary && reconciler.lastSummary.plansChecked > 0
        ? reconciler.lastSummary.vaultErrors / reconciler.lastSummary.plansChecked
        : 0;
    const healthy =
      !reconciler.enabled ||
      (within2h && lastFailureRate < 0.5);

    res.json({
      success: true,
      healthy,
      reconciler: { ...reconciler, lastRunAgeMs },
      shroud: {
        available: shroudComputeService.isAvailable(),
        environment: shroudComputeService.environment
      }
    });
  })
);

router.get(
  '/plans',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const { estateVaultId, estateContractAddress } = req.query;
    const plans = await computeSavingsService.listPlansForUser({
      user: req.user,
      estateVaultId: estateVaultId || null,
      estateContractAddress: estateContractAddress || null
    });
    res.json({ success: true, plans });
  })
);

router.post(
  '/plans',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(createPlanSchema, req.body);
    const plan = await computeSavingsService.createPlan({
      user: req.user,
      payload,
      requestIp: req.ip
    });
    await audit(req, 'compute_savings_plan_create', plan._id, {
      estate: plan.estate,
      status: plan.status
    });
    res.status(201).json({ success: true, plan });
  })
);

router.get(
  '/plans/:planId',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user
    });
    if (req.query.refresh === 'true' && plan.vault?.vaultAddress) {
      try {
        await computeSavingsService.refreshVaultBalance(plan);
      } catch (error) {
        logger.warn('refreshVaultBalance failed', {
          planId: plan._id.toString(),
          error: error.message
        });
      }
    }
    res.json({ success: true, plan });
  })
);

router.post(
  '/plans/:planId/vault',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(attachVaultSchema, req.body);
    const plan = await computeSavingsService.attachVault({
      planId: req.params.planId,
      user: req.user,
      payload
    });
    await audit(req, 'compute_savings_vault_attach', plan._id, { vault: plan.vault });
    res.json({ success: true, plan });
  })
);

router.post(
  '/plans/:planId/vault/balance/refresh',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user,
      requireManage: true
    });
    const reading = await computeSavingsService.refreshVaultBalance(plan);
    res.json({ success: true, reading, plan });
  })
);

router.post(
  '/plans/:planId/contributions/verify',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(verifyContributionSchema, req.body);
    const result = await computeSavingsService.verifyAndRecordContribution({
      planId: req.params.planId,
      user: req.user,
      payload
    });
    await audit(req, 'compute_savings_contribution_verified', result.plan._id, {
      txHash: payload.txHash,
      amountUsd: result.entry.amountUsd,
      alreadyRecorded: result.alreadyRecorded
    });
    res.json({ success: true, ...result });
  })
);

router.post(
  '/plans/:planId/withdrawals/prepare',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(prepareWithdrawalSchema, req.body);
    const result = await computeSavingsService.prepareWithdrawal({
      planId: req.params.planId,
      user: req.user,
      payload
    });
    await audit(req, 'compute_savings_withdrawal_prepared', result.plan._id, {
      destination: payload.destinationAddress,
      amountRaw: payload.amountRaw,
      ledgerEntryId: result.entry._id.toString(),
      approvalConsumed: result.approvalConsumed
    });
    res.json({ success: true, ...result });
  })
);

router.post(
  '/plans/:planId/withdrawals/:ledgerEntryId/confirm',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const { txHash } = req.body || {};
    if (!txHash || !/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      const err = new Error('Valid txHash required to confirm withdrawal');
      err.statusCode = 400;
      throw err;
    }
    const result = await computeSavingsService.confirmWithdrawal({
      planId: req.params.planId,
      user: req.user,
      ledgerEntryId: req.params.ledgerEntryId,
      txHash
    });
    await audit(req, 'compute_savings_withdrawal_confirmed', result.plan._id, {
      txHash,
      alreadySettled: result.alreadySettled
    });
    res.json({ success: true, ...result });
  })
);

router.post(
  '/plans/:planId/shroud/quote',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(shroudQuoteSchema, req.body);
    const quote = await computeSavingsService.quoteShroudCu({
      planId: req.params.planId,
      user: req.user,
      payload
    });
    res.json({ success: true, quote });
  })
);

router.post(
  '/plans/:planId/shroud/purchase',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(shroudPurchaseSchema, req.body);
    const result = await computeSavingsService.purchaseShroudCu({
      planId: req.params.planId,
      user: req.user,
      payload
    });
    await audit(req, 'compute_savings_cu_reserved', result.plan._id, {
      amountUsd: payload.amountUsd,
      cuQuoted: result.reservation.cuQuoted,
      alreadyRecorded: result.alreadyRecorded
    });
    res.json({ success: true, ...result });
  })
);

router.post(
  '/plans/:planId/shroud/inference',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(shroudInferenceSchema, req.body);
    const result = await computeSavingsService.runShroudInference({
      planId: req.params.planId,
      user: req.user,
      payload
    });
    await audit(req, 'compute_savings_inference', result.plan._id, {
      model: payload.model,
      tokens: result.completion.usage,
      cuEstimated: result.completion.cuEstimated
    });
    res.json({ success: true, ...result });
  })
);

router.get(
  '/plans/:planId/ledger',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const limit = Math.min(parseInt(req.query.limit || '50', 10) || 50, 200);
    const type = req.query.type || null;
    const ledger = await computeSavingsService.listLedger({
      planId: req.params.planId,
      user: req.user,
      limit,
      type
    });
    res.json({ success: true, ledger });
  })
);

router.get(
  '/plans/:planId/usage/month',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user
    });
    const monthSpent = await computeSavingsService.computeSpendThisMonth(plan._id);
    res.json({
      success: true,
      monthSpentUsd: monthSpent,
      monthlyCapUsd: plan.policy?.monthlyComputeSpendCapUsd || null,
      remainingUsd:
        plan.policy?.monthlyComputeSpendCapUsd != null
          ? Math.max(0, plan.policy.monthlyComputeSpendCapUsd - monthSpent)
          : null
    });
  })
);

router.post(
  '/plans/:planId/reconcile',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user,
      requireManage: true
    });
    const result = await computeSavingsService.reconcilePlan({ plan });
    await audit(req, 'compute_savings_reconcile', plan._id, result || {});
    res.json({ success: true, ...result });
  })
);

router.post(
  '/plans/:planId/kyc/refresh',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user,
      requireManage: true
    });
    const updated = await computeSavingsService.refreshKycSnapshot(plan);
    res.json({ success: true, plan: updated });
  })
);

router.put(
  '/plans/:planId/guardians',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(setGuardiansSchema, req.body);
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user,
      requireManage: true
    });
    const updated = await computeSavingsService.setGuardians({
      plan,
      guardians: payload.guardians
    });
    await audit(req, 'compute_savings_guardians_set', plan._id, {
      count: payload.guardians.length
    });
    res.json({ success: true, plan: updated });
  })
);

router.get(
  '/plans/:planId/approvals',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user
    });
    const approvals = await computeSavingsService.listApprovals({
      plan,
      status: req.query.status || null,
      limit: Math.min(parseInt(req.query.limit || '50', 10) || 50, 200)
    });
    res.json({ success: true, approvals });
  })
);

router.post(
  '/plans/:planId/approvals',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(requestApprovalSchema, req.body);
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user,
      requireManage: true
    });

    let required = payload.requiredApprovals;
    if (!required) {
      required =
        payload.operation === 'withdrawal'
          ? computeSavingsService.requiredApprovalsForWithdrawal(plan)
          : payload.operation === 'high_cost_inference'
          ? computeSavingsService.requiredApprovalsForCompute(
              plan,
              Number(payload.operationPayload?.estimatedUsd || 0)
            )
          : 1;
    }
    if (!required || required < 1) required = 1;

    const approval = await computeSavingsService.requestApproval({
      plan,
      user: req.user,
      operation: payload.operation,
      operationPayload: payload.operationPayload,
      requiredApprovals: required,
      expiresInHours: payload.expiresInHours
    });
    await audit(req, 'compute_savings_approval_requested', plan._id, {
      approvalId: approval._id.toString(),
      operation: approval.operation,
      requiredApprovals: approval.requiredApprovals
    });
    res.status(201).json({ success: true, approval });
  })
);

router.post(
  '/plans/:planId/approvals/:approvalId/decide',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(approvalDecisionSchema, req.body);
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user
    });
    const approval = await computeSavingsService.recordApprovalDecision({
      plan,
      approvalId: req.params.approvalId,
      user: req.user,
      decision: payload.decision,
      note: payload.note
    });
    await audit(req, 'compute_savings_approval_decision', plan._id, {
      approvalId: approval._id.toString(),
      decision: payload.decision,
      currentStatus: approval.status
    });
    res.json({ success: true, approval });
  })
);

router.post(
  '/plans/:planId/approvals/:approvalId/cancel',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user
    });
    const approval = await computeSavingsService.cancelApproval({
      plan,
      approvalId: req.params.approvalId,
      user: req.user
    });
    await audit(req, 'compute_savings_approval_cancelled', plan._id, {
      approvalId: approval._id.toString()
    });
    res.json({ success: true, approval });
  })
);

router.post(
  '/plans/:planId/lifecycle',
  verifyAuth,
  asyncHandler(async (req, res) => {
    const payload = parseOrThrow(lifecycleSchema, req.body);
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user,
      requireManage: true
    });
    const previous = plan.status;
    const updated = await computeSavingsService.transitionStatus({
      plan,
      target: payload.target,
      reason: payload.reason,
      actorUserId: req.user._id
    });
    await audit(req, 'compute_savings_lifecycle', plan._id, {
      from: previous,
      to: payload.target,
      reason: payload.reason || null
    });
    res.json({ success: true, plan: updated });
  })
);

router.post(
  '/plans/:planId/admin/adjustment',
  verifyAuth,
  asyncHandler(async (req, res) => {
    if (!isAdminUser(req.user)) {
      const err = new Error('Admin role required');
      err.statusCode = 403;
      throw err;
    }
    const payload = parseOrThrow(adminAdjustmentSchema, req.body);
    const plan = await computeSavingsService.loadPlanForUser({
      planId: req.params.planId,
      user: req.user,
      requireManage: false
    });
    const entry = await computeSavingsService.recordAdjustment({
      plan,
      payload,
      actorUserId: req.user._id
    });
    await audit(req, 'compute_savings_admin_adjustment', plan._id, {
      amountUsd: payload.amountUsd,
      direction: payload.direction,
      reason: payload.reason,
      ledgerEntryId: entry._id.toString()
    });
    res.json({ success: true, entry });
  })
);

router.post(
  '/webhooks/shroud',
  express.raw({ type: '*/*', limit: '128kb' }),
  asyncHandler(async (req, res) => {
    const sharedSecret = process.env.SHROUD_WEBHOOK_SECRET;

    if (!(req.body instanceof Buffer)) {
      return res.status(400).json({
        success: false,
        error:
          'Webhook body must arrive as a raw buffer. Ensure the host app mounts express.raw() for this path before any JSON parser.'
      });
    }
    const rawBody = req.body.toString('utf8');
    let parsed;
    try {
      parsed = JSON.parse(rawBody || '{}');
    } catch {
      return res.status(400).json({ success: false, error: 'Invalid JSON body' });
    }

    if (sharedSecret) {
      const providedSig = req.headers['x-shroud-signature'];
      const providedSecret = req.headers['x-shroud-secret'];
      let signatureValid = false;
      if (providedSig) {
        const expected = crypto
          .createHmac('sha256', sharedSecret)
          .update(rawBody)
          .digest('hex');
        try {
          signatureValid = crypto.timingSafeEqual(
            Buffer.from(expected, 'hex'),
            Buffer.from(String(providedSig).replace(/^sha256=/, ''), 'hex')
          );
        } catch {
          signatureValid = false;
        }
      } else if (providedSecret) {
        signatureValid = providedSecret === sharedSecret;
      }
      if (!signatureValid) {
        return res.status(401).json({ success: false, error: 'Invalid Shroud webhook signature' });
      }
    } else {
      // Fail-closed by default. Operators that genuinely need to test the webhook
      // without HMAC must set ALLOW_UNSIGNED_SHROUD_WEBHOOK=true. We refuse on
      // every other value (production, staging, prod, undefined, etc.) instead of
      // the prior NODE_ENV==='production' check which fail-opened on staging-like
      // deployments.
      if (process.env.ALLOW_UNSIGNED_SHROUD_WEBHOOK !== 'true') {
        logger.error('SHROUD_WEBHOOK_SECRET not configured and ALLOW_UNSIGNED_SHROUD_WEBHOOK!=true - rejecting');
        return res.status(503).json({
          success: false,
          error: 'Shroud webhook is not configured on this server'
        });
      }
      logger.warn('SHROUD_WEBHOOK_SECRET not configured but ALLOW_UNSIGNED_SHROUD_WEBHOOK=true - webhook accepted unverified');
    }

    const event = parseOrThrow(shroudWebhookSchema, parsed);
    logger.info('Shroud webhook received', {
      type: event.type,
      planId: event.planId || null
    });

    if (event.type === 'usage.recorded' && event.planId && event.data) {
      const result = await computeSavingsService.ingestShroudUsageEvent({
        planId: event.planId,
        requestId: event.data.requestId || event.data.id,
        model: event.data.model || null,
        cuCharged: event.data.cuCharged || event.data.usedCU || 0,
        usage: event.data.usage || {}
      });
      return res.json({
        success: true,
        ingested: !result.alreadyRecorded,
        alreadyRecorded: result.alreadyRecorded
      });
    }

    return res.json({ success: true, ignored: true });
  })
);

export default router;
