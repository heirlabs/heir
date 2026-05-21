/**
 * Production-Ready Logging Service
 * Provides environment-aware logging with proper security
 */

// Log levels
const LogLevel = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
  TRACE: 4
};

// Environment configuration
const isProduction = process.env.NODE_ENV === 'production';
const isDevelopment = process.env.NODE_ENV === 'development';
const isTest = process.env.NODE_ENV === 'test';

// Get configured log level from environment
const getLogLevel = () => {
  if (isProduction) return LogLevel.ERROR;
  if (isTest) return LogLevel.WARN;
  
  const envLevel = process.env.VITE_LOG_LEVEL?.toUpperCase();
  if (envLevel && LogLevel[envLevel] !== undefined) {
    return LogLevel[envLevel];
  }
  
  return LogLevel.DEBUG;
};

// Sensitive patterns to redact
const SENSITIVE_PATTERNS = [
  // API Keys
  /api[_-]?key["\s]*[:=]\s*["']?([^"'\s]+)/gi,
  /sk_[a-zA-Z0-9]+/g,
  /pk_[a-zA-Z0-9]+/g,
  
  // Tokens
  /bearer\s+[a-zA-Z0-9\-._~+\/]+=*/gi,
  /token["\s]*[:=]\s*["']?([^"'\s]+)/gi,
  
  // Passwords
  /password["\s]*[:=]\s*["']?([^"'\s]+)/gi,
  /pass["\s]*[:=]\s*["']?([^"'\s]+)/gi,
  /pwd["\s]*[:=]\s*["']?([^"'\s]+)/gi,
  
  // Email addresses (in production)
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  
  // Wallet addresses and private keys
  /0x[a-fA-F0-9]{40}/g,
  /0x[a-fA-F0-9]{64}/g,
  
  // Credit card numbers
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  
  // Social Security Numbers
  /\b\d{3}-\d{2}-\d{4}\b/g,
  
  // URLs with credentials
  /https?:\/\/[^:]+:[^@]+@[^\s]+/g
];

/**
 * Logger Class
 */
class Logger {
  constructor(name = 'app') {
    this.name = name;
    this.level = getLogLevel();
    this.history = [];
    this.maxHistory = 100;
  }

  /**
   * Redact sensitive information from logs
   */
  redactSensitive(data) {
    if (!isProduction) return data;
    
    let stringData = typeof data === 'object' 
      ? JSON.stringify(data, null, 2)
      : String(data);
    
    SENSITIVE_PATTERNS.forEach(pattern => {
      stringData = stringData.replace(pattern, '[REDACTED]');
    });
    
    return typeof data === 'object' 
      ? JSON.parse(stringData)
      : stringData;
  }

  /**
   * Format log message
   */
  formatMessage(level, message, data) {
    const timestamp = new Date().toISOString();
    const levelName = Object.keys(LogLevel).find(key => LogLevel[key] === level);
    
    return {
      timestamp,
      level: levelName,
      logger: this.name,
      message,
      data: data ? this.redactSensitive(data) : undefined
    };
  }

  /**
   * Add to history
   */
  addToHistory(logEntry) {
    this.history.push(logEntry);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }

  /**
   * Send to monitoring service
   */
  sendToMonitoring(logEntry) {
    if (!isProduction) return;
    
    // Send critical logs to monitoring service
    if (logEntry.level === 'ERROR' || logEntry.level === 'WARN') {
      if (window.Sentry) {
        window.Sentry.captureMessage(logEntry.message, {
          level: logEntry.level.toLowerCase(),
          extra: logEntry.data
        });
      }
      
      // Also send to analytics
      if (window.analytics) {
        window.analytics.track('log_entry', {
          level: logEntry.level,
          logger: logEntry.logger,
          message: logEntry.message
        });
      }
    }
  }

  /**
   * Core logging method
   */
  log(level, message, data) {
    if (level > this.level) return;
    
    const logEntry = this.formatMessage(level, message, data);
    this.addToHistory(logEntry);
    
    // Console output (development only)
    if (!isProduction && !isTest) {
      const consoleMethod = level === LogLevel.ERROR ? 'error'
        : level === LogLevel.WARN ? 'warn'
        : level === LogLevel.INFO ? 'info'
        : 'log';
      
      const style = level === LogLevel.ERROR ? 'color: red; font-weight: bold;'
        : level === LogLevel.WARN ? 'color: orange; font-weight: bold;'
        : level === LogLevel.INFO ? 'color: blue;'
        : 'color: gray;';
      
      console.group(`%c[${logEntry.level}] ${this.name}`, style);
      console[consoleMethod](message);
      if (data) console[consoleMethod](data);
      console.groupEnd();
    }
    
    // Send to monitoring
    this.sendToMonitoring(logEntry);
  }

  // Convenience methods
  error(message, data) {
    this.log(LogLevel.ERROR, message, data);
  }

  warn(message, data) {
    this.log(LogLevel.WARN, message, data);
  }

  info(message, data) {
    this.log(LogLevel.INFO, message, data);
  }

  debug(message, data) {
    this.log(LogLevel.DEBUG, message, data);
  }

  trace(message, data) {
    this.log(LogLevel.TRACE, message, data);
  }

  /**
   * Get log history
   */
  getHistory(level = null) {
    if (level === null) return [...this.history];
    
    const levelName = Object.keys(LogLevel).find(key => LogLevel[key] === level);
    return this.history.filter(entry => entry.level === levelName);
  }

  /**
   * Clear history
   */
  clearHistory() {
    this.history = [];
  }

  /**
   * Create child logger
   */
  child(name) {
    return new Logger(`${this.name}:${name}`);
  }
}

/**
 * Logger Factory
 */
class LoggerFactory {
  constructor() {
    this.loggers = new Map();
    this.defaultLogger = new Logger();
  }

  /**
   * Get or create logger
   */
  getLogger(name = 'default') {
    if (!this.loggers.has(name)) {
      this.loggers.set(name, new Logger(name));
    }
    return this.loggers.get(name);
  }

  /**
   * Set global log level
   */
  setLogLevel(level) {
    const logLevel = typeof level === 'string' ? LogLevel[level.toUpperCase()] : level;
    
    this.loggers.forEach(logger => {
      logger.level = logLevel;
    });
    
    this.defaultLogger.level = logLevel;
  }

  /**
   * Get all logger history
   */
  getAllHistory() {
    const allHistory = [];
    
    this.loggers.forEach((logger, name) => {
      logger.history.forEach(entry => {
        allHistory.push({ ...entry, logger: name });
      });
    });
    
    return allHistory.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  }

  /**
   * Export logs for debugging
   */
  exportLogs() {
    const logs = this.getAllHistory();
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `heir-logs-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

// Create singleton factory
const loggerFactory = new LoggerFactory();

// Export default logger and factory
export default loggerFactory.defaultLogger;
export { Logger, LoggerFactory, LogLevel, loggerFactory };

// Convenience function to get logger
export function getLogger(name) {
  return loggerFactory.getLogger(name);
}

// Global error handler integration
if (typeof window !== 'undefined' && !isTest) {
  const globalLogger = loggerFactory.getLogger('global');
  
  window.addEventListener('error', (event) => {
    globalLogger.error('Uncaught error', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      stack: event.error?.stack
    });
  });
  
  window.addEventListener('unhandledrejection', (event) => {
    globalLogger.error('Unhandled promise rejection', {
      reason: event.reason,
      promise: event.promise
    });
  });
}