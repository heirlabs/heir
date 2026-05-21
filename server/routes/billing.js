import express from 'express';
import Stripe from 'stripe';
import { dualAuthMiddleware as verifyAuth } from '../middleware/dualAuth.js';
import Subscription, { PlanLimits } from '../models/Subscription.js';
import { createLogger } from '../utils/logger.js';
import { sendEmail } from '../utils/email.js';

const router = express.Router();
const logger = createLogger('Billing');

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Stripe price IDs for each plan (set these in your environment)
const STRIPE_PRICES = {
  developer: process.env.STRIPE_PRICE_DEVELOPER,
  partner: process.env.STRIPE_PRICE_PARTNER
};

/**
 * GET /api/v1/billing/subscription
 * Get current user's subscription
 */
router.get('/subscription', verifyAuth, async (req, res) => {
  try {
    let subscription = await Subscription.findOne({ user: req.user._id });
    
    // Create default free subscription if none exists
    if (!subscription) {
      subscription = await Subscription.create({
        user: req.user._id,
        plan: 'free',
        status: 'active'
      });
    }
    
    // Check if we need to sync with Stripe
    if (subscription.stripeSubscriptionId) {
      try {
        const stripeSubscription = await stripe.subscriptions.retrieve(
          subscription.stripeSubscriptionId
        );
        
        // Update local status if needed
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
    
    res.json({
      success: true,
      data: {
        plan: subscription.plan,
        status: subscription.status,
        limits: subscription.getEffectiveLimits(),
        usage: {
          currentMonth: subscription.usage.currentMonth,
          currentDay: subscription.usage.currentDay,
          lastReset: subscription.usage.lastReset
        },
        currentPeriodEnd: subscription.currentPeriodEnd,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        paymentMethod: subscription.paymentMethod,
        enterprise: subscription.plan === 'enterprise' ? subscription.enterprise : undefined
      }
    });
  } catch (error) {
    logger.error('Error fetching subscription', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * GET /api/v1/billing/plans
 * Get available plans and pricing
 */
router.get('/plans', async (req, res) => {
  const plans = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      description: 'For trying out the API',
      limits: PlanLimits.free,
      features: [
        '100 requests per day',
        '3,000 requests per month',
        '1 API key',
        'Basic contract generation',
        'Community support'
      ]
    },
    {
      id: 'developer',
      name: 'Developer',
      price: 29,
      priceId: STRIPE_PRICES.developer,
      description: 'For individual developers',
      limits: PlanLimits.developer,
      features: [
        '500 requests per day',
        '10,000 requests per month',
        '5 API keys',
        'Webhook subscriptions',
        'All contract templates',
        'Email support'
      ]
    },
    {
      id: 'partner',
      name: 'Partner',
      price: 199,
      priceId: STRIPE_PRICES.partner,
      description: 'For businesses & integrators',
      popular: true,
      limits: PlanLimits.partner,
      features: [
        '5,000 requests per day',
        '100,000 requests per month',
        'Unlimited API keys',
        'Embeddable wizard',
        'White-label options',
        'Priority support',
        'Custom webhooks',
        'Usage analytics'
      ]
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      price: -1, // Custom pricing
      description: 'For large organizations',
      limits: PlanLimits.enterprise,
      features: [
        'Unlimited requests',
        'Dedicated infrastructure',
        'Custom integrations',
        'SLA guarantees',
        'Dedicated support',
        'On-premise deployment',
        'Custom contracts'
      ]
    }
  ];
  
  res.json({ success: true, data: plans });
});

/**
 * POST /api/v1/billing/checkout
 * Create Stripe checkout session for subscription
 */
router.post('/checkout', verifyAuth, async (req, res) => {
  try {
    const { plan } = req.body;
    
    if (!plan || !['developer', 'partner'].includes(plan)) {
      return res.status(400).json({
        success: false,
        error: { message: 'Invalid plan. Choose developer or partner.' }
      });
    }
    
    const priceId = STRIPE_PRICES[plan];
    if (!priceId) {
      return res.status(500).json({
        success: false,
        error: { message: 'Stripe price not configured for this plan' }
      });
    }
    
    // Get or create subscription record
    let subscription = await Subscription.findOne({ user: req.user._id });
    if (!subscription) {
      subscription = await Subscription.create({
        user: req.user._id,
        plan: 'free',
        status: 'active'
      });
    }
    
    // Get or create Stripe customer
    let customerId = subscription.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: req.user.email,
        metadata: {
          userId: req.user._id.toString()
        }
      });
      customerId = customer.id;
      subscription.stripeCustomerId = customerId;
      await subscription.save();
    }
    
    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{
        price: priceId,
        quantity: 1
      }],
      mode: 'subscription',
      success_url: `${process.env.CLIENT_URL}/developers/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/developers/billing?canceled=true`,
      metadata: {
        userId: req.user._id.toString(),
        plan
      },
      subscription_data: {
        metadata: {
          userId: req.user._id.toString(),
          plan
        }
      }
    });
    
    logger.info('Created checkout session', { userId: req.user._id, plan, sessionId: session.id });
    
    res.json({
      success: true,
      data: {
        sessionId: session.id,
        url: session.url
      }
    });
  } catch (error) {
    logger.error('Error creating checkout session', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * POST /api/v1/billing/portal
 * Create Stripe customer portal session
 */
router.post('/portal', verifyAuth, async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ user: req.user._id });
    
    if (!subscription?.stripeCustomerId) {
      return res.status(400).json({
        success: false,
        error: { message: 'No billing account found. Please subscribe first.' }
      });
    }
    
    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${process.env.CLIENT_URL}/developers/billing`
    });
    
    res.json({
      success: true,
      data: {
        url: session.url
      }
    });
  } catch (error) {
    logger.error('Error creating portal session', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * GET /api/v1/billing/invoices
 * Get user's invoice history
 */
router.get('/invoices', verifyAuth, async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ user: req.user._id });
    
    if (!subscription?.stripeCustomerId) {
      return res.json({ success: true, data: [] });
    }
    
    const invoices = await stripe.invoices.list({
      customer: subscription.stripeCustomerId,
      limit: 24 // Last 2 years of monthly invoices
    });
    
    const formattedInvoices = invoices.data.map(invoice => ({
      id: invoice.id,
      number: invoice.number,
      date: invoice.created * 1000,
      amount: invoice.amount_paid,
      currency: invoice.currency,
      status: invoice.status,
      description: invoice.lines.data[0]?.description || 'Subscription',
      invoicePdf: invoice.invoice_pdf,
      hostedUrl: invoice.hosted_invoice_url
    }));
    
    res.json({ success: true, data: formattedInvoices });
  } catch (error) {
    logger.error('Error fetching invoices', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * GET /api/v1/billing/usage
 * Get detailed usage statistics
 */
router.get('/usage', verifyAuth, async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ user: req.user._id });
    
    if (!subscription) {
      return res.json({
        success: true,
        data: {
          plan: 'free',
          limits: PlanLimits.free,
          usage: { currentMonth: 0, currentDay: 0 },
          percentUsed: 0,
          daysRemaining: 0
        }
      });
    }
    
    const limits = subscription.getEffectiveLimits();
    const percentUsed = limits.requestsPerMonth === -1 
      ? 0 
      : Math.round((subscription.usage.currentMonth / limits.requestsPerMonth) * 100);
    
    // Calculate days remaining in billing period
    const daysRemaining = subscription.currentPeriodEnd 
      ? Math.ceil((subscription.currentPeriodEnd - new Date()) / (1000 * 60 * 60 * 24))
      : 0;
    
    res.json({
      success: true,
      data: {
        plan: subscription.plan,
        limits,
        usage: {
          currentMonth: subscription.usage.currentMonth,
          currentDay: subscription.usage.currentDay,
          lastReset: subscription.usage.lastReset,
          lastDayReset: subscription.usage.lastDayReset
        },
        percentUsed,
        daysRemaining: Math.max(0, daysRemaining),
        currentPeriodEnd: subscription.currentPeriodEnd
      }
    });
  } catch (error) {
    logger.error('Error fetching usage', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * POST /api/v1/billing/contact-sales
 * Submit enterprise inquiry
 */
router.post('/contact-sales', verifyAuth, async (req, res) => {
  try {
    const { companyName, useCase, expectedVolume, message } = req.body;

    logger.info('Enterprise inquiry', {
      userId: req.user._id,
      email: req.user.email,
      companyName,
      useCase,
      expectedVolume,
      message
    });

    const salesEmail = process.env.SALES_EMAIL || 'sales@heir.es';
    const emailResult = await sendEmail({
      to: salesEmail,
      subject: `Enterprise Inquiry from ${companyName || req.user.email}`,
      text: [
        `New enterprise inquiry received:`,
        ``,
        `From: ${req.user.email}`,
        `Company: ${companyName || 'Not provided'}`,
        `Use Case: ${useCase || 'Not provided'}`,
        `Expected Volume: ${expectedVolume || 'Not provided'}`,
        `Message: ${message || 'No message'}`,
        ``,
        `User ID: ${req.user._id}`
      ].join('\n')
    });

    if (!emailResult.success) {
      logger.error('Failed to send enterprise inquiry email', { error: emailResult.error });
    }

    res.json({
      success: true,
      data: {
        message: emailResult.success
          ? 'Thank you for your interest! Our team will contact you within 24 hours.'
          : 'Your inquiry has been recorded. Our team will follow up shortly.',
        notificationSent: emailResult.success
      }
    });
  } catch (error) {
    logger.error('Error submitting enterprise inquiry', { error: error.message });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

export default router;

