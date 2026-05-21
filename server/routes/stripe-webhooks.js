import express from 'express';
import Stripe from 'stripe';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Subscription from '../models/Subscription.js';
import { createLogger } from '../utils/logger.js';
import { sendPaymentFailureEmail, sendSubscriptionWelcomeEmail, sendSubscriptionCancellationEmail } from '../utils/email.js';
import { dispatchWebhook } from '../services/webhookDispatcher.js';
import myHeirCreditService from '../services/myHeirCreditService.js';
import morbiCreditService from '../services/morbiCreditService.js';
import LogtoService from '../services/logtoService.js';

const router = express.Router();
const logger = createLogger('StripeWebhooks');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Webhook endpoint - raw body needed for signature verification
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  // If webhook secret is not configured, skip signature verification in development
  // WARNING: This is insecure and should only be used for testing
  if (!endpointSecret) {
    logger.warn('STRIPE_WEBHOOK_SECRET not configured - skipping signature verification (INSECURE)');
    
    if (process.env.NODE_ENV === 'production') {
      logger.error('STRIPE_WEBHOOK_SECRET is required in production');
      return res.status(500).send('Webhook configuration error');
    }
    
    // Parse the raw body as JSON without signature verification
    try {
      event = JSON.parse(req.body.toString());
      logger.warn('Processing webhook without signature verification', { type: event.type });
    } catch (err) {
      logger.error('Failed to parse webhook body', err);
      return res.status(400).send('Invalid webhook payload');
    }
  } else {
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
      logger.error('Webhook signature verification failed', err);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object);
        break;

      case 'payment_intent.succeeded':
        await handlePaymentSucceeded(event.data.object);
        break;

      case 'customer.subscription.created':
        if (event.data.object.metadata?.product === 'morbi_subscription') {
          await handleMorbiSubscriptionCreated(event.data.object);
        } else if (event.data.object.metadata?.type === 'developer_api') {
          await handleDevSubscriptionCreated(event.data.object);
        } else {
          await handleSubscriptionCreated(event.data.object);
        }
        break;

      case 'customer.subscription.updated':
        if (event.data.object.metadata?.product === 'morbi_subscription') {
          await handleMorbiSubscriptionUpdated(event.data.object);
        } else if (event.data.object.metadata?.type === 'developer_api') {
          await handleDevSubscriptionUpdated(event.data.object);
        } else {
          await handleSubscriptionUpdated(event.data.object);
        }
        break;

      case 'customer.subscription.deleted':
        if (event.data.object.metadata?.product === 'morbi_subscription') {
          await handleMorbiSubscriptionDeleted(event.data.object);
        } else if (event.data.object.metadata?.type === 'developer_api') {
          await handleDevSubscriptionDeleted(event.data.object);
        } else {
          await handleSubscriptionDeleted(event.data.object);
        }
        break;

      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object);
        break;

      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object);
        break;

      default:
        logger.debug(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    logger.error('Error processing webhook', { eventType: event.type, error });
    res.status(500).send('Webhook processing error');
  }
});

/**
 * Handle successful checkout session
 */
async function handleCheckoutCompleted(session) {
  logger.info('Checkout session completed', { sessionId: session.id });

  const { customer_email, customer, metadata, mode, subscription } = session;
  const email = customer_email || (customer && await getCustomerEmail(customer));

  if (!email) {
    logger.error('No email found for checkout session', { sessionId: session.id });
    return;
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  // Memoir-book purchases can be guest checkouts (no User record). For everything
  // else we still require a registered user.
  if (!user && metadata?.product !== 'memoir_book') {
    logger.error('User not found for checkout', { email });
    return;
  }

  if (user && !user.billing?.stripeCustomerId && customer) {
    user.billing = user.billing || {};
    user.billing.stripeCustomerId = customer;
    await user.save();
  }

  if (metadata?.product === 'myheir_credits') {
    logger.info('Processing MyHeir credit purchase', { 
      userId: user._id, 
      walletId: metadata.walletId,
      packType: metadata.packType,
      paymentIntent: session.payment_intent 
    });
    
    await myHeirCreditService.applyPurchase({
      walletId: metadata.walletId,
      packType: metadata.packType,
      stripePaymentIntentId: session.payment_intent
    });
    
    logger.info('MyHeir credits applied successfully', { 
      userId: user._id, 
      packType: metadata.packType 
    });
  } else if (metadata?.product === 'swarm_credits') {
    // Handle Wealth Advisor Swarm credit purchases
    const swarmCreditService = (await import('../services/swarmCreditService.js')).default;
    await swarmCreditService.applyPurchase({
      walletId: metadata.walletId,
      packType: metadata.packType,
      stripePaymentIntentId: session.payment_intent
    });
    logger.info('Swarm credits applied', { userId: user._id, packType: metadata.packType });
  } else if (metadata?.product === 'morbi_credits') {
    await morbiCreditService.applyCreditPurchase({
      walletId: metadata.walletId,
      packType: metadata.packType,
      stripePaymentIntentId: session.payment_intent
    });
    logger.info('Morbi credits applied', { userId: user._id, packType: metadata.packType });
  } else if (metadata?.product === 'memoir_book') {
    const memoirBookService = (await import('../services/memoirBookService.js')).default;
    let parsedCopies = null;
    if (metadata.copies) {
      try { parsedCopies = JSON.parse(metadata.copies); }
      catch (e) { logger.warn('Could not parse copies metadata', { err: e.message }); }
    }
    await memoirBookService.processOrder({
      sessionId: metadata.sessionId,
      stripeSessionId: session.id,
      stripePaymentIntentId: session.payment_intent,
      email,
      bookType: metadata.bookType,
      quantity: parseInt(metadata.quantity || '1'),
      softcoverQuantity: parseInt(metadata.softcoverQuantity || '0'),
      hardcoverQuantity: parseInt(metadata.hardcoverQuantity || '0'),
      copies: parsedCopies,
      shippingLevel: metadata.shippingLevel,
      podPackageId: metadata.podPackageId,
      amountPaid: session.amount_total
    });
    logger.info('Memoir book order processed', { sessionId: metadata.sessionId, email, userId: user?._id || null });
  } else if (metadata?.product === 'morbi_subscription' && mode === 'subscription' && subscription) {
    const wallet = await morbiCreditService.getOrCreateWallet(user._id);
    const stripeSub = await stripe.subscriptions.retrieve(subscription);
    await morbiCreditService.updateFromStripeSubscription(wallet._id, {
      plan: metadata.morbi_plan || 'pro',
      stripeSubscriptionId: stripeSub.id,
      stripePriceId: stripeSub.items?.data?.[0]?.price?.id,
      currentPeriodEnd: stripeSub.current_period_end,
      cancelAtPeriodEnd: stripeSub.cancel_at_period_end,
      stripeCustomerId: customer
    });
    logger.info('Morbi subscription applied', { userId: user._id, plan: metadata.morbi_plan });
  } else if (mode === 'subscription') {
    // Handle subscription purchase
    const plan = metadata.plan; // 'basic', 'family', 'estate'
    
    user.subscription = {
      status: 'active',
      plan,
      stripeSubscriptionId: subscription,
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Will be updated by subscription webhook
      trusts: parseInt(metadata.trusts || '1'),
      credits: {
        timer: parseInt(metadata.timerCredits || '0'),
        gas: parseFloat(metadata.gasCredits || '0')
      }
    };

    // Grant initial credits
    await grantSubscriptionCredits(user, plan);
    
    // Send welcome email
    await sendSubscriptionWelcomeEmail(user, plan);
    
    logger.info('Subscription activated', { userId: user._id, plan });
  } else {
    // Handle one-time purchase (credits)
    const creditType = metadata.creditType;
    const credits = parseInt(metadata.credits || '1');
    
    await addCreditsToUser(user, creditType, credits);
    
    logger.info('Credits added', { userId: user._id, creditType, credits });
  }

  await user.save();
}

/**
 * Handle successful payment intent (gas credits)
 */
async function handlePaymentSucceeded(paymentIntent) {
  logger.info('Payment intent succeeded', { intentId: paymentIntent.id });

  const { customer, metadata, amount, receipt_email } = paymentIntent;
  
  if (metadata.type !== 'gas_credit') return;

  const email = receipt_email || (customer && await getCustomerEmail(customer));
  if (!email) return;

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return;

  const usdAmount = parseFloat(metadata.usdAmount || (amount / 100).toString());
  
  // Add gas credits to user
  if (!user.credits) user.credits = {};
  if (!user.credits.gas) user.credits.gas = 0;
  user.credits.gas += usdAmount;

  await user.save();
  
  logger.info('Gas credits added', { userId: user._id, amount: usdAmount });
}

/**
 * Handle subscription creation
 */
async function handleSubscriptionCreated(subscription) {
  logger.info('Subscription created', { subscriptionId: subscription.id });

  const user = await User.findOne({ 'billing.stripeCustomerId': subscription.customer });
  if (!user) return;

  const plan = subscription.metadata.plan;
  
  user.subscription = {
    status: subscription.status,
    plan,
    stripeSubscriptionId: subscription.id,
    currentPeriodStart: new Date(subscription.current_period_start * 1000),
    currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    trusts: parseInt(subscription.metadata.trusts || '1'),
    credits: {
      timer: parseInt(subscription.metadata.timerCredits || '0'),
      gas: parseFloat(subscription.metadata.gasCredits || '0')
    },
    cancelAtPeriodEnd: subscription.cancel_at_period_end
  };

  await user.save();
}

/**
 * Handle subscription update (upgrade/downgrade)
 */
async function handleSubscriptionUpdated(subscription) {
  logger.info('Subscription updated', { subscriptionId: subscription.id });

  const user = await User.findOne({ 'subscription.stripeSubscriptionId': subscription.id });
  if (!user) return;

  const oldPlan = user.subscription.plan;
  const newPlan = subscription.metadata.plan;

  user.subscription.status = subscription.status;
  user.subscription.plan = newPlan;
  user.subscription.currentPeriodStart = new Date(subscription.current_period_start * 1000);
  user.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
  user.subscription.cancelAtPeriodEnd = subscription.cancel_at_period_end;

  // Adjust credits for plan change
  if (oldPlan !== newPlan) {
    await adjustCreditsForPlanChange(user, oldPlan, newPlan);
  }

  await user.save();

  // Sync subscription tier to Logto customData for third-party app gating
  if (user.logtoId) {
    try {
      await LogtoService.updateUserCustomData(user.logtoId, {
        subscriptionTier: newPlan || user.subscription?.tier || 'basic',
        subscriptionStatus: subscription.status,
      });
    } catch (err) {
      logger.error('Failed to sync subscription tier to Logto', { err: err.message, userId: user._id });
    }
  } else {
    logger.warn('User has no logtoId, skipping Logto tier sync on subscription update', { userId: user._id, email: user.email });
  }

  logger.info('Subscription plan changed', { userId: user._id, oldPlan, newPlan });
}

/**
 * Handle subscription deletion
 */
async function handleSubscriptionDeleted(subscription) {
  logger.info('Subscription deleted', { subscriptionId: subscription.id });

  const user = await User.findOne({ 'subscription.stripeSubscriptionId': subscription.id });
  if (!user) return;

  user.subscription.status = 'cancelled';
  user.subscription.cancelledAt = new Date();
  
  // Send cancellation email
  await sendSubscriptionCancellationEmail(user);
  
  // User keeps credits until period end
  logger.info('Subscription cancelled', { userId: user._id });

  await user.save();

  // Sync cancellation to Logto customData
  if (user.logtoId) {
    try {
      await LogtoService.updateUserCustomData(user.logtoId, {
        subscriptionTier: 'basic',
        subscriptionStatus: 'cancelled',
      });
    } catch (err) {
      logger.error('Failed to sync cancellation to Logto', { err: err.message, userId: user._id });
    }
  } else {
    logger.warn('User has no logtoId, skipping Logto tier sync on subscription deletion', { userId: user._id, email: user.email });
  }
}

/**
 * Morbi subscription handlers
 */
async function handleMorbiSubscriptionCreated(subscription) {
  logger.info('Morbi subscription created', { subscriptionId: subscription.id });
  try {
    const wallet = await morbiCreditService.findByStripeSubscriptionId(subscription.id);
    if (wallet) return;
    const userId = subscription.metadata?.userId;
    if (!userId) {
      logger.warn('No userId in Morbi subscription metadata', { subscriptionId: subscription.id });
      return;
    }
    const wallet2 = await morbiCreditService.getOrCreateWallet(new mongoose.Types.ObjectId(userId));
    await morbiCreditService.updateFromStripeSubscription(wallet2._id, {
      plan: subscription.metadata?.morbi_plan || 'pro',
      stripeSubscriptionId: subscription.id,
      stripePriceId: subscription.items?.data?.[0]?.price?.id,
      currentPeriodEnd: subscription.current_period_end,
      cancelAtPeriodEnd: subscription.cancel_at_period_end
    });
  } catch (error) {
    logger.error('Error handling Morbi subscription creation', { error: error.message, subscriptionId: subscription.id });
    throw error;
  }
}

async function handleMorbiSubscriptionUpdated(subscription) {
  logger.info('Morbi subscription updated', { subscriptionId: subscription.id });
  try {
    const wallet = await morbiCreditService.findByStripeSubscriptionId(subscription.id);
    if (!wallet) {
      logger.warn('No wallet found for Morbi subscription update', { subscriptionId: subscription.id });
      return;
    }
    await morbiCreditService.updateFromStripeSubscription(wallet._id, {
      plan: subscription.metadata?.morbi_plan || wallet.plan,
      stripeSubscriptionId: subscription.id,
      stripePriceId: subscription.items?.data?.[0]?.price?.id,
      currentPeriodEnd: subscription.current_period_end,
      cancelAtPeriodEnd: subscription.cancel_at_period_end
    });
  } catch (error) {
    logger.error('Error handling Morbi subscription update', { error: error.message, subscriptionId: subscription.id });
    throw error;
  }
}

async function handleMorbiSubscriptionDeleted(subscription) {
  logger.info('Morbi subscription deleted', { subscriptionId: subscription.id });
  try {
    await morbiCreditService.handleCancellation(subscription.id);
  } catch (error) {
    logger.error('Error handling Morbi subscription deletion', { error: error.message, subscriptionId: subscription.id });
    throw error;
  }
}

/**
 * Handle successful invoice payment (renewal)
 */
async function handleInvoicePaymentSucceeded(invoice) {
  if (!invoice.subscription) return;

  logger.info('Invoice payment succeeded', { invoiceId: invoice.id });

  try {
    const morbiWallet = await morbiCreditService.findByStripeSubscriptionId(invoice.subscription);
    if (morbiWallet) {
      const sub = await stripe.subscriptions.retrieve(invoice.subscription);
      await morbiCreditService.handleRenewal(invoice.subscription, sub.current_period_end);
      return;
    }
  } catch (error) {
    logger.error('Error handling Morbi invoice renewal', { error: error.message, invoiceId: invoice.id });
    throw error;
  }

  const user = await User.findOne({ 'subscription.stripeSubscriptionId': invoice.subscription });
  if (!user) return;

  // Reset monthly credits
  await grantSubscriptionCredits(user, user.subscription.plan);
  
  user.subscription.lastRenewal = new Date();
  await user.save();
  
  logger.info('Subscription renewed', { userId: user._id });
}

/**
 * Handle failed invoice payment
 */
async function handleInvoicePaymentFailed(invoice) {
  if (!invoice.subscription) return;

  logger.error('Invoice payment failed', { invoiceId: invoice.id });

  const morbiWallet = await morbiCreditService.findByStripeSubscriptionId(invoice.subscription);
  if (morbiWallet) {
    logger.warn('Morbi subscription payment failed', { walletId: morbiWallet._id });
    return;
  }

  const user = await User.findOne({ 'subscription.stripeSubscriptionId': invoice.subscription });
  if (!user) return;

  user.subscription.status = 'past_due';
  await user.save();
  
  // Send notification to user about payment failure
  await sendPaymentFailureEmail(user, invoice);
  
  logger.warn('Subscription payment failed', { userId: user._id });
}

// Helper functions

async function getCustomerEmail(customerId) {
  try {
    const customer = await stripe.customers.retrieve(customerId);
    return customer.email;
  } catch (error) {
    logger.error('Failed to retrieve customer', { customerId, error });
    return null;
  }
}

async function addCreditsToUser(user, creditType, amount) {
  if (!user.credits) user.credits = {};
  
  switch (creditType) {
    case 'timer':
      if (!user.credits.timer) user.credits.timer = 0;
      user.credits.timer += amount;
      break;
    case 'gas':
      if (!user.credits.gas) user.credits.gas = 0;
      user.credits.gas += amount;
      break;
    default:
      logger.warn('Unknown credit type', { creditType });
  }
}

async function grantSubscriptionCredits(user, plan) {
  const planCredits = {
    basic: { timer: 50, gas: 100 },
    family: { timer: 200, gas: 500 },
    estate: { timer: 9999, gas: 5000 } // 9999 = effectively unlimited
  };

  const credits = planCredits[plan];
  if (!credits) return;

  if (!user.credits) user.credits = {};
  
  // Set monthly allocation (don't add to existing)
  user.credits.timer = credits.timer;
  user.credits.gas = credits.gas;
  user.credits.monthlyAllocation = credits;
  user.credits.resetDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
}

async function adjustCreditsForPlanChange(user, oldPlan, newPlan) {
  // Calculate prorated credits based on time remaining in billing period
  const now = new Date();
  const periodEnd = new Date(user.subscription.currentPeriodEnd);
  const daysRemaining = Math.max(0, (periodEnd - now) / (1000 * 60 * 60 * 24));
  const percentRemaining = daysRemaining / 30;

  // Grant new plan credits prorated for remaining period
  await grantSubscriptionCredits(user, newPlan);
  
  if (percentRemaining < 1) {
    // Prorate credits for remaining period
    user.credits.timer = Math.round(user.credits.timer * percentRemaining);
    user.credits.gas = Math.round(user.credits.gas * percentRemaining);
  }
}

// ============================================
// Developer API Subscription Handlers
// ============================================

/**
 * Handle developer API subscription creation
 */
async function handleDevSubscriptionCreated(stripeSubscription) {
  logger.info('Developer API subscription created', { subscriptionId: stripeSubscription.id });

  const { customer, metadata } = stripeSubscription;
  const userId = metadata?.userId;
  const plan = metadata?.plan || 'developer';

  if (!userId) {
    logger.error('No userId in subscription metadata', { subscriptionId: stripeSubscription.id });
    return;
  }

  try {
    // Find or create subscription record
    let subscription = await Subscription.findOne({ user: userId });
    
    if (!subscription) {
      subscription = new Subscription({ user: userId });
    }

    // Update subscription details
    subscription.stripeCustomerId = customer;
    subscription.stripeSubscriptionId = stripeSubscription.id;
    subscription.stripePriceId = stripeSubscription.items.data[0]?.price?.id;
    subscription.plan = plan;
    subscription.status = stripeSubscription.status;
    subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
    subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
    subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;

    // Reset usage for new subscription
    subscription.usage = {
      currentMonth: 0,
      currentDay: 0,
      lastReset: new Date(),
      lastDayReset: new Date()
    };

    await subscription.save();

    // Dispatch webhook event
    try {
      await dispatchWebhook('subscription.created', {
        userId,
        plan,
        status: stripeSubscription.status,
        currentPeriodEnd: subscription.currentPeriodEnd
      }, userId);
    } catch (webhookError) {
      logger.warn('Failed to dispatch subscription webhook', { error: webhookError.message });
    }

    logger.info('Developer subscription activated', { userId, plan, subscriptionId: stripeSubscription.id });
  } catch (error) {
    logger.error('Error handling dev subscription creation', { error: error.message, subscriptionId: stripeSubscription.id });
  }
}

/**
 * Handle developer API subscription update (upgrade/downgrade)
 */
async function handleDevSubscriptionUpdated(stripeSubscription) {
  logger.info('Developer API subscription updated', { subscriptionId: stripeSubscription.id });

  const { metadata } = stripeSubscription;
  const userId = metadata?.userId;
  const newPlan = metadata?.plan;

  try {
    const subscription = await Subscription.findOne({ 
      stripeSubscriptionId: stripeSubscription.id 
    });

    if (!subscription) {
      logger.error('Subscription not found for update', { subscriptionId: stripeSubscription.id });
      return;
    }

    const oldPlan = subscription.plan;
    
    // Update subscription
    subscription.status = stripeSubscription.status;
    subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
    subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
    subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;

    // Update plan if changed
    if (newPlan && newPlan !== oldPlan) {
      await subscription.updatePlan(newPlan, {
        subscriptionId: stripeSubscription.id,
        priceId: stripeSubscription.items.data[0]?.price?.id,
        currentPeriodEnd: stripeSubscription.current_period_end,
        currentPeriodStart: stripeSubscription.current_period_start
      });

      // Dispatch webhook for plan change
      try {
        await dispatchWebhook('subscription.updated', {
          userId: subscription.user,
          oldPlan,
          newPlan,
          status: stripeSubscription.status
        }, subscription.user);
      } catch (webhookError) {
        logger.warn('Failed to dispatch subscription update webhook', { error: webhookError.message });
      }

      logger.info('Developer subscription plan changed', { userId: subscription.user, oldPlan, newPlan });
    } else {
      await subscription.save();
    }

    // Handle cancellation scheduling
    if (stripeSubscription.cancel_at_period_end && !subscription.cancelAtPeriodEnd) {
      logger.info('Subscription scheduled for cancellation', { userId: subscription.user });
      
      try {
        await dispatchWebhook('subscription.canceling', {
          userId: subscription.user,
          plan: subscription.plan,
          cancelAt: subscription.currentPeriodEnd
        }, subscription.user);
      } catch (webhookError) {
        logger.warn('Failed to dispatch cancellation webhook', { error: webhookError.message });
      }
    }
  } catch (error) {
    logger.error('Error handling dev subscription update', { error: error.message, subscriptionId: stripeSubscription.id });
  }
}

/**
 * Handle developer API subscription deletion
 */
async function handleDevSubscriptionDeleted(stripeSubscription) {
  logger.info('Developer API subscription deleted', { subscriptionId: stripeSubscription.id });

  try {
    const subscription = await Subscription.findOne({ 
      stripeSubscriptionId: stripeSubscription.id 
    });

    if (!subscription) {
      logger.error('Subscription not found for deletion', { subscriptionId: stripeSubscription.id });
      return;
    }

    const userId = subscription.user;
    const oldPlan = subscription.plan;

    // Downgrade to free tier
    subscription.plan = 'free';
    subscription.status = 'canceled';
    subscription.stripeSubscriptionId = null;
    subscription.stripePriceId = null;
    subscription.cancelAtPeriodEnd = false;

    // Reset limits to free tier
    const freeLimits = Subscription.getPlanLimits('free');
    subscription.limits = freeLimits;

    await subscription.save();

    // Dispatch webhook
    try {
      await dispatchWebhook('subscription.canceled', {
        userId,
        oldPlan,
        newPlan: 'free'
      }, userId);
    } catch (webhookError) {
      logger.warn('Failed to dispatch cancellation webhook', { error: webhookError.message });
    }

    logger.info('Developer subscription cancelled, downgraded to free', { userId, oldPlan });
  } catch (error) {
    logger.error('Error handling dev subscription deletion', { error: error.message, subscriptionId: stripeSubscription.id });
  }
}

/**
 * Update payment method from Stripe subscription
 */
async function updatePaymentMethodFromStripe(subscription, stripeSubscription) {
  try {
    if (stripeSubscription.default_payment_method) {
      const paymentMethod = await stripe.paymentMethods.retrieve(
        stripeSubscription.default_payment_method
      );

      if (paymentMethod.card) {
        subscription.paymentMethod = {
          brand: paymentMethod.card.brand,
          last4: paymentMethod.card.last4,
          expMonth: paymentMethod.card.exp_month,
          expYear: paymentMethod.card.exp_year
        };
        await subscription.save();
      }
    }
  } catch (error) {
    logger.warn('Failed to update payment method', { error: error.message });
  }
}

export default router;