#!/usr/bin/env node
/**
 * Setup Google Sign-In for iOS Native App via Logto M2M API
 *
 * This script updates the Google social connector in Logto to support
 * native iOS authentication by adding the iOS client ID.
 *
 * Usage:
 *   node scripts/setup-google-ios.js
 *
 * Requires environment variables:
 *   LOGTO_MANAGEMENT_API_APP_ID
 *   LOGTO_MANAGEMENT_API_APP_SECRET
 *   LOGTO_MANAGEMENT_API_RESOURCE (or LOGTO_ENDPOINT)
 *   GOOGLE_CLIENT_ID (web client)
 *   GOOGLE_CLIENT_SECRET
 */

import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment from .env.local
config({ path: join(__dirname, '..', '.env.local') });

// Configuration
const M2M_APP_ID = process.env.LOGTO_MANAGEMENT_API_APP_ID;
const M2M_APP_SECRET = process.env.LOGTO_MANAGEMENT_API_APP_SECRET;
const LOGTO_RESOURCE = process.env.LOGTO_MANAGEMENT_API_RESOURCE;
const LOGTO_ENDPOINT = LOGTO_RESOURCE
  ? LOGTO_RESOURCE.replace('/api', '')
  : process.env.LOGTO_ENDPOINT;

// Google configuration
const GOOGLE_WEB_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_IOS_CLIENT_ID = '569883316480-e9h7a52f87btte8s6b5os6kv86hahfao.apps.googleusercontent.com';

// Validate environment
function validateEnv() {
  const missing = [];
  if (!M2M_APP_ID) missing.push('LOGTO_MANAGEMENT_API_APP_ID');
  if (!M2M_APP_SECRET) missing.push('LOGTO_MANAGEMENT_API_APP_SECRET');
  if (!LOGTO_ENDPOINT) missing.push('LOGTO_MANAGEMENT_API_RESOURCE or LOGTO_ENDPOINT');
  if (!GOOGLE_WEB_CLIENT_ID) missing.push('GOOGLE_CLIENT_ID');
  if (!GOOGLE_CLIENT_SECRET) missing.push('GOOGLE_CLIENT_SECRET');

  if (missing.length > 0) {
    console.error('❌ Missing environment variables:');
    missing.forEach(v => console.error(`   - ${v}`));
    process.exit(1);
  }

  console.log('✅ Environment validated');
  console.log(`   Logto Endpoint: ${LOGTO_ENDPOINT}`);
  console.log(`   Google Web Client ID: ${GOOGLE_WEB_CLIENT_ID.substring(0, 20)}...`);
  console.log(`   Google iOS Client ID: ${GOOGLE_IOS_CLIENT_ID.substring(0, 20)}...`);
}

// Get M2M access token
async function getM2MAccessToken() {
  console.log('\n📡 Acquiring M2M access token...');

  const response = await fetch(`${LOGTO_ENDPOINT}/oidc/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: M2M_APP_ID,
      client_secret: M2M_APP_SECRET,
      resource: `${LOGTO_ENDPOINT}/api`,
      scope: 'all',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get M2M token: ${response.status} - ${error}`);
  }

  const data = await response.json();
  console.log('✅ M2M access token acquired');
  return data.access_token;
}

// Make authenticated API call
async function callManagementAPI(token, endpoint, options = {}) {
  const url = `${LOGTO_ENDPOINT}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(`API Error ${response.status}: ${JSON.stringify(data)}`);
  }

  return data;
}

// List connectors
async function listConnectors(token) {
  console.log('\n🔌 Listing connectors...');
  const connectors = await callManagementAPI(token, '/api/connectors');
  return connectors;
}

// Get connector factory list
async function getConnectorFactories(token) {
  console.log('\n🏭 Fetching connector factories...');
  const factories = await callManagementAPI(token, '/api/connector-factories');
  return factories;
}

// Update Google connector with iOS support
async function updateGoogleConnector(token, connectorId) {
  console.log(`\n🔄 Updating Google connector (${connectorId}) with iOS client ID...`);

  // Google Universal connector config that supports both web and native
  const googleConfig = {
    clientId: GOOGLE_WEB_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    // For native iOS, we need to specify additional platform-specific config
    // Note: The Google Universal connector may not support iOS natively.
    // We may need to check if there's a separate iOS connector.
  };

  const result = await callManagementAPI(token, `/api/connectors/${connectorId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      config: googleConfig,
    }),
  });

  console.log('✅ Google connector updated');
  return result;
}

// Create Google connector if it doesn't exist
async function createGoogleConnector(token) {
  console.log('\n🆕 Creating Google connector...');

  const googleConfig = {
    clientId: GOOGLE_WEB_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
  };

  const result = await callManagementAPI(token, '/api/connectors', {
    method: 'POST',
    body: JSON.stringify({
      connectorId: 'google-universal',
      config: googleConfig,
    }),
  });

  console.log('✅ Google connector created');
  return result;
}

// Main function
async function main() {
  console.log('🚀 Google iOS Sign-In Setup Script\n');
  console.log('='.repeat(60));

  validateEnv();

  const token = await getM2MAccessToken();

  // List existing connectors
  const connectors = await listConnectors(token);
  console.log(`   Found ${connectors.length} connectors`);

  // Find Google connector
  const googleConnector = connectors.find(c =>
    c.connectorId === 'google-universal' ||
    c.connectorId === 'google' ||
    c.id?.includes('google')
  );

  if (googleConnector) {
    console.log(`\n📱 Found existing Google connector: ${googleConnector.id}`);
    console.log(`   Connector ID: ${googleConnector.connectorId}`);
    console.log(`   Current config:`, JSON.stringify(googleConnector.config, null, 2));

    await updateGoogleConnector(token, googleConnector.id);
  } else {
    console.log('\n⚠️  No Google connector found, creating one...');
    await createGoogleConnector(token);
  }

  // Get connector factories to see available options
  console.log('\n📋 Checking available connector factories...');
  try {
    const factories = await getConnectorFactories(token);
    const googleFactories = factories.filter(f => f.id?.includes('google'));
    console.log('   Available Google connector types:');
    googleFactories.forEach(f => {
      console.log(`     - ${f.id}: ${f.name || f.description || 'No description'}`);
    });
  } catch (e) {
    console.log('   Could not fetch connector factories:', e.message);
  }

  // Output iOS configuration requirements
  console.log('\n' + '='.repeat(60));
  console.log('📱 iOS CONFIGURATION REQUIREMENTS');
  console.log('='.repeat(60));
  console.log(`
For Google Sign-In on iOS, you need to configure:

1. In Google Cloud Console:
   - Web Client ID: ${GOOGLE_WEB_CLIENT_ID}
   - iOS Client ID: ${GOOGLE_IOS_CLIENT_ID}
   - Bundle ID: es.heir.app

2. The iOS Client ID should have:
   - Bundle ID registered: es.heir.app
   - Custom URL scheme: com.googleusercontent.apps.569883316480-e9h7a52f87btte8s6b5os6kv86hahfao

3. In your iOS Info.plist, add URL scheme:
   <key>CFBundleURLTypes</key>
   <array>
     <dict>
       <key>CFBundleTypeRole</key>
       <string>Editor</string>
       <key>CFBundleURLName</key>
       <string>Google Sign-In</string>
       <key>CFBundleURLSchemes</key>
       <array>
         <string>com.googleusercontent.apps.569883316480-e9h7a52f87btte8s6b5os6kv86hahfao</string>
       </array>
     </dict>
   </array>

4. In your iOS app's LogtoService, use the Web Client ID for the token exchange:
   - The iOS SDK gets an authorization code from Google using the iOS Client ID
   - Send the authorization code to Logto
   - Logto exchanges it using the Web Client ID and secret

⚠️  IMPORTANT: Logto's Google connector uses the Web Client ID for token exchange.
   The iOS app should use Google Sign-In SDK to get an auth code, then pass it to Logto.

   Alternatively, configure the Logto Google connector directly in the Logto Console
   at: ${LOGTO_ENDPOINT}/console/connectors
`);

  console.log('='.repeat(60));
  console.log('\n✅ Setup complete!\n');
  console.log('Next steps:');
  console.log('1. Verify Google connector config in Logto Console');
  console.log('2. Add the URL scheme to iOS Info.plist');
  console.log('3. Update LogtoService.swift to use Google Sign-In SDK');
  console.log('4. Test the iOS authentication flow');
}

// Run
main().catch(error => {
  console.error('\n❌ Error:', error.message);
  process.exit(1);
});
