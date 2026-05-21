/**
 * Swarm Builder Configuration Validation
 * Ensures all required environment variables and settings are properly configured
 */
import { createLogger } from '../utils/logger.js';

const logger = createLogger('SwarmConfig');

/**
 * Required environment variables for swarm builder functionality
 */
const REQUIRED_ENV_VARS = [
  'MONGODB_URI',
  'JWT_SECRET',
  'API_URL'
];

/**
 * Optional environment variables with defaults
 */
const OPTIONAL_ENV_VARS = {
  'MAX_AGENTS_PER_SWARM': '20',
  'EMBED_RATE_LIMIT_WINDOW': '900000', // 15 minutes in ms
  'EMBED_RATE_LIMIT_MAX': '100',
  'BUILDER_RATE_LIMIT_WINDOW': '300000', // 5 minutes in ms
  'BUILDER_RATE_LIMIT_MAX': '20',
  'SWARM_EMBED_TIMEOUT': '30000', // 30 seconds
  'MAX_SWARM_NAME_LENGTH': '100',
  'MAX_SWARM_DESCRIPTION_LENGTH': '500',
  'MAX_WELCOME_MESSAGE_LENGTH': '500',
  'MAX_DISCLAIMER_LENGTH': '1000'
};

/**
 * Validate and initialize swarm builder configuration
 */
export function validateSwarmConfig() {
  const config = {
    isValid: true,
    errors: [],
    warnings: [],
    settings: {}
  };

  logger.info('Validating swarm builder configuration...');

  // Check required environment variables
  for (const envVar of REQUIRED_ENV_VARS) {
    if (!process.env[envVar]) {
      config.isValid = false;
      config.errors.push(`Missing required environment variable: ${envVar}`);
      logger.error(`Missing required environment variable: ${envVar}`);
    } else {
      config.settings[envVar] = process.env[envVar];
      logger.debug(`✓ ${envVar} is configured`);
    }
  }

  // Set optional environment variables with defaults
  for (const [envVar, defaultValue] of Object.entries(OPTIONAL_ENV_VARS)) {
    const value = process.env[envVar] || defaultValue;
    config.settings[envVar] = value;
    
    if (!process.env[envVar]) {
      config.warnings.push(`Using default value for ${envVar}: ${defaultValue}`);
      logger.warn(`Using default value for ${envVar}: ${defaultValue}`);
    } else {
      logger.debug(`✓ ${envVar} = ${value}`);
    }
  }

  // Validate specific configurations
  validateSpecificSettings(config);

  // Production-specific validations
  if (process.env.NODE_ENV === 'production') {
    validateProductionSettings(config);
  }

  if (config.isValid) {
    logger.info('✅ Swarm builder configuration is valid');
  } else {
    logger.error('❌ Swarm builder configuration has errors:', config.errors);
  }

  if (config.warnings.length > 0) {
    logger.warn('⚠️ Swarm builder configuration warnings:', config.warnings);
  }

  return config;
}

/**
 * Validate specific configuration values
 */
function validateSpecificSettings(config) {
  const settings = config.settings;

  // Validate numeric settings
  const numericSettings = [
    'MAX_AGENTS_PER_SWARM',
    'EMBED_RATE_LIMIT_WINDOW',
    'EMBED_RATE_LIMIT_MAX',
    'BUILDER_RATE_LIMIT_WINDOW', 
    'BUILDER_RATE_LIMIT_MAX',
    'SWARM_EMBED_TIMEOUT',
    'MAX_SWARM_NAME_LENGTH',
    'MAX_SWARM_DESCRIPTION_LENGTH',
    'MAX_WELCOME_MESSAGE_LENGTH',
    'MAX_DISCLAIMER_LENGTH'
  ];

  for (const setting of numericSettings) {
    const value = parseInt(settings[setting], 10);
    if (isNaN(value) || value <= 0) {
      config.isValid = false;
      config.errors.push(`Invalid numeric value for ${setting}: ${settings[setting]}`);
    } else {
      settings[setting] = value; // Convert to number
    }
  }

  // Validate MongoDB URI format
  if (settings.MONGODB_URI && !settings.MONGODB_URI.startsWith('mongodb')) {
    config.warnings.push('MONGODB_URI should start with "mongodb://" or "mongodb+srv://"');
  }

  // Validate API URL format
  if (settings.API_URL && !settings.API_URL.startsWith('http')) {
    config.isValid = false;
    config.errors.push('API_URL must be a valid HTTP/HTTPS URL');
  }

  // Validate rate limiting settings
  if (settings.EMBED_RATE_LIMIT_MAX > 1000) {
    config.warnings.push('EMBED_RATE_LIMIT_MAX is very high (>1000), consider reducing for security');
  }

  if (settings.MAX_AGENTS_PER_SWARM > 50) {
    config.warnings.push('MAX_AGENTS_PER_SWARM is very high (>50), may impact performance');
  }
}

/**
 * Production-specific validations
 */
function validateProductionSettings(config) {
  const settings = config.settings;

  // Ensure secure MongoDB connection in production
  if (!settings.MONGODB_URI.includes('ssl=true') && settings.MONGODB_URI.startsWith('mongodb://')) {
    config.warnings.push('Consider using SSL for MongoDB in production');
  }

  // Ensure HTTPS API URL in production
  if (!settings.API_URL.startsWith('https://')) {
    config.isValid = false;
    config.errors.push('API_URL must use HTTPS in production');
  }

  // Check JWT secret strength
  if (settings.JWT_SECRET.length < 32) {
    config.warnings.push('JWT_SECRET should be at least 32 characters in production');
  }

  // Validate rate limiting is not too permissive
  if (settings.EMBED_RATE_LIMIT_MAX > 500) {
    config.warnings.push('EMBED_RATE_LIMIT_MAX is high for production, consider reducing');
  }
}

/**
 * Get swarm builder configuration
 */
export function getSwarmConfig() {
  const validation = validateSwarmConfig();
  
  if (!validation.isValid) {
    throw new Error(`Swarm configuration invalid: ${validation.errors.join(', ')}`);
  }
  
  return {
    maxAgentsPerSwarm: validation.settings.MAX_AGENTS_PER_SWARM,
    embedRateLimit: {
      windowMs: validation.settings.EMBED_RATE_LIMIT_WINDOW,
      max: validation.settings.EMBED_RATE_LIMIT_MAX
    },
    builderRateLimit: {
      windowMs: validation.settings.BUILDER_RATE_LIMIT_WINDOW,
      max: validation.settings.BUILDER_RATE_LIMIT_MAX
    },
    embedTimeout: validation.settings.SWARM_EMBED_TIMEOUT,
    maxLengths: {
      name: validation.settings.MAX_SWARM_NAME_LENGTH,
      description: validation.settings.MAX_SWARM_DESCRIPTION_LENGTH,
      welcomeMessage: validation.settings.MAX_WELCOME_MESSAGE_LENGTH,
      disclaimer: validation.settings.MAX_DISCLAIMER_LENGTH
    },
    apiUrl: validation.settings.API_URL,
    mongodbUri: validation.settings.MONGODB_URI
  };
}

/**
 * Initialize swarm configuration on server startup
 */
export function initializeSwarmConfig() {
  try {
    const validation = validateSwarmConfig();
    
    if (!validation.isValid) {
      logger.error('Cannot start server due to invalid swarm configuration');
      process.exit(1);
    }

    // Set global configuration
    global.SWARM_CONFIG = getSwarmConfig();
    
    logger.info('Swarm configuration initialized successfully');
    return global.SWARM_CONFIG;
    
  } catch (error) {
    logger.error('Failed to initialize swarm configuration:', error.message);
    process.exit(1);
  }
}

export default {
  validateSwarmConfig,
  getSwarmConfig,
  initializeSwarmConfig
};