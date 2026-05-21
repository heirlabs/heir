import mongoose from 'mongoose';
import { getSecret } from '../config/secrets.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('DatabaseService');

/**
 * Production-ready database service with connection management,
 * health monitoring, and automatic reconnection logic.
 */
class DatabaseService {
  constructor() {
    this.isConnected = false;
    this.connectionAttempts = 0;
    this.maxRetries = 5;
    this.retryDelay = 1000; // Start with 1 second
    this.maxRetryDelay = 30000; // Max 30 seconds
    this.healthCheckInterval = null;
    this.consecutiveHealthFailures = 0;
    this.reconnecting = false;
    this.mongoUri = null;
    this.mongoOptions = null;
    this.metrics = {
      connectionTime: null,
      totalConnections: 0,
      failedConnections: 0,
      lastHealthCheck: null,
      avgResponseTime: 0,
      reconnectionAttempts: 0,
      lastReconnectionAttempt: null
    };
  }

  /**
   * Connect to MongoDB with retry logic
   */
  async connect() {
    const mongoUri = getSecret('MONGODB_URI');
    const dbName = process.env.MONGODB_DB_NAME || 'heirv3';

    if (!mongoUri) {
      throw new Error('MONGODB_URI not configured in secret manager');
    }

    logger.info('Connecting to MongoDB...', { database: dbName });

    const options = {
      dbName,
      // Connection pool settings
      maxPoolSize: process.env.NODE_ENV === 'production' ? 10 : 5,
      minPoolSize: 2,
      maxIdleTimeMS: 30000,
      connectTimeoutMS: 10000,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,

      // Reliability settings
      retryWrites: true,
      retryReads: true,
      readPreference: 'primary',

      // Monitoring
      heartbeatFrequencyMS: 10000,

      // Security
      authSource: 'admin',
      ssl: mongoUri.includes('mongodb+srv://'),

      // Performance
      bufferCommands: false,

      // Application metadata
      appName: 'heir-inheritance-platform'
    };

    // Store for reconnection use
    this.mongoUri = mongoUri;
    this.mongoOptions = options;

    try {
      const startTime = Date.now();
      await this.connectWithRetry(mongoUri, options);
      
      this.metrics.connectionTime = Date.now() - startTime;
      this.metrics.totalConnections++;
      this.isConnected = true;
      
      logger.info('MongoDB connected successfully', {
        database: dbName,
        connectionTime: this.metrics.connectionTime,
        host: this.maskConnectionString(mongoUri)
      });

      this.setupConnectionHandlers();
      this.startHealthChecks();
      
      return true;
    } catch (error) {
      this.metrics.failedConnections++;
      logger.error('Failed to connect to MongoDB', {
        error: error.message,
        attempts: this.connectionAttempts,
        database: dbName
      });
      throw error;
    }
  }

  /**
   * Connect with exponential backoff retry
   */
  async connectWithRetry(uri, options, attempt = 1) {
    try {
      await mongoose.connect(uri, options);
      this.connectionAttempts = 0; // Reset on success
    } catch (error) {
      this.connectionAttempts = attempt;
      
      if (attempt <= this.maxRetries) {
        const delay = Math.min(
          this.retryDelay * Math.pow(2, attempt - 1),
          this.maxRetryDelay
        );
        
        logger.warn(`MongoDB connection attempt ${attempt} failed, retrying in ${delay}ms`, {
          error: error.message,
          attempt,
          maxRetries: this.maxRetries
        });
        
        await this.sleep(delay);
        return this.connectWithRetry(uri, options, attempt + 1);
      } else {
        throw new Error(`Failed to connect to MongoDB after ${this.maxRetries} attempts: ${error.message}`);
      }
    }
  }

  /**
   * Setup connection event handlers
   */
  setupConnectionHandlers() {
    mongoose.connection.on('connected', () => {
      this.isConnected = true;
      logger.info('MongoDB connection established');
    });

    mongoose.connection.on('disconnected', () => {
      this.isConnected = false;
      logger.warn('MongoDB connection lost');
    });

    mongoose.connection.on('reconnected', () => {
      this.isConnected = true;
      logger.info('MongoDB reconnected');
    });

    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB connection error', { error: error.message });
      this.isConnected = false;
    });

    // Handle application termination gracefully
    process.on('SIGINT', () => this.disconnect());
    process.on('SIGTERM', () => this.disconnect());
  }

  /**
   * Start health check monitoring.
   * Uses setTimeout chain instead of setInterval to prevent
   * overlapping checks when a check + reconnection takes >30s.
   */
  startHealthChecks() {
    if (this.healthCheckInterval) {
      clearTimeout(this.healthCheckInterval);
    }
    this.scheduleNextHealthCheck();
    logger.debug('Database health checks started');
  }

  scheduleNextHealthCheck() {
    this.healthCheckInterval = setTimeout(async () => {
      await this.performHealthCheck();
      this.scheduleNextHealthCheck();
    }, 30000);
  }

  /**
   * Perform database health check with auto-reconnection
   */
  async performHealthCheck() {
    try {
      // If never connected, skip ping and go straight to reconnection
      if (mongoose.connection.readyState === 0) {
        throw new Error('Not connected to database');
      }

      const startTime = Date.now();

      // Ping the database
      await mongoose.connection.db.admin().ping();

      const responseTime = Date.now() - startTime;

      // Reset failure counter on success
      this.consecutiveHealthFailures = 0;

      // Update metrics
      this.metrics.lastHealthCheck = new Date();
      this.metrics.avgResponseTime = (this.metrics.avgResponseTime + responseTime) / 2;

      if (responseTime > 5000) {
        logger.warn('Database response time is high', { responseTime });
      }

      logger.debug('Database health check passed', { responseTime });

      return {
        healthy: true,
        responseTime,
        connectionState: mongoose.connection.readyState
      };
    } catch (error) {
      this.consecutiveHealthFailures++;
      logger.error('Database health check failed', {
        error: error.message,
        consecutiveFailures: this.consecutiveHealthFailures
      });

      // After 3 consecutive failures, attempt reconnection
      if (this.consecutiveHealthFailures >= 3 && !this.reconnecting) {
        await this.attemptReconnection();
      }

      return {
        healthy: false,
        error: error.message,
        connectionState: mongoose.connection.readyState,
        consecutiveFailures: this.consecutiveHealthFailures
      };
    }
  }

  /**
   * Attempt to reconnect to MongoDB after sustained connection failure.
   * Handles scenarios like IP rotation on Railway/cloud platforms.
   */
  async attemptReconnection() {
    if (this.reconnecting || !this.mongoUri || !this.mongoOptions) {
      return;
    }

    this.reconnecting = true;
    this.metrics.reconnectionAttempts++;
    this.metrics.lastReconnectionAttempt = new Date();

    logger.warn('Initiating automatic reconnection after consecutive health check failures', {
      consecutiveFailures: this.consecutiveHealthFailures,
      reconnectionAttempt: this.metrics.reconnectionAttempts
    });

    try {
      // Disconnect the stale connection first
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }

      // Attempt fresh connection with retry
      await this.connectWithRetry(this.mongoUri, this.mongoOptions);

      this.isConnected = true;
      this.consecutiveHealthFailures = 0;

      logger.info('Automatic reconnection successful', {
        reconnectionAttempt: this.metrics.reconnectionAttempts
      });
    } catch (error) {
      this.isConnected = false;
      logger.error('Automatic reconnection failed', {
        error: error.message,
        reconnectionAttempt: this.metrics.reconnectionAttempts
      });
    } finally {
      this.reconnecting = false;
    }
  }

  /**
   * Get connection metrics
   */
  getMetrics() {
    return {
      ...this.metrics,
      isConnected: this.isConnected,
      connectionState: mongoose.connection.readyState,
      connectionStates: {
        0: 'disconnected',
        1: 'connected',
        2: 'connecting',
        3: 'disconnecting'
      }[mongoose.connection.readyState] || 'unknown',
      poolSize: mongoose.connections[0]?.client?.topology?.s?.poolSize || 0
    };
  }

  /**
   * Execute database operation with error handling
   */
  async executeWithRetry(operation, maxRetries = 3) {
    let attempt = 1;
    
    while (attempt <= maxRetries) {
      try {
        return await operation();
      } catch (error) {
        logger.warn(`Database operation attempt ${attempt} failed`, {
          error: error.message,
          attempt,
          maxRetries
        });
        
        if (attempt === maxRetries) {
          throw error;
        }
        
        // Wait before retry
        await this.sleep(1000 * attempt);
        attempt++;
      }
    }
  }

  /**
   * Gracefully disconnect from database
   */
  async disconnect() {
    try {
      if (this.healthCheckInterval) {
        clearTimeout(this.healthCheckInterval);
        this.healthCheckInterval = null;
      }
      
      if (mongoose.connection.readyState !== 0) {
        logger.info('Disconnecting from MongoDB...');
        await mongoose.disconnect();
        this.isConnected = false;
        logger.info('MongoDB disconnected successfully');
      }
    } catch (error) {
      logger.error('Error disconnecting from MongoDB', { error: error.message });
    }
  }

  /**
   * Check if database is ready for operations
   */
  isReady() {
    return this.isConnected && mongoose.connection.readyState === 1;
  }

  /**
   * Get database statistics
   */
  async getStats() {
    if (!this.isReady()) {
      return { available: false };
    }

    try {
      const admin = mongoose.connection.db.admin();
      const [serverStatus, dbStats] = await Promise.all([
        admin.serverStatus(),
        mongoose.connection.db.stats()
      ]);

      return {
        available: true,
        server: {
          version: serverStatus.version,
          uptime: serverStatus.uptime,
          connections: serverStatus.connections
        },
        database: {
          collections: dbStats.collections,
          objects: dbStats.objects,
          avgObjSize: dbStats.avgObjSize,
          dataSize: dbStats.dataSize,
          storageSize: dbStats.storageSize,
          indexes: dbStats.indexes,
          indexSize: dbStats.indexSize
        }
      };
    } catch (error) {
      logger.warn('Failed to get database stats', { error: error.message });
      return { available: true, error: error.message };
    }
  }

  /**
   * Utility methods
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  maskConnectionString(uri) {
    // Mask the password in the connection string for logging
    return uri.replace(/:([^:@]+)@/, ':***@');
  }
}

// Export singleton instance
const databaseService = new DatabaseService();

export default databaseService;

// Legacy export for backward compatibility
export const connectDB = () => databaseService.connect();