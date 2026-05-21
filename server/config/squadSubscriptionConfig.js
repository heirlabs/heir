// Squad Subscription Configuration
// All sensitive data externalized to environment variables

export const SQUAD_CONFIG = {
  // Stripe Configuration
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_SQUAD_WEBHOOK_SECRET,
    prices: {
      USD: process.env.STRIPE_SQUAD_PRICE_USD,
      EUR: process.env.STRIPE_SQUAD_PRICE_EUR
    },
    apiVersion: '2023-10-16',
    maxNetworkRetries: 2,
    timeout: 10000
  },
  
  // IP Geolocation
  ipGeolocation: {
    apiKey: process.env.IPGEO_API_KEY,
    fallbackCountry: 'US',
    fallbackCurrency: 'USD',
    timeout: 3000
  },
  
  // Subscription Limits
  limits: {
    maxPowerupsActive: 3,
    maxDailyLoginStreak: 30,
    dailyItemDrops: {
      free: 0,
      premium: 3
    },
    pointsMultiplier: {
      free: 1,
      premium: 2
    }
  },
  
  // Rate Limiting
  rateLimiting: {
    dailyBonus: {
      maxAttempts: 5,
      windowMs: 60 * 60 * 1000 // 1 hour
    },
    checkout: {
      maxAttempts: 3,
      windowMs: 15 * 60 * 1000 // 15 minutes
    },
    powerupChange: {
      maxAttempts: 10,
      windowMs: 60 * 60 * 1000 // 1 hour
    }
  },
  
  // Security
  security: {
    requireHttps: process.env.NODE_ENV === 'production',
    csrfEnabled: true,
    maxRequestSize: '10mb'
  },
  
  // Monitoring
  monitoring: {
    logLevel: process.env.LOG_LEVEL || 'info',
    sentryDsn: process.env.SENTRY_DSN,
    metricsEnabled: process.env.ENABLE_METRICS === 'true'
  }
};

// Validate required configuration
export function validateConfig() {
  const errors = [];
  
  if (!SQUAD_CONFIG.stripe.secretKey) {
    errors.push('STRIPE_SECRET_KEY is required');
  }
  
  if (!SQUAD_CONFIG.stripe.webhookSecret && process.env.NODE_ENV === 'production') {
    errors.push('STRIPE_SQUAD_WEBHOOK_SECRET is required in production');
  }
  
  if (!SQUAD_CONFIG.stripe.prices.USD || !SQUAD_CONFIG.stripe.prices.EUR) {
    errors.push('Stripe price IDs for USD and EUR are required');
  }
  
  if (errors.length > 0) {
    throw new Error(`Squad subscription configuration errors:\n${errors.join('\n')}`);
  }
  
  return true;
}

export default SQUAD_CONFIG;