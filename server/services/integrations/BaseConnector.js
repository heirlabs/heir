/**
 * BaseConnector
 * 
 * Abstract base class for integration connectors.
 * All provider-specific connectors should extend this class.
 */
import { createLogger } from '../../utils/logger.js';

class BaseConnector {
  constructor(providerId) {
    this.providerId = providerId;
    this.logger = createLogger(`Connector:${providerId}`);
  }
  
  /**
   * Build OAuth authorization URL
   * @param {Object} params
   * @param {Object} params.oauthConfig - OAuth configuration from plugin version
   * @param {string} params.redirectUri - Callback URL
   * @param {string} params.state - CSRF state
   * @param {string[]} params.scopes - Requested scopes
   * @returns {string} Authorization URL
   */
  buildAuthorizationUrl({ oauthConfig, redirectUri, state, scopes }) {
    const url = new URL(oauthConfig.authorizationUrl);
    
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', this.getClientId());
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    
    if (scopes && scopes.length > 0) {
      url.searchParams.set('scope', scopes.join(' '));
    }
    
    // Add PKCE if enabled
    if (oauthConfig.pkce) {
      // Note: For real PKCE, we'd generate code_verifier and store it
      // This is simplified for the base implementation
      url.searchParams.set('code_challenge_method', 'S256');
    }
    
    // Add any additional params from config
    if (oauthConfig.additionalParams) {
      for (const [key, value] of Object.entries(oauthConfig.additionalParams)) {
        url.searchParams.set(key, value);
      }
    }
    
    return url.toString();
  }
  
  /**
   * Exchange authorization code for tokens
   * @param {Object} params
   * @param {string} params.code - Authorization code
   * @param {string} params.redirectUri - Callback URL (must match)
   * @param {Object} params.oauthConfig - OAuth configuration
   * @returns {Promise<Object>} Token response
   */
  async exchangeCodeForTokens({ code, redirectUri, oauthConfig }) {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: this.getClientId(),
      client_secret: this.getClientSecret()
    });
    
    const response = await fetch(oauthConfig.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: body.toString()
    });
    
    if (!response.ok) {
      const error = await response.text();
      this.logger.error('Token exchange failed', { status: response.status, error });
      throw new Error(`Token exchange failed: ${response.status}`);
    }
    
    const tokens = await response.json();
    return this.normalizeTokenResponse(tokens);
  }
  
  /**
   * Refresh an access token
   * @param {Object} params
   * @param {string} params.refreshToken - Refresh token
   * @param {Object} params.oauthConfig - OAuth configuration
   * @returns {Promise<Object>} New token response
   */
  async refreshAccessToken({ refreshToken, oauthConfig }) {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: this.getClientId(),
      client_secret: this.getClientSecret()
    });
    
    const response = await fetch(oauthConfig.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: body.toString()
    });
    
    if (!response.ok) {
      const error = await response.text();
      this.logger.error('Token refresh failed', { status: response.status, error });
      throw new Error(`Token refresh failed: ${response.status}`);
    }
    
    const tokens = await response.json();
    return this.normalizeTokenResponse(tokens);
  }
  
  /**
   * Revoke a token
   * @param {Object} params
   * @param {Object} params.credential - OAuthCredential document
   * @param {Object} params.oauthConfig - OAuth configuration
   */
  async revokeToken({ credential, oauthConfig }) {
    if (!oauthConfig.revokeUrl) {
      this.logger.debug('No revoke URL configured');
      return;
    }
    
    const token = credential.getAccessToken();
    
    const body = new URLSearchParams({
      token,
      client_id: this.getClientId(),
      client_secret: this.getClientSecret()
    });
    
    try {
      await fetch(oauthConfig.revokeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
      });
    } catch (error) {
      this.logger.warn('Token revocation failed', { error: error.message });
      // Don't throw - continue with local cleanup
    }
  }
  
  /**
   * Normalize token response from provider
   * Override in subclasses for provider-specific handling
   */
  normalizeTokenResponse(tokens) {
    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_in: tokens.expires_in,
      token_type: tokens.token_type || 'Bearer',
      scope: tokens.scope,
      instance_url: tokens.instance_url,
      id: tokens.id,
      metadata: {}
    };
  }
  
  /**
   * Get client ID for this provider
   * Override in subclasses
   */
  getClientId() {
    throw new Error('getClientId must be implemented by subclass');
  }
  
  /**
   * Get client secret for this provider
   * Override in subclasses
   */
  getClientSecret() {
    throw new Error('getClientSecret must be implemented by subclass');
  }
  
  /**
   * Make an authenticated API request
   * @param {Object} params
   * @param {string} params.method - HTTP method
   * @param {string} params.url - Full URL or path
   * @param {Object} params.credential - OAuthCredential document
   * @param {Object} params.body - Request body (for POST/PUT/PATCH)
   * @param {Object} params.headers - Additional headers
   * @param {Object} params.query - Query parameters
   * @returns {Promise<Object>} Response data
   */
  async apiRequest({ method, url, credential, body, headers = {}, query = {} }) {
    const accessToken = credential.getAccessToken();
    
    // Build URL with query params
    const requestUrl = new URL(url);
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        requestUrl.searchParams.set(key, value);
      }
    }
    
    const requestHeaders = {
      'Authorization': `Bearer ${accessToken}`,
      'Accept': 'application/json',
      ...headers
    };
    
    if (body && typeof body === 'object') {
      requestHeaders['Content-Type'] = 'application/json';
    }
    
    const response = await fetch(requestUrl.toString(), {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error('API request failed', { 
        method, 
        url: requestUrl.toString(), 
        status: response.status,
        error: errorText 
      });
      
      const error = new Error(`API request failed: ${response.status}`);
      error.status = response.status;
      error.response = errorText;
      throw error;
    }
    
    // Handle empty responses
    const text = await response.text();
    if (!text) return null;
    
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  
  /**
   * Fetch entity data (contacts, accounts, etc.)
   * Override in subclasses for provider-specific implementation
   */
  async fetchEntity({ entity, connection, credential, page, limit, query }) {
    throw new Error(`fetchEntity for ${entity} must be implemented by subclass`);
  }
  
  /**
   * Perform a sync operation
   * Override in subclasses for provider-specific implementation
   */
  async performSync({ connection, credential, syncRun, entities, syncType }) {
    throw new Error('performSync must be implemented by subclass');
  }
  
  /**
   * Verify webhook signature
   * Override in subclasses for provider-specific verification
   */
  async verifyWebhookSignature({ signature, payload, headers }) {
    this.logger.warn('verifyWebhookSignature not implemented');
    return false;
  }
  
  /**
   * Handle incoming webhook
   * Override in subclasses
   */
  async handleWebhook({ payload, headers }) {
    this.logger.warn('handleWebhook not implemented');
  }
  
  /**
   * Map provider data to HEIR format
   * Override in subclasses
   */
  mapToHeirFormat(entity, data) {
    throw new Error(`mapToHeirFormat for ${entity} must be implemented by subclass`);
  }
  
  /**
   * Map HEIR data to provider format
   * Override in subclasses
   */
  mapFromHeirFormat(entity, data) {
    throw new Error(`mapFromHeirFormat for ${entity} must be implemented by subclass`);
  }
}

export default BaseConnector;
