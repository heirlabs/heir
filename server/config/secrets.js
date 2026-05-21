import { createLogger } from '../utils/logger.js';
import crypto from 'crypto';

const logger = createLogger('SecretManager');

/**
 * Secure Secret Management
 * 
 * This module handles secure loading and validation of secrets
 * with environment-specific configuration and runtime validation.
 */

class SecretManager {
  constructor() {
    this.secrets = new Map();
    this.isInitialized = false;
  }

  /**
   * Initialize secrets from environment with validation
   */
  initialize() {
    if (this.isInitialized) return;

    const environment = process.env.NODE_ENV || 'development';
    logger.info(`Initializing secrets for environment: ${environment}`);
    this.applyAliases();

    // Load and validate all secrets
    this.loadSecret('JWT_SECRET', {
      required: true,
      minLength: 32,
      description: 'JWT signing secret'
    });

    this.loadSecret('MONGODB_URI', {
      required: true,
      validator: this.validateMongoURI,
      description: 'MongoDB connection string'
    });

    // API Keys
    this.loadSecret('PINATA_JWT', {
      required: false,
      validator: this.validateJWT,
      description: 'Pinata IPFS JWT token'
    });

    this.loadSecret('PINATA_API_KEY', {
      required: false,
      minLength: 20,
      description: 'Pinata API key'
    });

    this.loadSecret('PINATA_API_SECRET', {
      required: false,
      minLength: 40,
      description: 'Pinata API secret'
    });

    this.loadSecret('HELIUS_API_KEY', {
      required: false,
      minLength: 32,
      description: 'Helius Solana API key'
    });

    // Twilio
    this.loadSecret('TWILIO_ACCOUNT_SID', {
      required: false,
      validator: this.validateTwilioSID,
      description: 'Twilio Account SID'
    });

    this.loadSecret('TWILIO_AUTH_TOKEN', {
      required: false,
      minLength: 32,
      description: 'Twilio Auth Token'
    });

    // Email
    this.loadSecret('EMAIL_PASSWORD', {
      required: false,
      minLength: 16,
      description: 'SMTP password'
    });

    // OAuth secrets
    this.loadSecret('GOOGLE_CLIENT_SECRET', {
      required: false,
      minLength: 24,
      description: 'Google OAuth client secret'
    });

    this.loadSecret('X_CLIENT_SECRET', {
      required: false,
      minLength: 32,
      description: 'X/Twitter OAuth client secret'
    });

    this.loadSecret('APPLE_CLIENT_SECRET', {
      required: false,
      description: 'Apple OAuth client secret'
    });

    // Stripe
    this.loadSecret('STRIPE_SECRET_KEY', {
      required: false,
      description: 'Stripe secret key'
    });

    this.isInitialized = true;
    logger.info(`Secret manager initialized with ${this.secrets.size} secrets`);
  }

  applyAliases() {
    if (!process.env.PINATA_SECRET_API_KEY && process.env.PINATA_API_SECRET) {
      process.env.PINATA_SECRET_API_KEY = process.env.PINATA_API_SECRET;
      logger.info('Mapped PINATA_API_SECRET to PINATA_SECRET_API_KEY for compatibility');
    }

    if (!process.env.PINATA_API_SECRET && process.env.PINATA_SECRET_API_KEY) {
      process.env.PINATA_API_SECRET = process.env.PINATA_SECRET_API_KEY;
      logger.info('Mapped PINATA_SECRET_API_KEY to PINATA_API_SECRET for compatibility');
    }
  }

  /**
   * Load and validate a secret from environment
   */
  loadSecret(key, options = {}) {
    const value = process.env[key];
    
    if (!value && options.required) {
      logger.error(`Required secret missing: ${key}`);
      logger.error(`Description: ${options.description}`);
      process.exit(1);
    }

    if (!value) {
      logger.warn(`Optional secret not provided: ${key} (${options.description})`);
      return;
    }

    // Validate secret format
    if (options.minLength && value.length < options.minLength) {
      logger.error(`Secret ${key} is too short (minimum ${options.minLength} characters)`);
      process.exit(1);
    }

    if (options.validator && !options.validator(value)) {
      logger.error(`Secret ${key} failed validation`);
      process.exit(1);
    }

    // Store masked version for logging
    const masked = this.maskSecret(value.trim());
    this.secrets.set(key, { value: value.trim(), masked });
    
    logger.debug(`Loaded secret: ${key} = ${masked}`);
  }

  /**
   * Get a secret value
   */
  get(key) {
    if (!this.isInitialized) {
      throw new Error('SecretManager not initialized. Call initialize() first.');
    }

    const secret = this.secrets.get(key);
    return secret ? secret.value : undefined;
  }

  /**
   * Check if a secret exists and is configured
   */
  has(key) {
    return this.secrets.has(key);
  }

  /**
   * Get all secret keys (for debugging)
   */
  getKeys() {
    return Array.from(this.secrets.keys());
  }

  /**
   * Mask secret for safe logging
   */
  maskSecret(secret) {
    if (secret.length <= 8) {
      return '*'.repeat(secret.length);
    }
    return secret.slice(0, 4) + '*'.repeat(secret.length - 8) + secret.slice(-4);
  }

  /**
   * Validators for different secret types
   */
  validateMongoURI(uri) {
    return uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://');
  }

  validateJWT(token) {
    try {
      const parts = token.split('.');
      return parts.length === 3;
    } catch {
      return false;
    }
  }

  validateTwilioSID(sid) {
    return sid.startsWith('AC') && sid.length === 34;
  }

  validateStripeKey(key) {
    return key.startsWith('sk_') || key.startsWith('pk_') || key.startsWith('rk_');
  }

  /**
   * Generate a secure random secret
   */
  generateSecret(length = 64) {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Validate secret strength
   */
  validateSecretStrength(secret) {
    if (secret.length < 16) return { valid: false, reason: 'Too short' };
    if (!/[A-Z]/.test(secret)) return { valid: false, reason: 'No uppercase letters' };
    if (!/[a-z]/.test(secret)) return { valid: false, reason: 'No lowercase letters' };
    if (!/[0-9]/.test(secret)) return { valid: false, reason: 'No numbers' };
    if (!/[^A-Za-z0-9]/.test(secret)) return { valid: false, reason: 'No special characters' };
    
    return { valid: true };
  }

  /**
   * Create environment-specific configuration
   */
  getEnvironmentConfig() {
    const env = process.env.NODE_ENV || 'development';
    
    return {
      development: {
        logLevel: 'debug',
        requireSecrets: false,
        allowWeakSecrets: true
      },
      production: {
        logLevel: 'info',
        requireSecrets: true,
        allowWeakSecrets: false
      },
      test: {
        logLevel: 'error',
        requireSecrets: false,
        allowWeakSecrets: true
      }
    }[env] || {};
  }
}

// Export singleton instance
const secretManager = new SecretManager();

export default secretManager;

// Convenience exports
export const getSecret = (key) => secretManager.get(key);
export const hasSecret = (key) => secretManager.has(key);
export const initializeSecrets = () => secretManager.initialize();