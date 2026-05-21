import pg from 'pg';
import { createLogger } from '../utils/logger.js';

const { Pool } = pg;
const logger = createLogger('PostgresService');

class PostgresService {
  constructor() {
    this.pool = null;
    this.isConnected = false;
    this.metrics = {
      connectionTime: null,
      totalConnections: 0,
      failedConnections: 0,
      lastHealthCheck: null,
      avgResponseTime: 0
    };
  }

  isConfigured() {
    return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);
  }

  getDatabaseUrl() {
    return process.env.DATABASE_URL || process.env.POSTGRES_URL;
  }

  async connect() {
    const databaseUrl = this.getDatabaseUrl();

    if (!databaseUrl) {
      logger.warn('Postgres mirror disabled because DATABASE_URL is not configured');
      return false;
    }

    if (this.pool) {
      return true;
    }

    const startTime = Date.now();

    try {
      this.pool = new Pool({
        connectionString: databaseUrl,
        max: Number(process.env.POSTGRES_POOL_MAX || 5),
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
        ssl: this.shouldUseSsl(databaseUrl)
      });

      await this.pool.query('SELECT 1');

      this.isConnected = true;
      this.metrics.connectionTime = Date.now() - startTime;
      this.metrics.totalConnections++;

      logger.info('Postgres mirror connected successfully', {
        connectionTime: this.metrics.connectionTime,
        host: this.maskConnectionString(databaseUrl)
      });

      return true;
    } catch (error) {
      this.metrics.failedConnections++;
      this.isConnected = false;
      if (this.pool) {
        await this.pool.end().catch(() => {});
      }
      this.pool = null;
      logger.error('Failed to connect to Postgres mirror', { error: error.message });
      throw error;
    }
  }

  async query(text, params = []) {
    if (!this.pool) {
      await this.connect();
    }

    if (!this.pool) {
      throw new Error('Postgres mirror is not configured');
    }

    return this.pool.query(text, params);
  }

  async healthCheck() {
    if (!this.pool) {
      if (!this.isConfigured()) {
        return { configured: false, healthy: false };
      }
      await this.connect();
    }

    const startTime = Date.now();

    try {
      await this.pool.query('SELECT 1');
      const responseTime = Date.now() - startTime;

      this.isConnected = true;
      this.metrics.lastHealthCheck = new Date();
      this.metrics.avgResponseTime = (this.metrics.avgResponseTime + responseTime) / 2;

      return { configured: true, healthy: true, responseTime };
    } catch (error) {
      this.isConnected = false;
      return { configured: true, healthy: false, error: error.message };
    }
  }

  getMetrics() {
    return {
      ...this.metrics,
      configured: this.isConfigured(),
      isConnected: this.isConnected,
      totalCount: this.pool?.totalCount || 0,
      idleCount: this.pool?.idleCount || 0,
      waitingCount: this.pool?.waitingCount || 0
    };
  }

  async disconnect() {
    if (!this.pool) {
      return;
    }

    await this.pool.end();
    this.pool = null;
    this.isConnected = false;
    logger.info('Postgres mirror disconnected successfully');
  }

  shouldUseSsl(databaseUrl) {
    const sslMode = process.env.POSTGRES_SSL_MODE;

    if (sslMode === 'disable') {
      return false;
    }

    if (sslMode === 'require' || databaseUrl.includes('sslmode=require')) {
      return { rejectUnauthorized: false };
    }

    return false;
  }

  maskConnectionString(uri) {
    return uri.replace(/:([^:@]+)@/, ':***@');
  }
}

const postgresService = new PostgresService();

export default postgresService;
