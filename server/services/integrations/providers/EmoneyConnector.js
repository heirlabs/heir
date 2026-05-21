/**
 * eMoney Advisor Connector (Stub)
 * 
 * Placeholder connector for eMoney Advisor financial planning integration.
 * Requires eMoney partner API access.
 * 
 * Once API access is obtained, this will support:
 * - Client data
 * - Financial plans
 * - Goals and scenarios
 * - Documents
 */
import BaseConnector from '../BaseConnector.js';

class EmoneyConnector extends BaseConnector {
  constructor() {
    super('emoney');
    this.baseUrl = 'https://api.emoneyadvisor.com';
    this.isStub = true;
  }
  
  getClientId() {
    return process.env.EMONEY_CLIENT_ID;
  }
  
  getClientSecret() {
    return process.env.EMONEY_CLIENT_SECRET;
  }
  
  isAvailable() {
    // eMoney requires partner approval
    return !!this.getClientId() && !!this.getClientSecret();
  }
  
  getSupportedFeatures() {
    return ['contacts', 'households', 'plans', 'goals', 'documents'];
  }
  
  /**
   * Check if connector is properly configured
   */
  checkConfiguration() {
    if (!this.getClientId() || !this.getClientSecret()) {
      throw new Error(
        'eMoney Advisor integration requires partner API access. ' +
        'Please contact HEIR support to enable this integration.'
      );
    }
  }
  
  buildAuthorizationUrl({ oauthConfig, redirectUri, state, scopes }) {
    this.checkConfiguration();
    
    // eMoney OAuth 2.0 authorization URL (placeholder)
    const url = new URL(`${this.baseUrl}/oauth/authorize`);
    
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', this.getClientId());
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    
    return url.toString();
  }
  
  async fetchEntity({ entity, connection, credential, page, limit }) {
    this.checkConfiguration();
    
    this.logger.warn('eMoney fetchEntity not yet implemented', { entity });
    
    return {
      records: [],
      total: 0,
      hasMore: false
    };
  }
  
  async performSync({ connection, credential, syncRun, entities }) {
    this.checkConfiguration();
    
    this.logger.warn('eMoney sync not yet implemented');
    
    await syncRun.complete('failed', { 
      error: new Error('eMoney integration pending API access approval') 
    });
    
    throw new Error('eMoney integration is not yet available');
  }
}

export default EmoneyConnector;
