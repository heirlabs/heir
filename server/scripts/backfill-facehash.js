#!/usr/bin/env node
/**
 * Backfill facehashSeed for all existing users who don't have one.
 * Uses email > stableId > _id as the seed source.
 *
 * Usage: node server/scripts/backfill-facehash.js
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env.local' });
dotenv.config({ path: '../.env' });
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

async function backfillFacehash() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    const usersCollection = db.collection('users');

    // Find all users missing facehashSeed
    const usersWithout = await usersCollection.find({
      $or: [
        { facehashSeed: { $exists: false } },
        { facehashSeed: null },
        { facehashSeed: '' }
      ]
    }).toArray();

    console.log(`Found ${usersWithout.length} users without facehashSeed`);

    let updated = 0;
    for (const user of usersWithout) {
      const seed = user.email || user.stableId || user._id.toString();
      await usersCollection.updateOne(
        { _id: user._id },
        { $set: { facehashSeed: seed } }
      );
      updated++;
    }

    console.log(`Updated ${updated} users with facehashSeed`);
    await mongoose.disconnect();
    console.log('Done');
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

backfillFacehash();
