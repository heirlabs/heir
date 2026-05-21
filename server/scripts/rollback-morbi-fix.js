#!/usr/bin/env node

/**
 * ROLLBACK SCRIPT: MorbiMemory Index Fix
 * 
 * This script can rollback the index changes if needed.
 * 
 * WARNING: This will restore the problematic userId_1 unique index
 * that causes duplicate key errors. Only use if absolutely necessary.
 * 
 * Usage: node scripts/rollback-morbi-fix.js [database_name]
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

// Allow database override via command line argument
const targetDb = process.argv[2] || 'heirv3';
console.log(`🎯 Target database: ${targetDb}`);
console.log('⚠️  WARNING: This will restore the problematic index!');

// Get confirmation
const readline = await import('readline');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const confirm = await new Promise(resolve => {
  rl.question('Are you sure you want to rollback? Type "YES" to continue: ', resolve);
});

if (confirm !== 'YES') {
  console.log('❌ Rollback cancelled');
  rl.close();
  process.exit(0);
}
rl.close();

// Ensure we're connecting to the correct database
let MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/heirv3';

// Replace database name with target
if (MONGODB_URI.includes('mongodb+srv://')) {
  MONGODB_URI = MONGODB_URI.replace(/mongodb\.net\/[^?]*/, `mongodb.net/${targetDb}`);
} else {
  MONGODB_URI = MONGODB_URI.replace(/\/[^?]*$/, `/${targetDb}`);
}

async function rollbackIndexes() {
  console.log('\n🔄 Starting MorbiMemory index rollback...');
  console.log(`📍 Connecting to MongoDB: ${MONGODB_URI.replace(/\/\/.*@/, '//<credentials>@')}`);

  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    const dbName = db.databaseName;
    console.log(`📦 Database: ${dbName}`);
    
    const collection = db.collection('morbimemories');
    
    // Check if collection exists
    const collections = await db.listCollections({ name: 'morbimemories' }).toArray();
    if (collections.length === 0) {
      console.log('\n⚠️  Collection "morbimemories" does not exist.');
      console.log('✅ No rollback needed.');
      return;
    }

    // Check current indexes
    console.log('\n📋 Current indexes:');
    const currentIndexes = await collection.indexes();
    currentIndexes.forEach(index => {
      console.log(`  - ${index.name}: ${JSON.stringify(index.key)}${index.unique ? ' (unique)' : ''}`);
    });

    // Check if we need to rollback
    const hasCompoundIndex = currentIndexes.some(idx => 
      idx.key.userId === 1 && idx.key.threadId === 1 && idx.unique === true
    );
    const hasUserIdIndex = currentIndexes.some(idx => 
      idx.name === 'userId_1' && !idx.key.threadId && idx.unique
    );

    if (hasUserIdIndex && hasCompoundIndex) {
      console.log('\n⚠️  Both indexes exist. This might cause issues.');
    } else if (hasUserIdIndex) {
      console.log('\n✅ Already has the old userId_1 index. No rollback needed.');
      return;
    } else if (!hasCompoundIndex) {
      console.log('\n⚠️  Neither index exists. Cannot determine state.');
      return;
    }

    console.log('\n⚠️  DANGER: This will restore the problematic index!');
    console.log('This will cause duplicate key errors when users try to create multiple threads.');
    
    const finalConfirm = await new Promise(resolve => {
      const rl2 = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });
      rl2.question('Type "ROLLBACK" to continue with the dangerous operation: ', (answer) => {
        rl2.close();
        resolve(answer);
      });
    });

    if (finalConfirm !== 'ROLLBACK') {
      console.log('❌ Rollback cancelled');
      return;
    }

    // DANGEROUS: Drop the correct compound index and create the problematic one
    console.log('\n💣 PERFORMING DANGEROUS ROLLBACK...');
    
    // Drop the compound index
    try {
      await collection.dropIndex('userId_1_threadId_1');
      console.log('✅ Dropped compound index userId_1_threadId_1');
    } catch (error) {
      if (error.codeName === 'IndexNotFound') {
        console.log('ℹ️  Compound index not found');
      } else {
        throw error;
      }
    }

    // Create the problematic userId_1 unique index
    await collection.createIndex(
      { userId: 1 },
      { unique: true, background: true, name: 'userId_1' }
    );
    console.log('💥 Created problematic userId_1 unique index');

    // Verify final state
    console.log('\n📋 Final indexes after rollback:');
    const finalIndexes = await collection.indexes();
    finalIndexes.forEach(index => {
      console.log(`  - ${index.name}: ${JSON.stringify(index.key)}${index.unique ? ' (unique)' : ''}`);
    });

    console.log('\n⚠️  ROLLBACK COMPLETED!');
    console.log('💔 The system will now have duplicate key errors again.');
    console.log('📝 To fix, run: node scripts/fix-morbi-indexes.js');

  } catch (error) {
    console.error('\n❌ Error during rollback:', error.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run the rollback
rollbackIndexes().catch(console.error);