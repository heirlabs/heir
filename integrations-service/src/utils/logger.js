/**
 * Simple logger utility for the integrations service
 */

const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3
};

const currentLevel = LOG_LEVELS[process.env.LOG_LEVEL || 'info'];

export function createLogger(context) {
  const log = (level, message, data = {}) => {
    if (LOG_LEVELS[level] <= currentLevel) {
      const timestamp = new Date().toISOString();
      const logData = {
        timestamp,
        level,
        context,
        message,
        ...data
      };
      
      if (level === 'error') {
        console.error(JSON.stringify(logData));
      } else {
        console.log(JSON.stringify(logData));
      }
    }
  };

  return {
    error: (message, data) => log('error', message, data),
    warn: (message, data) => log('warn', message, data),
    info: (message, data) => log('info', message, data),
    debug: (message, data) => log('debug', message, data)
  };
}

export default { createLogger };
