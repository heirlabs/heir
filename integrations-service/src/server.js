/**
 * HEIR Integrations Service
 * 
 * Standalone microservice for plugin marketplace and integration connectors.
 */
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { config } from './config/index.js';
import { validateToken } from './middleware/auth.js';
import pluginsRoutes from './routes/plugins.js';
import integrationsRoutes from './routes/integrations.js';
import { initializeWorkers } from './workers/index.js';

const app = express();

// CORS configuration
app.use(cors({
  origin: config.corsOrigins,
  credentials: true
}));

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

// Health check (no auth required)
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'integrations',
    timestamp: new Date().toISOString()
  });
});

// Public plugin listing (no auth required for browsing)
app.use('/api/plugins', pluginsRoutes);

// Protected integration routes
app.use('/api/integrations', validateToken, integrationsRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: {
      message: err.message || 'Internal server error',
      code: err.code || 'INTERNAL_ERROR'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: 'Not found',
      code: 'NOT_FOUND'
    }
  });
});

// Connect to MongoDB and start server
async function start() {
  try {
    // Connect to MongoDB
    if (config.mongoUri) {
      await mongoose.connect(config.mongoUri);
      console.log('✓ Connected to MongoDB');
    } else {
      console.warn('⚠ MONGODB_URI not set, running without database');
    }

    // Initialize background workers if Redis is available
    if (config.redisUrl) {
      await initializeWorkers();
      console.log('✓ Background workers initialized');
    } else {
      console.warn('⚠ REDIS_URL not set, running without background jobs');
    }

    // Start server
    app.listen(config.port, () => {
      console.log(`✓ Integrations service running on port ${config.port}`);
      console.log(`  Environment: ${config.nodeEnv}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

export default app;
