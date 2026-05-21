import Stripe from 'stripe';
import Squad from '../models/Squad.js';
import SquadSubscription from '../models/SquadSubscription.js';
import { createLogger } from '../utils/logger.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const logger = createLogger('SquadStripeWebhook');

// Webhook endpoint secret for verifying Stripe signatures
const endpointSecret = process.env.STRIPE_SQUAD_WEBHOOK_SECRET;

export async function handleSquadStripeWebhook(req, res) {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      endpointSecret
    );
  } catch (err) {
    logger.error('Webhook signature verification failed', { error: err.message });
    return res.status(400).json({ error: 'Webhook signature verification failed' });
  }

  logger.info('Stripe webhook received', { type: event.type, id: event.id });

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutComplete(event.data.object);
        break;
        
      case 'customer.subscription.created':
        await handleSubscriptionCreated(event.data.object);
        break;
        
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;
        
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;
        
      case 'invoice.payment_succeeded':
        await handlePaymentSucceeded(event.data.object);
        break;
        
      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object);
        break;
        
      default:
        logger.debug('Unhandled webhook type', { type: event.type });
    }
    
    res.json({ received: true });
  } catch (error) {
    logger.error('Error processing webhook', { 
      error: error.message, 
      type: event.type 
    });
    res.status(500).json({ error: 'Webhook processing failed' });
  }
}

async function handleCheckoutComplete(session) {
  const { squadId, leaderId, currency } = session.metadata;
  
  if (!squadId) {
    logger.warn('Checkout completed without squadId', { sessionId: session.id });
    return;
  }
  
  logger.info('Checkout session completed', {
    squadId,
    customerId: session.customer,
    subscriptionId: session.subscription
  });
  
  // Subscription will be created/updated via subscription webhooks
  // Just log the successful checkout
}

async function handleSubscriptionCreated(subscription) {
  const { squadId, currency } = subscription.metadata;
  
  if (!squadId) {
    logger.warn('Subscription created without squadId', { 
      subscriptionId: subscription.id 
    });
    return;
  }
  
  // Get or create squad subscription
  let squadSub = await SquadSubscription.findOne({ squad: squadId });
  
  if (!squadSub) {
    squadSub = new SquadSubscription({ squad: squadId });
  }
  
  // Update subscription details
  squadSub.stripeCustomerId = subscription.customer;
  squadSub.stripeSubscriptionId = subscription.id;
  squadSub.stripePriceId = subscription.items.data[0]?.price.id;
  squadSub.status = subscription.status;
  squadSub.subscriptionType = 'premium';
  squadSub.currency = currency || 'USD';
  squadSub.monthlyPrice = subscription.items.data[0]?.price.unit_amount || 100;
  squadSub.currentPeriodStart = new Date(subscription.current_period_start * 1000);
  squadSub.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
  squadSub.cancelAtPeriodEnd = subscription.cancel_at_period_end;
  
  if (subscription.trial_end) {
    squadSub.trialEnd = new Date(subscription.trial_end * 1000);
  }
  
  // Get payment method details
  if (subscription.default_payment_method) {
    try {
      const paymentMethod = await stripe.paymentMethods.retrieve(
        subscription.default_payment_method
      );
      
      if (paymentMethod.card) {
        squadSub.paymentMethod = {
          brand: paymentMethod.card.brand,
          last4: paymentMethod.card.last4,
          expMonth: paymentMethod.card.exp_month,
          expYear: paymentMethod.card.exp_year
        };
      }
    } catch (error) {
      logger.error('Failed to retrieve payment method', { error: error.message });
    }
  }
  
  await squadSub.save();
  
  // Update squad
  const squad = await Squad.findById(squadId);
  if (squad) {
    squad.isPremium = true;
    squad.premiumExpiresAt = squadSub.currentPeriodEnd;
    
    if (!squad.premiumStats.firstSubscribed) {
      squad.premiumStats.firstSubscribed = new Date();
    }
    
    await squad.save();
  }
  
  logger.info('Squad subscription created', {
    squadId,
    subscriptionId: subscription.id,
    status: subscription.status
  });
}

async function handleSubscriptionUpdated(subscription) {
  const squadSub = await SquadSubscription.findOne({ 
    stripeSubscriptionId: subscription.id 
  });
  
  if (!squadSub) {
    logger.warn('Subscription updated but not found in database', {
      subscriptionId: subscription.id
    });
    return;
  }
  
  // Update subscription details
  squadSub.status = subscription.status;
  squadSub.currentPeriodStart = new Date(subscription.current_period_start * 1000);
  squadSub.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
  squadSub.cancelAtPeriodEnd = subscription.cancel_at_period_end;
  
  if (subscription.trial_end) {
    squadSub.trialEnd = new Date(subscription.trial_end * 1000);
  }
  
  // Update payment method if changed
  if (subscription.default_payment_method) {
    try {
      const paymentMethod = await stripe.paymentMethods.retrieve(
        subscription.default_payment_method
      );
      
      if (paymentMethod.card) {
        squadSub.paymentMethod = {
          brand: paymentMethod.card.brand,
          last4: paymentMethod.card.last4,
          expMonth: paymentMethod.card.exp_month,
          expYear: paymentMethod.card.exp_year
        };
      }
    } catch (error) {
      logger.error('Failed to retrieve payment method', { error: error.message });
    }
  }
  
  await squadSub.save();
  
  // Update squad
  const squad = await Squad.findById(squadSub.squad);
  if (squad) {
    const isActive = squadSub.isActive();
    squad.isPremium = isActive;
    squad.premiumExpiresAt = isActive ? squadSub.currentPeriodEnd : null;
    
    if (!isActive) {
      // Clear powerups if subscription is no longer active
      squad.activePowerups = [];
    }
    
    await squad.save();
  }
  
  logger.info('Squad subscription updated', {
    squadId: squadSub.squad,
    subscriptionId: subscription.id,
    status: subscription.status,
    cancelAtPeriodEnd: subscription.cancel_at_period_end
  });
}

async function handleSubscriptionDeleted(subscription) {
  const squadSub = await SquadSubscription.findOne({ 
    stripeSubscriptionId: subscription.id 
  });
  
  if (!squadSub) {
    logger.warn('Subscription deleted but not found in database', {
      subscriptionId: subscription.id
    });
    return;
  }
  
  // Update subscription status
  squadSub.status = 'canceled';
  squadSub.subscriptionType = 'free';
  squadSub.activePowerups = [];
  await squadSub.save();
  
  // Update squad
  const squad = await Squad.findById(squadSub.squad);
  if (squad) {
    squad.isPremium = false;
    squad.premiumExpiresAt = null;
    squad.activePowerups = [];
    await squad.save();
  }
  
  logger.info('Squad subscription canceled', {
    squadId: squadSub.squad,
    subscriptionId: subscription.id
  });
}

async function handlePaymentSucceeded(invoice) {
  const subscriptionId = invoice.subscription;
  
  if (!subscriptionId) {
    return; // One-time payment, not a subscription
  }
  
  const squadSub = await SquadSubscription.findOne({ 
    stripeSubscriptionId: subscriptionId 
  });
  
  if (!squadSub) {
    logger.warn('Payment succeeded but subscription not found', {
      subscriptionId,
      invoiceId: invoice.id
    });
    return;
  }
  
  // Track successful payment
  squadSub.stats.totalMonthsSubscribed++;
  await squadSub.save();
  
  // Update squad stats
  const squad = await Squad.findById(squadSub.squad);
  if (squad) {
    squad.premiumStats.totalMonthsSubscribed++;
    await squad.save();
  }
  
  logger.info('Squad subscription payment succeeded', {
    squadId: squadSub.squad,
    invoiceId: invoice.id,
    amount: invoice.amount_paid
  });
}

async function handlePaymentFailed(invoice) {
  const subscriptionId = invoice.subscription;
  
  if (!subscriptionId) {
    return;
  }
  
  const squadSub = await SquadSubscription.findOne({ 
    stripeSubscriptionId: subscriptionId 
  });
  
  if (!squadSub) {
    logger.warn('Payment failed but subscription not found', {
      subscriptionId,
      invoiceId: invoice.id
    });
    return;
  }
  
  // Update status to past_due
  squadSub.status = 'past_due';
  await squadSub.save();
  
  // Update squad
  const squad = await Squad.findById(squadSub.squad);
  if (squad) {
    // Keep premium active during grace period but mark as at risk
    // Stripe will retry payment automatically
  }
  
  logger.warn('Squad subscription payment failed', {
    squadId: squadSub.squad,
    invoiceId: invoice.id,
    attemptCount: invoice.attempt_count
  });
  
  // Could send notification to squad leader here
}

export default handleSquadStripeWebhook;