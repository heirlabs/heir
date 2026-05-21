/**
 * Black Diamond Connector (Stub)
 * 
 * Placeholder connector for Black Diamond wealth management platform.
 * Requires Black Diamond partner API access.
 * 
 * Once API access is obtained, this will support:
 * - Accounts
 * - Portfolios
 * - Holdings/Positions
 * - Transactions
 * - Performance reporting
 */
import BaseConnector from '../BaseConnector.js';

class BlockDiamondConnector extends BaseConnector {
  constructor() {
    super('block-diamond');
    this.baseUrl = 'https://api.blackdiamond.advent.com';
    this.isStub = true;
  }
  
  getClientId() {
    return process.env.BLACKDIAMOND_CLIENT_ID;
  }
  
  getClientSecret() {
    return process.env.BLACKDIAMOND_CLIENT_SECRET;
  }
  
  isAvailable() {
    // Black Diamond requires partner approval
    return !!this.getClientId() && !!this.getClientSecret();
  }
  
  getSupportedFeatures() {
    return ['contacts', 'accounts', 'positions', 'transactions', 'performance'];
  }
  
  /**
   * Check if connector is properly configured
   */
  checkConfiguration() {
    if (!this.getClientId() || !this.getClientSecret()) {
      throw new Error(
        'Black Diamond integration requires partner API access. ' +
        'Please contact HEIR support to enable this integration.'
      );
    }
  }
  
  buildAuthorizationUrl({ oauthConfig, redirectUri, state, scopes }) {
    this.checkConfiguration();
    
    // Black Diamond OAuth 2.0 authorization URL (placeholder)
    const url = new URL(`${this.baseUrl}/oauth/authorize`);
    
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', this.getClientId());
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    
    return url.toString();
  }
  
  async fetchEntity({ entity, connection, credential, page, limit }) {
    this.checkConfiguration();
    
    this.logger.warn('Black Diamond fetchEntity not yet implemented', { entity });
    
    return {
      records: [],
      total: 0,
      hasMore: false
    };
  }
  
  async performSync({ connection, credential, syncRun, entities }) {
    this.checkConfiguration();
    
    this.logger.warn('Black Diamond sync not yet implemented');
    
    await syncRun.complete('failed', { 
      error: new Error('Black Diamond integration pending API access approval') 
    });
    
    throw new Error('Black Diamond integration is not yet available');
  }
}

export default BlockDiamondConnector;
