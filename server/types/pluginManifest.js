/**
 * HEIR Plugin Manifest Schema
 * 
 * Aligned with Element SDK patterns for plugin metadata, permissions, and capabilities.
 * This defines the contract for integration plugins in the HEIR marketplace.
 * 
 * @module pluginManifest
 */

/**
 * Plugin categories supported in the marketplace
 */
export const PLUGIN_CATEGORIES = {
  CRM: 'crm',                    // Customer Relationship Management (Salesforce, Wealthbox, Redtail)
  PORTFOLIO: 'portfolio',        // Portfolio Management (Addepar, Block Diamond)
  FINANCIAL_PLANNING: 'financial_planning', // Financial Planning (eMoney)
  BROKERAGE: 'brokerage',        // Brokerage/Custodian (Charles Schwab)
  BANKING: 'banking',            // Banking/Aggregation (Plaid, banks)
  DOCUMENT: 'document',          // Document Management
  COMMUNICATION: 'communication', // Communication tools
  ANALYTICS: 'analytics'         // Analytics/Reporting
};

/**
 * OAuth authentication types supported
 */
export const AUTH_TYPES = {
  OAUTH2_AUTH_CODE: 'oauth2_authorization_code',  // Standard OAuth 2.0 with auth code flow
  OAUTH2_AUTH_CODE_PKCE: 'oauth2_authorization_code_pkce', // OAuth 2.0 with PKCE
  OAUTH2_CLIENT_CREDENTIALS: 'oauth2_client_credentials', // Service-to-service
  API_KEY: 'api_key',            // Simple API key auth
  BASIC_AUTH: 'basic_auth'       // Basic authentication
};

/**
 * Data capabilities a plugin can provide
 */
export const CAPABILITIES = {
  // Contact/People management
  CONTACTS_READ: 'contacts:read',
  CONTACTS_WRITE: 'contacts:write',
  CONTACTS_SYNC: 'contacts:sync',
  
  // Household/Relationship management  
  HOUSEHOLDS_READ: 'households:read',
  HOUSEHOLDS_WRITE: 'households:write',
  
  // Account/Portfolio data
  ACCOUNTS_READ: 'accounts:read',
  ACCOUNTS_WRITE: 'accounts:write',
  
  // Financial positions/holdings
  POSITIONS_READ: 'positions:read',
  POSITIONS_SYNC: 'positions:sync',
  
  // Transaction history
  TRANSACTIONS_READ: 'transactions:read',
  TRANSACTIONS_SYNC: 'transactions:sync',
  
  // Notes/Activities
  NOTES_READ: 'notes:read',
  NOTES_WRITE: 'notes:write',
  
  // Tasks/Reminders
  TASKS_READ: 'tasks:read',
  TASKS_WRITE: 'tasks:write',
  
  // Documents
  DOCUMENTS_READ: 'documents:read',
  DOCUMENTS_WRITE: 'documents:write',
  
  // Financial planning data
  PLANS_READ: 'plans:read',
  GOALS_READ: 'goals:read',
  
  // Beneficiary mapping
  BENEFICIARIES_SYNC: 'beneficiaries:sync'
};

/**
 * HEIR API scopes that a plugin can request access to
 */
export const HEIR_API_SCOPES = {
  USER_PROFILE_READ: 'heir:user:read',      // Read user profile
  CONTACTS_READ: 'heir:contacts:read',      // Read HEIR contacts/beneficiaries
  CONTACTS_WRITE: 'heir:contacts:write',    // Write to HEIR contacts
  VAULTS_READ: 'heir:vaults:read',          // Read vault metadata
  DOCUMENTS_READ: 'heir:documents:read',    // Read legal documents metadata
  NOTIFICATIONS: 'heir:notifications'       // Send notifications
};

/**
 * Plugin distribution types
 */
export const DISTRIBUTION_TYPES = {
  CURATED: 'curated',      // Bundled with HEIR, first-party
  VERIFIED: 'verified',    // Third-party but verified/signed
  COMMUNITY: 'community'   // Third-party community plugins
};

/**
 * Plugin status values
 */
export const PLUGIN_STATUS = {
  DRAFT: 'draft',
  PENDING_REVIEW: 'pending_review',
  PUBLISHED: 'published',
  DEPRECATED: 'deprecated',
  DISABLED: 'disabled'
};

/**
 * Connection status values
 */
export const CONNECTION_STATUS = {
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  ERROR: 'error',
  PENDING: 'pending',           // OAuth in progress
  REQUIRES_REAUTH: 'requires_reauth',
  EXPIRED: 'expired'
};

/**
 * Sync status values
 */
export const SYNC_STATUS = {
  IDLE: 'idle',
  SYNCING: 'syncing',
  SUCCESS: 'success',
  FAILED: 'failed',
  PARTIAL: 'partial'
};

/**
 * Validate a plugin manifest object
 * @param {Object} manifest - The plugin manifest to validate
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validatePluginManifest(manifest) {
  const errors = [];
  
  // Required metadata fields
  if (!manifest.id || typeof manifest.id !== 'string') {
    errors.push('manifest.id is required and must be a string');
  } else if (!/^[a-z0-9-]+$/.test(manifest.id)) {
    errors.push('manifest.id must be lowercase alphanumeric with hyphens only');
  }
  
  if (!manifest.name || typeof manifest.name !== 'string') {
    errors.push('manifest.name is required and must be a string');
  }
  
  if (!manifest.version || !/^\d+\.\d+\.\d+/.test(manifest.version)) {
    errors.push('manifest.version is required and must follow semver (x.y.z)');
  }
  
  if (!manifest.description || typeof manifest.description !== 'string') {
    errors.push('manifest.description is required');
  }
  
  // Category validation
  if (!manifest.category || !Object.values(PLUGIN_CATEGORIES).includes(manifest.category)) {
    errors.push(`manifest.category must be one of: ${Object.values(PLUGIN_CATEGORIES).join(', ')}`);
  }
  
  // Vendor info
  if (!manifest.vendor || !manifest.vendor.name) {
    errors.push('manifest.vendor.name is required');
  }
  
  // Auth configuration (for integration plugins)
  if (manifest.connector) {
    if (!manifest.connector.authType || !Object.values(AUTH_TYPES).includes(manifest.connector.authType)) {
      errors.push(`manifest.connector.authType must be one of: ${Object.values(AUTH_TYPES).join(', ')}`);
    }
    
    if (manifest.connector.authType?.startsWith('oauth2') && !manifest.connector.oauth) {
      errors.push('manifest.connector.oauth configuration is required for OAuth auth types');
    }
  }
  
  // Capabilities validation
  if (manifest.capabilities && Array.isArray(manifest.capabilities)) {
    const validCapabilities = Object.values(CAPABILITIES);
    for (const cap of manifest.capabilities) {
      if (!validCapabilities.includes(cap)) {
        errors.push(`Invalid capability: ${cap}`);
      }
    }
  }
  
  // HEIR API scopes validation
  if (manifest.heirScopes && Array.isArray(manifest.heirScopes)) {
    const validScopes = Object.values(HEIR_API_SCOPES);
    for (const scope of manifest.heirScopes) {
      if (!validScopes.includes(scope)) {
        errors.push(`Invalid HEIR API scope: ${scope}`);
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Example plugin manifest structure (for documentation)
 */
export const MANIFEST_EXAMPLE = {
  // Core metadata
  id: 'salesforce-crm',
  name: 'Salesforce CRM',
  version: '1.0.0',
  description: 'Sync contacts, accounts, and opportunities from Salesforce',
  category: PLUGIN_CATEGORIES.CRM,
  
  // Vendor information
  vendor: {
    name: 'HEIR',
    url: 'https://heir.es',
    support: 'support@heir.es',
    privacyPolicy: 'https://heir.es/privacy',
    termsOfService: 'https://heir.es/terms'
  },
  
  // Display assets
  icons: {
    small: '/plugins/salesforce/icon-32.png',   // 32x32
    medium: '/plugins/salesforce/icon-64.png',  // 64x64
    large: '/plugins/salesforce/icon-128.png'   // 128x128
  },
  
  // Data capabilities this plugin provides
  capabilities: [
    CAPABILITIES.CONTACTS_READ,
    CAPABILITIES.CONTACTS_WRITE,
    CAPABILITIES.CONTACTS_SYNC,
    CAPABILITIES.NOTES_READ,
    CAPABILITIES.TASKS_READ
  ],
  
  // HEIR API scopes needed
  heirScopes: [
    HEIR_API_SCOPES.CONTACTS_WRITE,
    HEIR_API_SCOPES.USER_PROFILE_READ
  ],
  
  // Connector configuration (for integration plugins)
  connector: {
    authType: AUTH_TYPES.OAUTH2_AUTH_CODE,
    
    // OAuth configuration
    oauth: {
      authorizationUrl: 'https://login.salesforce.com/services/oauth2/authorize',
      tokenUrl: 'https://login.salesforce.com/services/oauth2/token',
      revokeUrl: 'https://login.salesforce.com/services/oauth2/revoke',
      scopes: ['api', 'refresh_token', 'offline_access'],
      pkce: false
    },
    
    // API configuration
    api: {
      baseUrl: 'https://{instance}.salesforce.com',
      version: 'v59.0'
    },
    
    // Webhook support
    webhooks: {
      supported: true,
      events: ['contact.created', 'contact.updated', 'opportunity.closed']
    }
  },
  
  // Distribution info
  distribution: {
    type: DISTRIBUTION_TYPES.CURATED,
    bundled: true  // Included in HEIR app bundle
  },
  
  // Feature flags
  features: {
    realTimeSync: false,
    bulkSync: true,
    webhookIngestion: true,
    bidirectionalSync: true
  },
  
  // Requirements
  requirements: {
    minHeirVersion: '1.0.0',
    tierRequired: null  // null = all tiers, or 'premium', 'family_office', etc.
  }
};

export default {
  PLUGIN_CATEGORIES,
  AUTH_TYPES,
  CAPABILITIES,
  HEIR_API_SCOPES,
  DISTRIBUTION_TYPES,
  PLUGIN_STATUS,
  CONNECTION_STATUS,
  SYNC_STATUS,
  validatePluginManifest,
  MANIFEST_EXAMPLE
};
