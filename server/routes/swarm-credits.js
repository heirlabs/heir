import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import swarmCreditService, { SWARM_CREDIT_PACKS, OPERATION_COSTS } from '../services/swarmCreditService.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('SwarmCredits');

/**
 * GET /api/swarm/credits/wallet
 * Get current user's swarm credit wallet status
 */
router.get('/wallet', verifyAuth, async (req, res) => {
  try {
    const wallet = await swarmCreditService.getOrCreateWallet(req.user._id);
    const status = await swarmCreditService.getWalletStatus(wallet);

    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    logger.error('Error fetching swarm wallet', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/swarm/credits/packs
 * Get available credit packs and pricing
 */
router.get('/packs', async (req, res) => {
  try {
    const pricing = swarmCreditService.getPricingInfo();
    res.json({ success: true, data: pricing });
  } catch (error) {
    logger.error('Error fetching swarm pricing', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/swarm/credits/operations
 * Get operation costs for transparency
 */
router.get('/operations', async (req, res) => {
  const operations = Object.entries(OPERATION_COSTS).map(([key, config]) => ({
    operation: key,
    credits: config.cost,
    description: config.description,
    estimatedCostUSD: Number((config.cost * 0.10).toFixed(2))
  }));

  res.json({
    success: true,
    data: {
      operations,
      note: '1 credit ≈ $0.10. Operations are charged when you interact with the wealth advisor swarm.'
    }
  });
});

/**
 * POST /api/swarm/credits/purchase
 * Create checkout session for credit purchase
 */
router.post('/purchase', verifyAuth, async (req, res) => {
  try {
    const { packType, successUrl, cancelUrl } = req.body;

    if (!packType || !SWARM_CREDIT_PACKS[packType]) {
      return res.status(400).json({
        success: false,
        error: 'Invalid pack type. Choose: STARTER, STANDARD, PRO, or UNLIMITED_MONTHLY'
      });
    }

    const wallet = await swarmCreditService.getOrCreateWallet(req.user._id);

    const fallbackOrigin = process.env.CLIENT_URL || 'https://heir.es';
    const { checkoutUrl, sessionId } = await swarmCreditService.createCheckoutSession({
      wallet,
      user: req.user,
      packType,
      successUrl: successUrl || `${fallbackOrigin}/swarm?credits=success`,
      cancelUrl: cancelUrl || `${fallbackOrigin}/swarm?credits=cancelled`
    });

    res.json({
      success: true,
      data: { checkoutUrl, sessionId }
    });
  } catch (error) {
    logger.error('Error creating swarm checkout', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/swarm/credits/transactions
 * Get transaction history
 */
router.get('/transactions', verifyAuth, async (req, res) => {
  try {
    const { limit = 20, type, operation } = req.query;

    const wallet = await swarmCreditService.getOrCreateWallet(req.user._id);
    const transactions = await swarmCreditService.getTransactionHistory(wallet._id, {
      limit: parseInt(limit, 10),
      type,
      operation
    });

    res.json({
      success: true,
      data: transactions.map(tx => ({
        id: tx._id,
        type: tx.type,
        amount: tx.amount,
        balanceAfter: tx.balanceAfter,
        operation: tx.usage?.operation,
        agentName: tx.usage?.agentName,
        description: tx.description,
        createdAt: tx.createdAt
      }))
    });
  } catch (error) {
    logger.error('Error fetching swarm transactions', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/swarm/credits/check
 * Check if user can perform an operation (for pre-flight checks)
 */
router.post('/check', verifyAuth, async (req, res) => {
  try {
    const { operation, params = {} } = req.body;

    if (!operation || !OPERATION_COSTS[operation]) {
      return res.status(400).json({
        success: false,
        error: `Invalid operation. Valid: ${Object.keys(OPERATION_COSTS).join(', ')}`
      });
    }

    const wallet = await swarmCreditService.getOrCreateWallet(req.user._id);
    const check = await swarmCreditService.canPerformOperation(wallet, operation, params);

    res.json({
      success: true,
      data: {
        allowed: check.allowed,
        requiredCredits: check.requiredCredits,
        currentBalance: check.currentBalance,
        unlimited: check.unlimited || false,
        shortfall: check.shortfall || 0,
        operation: {
          name: operation,
          description: OPERATION_COSTS[operation].description
        }
      }
    });
  } catch (error) {
    logger.error('Error checking swarm operation', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/swarm/credits/deduct
 * Deduct credits for an operation (called by backend services)
 * Note: This should typically be called internally, not directly by clients
 */
router.post('/deduct', verifyAuth, async (req, res) => {
  try {
    const { operation, params = {} } = req.body;

    if (!operation || !OPERATION_COSTS[operation]) {
      return res.status(400).json({
        success: false,
        error: `Invalid operation. Valid: ${Object.keys(OPERATION_COSTS).join(', ')}`
      });
    }

    const wallet = await swarmCreditService.getOrCreateWallet(req.user._id);
    const result = await swarmCreditService.deductCredits(wallet, operation, params);

    res.json({
      success: true,
      data: {
        creditsUsed: result.creditsUsed,
        newBalance: result.newBalance
      }
    });
  } catch (error) {
    if (error.code === 'INSUFFICIENT_CREDITS') {
      return res.status(402).json({
        success: false,
        error: error.message,
        code: 'INSUFFICIENT_CREDITS',
        shortfall: error.shortfall,
        requiredCredits: error.requiredCredits,
        purchaseUrl: '/swarm?modal=purchase'
      });
    }
    logger.error('Error deducting swarm credits', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/swarm/credits/auto-reload
 * Configure auto-reload settings
 */
router.put('/auto-reload', verifyAuth, async (req, res) => {
  try {
    const { enabled, packType, threshold, maxMonthlySpend } = req.body;

    const wallet = await swarmCreditService.getOrCreateWallet(req.user._id);

    if (typeof enabled === 'boolean') {
      wallet.autoReload.enabled = enabled;
    }
    if (packType && SWARM_CREDIT_PACKS[packType]) {
      wallet.autoReload.packType = packType;
    }
    if (typeof threshold === 'number' && threshold >= 0) {
      wallet.autoReload.threshold = threshold;
    }
    if (typeof maxMonthlySpend === 'number' && maxMonthlySpend >= 0) {
      wallet.autoReload.maxMonthlySpend = maxMonthlySpend;
    }

    await wallet.save();

    res.json({
      success: true,
      data: {
        autoReload: wallet.autoReload
      }
    });
  } catch (error) {
    logger.error('Error updating auto-reload', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/swarm/credits/usage-summary
 * Get usage analytics summary
 */
router.get('/usage-summary', verifyAuth, async (req, res) => {
  try {
    const wallet = await swarmCreditService.getOrCreateWallet(req.user._id);

    // Get recent transactions for breakdown
    const recentTransactions = await swarmCreditService.getTransactionHistory(wallet._id, {
      limit: 100,
      type: 'usage'
    });

    // Calculate usage by operation type
    const usageByOperation = {};
    for (const tx of recentTransactions) {
      const op = tx.usage?.operation || 'unknown';
      if (!usageByOperation[op]) {
        usageByOperation[op] = { count: 0, creditsUsed: 0 };
      }
      usageByOperation[op].count += 1;
      usageByOperation[op].creditsUsed += Math.abs(tx.amount);
    }

    res.json({
      success: true,
      data: {
        totals: {
          messages: wallet.usage.totalMessages,
          sessions: wallet.usage.totalSessions,
          contractsGenerated: wallet.usage.totalContractsGenerated,
          documentsGenerated: wallet.usage.totalDocumentsGenerated,
          distributions: wallet.usage.totalDistributions
        },
        lastActivity: wallet.usage.lastActivityAt,
        recentByOperation: usageByOperation,
        currentBalance: wallet.balance,
        unlimited: wallet.balance === -1
      }
    });
  } catch (error) {
    logger.error('Error fetching usage summary', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
