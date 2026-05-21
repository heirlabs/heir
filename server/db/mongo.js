import mongoose from 'mongoose';
import { createSwarmBuilderIndexes } from './indexes.js';

export const connectDB = async (retries = 5) => {
  // SECURITY: In production, MONGODB_URI must be set
  if (process.env.NODE_ENV === 'production' && !process.env.MONGODB_URI) {
    console.error('FATAL: MONGODB_URI must be set in production!');
    process.exit(1);
  }
  
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/heirv3';
  
  while (retries > 0) {
    try {
      const conn = await mongoose.connect(mongoUri, {
        dbName: process.env.MONGODB_DB_NAME || 'heirv3',
      });
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      
      // Migration: Drop old address index if it exists (one-time fix)
      try {
        const db = conn.connection.db;
        const indexes = await db.collection('users').indexes();
        const hasAddressIndex = indexes.some(index => index.name === 'address_1');
        
        if (hasAddressIndex) {
          await db.collection('users').dropIndex('address_1');
          console.log('✅ Dropped legacy address_1 index');
        }
      } catch (indexError) {
        // Index might not exist or already dropped, that's fine
        console.log('ℹ️ Legacy address index migration: ', indexError.message);
      }

      // Initialize swarm builder indexes in production
      if (process.env.NODE_ENV === 'production') {
        try {
          await createSwarmBuilderIndexes();
          console.log('✅ Swarm builder indexes initialized');
        } catch (indexError) {
          console.error('❌ Failed to create swarm builder indexes:', indexError.message);
          // Don't fail startup, but log the error
        }
      }
      
      return; // Success
    } catch (error) {
      console.error(`MongoDB Connection Error: ${error.message}`);
      retries -= 1;
      if (retries === 0) {
        console.error('Max retries reached. Exiting...');
        if (process.env.NODE_ENV === 'production') {
          process.exit(1);
        }
        throw error;
      }
      console.log(`Retrying connection in 5 seconds... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
};

