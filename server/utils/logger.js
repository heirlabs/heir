// Simple logger utility for production-ready logging
// In production, logs should go to a logging service like Winston or Pino
//
// Log Levels (set via LOG_LEVEL env var):
//   ERROR (0) - Critical failures only
//   WARN (1)  - Warnings + errors (production default)
//   INFO (2)  - General info + warnings + errors
//   DEBUG (3) - Everything (development default)
//
// Railway has a 500 logs/sec limit - use warnThrottled() for high-frequency warnings

const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

const LOG_LEVEL = process.env.LOG_LEVEL ? 
  LOG_LEVELS[process.env.LOG_LEVEL.toUpperCase()] : 
  (process.env.NODE_ENV === 'production' ? LOG_LEVELS.WARN : LOG_LEVELS.DEBUG);

// Throttle cache for high-frequency warnings (key -> last log time)
const throttleCache = new Map();
const THROTTLE_INTERVAL_MS = 60000; // 1 minute default

class Logger {
  constructor(context = 'App') {
    this.context = context;
  }

  _shouldLog(level) {
    return LOG_LEVELS[level] <= LOG_LEVEL;
  }

  // Check if a throttled message should be logged
  _shouldLogThrottled(key, intervalMs = THROTTLE_INTERVAL_MS) {
    const now = Date.now();
    const lastLog = throttleCache.get(key);
    if (!lastLog || (now - lastLog) >= intervalMs) {
      throttleCache.set(key, now);
      return true;
    }
    return false;
  }

  _format(level, message, data) {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level}] [${this.context}]`;
    
    if (data) {
      return `${prefix} ${message} ${JSON.stringify(data)}`;
    }
    return `${prefix} ${message}`;
  }

  error(message, error) {
    if (this._shouldLog('ERROR')) {
      console.error(this._format('ERROR', message, error?.stack || error));
    }
  }

  warn(message, data) {
    if (this._shouldLog('WARN')) {
      console.warn(this._format('WARN', message, data));
    }
  }

  // Throttled warning - logs at most once per interval for the same message
  // Use for high-frequency warnings (e.g., rate limits, repeated failures)
  warnThrottled(message, data, intervalMs = THROTTLE_INTERVAL_MS) {
    if (this._shouldLog('WARN')) {
      const key = `${this.context}:${message}`;
      if (this._shouldLogThrottled(key, intervalMs)) {
        console.warn(this._format('WARN', message, data));
      }
    }
  }

  info(message, data) {
    if (this._shouldLog('INFO')) {
      console.log(this._format('INFO', message, data));
    }
  }

  debug(message, data) {
    if (this._shouldLog('DEBUG')) {
      console.log(this._format('DEBUG', message, data));
    }
  }

  // For critical startup messages that should always show
  startup(message) {
    console.log(`[STARTUP] [${this.context}] ${message}`);
  }
}

// Factory function to create loggers with context
export const createLogger = (context) => new Logger(context);

// Default logger
export default new Logger();