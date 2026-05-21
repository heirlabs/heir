/**
 * Production-ready logging and alerting system
 * Provides structured logging, error tracking, and alerting capabilities
 */

class Logger {
  constructor(options = {}) {
    this.options = {
      level: options.level || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
      enableConsole: options.enableConsole !== false,
      enableFileLogging: options.enableFileLogging || false,
      enableRemoteLogging: options.enableRemoteLogging || false,
      remoteEndpoint: options.remoteEndpoint || process.env.LOG_ENDPOINT,
      service: options.service || 'heir-frontend',
      environment: options.environment || process.env.NODE_ENV || 'development',
      maxBufferSize: options.maxBufferSize || 1000,
      flushInterval: options.flushInterval || 30000, // 30 seconds
      enableAlerts: options.enableAlerts !== false,
      alertThresholds: {
        errorCount: options.alertThresholds?.errorCount || 10, // 10 errors in 5 minutes
        errorRate: options.alertThresholds?.errorRate || 0.05, // 5% error rate
        ...options.alertThresholds
      },
      ...options
    };

    // Log levels with priority
    this.levels = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3,
      fatal: 4
    };

    this.currentLevel = this.levels[this.options.level] ?? this.levels.info;

    // Log buffer for batching
    this.logBuffer = [];
    this.errorBuffer = [];
    this.lastFlush = Date.now();

    // Error tracking for alerting
    this.errorCounts = new Map();
    this.totalRequests = 0;
    this.totalErrors = 0;

    // Context storage
    this.context = {
      sessionId: this.generateSessionId(),
      userId: null,
      requestId: null,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
      url: typeof window !== 'undefined' ? window.location.href : null,
      timestamp: new Date().toISOString()
    };

    // Start background processes
    this.startPeriodicFlush();
    this.startErrorTracking();
  }

  /**
   * Generate unique session ID
   */
  generateSessionId() {
    return 'sess_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  /**
   * Set user context for logging
   */
  setContext(newContext) {
    this.context = {
      ...this.context,
      ...newContext,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Core logging method
   */
  log(level, message, data = {}, error = null) {
    if (this.levels[level] < this.currentLevel) {
      return; // Skip logs below current level
    }

    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      service: this.options.service,
      environment: this.options.environment,
      context: { ...this.context },
      data: this.sanitizeData(data),
      error: error ? this.serializeError(error) : null,
      id: this.generateLogId()
    };

    // Add to buffer
    this.addToBuffer(logEntry);

    // Console logging
    if (this.options.enableConsole) {
      this.logToConsole(logEntry);
    }

    // Track errors for alerting
    if (level === 'error' || level === 'fatal') {
      this.trackError(logEntry);
    }

    // Immediate flush for fatal errors
    if (level === 'fatal') {
      this.flush();
    }
  }

  /**
   * Debug level logging
   */
  debug(message, data = {}) {
    this.log('debug', message, data);
  }

  /**
   * Info level logging
   */
  info(message, data = {}) {
    this.log('info', message, data);
  }

  /**
   * Warning level logging
   */
  warn(message, data = {}) {
    this.log('warn', message, data);
  }

  /**
   * Error level logging
   */
  error(message, error = null, data = {}) {
    this.log('error', message, data, error);
  }

  /**
   * Fatal error logging
   */
  fatal(message, error = null, data = {}) {
    this.log('fatal', message, data, error);
  }

  /**
   * Log API requests and responses
   */
  logApiCall(method, url, statusCode, duration, error = null) {
    this.totalRequests++;
    
    const isError = statusCode >= 400 || error;
    if (isError) {
      this.totalErrors++;
    }

    const level = isError ? 'error' : statusCode >= 300 ? 'warn' : 'info';
    
    this.log(level, `API ${method} ${url}`, {
      method,
      url,
      statusCode,
      duration,
      requestId: this.context.requestId
    }, error);

    // Check for alert conditions
    this.checkApiErrorAlerts();
  }

  /**
   * Log performance metrics
   */
  logPerformance(metric, value, unit = 'ms', data = {}) {
    this.log('info', `Performance: ${metric}`, {
      metric,
      value,
      unit,
      ...data
    });
  }

  /**
   * Log security events
   */
  logSecurity(event, severity = 'warn', data = {}) {
    this.log(severity, `Security: ${event}`, {
      securityEvent: event,
      severity,
      ...data
    });

    // Security events are always alerted
    if (this.options.enableAlerts) {
      this.sendAlert('security', `Security event: ${event}`, {
        event,
        severity,
        context: this.context,
        data
      });
    }
  }

  /**
   * Log user actions
   */
  logUserAction(action, data = {}) {
    this.log('info', `User action: ${action}`, {
      userAction: action,
      userId: this.context.userId,
      sessionId: this.context.sessionId,
      ...data
    });
  }

  /**
   * Add log entry to buffer
   */
  addToBuffer(logEntry) {
    this.logBuffer.push(logEntry);

    if (logEntry.level === 'error' || logEntry.level === 'fatal') {
      this.errorBuffer.push(logEntry);
    }

    // Trim buffers if too large
    if (this.logBuffer.length > this.options.maxBufferSize) {
      this.logBuffer = this.logBuffer.slice(-this.options.maxBufferSize);
    }

    if (this.errorBuffer.length > 100) {
      this.errorBuffer = this.errorBuffer.slice(-100);
    }
  }

  /**
   * Log to console with proper formatting
   */
  logToConsole(logEntry) {
    const emoji = {
      debug: '🔍',
      info: 'ℹ️',
      warn: '⚠️',
      error: '❌',
      fatal: '💀'
    };

    const prefix = `${emoji[logEntry.level] || ''} [${logEntry.level.toUpperCase()}] ${logEntry.timestamp}`;
    const args = [
      `${prefix} ${logEntry.message}`,
      logEntry.data && Object.keys(logEntry.data).length > 0 ? logEntry.data : '',
      logEntry.error ? logEntry.error : ''
    ].filter(Boolean);

    switch (logEntry.level) {
      case 'debug':
        console.debug(...args);
        break;
      case 'info':
        console.info(...args);
        break;
      case 'warn':
        console.warn(...args);
        break;
      case 'error':
      case 'fatal':
        console.error(...args);
        break;
    }
  }

  /**
   * Track errors for alerting
   */
  trackError(logEntry) {
    const now = Date.now();
    const fiveMinutesAgo = now - 5 * 60 * 1000;

    // Clean old error counts
    for (const [timestamp] of this.errorCounts) {
      if (timestamp < fiveMinutesAgo) {
        this.errorCounts.delete(timestamp);
      }
    }

    // Add current error
    this.errorCounts.set(now, logEntry);

    // Check alert thresholds
    this.checkErrorAlerts();
  }

  /**
   * Check error alert conditions
   */
  checkErrorAlerts() {
    const errorCount = this.errorCounts.size;
    
    // Check error count threshold
    if (errorCount >= this.options.alertThresholds.errorCount) {
      this.sendAlert('high_error_count', `${errorCount} errors in last 5 minutes`, {
        errorCount,
        threshold: this.options.alertThresholds.errorCount,
        recentErrors: Array.from(this.errorCounts.values()).slice(-3)
      });
    }
  }

  /**
   * Check API error rate alerts
   */
  checkApiErrorAlerts() {
    if (this.totalRequests < 10) return; // Not enough data

    const errorRate = this.totalErrors / this.totalRequests;
    
    if (errorRate >= this.options.alertThresholds.errorRate) {
      this.sendAlert('high_error_rate', `API error rate: ${(errorRate * 100).toFixed(2)}%`, {
        errorRate,
        totalRequests: this.totalRequests,
        totalErrors: this.totalErrors,
        threshold: this.options.alertThresholds.errorRate * 100
      });
    }
  }

  /**
   * Send alert notification
   */
  sendAlert(type, message, data = {}) {
    const alert = {
      timestamp: new Date().toISOString(),
      type,
      message,
      service: this.options.service,
      environment: this.options.environment,
      data,
      context: { ...this.context }
    };

    // Log the alert
    this.log('error', `ALERT: ${message}`, { alertType: type, ...data });

    // Send to remote endpoint if configured
    if (this.options.enableRemoteLogging && this.options.remoteEndpoint) {
      this.sendToRemote([alert]).catch(error => {
        console.error('Failed to send alert:', error);
      });
    }
  }

  /**
   * Sanitize data for logging (remove sensitive info)
   */
  sanitizeData(data) {
    if (!data || typeof data !== 'object') return data;

    // Handle circular references with a WeakSet
    const seen = new WeakSet();
    
    const sanitizeRecursive = (obj) => {
      if (obj === null || typeof obj !== 'object') return obj;
      
      // Prevent circular references
      if (seen.has(obj)) {
        return '[Circular Reference]';
      }
      seen.add(obj);

      const sensitive = [
        'password', 'token', 'secret', 'key', 'auth', 'authorization',
        'privateKey', 'mnemonic', 'seed', 'credit card', 'ssn'
      ];

      const sanitized = {};
      
      for (const [key, value] of Object.entries(obj)) {
        const lowerKey = key.toLowerCase();
        const isSensitive = sensitive.some(s => lowerKey.includes(s));
        
        if (isSensitive) {
          sanitized[key] = '[REDACTED]';
        } else if (typeof value === 'object' && value !== null) {
          sanitized[key] = sanitizeRecursive(value);
        } else {
          sanitized[key] = value;
        }
      }
      
      return sanitized;
    };

    return sanitizeRecursive(data);
  }

  /**
   * Serialize error object
   */
  serializeError(error) {
    if (!error) return null;

    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      code: error.code,
      statusCode: error.statusCode || error.status,
      cause: error.cause ? this.serializeError(error.cause) : null
    };
  }

  /**
   * Generate unique log ID
   */
  generateLogId() {
    return 'log_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  /**
   * Start periodic buffer flushing
   */
  startPeriodicFlush() {
    this.flushTimer = setInterval(() => {
      const now = Date.now();
      const timeSinceFlush = now - this.lastFlush;
      
      // Flush if buffer has logs or it's been a while
      if (this.logBuffer.length > 0 || timeSinceFlush > this.options.flushInterval) {
        this.flush();
      }
    }, this.options.flushInterval);

    // Don't keep process alive
    if (this.flushTimer.unref) {
      this.flushTimer.unref();
    }
  }

  /**
   * Start error tracking cleanup
   */
  startErrorTracking() {
    this.errorTrackingTimer = setInterval(() => {
      const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
      
      for (const [timestamp] of this.errorCounts) {
        if (timestamp < fiveMinutesAgo) {
          this.errorCounts.delete(timestamp);
        }
      }

      // Reset API counters every hour
      const oneHourAgo = Date.now() - 60 * 60 * 1000;
      if (Date.now() - this.lastFlush > oneHourAgo) {
        this.totalRequests = Math.floor(this.totalRequests * 0.1); // Keep 10% for gradual decay
        this.totalErrors = Math.floor(this.totalErrors * 0.1);
      }
    }, 5 * 60 * 1000); // Every 5 minutes

    if (this.errorTrackingTimer.unref) {
      this.errorTrackingTimer.unref();
    }
  }

  /**
   * Flush log buffer to remote endpoint
   */
  async flush() {
    if (this.logBuffer.length === 0) return;

    const logsToFlush = [...this.logBuffer];
    this.logBuffer = [];
    this.lastFlush = Date.now();

    // Send to remote if configured
    if (this.options.enableRemoteLogging && this.options.remoteEndpoint) {
      try {
        await this.sendToRemote(logsToFlush);
      } catch (error) {
        console.error('Failed to send logs to remote:', error);
        // Put logs back in buffer for retry
        this.logBuffer.unshift(...logsToFlush.slice(-100)); // Keep last 100
      }
    }
  }

  /**
   * Send logs to remote endpoint
   */
  async sendToRemote(logs) {
    const payload = {
      service: this.options.service,
      environment: this.options.environment,
      logs
    };

    const response = await fetch(this.options.remoteEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': `${this.options.service}/${this.options.environment}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Remote logging failed: ${response.status} ${response.statusText}`);
    }
  }

  /**
   * Get logger statistics
   */
  getStats() {
    return {
      totalLogs: this.logBuffer.length,
      totalErrors: this.errorBuffer.length,
      recentErrorCount: this.errorCounts.size,
      apiStats: {
        totalRequests: this.totalRequests,
        totalErrors: this.totalErrors,
        errorRate: this.totalRequests > 0 
          ? ((this.totalErrors / this.totalRequests) * 100).toFixed(2) + '%'
          : '0%'
      },
      context: this.context,
      config: {
        level: this.options.level,
        service: this.options.service,
        environment: this.options.environment
      }
    };
  }

  /**
   * Create child logger with additional context
   */
  child(additionalContext) {
    const childLogger = new Logger(this.options);
    childLogger.context = {
      ...this.context,
      ...additionalContext
    };
    return childLogger;
  }

  /**
   * Cleanup resources
   */
  destroy() {
    // Flush any remaining logs
    this.flush();

    // Clear timers
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }

    if (this.errorTrackingTimer) {
      clearInterval(this.errorTrackingTimer);
      this.errorTrackingTimer = null;
    }

    // Clear buffers
    this.logBuffer = [];
    this.errorBuffer = [];
    this.errorCounts.clear();
  }
}

// Global logger instance
export const logger = new Logger({
  service: 'heir-frontend',
  environment: process.env.NODE_ENV || 'development',
  enableRemoteLogging: !!process.env.LOG_ENDPOINT,
  remoteEndpoint: process.env.LOG_ENDPOINT,
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug')
});

// Error boundary helper
export const logError = (error, context = {}) => {
  logger.error('Unhandled error', error, context);
};

// API call logging helper
export const logApiCall = (method, url, statusCode, duration, error = null) => {
  logger.logApiCall(method, url, statusCode, duration, error);
};

// Performance logging helper
export const logPerformance = (metric, value, unit = 'ms') => {
  logger.logPerformance(metric, value, unit);
};

// User action logging helper
export const logUserAction = (action, data = {}) => {
  logger.logUserAction(action, data);
};

// Security event logging helper
export const logSecurity = (event, severity = 'warn', data = {}) => {
  logger.logSecurity(event, severity, data);
};

export default Logger;