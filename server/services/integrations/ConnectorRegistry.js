/**
 * ConnectorRegistry
 * 
 * Central registry for integration connectors.
 * Manages connector instances and provides lookup by provider ID.
 */
import { createLogger } from '../../utils/logger.js';

// Import provider connectors
import SalesforceConnector from './providers/SalesforceConnector.js';
import WealthboxConnector from './providers/WealthboxConnector.js';
import RedtailConnector from './providers/RedtailConnector.js';
import PlaidConnector from './providers/PlaidConnector.js';
import SchwabConnector from './providers/SchwabConnector.js';
import EmoneyConnector from './providers/EmoneyConnector.js';
import AddeparConnector from './providers/AddeparConnector.js';
import BlockDiamondConnector from './providers/BlockDiamondConnector.js';

const logger = createLogger('ConnectorRegistry');

class ConnectorRegistry {
  constructor() {
    this.connectors = new Map();
    this.registerBuiltinConnectors();
  }
  
  /**
   * Register built-in connectors
   */
  registerBuiltinConnectors() {
    // CRM Connectors
    this.register('salesforce', new SalesforceConnector());
    this.register('wealthbox', new WealthboxConnector());
    this.register('redtail', new RedtailConnector());
    
    // Banking/Aggregation
    this.register('plaid', new PlaidConnector());
    
    // Brokerage
    this.register('schwab', new SchwabConnector());
    
    // Financial Planning (stubs - require partner access)
    this.register('emoney', new EmoneyConnector());
    this.register('addepar', new AddeparConnector());
    this.register('block-diamond', new BlockDiamondConnector());
    
    logger.info('Registered connectors', { 
      providers: Array.from(this.connectors.keys()) 
    });
  }
  
  /**
   * Register a connector
   * @param {string} providerId - Provider identifier
   * @param {BaseConnector} connector - Connector instance
   */
  register(providerId, connector) {
    if (this.connectors.has(providerId)) {
      logger.warn('Overwriting existing connector', { providerId });
    }
    this.connectors.set(providerId, connector);
  }
  
  /**
   * Get a connector by provider ID
   * @param {string} providerId - Provider identifier
   * @returns {BaseConnector|null} Connector instance or null
   */
  getConnector(providerId) {
    const connector = this.connectors.get(providerId);
    if (!connector) {
      logger.debug('Connector not found', { providerId });
      return null;
    }
    return connector;
  }
  
  /**
   * Check if a connector is available
   * @param {string} providerId - Provider identifier
   * @returns {boolean}
   */
  hasConnector(providerId) {
    return this.connectors.has(providerId);
  }
  
  /**
   * Get all registered provider IDs
   * @returns {string[]}
   */
  getProviderIds() {
    return Array.from(this.connectors.keys());
  }
  
  /**
   * Get connector status for all providers
   * @returns {Object[]}
   */
  getStatus() {
    const status = [];
    for (const [id, connector] of this.connectors) {
      status.push({
        providerId: id,
        available: connector.isAvailable?.() ?? false,
        stub: !!connector.isStub,
        features: connector.getSupportedFeatures?.() ?? []
      });
    }
    return status;
  }
}

// Singleton instance
const registry = new ConnectorRegistry();

export default registry;
export { ConnectorRegistry };
