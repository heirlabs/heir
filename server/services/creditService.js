import User from '../models/User.js';
import stripeService from './stripeService.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('CreditService');

const DEFAULTS = {
  weeklyCost: 12,
  lowBalanceThreshold: 20,
  autoReloadAmount: 100
};

class CreditService {
  ensureBillingDefaults(user) {
    if (!user.billing) {
      user.billing = {};
    }

    if (typeof user.billing.credits !== 'number') {
      user.billing.credits = 0;
    }

    if (typeof user.billing.autoReload !== 'boolean') {
      user.billing.autoReload = false;
    }

    if (typeof user.billing.weeklyCost !== 'number') {
      user.billing.weeklyCost = DEFAULTS.weeklyCost;
    }

    if (typeof user.billing.autoReloadAmount !== 'number') {
      user.billing.autoReloadAmount = DEFAULTS.autoReloadAmount;
    }

    if (typeof user.billing.lowBalanceThreshold !== 'number') {
      user.billing.lowBalanceThreshold = DEFAULTS.lowBalanceThreshold;
    }
  }

  async deductWeeklyFee(userOrId, options = {}) {
    const user = typeof userOrId === 'string' ? await User.findById(userOrId) : userOrId;
    if (!user) {
      return { success: false, error: 'User not found' };
    }

    this.ensureBillingDefaults(user);
    const weeklyCost = typeof options.weeklyCost === 'number' ? options.weeklyCost : user.billing.weeklyCost;
    const currentCredits = Number(user.billing.credits || 0);

    if (currentCredits < weeklyCost) {
      return {
        success: false,
        reason: 'insufficient_credits',
        balance: currentCredits,
        weeklyCost
      };
    }

    const newBalance = Number((currentCredits - weeklyCost).toFixed(2));
    user.billing.credits = newBalance;
    await user.save();

    return { success: true, balance: newBalance, weeklyCost };
  }

  async topUpCredits(userOrId, amount) {
    const user = typeof userOrId === 'string' ? await User.findById(userOrId) : userOrId;
    if (!user) {
      return { success: false, error: 'User not found' };
    }

    this.ensureBillingDefaults(user);
    const creditsToAdd = Number(amount || 0);

    if (!Number.isFinite(creditsToAdd) || creditsToAdd <= 0) {
      return { success: false, error: 'Invalid credit amount' };
    }

    user.billing.credits = Number((user.billing.credits + creditsToAdd).toFixed(2));
    await user.save();

    return { success: true, balance: user.billing.credits, addedCredits: creditsToAdd };
  }

  async processAutoReload(userOrId, options = {}) {
    const user = typeof userOrId === 'string' ? await User.findById(userOrId) : userOrId;
    if (!user) {
      return { success: false, error: 'User not found' };
    }

    this.ensureBillingDefaults(user);
    const { autoReload } = user.billing;
    const threshold = user.billing.lowBalanceThreshold;
    const amount = user.billing.autoReloadAmount;

    if (!autoReload) {
      return { success: false, skipped: true, reason: 'auto_reload_disabled' };
    }

    if (user.billing.credits >= threshold) {
      return { success: false, skipped: true, reason: 'balance_sufficient' };
    }

    const simulateReload = process.env.AUTO_RELOAD_SIMULATE === 'true' || process.env.NODE_ENV !== 'production';
    if (simulateReload) {
      user.billing.credits = Number((user.billing.credits + amount).toFixed(2));
      await user.save();
      logger.info('Auto-reload simulated', { userId: user._id, addedCredits: amount });
      return { success: true, simulated: true, balance: user.billing.credits, addedCredits: amount };
    }

    if (!stripeService?.stripe) {
      return { success: false, error: 'Stripe not configured for auto-reload' };
    }

    try {
      const paymentIntent = await stripeService.createPaymentIntent(
        amount,
        user.email,
        {
          purpose: 'weekly_credits_auto_reload',
          userId: user._id.toString()
        }
      );

      return {
        success: false,
        requiresPayment: true,
        clientSecret: paymentIntent.clientSecret,
        amount
      };
    } catch (error) {
      logger.error('Auto-reload failed', { error: error.message, userId: user._id });
      return { success: false, error: error.message };
    }
  }
}

export default new CreditService();
