#!/usr/bin/env node
/**
 * Generate a development API key for testing the Chrome extension
 * 
 * Usage:
 *   node scripts/generate-dev-key.js
 * 
 * Requirements:
 *   - MongoDB running locally or MONGODB_URI set
 *   - Run from the chrome-extension directory
 */

import crypto from 'crypto';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load env from main server
dotenv.config({ path: join(__dirname, '../../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/heirv3';

// Minimal ApiKey schema for key generation
const apiKeySchema = new mongoose.Schema({
  keyPrefix: { type: String, required: true, index: true },
  keyHash: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  tier: { type: String, enum: ['public', 'partner', 'internal'], default: 'internal' },
  scopes: [{ type: String }],
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rateLimit: {
    requests: { type: Number, default: null },
    windowMs: { type: Number, default: null },
    contractGen: { type: Number, default: null },
    aiChat: { type: Number, default: null }
  },
  usage: {
    total: { type: Number, default: 0 },
    lastReset: { type: Date, default: Date.now },
    currentWindow: { type: Number, default: 0 },
    windowStart: { type: Date, default: Date.now }
  },
  metadata: {
    ipWhitelist: [{ type: String }],
    webhookUrl: { type: String },
    webhookSecret: { type: String },
    description: { type: String },
    environment: { type: String, default: 'development' }
  },
  status: { type: String, enum: ['active', 'revoked', 'expired', 'suspended'], default: 'active' },
  expiresAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// User schema (minimal)
const userSchema = new mongoose.Schema({
  email: { type: String, required: true },
  role: { type: String, default: 'admin' }
});

function generateKey(tier = 'internal') {
  const prefixMap = {
    public: 'heir_pk_',
    partner: 'heir_pt_',
    internal: 'heir_sk_'
  };
  
  const prefix = prefixMap[tier] || 'heir_sk_';
  const randomPart = crypto.randomBytes(32).toString('base64url');
  const fullKey = prefix + randomPart;
  
  return {
    fullKey,
    keyPrefix: fullKey.substring(0, 16) + '...',
    keyHash: crypto.createHash('sha256').update(fullKey).digest('hex')
  };
}

async function main() {
  console.log('🔑 HEIR Development API Key Generator\n');
  console.log(`Connecting to MongoDB: ${MONGODB_URI.replace(/\/\/.*@/, '//***@')}`);
  
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    const User = mongoose.models.User || mongoose.model('User', userSchema);
    const ApiKey = mongoose.models.ApiKey || mongoose.model('ApiKey', apiKeySchema);
    
    // Find or create a dev user
    let devUser = await User.findOne({ email: 'dev@heir.es' });
    
    if (!devUser) {
      console.log('Creating development user...');
      devUser = new User({
        email: 'dev@heir.es',
        role: 'admin'
      });
      await devUser.save();
      console.log('✅ Created dev user: dev@heir.es\n');
    }
    
    // Check for existing dev key
    const existingKey = await ApiKey.findOne({ 
      owner: devUser._id, 
      name: 'Chrome Extension Dev',
      status: 'active'
    });
    
    if (existingKey) {
      console.log('⚠️  An active dev key already exists!');
      console.log(`   Prefix: ${existingKey.keyPrefix}`);
      console.log(`   Created: ${existingKey.createdAt}`);
      console.log('\nTo generate a new key, first revoke the existing one.');
      
      const readline = await import('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });
      
      const answer = await new Promise(resolve => {
        rl.question('\nRevoke existing key and create new one? (y/N): ', resolve);
      });
      rl.close();
      
      if (answer.toLowerCase() !== 'y') {
        console.log('Cancelled.');
        process.exit(0);
      }
      
      existingKey.status = 'revoked';
      existingKey.revokedAt = new Date();
      existingKey.revokedReason = 'Regenerated via dev script';
      await existingKey.save();
      console.log('✅ Revoked existing key\n');
    }
    
    // Generate new key
    const { fullKey, keyPrefix, keyHash } = generateKey('internal');
    
    const newKey = new ApiKey({
      keyPrefix,
      keyHash,
      name: 'Chrome Extension Dev',
      tier: 'internal',
      scopes: ['users', 'users:read', 'vaults', 'vaults:read', 'chat', 'all'],
      owner: devUser._id,
      metadata: {
        description: 'Development key for Chrome extension testing',
        environment: 'development'
      }
    });
    
    await newKey.save();
    
    console.log('═'.repeat(60));
    console.log('🎉 API Key Generated Successfully!\n');
    console.log('YOUR API KEY (save this - shown only once):');
    console.log('─'.repeat(60));
    console.log(`\n  ${fullKey}\n`);
    console.log('─'.repeat(60));
    console.log('\nKey Details:');
    console.log(`  Prefix: ${keyPrefix}`);
    console.log(`  Tier: internal (full access)`);
    console.log(`  Scopes: users, vaults, chat, all`);
    console.log(`  Environment: development`);
    console.log('═'.repeat(60));
    console.log('\n📋 Next Steps:');
    console.log('1. Copy the API key above');
    console.log('2. Open Chrome extension options');
    console.log('3. Paste the key and enable Development Mode');
    console.log('4. Click "Test Connection"\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

main();

