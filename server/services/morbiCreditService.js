import MorbiWallet from '../models/MorbiWallet.js';
import MorbiTransaction from '../models/MorbiTransaction.js';
import stripeService from './stripeService.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('MorbiCredits');

/**
 * Token limits per plan
 * Free tier: Hourly refresh with 35,000 tokens (35 mins aggressive usage)
 * Pro/Max: Monthly limits scaled for heavy usage
 */
export const MORBI_PLAN_LIMITS = {
  free: {
    tokensPerHour: 35_000,  // ~70 messages per hour
    tokensPerDay: 840_000,  // 24 hours × 35,000 (capped daily limit)
    tokensPerMonth: null
  },
  pro: {
    tokensPerHour: null,
    tokensPerDay: null,
    tokensPerMonth: 25_000_000  // ~50K messages/month
  },
  max: {
    tokensPerHour: null,
    tokensPerDay: null,
    tokensPerMonth: 100_000_000  // ~200K messages/month
  }
};

/**
 * Stripe price IDs for Morbi subscriptions (set via env or Stripe dashboard)
 */
export const MORBI_STRIPE_PRICES = {
  pro: process.env.STRIPE_MORBI_PRO_PRICE_ID || null,
  max: process.env.STRIPE_MORBI_MAX_PRICE_ID || null
};

if (process.env.NODE_ENV === 'production') {
  if (!MORBI_STRIPE_PRICES.pro || !MORBI_STRIPE_PRICES.max) {
    logger.warn('Morbi Stripe price IDs not configured — paid subscriptions will not work', {
      pro: !!MORBI_STRIPE_PRICES.pro,
      max: !!MORBI_STRIPE_PRICES.max
    });
  }
}

/**
 * One-time credit packs (now grant Max subscription for 1 month)
 */
export const MORBI_CREDIT_PACKS = {
  STARTER: {
    id: 'STARTER',
    name: 'Starter Pack',
    tokens: 10_000,
    priceUSD: 5,
    priceCents: 500,
    description: 'Max plan access for 1 month (1M tokens)'
  },
  STANDARD: {
    id: 'STANDARD',
    name: 'Standard Pack',
    tokens: 50_000,
    priceUSD: 15,
    priceCents: 1500,
    description: 'Max plan access for 1 month (1M tokens)',
    savings: '92% savings vs Max subscription'
  },
  PRO: {
    id: 'PRO',
    name: 'Pro Pack',
    tokens: 200_000,
    priceUSD: 39,
    priceCents: 3900,
    description: 'Max plan access for 1 month (1M tokens)',
    savings: '80% savings vs Max subscription',
    popular: true
  },
  MEGA: {
    id: 'MEGA',
    name: 'Mega Pack',
    tokens: 750_000,
    priceUSD: 99,
    priceCents: 9900,
    description: 'Max plan access for 1 month (1M tokens)',
    savings: '50% savings vs Max subscription'
  }
};

class MorbiCreditService {
  /**
   * Get or create wallet for user
   */
  async getOrCreateWallet(userId) {
    let wallet = await MorbiWallet.findOne({ userId });
    if (!wallet) {
      wallet = await MorbiWallet.create({
        userId,
        plan: 'free'
      });
      logger.info('Morbi wallet created', { userId: userId.toString() });
    }
    return wallet;
  }

  /**
   * Reset hourly usage if new hour (Free tier)
   */
  async checkAndResetHourly(wallet) {
    if (wallet.plan !== 'free') return wallet;

    const now = new Date();
    const lastReset = new Date(wallet.lastHourReset || wallet.lastDayReset);
    const currentHour = Math.floor(now.getTime() / (1000 * 60 * 60));
    const lastResetHour = Math.floor(lastReset.getTime() / (1000 * 60 * 60));
    
    if (currentHour !== lastResetHour) {
      wallet.tokensUsedThisHour = 0;
      wallet.lastHourReset = now;
      await wallet.save();

      await MorbiTransaction.create({
        walletId: wallet._id,
        type: 'reset_hourly',
        tokens: 0,
        plan: 'free',
        description: 'Hourly token reset'
      });
      logger.debug('Morbi hourly reset', { userId: wallet.userId.toString() });
    }
    return wallet;
  }

  /**
   * Reset daily usage if new day (Free tier)
   */
  async checkAndResetDaily(wallet) {
    if (wallet.plan !== 'free') return wallet;

    const now = new Date();
    const lastReset = new Date(wallet.lastDayReset);
    if (now.toDateString() !== lastReset.toDateString()) {
      wallet.tokensUsedToday = 0;
      wallet.lastDayReset = now;
      await wallet.save();

      await MorbiTransaction.create({
        walletId: wallet._id,
        type: 'reset_daily',
        tokens: 0,
        plan: 'free',
        description: 'Daily token reset'
      });
      logger.debug('Morbi daily reset', { userId: wallet.userId.toString() });
    }
    return wallet;
  }

  /**
   * Reset monthly usage if new period (Pro/Max)
   */
  async checkAndResetMonthly(wallet) {
    if (wallet.plan === 'free') return wallet;
    if (!wallet.currentPeriodEnd) return wallet;

    const now = new Date();
    if (now >= wallet.currentPeriodEnd) {
      wallet.tokensUsedThisMonth = 0;
      wallet.lastMonthReset = now;
      if (wallet.cancelAtPeriodEnd) {
        wallet.plan = 'free';
        wallet.stripeSubscriptionId = null;
        wallet.stripePriceId = null;
        wallet.currentPeriodEnd = null;
      } else {
        wallet.currentPeriodEnd = new Date(now);
        wallet.currentPeriodEnd.setMonth(wallet.currentPeriodEnd.getMonth() + 1);
      }
      await wallet.save();

      await MorbiTransaction.create({
        walletId: wallet._id,
        type: 'reset_monthly',
        tokens: 0,
        plan: wallet.plan,
        description: 'Monthly token reset'
      });
      logger.debug('Morbi monthly reset', { userId: wallet.userId.toString(), plan: wallet.plan });
    }
    return wallet;
  }

  /**
   * Check if user has unlimited credits
   */
  async hasUnlimitedCredits(wallet) {
    const unlimitedUsers = process.env.MORBI_UNLIMITED_USERS;
    if (!unlimitedUsers) return false;

    // Get user from wallet to check email/username
    const User = (await import('../models/User.js')).default;
    const user = await User.findById(wallet.userId).lean();
    if (!user) return false;

    // Check against comma-separated list of emails/usernames
    const allowedUsers = unlimitedUsers.split(',').map(u => u.trim().toLowerCase());
    const userEmail = user.email?.toLowerCase();
    const userUsername = user.username?.toLowerCase();
    
    return allowedUsers.includes(userEmail) || allowedUsers.includes(userUsername);
  }

  /**
   * Check if user can consume tokens.
   * Plan allowance is checked first; if exhausted, bonus tokens are considered.
   */
  async canConsumeTokens(wallet, tokens = 0) {
    // Check for unlimited credits first
    if (await this.hasUnlimitedCredits(wallet)) {
      return {
        allowed: true,
        throttled: false,
        tokensRemaining: 999999999, // Show large number for unlimited
        bonusTokens: 999999999,
        totalAvailable: 999999999,
        limit: 999999999,
        used: 0,
        nextReset: null,
        reason: null,
        unlimited: true
      };
    }

    wallet = await this.checkAndResetHourly(wallet);
    wallet = await this.checkAndResetDaily(wallet);
    wallet = await this.checkAndResetMonthly(wallet);

    const limits = MORBI_PLAN_LIMITS[wallet.plan];
    if (!limits) {
      const bonus = wallet.bonusTokens || 0;
      const allowed = bonus >= (Math.max(0, Number(tokens) || 0));
      return { allowed, throttled: !allowed, tokensRemaining: 0, bonusTokens: bonus, reason: allowed ? null : 'unknown_plan' };
    }

    const tokensToCheck = Math.max(0, Number(tokens) || 0);
    const bonus = wallet.bonusTokens || 0;

    if (wallet.plan === 'free') {
      const usedThisHour = wallet.tokensUsedThisHour || 0;
      const usedToday = wallet.tokensUsedToday || 0;
      const hourLimit = limits.tokensPerHour;
      const dayLimit = limits.tokensPerDay;
      
      // Check both hourly and daily limits
      const hourRemaining = Math.max(0, hourLimit - usedThisHour);
      const dayRemaining = Math.max(0, dayLimit - usedToday);
      const effectiveRemaining = Math.min(hourRemaining, dayRemaining);
      const totalRemaining = effectiveRemaining + bonus;
      
      const hourAllowed = usedThisHour + tokensToCheck <= hourLimit;
      const dayAllowed = usedToday + tokensToCheck <= dayLimit;
      const planAllowed = hourAllowed && dayAllowed;
      const allowed = planAllowed || totalRemaining >= tokensToCheck;
      
      let reason = null;
      let nextReset = null;
      if (!allowed) {
        if (!hourAllowed && hourRemaining === 0) {
          reason = 'hourly_limit_exceeded';
          nextReset = this._nextHourReset(wallet.lastHourReset || wallet.lastDayReset);
        } else if (!dayAllowed && dayRemaining === 0) {
          reason = 'daily_limit_exceeded';
          nextReset = this._nextDayReset(wallet.lastDayReset);
        } else {
          reason = 'limit_exceeded';
          nextReset = this._nextHourReset(wallet.lastHourReset || wallet.lastDayReset);
        }
      }
      
      return {
        allowed,
        throttled: !allowed,
        tokensRemaining: effectiveRemaining,
        bonusTokens: bonus,
        totalAvailable: totalRemaining,
        hourLimit,
        dayLimit,
        usedThisHour,
        usedToday,
        nextReset,
        reason
      };
    }

    if (wallet.plan === 'pro' || wallet.plan === 'max') {
      const used = wallet.tokensUsedThisMonth;
      const limit = limits.tokensPerMonth;
      const planRemaining = Math.max(0, limit - used);
      const totalRemaining = planRemaining + bonus;
      const planAllowed = used + tokensToCheck <= limit;
      const allowed = planAllowed || totalRemaining >= tokensToCheck;
      return {
        allowed,
        throttled: !allowed,
        tokensRemaining: planRemaining,
        bonusTokens: bonus,
        totalAvailable: totalRemaining,
        limit,
        used,
        nextReset: wallet.currentPeriodEnd,
        reason: allowed ? null : 'monthly_limit_exceeded'
      };
    }

    return { allowed: false, throttled: true, tokensRemaining: 0, bonusTokens: bonus, reason: 'unknown_plan' };
  }

  _nextHourReset(lastHourReset) {
    const d = new Date(lastHourReset);
    d.setHours(d.getHours() + 1);
    d.setMinutes(0);
    d.setSeconds(0);
    d.setMilliseconds(0);
    return d;
  }

  _nextDayReset(lastDayReset) {
    const d = new Date(lastDayReset);
    d.setDate(d.getDate() + 1);
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }

  /**
   * Consume tokens after successful Morbi call.
   * Deducts from plan allowance first; overflow is deducted from bonusTokens.
   */
  async consumeTokens(wallet, tokens) {
    const check = await this.canConsumeTokens(wallet, tokens);
    if (!check.allowed) {
      let message = '';
      if (wallet.plan === 'free') {
        if (check.reason === 'hourly_limit_exceeded') {
          const resetTime = check.nextReset ? new Date(check.nextReset).toLocaleTimeString() : 'next hour';
          message = `Hourly token limit reached (35,000 tokens). Resets at ${resetTime}.`;
        } else if (check.reason === 'daily_limit_exceeded') {
          message = `Daily token limit reached (840,000 tokens). Resets at midnight.`;
        } else {
          message = `Token limit reached. Resets at ${check.nextReset?.toLocaleTimeString?.() || 'next hour'}.`;
        }
      } else {
        message = `Monthly token limit reached. Resets on ${check.nextReset?.toLocaleDateString?.() || 'next billing cycle'}.`;
      }
      
      const err = new Error(message);
      err.code = 'MORBI_THROTTLED';
      err.throttled = true;
      err.tokensRemaining = check.tokensRemaining;
      err.nextReset = check.nextReset;
      throw err;
    }

    // Skip deduction for unlimited users
    if (check.unlimited) {
      await MorbiTransaction.create({
        walletId: wallet._id,
        type: 'usage',
        tokens,
        tokensRemaining: 999999999,
        plan: wallet.plan,
        description: `Used ${tokens} tokens (unlimited user)`
      });
      logger.debug('Morbi tokens used (unlimited)', { userId: wallet.userId.toString(), tokens });
      return;
    }

    let planDeducted = 0;
    let bonusDeducted = 0;
    const planRemaining = check.tokensRemaining;

    if (planRemaining >= tokens) {
      planDeducted = tokens;
    } else {
      planDeducted = planRemaining;
      bonusDeducted = tokens - planRemaining;
    }

    if (wallet.plan === 'free') {
      wallet.tokensUsedThisHour = (wallet.tokensUsedThisHour || 0) + planDeducted;
      wallet.tokensUsedToday += planDeducted;
    } else {
      wallet.tokensUsedThisMonth += planDeducted;
    }

    if (bonusDeducted > 0) {
      wallet.bonusTokens = Math.max(0, (wallet.bonusTokens || 0) - bonusDeducted);
    }

    await wallet.save();

    const remainingPlan = Math.max(0, planRemaining - planDeducted);
    const remainingBonus = wallet.bonusTokens || 0;

    await MorbiTransaction.create({
      walletId: wallet._id,
      type: 'usage',
      tokens,
      tokensRemaining: remainingPlan,
      plan: wallet.plan,
      description: bonusDeducted > 0
        ? `Morbi chat: ${planDeducted} plan + ${bonusDeducted} bonus tokens`
        : `Morbi chat: ${tokens} tokens`
    });

    logger.debug('Morbi tokens consumed', {
      walletId: wallet._id.toString(),
      tokens,
      planDeducted,
      bonusDeducted,
      remainingPlan,
      remainingBonus,
      plan: wallet.plan
    });

    return {
      tokensUsed: tokens,
      tokensRemaining: remainingPlan,
      bonusTokens: remainingBonus,
      throttled: false
    };
  }

  /**
   * Get wallet status for UI
   */
  async getWalletStatus(wallet) {
    const check = await this.canConsumeTokens(wallet);

    return {
      plan: wallet.plan,
      tokensUsedThisHour: wallet.tokensUsedThisHour || 0,
      tokensUsedToday: wallet.tokensUsedToday,
      tokensUsedThisMonth: wallet.tokensUsedThisMonth,
      tokensRemaining: check.tokensRemaining,
      bonusTokens: wallet.bonusTokens || 0,
      totalAvailable: (check.tokensRemaining || 0) + (wallet.bonusTokens || 0),
      hourLimit: check.hourLimit,
      dayLimit: check.dayLimit,
      limit: check.limit || check.hourLimit || check.dayLimit,
      throttled: check.throttled,
      nextReset: check.nextReset,
      currentPeriodEnd: wallet.currentPeriodEnd,
      hasSubscription: !!wallet.stripeSubscriptionId,
      cancelAtPeriodEnd: wallet.cancelAtPeriodEnd || false
    };
  }

  /**
   * Create a Stripe Checkout Session for a one-time credit pack purchase.
   */
  async createCreditCheckoutSession({ wallet, user, packType, successUrl, cancelUrl }) {
    const pack = MORBI_CREDIT_PACKS[packType];
    if (!pack) {
      throw new Error(`Invalid Morbi credit pack: ${packType}`);
    }
    if (!stripeService.stripe) {
      throw new Error('Stripe not configured');
    }

    const fallbackOrigin = process.env.CLIENT_URL || 'https://heir.es';

    const session = await stripeService.stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email,
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `Morbi ${pack.name}`,
            description: `Max plan access for 1 month - 100,000,000 tokens (~200K messages)`
          },
          unit_amount: pack.priceCents
        },
        quantity: 1
      }],
      metadata: {
        walletId: wallet._id.toString(),
        packType: pack.id,
        product: 'morbi_credits',
        userId: user._id.toString()
      },
      success_url: successUrl || `${fallbackOrigin}/morbi/billing?credits=success`,
      cancel_url: cancelUrl || `${fallbackOrigin}/morbi/billing?credits=cancelled`
    });

    return { checkoutUrl: session.url, sessionId: session.id };
  }

  /**
   * Apply purchased credit pack to wallet (called from webhook after payment).
   * Now grants Max subscription for 1 month instead of bonus tokens.
   */
  async applyCreditPurchase({ walletId, packType, stripePaymentIntentId }) {
    const wallet = await MorbiWallet.findById(walletId);
    if (!wallet) {
      throw new Error('Morbi wallet not found for credit purchase');
    }

    const pack = MORBI_CREDIT_PACKS[packType];
    if (!pack) {
      throw new Error(`Invalid Morbi credit pack: ${packType}`);
    }

    // Grant Max subscription for 1 month instead of bonus tokens
    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    // Upgrade to Max plan
    wallet.plan = 'max';
    wallet.tokensUsedThisMonth = 0;
    wallet.lastMonthReset = now;
    wallet.currentPeriodEnd = periodEnd;
    wallet.cancelAtPeriodEnd = true; // Auto-downgrade after 1 month
    
    await wallet.save();

    await MorbiTransaction.create({
      walletId: wallet._id,
      type: 'purchase',
      tokens: pack.tokens,
      tokensRemaining: 1_000_000, // Max plan monthly limit
      plan: 'max',
      description: `Purchased ${pack.name}: Upgraded to Max plan (1M tokens/month) for 1 month`
    });

    logger.info('Morbi credit pack purchased - upgraded to Max', {
      walletId: wallet._id.toString(),
      packType,
      originalTokens: pack.tokens,
      newPlan: 'max',
      periodEnd: periodEnd.toISOString(),
      stripePaymentIntentId
    });

    return wallet;
  }

  /**
   * Create Stripe Customer Portal session for subscription management.
   */
  async createPortalSession(wallet, returnUrl) {
    if (!stripeService.stripe) {
      throw new Error('Stripe not configured');
    }
    if (!wallet.stripeCustomerId) {
      throw new Error('No Stripe customer found for this wallet');
    }

    const session = await stripeService.stripe.billingPortal.sessions.create({
      customer: wallet.stripeCustomerId,
      return_url: returnUrl || `${process.env.CLIENT_URL || 'https://heir.es'}/morbi/billing`
    });

    return { portalUrl: session.url };
  }

  /**
   * Update wallet from Stripe subscription
   */
  async updateFromStripeSubscription(walletId, { plan, stripeSubscriptionId, stripePriceId, currentPeriodEnd, cancelAtPeriodEnd, stripeCustomerId }) {
    const wallet = await MorbiWallet.findById(walletId);
    if (!wallet) return null;

    wallet.plan = plan;
    wallet.stripeSubscriptionId = stripeSubscriptionId;
    wallet.stripePriceId = stripePriceId;
    wallet.currentPeriodEnd = currentPeriodEnd ? new Date(currentPeriodEnd * 1000) : null;
    wallet.cancelAtPeriodEnd = cancelAtPeriodEnd || false;
    wallet.tokensUsedThisMonth = 0;
    wallet.lastMonthReset = new Date();
    if (stripeCustomerId) {
      wallet.stripeCustomerId = stripeCustomerId;
    }
    await wallet.save();

    await MorbiTransaction.create({
      walletId: wallet._id,
      type: 'subscription',
      tokens: 0,
      plan,
      description: `Upgraded to Morbi ${plan}`
    });

    logger.info('Morbi wallet updated from Stripe', {
      walletId: wallet._id.toString(),
      plan,
      currentPeriodEnd: wallet.currentPeriodEnd
    });

    return wallet;
  }

  /**
   * Find wallet by Stripe subscription ID
   */
  async findByStripeSubscriptionId(stripeSubscriptionId) {
    return MorbiWallet.findOne({ stripeSubscriptionId });
  }

  /**
   * Handle subscription renewal (invoice paid)
   */
  async handleRenewal(stripeSubscriptionId, currentPeriodEnd) {
    const wallet = await MorbiWallet.findOne({ stripeSubscriptionId });
    if (!wallet) return null;

    wallet.tokensUsedThisMonth = 0;
    wallet.lastMonthReset = new Date();
    wallet.currentPeriodEnd = currentPeriodEnd ? new Date(currentPeriodEnd * 1000) : null;
    await wallet.save();

    logger.info('Morbi subscription renewed', {
      walletId: wallet._id.toString(),
      plan: wallet.plan
    });
    return wallet;
  }

  /**
   * Handle subscription cancellation (downgrade to free)
   */
  async handleCancellation(stripeSubscriptionId) {
    const wallet = await MorbiWallet.findOne({ stripeSubscriptionId });
    if (!wallet) return null;

    wallet.plan = 'free';
    wallet.stripeSubscriptionId = null;
    wallet.stripePriceId = null;
    wallet.currentPeriodEnd = null;
    wallet.cancelAtPeriodEnd = false;
    wallet.tokensUsedThisMonth = 0;
    await wallet.save();

    logger.info('Morbi subscription cancelled', { walletId: wallet._id.toString() });
    return wallet;
  }
}

export default new MorbiCreditService();
