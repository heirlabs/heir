import stripeService from './stripeService.js';
import SwarmWallet from '../models/SwarmWallet.js';
import SwarmTransaction from '../models/SwarmTransaction.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('SwarmCredits');

/**
 * TEST MODE - Set to true to make everything free for testing
 */
const TEST_MODE = process.env.SWARM_TEST_MODE !== 'false'; // Default to true for testing

/**
 * Swarm Credit Packs
 * 
 * Pricing designed with ~3x margin over LLM API costs:
 * - Actual LLM cost per message: ~$0.02-0.03
 * - Our price per credit: $0.10
 * - Margin: ~230-400%
 */
export const SWARM_CREDIT_PACKS = {
  STARTER: {
    id: 'STARTER',
    name: 'Starter Pack',
    priceUSD: 9.99,
    credits: 100,
    validityDays: 90,
    description: 'Great for exploring the swarm (~10 sessions)'
  },
  STANDARD: {
    id: 'STANDARD',
    name: 'Standard Pack',
    priceUSD: 29.99,
    credits: 350,
    validityDays: 180,
    description: 'Best value for regular use (~35 sessions)',
    popular: true
  },
  PRO: {
    id: 'PRO',
    name: 'Pro Pack',
    priceUSD: 79.99,
    credits: 1000,
    validityDays: 365,
    description: 'Power user pack (~100 sessions)'
  },
  UNLIMITED_MONTHLY: {
    id: 'UNLIMITED_MONTHLY',
    name: 'Unlimited Monthly',
    priceUSD: 199.99,
    credits: -1, // Unlimited
    validityDays: 30,
    description: 'Unlimited swarm access for advisors & professionals',
    subscription: true
  }
};

/**
 * Free tier allowance for new users
 */
const FREE_TIER_CREDITS = 10; // Enough for ~1 session to try the swarm

/**
 * Operation costs in credits
 * 
 * Cost rationale:
 * - LLM API call costs ~$0.02-0.03
 * - 1 credit = $0.10
 * - We charge 1-5 credits per operation for healthy margins
 */
export const OPERATION_COSTS = {
  // Chat operations
  swarm_message: { 
    cost: 1, 
    description: 'Single message to/from an agent',
    actualCostUSD: 0.03 // ~$0.02-0.04 LLM cost
  },
  swarm_delegation: { 
    cost: 2, 
    description: 'Lead advisor delegating to specialist',
    actualCostUSD: 0.06 // Involves routing + specialist response
  },
  
  // Complex operations
  contract_generate: { 
    cost: 5, 
    description: 'Generate inheritance contract code',
    actualCostUSD: 0.15 // Multiple LLM calls + computation
  },
  legal_document: { 
    cost: 5, 
    description: 'Generate legal document',
    actualCostUSD: 0.12 // LLM + template processing
  },
  distribution_calculate: { 
    cost: 2, 
    description: 'Calculate inheritance distribution',
    actualCostUSD: 0.05 // Computation + LLM explanation
  },
  
  // Lightweight operations
  jurisdiction_lookup: { 
    cost: 0.1, 
    description: 'Look up jurisdiction rules',
    actualCostUSD: 0.001 // Database query only
  },
  advisor_match: { 
    cost: 0.5, 
    description: 'Match with human advisors',
    actualCostUSD: 0.02 // Database query + scoring
  },
  
  // Bundled session (discounted vs individual messages)
  swarm_session: {
    cost: 10,
    description: 'Complete multi-agent planning session',
    actualCostUSD: 0.25, // ~8-10 messages typical
    perSession: true
  }
};

class SwarmCreditService {
  /**
   * Get or create a wallet for a user
   */
  async getOrCreateWallet(userId) {
    let wallet = await SwarmWallet.findOne({ userId });

    if (!wallet) {
      wallet = await SwarmWallet.create({
        userId,
        balance: 0
      });
      
      // Grant free tier credits
      await this.grantFreeCredits(wallet);
    }

    return wallet;
  }

  /**
   * Grant free tier credits to new users
   */
  async grantFreeCredits(wallet) {
    if (wallet.freeTierUsed) {
      return wallet;
    }

    // TEST MODE - Grant 9999 credits
    const creditsToGrant = TEST_MODE ? 9999 : FREE_TIER_CREDITS;

    wallet.balance += creditsToGrant;
    wallet.freeTierUsed = true;
    await wallet.save();

    await SwarmTransaction.create({
      walletId: wallet._id,
      type: 'bonus',
      amount: creditsToGrant,
      balanceAfter: wallet.balance,
      description: TEST_MODE 
        ? 'TEST MODE - Unlimited free credits!' 
        : 'Welcome bonus - try the wealth advisor swarm!'
    });

    logger.info('Free swarm credits granted', { 
      walletId: wallet._id.toString(), 
      credits: creditsToGrant,
      testMode: TEST_MODE
    });

    return wallet;
  }

  /**
   * Check if user can perform an operation
   */
  async canPerformOperation(wallet, operation, params = {}) {
    const opConfig = OPERATION_COSTS[operation];
    if (!opConfig) {
      throw new Error(`Unknown swarm operation: ${operation}`);
    }

    // TEST MODE - Everything is free
    if (TEST_MODE) {
      logger.debug('TEST MODE: Operation allowed for free', { operation });
      return { 
        allowed: true, 
        requiredCredits: 0, 
        currentBalance: wallet.balance,
        unlimited: true,
        testMode: true
      };
    }

    // Calculate required credits
    let requiredCredits = opConfig.cost;
    
    // Some operations may have variable costs
    if (params.messageCount && operation === 'swarm_message') {
      requiredCredits = opConfig.cost * params.messageCount;
    }

    // Unlimited subscription users always allowed
    if (wallet.subscription?.active && wallet.balance === -1) {
      return { 
        allowed: true, 
        requiredCredits: 0, 
        currentBalance: -1,
        unlimited: true
      };
    }

    // Check balance
    return {
      allowed: wallet.balance >= requiredCredits,
      requiredCredits,
      currentBalance: wallet.balance,
      shortfall: Math.max(0, requiredCredits - wallet.balance)
    };
  }

  /**
   * Deduct credits for an operation
   */
  async deductCredits(wallet, operation, params = {}) {
    const check = await this.canPerformOperation(wallet, operation, params);

    if (!check.allowed) {
      const error = new Error(`Insufficient swarm credits. Need ${check.requiredCredits}, have ${check.currentBalance}.`);
      error.code = 'INSUFFICIENT_CREDITS';
      error.shortfall = check.shortfall;
      error.requiredCredits = check.requiredCredits;
      throw error;
    }

    // Skip deduction for unlimited users (but still track usage)
    if (!check.unlimited && check.requiredCredits > 0) {
      wallet.balance = Number((wallet.balance - check.requiredCredits).toFixed(2));
      await wallet.save();
    }

    // Update usage stats
    await this.updateUsageStats(wallet, operation);

    // Record transaction
    await SwarmTransaction.create({
      walletId: wallet._id,
      type: 'usage',
      amount: check.unlimited ? 0 : -check.requiredCredits,
      balanceAfter: wallet.balance,
      usage: {
        operation,
        agentId: params.agentId,
        agentName: params.agentName,
        sessionId: params.sessionId,
        details: params.details
      },
      description: `Swarm: ${OPERATION_COSTS[operation].description}`
    });

    logger.debug('Swarm credits deducted', {
      walletId: wallet._id.toString(),
      operation,
      credits: check.requiredCredits,
      newBalance: wallet.balance
    });

    return { 
      success: true, 
      creditsUsed: check.requiredCredits,
      newBalance: wallet.balance 
    };
  }

  /**
   * Update usage statistics
   */
  async updateUsageStats(wallet, operation) {
    wallet.usage.lastActivityAt = new Date();

    switch (operation) {
      case 'swarm_message':
      case 'swarm_delegation':
        wallet.usage.totalMessages += 1;
        break;
      case 'swarm_session':
        wallet.usage.totalSessions += 1;
        break;
      case 'contract_generate':
        wallet.usage.totalContractsGenerated += 1;
        break;
      case 'legal_document':
        wallet.usage.totalDocumentsGenerated += 1;
        break;
      case 'distribution_calculate':
        wallet.usage.totalDistributions += 1;
        break;
    }

    await wallet.save();
  }

  /**
   * Create a Stripe checkout session for credit purchase
   */
  async createCheckoutSession({ wallet, user, packType, successUrl, cancelUrl }) {
    const pack = SWARM_CREDIT_PACKS[packType];
    if (!pack) {
      throw new Error('Invalid swarm credit pack');
    }

    if (!stripeService.stripe) {
      throw new Error('Stripe not configured');
    }

    const sessionConfig = {
      mode: pack.subscription ? 'subscription' : 'payment',
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `HEIR Swarm - ${pack.name}`,
              description: pack.description,
              metadata: {
                packType: pack.id,
                credits: pack.credits.toString()
              }
            },
            unit_amount: Math.round(pack.priceUSD * 100),
            ...(pack.subscription && { recurring: { interval: 'month' } })
          },
          quantity: 1
        }
      ],
      metadata: {
        walletId: wallet._id.toString(),
        packType: pack.id,
        product: 'swarm_credits',
        userId: user._id.toString()
      },
      success_url: successUrl,
      cancel_url: cancelUrl
    };

    const session = await stripeService.stripe.checkout.sessions.create(sessionConfig);

    return { checkoutUrl: session.url, sessionId: session.id };
  }

  /**
   * Apply a credit purchase to wallet
   */
  async applyPurchase({ walletId, packType, stripePaymentIntentId, stripePriceId }) {
    const wallet = await SwarmWallet.findById(walletId);
    if (!wallet) {
      throw new Error('Swarm wallet not found');
    }

    const pack = SWARM_CREDIT_PACKS[packType];
    if (!pack) {
      throw new Error('Invalid swarm credit pack');
    }

    // Handle unlimited subscription
    if (pack.credits === -1) {
      wallet.balance = -1;
      wallet.subscription = {
        active: true,
        plan: 'monthly',
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      };
    } else {
      // Add credits
      if (wallet.balance === -1) {
        // Was unlimited, now adding credits
        wallet.balance = pack.credits;
      } else {
        wallet.balance = Number((wallet.balance + pack.credits).toFixed(2));
      }

      // Track expiration
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + pack.validityDays);
      wallet.expirations.push({
        creditType: 'swarm',
        amount: pack.credits,
        expiresAt
      });
    }

    await wallet.save();

    // Record transaction
    await SwarmTransaction.create({
      walletId: wallet._id,
      type: pack.subscription ? 'subscription' : 'purchase',
      amount: pack.credits,
      balanceAfter: wallet.balance,
      purchase: {
        packType: pack.id,
        priceUSD: pack.priceUSD,
        stripePaymentIntentId,
        stripePriceId
      },
      description: `Purchased ${pack.name}`
    });

    logger.info('Swarm credits purchased', {
      walletId: wallet._id.toString(),
      packType,
      credits: pack.credits,
      priceUSD: pack.priceUSD
    });

    return wallet;
  }

  /**
   * Get wallet status with usage analytics
   */
  async getWalletStatus(wallet) {
    // Find next expiring credits
    const nextExpiration = wallet.expirations
      ?.filter(item => item.expiresAt > new Date())
      .sort((a, b) => a.expiresAt - b.expiresAt)[0];

    // Calculate credits per dollar for current balance
    const creditsPerDollar = wallet.balance > 0 && wallet.balance !== -1
      ? (wallet.balance / 10).toFixed(1) // 10 credits per dollar base
      : null;

    return {
      balance: TEST_MODE ? 9999 : wallet.balance,
      unlimited: TEST_MODE || wallet.balance === -1,
      testMode: TEST_MODE,
      subscription: wallet.subscription?.active ? {
        plan: wallet.subscription.plan,
        currentPeriodEnd: wallet.subscription.currentPeriodEnd,
        cancelAtPeriodEnd: wallet.subscription.cancelAtPeriodEnd
      } : null,
      usage: wallet.usage,
      autoReload: wallet.autoReload,
      nextExpiration: nextExpiration ? {
        amount: nextExpiration.amount,
        expiresAt: nextExpiration.expiresAt
      } : null,
      freeTierUsed: wallet.freeTierUsed,
      estimatedSessionsRemaining: TEST_MODE 
        ? 'unlimited' 
        : (wallet.balance === -1 
          ? 'unlimited' 
          : Math.floor(wallet.balance / OPERATION_COSTS.swarm_session.cost))
    };
  }

  /**
   * Get transaction history for a wallet
   */
  async getTransactionHistory(walletId, options = {}) {
    const { limit = 20, type, operation } = options;

    const query = { walletId };
    if (type) query.type = type;
    if (operation) query['usage.operation'] = operation;

    const transactions = await SwarmTransaction.find(query)
      .sort({ createdAt: -1 })
      .limit(limit);

    return transactions;
  }

  /**
   * Get pricing information for display
   */
  getPricingInfo() {
    return {
      packs: Object.values(SWARM_CREDIT_PACKS).map(pack => ({
        id: pack.id,
        name: pack.name,
        priceUSD: pack.priceUSD,
        credits: pack.credits,
        validityDays: pack.validityDays,
        description: pack.description,
        popular: pack.popular || false,
        subscription: pack.subscription || false,
        effectivePricePerCredit: pack.credits > 0 
          ? Number((pack.priceUSD / pack.credits).toFixed(3))
          : 0
      })),
      operations: Object.entries(OPERATION_COSTS).map(([key, config]) => ({
        operation: key,
        cost: config.cost,
        description: config.description,
        estimatedUSDCost: Number((config.cost * 0.10).toFixed(2))
      })),
      freeTierCredits: FREE_TIER_CREDITS
    };
  }

  /**
   * Check and process auto-reload if needed
   */
  async processAutoReload(wallet, user) {
    if (!wallet.autoReload.enabled) {
      return { triggered: false, reason: 'disabled' };
    }

    if (wallet.balance === -1) {
      return { triggered: false, reason: 'unlimited' };
    }

    if (wallet.balance > wallet.autoReload.threshold) {
      return { triggered: false, reason: 'above_threshold' };
    }

    // Check monthly spend limit
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    if (wallet.autoReload.monthlyResetAt < monthStart) {
      wallet.autoReload.spentThisMonth = 0;
      wallet.autoReload.monthlyResetAt = monthStart;
    }

    const pack = SWARM_CREDIT_PACKS[wallet.autoReload.packType];
    if (!pack) {
      return { triggered: false, reason: 'invalid_pack' };
    }

    if (wallet.autoReload.spentThisMonth + pack.priceUSD > wallet.autoReload.maxMonthlySpend) {
      return { triggered: false, reason: 'monthly_limit_reached' };
    }

    // Trigger auto-reload checkout
    logger.info('Auto-reload triggered', {
      walletId: wallet._id.toString(),
      packType: wallet.autoReload.packType,
      currentBalance: wallet.balance
    });

    return {
      triggered: true,
      packType: wallet.autoReload.packType,
      packPrice: pack.priceUSD
    };
  }
}

export default new SwarmCreditService();
