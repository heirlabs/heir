import Stripe from 'stripe';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../server/.env') });

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function createMorbidSubscriptions() {
  try {
    console.log('🚀 Creating Morbid AI subscription products and prices...\n');

    // Define subscription tiers with SKUs
    const subscriptions = [
      {
        name: 'Morbid AI Basic',
        description: 'Essential AI features for getting started',
        sku: 'MORBI-BASIC-002',
        monthlyPrice: 300, // $3.00/month in cents
        weeklyPrice: 100, // $1.00/week in cents
        features: [
          '50 AI conversations/month',
          'Basic estate planning tools',
          'Standard response time',
          'Community support'
        ]
      },
      {
        name: 'Morbid AI Pro',
        description: 'Professional features for power users',
        sku: 'MORBI-PRO-002',
        monthlyPrice: 1900, // $19.00/month in cents
        features: [
          '500 AI conversations/month',
          'Advanced estate planning tools',
          'Priority response time',
          'Smart contract templates',
          'Priority email support',
          'Custom beneficiary rules'
        ]
      },
      {
        name: 'Morbid AI Max',
        description: 'Maximum capabilities with unlimited access',
        sku: 'MORBI-MAX-001',
        monthlyPrice: 19900, // $199.00/month in cents
        features: [
          'Unlimited AI conversations',
          'White-label options',
          'API access',
          'Custom integrations',
          'Dedicated account manager',
          'SLA guarantee',
          'Multi-user management',
          'Advanced analytics',
          '24/7 priority support'
        ]
      }
    ];

    const createdProducts = [];

    for (const sub of subscriptions) {
      // Check if product already exists
      const existingProducts = await stripe.products.search({
        query: `metadata['sku']:'${sub.sku}'`,
      });

      let product;
      
      if (existingProducts.data.length > 0) {
        console.log(`✓ Product already exists: ${sub.name} (SKU: ${sub.sku})`);
        product = existingProducts.data[0];
        
        // Update product details if needed
        product = await stripe.products.update(product.id, {
          name: sub.name,
          description: sub.description,
          metadata: {
            sku: sub.sku,
            tier: sub.name.toLowerCase().includes('basic') ? 'basic' : 
                  sub.name.toLowerCase().includes('pro') ? 'pro' : 'enterprise',
            features: JSON.stringify(sub.features)
          }
        });
        console.log(`  Updated product details\n`);
      } else {
        // Create new product
        product = await stripe.products.create({
          name: sub.name,
          description: sub.description,
          metadata: {
            sku: sub.sku,
            tier: sub.name.toLowerCase().includes('basic') ? 'basic' : 
                  sub.name.toLowerCase().includes('pro') ? 'pro' : 'enterprise',
            features: JSON.stringify(sub.features)
          }
        });
        console.log(`✓ Created product: ${sub.name}`);
        console.log(`  SKU: ${sub.sku}`);
        console.log(`  Product ID: ${product.id}\n`);
      }

      // Check if price already exists for this product
      const existingPrices = await stripe.prices.list({
        product: product.id,
        active: true,
      });

      let monthlyPrice, weeklyPrice, yearPrice;

      // Create weekly price for Basic tier
      if (sub.weeklyPrice) {
        const existingWeeklyPrice = existingPrices.data.find(p => 
          p.recurring?.interval === 'week' && 
          p.unit_amount === sub.weeklyPrice
        );

        if (existingWeeklyPrice) {
          console.log(`  ✓ Weekly price already exists: $${sub.weeklyPrice / 100}/week`);
          weeklyPrice = existingWeeklyPrice;
        } else {
          weeklyPrice = await stripe.prices.create({
            product: product.id,
            unit_amount: sub.weeklyPrice,
            currency: 'usd',
            recurring: {
              interval: 'week',
            },
            metadata: {
              sku: sub.sku,
              billing_type: 'weekly'
            }
          });
          console.log(`  ✓ Created weekly price: $${sub.weeklyPrice / 100}/week`);
          console.log(`    Price ID: ${weeklyPrice.id}`);
        }
      }

      // Create monthly price
      const existingMonthlyPrice = existingPrices.data.find(p => 
        p.recurring?.interval === 'month' && 
        p.unit_amount === sub.monthlyPrice
      );
      
      if (existingMonthlyPrice) {
        console.log(`  ✓ Monthly price already exists: $${sub.monthlyPrice / 100}/month`);
        monthlyPrice = existingMonthlyPrice;
      } else {
        monthlyPrice = await stripe.prices.create({
          product: product.id,
          unit_amount: sub.monthlyPrice,
          currency: 'usd',
          recurring: {
            interval: 'month',
          },
          metadata: {
            sku: sub.sku,
            billing_type: 'monthly'
          }
        });
        console.log(`  ✓ Created monthly price: $${sub.monthlyPrice / 100}/month`);
        console.log(`    Price ID: ${monthlyPrice.id}`);
      }

      // Create annual price with appropriate scaling
      let annualPrice;
      let discountPercentage;
      
      if (sub.weeklyPrice) {
        // For Basic: Annual is based on weekly ($1/week * 52 weeks = $52/year)
        annualPrice = sub.weeklyPrice * 52;
        discountPercentage = Math.round((1 - (annualPrice / (sub.monthlyPrice * 12))) * 100);
      } else {
        // For Pro and Max: 15% discount on annual
        annualPrice = Math.floor(sub.monthlyPrice * 12 * 0.85);
        discountPercentage = 15;
      }

      const existingAnnualPrice = existingPrices.data.find(p => 
        p.recurring?.interval === 'year' && 
        p.unit_amount === annualPrice
      );
      
      if (existingAnnualPrice) {
        console.log(`  ✓ Annual price already exists: $${annualPrice / 100}/year${discountPercentage > 0 ? ` (${discountPercentage}% discount)` : ''}`);
        yearPrice = existingAnnualPrice;
      } else {
        yearPrice = await stripe.prices.create({
          product: product.id,
          unit_amount: annualPrice,
          currency: 'usd',
          recurring: {
            interval: 'year',
          },
          metadata: {
            sku: sub.sku,
            billing_type: 'annual',
            discount: `${discountPercentage}%`
          }
        });
        console.log(`  ✓ Created annual price: $${annualPrice / 100}/year${discountPercentage > 0 ? ` (${discountPercentage}% discount)` : ''}`);
        console.log(`    Price ID: ${yearPrice.id}`);
      }

      console.log(`  Features:`);
      sub.features.forEach(feature => {
        console.log(`    • ${feature}`);
      });
      console.log('');

      createdProducts.push({
        product,
        weeklyPrice: weeklyPrice,
        monthlyPrice: monthlyPrice,
        annualPrice: yearPrice,
        sku: sub.sku,
        features: sub.features
      });
    }

    // Create a summary JSON file for reference
    const summary = {
      created_at: new Date().toISOString(),
      environment: process.env.STRIPE_SECRET_KEY.startsWith('sk_live') ? 'production' : 'test',
      products: createdProducts.map(p => ({
        name: p.product.name,
        product_id: p.product.id,
        sku: p.sku,
        weekly_price_id: p.weeklyPrice?.id || null,
        weekly_price: p.weeklyPrice ? p.weeklyPrice.unit_amount / 100 : null,
        monthly_price_id: p.monthlyPrice.id,
        monthly_price: p.monthlyPrice.unit_amount / 100,
        annual_price_id: p.annualPrice.id,
        annual_price: p.annualPrice.unit_amount / 100,
        features: p.features
      }))
    };

    // Save summary to file
    const summaryPath = path.join(__dirname, 'morbid-stripe-products.json');
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ All Morbid AI subscription products created successfully!');
    console.log(`📄 Summary saved to: ${summaryPath}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Display integration code snippet
    console.log('Integration snippet for your application:\n');
    console.log('```javascript');
    console.log('// Morbid AI Subscription Price IDs');
    console.log('const SUBSCRIPTION_PRICES = {');
    createdProducts.forEach(p => {
      const tierName = p.sku.split('-')[1].toUpperCase();
      console.log(`  ${tierName}: {`);
      if (p.weeklyPrice) {
        console.log(`    weekly: '${p.weeklyPrice.id}',`);
      }
      console.log(`    monthly: '${p.monthlyPrice.id}',`);
      console.log(`    annual: '${p.annualPrice.id}',`);
      console.log(`    sku: '${p.sku}'`);
      console.log(`  },`);
    });
    console.log('};');
    console.log('```\n');

  } catch (error) {
    console.error('❌ Error creating subscriptions:', error.message);
    if (error.raw) {
      console.error('Raw error:', error.raw);
    }
    process.exit(1);
  }
}

// Run the setup
createMorbidSubscriptions();