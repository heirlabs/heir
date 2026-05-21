/**
 * Seed Plugin Marketplace
 * 
 * Populates the marketplace with curated integration plugins.
 * Run with: node scripts/seed-plugins.js
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Plugin from '../models/Plugin.js';
import PluginVersion from '../models/PluginVersion.js';
import { 
  PLUGIN_CATEGORIES, 
  PLUGIN_STATUS, 
  DISTRIBUTION_TYPES,
  AUTH_TYPES,
  CAPABILITIES 
} from '../types/pluginManifest.js';

dotenv.config();

const PLUGINS = [
  {
    slug: 'salesforce',
    name: 'Salesforce CRM',
    shortDescription: 'Sync contacts, accounts, and opportunities from Salesforce',
    description: `
# Salesforce CRM Integration

Connect your Salesforce CRM to HEIR to automatically sync client data for estate planning.

## Features
- **Contact Sync**: Import contacts and keep them updated
- **Account Data**: Sync company/account information
- **Opportunities**: Track opportunities for client conversion
- **Notes & Tasks**: Access notes and tasks associated with contacts

## Setup
1. Install the integration
2. Click "Connect" to authorize HEIR with your Salesforce account
3. Select which data types to sync
4. Enable auto-sync for continuous updates

## Requirements
- Salesforce account with API access
- API Enabled permission in Salesforce
    `,
    category: PLUGIN_CATEGORIES.CRM,
    tags: ['crm', 'salesforce', 'contacts', 'enterprise'],
    vendor: {
      name: 'HEIR',
      url: 'https://heir.es',
      verified: true
    },
    isBundled: true,
    isFeatured: true,
    version: {
      version: '1.0.0',
      capabilities: [
        CAPABILITIES.CONTACTS_READ,
        CAPABILITIES.CONTACTS_SYNC,
        CAPABILITIES.NOTES_READ,
        CAPABILITIES.TASKS_READ
      ],
      heirScopes: ['heir:contacts:write', 'heir:user:read'],
      connector: {
        authType: AUTH_TYPES.OAUTH2_AUTH_CODE,
        provider: 'salesforce',
        oauth: {
          authorizationUrl: 'https://login.salesforce.com/services/oauth2/authorize',
          tokenUrl: 'https://login.salesforce.com/services/oauth2/token',
          revokeUrl: 'https://login.salesforce.com/services/oauth2/revoke',
          scopes: ['api', 'refresh_token', 'offline_access']
        },
        api: {
          baseUrl: 'https://{instance}.salesforce.com',
          version: 'v59.0'
        }
      },
      features: {
        bulkSync: true,
        incrementalSync: true,
        bidirectionalSync: false
      },
      distribution: {
        adapterPath: 'services/integrations/providers/SalesforceConnector.js'
      }
    }
  },
  {
    slug: 'wealthbox',
    name: 'Wealthbox CRM',
    shortDescription: 'Connect your Wealthbox CRM for contact and household sync',
    description: `
# Wealthbox CRM Integration

Sync your Wealthbox CRM data with HEIR for seamless estate planning workflows.

## Features
- **Contacts**: Sync all contacts with full details
- **Households**: Import household relationships
- **Notes**: Access client notes
- **Tasks**: View and track tasks

## Setup
1. Install the integration
2. Authorize HEIR with your Wealthbox account
3. Configure sync settings
4. Start syncing!
    `,
    category: PLUGIN_CATEGORIES.CRM,
    tags: ['crm', 'wealthbox', 'financial-advisor', 'contacts'],
    vendor: {
      name: 'HEIR',
      url: 'https://heir.es',
      verified: true
    },
    isBundled: true,
    isFeatured: true,
    version: {
      version: '1.0.0',
      capabilities: [
        CAPABILITIES.CONTACTS_READ,
        CAPABILITIES.CONTACTS_SYNC,
        CAPABILITIES.HOUSEHOLDS_READ,
        CAPABILITIES.NOTES_READ,
        CAPABILITIES.TASKS_READ
      ],
      heirScopes: ['heir:contacts:write', 'heir:user:read'],
      connector: {
        authType: AUTH_TYPES.OAUTH2_AUTH_CODE,
        provider: 'wealthbox',
        oauth: {
          authorizationUrl: 'https://app.crmworkspace.com/oauth/authorize',
          tokenUrl: 'https://app.crmworkspace.com/oauth/token',
          scopes: []
        },
        api: {
          baseUrl: 'https://api.crmworkspace.com/v1'
        }
      },
      features: {
        bulkSync: true,
        incrementalSync: true
      },
      distribution: {
        adapterPath: 'services/integrations/providers/WealthboxConnector.js'
      }
    }
  },
  {
    slug: 'redtail',
    name: 'Redtail CRM',
    shortDescription: 'Integrate with Redtail CRM for contact and activity sync',
    description: `
# Redtail CRM Integration

Connect Redtail CRM to sync contacts, notes, and activities.

## Features
- **Contacts**: Full contact sync with all fields
- **Notes**: Access client notes and history
- **Activities**: View activities and tasks
- **Categories**: Maintain Redtail categorization

## Authentication
Redtail uses API key authentication. You'll need your Redtail API key to connect.
    `,
    category: PLUGIN_CATEGORIES.CRM,
    tags: ['crm', 'redtail', 'financial-advisor', 'contacts'],
    vendor: {
      name: 'HEIR',
      url: 'https://heir.es',
      verified: true
    },
    isBundled: true,
    isFeatured: false,
    version: {
      version: '1.0.0',
      capabilities: [
        CAPABILITIES.CONTACTS_READ,
        CAPABILITIES.CONTACTS_SYNC,
        CAPABILITIES.NOTES_READ,
        CAPABILITIES.TASKS_READ
      ],
      heirScopes: ['heir:contacts:write', 'heir:user:read'],
      connector: {
        authType: AUTH_TYPES.API_KEY,
        provider: 'redtail',
        apiKey: {
          headerName: 'Authorization'
        },
        api: {
          baseUrl: 'https://api2.redtailtechnology.com/crm/v1/rest'
        }
      },
      features: {
        bulkSync: true
      },
      distribution: {
        adapterPath: 'services/integrations/providers/RedtailConnector.js'
      }
    }
  },
  {
    slug: 'plaid',
    name: 'Plaid Banking',
    shortDescription: 'Connect bank accounts via Plaid for account and transaction data',
    description: `
# Plaid Banking Integration

Connect client bank accounts through Plaid to access financial data.

## Features
- **Accounts**: View all connected bank accounts
- **Balances**: Real-time balance information
- **Transactions**: Transaction history (90 days)
- **Holdings**: Investment positions

## Security
- Bank-grade security through Plaid
- Credentials never touch HEIR servers
- Read-only access to financial data
    `,
    category: PLUGIN_CATEGORIES.BANKING,
    tags: ['banking', 'plaid', 'accounts', 'transactions', 'aggregation'],
    vendor: {
      name: 'HEIR',
      url: 'https://heir.es',
      verified: true
    },
    isBundled: true,
    isFeatured: true,
    version: {
      version: '1.0.0',
      capabilities: [
        CAPABILITIES.ACCOUNTS_READ,
        CAPABILITIES.TRANSACTIONS_READ,
        CAPABILITIES.POSITIONS_READ
      ],
      heirScopes: ['heir:user:read'],
      connector: {
        authType: AUTH_TYPES.OAUTH2_AUTH_CODE,
        provider: 'plaid',
        oauth: {
          authorizationUrl: 'plaid-link', // Uses Plaid Link instead
          tokenUrl: 'https://sandbox.plaid.com/item/public_token/exchange'
        },
        api: {
          baseUrl: 'https://sandbox.plaid.com'
        }
      },
      features: {
        bulkSync: true,
        realTimeSync: false
      },
      distribution: {
        adapterPath: 'services/integrations/providers/PlaidConnector.js'
      }
    }
  },
  {
    slug: 'schwab',
    name: 'Charles Schwab',
    shortDescription: 'Connect Schwab accounts for portfolio and transaction data',
    description: `
# Charles Schwab Integration

Connect Charles Schwab accounts to access brokerage data.

## Features
- **Accounts**: View all Schwab accounts
- **Positions**: Current holdings and positions
- **Transactions**: Transaction history
- **Balances**: Account balances

## Note
This integration requires partner API access. Contact support for availability.
    `,
    category: PLUGIN_CATEGORIES.BROKERAGE,
    tags: ['brokerage', 'schwab', 'investments', 'portfolio'],
    vendor: {
      name: 'HEIR',
      url: 'https://heir.es',
      verified: true
    },
    isBundled: true,
    isFeatured: false,
    visibility: 'beta',
    version: {
      version: '0.1.0',
      capabilities: [
        CAPABILITIES.ACCOUNTS_READ,
        CAPABILITIES.POSITIONS_READ,
        CAPABILITIES.TRANSACTIONS_READ
      ],
      heirScopes: ['heir:user:read'],
      connector: {
        authType: AUTH_TYPES.OAUTH2_AUTH_CODE,
        provider: 'schwab',
        oauth: {
          authorizationUrl: 'https://api.schwabapi.com/v1/oauth/authorize',
          tokenUrl: 'https://api.schwabapi.com/v1/oauth/token'
        },
        api: {
          baseUrl: 'https://api.schwabapi.com'
        }
      },
      requirements: {
        envVars: ['SCHWAB_CLIENT_ID', 'SCHWAB_CLIENT_SECRET']
      },
      distribution: {
        adapterPath: 'services/integrations/providers/SchwabConnector.js'
      }
    }
  },
  {
    slug: 'emoney',
    name: 'eMoney Advisor',
    shortDescription: 'Connect eMoney for financial planning data',
    description: `
# eMoney Advisor Integration

Connect eMoney Advisor for comprehensive financial planning data.

## Features
- **Clients**: Sync client information
- **Plans**: Access financial plans
- **Goals**: View planning goals

## Note
This integration requires eMoney partner API access.
    `,
    category: PLUGIN_CATEGORIES.FINANCIAL_PLANNING,
    tags: ['financial-planning', 'emoney', 'wealth-management'],
    vendor: {
      name: 'HEIR',
      url: 'https://heir.es',
      verified: true
    },
    isBundled: true,
    isFeatured: false,
    visibility: 'beta',
    version: {
      version: '0.1.0',
      capabilities: [
        CAPABILITIES.CONTACTS_READ,
        CAPABILITIES.HOUSEHOLDS_READ,
        CAPABILITIES.PLANS_READ,
        CAPABILITIES.GOALS_READ
      ],
      heirScopes: ['heir:contacts:write', 'heir:user:read'],
      connector: {
        authType: AUTH_TYPES.OAUTH2_AUTH_CODE,
        provider: 'emoney',
        oauth: {
          authorizationUrl: 'https://api.emoneyadvisor.com/oauth/authorize',
          tokenUrl: 'https://api.emoneyadvisor.com/oauth/token'
        }
      },
      requirements: {
        envVars: ['EMONEY_CLIENT_ID', 'EMONEY_CLIENT_SECRET']
      },
      distribution: {
        adapterPath: 'services/integrations/providers/EmoneyConnector.js'
      }
    }
  },
  {
    slug: 'addepar',
    name: 'Addepar',
    shortDescription: 'Connect Addepar for wealth management data',
    description: `
# Addepar Integration

Connect Addepar wealth management platform for portfolio data.

## Features
- **Entities**: Clients and households
- **Portfolios**: Portfolio data
- **Positions**: Holdings and positions
- **Performance**: Performance metrics

## Note
This integration requires Addepar partner API access.
    `,
    category: PLUGIN_CATEGORIES.PORTFOLIO,
    tags: ['portfolio', 'addepar', 'wealth-management', 'analytics'],
    vendor: {
      name: 'HEIR',
      url: 'https://heir.es',
      verified: true
    },
    isBundled: true,
    isFeatured: false,
    visibility: 'beta',
    version: {
      version: '0.1.0',
      capabilities: [
        CAPABILITIES.CONTACTS_READ,
        CAPABILITIES.ACCOUNTS_READ,
        CAPABILITIES.POSITIONS_READ,
        CAPABILITIES.TRANSACTIONS_READ
      ],
      heirScopes: ['heir:user:read'],
      connector: {
        authType: AUTH_TYPES.OAUTH2_AUTH_CODE,
        provider: 'addepar',
        oauth: {
          authorizationUrl: 'https://api.addepar.com/oauth/authorize',
          tokenUrl: 'https://api.addepar.com/oauth/token'
        }
      },
      requirements: {
        envVars: ['ADDEPAR_CLIENT_ID', 'ADDEPAR_CLIENT_SECRET']
      },
      distribution: {
        adapterPath: 'services/integrations/providers/AddeparConnector.js'
      }
    }
  },
  {
    slug: 'block-diamond',
    name: 'Black Diamond',
    shortDescription: 'Connect Black Diamond for portfolio management',
    description: `
# Black Diamond Integration

Connect Black Diamond wealth platform for portfolio and performance data.

## Features
- **Accounts**: Client accounts
- **Portfolios**: Portfolio composition
- **Holdings**: Current positions
- **Performance**: Performance reporting

## Note
This integration requires Black Diamond partner API access.
    `,
    category: PLUGIN_CATEGORIES.PORTFOLIO,
    tags: ['portfolio', 'black-diamond', 'performance', 'reporting'],
    vendor: {
      name: 'HEIR',
      url: 'https://heir.es',
      verified: true
    },
    isBundled: true,
    isFeatured: false,
    visibility: 'beta',
    version: {
      version: '0.1.0',
      capabilities: [
        CAPABILITIES.CONTACTS_READ,
        CAPABILITIES.ACCOUNTS_READ,
        CAPABILITIES.POSITIONS_READ
      ],
      heirScopes: ['heir:user:read'],
      connector: {
        authType: AUTH_TYPES.OAUTH2_AUTH_CODE,
        provider: 'block-diamond',
        oauth: {
          authorizationUrl: 'https://api.blackdiamond.advent.com/oauth/authorize',
          tokenUrl: 'https://api.blackdiamond.advent.com/oauth/token'
        }
      },
      requirements: {
        envVars: ['BLACKDIAMOND_CLIENT_ID', 'BLACKDIAMOND_CLIENT_SECRET']
      },
      distribution: {
        adapterPath: 'services/integrations/providers/BlockDiamondConnector.js'
      }
    }
  }
];

async function seedPlugins() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    for (const pluginData of PLUGINS) {
      const { version: versionData, ...pluginFields } = pluginData;
      
      // Check if plugin exists
      let plugin = await Plugin.findOne({ slug: pluginData.slug });
      
      if (plugin) {
        console.log(`Updating plugin: ${pluginData.slug}`);
        Object.assign(plugin, pluginFields);
      } else {
        console.log(`Creating plugin: ${pluginData.slug}`);
        plugin = new Plugin({
          ...pluginFields,
          status: PLUGIN_STATUS.PUBLISHED,
          distributionType: DISTRIBUTION_TYPES.CURATED,
          publishedAt: new Date()
        });
      }
      
      await plugin.save();

      // Check if version exists
      let version = await PluginVersion.findOne({
        plugin: plugin._id,
        version: versionData.version
      });

      if (version) {
        console.log(`  Updating version: ${versionData.version}`);
        Object.assign(version, versionData);
      } else {
        console.log(`  Creating version: ${versionData.version}`);
        version = new PluginVersion({
          plugin: plugin._id,
          ...versionData,
          status: 'published',
          publishedAt: new Date()
        });
      }

      await version.save();

      // Update plugin's current version reference
      plugin.currentVersion = version._id;
      plugin.currentVersionString = version.version;
      await plugin.save();
    }

    console.log('\nPlugin seeding complete!');
    console.log(`Total plugins: ${PLUGINS.length}`);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run if called directly
seedPlugins();
