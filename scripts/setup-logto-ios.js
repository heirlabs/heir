#!/usr/bin/env node
/**
 * Setup Logto iOS Native Application
 * 
 * This script uses the Logto Management API (M2M) to:
 * 1. Create an iOS native application (or update if exists)
 * 2. Configure redirect URIs
 * 3. Output the App ID for iOS configuration
 * 
 * Usage:
 *   node scripts/setup-logto-ios.js
 * 
 * Environment Variables Required:
 *   LOGTO_MANAGEMENT_API_APP_ID
 *   LOGTO_MANAGEMENT_API_APP_SECRET  
 *   LOGTO_MANAGEMENT_API_RESOURCE (or LOGTO_ENDPOINT)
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

// Derive endpoint from resource (https://xxx.logto.app/api -> https://xxx.logto.app)
const LOGTO_ENDPOINT = LOGTO_RESOURCE 
  ? LOGTO_RESOURCE.replace('/api', '')
  : process.env.LOGTO_ENDPOINT;

// iOS App Configuration
const IOS_APP_CONFIG = {
  name: 'HEIR iOS',
  description: 'HEIR Digital Inheritance Platform - iOS Native App',
  type: 'Native',
  oidcClientMetadata: {
    redirectUris: [
      'io.logto.heir://callback',
      'heir://callback',
      'heir://login/callback',
    ],
    postLogoutRedirectUris: [
      'io.logto.heir://callback',
      'heir://logout',
    ],
  },
  customClientMetadata: {
    platform: 'iOS',
    bundleId: 'es.heir.app',
  },
};

// Validate environment
function validateEnv() {
  const missing = [];
  if (!M2M_APP_ID) missing.push('LOGTO_MANAGEMENT_API_APP_ID');
  if (!M2M_APP_SECRET) missing.push('LOGTO_MANAGEMENT_API_APP_SECRET');
  if (!LOGTO_ENDPOINT) missing.push('LOGTO_MANAGEMENT_API_RESOURCE or LOGTO_ENDPOINT');
  
  if (missing.length > 0) {
    console.error('❌ Missing environment variables:');
    missing.forEach(v => console.error(`   - ${v}`));
    process.exit(1);
  }
  
  console.log('✅ Environment validated');
  console.log(`   Logto Endpoint: ${LOGTO_ENDPOINT}`);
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

// List existing applications
async function listApplications(token) {
  console.log('\n📋 Listing existing applications...');
  const apps = await callManagementAPI(token, '/api/applications');
  return apps;
}

// Find existing iOS app
function findIOSApp(apps) {
  return apps.find(app => 
    app.name === IOS_APP_CONFIG.name || 
    app.customClientMetadata?.bundleId === 'es.heir.app'
  );
}

// Create iOS application
async function createIOSApp(token) {
  console.log('\n🆕 Creating iOS native application...');
  
  const app = await callManagementAPI(token, '/api/applications', {
    method: 'POST',
    body: JSON.stringify(IOS_APP_CONFIG),
  });
  
  console.log('✅ iOS application created');
  return app;
}

// Update existing iOS application
async function updateIOSApp(token, appId) {
  console.log(`\n🔄 Updating existing iOS application (${appId})...`);
  
  const updateData = {
    name: IOS_APP_CONFIG.name,
    description: IOS_APP_CONFIG.description,
    oidcClientMetadata: IOS_APP_CONFIG.oidcClientMetadata,
    customClientMetadata: IOS_APP_CONFIG.customClientMetadata,
  };
  
  const app = await callManagementAPI(token, `/api/applications/${appId}`, {
    method: 'PATCH',
    body: JSON.stringify(updateData),
  });
  
  console.log('✅ iOS application updated');
  return app;
}

// Get application details
async function getApplication(token, appId) {
  return await callManagementAPI(token, `/api/applications/${appId}`);
}

// List sign-in experience (to check enabled connectors)
async function getSignInExperience(token) {
  console.log('\n🔐 Checking sign-in experience...');
  const experience = await callManagementAPI(token, '/api/sign-in-exp');
  return experience;
}

// List connectors
async function listConnectors(token) {
  console.log('\n🔌 Listing connectors...');
  const connectors = await callManagementAPI(token, '/api/connectors');
  return connectors;
}

// Output configuration for iOS
function outputIOSConfig(app) {
  console.log('\n' + '='.repeat(60));
  console.log('📱 iOS APP CONFIGURATION');
  console.log('='.repeat(60));
  console.log(`
App ID:           ${app.id}
Name:             ${app.name}
Type:             ${app.type}
Redirect URIs:    ${app.oidcClientMetadata?.redirectUris?.join(', ')}
Post-Logout URIs: ${app.oidcClientMetadata?.postLogoutRedirectUris?.join(', ')}
`);

  console.log('📝 Add these to your iOS Info.plist:');
  console.log(`
<key>LOGTO_ENDPOINT</key>
<string>${LOGTO_ENDPOINT}</string>
<key>LOGTO_APP_ID</key>
<string>${app.id}</string>
`);

  console.log('📝 Add this URL scheme to Info.plist CFBundleURLTypes:');
  console.log(`
<dict>
    <key>CFBundleTypeRole</key>
    <string>Editor</string>
    <key>CFBundleURLName</key>
    <string>io.logto.heir</string>
    <key>CFBundleURLSchemes</key>
    <array>
        <string>io.logto.heir</string>
    </array>
</dict>
`);

  console.log('📝 Environment variables for .env.local:');
  console.log(`
LOGTO_APP_ID_IOS=${app.id}
LOGTO_ENDPOINT=${LOGTO_ENDPOINT}
LOGTO_ENABLED=true
`);
  console.log('='.repeat(60));
}

// Main function
async function main() {
  console.log('🚀 Logto iOS App Setup Script\n');
  
  validateEnv();
  
  const token = await getM2MAccessToken();
  
  // List existing apps
  const apps = await listApplications(token);
  console.log(`   Found ${apps.length} existing applications`);
  
  // Check for existing iOS app
  let iosApp = findIOSApp(apps);
  
  if (iosApp) {
    console.log(`\n📱 Found existing iOS app: ${iosApp.id}`);
    iosApp = await updateIOSApp(token, iosApp.id);
  } else {
    iosApp = await createIOSApp(token);
  }
  
  // Get full app details
  const fullApp = await getApplication(token, iosApp.id);
  
  // Check connectors
  const connectors = await listConnectors(token);
  const enabledConnectors = connectors.filter(c => c.enabled);
  console.log(`   Enabled connectors: ${enabledConnectors.map(c => c.connectorId).join(', ')}`);
  
  // Check sign-in experience
  const signInExp = await getSignInExperience(token);
  console.log(`   Sign-in methods: ${signInExp.signIn?.methods?.map(m => m.identifier).join(', ') || 'default'}`);
  
  // Output configuration
  outputIOSConfig(fullApp);
  
  console.log('\n✅ Setup complete!\n');
}

// Run
main().catch(error => {
  console.error('\n❌ Error:', error.message);
  process.exit(1);
});
