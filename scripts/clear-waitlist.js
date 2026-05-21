#!/usr/bin/env node
/**
 * Clear Waitlist Entries
 * 
 * ONE-TIME USE: Run this to clear all waitlist entries.
 * DELETE THIS FILE AFTER USE.
 * 
 * Usage: node scripts/clear-waitlist.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

if (!MONGODB_URI) {
  console.error('ERROR: MONGODB_URI or MONGO_URI environment variable not set');
  process.exit(1);
}

async function clearWaitlist() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected.');

    // Get the collection directly
    const db = mongoose.connection.db;
    const collection = db.collection('waitlistentries');

    // Count before
    const countBefore = await collection.countDocuments();
    console.log(`Found ${countBefore} waitlist entries.`);

    if (countBefore === 0) {
      console.log('Nothing to delete.');
      await mongoose.disconnect();
      process.exit(0);
    }

    // Confirm
    console.log('\n⚠️  WARNING: This will DELETE ALL waitlist entries!');
    console.log('Press Ctrl+C within 5 seconds to cancel...\n');
    
    await new Promise(resolve => setTimeout(resolve, 5000));

    // Delete all
    const result = await collection.deleteMany({});
    console.log(`✅ Deleted ${result.deletedCount} waitlist entries.`);

    await mongoose.disconnect();
    console.log('Done. Disconnected from MongoDB.');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

clearWaitlist();
