#!/usr/bin/env node

/**
 * Performance test for MorbiMemory operations under load
 * Tests concurrent thread creation and memory operations
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

// Connect to test database
let MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/heirv3';
if (MONGODB_URI.includes('mongodb+srv://')) {
  MONGODB_URI = MONGODB_URI.replace(/mongodb\.net\/[^?]*/, 'mongodb.net/heir_perf_test');
} else {
  MONGODB_URI = MONGODB_URI.replace(/\/[^?]*$/, '/heir_perf_test');
}

import MorbiMemory from '../models/MorbiMemory.js';

async function performanceTest() {
  console.log('🚀 Starting MorbiMemory Performance Test...');
  console.log(`📍 Connecting to: ${MONGODB_URI.replace(/\/\/.*@/, '//<credentials>@')}`);

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clean up any existing test data
    await MorbiMemory.deleteMany({});
    console.log('🧹 Cleaned up existing test data');

    // Test 1: Concurrent thread creation
    console.log('\n📝 Test 1: Concurrent thread creation (100 users, 5 threads each)');
    const startTime1 = Date.now();
    
    const promises1 = [];
    for (let userId = 0; userId < 100; userId++) {
      const testUserId = new mongoose.Types.ObjectId();
      
      for (let threadNum = 0; threadNum < 5; threadNum++) {
        const promise = MorbiMemory.findOneAndUpdate(
          { userId: testUserId, threadId: `thread-${threadNum}` },
          { 
            $setOnInsert: { 
              userId: testUserId, 
              threadId: `thread-${threadNum}`, 
              messages: [],
              title: `Thread ${threadNum}`
            }
          },
          { upsert: true, new: true }
        );
        promises1.push(promise);
      }
    }

    await Promise.all(promises1);
    const duration1 = Date.now() - startTime1;
    console.log(`✅ Created 500 threads in ${duration1}ms (${(500/duration1*1000).toFixed(1)} ops/sec)`);

    // Test 2: Concurrent read operations
    console.log('\n📝 Test 2: Concurrent read operations (1000 queries)');
    const startTime2 = Date.now();
    
    const promises2 = [];
    const allDocs = await MorbiMemory.find({}).limit(50);
    
    for (let i = 0; i < 1000; i++) {
      const doc = allDocs[i % allDocs.length];
      const promise = MorbiMemory.findOne({ userId: doc.userId, threadId: doc.threadId });
      promises2.push(promise);
    }

    await Promise.all(promises2);
    const duration2 = Date.now() - startTime2;
    console.log(`✅ Completed 1000 reads in ${duration2}ms (${(1000/duration2*1000).toFixed(1)} ops/sec)`);

    // Test 3: Mixed read/write operations
    console.log('\n📝 Test 3: Mixed read/write operations (500 ops)');
    const startTime3 = Date.now();
    
    const promises3 = [];
    for (let i = 0; i < 500; i++) {
      const testUserId = new mongoose.Types.ObjectId();
      const threadId = `mixed-thread-${i % 10}`;
      
      if (i % 2 === 0) {
        // Write operation
        const promise = MorbiMemory.findOneAndUpdate(
          { userId: testUserId, threadId },
          { 
            $setOnInsert: { 
              userId: testUserId, 
              threadId, 
              messages: [],
              title: `Mixed Thread ${i}`
            },
            $set: { updatedAt: new Date() }
          },
          { upsert: true, new: true }
        );
        promises3.push(promise);
      } else {
        // Read operation
        const promise = MorbiMemory.findOne({ userId: testUserId, threadId });
        promises3.push(promise);
      }
    }

    await Promise.all(promises3);
    const duration3 = Date.now() - startTime3;
    console.log(`✅ Completed 500 mixed ops in ${duration3}ms (${(500/duration3*1000).toFixed(1)} ops/sec)`);

    // Verify data integrity
    console.log('\n🔍 Verifying data integrity...');
    const totalDocs = await MorbiMemory.countDocuments({});
    const uniqueUserThreads = await MorbiMemory.distinct('userId');
    console.log(`  - Total documents: ${totalDocs}`);
    console.log(`  - Unique users: ${uniqueUserThreads.length}`);
    
    // Check for any duplicate key violations
    const duplicateCheck = await MorbiMemory.aggregate([
      {
        $group: {
          _id: { userId: '$userId', threadId: '$threadId' },
          count: { $sum: 1 }
        }
      },
      {
        $match: { count: { $gt: 1 } }
      }
    ]);
    
    if (duplicateCheck.length === 0) {
      console.log('  ✅ No duplicate key violations found');
    } else {
      console.log(`  ❌ Found ${duplicateCheck.length} duplicate key violations`);
    }

    // Performance summary
    console.log('\n📊 Performance Summary:');
    console.log(`  - Thread creation: ${(500/duration1*1000).toFixed(1)} ops/sec`);
    console.log(`  - Read operations: ${(1000/duration2*1000).toFixed(1)} ops/sec`);
    console.log(`  - Mixed operations: ${(500/duration3*1000).toFixed(1)} ops/sec`);
    
    const totalOps = 500 + 1000 + 500;
    const totalTime = duration1 + duration2 + duration3;
    console.log(`  - Overall: ${(totalOps/totalTime*1000).toFixed(1)} ops/sec`);

    // Clean up test data
    console.log('\n🧹 Cleaning up test data...');
    await MorbiMemory.deleteMany({});
    console.log('✅ Test data cleaned up');

    console.log('\n✨ Performance test completed successfully!');
    
    // Performance assertions
    const minThreadCreationRate = 50; // ops/sec
    const minReadRate = 100; // ops/sec
    const minMixedRate = 50; // ops/sec
    
    if (500/duration1*1000 < minThreadCreationRate) {
      throw new Error(`Thread creation too slow: ${(500/duration1*1000).toFixed(1)} < ${minThreadCreationRate} ops/sec`);
    }
    if (1000/duration2*1000 < minReadRate) {
      throw new Error(`Read operations too slow: ${(1000/duration2*1000).toFixed(1)} < ${minReadRate} ops/sec`);
    }
    if (500/duration3*1000 < minMixedRate) {
      throw new Error(`Mixed operations too slow: ${(500/duration3*1000).toFixed(1)} < ${minMixedRate} ops/sec`);
    }
    
    console.log('🎯 All performance benchmarks passed!');

  } catch (error) {
    console.error('\n❌ Performance test failed:', error.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run the performance test
performanceTest().catch(console.error);