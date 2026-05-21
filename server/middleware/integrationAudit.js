/**
 * Integration Audit Middleware
 * 
 * Logs integration-related actions for compliance and debugging.
 */
import AuditLog from '../models/AuditLog.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('IntegrationAudit');

/**
 * Log an integration action
 */
export async function logIntegrationAction(data) {
  try {
    await AuditLog.log({
      entityType: 'integration',
      entityId: data.connectionId || data.provider,
      action: data.action,
      actor: {
        userId: data.userId,
        isSystem: data.isSystem || false,
        ip: data.ip,
        userAgent: data.userAgent
      },
      metadata: {
        provider: data.provider,
        ...data.metadata
      },
      severity: data.severity || 'info',
      timestamp: new Date()
    });
  } catch (err) {
    logger.error('Failed to log integration action', { error: err.message, data });
  }
}

/**
 * Log a sync action
 */
export async function logSyncAction(data) {
  try {
    await AuditLog.log({
      entityType: 'sync',
      entityId: data.syncRunId,
      action: data.action,
      actor: {
        userId: data.userId,
        isSystem: data.isSystem || false
      },
      metadata: {
        provider: data.provider,
        connectionId: data.connectionId,
        entities: data.entities,
        trigger: data.trigger,
        ...data.metadata
      },
      severity: data.severity || 'info',
      timestamp: new Date()
    });
  } catch (err) {
    logger.error('Failed to log sync action', { error: err.message, data });
  }
}

/**
 * Standard integration actions
 */
export const IntegrationActions = {
  OAUTH_START: 'oauth_start',
  OAUTH_COMPLETE: 'oauth_complete',
  OAUTH_FAILED: 'oauth_failed',
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  TOKEN_REFRESHED: 'token_refreshed',
  TOKEN_REFRESH_FAILED: 'token_refresh_failed',
  TOKEN_REVOKED: 'token_revoked',
  SYNC_STARTED: 'sync_started',
  SYNC_COMPLETED: 'sync_completed',
  SYNC_FAILED: 'sync_failed',
  DATA_FETCHED: 'data_fetched',
  DATA_FETCH_FAILED: 'data_fetch_failed',
  WEBHOOK_RECEIVED: 'webhook_received',
  WEBHOOK_PROCESSED: 'webhook_processed',
  WEBHOOK_FAILED: 'webhook_failed'
};

/**
 * Metrics collector for integration operations
 */
class IntegrationMetrics {
  constructor() {
    this.metrics = new Map();
  }

  /**
   * Record a metric
   */
  record(provider, metric, value = 1) {
    const key = `${provider}:${metric}`;
    const current = this.metrics.get(key) || { count: 0, sum: 0, min: Infinity, max: -Infinity };
    
    current.count += 1;
    current.sum += value;
    current.min = Math.min(current.min, value);
    current.max = Math.max(current.max, value);
    current.lastUpdated = Date.now();
    
    this.metrics.set(key, current);
  }

  /**
   * Record API call duration
   */
  recordApiCall(provider, durationMs) {
    this.record(provider, 'api_calls');
    this.record(provider, 'api_duration_ms', durationMs);
  }

  /**
   * Record sync operation
   */
  recordSync(provider, success, durationMs, recordCount) {
    this.record(provider, success ? 'sync_success' : 'sync_failed');
    this.record(provider, 'sync_duration_ms', durationMs);
    this.record(provider, 'records_synced', recordCount);
  }

  /**
   * Record OAuth operation
   */
  recordOAuth(provider, event) {
    this.record(provider, `oauth_${event}`);
  }

  /**
   * Record token refresh
   */
  recordTokenRefresh(provider, success) {
    this.record(provider, success ? 'token_refresh_success' : 'token_refresh_failed');
  }

  /**
   * Get metrics for a provider
   */
  getProviderMetrics(provider) {
    const result = {};
    for (const [key, value] of this.metrics) {
      if (key.startsWith(`${provider}:`)) {
        const metric = key.split(':')[1];
        result[metric] = {
          ...value,
          avg: value.count > 0 ? value.sum / value.count : 0
        };
      }
    }
    return result;
  }

  /**
   * Get all metrics
   */
  getAllMetrics() {
    const result = {};
    for (const [key, value] of this.metrics) {
      result[key] = {
        ...value,
        avg: value.count > 0 ? value.sum / value.count : 0
      };
    }
    return result;
  }

  /**
   * Reset metrics for a provider
   */
  reset(provider = null) {
    if (provider) {
      for (const key of this.metrics.keys()) {
        if (key.startsWith(`${provider}:`)) {
          this.metrics.delete(key);
        }
      }
    } else {
      this.metrics.clear();
    }
  }
}

// Singleton metrics instance
export const integrationMetrics = new IntegrationMetrics();

/**
 * Express middleware for integration request logging
 */
export function integrationRequestLogger(req, res, next) {
  const start = Date.now();
  const provider = req.params.provider;

  res.on('finish', () => {
    const duration = Date.now() - start;
    const success = res.statusCode < 400;

    if (provider) {
      integrationMetrics.recordApiCall(provider, duration);
      
      logger.debug('Integration request', {
        provider,
        path: req.path,
        method: req.method,
        status: res.statusCode,
        duration
      });
    }
  });

  next();
}

export default {
  logIntegrationAction,
  logSyncAction,
  IntegrationActions,
  integrationMetrics,
  integrationRequestLogger
};
