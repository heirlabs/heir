#!/usr/bin/env node
/**
 * Logto Setup Script
 * 
 * Automatically configures Logto for HEIR.ES production:
 * - Creates/updates applications (SPA, Native, Waitlist)
 * - Configures social connectors (Apple, Google, X)
 * - Sets up webhook
 * - Configures sign-in experience
 * 
 * Usage:
 *   node scripts/setup-logto.js
 * 
 * Requires environment variables:
 *   LOGTO_ENDPOINT=https://auth.heir.es
 *   LOGTO_MANAGEMENT_API_APP_ID=your_m2m_app_id
 *   LOGTO_MANAGEMENT_API_APP_SECRET=your_m2m_secret
 */

import dotenv from 'dotenv';
import crypto from 'crypto';
import { createLogger } from '../server/utils/logger.js';

// Load .env and .env.local
dotenv.config();
dotenv.config({ path: '.env.local' });

const logger = createLogger('LogtoSetup');

// Configuration
const LOGTO_ENDPOINT = process.env.LOGTO_ENDPOINT || 'https://auth.heir.es';
const M2M_APP_ID = process.env.LOGTO_MANAGEMENT_API_APP_ID;
const M2M_APP_SECRET = process.env.LOGTO_MANAGEMENT_API_APP_SECRET;

// M2M token cache
let m2mToken = null;
let tokenExpiresAt = 0;

/**
 * Get available API resources
 * In Logto Cloud, we need to check the admin console for the exact resource identifier
 */
async function getAPIResources() {
  // The resource identifier should be visible in:
  // Logto Admin Console → API Resources → Logto Management API
  // It's typically: https://[tenant-id].logto.app/api
  // But with custom domains, it might be different
  
  // Try to query resources endpoint (if accessible)
  try {
    const token = await getM2MTokenWithoutResource();
    if (token) {
      const response = await fetch(`${LOGTO_ENDPOINT}/api/resources`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        return await response.json();
      }
    }
  } catch (e) {
    // Ignore - we'll use fallback
  }
  
  return null;
}

/**
 * Try to get token without resource (won't work but might give us hints)
 */
async function getM2MTokenWithoutResource() {
  // This won't work but might return error with resource info
  return null;
}

/**
 * Get M2M access token
 */
async function getM2MToken() {
  // Check cache
  if (m2mToken && Date.now() < tokenExpiresAt - 60000) {
    return m2mToken;
  }

  logger.info('Acquiring M2M access token...');

  // First, try to get available resources
  const tokenData = await getAPIResources();
  
  // The Management API resource identifier for Logto Cloud
  // Can be overridden via env var, otherwise try common formats
  const managementApiResource = process.env.LOGTO_MANAGEMENT_API_RESOURCE || `${LOGTO_ENDPOINT}/api`;
  
  // Try different resource formats
  const resourceOptions = [
    managementApiResource,
    `https://api.logto.io/api`,
  ];

  // If token data has resource info, use it
  if (tokenData?.resource) {
    resourceOptions.unshift(tokenData.resource);
  }

  let lastError = null;
  for (const resource of resourceOptions) {
    try {
      const response = await fetch(`${LOGTO_ENDPOINT}/oidc/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: M2M_APP_ID,
          client_secret: M2M_APP_SECRET,
          resource: resource,
          scope: 'all',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        m2mToken = data.access_token;
        tokenExpiresAt = Date.now() + (data.expires_in * 1000);
        logger.info('M2M token acquired successfully');
        return m2mToken;
      }
      
      lastError = await response.text();
      logger.debug(`Failed with resource ${resource}: ${lastError}`);
    } catch (err) {
      lastError = err.message;
    }
  }
  
  // If all failed, try without resource parameter
  logger.info('Trying without resource parameter...');
  const response = await fetch(`${LOGTO_ENDPOINT}/oidc/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: M2M_APP_ID,
      client_secret: M2M_APP_SECRET,
      scope: 'all',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    const errorObj = JSON.parse(error);
    
    if (errorObj.code === 'oidc.invalid_target') {
      logger.error('\n❌ M2M Authentication Failed!');
      logger.error('The resource identifier might be incorrect for your Logto Cloud setup.');
      logger.error('\nPlease check the exact resource identifier:');
      logger.error('1. Go to Logto Admin Console → API Resources');
      logger.error('2. Find "Logto Management API" resource');
      logger.error('3. Copy the exact resource identifier');
      logger.error('4. Set it as LOGTO_MANAGEMENT_API_RESOURCE in .env.local');
      logger.error('   Example: LOGTO_MANAGEMENT_API_RESOURCE=https://[tenant-id].logto.app/api');
      logger.error('\nAlso verify:');
      logger.error('- Your M2M app has a role assigned (Applications → Your M2M App → Roles tab)');
      logger.error('- The role includes "Logto Management API" with "all" permission\n');
    }
    
    throw new Error(`Failed to get M2M token: ${response.status} ${error}`);
  }

  const data = await response.json();
  m2mToken = data.access_token;
  tokenExpiresAt = Date.now() + (data.expires_in * 1000);

  logger.info('M2M token acquired successfully');
  return m2mToken;
}

/**
 * Make authenticated Management API call
 */
async function callAPI(endpoint, options = {}) {
  const token = await getM2MToken();
  
  const url = `${LOGTO_ENDPOINT}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    logger.error(`API call failed: ${endpoint}`, { status: response.status, error });
    throw new Error(`API error: ${response.status} ${error}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

/**
 * List all applications
 */
async function listApplications() {
  logger.info('Fetching applications...');
  return await callAPI('/api/applications');
}

/**
 * Create or update application
 */
async function createOrUpdateApplication(appData) {
  const { name, type, description } = appData;
  
  logger.info(`Creating/updating application: ${name}`);

  // Check if app exists
  const apps = await listApplications();
  const existing = apps.find(app => app.name === name);

  if (existing) {
    logger.info(`Application "${name}" already exists, updating...`);
    return await callAPI(`/api/applications/${existing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name,
        description,
        ...appData.updates || {},
      }),
    });
  }

  // Create new application
  return await callAPI('/api/applications', {
    method: 'POST',
    body: JSON.stringify({
      name,
      type,
      description,
      ...appData.config || {},
    }),
  });
}

/**
 * Configure application redirect URIs
 */
async function updateApplicationRedirects(appId, redirectUris, postSignOutRedirectUris = []) {
  logger.info(`Updating redirect URIs for app ${appId}...`);
  
  // Use the main application PATCH endpoint with oidcClientMetadata
  return await callAPI(`/api/applications/${appId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      oidcClientMetadata: {
        redirectUris,
        postLogoutRedirectUris: postSignOutRedirectUris,
      },
    }),
  });
}

/**
 * List social connectors
 */
async function listConnectors() {
  logger.info('Fetching connectors...');
  return await callAPI('/api/connectors');
}

/**
 * Create or update social connector
 * Note: connectorId is the factory ID (e.g., 'apple-universal', 'google-universal')
 */
async function createOrUpdateConnector(connectorData) {
  const { connectorId, config } = connectorData;
  
  logger.info(`Setting up connector: ${connectorId}`);

  // Check if connector of this type already exists
  const connectors = await listConnectors();
  const existing = connectors.find(c => c.connectorId === connectorId);

  if (existing) {
    logger.info(`Connector "${connectorId}" already exists, updating config...`);
    return await callAPI(`/api/connectors/${existing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        config,
      }),
    });
  }

  // Create new connector from factory
  return await callAPI('/api/connectors', {
    method: 'POST',
    body: JSON.stringify({
      connectorId,
      config,
    }),
  });
}

/**
 * List webhooks (hooks in Logto API)
 */
async function listWebhooks() {
  logger.info('Fetching webhooks...');
  return await callAPI('/api/hooks');
}

/**
 * Create or update webhook (hook in Logto API)
 */
async function createOrUpdateWebhook(webhookData) {
  const { name, url, events, signingKey } = webhookData;
  
  logger.info(`Setting up webhook: ${name}`);

  // Check if webhook exists
  const webhooks = await listWebhooks();
  const existing = webhooks.find(w => w.name === name || w.config?.url === url);

  if (existing) {
    logger.info(`Webhook "${name}" already exists, updating...`);
    return await callAPI(`/api/hooks/${existing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name,
        config: {
          url,
        },
        events,
        signingKey,
      }),
    });
  }

  // Create new webhook
  // Logto hooks API requires 'event' field, but we'll use 'events' array format
  return await callAPI('/api/hooks', {
    method: 'POST',
    body: JSON.stringify({
      name,
      config: {
        url,
        headers: {},
      },
      events,
      signingKey,
    }),
  });
}

/**
 * Main setup function
 */
async function setupLogto() {
  if (!M2M_APP_ID || !M2M_APP_SECRET) {
    throw new Error('LOGTO_MANAGEMENT_API_APP_ID and LOGTO_MANAGEMENT_API_APP_SECRET must be set');
  }

  logger.info('Starting Logto setup for HEIR.ES...');
  logger.info(`Logto Endpoint: ${LOGTO_ENDPOINT}`);
  logger.info(`M2M App ID: ${M2M_APP_ID.substring(0, 10)}...`);
  
  // First verify the M2M app is configured correctly
  logger.info('\n⚠️  IMPORTANT: Before running this script, ensure your M2M app has:');
  logger.info('   1. Type: Machine-to-Machine');
  logger.info('   2. An M2M role assigned with Management API permissions');
  logger.info('\n   To configure:');
  logger.info('   a. Go to Applications → Your M2M App → Roles tab');
  logger.info('   b. Assign the "Logto Management API access" role (if available)');
  logger.info('   OR create a new M2M role with:');
  logger.info('      - Resource: Logto Management API');
  logger.info('      - Permission: all');
  logger.info('   c. Assign the role to your M2M app\n');
  
  // Try to get the resource identifier from the well-known config
  try {
    const wellKnown = await fetch(`${LOGTO_ENDPOINT}/oidc/.well-known/openid-configuration`).then(r => r.json());
    if (wellKnown.issuer) {
      logger.info(`Detected issuer: ${wellKnown.issuer}`);
    }
  } catch (e) {
    // Ignore
  }

  try {
    // 1. Create/Update Applications
    logger.info('\n=== Step 1: Setting up applications ===');
    
    const webApp = await createOrUpdateApplication({
      name: 'HEIR Web App',
      type: 'SPA',
      description: 'Main HEIR.ES web application',
      config: {
        oidcClientMetadata: {
          redirectUris: [
            'https://heir.es/callback',
            'https://heir.es/callback/social',
            'https://www.heir.es/callback',
            'https://www.heir.es/callback/social',
            'http://localhost:5173/callback',
            'http://localhost:5173/callback/social',
          ],
          postLogoutRedirectUris: [
            'https://heir.es',
            'https://www.heir.es',
            'http://localhost:5173',
          ],
        },
      },
    });
    
    logger.info(`✓ Web App configured: ${webApp.id}`);
    
    // Update redirect URIs separately (some APIs require this)
    await updateApplicationRedirects(
      webApp.id,
      [
        'https://heir.es/callback',
        'https://heir.es/callback/social',
        'https://www.heir.es/callback',
        'https://www.heir.es/callback/social',
        'http://localhost:5173/callback',
        'http://localhost:5173/callback/social',
      ],
      ['https://heir.es', 'https://www.heir.es', 'http://localhost:5173']
    );

    const waitlistApp = await createOrUpdateApplication({
      name: 'HEIR Waitlist',
      type: 'SPA',
      description: 'Early access waitlist application',
      config: {
        oidcClientMetadata: {
          redirectUris: [
            'https://heir.es/early',
            'https://heir.es/callback',
            'https://www.heir.es/early',
            'https://www.heir.es/callback',
            'http://localhost:5173/early',
            'http://localhost:5173/callback',
          ],
          postLogoutRedirectUris: [
            'https://heir.es/early',
            'https://www.heir.es/early',
            'http://localhost:5173/early',
          ],
        },
      },
    });
    
    logger.info(`✓ Waitlist App configured: ${waitlistApp.id}`);
    await updateApplicationRedirects(
      waitlistApp.id,
      [
        'https://heir.es/early',
        'https://heir.es/callback',
        'https://www.heir.es/early',
        'https://www.heir.es/callback',
        'http://localhost:5173/early',
        'http://localhost:5173/callback',
      ],
      ['https://heir.es/early', 'https://www.heir.es/early', 'http://localhost:5173/early']
    );

    // 2. Configure Social Connectors
    logger.info('\n=== Step 2: Setting up social connectors ===');
    
    // Apple connector
    if (process.env.APPLE_CLIENT_ID) {
      try {
        await createOrUpdateConnector({
          connectorId: 'apple-universal',
          config: {
            clientId: process.env.APPLE_CLIENT_ID,
            // Apple Sign-In requires additional key config via Logto UI
          },
        });
        logger.info('✓ Apple connector configured');
      } catch (e) {
        logger.warn(`⚠ Apple connector setup failed: ${e.message}`);
        logger.warn('  Configure Apple connector manually in Logto Console');
      }
    } else {
      logger.warn('⚠ APPLE_CLIENT_ID not set, skipping Apple connector');
    }

    // Google connector
    if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      try {
        await createOrUpdateConnector({
          connectorId: 'google-universal',
          config: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        });
        logger.info('✓ Google connector configured');
      } catch (e) {
        logger.warn(`⚠ Google connector setup failed: ${e.message}`);
        logger.warn('  Configure Google connector manually in Logto Console');
      }
    } else {
      logger.warn('⚠ GOOGLE_CLIENT_ID/SECRET not set, skipping Google connector');
    }

    // X (Twitter) connector - note: connector ID might be 'x' or 'twitter'
    if (process.env.X_CLIENT_ID && process.env.X_CLIENT_SECRET) {
      try {
        await createOrUpdateConnector({
          connectorId: 'x',
          config: {
            clientId: process.env.X_CLIENT_ID,
            clientSecret: process.env.X_CLIENT_SECRET,
          },
        });
        logger.info('✓ X (Twitter) connector configured');
      } catch (e) {
        logger.warn(`⚠ X connector setup failed: ${e.message}`);
        logger.warn('  Configure X/Twitter connector manually in Logto Console');
      }
    } else {
      logger.warn('⚠ X_CLIENT_ID/SECRET not set, skipping X connector');
    }

    // 3. Set up Webhook
    logger.info('\n=== Step 3: Setting up webhook ===');
    
    const webhookSecret = process.env.LOGTO_WEBHOOK_SECRET || crypto.randomBytes(32).toString('hex');
    
    await createOrUpdateWebhook({
      name: 'HEIR Backend Webhook',
      url: 'https://api.heir.es/api/webhooks/logto',
      events: [
        'User.Created',
        'User.Deleted',
        'User.Data.Updated',
        'PostSignIn',
        'PostRegister',
        'Identifier.Lockout',
      ],
      signingKey: webhookSecret,
    });
    
    logger.info('✓ Webhook configured');
    logger.info(`  Webhook Secret: ${webhookSecret}`);
    logger.info('  ⚠ Save this secret as LOGTO_WEBHOOK_SECRET in your environment');

    logger.info('\n=== Setup Complete! ===');
    logger.info('\nNext steps:');
    logger.info('1. Set LOGTO_WEBHOOK_SECRET in your environment');
    logger.info('2. Set LOGTO_APP_ID_WEB to the Web App ID above');
    logger.info('3. Configure Apple connector key file in Logto Admin Console (if using Apple)');
    logger.info('4. Test authentication flow');
    
    logger.info('\nApplication IDs:');
    logger.info(`  Web App: ${webApp.id}`);
    logger.info(`  Waitlist: ${waitlistApp.id}`);

  } catch (error) {
    logger.error('Setup failed:', error);
    process.exit(1);
  }
}

// Run setup
setupLogto().catch(error => {
  logger.error('Fatal error:', error);
  process.exit(1);
});
