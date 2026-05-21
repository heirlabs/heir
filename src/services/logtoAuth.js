/**
 * Logto Auth Service
 * 
 * Uses Logto SDK's redirect-based OAuth flow for authentication.
 * This avoids CORS issues by redirecting to Logto's hosted UI.
 * 
 * NOTE: This service is only used when Logto is enabled via feature flags.
 * Legacy auth (magic link, Apple ID) continues to work alongside this.
 */

import { AuthFeatureFlags } from '../config/authFeatureFlags';

const getLogtoEndpoint = () => AuthFeatureFlags.logtoEndpoint;
const getAppId = () => AuthFeatureFlags.logtoAppId;

// Store reference to Logto hook functions (set by LogtoProvider)
let logtoSignIn = null;
let logtoSignOut = null;

/**
 * Generate PKCE code verifier and challenge
 * Required for SPA OAuth flows
 */
async function generatePKCE() {
  // Generate random code verifier (43-128 chars)
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  const codeVerifier = btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
  
  // Generate code challenge (SHA-256 hash of verifier)
  const encoder = new TextEncoder();
  const data = encoder.encode(codeVerifier);
  const hash = await crypto.subtle.digest('SHA-256', data);
  const codeChallenge = btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
  
  // Store verifier for token exchange
  sessionStorage.setItem('logto_code_verifier', codeVerifier);
  
  return { codeVerifier, codeChallenge };
}

export const LogtoAuthService = {
  /**
   * Set the Logto hook functions (called by components using useLogto)
   */
  setLogtoFunctions(signIn, signOut) {
    logtoSignIn = signIn;
    logtoSignOut = signOut;
  },

  /**
   * Check if Logto is ready to use
   */
  isReady() {
    return AuthFeatureFlags.isLogtoEnabled && AuthFeatureFlags.isLogtoConfigured;
  },

  /**
   * Start sign-in flow using Logto's hosted UI
   * Redirects to Logto's sign-in page
   */
  async signIn(redirectUri) {
    if (!this.isReady()) {
      throw new Error('Logto is not configured');
    }

    // Store return URL
    if (redirectUri) {
      sessionStorage.setItem('heir_auth_return', redirectUri);
    }

    // Mark that we're using Logto
    AuthFeatureFlags.setActiveProvider('logto');

    // Use SDK's signIn if available (SDK handles PKCE internally)
    if (logtoSignIn) {
      console.log('[LogtoAuth] Using SDK signIn');
      return logtoSignIn(`${window.location.origin}/callback`);
    }

    // Generate PKCE challenge (required for SPAs)
    const { codeChallenge } = await generatePKCE();

    // Fallback: redirect to Logto's authorization endpoint directly
    const endpoint = getLogtoEndpoint();
    const appId = getAppId();
    const callbackUri = `${window.location.origin}/callback`;
    
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: callbackUri,
      response_type: 'code',
      scope: 'openid profile email offline_access',
      prompt: 'login',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    console.log('[LogtoAuth] Redirecting to Logto authorization');
    window.location.href = `${endpoint}/oidc/auth?${params.toString()}`;
  },

  /**
   * Start social sign-in flow (Google, Apple, X)
   * Uses direct_sign_in parameter to skip Logto's sign-in page
   * @param {string} provider - 'google' | 'apple' | 'twitter'
   */
  async initSocialSignIn(provider, returnUrl = '/early') {
    if (!this.isReady()) {
      throw new Error('Logto is not configured');
    }

    // Map provider to Logto connector format
    const connectorMap = {
      google: 'social:google-universal',
      apple: 'social:apple-universal', 
      twitter: 'social:x',
    };

    const directSignIn = connectorMap[provider];
    if (!directSignIn) {
      throw new Error(`Unknown social provider: ${provider}`);
    }

    // Store return URL
    sessionStorage.setItem('heir_auth_return', returnUrl);
    AuthFeatureFlags.setActiveProvider('logto');

    // Generate PKCE challenge (required for SPAs)
    const { codeChallenge } = await generatePKCE();

    const endpoint = getLogtoEndpoint();
    const appId = getAppId();
    const callbackUri = `${window.location.origin}/callback`;
    
    // Use direct_sign_in to skip Logto's sign-in page and go straight to provider
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: callbackUri,
      response_type: 'code',
      scope: 'openid profile email offline_access',
      direct_sign_in: directSignIn,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    console.log('[LogtoAuth] Redirecting to social provider:', provider);
    window.location.href = `${endpoint}/oidc/auth?${params.toString()}`;
  },

  /**
   * Start email sign-in flow
   * Uses first_screen=identifier to show email input
   */
  async initEmailSignIn(returnUrl = '/early') {
    if (!this.isReady()) {
      throw new Error('Logto is not configured');
    }

    sessionStorage.setItem('heir_auth_return', returnUrl);
    AuthFeatureFlags.setActiveProvider('logto');

    // Generate PKCE challenge (required for SPAs)
    const { codeChallenge } = await generatePKCE();

    const endpoint = getLogtoEndpoint();
    const appId = getAppId();
    const callbackUri = `${window.location.origin}/callback`;
    
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: callbackUri,
      response_type: 'code',
      scope: 'openid profile email offline_access',
      first_screen: 'identifier:sign_in',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    console.log('[LogtoAuth] Redirecting to email sign-in');
    window.location.href = `${endpoint}/oidc/auth?${params.toString()}`;
  },

  /**
   * Sign out
   */
  async signOut(redirectUri) {
    AuthFeatureFlags.clearActiveProvider();
    
    if (logtoSignOut) {
      return logtoSignOut(redirectUri || window.location.origin);
    }

    // Fallback: just clear local state
    localStorage.removeItem('heir_auth_provider');
    sessionStorage.removeItem('heir_auth_return');
  },

  /**
   * Clear interaction state
   */
  clearState() {
    sessionStorage.removeItem('logto_social_state');
    sessionStorage.removeItem('heir_auth_return');
  },
};

export default LogtoAuthService;
