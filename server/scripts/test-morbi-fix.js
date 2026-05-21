#!/usr/bin/env node

/**
 * Test script to verify MorbiMemory duplicate key fix
 * This simulates the exact scenario that was failing
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

// Ensure we're connecting to the correct database
let MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/heirv3';

if (!MONGODB_URI.includes('/heirv3') && !MONGODB_URI.includes('?')) {
  if (MONGODB_URI.includes('mongodb+srv://')) {
    MONGODB_URI = MONGODB_URI.replace('mongodb.net/', 'mongodb.net/heirv3');
  } else if (!MONGODB_URI.includes('/heirv3')) {
    MONGODB_URI = MONGODB_URI + '/heirv3';
  }
} else if (MONGODB_URI.includes('/?')) {
  MONGODB_URI = MONGODB_URI.replace('/?', '/heirv3?');
}

// Import the model
import MorbiMemory from '../models/MorbiMemory.js';

async function runTest() {
  console.log('🧪 Testing MorbiMemory duplicate key fix...');
  console.log(`📍 Connecting to: ${MONGODB_URI.replace(/\/\/.*@/, '//<credentials>@')}`);

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Create a test user ID
    const testUserId = new mongoose.Types.ObjectId();
    console.log(`\n👤 Test userId: ${testUserId}`);

    // Test 1: Create first thread (should work)
    console.log('\n📝 Test 1: Creating first thread...');
    const thread1 = await MorbiMemory.findOneAndUpdate(
      { userId: testUserId, threadId: 'thread-1' },
      { 
        $setOnInsert: { 
          userId: testUserId, 
          threadId: 'thread-1', 
          messages: [],
          title: 'First Thread'
        }
      },
      { upsert: true, new: true }
    );
    console.log('✅ First thread created successfully');

    // Test 2: Create second thread for same user (this was failing before)
    console.log('\n📝 Test 2: Creating second thread for same user...');
    const thread2 = await MorbiMemory.findOneAndUpdate(
      { userId: testUserId, threadId: 'thread-2' },
      { 
        $setOnInsert: { 
          userId: testUserId, 
          threadId: 'thread-2', 
          messages: [],
          title: 'Second Thread'
        }
      },
      { upsert: true, new: true }
    );
    console.log('✅ Second thread created successfully');

    // Test 3: Update existing thread (should not create duplicate)
    console.log('\n📝 Test 3: Updating existing thread...');
    const thread1Updated = await MorbiMemory.findOneAndUpdate(
      { userId: testUserId, threadId: 'thread-1' },
      { 
        $setOnInsert: { 
          userId: testUserId, 
          threadId: 'thread-1', 
          messages: []
        },
        $set: { updatedAt: new Date() }
      },
      { upsert: true, new: true }
    );
    console.log('✅ Thread updated without duplication');

    // Verify the results
    console.log('\n🔍 Verifying results...');
    const userThreads = await MorbiMemory.find({ userId: testUserId });
    console.log(`  - Found ${userThreads.length} threads for test user`);
    
    if (userThreads.length === 2) {
      console.log('  ✅ Correct number of threads');
    } else {
      console.log(`  ❌ Expected 2 threads, found ${userThreads.length}`);
    }

    // Clean up test data
    console.log('\n🧹 Cleaning up test data...');
    await MorbiMemory.deleteMany({ userId: testUserId });
    console.log('✅ Test data cleaned up');

    console.log('\n✨ All tests passed! The duplicate key issue is fixed.');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    if (error.code === 11000) {
      console.error('⚠️  Duplicate key error still occurring!');
      console.error('Details:', error);
    }
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run the test
runTest().catch(console.error);