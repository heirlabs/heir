/**
 * Auth Feature Flags for Frontend
 * 
 * Controls which authentication system to use.
 * Legacy auth (magic link, Apple ID) remains the default until Logto is fully tested.
 */

// Parse beta emails from environment
const parseBetaEmails = () => {
  const emailsStr = import.meta.env.VITE_LOGTO_BETA_EMAILS || '';
  return emailsStr
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(e => e.length > 0);
};

// Get stored user hash for consistent rollout assignment
const getUserRolloutHash = () => {
  const stored = localStorage.getItem('heir_rollout_hash');
  if (stored) {
    return parseFloat(stored);
  }
  const hash = Math.random();
  localStorage.setItem('heir_rollout_hash', hash.toString());
  return hash;
};

export const AuthFeatureFlags = {
  /**
   * Master switch - is Logto enabled at all?
   */
  get isLogtoEnabled() {
    return import.meta.env.VITE_LOGTO_ENABLED === 'true';
  },

  /**
   * Auth provider mode: 'legacy' | 'logto' | 'dual'
   */
  get authProvider() {
    return import.meta.env.VITE_AUTH_PROVIDER || 'legacy';
  },

  /**
   * Logto endpoint URL
   */
  get logtoEndpoint() {
    return import.meta.env.VITE_LOGTO_ENDPOINT || '';
  },

  /**
   * Logto App ID
   */
  get logtoAppId() {
    return import.meta.env.VITE_LOGTO_APP_ID || '';
  },

  /**
   * Percentage of users to route to Logto (0-100)
   */
  get rolloutPercentage() {
    return parseInt(import.meta.env.VITE_LOGTO_ROLLOUT_PERCENTAGE || '0', 10);
  },

  /**
   * Emails that always use Logto (for beta testing)
   */
  get betaEmails() {
    return parseBetaEmails();
  },

  /**
   * Check if Logto is properly configured
   */
  get isLogtoConfigured() {
    return !!(this.logtoEndpoint && this.logtoAppId);
  },

  /**
   * Check if a specific email should use Logto for sign-in
   */
  shouldUseLogtoForEmail(email) {
    if (!this.isLogtoEnabled || !this.isLogtoConfigured) {
      return false;
    }

    if (!email) {
      return false;
    }

    const normalizedEmail = email.toLowerCase();

    // Beta email list takes priority
    if (this.betaEmails.includes(normalizedEmail)) {
      console.log('[AuthFeatureFlags] Email in beta list, using Logto:', normalizedEmail);
      return true;
    }

    // Check rollout percentage
    if (this.rolloutPercentage > 0) {
      const userHash = getUserRolloutHash();
      const shouldUse = (userHash * 100) < this.rolloutPercentage;
      if (shouldUse) {
        console.log('[AuthFeatureFlags] User in rollout percentage, using Logto');
      }
      return shouldUse;
    }

    return false;
  },

  /**
   * Determine which auth provider to use (for current session)
   * Returns 'legacy' or 'logto'
   */
  getActiveProvider() {
    if (!this.isLogtoEnabled || !this.isLogtoConfigured) {
      return 'legacy';
    }

    // Check if user is in rollout or beta
    const storedEmail = localStorage.getItem('heir_email');
    if (storedEmail && this.shouldUseLogtoForEmail(storedEmail)) {
      return 'logto';
    }

    // Check if we have a Logto session marker
    if (localStorage.getItem('heir_auth_provider') === 'logto') {
      return 'logto';
    }

    return 'legacy';
  },

  /**
   * Set the active auth provider for this session
   */
  setActiveProvider(provider) {
    localStorage.setItem('heir_auth_provider', provider);
  },

  /**
   * Clear auth provider preference (on logout)
   */
  clearActiveProvider() {
    localStorage.removeItem('heir_auth_provider');
  },

  /**
   * Get current configuration for debugging
   */
  getConfig() {
    return {
      isLogtoEnabled: this.isLogtoEnabled,
      isLogtoConfigured: this.isLogtoConfigured,
      authProvider: this.authProvider,
      rolloutPercentage: this.rolloutPercentage,
      betaEmailsCount: this.betaEmails.length,
      logtoEndpoint: this.logtoEndpoint ? `${this.logtoEndpoint.substring(0, 20)}...` : 'NOT SET',
      activeProvider: this.getActiveProvider(),
    };
  }
};

export default AuthFeatureFlags;
