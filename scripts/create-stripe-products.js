#!/usr/bin/env node

/**
 * Create Stripe Products Script
 * Direct API approach to create heir.es products
 */

import dotenv from 'dotenv';
import Stripe from 'stripe';

// Load environment variables
dotenv.config({ path: '.env.local' });

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('❌ STRIPE_SECRET_KEY not found in environment');
  process.exit(1);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PRODUCTS = [
  {
    id: 'prod_timer_credit',
    name: 'Timer Reset Credit',
    description: 'Single timer reset for Dead Man\'s Switch',
    type: 'service',
    metadata: {
      type: 'credit',
      creditType: 'timer',
      creditsGranted: '1'
    },
    prices: [
      { id: 'price_timer_single', amount: 499, metadata: { credits: '1' } },
      { id: 'price_timer_pack5', amount: 2299, metadata: { credits: '5' } },
      { id: 'price_timer_pack10', amount: 4499, metadata: { credits: '10' } }
    ]
  },
  {
    id: 'prod_gas_credit',
    name: 'Gas Credits',
    description: 'Credits for blockchain transaction fees',
    type: 'service',
    metadata: {
      type: 'credit',
      creditType: 'gas'
    }
    // Dynamic pricing - no preset prices
  },
  {
    id: 'prod_basic_plan',
    name: 'Basic Plan',
    description: '2 Trusts, 50 timer credits/month, $100 gas credits',
    type: 'service',
    metadata: {
      type: 'subscription',
      plan: 'basic',
      trusts: '2',
      timerCredits: '50',
      gasCredits: '100'
    },
    prices: [
      { 
        id: 'price_basic_monthly', 
        amount: 4999, 
        recurring: { interval: 'month' } 
      },
      { 
        id: 'price_basic_annual', 
        amount: 53749, 
        recurring: { interval: 'year' } 
      }
    ]
  },
  {
    id: 'prod_family_plan',
    name: 'Family Plan',
    description: '5 Trusts, 200 timer credits/month, $500 gas credits',
    type: 'service',
    metadata: {
      type: 'subscription',
      plan: 'family',
      trusts: '5',
      timerCredits: '200',
      gasCredits: '500'
    },
    prices: [
      { 
        id: 'price_family_monthly', 
        amount: 14999, 
        recurring: { interval: 'month' } 
      },
      { 
        id: 'price_family_annual', 
        amount: 161249, 
        recurring: { interval: 'year' } 
      }
    ]
  },
  {
    id: 'prod_estate_plan',
    name: 'Estate Plan',
    description: '20 Trusts, Unlimited timer credits, $5,000 gas credits',
    type: 'service',
    metadata: {
      type: 'subscription',
      plan: 'estate',
      trusts: '20',
      timerCredits: 'unlimited',
      gasCredits: '5000'
    },
    prices: [
      { 
        id: 'price_estate_monthly', 
        amount: 199999, 
        recurring: { interval: 'month' } 
      },
      { 
        id: 'price_estate_annual', 
        amount: 2149949, 
        recurring: { interval: 'year' } 
      }
    ]
  }
];

async function createOrUpdateProduct(productConfig) {
  try {
    // Check if product exists
    let product;
    try {
      product = await stripe.products.retrieve(productConfig.id);
      console.log(`✅ Product "${productConfig.name}" already exists`);
    } catch (error) {
      // Product doesn't exist, create it
      product = await stripe.products.create({
        id: productConfig.id,
        name: productConfig.name,
        description: productConfig.description,
        type: productConfig.type,
        metadata: productConfig.metadata
      });
      console.log(`✅ Created product: "${productConfig.name}"`);
    }

    // Create prices if they exist
    if (productConfig.prices) {
      for (const priceConfig of productConfig.prices) {
        try {
          await stripe.prices.retrieve(priceConfig.id);
          console.log(`   Price "${priceConfig.id}" already exists`);
        } catch (error) {
          // Price doesn't exist, create it
          const priceData = {
            product: productConfig.id,
            currency: 'usd',
            unit_amount: priceConfig.amount,
            lookup_key: priceConfig.id,
            metadata: priceConfig.metadata || {}
          };

          if (priceConfig.recurring) {
            priceData.recurring = priceConfig.recurring;
          }

          await stripe.prices.create(priceData);
          console.log(`   ✅ Created price: $${priceConfig.amount / 100} (${priceConfig.id})`);
        }
      }
    }

    return product;
  } catch (error) {
    console.error(`❌ Failed to create product "${productConfig.name}":`, error.message);
    throw error;
  }
}

async function main() {
  try {
    console.log('🚀 Creating heir.es products in Stripe...\n');
    
    for (const productConfig of PRODUCTS) {
      await createOrUpdateProduct(productConfig);
      console.log(''); // Empty line for readability
    }
    
    console.log('✅ All heir.es products have been created/updated successfully!');
    
  } catch (error) {
    console.error('❌ Script failed:', error.message);
    process.exit(1);
  }
}

main();