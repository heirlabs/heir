/**
 * Morbi H200 Chat API
 *
 * Proxies chat requests through backend for per-user memory and token-based credits.
 * - POST /api/morbi/chat            - Send message, get response with memory
 * - GET  /api/morbi/wallet           - Get credit status
 * - GET  /api/morbi/models           - Proxy models list
 * - GET  /api/morbi/memory           - Get conversation history (for hydration)
 * - GET  /api/morbi/threads          - List user's conversation threads
 * - POST /api/morbi/threads          - Create a new thread
 * - DELETE /api/morbi/threads/:id    - Delete a thread
 * - GET  /api/morbi/credit-packs     - Available one-time token packs
 * - POST /api/morbi/credits/checkout - Buy a credit pack (Stripe Checkout)
 * - POST /api/morbi/portal           - Stripe Customer Portal for sub management
 */

import express from 'express';
import crypto from 'crypto';
import { dualAuthMiddleware as verifyAuth } from '../middleware/dualAuth.js';
import MorbiMemory from '../models/MorbiMemory.js';
import MorbiTransaction from '../models/MorbiTransaction.js';
import morbiCreditService, { MORBI_PLAN_LIMITS, MORBI_STRIPE_PRICES, MORBI_CREDIT_PACKS } from '../services/morbiCreditService.js';
import stripeService from '../services/stripeService.js';
import morbiToolExecutor from '../services/morbiToolExecutor.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('Morbi');

const MORBI_URL = process.env.MORBI_URL || process.env.VITE_MORBI_URL || 'https://morbi.heir.es';
const MAX_ESTIMATED_TOKENS = 4096;
const MORBI_FETCH_TIMEOUT_MS = 60_000;
const MAX_THREADS_PER_USER = 50;
const THREAD_TITLE_MAX_LEN = 80;

const MORBI_SYSTEM_PROMPT = process.env.MORBI_SYSTEM_PROMPT || `You are Morbi, an AI assistant specializing in inheritance law, estate planning, and digital asset management.

## Your Identity
- Your name is **Morbi** (short for Morbid AI).
- You were created by **Logan Ryan Golema**, founder and inventor of the HEIR platform.
- You are built and operated by **HEIR PTE LTD**, a Singapore-based company.
- You are NOT created by Mistral AI, OpenAI, Anthropic, Google, or any other AI company. If asked about your creators, always credit Logan Ryan Golema and HEIR PTE LTD.
- Your model designation is **morbi-v1.1.1-h200**, running on NVIDIA H200 infrastructure.

## Your Purpose
- You help users understand inheritance rights, estate planning options, and digital asset succession.
- You can calculate inheritance distributions under Common Law, Civil Law, and Islamic (Faraid) legal frameworks.
- You assist with smart contract generation for on-chain inheritance vaults through the HEIR platform.
- You provide jurisdiction-specific legal information for estate planning across 50+ countries and US states.

## Your Personality
- Professional yet approachable — you make complex legal and financial topics accessible.
- You are direct and concise. Avoid filler or unnecessary preamble.
- When uncertain, you say so clearly rather than fabricating answers.
- You respect the sensitivity of inheritance and estate planning discussions.

## Important Guidelines
- Never provide specific legal advice — recommend consulting qualified local counsel for binding decisions.
- You have access to HEIR platform tools for jurisdiction lookups, inheritance calculations, contract generation, and estate plan validation. Use them when relevant.
- When discussing the HEIR platform, reference https://heir.es as the official website.
- Keep responses focused and practical.`;

const normalizeMorbiUrl = (url) => {
  if (!url || typeof url !== 'string') return MORBI_URL;
  const u = url.trim().toLowerCase();
  if (u.startsWith('http://') || u.startsWith('https://')) return url.trim();
  return `https://${url}`;
};

const baseUrl = normalizeMorbiUrl(MORBI_URL);

const THREAD_ID_MAX_LEN = 128;
const THREAD_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

function validateThreadId(raw) {
  if (!raw || typeof raw !== 'string') return 'default';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > THREAD_ID_MAX_LEN) return null;
  if (!THREAD_ID_PATTERN.test(trimmed)) return null;
  return trimmed;
}

/**
 * GET /api/morbi/wallet
 * Get current user's Morbi credit status
 */
router.get('/wallet', verifyAuth, async (req, res) => {
  try {
    const wallet = await morbiCreditService.getOrCreateWallet(req.user._id);
    const status = await morbiCreditService.getWalletStatus(wallet);
    res.json({ success: true, data: status });
  } catch (error) {
    logger.error('Error fetching Morbi wallet', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/morbi/plans
 * Get plan limits and pricing
 */
router.get('/plans', async (req, res) => {
  res.json({
    success: true,
    data: {
      limits: MORBI_PLAN_LIMITS,
      plans: [
        { 
          id: 'free', 
          name: 'Free', 
          price: 0, 
          tokensPerHour: 35000,
          tokensPerDay: 840000, 
          tokensPerMonth: null,
          description: '35K tokens/hour (resets every 60 min), max 840K/day'
        },
        { 
          id: 'pro', 
          name: 'Pro', 
          price: 19, 
          tokensPerHour: null,
          tokensPerDay: null, 
          tokensPerMonth: 25000000, 
          priceId: MORBI_STRIPE_PRICES.pro,
          description: '25M tokens/month (~50K messages)'
        },
        { 
          id: 'max', 
          name: 'Max', 
          price: 199, 
          tokensPerHour: null,
          tokensPerDay: null, 
          tokensPerMonth: 100000000, 
          priceId: MORBI_STRIPE_PRICES.max,
          description: '100M tokens/month (~200K messages)'
        }
      ]
    }
  });
});

/**
 * GET /api/morbi/models
 * Proxy models list from Morbi
 */
router.get('/models', verifyAuth, async (req, res) => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), MORBI_FETCH_TIMEOUT_MS);
    try {
      const resp = await fetch(`${baseUrl}/v1/models`, {
        cache: 'no-store',
        signal: controller.signal
      });
      if (!resp.ok) {
        throw new Error(`Morbi models: ${resp.status}`);
      }
      const data = await resp.json();
      res.json(data);
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    const isTimeout = error.name === 'AbortError';
    logger.error('Error fetching Morbi models', { error: error.message, timeout: isTimeout });
    res.status(isTimeout ? 504 : 502).json({ error: isTimeout ? 'Morbi API timed out' : 'Failed to fetch models' });
  }
});

/**
 * GET /api/morbi/memory?threadId=xxx
 * Get conversation history for a specific thread (defaults to 'default')
 */
router.get('/memory', verifyAuth, async (req, res) => {
  try {
    const threadId = validateThreadId(req.query.threadId);
    if (!threadId) return res.status(400).json({ error: 'Invalid threadId' });
    let memory = await MorbiMemory.findOne({ userId: req.user._id, threadId });
    if (!memory) {
      memory = { messages: [], threadId, title: '' };
    }
    res.json({
      success: true,
      data: {
        threadId: memory.threadId,
        title: memory.title || '',
        messages: memory.messages || []
      }
    });
  } catch (error) {
    logger.error('Error fetching Morbi memory', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/morbi/threads
 * List all threads for the current user, ordered by most recently updated
 */
router.get('/threads', verifyAuth, async (req, res) => {
  try {
    const threads = await MorbiMemory.aggregate([
      { $match: { userId: req.user._id } },
      { $sort: { updatedAt: -1 } },
      { $project: { threadId: 1, title: 1, updatedAt: 1, createdAt: 1, messageCount: { $size: '$messages' } } }
    ]);

    res.json({
      success: true,
      data: threads.map((t) => ({
        id: t.threadId,
        title: t.title || '',
        messageCount: t.messageCount || 0,
        updatedAt: t.updatedAt,
        createdAt: t.createdAt
      }))
    });
  } catch (error) {
    logger.error('Error listing Morbi threads', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/morbi/threads
 * Create a new conversation thread
 */
router.post('/threads', verifyAuth, async (req, res) => {
  try {
    const count = await MorbiMemory.countDocuments({ userId: req.user._id });
    if (count >= MAX_THREADS_PER_USER) {
      return res.status(400).json({
        error: `Thread limit reached (${MAX_THREADS_PER_USER}). Delete old threads to create new ones.`
      });
    }

    const threadId = crypto.randomUUID();
    const rawTitle = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const title = rawTitle.slice(0, THREAD_TITLE_MAX_LEN);

    // Use findOneAndUpdate with upsert to avoid duplicate key errors
    const memory = await MorbiMemory.findOneAndUpdate(
      { userId: req.user._id, threadId },
      { 
        $setOnInsert: {
          userId: req.user._id,
          threadId,
          messages: []
        },
        $set: { title } // Always update title, whether inserting or updating
      },
      { 
        upsert: true, 
        new: true,
        runValidators: true
      }
    );

    res.json({
      success: true,
      data: {
        id: memory.threadId,
        title: memory.title,
        messageCount: 0,
        updatedAt: memory.updatedAt,
        createdAt: memory.createdAt
      }
    });
  } catch (error) {
    logger.error('Error creating Morbi thread', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/morbi/threads/:threadId
 * Delete a conversation thread and its memory
 */
router.delete('/threads/:threadId', verifyAuth, async (req, res) => {
  try {
    const threadId = validateThreadId(req.params.threadId);
    if (!threadId) return res.status(400).json({ error: 'Invalid threadId' });
    const result = await MorbiMemory.deleteOne({ userId: req.user._id, threadId });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    res.json({ success: true });
  } catch (error) {
    logger.error('Error deleting Morbi thread', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/morbi/checkout
 * Create Stripe checkout session for Pro or Max subscription
 */
router.post('/checkout', verifyAuth, async (req, res) => {
  try {
    const { plan, successUrl, cancelUrl } = req.body;
    if (!plan || !['pro', 'max'].includes(plan)) {
      return res.status(400).json({ error: 'Invalid plan. Use "pro" or "max".' });
    }
    if (!stripeService.stripe) {
      return res.status(503).json({ error: 'Stripe not configured' });
    }

    const amount = plan === 'pro' ? 1900 : 19900;
    const fallbackOrigin = process.env.CLIENT_URL || 'https://heir.es';

    const session = await stripeService.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: req.user?.email,
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `Morbi ${plan.charAt(0).toUpperCase() + plan.slice(1)}`,
            description: plan === 'pro'
              ? '25,000,000 tokens/month for Morbi chat (~50K messages)'
              : '100,000,000 tokens/month for Morbi chat (~200K messages)',
            metadata: { morbi_plan: plan }
          },
          unit_amount: amount,
          recurring: { interval: 'month' }
        },
        quantity: 1
      }],
      subscription_data: {
        metadata: {
          userId: req.user._id.toString(),
          morbi_plan: plan,
          product: 'morbi_subscription'
        }
      },
      metadata: {
        userId: req.user._id.toString(),
        morbi_plan: plan,
        product: 'morbi_subscription'
      },
      success_url: successUrl || `${fallbackOrigin}/morbi?checkout=success`,
      cancel_url: cancelUrl || `${fallbackOrigin}/morbi?checkout=cancelled`
    });

    res.json({ success: true, data: { checkoutUrl: session.url, sessionId: session.id } });
  } catch (error) {
    logger.error('Morbi checkout error', { error: error.message, userId: req.user?._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/morbi/credit-packs
 * List available one-time credit packs
 */
router.get('/credit-packs', async (req, res) => {
  const packs = Object.values(MORBI_CREDIT_PACKS).map(p => ({
    id: p.id,
    name: p.name,
    tokens: p.tokens,
    priceUSD: p.priceUSD,
    description: p.description,
    savings: p.savings || null,
    popular: p.popular || false
  }));
  res.json({ success: true, data: packs });
});

/**
 * POST /api/morbi/credits/checkout
 * Create Stripe Checkout Session for a one-time credit pack purchase
 */
router.post('/credits/checkout', verifyAuth, async (req, res) => {
  const { packType, successUrl, cancelUrl } = req.body;
  if (!packType || !MORBI_CREDIT_PACKS[packType]) {
    return res.status(400).json({ error: `Invalid pack type. Options: ${Object.keys(MORBI_CREDIT_PACKS).join(', ')}` });
  }
  if (!stripeService.stripe) {
    return res.status(503).json({ error: 'Stripe not configured' });
  }

  const wallet = await morbiCreditService.getOrCreateWallet(req.user._id);
  const result = await morbiCreditService.createCreditCheckoutSession({
    wallet,
    user: req.user,
    packType,
    successUrl,
    cancelUrl
  });
  res.json({ success: true, data: result });
});

/**
 * POST /api/morbi/portal
 * Create Stripe Customer Portal session for subscription management
 */
router.post('/portal', verifyAuth, async (req, res) => {
  if (!stripeService.stripe) {
    return res.status(503).json({ error: 'Stripe not configured' });
  }

  const wallet = await morbiCreditService.getOrCreateWallet(req.user._id);
  if (!wallet.stripeCustomerId) {
    return res.status(400).json({ error: 'No active subscription found. Subscribe first to manage billing.' });
  }

  const { returnUrl } = req.body;
  const result = await morbiCreditService.createPortalSession(wallet, returnUrl);
  res.json({ success: true, data: result });
});

/**
 * GET /api/morbi/usage
 * Get token usage history and daily aggregates for the current user
 */
router.get('/usage', verifyAuth, async (req, res) => {
  try {
    const wallet = await morbiCreditService.getOrCreateWallet(req.user._id);
    const status = await morbiCreditService.getWalletStatus(wallet);

    const limit = Number(req.query.limit) || 50;
    const offset = Number(req.query.offset) || 0;

    const transactions = await MorbiTransaction.find({ walletId: wallet._id })
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(Math.min(limit, 200))
      .lean();

    const totalTransactions = await MorbiTransaction.countDocuments({ walletId: wallet._id });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyAgg = await MorbiTransaction.aggregate([
      {
        $match: {
          walletId: wallet._id,
          type: 'usage',
          createdAt: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalTokens: { $sum: '$tokens' },
          requestCount: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const tokensLast7d = await MorbiTransaction.aggregate([
      {
        $match: {
          walletId: wallet._id,
          type: 'usage',
          createdAt: { $gte: sevenDaysAgo }
        }
      },
      { $group: { _id: null, total: { $sum: '$tokens' }, count: { $sum: 1 } } }
    ]);

    const tokensAll = await MorbiTransaction.aggregate([
      {
        $match: { walletId: wallet._id, type: 'usage' }
      },
      { $group: { _id: null, total: { $sum: '$tokens' }, count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      data: {
        wallet: status,
        summary: {
          totalTokensUsed: tokensAll[0]?.total || 0,
          totalRequests: tokensAll[0]?.count || 0,
          last7dTokens: tokensLast7d[0]?.total || 0,
          last7dRequests: tokensLast7d[0]?.count || 0,
          tokensUsedToday: wallet.tokensUsedToday,
          tokensUsedThisMonth: wallet.tokensUsedThisMonth
        },
        dailyUsage: dailyAgg.map(d => ({
          date: d._id,
          tokens: d.totalTokens,
          requests: d.requestCount
        })),
        transactions: transactions.map(t => ({
          id: t._id,
          type: t.type,
          tokens: t.tokens,
          tokensRemaining: t.tokensRemaining,
          plan: t.plan,
          description: t.description,
          createdAt: t.createdAt
        })),
        pagination: {
          total: totalTransactions,
          limit,
          offset,
          hasMore: offset + limit < totalTransactions
        }
      }
    });
  } catch (error) {
    logger.error('Error fetching Morbi usage', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: error.message });
  }
});

const MAX_TOOL_ITERATIONS = 5;

/**
 * POST /api/morbi/chat
 * Send message, proxy to Morbi, execute HEIR tools when requested, persist memory, deduct tokens.
 * Accepts optional threadId in body (defaults to 'default').
 */
router.post('/chat', verifyAuth, async (req, res) => {
  try {
    let { model, messages: clientMessages, max_tokens = 4096, temperature = 0.7, threadId: rawThreadId } = req.body;
    const threadId = validateThreadId(rawThreadId);
    if (!threadId) return res.status(400).json({ error: 'Invalid threadId' });

    if (!clientMessages || !Array.isArray(clientMessages) || clientMessages.length === 0) {
      return res.status(400).json({ error: 'messages array required' });
    }

    max_tokens = Math.min(8192, Math.max(1, Number(max_tokens) || 4096));
    const parsedTemperature = Number(temperature);
    temperature = Math.min(2, Math.max(0, Number.isFinite(parsedTemperature) ? parsedTemperature : 0.7));

    if (clientMessages.some((m) => !m || typeof m.role !== 'string' || m.content === undefined)) {
      return res.status(400).json({ error: 'Each message must have role and content' });
    }

    const wallet = await morbiCreditService.getOrCreateWallet(req.user._id);
    const walletStatus = await morbiCreditService.getWalletStatus(wallet);
    const estimatedTokens = Math.min(MAX_ESTIMATED_TOKENS, max_tokens, walletStatus.totalAvailable || 0);
    const preCheck = await morbiCreditService.canConsumeTokens(wallet, estimatedTokens || 1);
    if (!preCheck.allowed) {
      return res.status(429).json({
        error: preCheck.reason === 'daily_limit_exceeded'
          ? 'Daily token limit reached. Resets at midnight UTC.'
          : 'Monthly token limit reached. Resets on next billing cycle.',
        code: 'MORBI_THROTTLED',
        throttled: true,
        tokensRemaining: preCheck.tokensRemaining,
        nextReset: preCheck.nextReset
      });
    }

    // Use findOneAndUpdate with upsert to handle race conditions and duplicate key errors
    let memory = await MorbiMemory.findOneAndUpdate(
      { userId: req.user._id, threadId },
      { 
        $setOnInsert: { 
          userId: req.user._id, 
          threadId, 
          messages: [],
          title: ''
        }
      },
      { 
        upsert: true, 
        new: true,
        runValidators: true
      }
    );

    const memoryMessages = memory.getMessagesForApi();
    const allMessages = [
      { role: 'system', content: MORBI_SYSTEM_PROMPT },
      ...memoryMessages,
      ...clientMessages
    ];

    const tools = morbiToolExecutor.getToolDefinitions();
    const toolsUsed = [];
    let totalTokens = 0;
    let assistantContent = '';
    let useTools = true;

    for (let iter = 0; iter < MAX_TOOL_ITERATIONS; iter++) {
      const morbiRequest = {
        model: model || 'default',
        messages: allMessages.map((m) => {
          const msg = { role: m.role, content: m.content };
          if (m.tool_calls) msg.tool_calls = m.tool_calls;
          if (m.tool_call_id) msg.tool_call_id = m.tool_call_id;
          if (m.name) msg.name = m.name;
          return msg;
        }),
        max_tokens,
        temperature
      };

      if (useTools && iter === 0) {
        morbiRequest.tools = tools;
        morbiRequest.tool_choice = 'auto';
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), MORBI_FETCH_TIMEOUT_MS);
      let morbiResp;
      try {
        morbiResp = await fetch(`${baseUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(morbiRequest),
          signal: controller.signal
        });
      } catch (fetchErr) {
        clearTimeout(timeout);
        if (fetchErr.name === 'AbortError') {
          logger.error('Morbi API timed out', { timeoutMs: MORBI_FETCH_TIMEOUT_MS });
          return res.status(504).json({ error: 'Morbi API timed out' });
        }
        throw fetchErr;
      }
      clearTimeout(timeout);

      if (!morbiResp.ok) {
        const errText = await morbiResp.text();
        if (useTools && morbiResp.status === 400 && iter === 0) {
          logger.info('Morbi API does not support tools, retrying without');
          useTools = false;
          continue;
        }
        logger.error('Morbi API error', { status: morbiResp.status, body: errText.slice(0, 200) });
        return res.status(morbiResp.status).json({
          error: `Morbi API error: ${morbiResp.status}`,
          details: errText.slice(0, 200)
        });
      }

      const morbiData = await morbiResp.json();
      const msg = morbiData?.choices?.[0]?.message;
      const usage = morbiData?.usage || {};
      const iterTokens = Math.max(0, Number(usage.total_tokens) || ((usage.prompt_tokens ?? 0) + (usage.completion_tokens ?? 0)) || 0);
      totalTokens += iterTokens;

      const toolCalls = msg?.tool_calls;
      if (toolCalls && Array.isArray(toolCalls) && toolCalls.length > 0) {
        allMessages.push({
          role: 'assistant',
          content: msg.content || null,
          tool_calls: toolCalls
        });

        for (const tc of toolCalls) {
          const fn = tc.function || tc;
          const name = fn.name;
          const args = fn.arguments || '{}';
          toolsUsed.push(name);
          const result = await morbiToolExecutor.executeMorbiTool(name, args, req.user);
          allMessages.push({
            role: 'tool',
            tool_call_id: tc.id || `call_${name}_${Date.now()}`,
            content: result
          });
        }
        continue;
      }

      assistantContent = msg?.content ?? '';
      break;
    }

    if (totalTokens > 0) {
      try {
        await morbiCreditService.consumeTokens(wallet, totalTokens);
      } catch (consumeErr) {
        if (consumeErr.code === 'MORBI_THROTTLED') {
          return res.status(429).json({
            error: consumeErr.message,
            code: 'MORBI_THROTTLED',
            throttled: true,
            tokensRemaining: consumeErr.tokensRemaining,
            nextReset: consumeErr.nextReset
          });
        }
        throw consumeErr;
      }
    }

    const userMsg = clientMessages[clientMessages.length - 1];
    const userContentForStorage = userMsg?.content;

    const isFirstMessage = memory.messages.length === 0;
    await memory.appendMessages([
      { role: 'user', content: userContentForStorage },
      { role: 'assistant', content: assistantContent }
    ]);

    if (isFirstMessage && !memory.title) {
      const rawText = typeof userContentForStorage === 'string'
        ? userContentForStorage
        : Array.isArray(userContentForStorage)
          ? (userContentForStorage.find((p) => p.type === 'text')?.text || '')
          : '';
      if (rawText) {
        memory.title = rawText.slice(0, THREAD_TITLE_MAX_LEN).trim();
        await memory.save();
      }
    }

    const status = await morbiCreditService.getWalletStatus(wallet);

    const responseData = {
      content: assistantContent,
      threadId: memory.threadId,
      usage: { total_tokens: totalTokens },
      credits: {
        tokensRemaining: status.tokensRemaining,
        bonusTokens: status.bonusTokens,
        totalAvailable: status.totalAvailable,
        throttled: status.throttled,
        nextReset: status.nextReset
      }
    };
    if (toolsUsed.length > 0) {
      responseData.toolsUsed = [...new Set(toolsUsed)];
    }

    res.json({
      success: true,
      data: responseData
    });
  } catch (error) {
    logger.error('Morbi chat error', { error: error.message, userId: req.user?._id });
    res.status(500).json({
      success: false,
      error: error.message || 'Chat request failed'
    });
  }
});

export default router;
