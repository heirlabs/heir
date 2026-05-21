#!/usr/bin/env node
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env.local' });
dotenv.config({ path: '../.env' });
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

async function listUsers() {
  try {
    await mongoose.connect(MONGODB_URI);
    const db = mongoose.connection.db;
    const collection = db.collection('waitlistentries');
    
    const users = await collection.find({}).limit(20).toArray();
    
    console.log(`Found ${users.length} users:\n`);
    users.forEach(u => {
      console.log(`- username: ${u.username || '(none)'}, referralCode: ${u.referralCode}, email: ${u.email || '(none)'}, points: ${u.points}`);
    });

    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

listUsers();
