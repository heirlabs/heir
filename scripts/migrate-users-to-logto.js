#!/usr/bin/env node
/**
 * User Migration Script: MongoDB to Logto
 * 
 * This script migrates existing users from MongoDB to Logto by:
 * 1. Reading users from MongoDB
 * 2. Creating corresponding users in Logto via Management API
 * 3. Linking the Logto subject ID back to MongoDB
 * 
 * IMPORTANT: Run this AFTER Logto is deployed and configured.
 * 
 * Usage:
 *   node scripts/migrate-users-to-logto.js --dry-run    # Preview changes
 *   node scripts/migrate-users-to-logto.js              # Execute migration
 *   node scripts/migrate-users-to-logto.js --batch=100  # Batch size
 */

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createLogger } from '../server/utils/logger.js';

dotenv.config();

const logger = createLogger('UserMigration');

// Configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/heir';
const LOGTO_ENDPOINT = process.env.LOGTO_ENDPOINT;
const LOGTO_MANAGEMENT_API_APP_ID = process.env.LOGTO_MANAGEMENT_API_APP_ID;
const LOGTO_MANAGEMENT_API_APP_SECRET = process.env.LOGTO_MANAGEMENT_API_APP_SECRET;

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const batchArg = args.find(a => a.startsWith('--batch='));
const BATCH_SIZE = batchArg ? parseInt(batchArg.split('=')[1]) : 50;

// User schema (minimal for migration)
const userSchema = new mongoose.Schema({
  email: String,
  logtoId: String,
  profile: {
    firstName: String,
    lastName: String,
  },
  createdAt: Date,
}, { strict: false });

const User = mongoose.model('User', userSchema);

// Stats tracking
const stats = {
  total: 0,
  migrated: 0,
  skipped: 0,
  failed: 0,
  alreadyLinked: 0,
};

/**
 * Get Logto Management API access token
 */
async function getLogtoAccessToken() {
  if (!LOGTO_ENDPOINT || !LOGTO_MANAGEMENT_API_APP_ID || !LOGTO_MANAGEMENT_API_APP_SECRET) {
    throw new Error('Logto Management API credentials not configured');
  }

  const tokenResponse = await fetch(`${LOGTO_ENDPOINT}/oidc/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: LOGTO_MANAGEMENT_API_APP_ID,
      client_secret: LOGTO_MANAGEMENT_API_APP_SECRET,
      resource: `${LOGTO_ENDPOINT}/api`,
      scope: 'all',
    }),
  });

  if (!tokenResponse.ok) {
    const error = await tokenResponse.text();
    throw new Error(`Failed to get Logto access token: ${error}`);
  }

  const data = await tokenResponse.json();
  return data.access_token;
}

/**
 * Create a user in Logto
 */
async function createLogtoUser(accessToken, mongoUser) {
  const response = await fetch(`${LOGTO_ENDPOINT}/api/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      primaryEmail: mongoUser.email,
      name: mongoUser.profile?.firstName 
        ? `${mongoUser.profile.firstName} ${mongoUser.profile.lastName || ''}`.trim()
        : undefined,
      customData: {
        mongoUserId: mongoUser._id.toString(),
        migratedAt: new Date().toISOString(),
      },
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    
    // Check if user already exists
    if (response.status === 422 && error.code === 'user.email_already_in_use') {
      // Try to find existing user
      return await findLogtoUserByEmail(accessToken, mongoUser.email);
    }
    
    throw new Error(`Failed to create Logto user: ${JSON.stringify(error)}`);
  }

  return await response.json();
}

/**
 * Find existing Logto user by email
 */
async function findLogtoUserByEmail(accessToken, email) {
  const response = await fetch(
    `${LOGTO_ENDPOINT}/api/users?search=${encodeURIComponent(email)}`,
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error('Failed to search Logto users');
  }

  const users = await response.json();
  return users.find(u => u.primaryEmail?.toLowerCase() === email.toLowerCase());
}

/**
 * Migrate a single user
 */
async function migrateUser(accessToken, mongoUser) {
  // Skip users without email
  if (!mongoUser.email) {
    logger.debug('Skipping user without email', { id: mongoUser._id });
    stats.skipped++;
    return;
  }

  // Skip already linked users
  if (mongoUser.logtoId) {
    logger.debug('User already linked to Logto', { 
      email: mongoUser.email, 
      logtoId: mongoUser.logtoId 
    });
    stats.alreadyLinked++;
    return;
  }

  try {
    if (isDryRun) {
      logger.info('[DRY RUN] Would migrate user', { email: mongoUser.email });
      stats.migrated++;
      return;
    }

    // Create user in Logto (or find existing)
    const logtoUser = await createLogtoUser(accessToken, mongoUser);

    // Link logtoId back to MongoDB
    await User.updateOne(
      { _id: mongoUser._id },
      { $set: { logtoId: logtoUser.id } }
    );

    logger.info('Migrated user', { 
      email: mongoUser.email, 
      logtoId: logtoUser.id 
    });
    stats.migrated++;
  } catch (error) {
    logger.error('Failed to migrate user', { 
      email: mongoUser.email, 
      error: error.message 
    });
    stats.failed++;
  }
}

/**
 * Main migration function
 */
async function migrate() {
  logger.info('Starting user migration to Logto', {
    isDryRun,
    batchSize: BATCH_SIZE,
    logtoEndpoint: LOGTO_ENDPOINT,
  });

  if (!LOGTO_ENDPOINT) {
    logger.error('LOGTO_ENDPOINT not configured. Please set environment variables.');
    process.exit(1);
  }

  // Connect to MongoDB
  await mongoose.connect(MONGODB_URI);
  logger.info('Connected to MongoDB');

  // Get Logto access token
  let accessToken = null;
  if (!isDryRun) {
    try {
      accessToken = await getLogtoAccessToken();
      logger.info('Obtained Logto Management API access token');
    } catch (error) {
      logger.error('Failed to get Logto access token', { error: error.message });
      process.exit(1);
    }
  }

  // Count users to migrate
  stats.total = await User.countDocuments({ 
    email: { $exists: true, $ne: null },
    logtoId: { $exists: false }
  });
  
  const alreadyLinked = await User.countDocuments({
    logtoId: { $exists: true, $ne: null }
  });

  logger.info('Migration summary', {
    totalToMigrate: stats.total,
    alreadyLinked,
  });

  if (stats.total === 0) {
    logger.info('No users to migrate');
    await mongoose.disconnect();
    return;
  }

  // Process users in batches
  let processed = 0;
  const cursor = User.find({ 
    email: { $exists: true, $ne: null },
    logtoId: { $exists: false }
  }).cursor();

  let batch = [];
  for await (const user of cursor) {
    batch.push(user);

    if (batch.length >= BATCH_SIZE) {
      await Promise.all(batch.map(u => migrateUser(accessToken, u)));
      processed += batch.length;
      logger.info(`Progress: ${processed}/${stats.total} (${Math.round(processed/stats.total*100)}%)`);
      batch = [];

      // Rate limiting - wait 1 second between batches
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  // Process remaining users
  if (batch.length > 0) {
    await Promise.all(batch.map(u => migrateUser(accessToken, u)));
    processed += batch.length;
  }

  // Final stats
  logger.info('Migration complete', {
    total: stats.total,
    migrated: stats.migrated,
    skipped: stats.skipped,
    failed: stats.failed,
    alreadyLinked: stats.alreadyLinked,
  });

  await mongoose.disconnect();
  logger.info('Disconnected from MongoDB');

  // Exit with error if any failures
  if (stats.failed > 0) {
    process.exit(1);
  }
}

// Run migration
migrate().catch(error => {
  logger.error('Migration failed', { error: error.message });
  process.exit(1);
});
