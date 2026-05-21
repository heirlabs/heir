/**
 * Credential Verification Microservice
 * 
 * Handles professional credential verification for the HEIR platform.
 * Supports automated scrapers, manual review, and enterprise API integrations.
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import Bull from 'bull';

import { config, validateConfig } from './config/index.js';
import verifyRoutes from './routes/verify.js';
import adminRoutes from './routes/admin.js';
import { processVerificationJob } from './workers/verificationWorker.js';

// Validate configuration
validateConfig();

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json());
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'credential-verifier',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Routes
app.use('/api/verify', verifyRoutes);
app.use('/api/admin', adminRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: config.nodeEnv === 'production' ? 'Internal server error' : err.message,
    ...(config.nodeEnv !== 'production' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Initialize Bull Queue
let verificationQueue;

async function initQueue() {
  try {
    verificationQueue = new Bull(config.queue.name, config.redisUrl, {
      defaultJobOptions: config.queue.defaultJobOptions
    });
    
    // Process jobs
    verificationQueue.process(async (job) => {
      console.log(`Processing job ${job.id}:`, job.data.credentialType);
      return processVerificationJob(job);
    });
    
    // Queue event handlers
    verificationQueue.on('completed', (job, result) => {
      console.log(`Job ${job.id} completed:`, result?.status);
    });
    
    verificationQueue.on('failed', (job, err) => {
      console.error(`Job ${job.id} failed:`, err.message);
    });
    
    verificationQueue.on('stalled', (job) => {
      console.warn(`Job ${job.id} stalled`);
    });
    
    console.log('✅ Bull queue initialized');
    return verificationQueue;
  } catch (error) {
    console.error('Failed to initialize Bull queue:', error);
    // In development, continue without queue
    if (config.nodeEnv === 'production') {
      throw error;
    }
    console.warn('⚠️ Running without job queue in development');
    return null;
  }
}

// Connect to MongoDB
async function connectDB() {
  try {
    await mongoose.connect(config.mongoUri, {
      dbName: config.mongoDbName
    });
    console.log(`✅ MongoDB connected: ${mongoose.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error);
    if (config.nodeEnv === 'production') {
      process.exit(1);
    }
    throw error;
  }
}

// Start server
async function start() {
  try {
    await connectDB();
    const queue = await initQueue();
    
    // Make queue available to routes
    app.locals.verificationQueue = queue;
    
    app.listen(config.port, () => {
      console.log(`
🔐 Credential Verification Service
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Environment: ${config.nodeEnv}
Port: ${config.port}
MongoDB: ${mongoose.connection.host}
Queue: ${queue ? 'Active' : 'Disabled'}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down...');
  if (verificationQueue) {
    await verificationQueue.close();
  }
  await mongoose.connection.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down...');
  if (verificationQueue) {
    await verificationQueue.close();
  }
  await mongoose.connection.close();
  process.exit(0);
});

start();

export { app, verificationQueue };

