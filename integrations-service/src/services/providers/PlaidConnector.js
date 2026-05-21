/**
 * Plaid Bank Aggregation Connector
 * 
 * Implements Plaid Link and data sync for banking data.
 * Supports accounts, transactions, and balances.
 * 
 * Plaid uses a Link token flow, not standard OAuth.
 */
import BaseConnector from '../BaseConnector.js';

class PlaidConnector extends BaseConnector {
  constructor() {
    super('plaid');
    this.baseUrl = process.env.PLAID_ENV === 'production' 
      ? 'https://production.plaid.com'
      : 'https://sandbox.plaid.com';
  }
  
  getClientId() {
    return process.env.PLAID_CLIENT_ID;
  }
  
  getClientSecret() {
    return process.env.PLAID_SECRET;
  }
  
  isAvailable() {
    return !!this.getClientId() && !!this.getClientSecret();
  }
  
  getSupportedFeatures() {
    return ['accounts', 'transactions', 'positions', 'balances'];
  }
  
  /**
   * Create Plaid Link token
   * This is called instead of buildAuthorizationUrl for Plaid
   */
  async createLinkToken(userId) {
    const response = await fetch(`${this.baseUrl}/link/token/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: this.getClientId(),
        secret: this.getClientSecret(),
        user: { client_user_id: userId },
        client_name: 'HEIR Protocol',
        products: ['transactions', 'investments'],
        country_codes: ['US'],
        language: 'en',
        redirect_uri: process.env.PLAID_REDIRECT_URI
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      this.logger.error('Failed to create Plaid link token', { error });
      throw new Error('Failed to create link token');
    }
    
    const data = await response.json();
    return data.link_token;
  }
  
  /**
   * Exchange public token for access token
   * Called after user completes Plaid Link
   */
  async exchangeCodeForTokens({ code }) {
    const response = await fetch(`${this.baseUrl}/item/public_token/exchange`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: this.getClientId(),
        secret: this.getClientSecret(),
        public_token: code
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      this.logger.error('Failed to exchange Plaid token', { error });
      throw new Error('Failed to exchange token');
    }
    
    const data = await response.json();
    
    return {
      access_token: data.access_token,
      refresh_token: null, // Plaid doesn't use refresh tokens
      expires_in: null, // Access tokens don't expire
      token_type: 'Plaid',
      scope: 'transactions investments',
      metadata: {
        item_id: data.item_id
      }
    };
  }
  
  /**
   * Make authenticated Plaid API request
   */
  async plaidRequest(endpoint, body) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: this.getClientId(),
        secret: this.getClientSecret(),
        ...body
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      this.logger.error('Plaid API request failed', { endpoint, error });
      throw new Error(`Plaid API error: ${error.error_message || 'Unknown error'}`);
    }
    
    return response.json();
  }
  
  /**
   * Fetch entity data from Plaid
   */
  async fetchEntity({ entity, connection, credential, page, limit }) {
    const accessToken = credential.getAccessToken();
    
    const entityMap = {
      accounts: () => this.fetchAccounts(accessToken),
      transactions: () => this.fetchTransactions(accessToken, { page, limit }),
      positions: () => this.fetchPositions(accessToken),
      balances: () => this.fetchBalances(accessToken)
    };
    
    const handler = entityMap[entity];
    if (!handler) {
      throw new Error(`Entity '${entity}' not supported for Plaid`);
    }
    
    return handler();
  }
  
  async fetchAccounts(accessToken) {
    const result = await this.plaidRequest('/accounts/get', {
      access_token: accessToken
    });
    
    return {
      records: (result.accounts || []).map(a => this.mapAccountToHeir(a)),
      total: result.accounts?.length || 0,
      hasMore: false
    };
  }
  
  async fetchTransactions(accessToken, { page = 1, limit = 100 }) {
    const offset = (page - 1) * limit;
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const result = await this.plaidRequest('/transactions/get', {
      access_token: accessToken,
      start_date: startDate,
      end_date: endDate,
      options: {
        count: limit,
        offset
      }
    });
    
    return {
      records: (result.transactions || []).map(t => this.mapTransactionToHeir(t)),
      total: result.total_transactions || 0,
      hasMore: offset + result.transactions.length < result.total_transactions
    };
  }
  
  async fetchPositions(accessToken) {
    const result = await this.plaidRequest('/investments/holdings/get', {
      access_token: accessToken
    });
    
    const positions = (result.holdings || []).map(h => {
      const security = result.securities?.find(s => s.security_id === h.security_id);
      return this.mapPositionToHeir(h, security);
    });
    
    return {
      records: positions,
      total: positions.length,
      hasMore: false
    };
  }
  
  async fetchBalances(accessToken) {
    const result = await this.plaidRequest('/accounts/balance/get', {
      access_token: accessToken
    });
    
    return {
      records: (result.accounts || []).map(a => this.mapBalanceToHeir(a)),
      total: result.accounts?.length || 0,
      hasMore: false
    };
  }
  
  /**
   * Perform sync operation
   */
  async performSync({ connection, credential, syncRun, entities }) {
    try {
      for (const entity of entities) {
        await syncRun.updateProgress({ currentEntity: entity, percentComplete: 0 });
        
        let results = { fetched: 0, created: 0, updated: 0, skipped: 0, errors: 0 };
        
        if (entity === 'transactions') {
          // Transactions need pagination
          let page = 1;
          const limit = 500;
          let hasMore = true;
          
          while (hasMore) {
            const data = await this.fetchEntity({
              entity,
              connection,
              credential,
              page,
              limit
            });
            
            results.fetched += data.records.length;
            results.created += data.records.length;
            
            hasMore = data.hasMore;
            page++;
            
            await syncRun.recordApiCall();
          }
        } else {
          // Other entities return all data at once
          const data = await this.fetchEntity({
            entity,
            connection,
            credential,
            page: 1,
            limit: 1000
          });
          
          results.fetched = data.records.length;
          results.created = data.records.length;
          
          await syncRun.recordApiCall();
        }
        
        await syncRun.addEntityResults(entity, results);
      }
      
      await syncRun.complete('success');
      await connection.recordSyncResult(true, syncRun.summary);
      
    } catch (error) {
      this.logger.error('Sync failed', { error: error.message });
      await syncRun.complete('failed', { error });
      await connection.recordSyncResult(false, {}, error.message);
      throw error;
    }
  }
  
  // Mapping functions
  mapAccountToHeir(account) {
    return {
      id: account.account_id,
      source: 'plaid',
      sourceId: account.account_id,
      name: account.name,
      officialName: account.official_name,
      type: account.type,
      subtype: account.subtype,
      mask: account.mask,
      balance: {
        available: account.balances?.available,
        current: account.balances?.current,
        limit: account.balances?.limit,
        currency: account.balances?.iso_currency_code
      },
      institutionId: account.institution_id
    };
  }
  
  mapTransactionToHeir(transaction) {
    return {
      id: transaction.transaction_id,
      source: 'plaid',
      sourceId: transaction.transaction_id,
      accountId: transaction.account_id,
      amount: transaction.amount,
      currency: transaction.iso_currency_code,
      date: transaction.date,
      name: transaction.name,
      merchantName: transaction.merchant_name,
      category: transaction.category,
      pending: transaction.pending,
      paymentChannel: transaction.payment_channel,
      location: transaction.location ? {
        city: transaction.location.city,
        region: transaction.location.region,
        country: transaction.location.country
      } : null
    };
  }
  
  mapPositionToHeir(holding, security) {
    return {
      id: holding.security_id,
      source: 'plaid',
      sourceId: holding.security_id,
      accountId: holding.account_id,
      quantity: holding.quantity,
      costBasis: holding.cost_basis,
      value: holding.institution_value,
      price: holding.institution_price,
      priceAsOf: holding.institution_price_as_of,
      security: security ? {
        name: security.name,
        ticker: security.ticker_symbol,
        type: security.type,
        closePrice: security.close_price
      } : null
    };
  }
  
  mapBalanceToHeir(account) {
    return {
      id: account.account_id,
      source: 'plaid',
      sourceId: account.account_id,
      name: account.name,
      available: account.balances?.available,
      current: account.balances?.current,
      limit: account.balances?.limit,
      currency: account.balances?.iso_currency_code,
      lastUpdated: new Date().toISOString()
    };
  }
}

export default PlaidConnector;
