#!/usr/bin/env node

/**
 * Script to configure Brevo inbound email webhook
 * This replaces the MCP approach with direct API calls
 */

import { readFileSync } from 'fs';
import fetch from 'node-fetch';

// Read API key from .env.local directly
let BREVO_API_KEY;
try {
  const envContent = readFileSync('.env.local', 'utf8');
  const apiKeyMatch = envContent.match(/BREVO_API_KEY=(.+)/);
  BREVO_API_KEY = apiKeyMatch ? apiKeyMatch[1].trim() : null;
} catch (error) {
  console.error('Could not read .env.local file');
}
const WEBHOOK_URL = 'https://api.heir.es/api/swarm/inbound/email';

if (!BREVO_API_KEY) {
  console.error('❌ BREVO_API_KEY not found in .env.local');
  process.exit(1);
}

async function setupInboundWebhook() {
  console.log('🔧 Setting up Brevo inbound email webhook...');
  
  try {
    // First, let's check existing webhooks
    console.log('📋 Checking existing webhooks...');
    const listResponse = await fetch('https://api.brevo.com/v3/webhooks', {
      method: 'GET',
      headers: {
        'accept': 'application/json',
        'api-key': BREVO_API_KEY
      }
    });
    
    if (!listResponse.ok) {
      throw new Error(`Failed to list webhooks: ${listResponse.status} ${listResponse.statusText}`);
    }
    
    const existingWebhooks = await listResponse.json();
    console.log(`📊 Found ${existingWebhooks.webhooks?.length || 0} existing webhooks`);
    
    // Check if our webhook already exists
    const existingWebhook = existingWebhooks.webhooks?.find(wh => 
      wh.url === WEBHOOK_URL && wh.events?.includes('inboundEmailProcessed')
    );
    
    if (existingWebhook) {
      console.log('✅ Inbound email webhook already exists:', existingWebhook.id);
      return existingWebhook;
    }
    
    // Create the webhook
    console.log('🚀 Creating new inbound email webhook...');
    const createResponse = await fetch('https://api.brevo.com/v3/webhooks', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': BREVO_API_KEY,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        url: WEBHOOK_URL,
        description: 'HEIR Swarm Inbound Email Handler',
        events: [
          'inboundEmailProcessed'
        ],
        type: 'transactional'
      })
    });
    
    if (!createResponse.ok) {
      const error = await createResponse.text();
      throw new Error(`Failed to create webhook: ${createResponse.status} ${error}`);
    }
    
    const webhook = await createResponse.json();
    console.log('✅ Successfully created webhook:', webhook.id);
    console.log('🔗 Webhook URL:', WEBHOOK_URL);
    
    return webhook;
    
  } catch (error) {
    console.error('❌ Error setting up webhook:', error.message);
    throw error;
  }
}

async function setupInboundParsing() {
  console.log('📧 Setting up inbound email parsing...');
  
  try {
    // Configure inbound parsing settings
    const configResponse = await fetch('https://api.brevo.com/v3/inbound/events', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': BREVO_API_KEY,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        url: WEBHOOK_URL,
        description: 'HEIR Swarm Email Parser',
        events: ['inboundEmailProcessed']
      })
    });
    
    console.log('📨 Inbound parsing response status:', configResponse.status);
    
    if (configResponse.status === 404) {
      console.log('ℹ️  Inbound parsing might need to be configured in the Brevo dashboard');
      console.log('🌐 Go to: https://app.brevo.com/settings/email');
      console.log('📌 Look for "Inbound parsing" or "Email routing"');
    }
    
  } catch (error) {
    console.log('ℹ️  Inbound parsing config (this is expected if not available via API)');
  }
}

async function main() {
  console.log('🎯 HEIR Brevo Webhook Setup');
  console.log('=' .repeat(40));
  
  try {
    await setupInboundWebhook();
    await setupInboundParsing();
    
    console.log('\n✅ Setup complete!');
    console.log('\n📋 Next steps:');
    console.log('1. Go to https://app.brevo.com/settings/email');
    console.log('2. Configure inbound parsing for domains/emails you want to track');
    console.log('3. Set target emails like leads@heir.es, support@heir.es');
    console.log('4. Add MX record: mx.brevo.com (priority 10) to your DNS');
    console.log('\n🔗 Your webhook endpoint:', WEBHOOK_URL);
    
  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}