#!/usr/bin/env node
/**
 * Add referral points to a user
 * 
 * Usage: cd server && node scripts/add-referral-points.js <username> <points>
 * Example: cd server && node scripts/add-referral-points.js logan 100
 * 
 * DELETE THIS FILE AFTER USE.
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load env files
dotenv.config({ path: '../.env.local' });
dotenv.config({ path: '../.env' });
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

if (!MONGODB_URI) {
  console.error('ERROR: MONGODB_URI or MONGO_URI environment variable not set');
  process.exit(1);
}

const username = process.argv[2];
const points = parseInt(process.argv[3], 10);

if (!username || isNaN(points)) {
  console.error('Usage: node scripts/add-referral-points.js <username> <points>');
  console.error('Example: node scripts/add-referral-points.js logan 100');
  process.exit(1);
}

async function addPoints() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected.');

    const db = mongoose.connection.db;
    const collection = db.collection('waitlistentries');

    // Find user by username or referralCode
    const user = await collection.findOne({
      $or: [{ username }, { referralCode: username }]
    });

    if (!user) {
      console.error(`User "${username}" not found.`);
      await mongoose.disconnect();
      process.exit(1);
    }

    console.log(`Found user: ${user.username || user.referralCode}`);
    console.log(`Current points: ${user.points}`);
    console.log(`Adding ${points} points...`);

    const result = await collection.updateOne(
      { _id: user._id },
      { 
        $inc: { points: points, referralCount: 1 },
        $set: { lastReferralAt: new Date() }
      }
    );

    if (result.modifiedCount > 0) {
      const updated = await collection.findOne({ _id: user._id });
      console.log(`✅ Success! New points: ${updated.points}`);
    } else {
      console.error('Failed to update points.');
    }

    await mongoose.disconnect();
    console.log('Done.');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

addPoints();
