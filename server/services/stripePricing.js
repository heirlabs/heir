import Stripe from 'stripe';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('StripePricing');

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * Stripe Product & Pricing Configuration
 * All prices are in cents (multiply dollar amounts by 100)
 */

export const STRIPE_PRODUCTS = {
  // One-time timer credit purchases (Pay As You Go)
  TIMER_CREDIT: {
    id: 'prod_timer_credit',
    name: 'Timer Reset Credit',
    description: 'Single timer reset for Dead Man\'s Switch',
    metadata: {
      type: 'credit',
      creditType: 'timer',
      creditsGranted: '1'
    },
    prices: {
      single: {
        id: 'price_timer_single',
        amount: 499, // $4.99
        currency: 'usd',
        metadata: { credits: '1' }
      },
      pack5: {
        id: 'price_timer_pack5',
        amount: 2299, // $22.99 (save $2)
        currency: 'usd',
        metadata: { credits: '5' }
      },
      pack10: {
        id: 'price_timer_pack10',
        amount: 4499, // $44.99 (save $5)
        currency: 'usd',
        metadata: { credits: '10' }
      }
    }
  },

  // Gas Credits (dynamic pricing)
  GAS_CREDIT: {
    id: 'prod_gas_credit',
    name: 'Gas Credits',
    description: 'Credits for blockchain transaction fees',
    metadata: {
      type: 'credit',
      creditType: 'gas'
    },
    // Dynamic pricing - calculated at purchase time
    calculatePrice: (usdAmount) => {
      const platformFee = 1.30; // 30% markup
      return Math.round(usdAmount * platformFee * 100); // Convert to cents
    }
  },

  // Subscription Plans
  BASIC_PLAN: {
    id: 'prod_basic_plan',
    name: 'Basic Plan',
    description: '2 Trusts, 50 timer credits/month, $100 gas credits',
    metadata: {
      type: 'subscription',
      plan: 'basic',
      trusts: '2',
      timerCredits: '50',
      gasCredits: '100'
    },
    prices: {
      monthly: {
        id: 'price_basic_monthly',
        amount: 4999, // $49.99/month
        currency: 'usd',
        recurring: { interval: 'month' }
      },
      annual: {
        id: 'price_basic_annual',
        amount: 53749, // $537.49/year (10.4% off)
        currency: 'usd',
        recurring: { interval: 'year' }
      }
    }
  },

  FAMILY_PLAN: {
    id: 'prod_family_plan',
    name: 'Family Plan',
    description: '5 Trusts, 200 timer credits/month, $500 gas credits',
    metadata: {
      type: 'subscription',
      plan: 'family',
      trusts: '5',
      timerCredits: '200',
      gasCredits: '500'
    },
    prices: {
      monthly: {
        id: 'price_family_monthly',
        amount: 14999, // $149.99/month
        currency: 'usd',
        recurring: { interval: 'month' }
      },
      annual: {
        id: 'price_family_annual',
        amount: 161249, // $1,612.49/year (10.4% off)
        currency: 'usd',
        recurring: { interval: 'year' }
      }
    }
  },

  ESTATE_PLAN: {
    id: 'prod_estate_plan',
    name: 'Estate Plan',
    description: '20 Trusts, Unlimited timer credits, $5,000 gas credits',
    metadata: {
      type: 'subscription',
      plan: 'estate',
      trusts: '20',
      timerCredits: 'unlimited',
      gasCredits: '5000'
    },
    prices: {
      monthly: {
        id: 'price_estate_monthly',
        amount: 199999, // $1,999.99/month
        currency: 'usd',
        recurring: { interval: 'month' }
      },
      annual: {
        id: 'price_estate_annual',
        amount: 2149949, // $21,499.49/year (10.4% off)
        currency: 'usd',
        recurring: { interval: 'year' }
      }
    }
  },

  // Add-on: Extra Trust Slot
  EXTRA_TRUST: {
    id: 'prod_extra_trust',
    name: 'Additional Trust Slot',
    description: 'Add one additional trust to your plan',
    metadata: {
      type: 'addon',
      addonType: 'trust',
      trustsGranted: '1'
    },
    prices: {
      monthly: {
        id: 'price_extra_trust_monthly',
        amount: 2999, // $29.99/month
        currency: 'usd',
        recurring: { interval: 'month' }
      },
      annual: {
        id: 'price_extra_trust_annual',
        amount: 32249, // $322.49/year (10.4% off)
        currency: 'usd',
        recurring: { interval: 'year' }
      }
    }
  }
};

/**
 * Create or update all Stripe products and prices
 * Run this once during setup or when updating pricing
 */
export async function syncStripeProducts() {
  try {
    for (const [key, productConfig] of Object.entries(STRIPE_PRODUCTS)) {
      // Skip gas credits as they're dynamic
      if (key === 'GAS_CREDIT') continue;

      // Create or update product
      let product;
      try {
        product = await stripe.products.retrieve(productConfig.id);
        // Update existing product
        product = await stripe.products.update(productConfig.id, {
          name: productConfig.name,
          description: productConfig.description,
          metadata: productConfig.metadata
        });
        logger.info(`Updated product: ${productConfig.name}`);
      } catch (error) {
        // Create new product
        product = await stripe.products.create({
          id: productConfig.id,
          name: productConfig.name,
          description: productConfig.description,
          metadata: productConfig.metadata
        });
        logger.info(`Created product: ${productConfig.name}`);
      }

      // Create or update prices
      if (productConfig.prices) {
        for (const [priceKey, priceConfig] of Object.entries(productConfig.prices)) {
          try {
            await stripe.prices.retrieve(priceConfig.id);
            logger.info(`Price already exists: ${priceConfig.id}`);
          } catch (error) {
            // Create new price
            const priceData = {
              product: productConfig.id,
              currency: priceConfig.currency,
              unit_amount: priceConfig.amount,
              metadata: priceConfig.metadata || {}
            };

            if (priceConfig.recurring) {
              priceData.recurring = priceConfig.recurring;
            }

            const price = await stripe.prices.create({
              ...priceData,
              lookup_key: priceConfig.id // Use lookup key for easy retrieval
            });
            
            logger.info(`Created price: ${priceConfig.id} - $${priceConfig.amount / 100}`);
          }
        }
      }
    }

    logger.info('Stripe products sync completed');
    return { success: true };
  } catch (error) {
    logger.error('Failed to sync Stripe products', error);
    throw error;
  }
}

/**
 * Create a checkout session for purchasing credits or subscriptions
 */
export async function createCheckoutSession({
  customerId,
  email,
  priceId,
  quantity = 1,
  mode = 'payment', // 'payment' for one-time, 'subscription' for recurring
  successUrl,
  cancelUrl,
  metadata = {},
  allowPromoCodes = true
}) {
  try {
    const sessionConfig = {
      customer: customerId,
      customer_email: !customerId ? email : undefined,
      payment_method_types: ['card'],
      line_items: [{
        price: priceId,
        quantity
      }],
      mode,
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata,
      allow_promotion_codes: allowPromoCodes
    };

    // Add subscription-specific options
    if (mode === 'subscription') {
      sessionConfig.subscription_data = {
        metadata,
        trial_period_days: process.env.TRIAL_DAYS ? parseInt(process.env.TRIAL_DAYS) : 0
      };
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);
    
    logger.info('Created checkout session', { 
      sessionId: session.id, 
      mode, 
      priceId 
    });
    
    return session;
  } catch (error) {
    logger.error('Failed to create checkout session', error);
    throw error;
  }
}

/**
 * Create a payment intent for custom amounts (gas credits)
 */
export async function createPaymentIntent({
  amount, // in USD
  customerId,
  email,
  metadata = {}
}) {
  try {
    const amountInCents = Math.round(amount * 100);
    
    const intent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'usd',
      customer: customerId,
      receipt_email: email,
      metadata: {
        ...metadata,
        type: 'gas_credit',
        usdAmount: amount.toString()
      }
    });

    logger.info('Created payment intent', {
      intentId: intent.id,
      amount: amountInCents
    });

    return intent;
  } catch (error) {
    logger.error('Failed to create payment intent', error);
    throw error;
  }
}

/**
 * Create or retrieve a Stripe customer
 */
export async function createOrGetCustomer(email, metadata = {}) {
  try {
    // Check if customer exists
    const customers = await stripe.customers.list({
      email,
      limit: 1
    });

    if (customers.data.length > 0) {
      return customers.data[0];
    }

    // Create new customer
    const customer = await stripe.customers.create({
      email,
      metadata
    });

    logger.info('Created new Stripe customer', { 
      customerId: customer.id, 
      email 
    });

    return customer;
  } catch (error) {
    logger.error('Failed to create/get customer', error);
    throw error;
  }
}

/**
 * Cancel a subscription
 */
export async function cancelSubscription(subscriptionId, immediately = false) {
  try {
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: !immediately
    });

    if (immediately) {
      await stripe.subscriptions.del(subscriptionId);
    }

    logger.info('Cancelled subscription', { 
      subscriptionId, 
      immediately 
    });

    return { success: true };
  } catch (error) {
    logger.error('Failed to cancel subscription', error);
    throw error;
  }
}

/**
 * Update subscription (upgrade/downgrade)
 */
export async function updateSubscription(subscriptionId, newPriceId) {
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    
    const updatedSubscription = await stripe.subscriptions.update(subscriptionId, {
      items: [{
        id: subscription.items.data[0].id,
        price: newPriceId
      }],
      proration_behavior: 'always_invoice' // Charge/credit immediately for difference
    });

    logger.info('Updated subscription', { 
      subscriptionId, 
      newPriceId 
    });

    return updatedSubscription;
  } catch (error) {
    logger.error('Failed to update subscription', error);
    throw error;
  }
}

/**
 * Get customer's active subscriptions
 */
export async function getCustomerSubscriptions(customerId) {
  try {
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: 'active'
    });

    return subscriptions.data;
  } catch (error) {
    logger.error('Failed to get customer subscriptions', error);
    throw error;
  }
}

/**
 * Apply a coupon to a customer or subscription
 */
export async function applyCoupon(customerId, couponId) {
  try {
    const customer = await stripe.customers.update(customerId, {
      coupon: couponId
    });

    logger.info('Applied coupon to customer', { 
      customerId, 
      couponId 
    });

    return customer;
  } catch (error) {
    logger.error('Failed to apply coupon', error);
    throw error;
  }
}

export default {
  syncStripeProducts,
  createCheckoutSession,
  createPaymentIntent,
  createOrGetCustomer,
  cancelSubscription,
  updateSubscription,
  getCustomerSubscriptions,
  applyCoupon,
  STRIPE_PRODUCTS
};