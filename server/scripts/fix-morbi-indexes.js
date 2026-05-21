#!/usr/bin/env node

/**
 * Migration script to fix MorbiMemory collection indexes
 * 
 * Problem: The collection has a unique index on userId alone, which prevents
 * users from having multiple conversation threads.
 * 
 * Solution: Drop the incorrect index and ensure the correct compound index exists.
 * 
 * Usage: node scripts/fix-morbi-indexes.js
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

// Ensure we're connecting to the correct database
let MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/heirv3';

// Replace database name with target
if (MONGODB_URI.includes('mongodb+srv://')) {
  // Atlas URI format - replace any existing database name
  MONGODB_URI = MONGODB_URI.replace(/mongodb\.net\/[^?]*/, `mongodb.net/${targetDb}`);
} else {
  // Local URI format
  MONGODB_URI = MONGODB_URI.replace(/\/[^?]*$/, `/${targetDb}`);
}

async function fixIndexes() {
  console.log('🔧 Starting MorbiMemory index fix...');
  console.log(`📍 Connecting to MongoDB: ${MONGODB_URI.replace(/\/\/.*@/, '//<credentials>@')}`);

  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    
    // Check if we're connected to the right database
    const dbName = db.databaseName;
    console.log(`📦 Database: ${dbName}`);
    
    // Get the collection
    const collection = db.collection('morbimemories');
    
    // Check if collection exists
    const collections = await db.listCollections({ name: 'morbimemories' }).toArray();
    if (collections.length === 0) {
      console.log('\n⚠️  Collection "morbimemories" does not exist yet.');
      console.log('ℹ️  It will be created automatically when the first document is inserted.');
      console.log('✅ No index fixes needed for non-existent collection.');
      return;
    }

    // Check existing indexes
    console.log('\n📋 Current indexes:');
    const currentIndexes = await collection.indexes();
    currentIndexes.forEach(index => {
      console.log(`  - ${index.name}: ${JSON.stringify(index.key)}`);
    });

    // Drop the problematic userId_1 index if it exists
    const hasUserIdIndex = currentIndexes.some(idx => idx.name === 'userId_1' && !idx.key.threadId);
    if (hasUserIdIndex) {
      console.log('\n⚠️  Found incorrect userId_1 index. Dropping...');
      try {
        await collection.dropIndex('userId_1');
        console.log('✅ Dropped userId_1 index');
      } catch (error) {
        if (error.codeName === 'IndexNotFound') {
          console.log('ℹ️  Index already dropped or doesn\'t exist');
        } else {
          throw error;
        }
      }
    } else {
      console.log('\n✅ No problematic userId_1 index found');
    }

    // Ensure the correct compound index exists
    const hasCompoundIndex = currentIndexes.some(idx => 
      idx.key.userId === 1 && idx.key.threadId === 1 && idx.unique === true
    );

    if (!hasCompoundIndex) {
      console.log('\n🔨 Creating correct compound index (userId + threadId)...');
      await collection.createIndex(
        { userId: 1, threadId: 1 },
        { unique: true, background: true }
      );
      console.log('✅ Created compound index');
    } else {
      console.log('\n✅ Correct compound index already exists');
    }

    // Ensure the userId + updatedAt index exists for sorting
    const hasSortIndex = currentIndexes.some(idx => 
      idx.key.userId === 1 && idx.key.updatedAt === -1
    );

    if (!hasSortIndex) {
      console.log('\n🔨 Creating sort index (userId + updatedAt)...');
      await collection.createIndex(
        { userId: 1, updatedAt: -1 },
        { background: true }
      );
      console.log('✅ Created sort index');
    } else {
      console.log('✅ Sort index already exists');
    }

    // Verify final state
    console.log('\n📋 Final indexes:');
    const finalIndexes = await collection.indexes();
    finalIndexes.forEach(index => {
      console.log(`  - ${index.name}: ${JSON.stringify(index.key)}${index.unique ? ' (unique)' : ''}`);
    });

    // Check for any documents that might have issues
    const pipeline = [
      {
        $group: {
          _id: { userId: '$userId', threadId: '$threadId' },
          count: { $sum: 1 },
          docs: { $push: '$_id' }
        }
      },
      {
        $match: { count: { $gt: 1 } }
      }
    ];

    const duplicates = await collection.aggregate(pipeline).toArray();
    
    if (duplicates.length > 0) {
      console.log('\n⚠️  Warning: Found duplicate userId+threadId combinations:');
      duplicates.forEach(dup => {
        console.log(`  - userId: ${dup._id.userId}, threadId: ${dup._id.threadId}, count: ${dup.count}`);
      });
      console.log('These will need to be manually resolved.');
    } else {
      console.log('\n✅ No duplicate userId+threadId combinations found');
    }

    console.log('\n✨ Index migration completed successfully!');

  } catch (error) {
    console.error('\n❌ Error during migration:', error.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the migration
fixIndexes().catch(console.error);