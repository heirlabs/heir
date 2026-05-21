/**
 * Stripe Filing Routes
 * 
 * REST API endpoints for Stripe payment integration with filings.
 * Handles payment intents, 3D Secure authentication, and webhooks.
 */

import express from 'express';
import Stripe from 'stripe';
import Filing from '../models/Filing.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('StripeFilingRoutes');

// Initialize Stripe with secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-11-20.acacia'
});

/**
 * POST /api/stripe-filings/create-payment-intent
 * Create a payment intent for a filing
 */
router.post('/create-payment-intent', async (req, res) => {
  try {
    const { filingId, amount, currency = 'usd' } = req.body;

    if (!filingId || !amount) {
      return res.status(400).json({ 
        error: 'filingId and amount are required' 
      });
    }

    // Validate the filing exists and belongs to user
    const filing = await Filing.findById(filingId);
    if (!filing) {
      return res.status(404).json({ error: 'Filing not found' });
    }

    // Create payment intent with filing metadata
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        filingId: filing._id.toString(),
        filingType: filing.filingType,
        category: filing.category,
        userId: filing.userId.toString()
      },
      description: `Government Filing: ${filing.filingType} - ${filing.jurisdiction.state}`,
      receipt_email: filing.contactInfo?.email,
      setup_future_usage: 'off_session' // For future payments
    });

    // Update filing with payment intent info
    await Filing.findByIdAndUpdate(filingId, {
      'fees.paymentIntentId': paymentIntent.id,
      'fees.paymentStatus': 'pending'
    });

    logger.info('Payment intent created', { 
      filingId, 
      paymentIntentId: paymentIntent.id,
      amount 
    });

    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    });

  } catch (error) {
    logger.error('Error creating payment intent', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/stripe-filings/confirm-payment
 * Confirm a payment and update filing status
 */
router.post('/confirm-payment', async (req, res) => {
  try {
    const { paymentIntentId } = req.body;

    if (!paymentIntentId) {
      return res.status(400).json({ error: 'paymentIntentId is required' });
    }

    // Retrieve payment intent from Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ 
        error: 'Payment not successful',
        status: paymentIntent.status 
      });
    }

    const filingId = paymentIntent.metadata.filingId;
    
    // Update filing with payment completion
    const filing = await Filing.findByIdAndUpdate(filingId, {
      'fees.paymentStatus': 'completed',
      'fees.paymentIntentId': paymentIntentId,
      'fees.paidAt': new Date(),
      'fees.chargeId': paymentIntent.latest_charge,
      'fees.receiptUrl': paymentIntent.charges?.data?.[0]?.receipt_url,
      status: 'ready_for_submission',
      $push: {
        events: {
          type: 'payment_completed',
          message: 'Payment successfully processed',
          timestamp: new Date(),
          actor: 'stripe'
        }
      }
    }, { new: true });

    if (!filing) {
      return res.status(404).json({ error: 'Filing not found' });
    }

    logger.info('Payment confirmed', { filingId, paymentIntentId });

    res.json({
      success: true,
      filing: {
        id: filing._id,
        status: filing.status,
        fees: filing.fees
      }
    });

  } catch (error) {
    logger.error('Error confirming payment', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/stripe-filings/webhook
 * Handle Stripe webhooks for payment events
 */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    logger.error('Webhook signature verification failed', { error: err.message });
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentSucceeded(event.data.object);
        break;
      
      case 'payment_intent.payment_failed':
        await handlePaymentFailed(event.data.object);
        break;
      
      case 'payment_intent.requires_action':
        await handlePaymentRequiresAction(event.data.object);
        break;
      
      default:
        logger.info('Unhandled webhook event type', { type: event.type });
    }

    res.json({ received: true });
  } catch (error) {
    logger.error('Webhook handling error', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/stripe-filings/payment-methods/:customerId
 * Get saved payment methods for a customer
 */
router.get('/payment-methods/:customerId', async (req, res) => {
  try {
    const { customerId } = req.params;

    const paymentMethods = await stripe.paymentMethods.list({
      customer: customerId,
      type: 'card',
    });

    res.json({
      success: true,
      paymentMethods: paymentMethods.data.map(pm => ({
        id: pm.id,
        card: {
          brand: pm.card.brand,
          last4: pm.card.last4,
          exp_month: pm.card.exp_month,
          exp_year: pm.card.exp_year
        }
      }))
    });

  } catch (error) {
    logger.error('Error fetching payment methods', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

// =============================================================================
// Helper Functions
// =============================================================================

async function handlePaymentSucceeded(paymentIntent) {
  const filingId = paymentIntent.metadata.filingId;
  
  await Filing.findByIdAndUpdate(filingId, {
    'fees.paymentStatus': 'completed',
    'fees.paidAt': new Date(),
    'fees.chargeId': paymentIntent.latest_charge,
    status: 'ready_for_submission',
    $push: {
      events: {
        type: 'payment_succeeded',
        message: 'Payment completed via webhook',
        timestamp: new Date(),
        actor: 'stripe'
      }
    }
  });

  logger.info('Payment succeeded via webhook', { filingId, paymentIntentId: paymentIntent.id });
}

async function handlePaymentFailed(paymentIntent) {
  const filingId = paymentIntent.metadata.filingId;
  
  await Filing.findByIdAndUpdate(filingId, {
    'fees.paymentStatus': 'failed',
    'fees.failureReason': paymentIntent.last_payment_error?.message || 'Payment failed',
    $push: {
      events: {
        type: 'payment_failed',
        message: paymentIntent.last_payment_error?.message || 'Payment failed',
        timestamp: new Date(),
        actor: 'stripe'
      }
    }
  });

  logger.warn('Payment failed via webhook', { 
    filingId, 
    paymentIntentId: paymentIntent.id,
    error: paymentIntent.last_payment_error?.message 
  });
}

async function handlePaymentRequiresAction(paymentIntent) {
  const filingId = paymentIntent.metadata.filingId;
  
  await Filing.findByIdAndUpdate(filingId, {
    'fees.paymentStatus': 'requires_action',
    $push: {
      events: {
        type: 'payment_requires_action',
        message: '3D Secure authentication required',
        timestamp: new Date(),
        actor: 'stripe'
      }
    }
  });

  logger.info('Payment requires action', { filingId, paymentIntentId: paymentIntent.id });
}

export default router;