import Stripe from 'stripe';
import { getSecret, hasSecret } from '../config/secrets.js';
import { createLogger } from '../utils/logger.js';
import User from '../models/User.js';

const logger = createLogger('PaymentService');

/**
 * Production-ready payment service using Stripe
 * Handles subscription management, payment validation, and compliance
 */
class PaymentService {
  constructor() {
    this.stripe = null;
    this.isInitialized = false;
    this.webhookSecret = null;
  }

  /**
   * Initialize Stripe with proper error handling
   */
  initialize() {
    if (this.isInitialized) return;

    if (!hasSecret('STRIPE_SECRET_KEY')) {
      logger.warn('Stripe not configured - payment features disabled');
      return;
    }

    try {
      const secretKey = getSecret('STRIPE_SECRET_KEY');
      this.stripe = new Stripe(secretKey, {
        apiVersion: '2023-10-16',
        typescript: true,
        telemetry: false, // Disable for production
        appInfo: {
          name: 'HEIR.ES',
          version: '1.0.0',
          url: 'https://heir.es'
        }
      });

      this.webhookSecret = getSecret('STRIPE_WEBHOOK_SECRET');
      this.isInitialized = true;

      logger.info('Stripe payment service initialized');
    } catch (error) {
      logger.error('Failed to initialize Stripe', { error: error.message });
      throw error;
    }
  }

  /**
   * Check if payment service is available
   */
  isAvailable() {
    return this.isInitialized && this.stripe !== null;
  }

  /**
   * Create payment intent for one-time payments
   */
  async createPaymentIntent(amount, currency = 'usd', metadata = {}) {
    this.ensureInitialized();

    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency.toLowerCase(),
        automatic_payment_methods: {
          enabled: true
        },
        metadata: {
          platform: 'heir.es',
          ...metadata
        }
      });

      logger.info('Payment intent created', {
        intentId: paymentIntent.id,
        amount,
        currency
      });

      return {
        clientSecret: paymentIntent.client_secret,
        intentId: paymentIntent.id,
        amount,
        currency
      };
    } catch (error) {
      logger.error('Failed to create payment intent', {
        error: error.message,
        amount,
        currency
      });
      throw new Error('Payment processing temporarily unavailable');
    }
  }

  /**
   * Create subscription for recurring payments
   */
  async createSubscription(customerId, priceId, metadata = {}) {
    this.ensureInitialized();

    try {
      const subscription = await this.stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: priceId }],
        payment_behavior: 'default_incomplete',
        payment_settings: {
          save_default_payment_method: 'on_subscription'
        },
        expand: ['latest_invoice.payment_intent'],
        metadata: {
          platform: 'heir.es',
          ...metadata
        }
      });

      logger.info('Subscription created', {
        subscriptionId: subscription.id,
        customerId,
        priceId
      });

      return {
        subscriptionId: subscription.id,
        clientSecret: subscription.latest_invoice.payment_intent.client_secret,
        status: subscription.status
      };
    } catch (error) {
      logger.error('Failed to create subscription', {
        error: error.message,
        customerId,
        priceId
      });
      throw new Error('Subscription creation failed');
    }
  }

  /**
   * Create or retrieve Stripe customer
   */
  async createOrRetrieveCustomer(user) {
    this.ensureInitialized();

    try {
      // Check if user already has a Stripe customer ID
      if (user.stripeCustomerId) {
        try {
          const customer = await this.stripe.customers.retrieve(user.stripeCustomerId);
          if (!customer.deleted) {
            return customer;
          }
        } catch (error) {
          logger.warn('Stored Stripe customer ID invalid', {
            userId: user._id,
            customerId: user.stripeCustomerId
          });
        }
      }

      // Create new customer
      const customer = await this.stripe.customers.create({
        email: user.email,
        name: user.profile?.firstName && user.profile?.lastName 
          ? `${user.profile.firstName} ${user.profile.lastName}` 
          : undefined,
        metadata: {
          userId: user._id.toString(),
          platform: 'heir.es'
        }
      });

      // Store customer ID in user record
      await User.findByIdAndUpdate(user._id, {
        stripeCustomerId: customer.id
      });

      logger.info('Stripe customer created', {
        userId: user._id,
        customerId: customer.id
      });

      return customer;
    } catch (error) {
      logger.error('Failed to create Stripe customer', {
        error: error.message,
        userId: user._id
      });
      throw error;
    }
  }

  /**
   * Validate subscription status and limits
   */
  async validateSubscription(user) {
    if (!user.subscription || !user.stripeCustomerId) {
      return {
        valid: false,
        reason: 'No subscription found',
        limits: this.getBasicLimits()
      };
    }

    this.ensureInitialized();

    try {
      const subscriptions = await this.stripe.subscriptions.list({
        customer: user.stripeCustomerId,
        status: 'active',
        limit: 10
      });

      const activeSubscription = subscriptions.data.find(sub => 
        sub.status === 'active' && 
        !sub.canceled_at &&
        sub.current_period_end > Math.floor(Date.now() / 1000)
      );

      if (!activeSubscription) {
        return {
          valid: false,
          reason: 'No active subscription found',
          limits: this.getBasicLimits()
        };
      }

      // Get subscription tier from price ID
      const tier = this.getTierFromPriceId(activeSubscription.items.data[0].price.id);
      const limits = this.getLimitsForTier(tier);

      return {
        valid: true,
        subscription: activeSubscription,
        tier,
        limits,
        expiresAt: new Date(activeSubscription.current_period_end * 1000)
      };
    } catch (error) {
      logger.error('Failed to validate subscription', {
        error: error.message,
        userId: user._id
      });
      
      return {
        valid: false,
        reason: 'Subscription validation failed',
        limits: this.getBasicLimits()
      };
    }
  }

  /**
   * Handle Stripe webhook events
   */
  async handleWebhook(rawBody, signature) {
    this.ensureInitialized();

    if (!this.webhookSecret) {
      throw new Error('Webhook secret not configured');
    }

    try {
      const event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.webhookSecret
      );

      logger.info('Webhook received', { type: event.type, id: event.id });

      switch (event.type) {
        case 'invoice.payment_succeeded':
          await this.handlePaymentSucceeded(event.data.object);
          break;

        case 'invoice.payment_failed':
          await this.handlePaymentFailed(event.data.object);
          break;

        case 'customer.subscription.updated':
          await this.handleSubscriptionUpdated(event.data.object);
          break;

        case 'customer.subscription.deleted':
          await this.handleSubscriptionDeleted(event.data.object);
          break;

        default:
          logger.debug('Unhandled webhook event', { type: event.type });
      }

      return { received: true, processed: true };
    } catch (error) {
      logger.error('Webhook processing failed', {
        error: error.message,
        signature: signature?.slice(0, 20) + '...'
      });
      throw error;
    }
  }

  /**
   * Handle successful payment webhook
   */
  async handlePaymentSucceeded(invoice) {
    try {
      const customerId = invoice.customer;
      const user = await User.findOne({ stripeCustomerId: customerId });

      if (!user) {
        logger.warn('Payment succeeded for unknown customer', { customerId });
        return;
      }

      // Update user subscription status
      await User.findByIdAndUpdate(user._id, {
        'subscription.status': 'active',
        'subscription.lastPayment': new Date(),
        'subscription.nextBillingDate': new Date(invoice.period_end * 1000)
      });

      logger.info('Subscription activated after payment', {
        userId: user._id,
        customerId,
        amount: invoice.amount_paid / 100
      });
    } catch (error) {
      logger.error('Failed to handle payment succeeded', {
        error: error.message,
        invoiceId: invoice.id
      });
    }
  }

  /**
   * Handle failed payment webhook
   */
  async handlePaymentFailed(invoice) {
    try {
      const customerId = invoice.customer;
      const user = await User.findOne({ stripeCustomerId: customerId });

      if (!user) {
        logger.warn('Payment failed for unknown customer', { customerId });
        return;
      }

      // Update user subscription status
      await User.findByIdAndUpdate(user._id, {
        'subscription.status': 'past_due'
      });

      logger.warn('Subscription marked past due after payment failure', {
        userId: user._id,
        customerId,
        attemptCount: invoice.attempt_count
      });
    } catch (error) {
      logger.error('Failed to handle payment failed', {
        error: error.message,
        invoiceId: invoice.id
      });
    }
  }

  /**
   * Get tier from Stripe price ID
   */
  getTierFromPriceId(priceId) {
    const tierMapping = {
      [process.env.STRIPE_PRICE_BASIC]: 'basic',
      [process.env.STRIPE_PRICE_STANDARD]: 'standard',
      [process.env.STRIPE_PRICE_PREMIUM]: 'premium',
      [process.env.STRIPE_PRICE_FAMILY_OFFICE]: 'family_office'
    };

    return tierMapping[priceId] || 'basic';
  }

  /**
   * Get subscription limits for tier
   */
  getLimitsForTier(tier) {
    const limits = {
      basic: { contracts: 1, beneficiaries: 5, maxValue: 100000 },
      standard: { contracts: 5, beneficiaries: 10, maxValue: 500000 },
      premium: { contracts: 20, beneficiaries: 25, maxValue: 5000000 },
      family_office: { contracts: 100, beneficiaries: 100, maxValue: 50000000 }
    };

    return limits[tier] || limits.basic;
  }

  /**
   * Get basic tier limits for free users
   */
  getBasicLimits() {
    return { contracts: 1, beneficiaries: 3, maxValue: 10000 };
  }

  /**
   * Ensure service is initialized
   */
  ensureInitialized() {
    if (!this.isAvailable()) {
      throw new Error('Payment service not initialized or not available');
    }
  }
}

// Export singleton instance
const paymentService = new PaymentService();

export default paymentService;

// Initialize service
export const initializePaymentService = () => {
  try {
    paymentService.initialize();
  } catch (error) {
    logger.warn('Payment service initialization failed - continuing without payments', {
      error: error.message
    });
  }
};