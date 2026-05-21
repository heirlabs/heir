/**
 * Configuration for Credential Verification Service
 */

import dotenv from 'dotenv';
dotenv.config();

export const config = {
  // Server - Railway sets PORT automatically
  port: parseInt(process.env.PORT || process.env.VERIFIER_PORT || '3002', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // MongoDB
  mongoUri: process.env.VERIFIER_MONGODB_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/heirv3',
  mongoDbName: process.env.VERIFIER_MONGODB_DB_NAME || process.env.MONGODB_DB_NAME || 'heirv3',
  
  // Redis (for Bull queue)
  redisUrl: process.env.VERIFIER_REDIS_URL || process.env.REDIS_URL || 'redis://localhost:6379',
  
  // Main App Integration
  mainAppWebhookUrl: process.env.MAIN_APP_WEBHOOK_URL || 'http://localhost:3000/api/advisors/verification-callback',
  mainAppWebhookSecret: process.env.MAIN_APP_WEBHOOK_SECRET || 'dev-secret',
  
  // Enterprise APIs (future)
  certemyApiKey: process.env.CERTEMY_API_KEY || '',
  medallionApiKey: process.env.MEDALLION_API_KEY || '',
  
  // Rate Limiting
  rateLimits: {
    cpaVerify: { requests: 10, perSeconds: 60 },
    cfpBoard: { requests: 10, perSeconds: 60 },
    stateBar: { requests: 5, perSeconds: 60 }
  },
  
  // Job Queue Settings
  queue: {
    name: 'credential-verification',
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000
      },
      removeOnComplete: 100,
      removeOnFail: 50
    }
  },
  
  // Scraper Settings
  scraper: {
    timeout: 30000,
    headless: true,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  }
};

// Validate required config in production
export function validateConfig() {
  const errors = [];
  
  if (config.nodeEnv === 'production') {
    if (!process.env.VERIFIER_MONGODB_URI && !process.env.MONGODB_URI) {
      errors.push('VERIFIER_MONGODB_URI or MONGODB_URI is required in production');
    }
    if (!process.env.VERIFIER_REDIS_URL && !process.env.REDIS_URL) {
      errors.push('VERIFIER_REDIS_URL or REDIS_URL is required in production');
    }
    if (!process.env.MAIN_APP_WEBHOOK_SECRET || process.env.MAIN_APP_WEBHOOK_SECRET === 'dev-secret') {
      errors.push('MAIN_APP_WEBHOOK_SECRET must be set in production');
    }
  }
  
  if (errors.length > 0) {
    console.error('Configuration errors:');
    errors.forEach(err => console.error(`  - ${err}`));
    process.exit(1);
  }
}

export default config;

