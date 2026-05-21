import express from 'express';
import Stripe from 'stripe';

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const HEIR_PRODUCTS = [
  {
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
    prices: [
      { id: 'price_basic_monthly', amount: 4999, interval: 'month' },
      { id: 'price_basic_annual', amount: 53749, interval: 'year' }
    ]
  },
  {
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
    prices: [
      { id: 'price_family_monthly', amount: 14999, interval: 'month' },
      { id: 'price_family_annual', amount: 161249, interval: 'year' }
    ]
  },
  {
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
    prices: [
      { id: 'price_estate_monthly', amount: 199999, interval: 'month' },
      { id: 'price_estate_annual', amount: 2149949, interval: 'year' }
    ]
  },
  {
    id: 'prod_gas_credit',
    name: 'Gas Credits',
    description: 'Credits for blockchain transaction fees',
    metadata: { 
      type: 'credit', 
      creditType: 'gas' 
    }
    // No preset prices - dynamic pricing
  }
];

router.post('/create-products', async (req, res) => {
  try {
    const results = [];
    
    for (const productConfig of HEIR_PRODUCTS) {
      let product;
      
      // Create or get product
      try {
        product = await stripe.products.retrieve(productConfig.id);
        results.push({ 
          action: 'exists', 
          type: 'product', 
          name: productConfig.name,
          id: productConfig.id
        });
      } catch (error) {
        // Product doesn't exist, create it
        product = await stripe.products.create({
          id: productConfig.id,
          name: productConfig.name,
          description: productConfig.description,
          type: 'service',
          metadata: productConfig.metadata
        });
        results.push({ 
          action: 'created', 
          type: 'product', 
          name: productConfig.name,
          id: productConfig.id
        });
      }

      // Create prices if they exist
      if (productConfig.prices) {
        for (const priceConfig of productConfig.prices) {
          try {
            await stripe.prices.retrieve(priceConfig.id);
            results.push({ 
              action: 'exists', 
              type: 'price', 
              name: `$${priceConfig.amount / 100} ${priceConfig.interval}ly`,
              id: priceConfig.id
            });
          } catch (error) {
            // Price doesn't exist, create it
            const price = await stripe.prices.create({
              product: productConfig.id,
              currency: 'usd',
              unit_amount: priceConfig.amount,
              lookup_key: priceConfig.id,
              recurring: { interval: priceConfig.interval }
            });
            results.push({ 
              action: 'created', 
              type: 'price', 
              name: `$${priceConfig.amount / 100} ${priceConfig.interval}ly`,
              id: priceConfig.id
            });
          }
        }
      }
    }
    
    res.json({
      success: true,
      message: 'Heir.es products setup completed',
      results
    });
    
  } catch (error) {
    console.error('Error creating products:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create products',
      error: error.message
    });
  }
});

// Setup webhook endpoint info
router.get('/webhook-info', async (req, res) => {
  try {
    const endpoints = await stripe.webhookEndpoints.list();
    
    const heirWebhooks = endpoints.data.filter(endpoint => 
      endpoint.url.includes('heir.es') || endpoint.url.includes('localhost')
    );
    
    res.json({
      success: true,
      webhooks: heirWebhooks,
      recommendedUrl: `https://heir.es/api/webhooks/stripe`,
      localUrl: `http://localhost:3001/api/webhooks/stripe`,
      requiredEvents: [
        'payment_intent.succeeded',
        'payment_intent.payment_failed', 
        'customer.subscription.created',
        'customer.subscription.updated',
        'customer.subscription.deleted',
        'invoice.payment_succeeded',
        'invoice.payment_failed'
      ]
    });
    
  } catch (error) {
    console.error('Error fetching webhook info:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;