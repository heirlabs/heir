/**
 * Configuration for the Integrations Service
 */
import dotenv from 'dotenv';
dotenv.config();

export const config = {
  // Server
  port: process.env.PORT || 3002,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database
  mongoUri: process.env.MONGODB_URI,
  
  // Redis for job queue
  redisUrl: process.env.REDIS_URL,
  
  // Auth (shared with main service)
  jwtSecret: process.env.JWT_SECRET,
  
  // OAuth token encryption
  oauthEncryptionKey: process.env.OAUTH_ENCRYPTION_KEY,
  
  // CORS origins - must be explicitly configured for production
  corsOrigins: process.env.CORS_ORIGINS?.split(',') || (
    process.env.NODE_ENV === 'production' 
      ? ['https://heir.es', 'https://app.heir.es']
      : ['https://heir.es', 'https://app.heir.es', 'http://localhost:5173', 'http://localhost:3000']
  ),
  
  // Main service URL (for callbacks)
  mainServiceUrl: process.env.MAIN_SERVICE_URL || 'https://heir.es',
  
  // This service URL (for OAuth redirects) - must be configured in production
  serviceUrl: process.env.SERVICE_URL || (
    process.env.NODE_ENV === 'production' 
      ? 'https://integrations.heir.es'
      : 'http://localhost:3002'
  ),
  
  // Provider credentials
  providers: {
    salesforce: {
      clientId: process.env.SALESFORCE_CLIENT_ID,
      clientSecret: process.env.SALESFORCE_CLIENT_SECRET
    },
    wealthbox: {
      clientId: process.env.WEALTHBOX_CLIENT_ID,
      clientSecret: process.env.WEALTHBOX_CLIENT_SECRET
    },
    redtail: {
      apiKey: process.env.REDTAIL_API_KEY,
      userKey: process.env.REDTAIL_USER_KEY
    },
    plaid: {
      clientId: process.env.PLAID_CLIENT_ID,
      secret: process.env.PLAID_SECRET,
      env: process.env.PLAID_ENV || 'sandbox'
    },
    schwab: {
      clientId: process.env.SCHWAB_CLIENT_ID,
      clientSecret: process.env.SCHWAB_CLIENT_SECRET
    },
    emoney: {
      clientId: process.env.EMONEY_CLIENT_ID,
      clientSecret: process.env.EMONEY_CLIENT_SECRET
    },
    addepar: {
      clientId: process.env.ADDEPAR_CLIENT_ID,
      clientSecret: process.env.ADDEPAR_CLIENT_SECRET
    },
    blackDiamond: {
      clientId: process.env.BLACKDIAMOND_CLIENT_ID,
      clientSecret: process.env.BLACKDIAMOND_CLIENT_SECRET
    }
  }
};

export default config;
