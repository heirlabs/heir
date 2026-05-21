/**
 * Addepar Connector (Stub)
 * 
 * Placeholder connector for Addepar wealth management platform.
 * Requires Addepar partner API access.
 * 
 * Once API access is obtained, this will support:
 * - Entities (clients, households)
 * - Portfolios
 * - Positions
 * - Transactions
 * - Performance data
 */
import BaseConnector from '../BaseConnector.js';

class AddeparConnector extends BaseConnector {
  constructor() {
    super('addepar');
    this.baseUrl = 'https://api.addepar.com';
    this.isStub = true;
  }
  
  getClientId() {
    return process.env.ADDEPAR_CLIENT_ID;
  }
  
  getClientSecret() {
    return process.env.ADDEPAR_CLIENT_SECRET;
  }
  
  isAvailable() {
    // Addepar requires partner approval
    return !!this.getClientId() && !!this.getClientSecret();
  }
  
  getSupportedFeatures() {
    return ['contacts', 'households', 'accounts', 'positions', 'transactions', 'performance'];
  }
  
  /**
   * Check if connector is properly configured
   */
  checkConfiguration() {
    if (!this.getClientId() || !this.getClientSecret()) {
      throw new Error(
        'Addepar integration requires partner API access. ' +
        'Please contact HEIR support to enable this integration.'
      );
    }
  }
  
  buildAuthorizationUrl({ oauthConfig, redirectUri, state, scopes }) {
    this.checkConfiguration();
    
    // Addepar OAuth 2.0 authorization URL (placeholder)
    const url = new URL(`${this.baseUrl}/oauth/authorize`);
    
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', this.getClientId());
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    
    return url.toString();
  }
  
  async fetchEntity({ entity, connection, credential, page, limit }) {
    this.checkConfiguration();
    
    this.logger.warn('Addepar fetchEntity not yet implemented', { entity });
    
    return {
      records: [],
      total: 0,
      hasMore: false
    };
  }
  
  async performSync({ connection, credential, syncRun, entities }) {
    this.checkConfiguration();
    
    this.logger.warn('Addepar sync not yet implemented');
    
    await syncRun.complete('failed', { 
      error: new Error('Addepar integration pending API access approval') 
    });
    
    throw new Error('Addepar integration is not yet available');
  }
}

export default AddeparConnector;
