import express from 'express';
import Stripe from 'stripe';
import jwt from 'jsonwebtoken';
import Squad from '../models/Squad.js';
import SquadSubscription from '../models/SquadSubscription.js';
import WaitlistEntry from '../models/WaitlistEntry.js';
import ipGeolocationService from '../services/ipGeolocationService.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('SquadSubscription');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
  maxNetworkRetries: 2,
  timeout: 10000
});
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-secret-key-ONLY-for-development' : undefined);
const getStripeClient = (req) => req?.app?.locals?.stripe || stripe;

// Auth middleware
const getWaitlistToken = (req) => {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.replace('Bearer ', '').trim();
  }
  return req.cookies?.heir_waitlist || null;
};

const requireWaitlistAuth = (req, res, next) => {
  const token = getWaitlistToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'waitlist') {
      return res.status(401).json({ error: 'Invalid token type' });
    }
    req.waitlistId = decoded.entryId || decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Require squad leadership
const requireSquadLeader = async (req, res, next) => {
  try {
    const { squadId } = req.params;
    const squad = await Squad.findById(squadId);
    
    if (!squad) {
      return res.status(404).json({ error: 'Squad not found' });
    }
    
    if (squad.createdBy.toString() !== req.waitlistId) {
      return res.status(403).json({ error: 'Only squad leader can manage subscription' });
    }
    
    req.squad = squad;
    next();
  } catch (error) {
    logger.error('Error checking squad leadership', { error: error.message });
    res.status(500).json({ error: 'Failed to verify permissions' });
  }
};

// GET /api/squad/:squadId/subscription - Get subscription status
router.get('/:squadId/subscription', requireWaitlistAuth, async (req, res) => {
  try {
    // Validate squadId
    if (!req.params.squadId || !req.params.squadId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid squad ID format' });
    }
    const { squadId } = req.params;
    
    const squad = await Squad.findById(squadId);
    if (!squad) {
      return res.status(404).json({ error: 'Squad not found' });
    }
    
    // Check if user is a member of the squad
    const entry = await WaitlistEntry.findById(req.waitlistId);
    if (!entry || entry.squadId?.toString() !== squadId) {
      return res.status(403).json({ error: 'Not a member of this squad' });
    }
    
    // Get or create subscription
    const subscription = await SquadSubscription.getOrCreate(squadId);
    
    // Sync with Stripe if subscription exists
    if (subscription.stripeSubscriptionId) {
      try {
        const stripeClient = getStripeClient(req);
        const stripeSubscription = await stripeClient.subscriptions.retrieve(
          subscription.stripeSubscriptionId
        );
        
        if (stripeSubscription.status !== subscription.status) {
          subscription.status = stripeSubscription.status;
          subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
          subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;
          await subscription.save();
        }
      } catch (stripeError) {
        logger.warn('Failed to sync with Stripe', { error: stripeError.message });
      }
    }
    
    // Update squad premium status
    if (squad.isPremium !== subscription.isActive()) {
      squad.isPremium = subscription.isActive();
      squad.premiumExpiresAt = subscription.currentPeriodEnd;
      squad.activePowerups = subscription.activePowerups.map(p => p.type);
      await squad.save();
    }
    
    res.json({
      success: true,
      data: {
        subscriptionType: subscription.subscriptionType,
        status: subscription.status,
        isActive: subscription.isActive(),
        currentPeriodEnd: subscription.currentPeriodEnd,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        activePowerups: subscription.activePowerups,
        dailyLoginStreak: subscription.dailyLoginStreak,
        canClaimDailyBonus: subscription.canClaimDailyBonus(),
        stats: subscription.stats,
        features: {
          pointsMultiplier: subscription.getPointsMultiplier(),
          hasStreakInsurance: subscription.hasStreakInsurance(),
          extraMemberSlots: subscription.getExtraMemberSlots(),
          extraInventorySlots: subscription.getExtraInventorySlots(),
          dailyItemDrops: subscription.getDailyItemDrops()
        }
      }
    });
  } catch (error) {
    logger.error('Error fetching subscription', { 
      error: error.message,
      stack: error.stack,
      squadId: req.params.squadId,
      userId: req.waitlistId
    });
    res.status(500).json({ 
      error: 'Failed to fetch subscription',
      requestId: req.id || Date.now().toString()
    });
  }
});

// GET /api/squad/:squadId/subscription/pricing - Get location-based pricing
router.get('/:squadId/subscription/pricing', requireWaitlistAuth, async (req, res) => {
  try {
    const pricing = await ipGeolocationService.getPricingForRequest(req);
    
    res.json({
      success: true,
      data: {
        currency: pricing.currency,
        amount: pricing.amount,
        displayAmount: pricing.displayAmount,
        country: pricing.country,
        symbol: pricing.symbol
      }
    });
  } catch (error) {
    logger.error('Error getting pricing', { 
      error: error.message,
      stack: error.stack,
      squadId: req.params.squadId
    });
    // Graceful fallback to USD pricing
    res.status(200).json({ 
      success: true,
      // Fallback to USD
      data: {
        currency: 'USD',
        amount: 100,
        displayAmount: '$1',
        symbol: '$'
      }
    });
  }
});

// POST /api/squad/:squadId/subscription/checkout - Create Stripe checkout session
router.post('/:squadId/subscription/checkout', requireWaitlistAuth, requireSquadLeader, async (req, res) => {
  try {
    const { squadId } = req.params;
    const squad = req.squad;
    const stripeClient = getStripeClient(req);
    
    // Get subscription
    let subscription = await SquadSubscription.getOrCreate(squadId);
    
    // Check if already has active subscription
    if (subscription.isActive()) {
      return res.status(400).json({ 
        error: 'Squad already has an active subscription' 
      });
    }
    
    // Get location-based pricing
    const pricing = await ipGeolocationService.getPricingForRequest(req);
    
    // Get or create Stripe customer
    let customerId = subscription.stripeCustomerId;
    if (!customerId) {
      const entry = await WaitlistEntry.findById(req.waitlistId);
      const customer = await stripeClient.customers.create({
        email: entry?.email,
        metadata: {
          squadId: squadId,
          squadName: squad.name,
          leaderId: req.waitlistId
        }
      });
      customerId = customer.id;
      subscription.stripeCustomerId = customerId;
      await subscription.save();
    }
    
    // Create checkout session
    const session = await stripeClient.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: pricing.currency.toLowerCase(),
          product_data: {
            name: 'Squad Premium',
            description: '3 Major Powerups + Daily Login Bonuses for your squad',
            images: ['https://heir.es/squad-premium.png']
          },
          unit_amount: pricing.amount,
          recurring: {
            interval: 'month'
          }
        },
        quantity: 1
      }],
      mode: 'subscription',
      success_url: `${process.env.CLIENT_URL}/squad/subscription?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/squad/subscription?canceled=true`,
      metadata: {
        squadId: squadId,
        leaderId: req.waitlistId,
        currency: pricing.currency
      },
      subscription_data: {
        metadata: {
          squadId: squadId,
          leaderId: req.waitlistId,
          currency: pricing.currency
        }
      },
      // Allow promotion codes
      allow_promotion_codes: true
    });
    
    logger.info('Created checkout session', { 
      squadId, 
      sessionId: session.id,
      currency: pricing.currency,
      country: pricing.country 
    });
    
    res.json({
      success: true,
      data: {
        sessionId: session.id,
        url: session.url
      }
    });
  } catch (error) {
    logger.error('Error creating checkout session', { error: error.message });
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// POST /api/squad/:squadId/subscription/portal - Create customer portal session
router.post('/:squadId/subscription/portal', requireWaitlistAuth, requireSquadLeader, async (req, res) => {
  try {
    const { squadId } = req.params;
    const stripeClient = getStripeClient(req);
    
    const subscription = await SquadSubscription.findOne({ squad: squadId });
    
    if (!subscription?.stripeCustomerId) {
      return res.status(400).json({
        error: 'No subscription found for this squad'
      });
    }
    
    const session = await stripeClient.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${process.env.CLIENT_URL}/squad/subscription`
    });
    
    res.json({
      success: true,
      data: {
        url: session.url
      }
    });
  } catch (error) {
    logger.error('Error creating portal session', { error: error.message });
    res.status(500).json({ error: 'Failed to create portal session' });
  }
});

// POST /api/squad/:squadId/subscription/powerups - Activate/deactivate powerups
router.post('/:squadId/subscription/powerups', requireWaitlistAuth, requireSquadLeader, async (req, res) => {
  try {
    const { squadId } = req.params;
    const { powerups } = req.body; // Array of powerup types to activate
    
    if (!Array.isArray(powerups) || powerups.length === 0 || powerups.length > 3) {
      return res.status(400).json({ 
        error: 'Must select 1-3 powerups' 
      });
    }
    
    const validPowerups = ['squad_accelerator', 'squad_arsenal', 'elite_status'];
    if (!powerups.every(p => validPowerups.includes(p))) {
      return res.status(400).json({ 
        error: 'Invalid powerup type' 
      });
    }
    
    const subscription = await SquadSubscription.findOne({ squad: squadId });
    
    if (!subscription || !subscription.isActive()) {
      return res.status(400).json({ 
        error: 'Active premium subscription required' 
      });
    }
    
    // Clear current powerups
    subscription.activePowerups = [];
    
    // Activate new powerups
    for (const powerupType of powerups) {
      subscription.activatePowerup(powerupType);
    }
    
    await subscription.save();
    
    // Update squad
    const squad = await Squad.findById(squadId);
    squad.activePowerups = powerups;
    await squad.save();
    
    logger.info('Powerups updated', { squadId, powerups });
    
    res.json({
      success: true,
      data: {
        activePowerups: subscription.activePowerups,
        features: {
          pointsMultiplier: subscription.getPointsMultiplier(),
          hasStreakInsurance: subscription.hasStreakInsurance(),
          extraMemberSlots: subscription.getExtraMemberSlots(),
          extraInventorySlots: subscription.getExtraInventorySlots(),
          dailyItemDrops: subscription.getDailyItemDrops()
        }
      }
    });
  } catch (error) {
    logger.error('Error updating powerups', { error: error.message });
    res.status(500).json({ error: error.message || 'Failed to update powerups' });
  }
});

// POST /api/squad/:squadId/daily-bonus - Claim daily login bonus
router.post('/:squadId/daily-bonus', requireWaitlistAuth, async (req, res) => {
  try {
    const { squadId } = req.params;
    
    // Verify user is in a premium squad
    const entry = await WaitlistEntry.findById(req.waitlistId);
    if (!entry || entry.squadId?.toString() !== squadId) {
      return res.status(403).json({ error: 'Not a member of this squad' });
    }
    
    const subscription = await SquadSubscription.findOne({ squad: squadId });
    if (!subscription || !subscription.isActive()) {
      return res.status(400).json({ 
        error: 'Squad must have active premium subscription' 
      });
    }
    
    // Check if already claimed today
    if (!subscription.canClaimDailyBonus()) {
      return res.status(400).json({ 
        error: 'Daily bonus already claimed today',
        nextClaimAt: getNextDailyBonusTime(subscription.lastDailyBonus)
      });
    }
    
    // Check if user needs to reset streak (missed more than 1 day)
    const now = new Date();
    if (subscription.lastDailyBonus) {
      const daysSinceLastClaim = Math.floor((now - subscription.lastDailyBonus) / (1000 * 60 * 60 * 24));
      if (daysSinceLastClaim > 1) {
        subscription.dailyLoginStreak = 0;
      }
    }
    
    // Calculate rewards
    const rewards = subscription.calculateDailyBonus();
    
    // Update subscription
    subscription.dailyLoginStreak = Math.min(subscription.dailyLoginStreak + 1, 30);
    subscription.lastDailyBonus = now;
    subscription.dailyBonusHistory.push({
      day: subscription.dailyLoginStreak,
      claimedAt: now,
      rewards
    });
    
    // Keep only last 30 days of history
    if (subscription.dailyBonusHistory.length > 30) {
      subscription.dailyBonusHistory = subscription.dailyBonusHistory.slice(-30);
    }
    
    await subscription.save();
    
    // Give rewards to user
    entry.points = (entry.points || 0) + rewards.points;
    entry.dailyLoginStreak = subscription.dailyLoginStreak;
    entry.lastDailyLogin = now;
    entry.totalLoginBonusPoints = (entry.totalLoginBonusPoints || 0) + rewards.points;
    
    // Add items to squad inventory
    if (rewards.items.length > 0) {
      const squad = await Squad.findById(squadId);
      for (const item of rewards.items) {
        squad.addItem(item.type, item.quantity);
      }
      await squad.save();
    }
    
    await entry.save();
    
    logger.info('Daily bonus claimed', {
      userId: req.waitlistId,
      squadId,
      streak: subscription.dailyLoginStreak,
      rewards
    });
    
    res.json({
      success: true,
      data: {
        streak: subscription.dailyLoginStreak,
        rewards,
        nextMilestone: getNextDailyMilestone(subscription.dailyLoginStreak),
        totalPoints: entry.points
      }
    });
  } catch (error) {
    logger.error('Error claiming daily bonus', { error: error.message });
    res.status(500).json({ error: 'Failed to claim daily bonus' });
  }
});

// Helper functions
function getNextDailyBonusTime(lastClaim) {
  if (!lastClaim) return new Date();
  
  const last = new Date(lastClaim);
  const nextDay = new Date(last);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  nextDay.setUTCHours(0, 0, 0, 0);
  
  return nextDay;
}

function getNextDailyMilestone(currentStreak) {
  const milestones = [7, 14, 30];
  for (const milestone of milestones) {
    if (currentStreak < milestone) {
      return {
        day: milestone,
        daysRemaining: milestone - currentStreak,
        reward: milestone === 7 ? '50 points + Streak Freeze' : 
                milestone === 14 ? '100 points + 2 Rare Items' :
                '250 points + Legendary Item'
      };
    }
  }
  return null;
}

/**
 * POST /webhooks/stripe
 * Handle Stripe webhook events for squad subscriptions
 */
router.post('/webhooks/stripe', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    const stripeClient = getStripeClient(req);
    event = stripeClient.webhooks.constructEvent(req.body, sig, process.env.STRIPE_SQUAD_WEBHOOK_SECRET);
  } catch (err) {
    logger.error('Webhook signature verification failed', {
      error: err.message,
      requestId: req.requestId
    });
    return res.status(400).json({
      success: false,
      error: 'Invalid webhook signature'
    });
  }

  const requestId = req.requestId;
  logger.info('Stripe webhook received', {
    type: event.type,
    eventId: event.id,
    requestId
  });

  try {
    const eventObject = event.data.object;
    
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = eventObject;
        const squadId = subscription.metadata.squadId;
        
        if (!squadId) {
          logger.warn('Subscription missing squadId metadata', { subscriptionId: subscription.id });
          break;
        }

        // Update subscription in database using transaction
        const result = await SquadTransactionManager.createSubscriptionWithTransaction(squadId, {
          stripeSubscriptionId: subscription.id,
          stripeCustomerId: subscription.customer,
          status: subscription.status,
          subscriptionType: subscription.status === 'active' ? 'premium' : 'free',
          currentPeriodStart: new Date(subscription.current_period_start * 1000),
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
          cancelAtPeriodEnd: subscription.cancel_at_period_end
        });

        squadMetrics.trackSubscriptionEvent(squadId, 'updated', {
          status: subscription.status,
          source: 'webhook'
        });
        
        logger.info('Squad subscription updated from webhook', {
          squadId,
          subscriptionId: subscription.id,
          status: subscription.status
        });
        
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = eventObject;
        const squadId = subscription.metadata.squadId;
        
        if (!squadId) {
          logger.warn('Deleted subscription missing squadId metadata', { subscriptionId: subscription.id });
          break;
        }

        // Cancel subscription using transaction
        await SquadTransactionManager.cancelSubscriptionWithTransaction(squadId);

        squadMetrics.trackSubscriptionEvent(squadId, 'canceled', {
          reason: 'stripe_deleted',
          source: 'webhook'
        });
        
        logger.info('Squad subscription canceled from webhook', {
          squadId,
          subscriptionId: subscription.id
        });
        
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = eventObject;
        const stripeClient = getStripeClient(req);
        const subscription = await stripeClient.subscriptions.retrieve(invoice.subscription);
        const squadId = subscription.metadata.squadId;
        
        if (!squadId) {
          logger.warn('Invoice missing squadId metadata', { 
            invoiceId: invoice.id,
            subscriptionId: subscription.id
          });
          break;
        }

        // Process successful payment
        await SquadTransactionManager.processPaymentWithTransaction(squadId, {
          amount: invoice.amount_paid,
          currency: invoice.currency,
          periodStart: new Date(subscription.current_period_start * 1000),
          periodEnd: new Date(subscription.current_period_end * 1000)
        });

        squadMetrics.trackPaymentEvent(squadId, 'succeeded', {
          amount: invoice.amount_paid,
          currency: invoice.currency
        });
        
        logger.info('Squad subscription payment succeeded', {
          squadId,
          invoiceId: invoice.id,
          amount: invoice.amount_paid
        });
        
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = eventObject;
        const stripeClient = getStripeClient(req);
        const subscription = await stripeClient.subscriptions.retrieve(invoice.subscription);
        const squadId = subscription.metadata.squadId;
        
        if (!squadId) {
          logger.warn('Failed invoice missing squadId metadata', { 
            invoiceId: invoice.id,
            subscriptionId: subscription.id
          });
          break;
        }

        squadMetrics.trackPaymentEvent(squadId, 'failed', {
          amount: invoice.amount_due,
          currency: invoice.currency,
          error: invoice.last_payment_error?.message
        });
        
        logger.error('Squad subscription payment failed', {
          squadId,
          invoiceId: invoice.id,
          error: invoice.last_payment_error?.message
        });
        
        break;
      }

      default:
        logger.debug('Unhandled webhook event type', { type: event.type });
    }

    res.json({ received: true });
  } catch (error) {
    logger.error('Error processing webhook', {
      error: error.message,
      eventType: event.type,
      eventId: event.id,
      requestId
    });
    
    res.status(500).json({
      success: false,
      error: 'Webhook processing failed'
    });
  }
});

export default router;