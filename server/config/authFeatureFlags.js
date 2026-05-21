/**
 * Auth Feature Flags Configuration
 * 
 * Controls the migration from legacy auth to Logto.
 * Legacy auth remains fully functional until Logto is proven stable.
 */

import { createLogger } from '../utils/logger.js';

const logger = createLogger('AuthFeatureFlags');

// Parse beta emails from environment
const parseBetaEmails = () => {
  const emailsStr = process.env.LOGTO_BETA_EMAILS || '';
  return emailsStr
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(e => e.length > 0);
};

export const AuthFeatureFlags = {
  /**
   * Master switch - is Logto enabled at all?
   */
  get isLogtoEnabled() {
    return process.env.LOGTO_ENABLED === 'true';
  },

  /**
   * Auth provider mode: 'legacy' | 'logto' | 'dual'
   * - legacy: Only accept legacy JWT tokens
   * - logto: Only accept Logto tokens (NOT RECOMMENDED until fully tested)
   * - dual: Accept both token types (RECOMMENDED during migration)
   */
  get authProvider() {
    return process.env.AUTH_PROVIDER || 'legacy';
  },

  /**
   * Percentage of users to route to Logto (0-100)
   */
  get rolloutPercentage() {
    return parseInt(process.env.LOGTO_ROLLOUT_PERCENTAGE || '0', 10);
  },

  /**
   * Emails that always use Logto (for beta testing)
   */
  get betaEmails() {
    return parseBetaEmails();
  },

  /**
   * Check if a specific email should use Logto
   */
  shouldUseLogtoForEmail(email) {
    if (!this.isLogtoEnabled) {
      return false;
    }

    if (!email) {
      return false;
    }

    const normalizedEmail = email.toLowerCase();

    // Beta email list takes priority
    if (this.betaEmails.includes(normalizedEmail)) {
      logger.debug('Email in beta list, using Logto', { email: normalizedEmail });
      return true;
    }

    // Check rollout percentage
    if (this.rolloutPercentage > 0) {
      // Deterministic hash based on email for consistent routing
      const hash = this.hashEmail(normalizedEmail);
      const shouldUse = (hash % 100) < this.rolloutPercentage;
      if (shouldUse) {
        logger.debug('Email in rollout percentage, using Logto', { 
          email: normalizedEmail, 
          percentage: this.rolloutPercentage 
        });
      }
      return shouldUse;
    }

    return false;
  },

  /**
   * Simple hash function for email to determine rollout bucket
   */
  hashEmail(email) {
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      const char = email.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  },

  /**
   * Whether to auto-create a User record when a Logto user authenticates
   * via the platform callback endpoints.
   */
  get shouldAutoCreateUserOnLogto() {
    return process.env.LOGTO_AUTO_CREATE_USER !== 'false'; // Default true
  },

  /**
   * Whether to auto-create/link a WaitlistEntry when a Logto user authenticates
   * via the platform callback endpoints.
   */
  get shouldLinkWaitlistOnLogto() {
    return process.env.LOGTO_LINK_WAITLIST !== 'false'; // Default true
  },

  /**
   * Whether to auto-create/link a VIPWaitlistEntry when a Logto user authenticates
   * via the VIP platform callback endpoint.
   */
  get shouldLinkVIPWaitlistOnLogto() {
    return process.env.LOGTO_LINK_VIP_WAITLIST !== 'false'; // Default true
  },

  /**
   * Check if we should try Logto token validation
   * (Used in dual auth mode to determine order of validation)
   */
  get shouldTryLogtoFirst() {
    return this.isLogtoEnabled && this.authProvider !== 'legacy';
  },

  /**
   * Check if we should try legacy token validation
   * (Used in dual auth mode to determine if fallback is allowed)
   */
  get shouldTryLegacy() {
    return this.authProvider !== 'logto';
  },

  /**
   * Get current configuration for logging/debugging
   */
  getConfig() {
    return {
      isLogtoEnabled: this.isLogtoEnabled,
      authProvider: this.authProvider,
      rolloutPercentage: this.rolloutPercentage,
      betaEmailsCount: this.betaEmails.length,
      shouldTryLogtoFirst: this.shouldTryLogtoFirst,
      shouldTryLegacy: this.shouldTryLegacy,
      shouldAutoCreateUserOnLogto: this.shouldAutoCreateUserOnLogto,
      shouldLinkWaitlistOnLogto: this.shouldLinkWaitlistOnLogto,
      shouldLinkVIPWaitlistOnLogto: this.shouldLinkVIPWaitlistOnLogto,
    };
  },

  /**
   * Log current configuration (call on server startup)
   */
  logConfig() {
    const config = this.getConfig();
    logger.info('Auth Feature Flags Configuration', config);
    
    if (!config.isLogtoEnabled) {
      logger.info('Logto is DISABLED - using legacy auth only');
    } else if (config.authProvider === 'dual') {
      logger.info(`Logto is in DUAL mode - ${config.rolloutPercentage}% rollout, ${config.betaEmailsCount} beta emails`);
    } else if (config.authProvider === 'logto') {
      logger.warn('Logto is in LOGTO-ONLY mode - legacy auth disabled');
    }
  }
};

export default AuthFeatureFlags;
