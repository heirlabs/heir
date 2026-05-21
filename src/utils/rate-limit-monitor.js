/**
 * Performance monitoring and alerting system for rate limiters
 * Provides metrics collection, performance tracking, and alerting capabilities
 */

class RateLimitMonitor {
  constructor(options = {}) {
    this.options = {
      metricsBufferSize: options.metricsBufferSize || 1000,
      alertThresholds: {
        hitRateBelow: options.alertThresholds?.hitRateBelow || 80, // Alert if hit rate below 80%
        memoryUsageAbove: options.alertThresholds?.memoryUsageAbove || 50000, // Alert if >50k keys
        avgResponseTimeAbove: options.alertThresholds?.avgResponseTimeAbove || 50, // Alert if >50ms avg
        blockedRequestsAbove: options.alertThresholds?.blockedRequestsAbove || 100, // Alert if >100 blocks/min
        ...options.alertThresholds
      },
      enableConsoleLogging: options.enableConsoleLogging !== false,
      enableWebhookAlerts: options.enableWebhookAlerts || false,
      webhookUrl: options.webhookUrl,
      ...options
    };

    // Metrics storage
    this.metrics = {
      requests: [],
      blocks: [],
      responseTimes: [],
      memoryUsage: [],
      errors: [],
      alerts: []
    };

    // Performance tracking
    this.performanceCounters = {
      totalRequests: 0,
      totalBlocks: 0,
      totalErrors: 0,
      totalResponseTime: 0,
      minResponseTime: Infinity,
      maxResponseTime: 0,
      startTime: Date.now()
    };

    // Alert tracking
    this.lastAlertTimes = new Map();
    this.alertCooldowns = new Map();

    // Start monitoring
    this.startMonitoring();
  }

  /**
   * Start the monitoring system
   */
  startMonitoring() {
    // Clean up old metrics every 5 minutes
    this.cleanupTimer = setInterval(() => {
      this.cleanupOldMetrics();
    }, 5 * 60 * 1000);

    // Check alerts every minute
    this.alertTimer = setInterval(() => {
      this.checkAlerts();
    }, 60 * 1000);

    // Don't keep process alive
    if (this.cleanupTimer.unref) this.cleanupTimer.unref();
    if (this.alertTimer.unref) this.alertTimer.unref();
  }

  /**
   * Record a rate limit check
   * @param {string} key - Rate limit key
   * @param {boolean} allowed - Whether request was allowed
   * @param {number} responseTime - Response time in milliseconds
   * @param {number} currentRequests - Current request count for key
   * @param {number} maxRequests - Max requests allowed
   */
  recordCheck(key, allowed, responseTime, currentRequests = 0, maxRequests = 0) {
    const timestamp = Date.now();
    
    // Record basic metrics
    const requestMetric = {
      timestamp,
      key,
      allowed,
      responseTime,
      currentRequests,
      maxRequests
    };

    this.addMetric('requests', requestMetric);
    
    if (!allowed) {
      this.addMetric('blocks', {
        timestamp,
        key,
        currentRequests,
        maxRequests
      });
      this.performanceCounters.totalBlocks++;
    }

    // Record response time
    this.addMetric('responseTimes', {
      timestamp,
      responseTime
    });

    // Update performance counters
    this.performanceCounters.totalRequests++;
    this.performanceCounters.totalResponseTime += responseTime;
    this.performanceCounters.minResponseTime = Math.min(this.performanceCounters.minResponseTime, responseTime);
    this.performanceCounters.maxResponseTime = Math.max(this.performanceCounters.maxResponseTime, responseTime);

    // Log slow operations
    if (responseTime > 25) {
      this.logWarning(`Slow rate limit check for ${key}: ${responseTime}ms`);
    }
  }

  /**
   * Record memory usage of rate limiter
   * @param {number} keyCount - Number of keys in memory
   * @param {number} totalTimestamps - Total timestamps stored
   */
  recordMemoryUsage(keyCount, totalTimestamps) {
    this.addMetric('memoryUsage', {
      timestamp: Date.now(),
      keyCount,
      totalTimestamps,
      estimatedMemoryMB: (keyCount * 100 + totalTimestamps * 8) / (1024 * 1024) // Rough estimate
    });
  }

  /**
   * Record an error
   * @param {string} error - Error message
   * @param {string} key - Related key if applicable
   */
  recordError(error, key = null) {
    this.addMetric('errors', {
      timestamp: Date.now(),
      error: error.toString(),
      key
    });
    
    this.performanceCounters.totalErrors++;
    this.logError(`Rate limiter error${key ? ` for ${key}` : ''}: ${error}`);
  }

  /**
   * Add a metric to the buffer
   * @param {string} type - Metric type
   * @param {Object} data - Metric data
   */
  addMetric(type, data) {
    if (!this.metrics[type]) {
      this.metrics[type] = [];
    }

    this.metrics[type].push(data);

    // Trim buffer if too large
    if (this.metrics[type].length > this.options.metricsBufferSize) {
      this.metrics[type] = this.metrics[type].slice(-this.options.metricsBufferSize);
    }
  }

  /**
   * Clean up old metrics to prevent memory leaks
   */
  cleanupOldMetrics() {
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    
    for (const metricType in this.metrics) {
      this.metrics[metricType] = this.metrics[metricType].filter(
        metric => metric.timestamp > oneHourAgo
      );
    }

    this.logDebug(`Cleaned up old metrics. Current counts: ${Object.entries(this.metrics).map(([type, data]) => `${type}:${data.length}`).join(', ')}`);
  }

  /**
   * Check for alert conditions
   */
  checkAlerts() {
    try {
      this.checkHitRateAlert();
      this.checkMemoryUsageAlert();
      this.checkResponseTimeAlert();
      this.checkBlockedRequestsAlert();
      this.checkErrorRateAlert();
    } catch (error) {
      this.logError(`Error checking alerts: ${error.message}`);
    }
  }

  /**
   * Check hit rate alert
   */
  checkHitRateAlert() {
    const recentRequests = this.getRecentRequests(10 * 60 * 1000); // Last 10 minutes
    
    if (recentRequests.length < 10) return; // Not enough data
    
    const allowed = recentRequests.filter(r => r.allowed).length;
    const hitRate = (allowed / recentRequests.length) * 100;
    
    if (hitRate < this.options.alertThresholds.hitRateBelow) {
      this.triggerAlert('low_hit_rate', `Hit rate dropped to ${hitRate.toFixed(1)}%`, {
        hitRate,
        totalRequests: recentRequests.length,
        allowedRequests: allowed
      });
    }
  }

  /**
   * Check memory usage alert
   */
  checkMemoryUsageAlert() {
    const recentMemory = this.metrics.memoryUsage.slice(-1)[0];
    
    if (!recentMemory) return;
    
    if (recentMemory.keyCount > this.options.alertThresholds.memoryUsageAbove) {
      this.triggerAlert('high_memory_usage', `Rate limiter using ${recentMemory.keyCount} keys`, {
        keyCount: recentMemory.keyCount,
        estimatedMemoryMB: recentMemory.estimatedMemoryMB
      });
    }
  }

  /**
   * Check response time alert
   */
  checkResponseTimeAlert() {
    const recentTimes = this.metrics.responseTimes
      .filter(rt => rt.timestamp > Date.now() - 5 * 60 * 1000) // Last 5 minutes
      .map(rt => rt.responseTime);
    
    if (recentTimes.length < 5) return;
    
    const avgResponseTime = recentTimes.reduce((sum, time) => sum + time, 0) / recentTimes.length;
    
    if (avgResponseTime > this.options.alertThresholds.avgResponseTimeAbove) {
      this.triggerAlert('slow_response_time', `Average response time: ${avgResponseTime.toFixed(1)}ms`, {
        avgResponseTime,
        maxResponseTime: Math.max(...recentTimes),
        sampleCount: recentTimes.length
      });
    }
  }

  /**
   * Check blocked requests alert
   */
  checkBlockedRequestsAlert() {
    const recentBlocks = this.metrics.blocks
      .filter(b => b.timestamp > Date.now() - 60 * 1000); // Last minute
    
    if (recentBlocks.length > this.options.alertThresholds.blockedRequestsAbove) {
      this.triggerAlert('high_block_rate', `${recentBlocks.length} requests blocked in last minute`, {
        blockedCount: recentBlocks.length,
        topBlockedKeys: this.getTopBlockedKeys(recentBlocks)
      });
    }
  }

  /**
   * Check error rate alert
   */
  checkErrorRateAlert() {
    const recentErrors = this.metrics.errors
      .filter(e => e.timestamp > Date.now() - 5 * 60 * 1000); // Last 5 minutes
    
    if (recentErrors.length > 5) {
      this.triggerAlert('high_error_rate', `${recentErrors.length} errors in last 5 minutes`, {
        errorCount: recentErrors.length,
        recentErrors: recentErrors.slice(-3).map(e => ({ error: e.error, key: e.key }))
      });
    }
  }

  /**
   * Trigger an alert with cooldown
   * @param {string} alertType - Type of alert
   * @param {string} message - Alert message
   * @param {Object} data - Additional alert data
   */
  triggerAlert(alertType, message, data = {}) {
    const now = Date.now();
    const cooldownKey = alertType;
    const cooldownMs = 15 * 60 * 1000; // 15 minutes
    
    // Check cooldown
    if (this.lastAlertTimes.has(cooldownKey)) {
      const lastAlert = this.lastAlertTimes.get(cooldownKey);
      if (now - lastAlert < cooldownMs) {
        return; // Still in cooldown
      }
    }
    
    const alert = {
      timestamp: now,
      type: alertType,
      message,
      data,
      severity: this.getAlertSeverity(alertType)
    };
    
    this.addMetric('alerts', alert);
    this.lastAlertTimes.set(cooldownKey, now);
    
    // Log alert
    this.logAlert(alert);
    
    // Send webhook if configured
    if (this.options.enableWebhookAlerts && this.options.webhookUrl) {
      this.sendWebhookAlert(alert).catch(error => {
        this.logError(`Failed to send webhook alert: ${error.message}`);
      });
    }
  }

  /**
   * Get alert severity level
   * @param {string} alertType - Alert type
   * @returns {string} - Severity level
   */
  getAlertSeverity(alertType) {
    const severityMap = {
      low_hit_rate: 'warning',
      high_memory_usage: 'warning',
      slow_response_time: 'warning',
      high_block_rate: 'info',
      high_error_rate: 'error'
    };
    
    return severityMap[alertType] || 'info';
  }

  /**
   * Send webhook alert
   * @param {Object} alert - Alert object
   */
  async sendWebhookAlert(alert) {
    const payload = {
      timestamp: new Date(alert.timestamp).toISOString(),
      service: 'rate-limiter',
      alert_type: alert.type,
      severity: alert.severity,
      message: alert.message,
      data: alert.data
    };
    
    const response = await fetch(this.options.webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      throw new Error(`Webhook failed with status ${response.status}`);
    }
  }

  /**
   * Get recent requests
   * @param {number} timeWindowMs - Time window in milliseconds
   * @returns {Array} - Recent requests
   */
  getRecentRequests(timeWindowMs) {
    const cutoff = Date.now() - timeWindowMs;
    return this.metrics.requests.filter(r => r.timestamp > cutoff);
  }

  /**
   * Get top blocked keys from recent blocks
   * @param {Array} blocks - Block metrics
   * @returns {Array} - Top blocked keys with counts
   */
  getTopBlockedKeys(blocks) {
    const keyCounts = {};
    blocks.forEach(block => {
      keyCounts[block.key] = (keyCounts[block.key] || 0) + 1;
    });
    
    return Object.entries(keyCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([key, count]) => ({ key, count }));
  }

  /**
   * Get comprehensive performance report
   * @returns {Object} - Performance report
   */
  getPerformanceReport() {
    const now = Date.now();
    const uptimeMs = now - this.performanceCounters.startTime;
    const recentRequests = this.getRecentRequests(60 * 60 * 1000); // Last hour
    
    const allowed = recentRequests.filter(r => r.allowed).length;
    const blocked = recentRequests.length - allowed;
    
    const recentTimes = this.metrics.responseTimes
      .filter(rt => rt.timestamp > now - 60 * 60 * 1000)
      .map(rt => rt.responseTime);
    
    const recentMemory = this.metrics.memoryUsage.slice(-1)[0];
    const recentAlerts = this.metrics.alerts.filter(a => a.timestamp > now - 24 * 60 * 60 * 1000);
    
    return {
      uptime: {
        ms: uptimeMs,
        formatted: this.formatUptime(uptimeMs)
      },
      overall: {
        totalRequests: this.performanceCounters.totalRequests,
        totalBlocks: this.performanceCounters.totalBlocks,
        totalErrors: this.performanceCounters.totalErrors,
        overallHitRate: this.performanceCounters.totalRequests > 0 
          ? ((this.performanceCounters.totalRequests - this.performanceCounters.totalBlocks) / this.performanceCounters.totalRequests * 100).toFixed(2)
          : '0.00'
      },
      lastHour: {
        totalRequests: recentRequests.length,
        allowedRequests: allowed,
        blockedRequests: blocked,
        hitRate: recentRequests.length > 0 ? (allowed / recentRequests.length * 100).toFixed(2) : '0.00'
      },
      performance: {
        avgResponseTime: recentTimes.length > 0 
          ? (recentTimes.reduce((sum, time) => sum + time, 0) / recentTimes.length).toFixed(2)
          : '0.00',
        minResponseTime: this.performanceCounters.minResponseTime === Infinity ? 0 : this.performanceCounters.minResponseTime,
        maxResponseTime: this.performanceCounters.maxResponseTime,
        recentSamples: recentTimes.length
      },
      memory: recentMemory ? {
        keyCount: recentMemory.keyCount,
        totalTimestamps: recentMemory.totalTimestamps,
        estimatedMemoryMB: recentMemory.estimatedMemoryMB.toFixed(2)
      } : null,
      alerts: {
        last24Hours: recentAlerts.length,
        byType: recentAlerts.reduce((acc, alert) => {
          acc[alert.type] = (acc[alert.type] || 0) + 1;
          return acc;
        }, {}),
        recent: recentAlerts.slice(-5).map(a => ({
          type: a.type,
          message: a.message,
          timestamp: new Date(a.timestamp).toISOString()
        }))
      }
    };
  }

  /**
   * Format uptime duration
   * @param {number} ms - Milliseconds
   * @returns {string} - Formatted uptime
   */
  formatUptime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
    if (hours > 0) return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  /**
   * Log methods with different levels
   */
  logDebug(message) {
    if (this.options.enableConsoleLogging) {
      console.debug(`[RateLimit Monitor] ${message}`);
    }
  }

  logInfo(message) {
    if (this.options.enableConsoleLogging) {
      console.info(`[RateLimit Monitor] ${message}`);
    }
  }

  logWarning(message) {
    if (this.options.enableConsoleLogging) {
      console.warn(`[RateLimit Monitor] ${message}`);
    }
  }

  logError(message) {
    if (this.options.enableConsoleLogging) {
      console.error(`[RateLimit Monitor] ${message}`);
    }
  }

  logAlert(alert) {
    const emoji = alert.severity === 'error' ? '🚨' : alert.severity === 'warning' ? '⚠️' : 'ℹ️';
    this.logInfo(`${emoji} ALERT [${alert.type}]: ${alert.message}`);
  }

  /**
   * Destroy monitor and clean up resources
   */
  destroy() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    
    if (this.alertTimer) {
      clearInterval(this.alertTimer);
      this.alertTimer = null;
    }
    
    // Clear all metrics
    for (const metricType in this.metrics) {
      this.metrics[metricType] = [];
    }
    
    this.logInfo('Rate limit monitor destroyed');
  }
}

// Global monitor instance for easy access
export const rateLimitMonitor = new RateLimitMonitor({
  enableConsoleLogging: process.env.NODE_ENV !== 'production',
  enableWebhookAlerts: process.env.RATE_LIMIT_WEBHOOK_URL ? true : false,
  webhookUrl: process.env.RATE_LIMIT_WEBHOOK_URL
});

export default RateLimitMonitor;