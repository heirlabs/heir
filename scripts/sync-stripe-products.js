#!/usr/bin/env node

/**
 * Sync Stripe Products Script
 * Creates/updates all heir.es products and prices in Stripe
 */

import dotenv from 'dotenv';
import { syncStripeProducts } from '../server/services/stripePricing.js';
import { createLogger } from '../server/utils/logger.js';

// Load environment variables
dotenv.config({ path: '.env.local' });

const logger = createLogger('StripeSync');

async function main() {
  try {
    logger.info('Starting Stripe products sync...');
    
    const result = await syncStripeProducts();
    
    if (result.success) {
      logger.info('✅ Stripe products sync completed successfully');
      console.log('✅ All heir.es products and prices have been created/updated in Stripe');
    } else {
      logger.error('❌ Stripe products sync failed');
      process.exit(1);
    }
  } catch (error) {
    logger.error('❌ Script failed', error);
    console.error('Error details:', error.message);
    process.exit(1);
  }
}

main();