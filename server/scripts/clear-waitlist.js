#!/usr/bin/env node
/**
 * Clear Waitlist Entries
 * 
 * Usage: cd server && node scripts/clear-waitlist.js
 * 
 * DELETE THIS FILE AFTER USE.
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env.local' });
dotenv.config({ path: '../.env' });
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

if (!MONGODB_URI) {
  console.error('ERROR: MONGODB_URI or MONGO_URI environment variable not set');
  console.error('Set your production MongoDB URI in .env.local or as an environment variable');
  process.exit(1);
}

console.log('Using MongoDB:', MONGODB_URI.substring(0, 30) + '...');

async function clearWaitlist() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected.');

    const db = mongoose.connection.db;
    const collection = db.collection('waitlistentries');

    const countBefore = await collection.countDocuments();
    console.log(`Found ${countBefore} waitlist entries.`);

    if (countBefore === 0) {
      console.log('Nothing to delete.');
      await mongoose.disconnect();
      process.exit(0);
    }

    console.log('\n⚠️  WARNING: This will DELETE ALL waitlist entries!');
    console.log('Press Ctrl+C within 5 seconds to cancel...\n');
    
    await new Promise(resolve => setTimeout(resolve, 5000));

    const result = await collection.deleteMany({});
    console.log(`✅ Deleted ${result.deletedCount} waitlist entries.`);

    await mongoose.disconnect();
    console.log('Done.');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

clearWaitlist();
