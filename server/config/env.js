import dotenv from 'dotenv';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('EnvConfig');

// Load environment variables
dotenv.config();

// Required environment variables
const requiredVars = {
  // Critical security
  JWT_SECRET: {
    required: true,
    sensitive: true,
    description: 'JWT signing secret (generate with: openssl rand -hex 32)'
  },
  
  // Database
  MONGODB_URI: {
    required: true,
    sensitive: true,
    description: 'MongoDB connection string'
  },
  MONGODB_DB_NAME: {
    required: false,
    default: 'heirv3',
    description: 'MongoDB database name'
  },
  DATABASE_URL: {
    required: false,
    sensitive: true,
    description: 'Postgres mirror connection string'
  },
  POSTGRES_MIRROR_ENABLED: {
    required: false,
    default: 'true',
    description: 'Enable MongoDB to Postgres mirror when DATABASE_URL is configured'
  },
  
  // Server
  PORT: {
    required: false,
    default: '3001',
    description: 'Server port'
  },
  NODE_ENV: {
    required: false,
    default: 'development',
    description: 'Node environment (development/production)'
  },
  
  // External services (optional but logged if missing)
  FRONTEND_URL: {
    required: false,
    description: 'Public frontend origin used for memoir resume and checkout links'
  },
  PINATA_JWT: {
    required: false,
    sensitive: true,
    description: 'Pinata IPFS JWT token'
  },
  PINATA_API_KEY: {
    required: false,
    sensitive: true,
    description: 'Pinata API key'
  },
  PINATA_API_SECRET: {
    required: false,
    sensitive: true,
    description: 'Pinata API secret'
  },
  TWILIO_ACCOUNT_SID: {
    required: false,
    sensitive: true,
    description: 'Twilio account SID'
  },
  TWILIO_AUTH_TOKEN: {
    required: false,
    sensitive: true,
    description: 'Twilio auth token'
  },
  SMTP_HOST: {
    required: false,
    description: 'SMTP host for email'
  },
  EMAIL_PASSWORD: {
    required: false,
    sensitive: true,
    description: 'SMTP password'
  },

  // Memoir book providers
  LULU_CLIENT_KEY: {
    required: false,
    sensitive: true,
    description: 'Lulu API client key for memoir book fulfillment'
  },
  LULU_CLIENT_SECRET: {
    required: false,
    sensitive: true,
    description: 'Lulu API client secret for memoir book fulfillment and webhook verification'
  },
  LULU_API_URL: {
    required: false,
    description: 'Lulu API base URL (production or sandbox)'
  },
  LULU_WEBHOOK_SECRET: {
    required: false,
    sensitive: true,
    description: 'Optional Lulu webhook signing secret override'
  },
  VENICE_IMAGE_URL: {
    required: false,
    description: 'Venice AI image generation endpoint for memoir art'
  },
  VENICE_API_KEY: {
    required: false,
    sensitive: true,
    description: 'Venice AI API key for memoir art generation'
  },
  VENICE_IMAGE_MODEL: {
    required: false,
    description: 'Venice AI image model for memoir art generation'
  },
  ENABLE_MEMOIR_REMINDERS: {
    required: false,
    default: 'true',
    description: 'Enable memoir draft reminder scheduler'
  },
  MEMOIR_BOOK_PROCESSOR_INTERVAL_MS: {
    required: false,
    default: '60000',
    description: 'Memoir order recovery worker interval in milliseconds'
  },
  CHROME_PATH: {
    required: false,
    description: 'Path to Chrome/Chromium executable for memoir PDF rendering'
  },
  BROWSER_WS_ENDPOINT: {
    required: false,
    sensitive: true,
    description: 'Remote browser websocket endpoint for memoir PDF rendering'
  },
  
  // Squad Subscription (Stripe)
  STRIPE_SECRET_KEY: {
    required: false,
    sensitive: true,
    description: 'Stripe secret key for squad subscriptions'
  },
  STRIPE_SQUAD_WEBHOOK_SECRET: {
    required: false,
    sensitive: true,
    description: 'Stripe webhook secret for squad subscription events'
  },
  STRIPE_SQUAD_PRICE_USD: {
    required: false,
    description: 'Stripe price ID for $1 USD squad premium'
  },
  STRIPE_SQUAD_PRICE_EUR: {
    required: false,
    description: 'Stripe price ID for €1 EUR squad premium'
  },
  IPGEO_API_KEY: {
    required: false,
    sensitive: true,
    description: 'IP geolocation API key for currency detection'
  },
  
  // Redis (for rate limiting)
  REDIS_URL: {
    required: false,
    sensitive: true,
    description: 'Redis URL for rate limiting and caching'
  },
  
  // Morbi H200 Chat
  MORBI_URL: {
    required: false,
    description: 'Morbi H200 API base URL (defaults to https://morbi.heir.es)'
  },
  STRIPE_MORBI_PRO_PRICE_ID: {
    required: false,
    description: 'Stripe price ID for Morbi Pro subscription ($19/mo)'
  },
  STRIPE_MORBI_MAX_PRICE_ID: {
    required: false,
    description: 'Stripe price ID for Morbi Max subscription ($199/mo)'
  },

  // Monitoring
  SLACK_WEBHOOK_URL: {
    required: false,
    sensitive: true,
    description: 'Slack webhook URL for alerts and notifications'
  },
  SENTRY_DSN: {
    required: false,
    sensitive: true,
    description: 'Sentry DSN for error tracking'
  },
  MONITORING_SECRET: {
    required: false,
    sensitive: true,
    description: 'Shared secret for protected monitoring endpoints'
  },
  ENABLE_HEALTH_MONITOR: {
    required: false,
    default: 'true',
    description: 'Enable periodic backend health checks and alerting'
  },
  HEALTH_CHECK_INTERVAL: {
    required: false,
    default: '*/5 * * * *',
    description: 'Cron expression for backend health checks'
  },
  ALERT_EMAIL: {
    required: false,
    description: 'Email address that receives health alerts'
  },
  ALERT_PHONE: {
    required: false,
    description: 'Phone number that receives SMS health alerts'
  },
  ENABLE_EMAIL_ALERTS: {
    required: false,
    default: 'true',
    description: 'Enable email delivery for health monitor alerts'
  },
  ENABLE_SMS_ALERTS: {
    required: false,
    default: 'false',
    description: 'Enable SMS delivery for health monitor alerts'
  },
  STATUS_PAGE_URL: {
    required: false,
    description: 'Public status page URL for monitoring links'
  },
  FORCE_HTTPS: {
    required: false,
    description: 'Indicates HTTPS is enforced by the edge or proxy'
  },
  
  // Blockchain RPC URLs
  ETHEREUM_RPC_URL: {
    required: false,
    sensitive: true,
    description: 'Ethereum mainnet RPC URL',
    feature: 'blockchain'
  },
  SEPOLIA_RPC_URL: {
    required: false,
    sensitive: true,
    description: 'Sepolia testnet RPC URL',
    feature: 'blockchain'
  },
  POLYGON_RPC_URL: {
    required: false,
    sensitive: true,
    description: 'Polygon mainnet RPC URL',
    feature: 'blockchain'
  },
  BASE_RPC_URL: {
    required: false,
    sensitive: true,
    description: 'Base mainnet RPC URL',
    feature: 'blockchain'
  },
  AVALANCHE_RPC_URL: {
    required: false,
    sensitive: true,
    description: 'Avalanche mainnet RPC URL',
    feature: 'blockchain'
  },
  SOLANA_RPC_URL: {
    required: false,
    sensitive: true,
    description: 'Solana mainnet RPC URL',
    feature: 'blockchain'
  },
  MIDNIGHT_RPC_URL: {
    required: false,
    sensitive: true,
    description: 'Midnight network RPC URL',
    feature: 'blockchain'
  },
  
  // Oracle & Email Inheritance
  ORACLE_PRIVATE_KEY: {
    required: false,
    sensitive: true,
    description: 'Private key for oracle signing',
    feature: 'oracle'
  },
  EMAIL_HASH_SECRET: {
    required: true,
    sensitive: true,
    description: 'Secret for hashing email addresses in oracle inheritance (generate with: openssl rand -hex 32)',
    feature: 'oracle'
  },
  
  // Browser/PDF Generation
  CHROME_PATH: {
    required: false,
    description: 'Path to Chrome executable for PDF generation',
    feature: 'pdf'
  },
  BROWSER_WS_ENDPOINT: {
    required: false,
    sensitive: true,
    description: 'WebSocket endpoint for remote browser',
    feature: 'pdf'
  },
  
  // KYC/Identity
  SUMSUB_APP_TOKEN: {
    required: false,
    sensitive: true,
    description: 'Sumsub application token',
    feature: 'kyc'
  },
  SUMSUB_SECRET_KEY: {
    required: false,
    sensitive: true,
    description: 'Sumsub secret key',
    feature: 'kyc'
  },
  
  // OAuth
  APPLE_CLIENT_SECRET: {
    required: false,
    sensitive: true,
    description: 'Apple OAuth client secret',
    feature: 'oauth'
  },
  LOGTO_ENDPOINT: {
    required: false,
    description: 'Logto authentication endpoint',
    feature: 'oauth'
  },
  LOGTO_MANAGEMENT_API_APP_ID: {
    required: false,
    sensitive: true,
    description: 'Logto management API app ID',
    feature: 'oauth'
  },
  LOGTO_MANAGEMENT_API_APP_SECRET: {
    required: false,
    sensitive: true,
    description: 'Logto management API app secret',
    feature: 'oauth'
  },
  
  // AI/ML Services
  VENICE_IMAGE_URL: {
    required: false,
    description: 'Venice AI image generation URL',
    feature: 'ai'
  },
  VENICE_IMAGE_MODEL: {
    required: false,
    description: 'Venice AI image model',
    feature: 'ai'
  },
  ELEVENLABS_API_KEY: {
    required: false,
    sensitive: true,
    description: 'ElevenLabs API key for voice cloning',
    feature: 'ai'
  },
  ELEVENLABS_MODEL_ID: {
    required: false,
    description: 'ElevenLabs model ID',
    feature: 'ai'
  },
  HF_TOKEN: {
    required: false,
    sensitive: true,
    description: 'Hugging Face API token',
    feature: 'ai'
  },
  MORBID_API_KEY: {
    required: false,
    sensitive: true,
    description: 'Morbid AI API key',
    feature: 'ai'
  },
  MORBID_API_URL: {
    required: false,
    description: 'Morbid AI API URL',
    feature: 'ai'
  },
  MORBID_USE_FALLBACK: {
    required: false,
    default: 'false',
    description: 'Enable Morbid fallback mode',
    feature: 'ai'
  },
  MORBID_MODEL_VERSION: {
    required: false,
    default: 'v010',
    description: 'Morbid model version',
    feature: 'ai'
  },
  MORBI_UNLIMITED_USERS: {
    required: false,
    description: 'Comma-separated list of users with unlimited Morbi credits',
    feature: 'ai'
  },
  
  // Agent Services
  ELIZA_SERVER_URL: {
    required: false,
    description: 'Eliza agent server URL',
    feature: 'agents'
  },
  ELIZA_SERVER_URL_MYHEIR: {
    required: false,
    description: 'Eliza server URL for MyHeir agents',
    feature: 'agents'
  },
  ELIZA_SERVER_AUTH_TOKEN: {
    required: false,
    sensitive: true,
    description: 'Eliza server authentication token',
    feature: 'agents'
  },
  ELIZA_SERVER_AUTH_TOKEN_MYHEIR: {
    required: false,
    sensitive: true,
    description: 'Eliza server auth token for MyHeir',
    feature: 'agents'
  },
  ELIZA_REQUEST_TIMEOUT_MS: {
    required: false,
    default: '10000',
    description: 'Eliza request timeout in milliseconds',
    feature: 'agents'
  },
  ELIZA_JOB_TIMEOUT_MS: {
    required: false,
    default: '20000',
    description: 'Eliza job timeout in milliseconds',
    feature: 'agents'
  },
  MYHEIR_AVATAR_SERVICE_URL: {
    required: false,
    description: 'MyHeir avatar service URL',
    feature: 'agents'
  },
  MYHEIR_AVATAR_SERVICE_TOKEN: {
    required: false,
    sensitive: true,
    description: 'MyHeir avatar service token',
    feature: 'agents'
  },
  
  // Email Services
  BREVO_TIMECAPSULE_TEMPLATE_ID: {
    required: false,
    description: 'Brevo template ID for time capsule emails',
    feature: 'email'
  },
  ENABLE_MEMOIR_REMINDERS: {
    required: false,
    default: 'true',
    description: 'Enable memoir reminder emails',
    feature: 'email'
  },
  ENABLE_TIMECAPSULE_SCHEDULER: {
    required: false,
    default: 'true',
    description: 'Enable time capsule scheduler',
    feature: 'email'
  },
  
  // Frontend/Client URLs
  FRONTEND_URL: {
    required: false,
    default: 'https://heir.es',
    description: 'Frontend application URL',
    feature: 'core'
  },
  CLIENT_URL: {
    required: false,
    default: 'https://heir.es',
    description: 'Client application URL',
    feature: 'core'
  },
  
  // Feature Flags
  ENABLE_COMPUTE_SAVINGS_RECONCILER: {
    required: false,
    default: 'true',
    description: 'Enable compute savings reconciler',
    feature: 'compute'
  },
  COMPUTE_SAVINGS_DISCLOSURES_VERSION: {
    required: false,
    default: 'csp-2026-01',
    description: 'Compute savings disclosures version',
    feature: 'compute'
  },
  AUTO_RELOAD_SIMULATE: {
    required: false,
    default: 'false',
    description: 'Simulate auto-reload for testing',
    feature: 'testing'
  },
  TRIAL_DAYS: {
    required: false,
    description: 'Number of trial days for subscriptions',
    feature: 'billing'
  },
  
  // Alert Detection
  ALERT_LARGE_TRANSFER_USD: {
    required: false,
    default: '50000',
    description: 'USD threshold for large transfer alerts',
    feature: 'monitoring'
  },
  ALERT_RAPID_TX_COUNT: {
    required: false,
    default: '3',
    description: 'Number of transactions for rapid activity alert',
    feature: 'monitoring'
  },
  ALERT_RAPID_TX_WINDOW_HOURS: {
    required: false,
    default: '24',
    description: 'Time window for rapid transaction detection',
    feature: 'monitoring'
  },
  ALERT_HIGH_FREQ_COUNT: {
    required: false,
    default: '10',
    description: 'High frequency transaction count threshold',
    feature: 'monitoring'
  },
  ALERT_HIGH_FREQ_WINDOW_HOURS: {
    required: false,
    default: '1',
    description: 'Time window for high frequency detection',
    feature: 'monitoring'
  },
  ALERT_DORMANT_DAYS: {
    required: false,
    default: '180',
    description: 'Days before account is considered dormant',
    feature: 'monitoring'
  },
  ALERT_WATCHLIST: {
    required: false,
    description: 'Comma-separated list of addresses to watch',
    feature: 'monitoring'
  }
};

// Cached config to ensure validation only runs once
let cachedConfig = null;

// Validate environment variables
export function validateEnv() {
  // Return cached config if already validated
  if (cachedConfig !== null) {
    return cachedConfig;
  }
  
  const missingRequired = [];
  const missingByFeature = {};
  const config = {};
  
  for (const [key, spec] of Object.entries(requiredVars)) {
    const value = process.env[key] || spec.default;
    
    if (!value && spec.required) {
      missingRequired.push(`${key}: ${spec.description}`);
    } else if (!value && !spec.required) {
      // Group by feature if specified
      const feature = spec.feature || 'general';
      if (!missingByFeature[feature]) {
        missingByFeature[feature] = [];
      }
      missingByFeature[feature].push(key);
    }
    
    // Store in config (mask sensitive values in logs)
    config[key] = value;
    
    if (value && !spec.sensitive) {
      logger.debug(`Config: ${key} = ${value}`);
    } else if (value && spec.sensitive) {
      logger.debug(`Config: ${key} = [REDACTED]`);
    }
  }
  
  // Fatal error if required vars are missing
  if (missingRequired.length > 0) {
    logger.error('Missing required environment variables:');
    missingRequired.forEach(msg => logger.error(`  - ${msg}`));
    process.exit(1);
  }
  
  // Group optional warnings by feature
  const featureDescriptions = {
    blockchain: 'Blockchain RPC connectivity',
    oracle: 'Oracle signing and inheritance',
    pdf: 'PDF generation',
    kyc: 'KYC/Identity verification',
    oauth: 'OAuth authentication',
    ai: 'AI/ML services',
    agents: 'Agent services',
    email: 'Email notifications',
    compute: 'Compute savings',
    monitoring: 'Alert detection and monitoring',
    billing: 'Billing and subscriptions',
    general: 'General configuration'
  };
  
  for (const [feature, keys] of Object.entries(missingByFeature)) {
    if (keys.length > 0) {
      const description = featureDescriptions[feature] || feature;
      logger.warn(`⚠️  ${description} disabled (missing: ${keys.join(', ')})`);
    }
  }
  
  // Security warnings
  if (process.env.NODE_ENV === 'production') {
    // Check JWT secret strength
    if (config.JWT_SECRET && config.JWT_SECRET.length < 32) {
      logger.error('JWT_SECRET is too short! Must be at least 32 characters for production.');
      process.exit(1);
    }
    
    // Ensure HTTPS in production
    if (!process.env.FORCE_HTTPS) {
      logger.warn('FORCE_HTTPS not set. Ensure HTTPS is enforced at the proxy/load balancer level.');
    }
  }
  
  // Cache the config to prevent duplicate validation
  cachedConfig = config;
  
  return config;
}

// Export getter for config (lazy initialization)
export const config = new Proxy({}, {
  get(target, prop) {
    if (cachedConfig === null) {
      validateEnv();
    }
    return cachedConfig[prop];
  }
});

// Helper to get config value
export function getConfig(key) {
  if (cachedConfig === null) {
    validateEnv();
  }
  return cachedConfig[key];
}

// Check if service is available
export function isServiceConfigured(service) {
  if (cachedConfig === null) {
    validateEnv();
  }
  
  switch (service) {
    case 'pinata':
      return !!(cachedConfig.PINATA_JWT || (cachedConfig.PINATA_API_KEY && cachedConfig.PINATA_API_SECRET));
    case 'twilio':
      return !!(cachedConfig.TWILIO_ACCOUNT_SID && cachedConfig.TWILIO_AUTH_TOKEN);
    case 'email':
      return !!(cachedConfig.SMTP_HOST && cachedConfig.EMAIL_PASSWORD);
    case 'memoirFulfillment':
      return !!(cachedConfig.LULU_CLIENT_KEY && cachedConfig.LULU_CLIENT_SECRET);
    case 'memoirImages':
      return !!cachedConfig.VENICE_API_KEY;
    case 'memoirPdf':
      return !!(cachedConfig.CHROME_PATH || cachedConfig.BROWSER_WS_ENDPOINT);
    default:
      return false;
  }
}

export default config;