/**
 * Unit tests for Logger system
 * Tests logging, error tracking, alerting, and security features
 */

import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import Logger, { logger, logError, logApiCall, logPerformance, logUserAction, logSecurity } from '../utils/logger.js';

// Mock fetch for remote logging tests
global.fetch = vi.fn();

describe('Logger', () => {
  let testLogger;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'debug').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    testLogger = new Logger({
      level: 'debug',
      enableConsole: false,
      enableRemoteLogging: false,
      enableAlerts: false,
      flushInterval: 1000
    });
  });

  afterEach(() => {
    testLogger.destroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
    fetch.mockClear();
  });

  describe('Basic Logging', () => {
    test('should log debug messages', () => {
      testLogger.debug('Test debug message', { test: true });
      
      expect(testLogger.logBuffer).toHaveLength(1);
      expect(testLogger.logBuffer[0]).toMatchObject({
        level: 'debug',
        message: 'Test debug message',
        data: { test: true }
      });
    });

    test('should log info messages', () => {
      testLogger.info('Test info message');
      
      expect(testLogger.logBuffer).toHaveLength(1);
      expect(testLogger.logBuffer[0].level).toBe('info');
    });

    test('should log warnings', () => {
      testLogger.warn('Test warning message');
      
      expect(testLogger.logBuffer).toHaveLength(1);
      expect(testLogger.logBuffer[0].level).toBe('warn');
    });

    test('should log errors with error objects', () => {
      const error = new Error('Test error');
      testLogger.error('Test error message', error, { context: 'test' });
      
      expect(testLogger.logBuffer).toHaveLength(1);
      expect(testLogger.errorBuffer).toHaveLength(1);
      
      const logEntry = testLogger.logBuffer[0];
      expect(logEntry.level).toBe('error');
      expect(logEntry.message).toBe('Test error message');
      expect(logEntry.error).toMatchObject({
        name: 'Error',
        message: 'Test error',
        stack: expect.any(String)
      });
    });

    test('should log fatal errors', () => {
      const error = new Error('Fatal error');
      testLogger.fatal('Fatal error occurred', error);
      
      // Fatal calls flush() which clears logBuffer, but errorBuffer persists
      expect(testLogger.errorBuffer).toHaveLength(1);
      expect(testLogger.errorBuffer[0].level).toBe('fatal');
      expect(testLogger.errorBuffer[0].message).toBe('Fatal error occurred');
    });

    test('should respect log levels', () => {
      const infoLogger = new Logger({ 
        level: 'info', 
        enableConsole: false,
        enableRemoteLogging: false 
      });
      
      infoLogger.debug('Should not log');
      infoLogger.info('Should log');
      
      expect(infoLogger.logBuffer).toHaveLength(1);
      expect(infoLogger.logBuffer[0].level).toBe('info');
      
      infoLogger.destroy();
    });
  });

  describe('Data Sanitization', () => {
    test('should redact sensitive data', () => {
      const sensitiveData = {
        username: 'testuser',
        password: 'secret123',
        token: 'abc123',
        privateKey: '0x123...',
        normalField: 'normal value',
        nested: {
          secret: 'hidden',
          safe: 'visible'
        }
      };

      testLogger.info('Test message', sensitiveData);
      
      const loggedData = testLogger.logBuffer[0].data;
      expect(loggedData.password).toBe('[REDACTED]');
      expect(loggedData.token).toBe('[REDACTED]');
      expect(loggedData.privateKey).toBe('[REDACTED]');
      expect(loggedData.username).toBe('testuser');
      expect(loggedData.normalField).toBe('normal value');
      expect(loggedData.nested.secret).toBe('[REDACTED]');
      expect(loggedData.nested.safe).toBe('visible');
    });

    test('should handle non-object data', () => {
      testLogger.info('String data', 'just a string');
      testLogger.info('Number data', 42);
      testLogger.info('Boolean data', true);
      testLogger.info('Null data', null);
      
      expect(testLogger.logBuffer[0].data).toBe('just a string');
      expect(testLogger.logBuffer[1].data).toBe(42);
      expect(testLogger.logBuffer[2].data).toBe(true);
      expect(testLogger.logBuffer[3].data).toBe(null);
    });
  });

  describe('Context Management', () => {
    test('should include context in log entries', () => {
      testLogger.setContext({ userId: 'user123', requestId: 'req456' });
      testLogger.info('Test message');
      
      expect(testLogger.logBuffer[0].context).toMatchObject({
        userId: 'user123',
        requestId: 'req456'
      });
    });

    test('should create child logger with additional context', () => {
      testLogger.setContext({ userId: 'user123' });
      const childLogger = testLogger.child({ requestId: 'req456' });
      
      childLogger.info('Child log message');
      
      expect(childLogger.logBuffer[0].context).toMatchObject({
        userId: 'user123',
        requestId: 'req456'
      });
      
      childLogger.destroy();
    });

    test('should generate unique session IDs', () => {
      const id1 = testLogger.generateSessionId();
      const id2 = testLogger.generateSessionId();
      
      expect(id1).toMatch(/^sess_/);
      expect(id2).toMatch(/^sess_/);
      expect(id1).not.toBe(id2);
    });
  });

  describe('Specialized Logging Methods', () => {
    test('should log API calls', () => {
      testLogger.logApiCall('GET', '/api/test', 200, 150);
      
      expect(testLogger.logBuffer).toHaveLength(1);
      expect(testLogger.logBuffer[0]).toMatchObject({
        level: 'info',
        message: 'API GET /api/test',
        data: {
          method: 'GET',
          url: '/api/test',
          statusCode: 200,
          duration: 150
        }
      });
      
      expect(testLogger.totalRequests).toBe(1);
      expect(testLogger.totalErrors).toBe(0);
    });

    test('should log API errors', () => {
      const error = new Error('API error');
      testLogger.logApiCall('POST', '/api/test', 500, 300, error);
      
      expect(testLogger.logBuffer[0].level).toBe('error');
      expect(testLogger.totalRequests).toBe(1);
      expect(testLogger.totalErrors).toBe(1);
    });

    test('should log performance metrics', () => {
      testLogger.logPerformance('page_load', 1500, 'ms', { page: 'home' });
      
      expect(testLogger.logBuffer[0]).toMatchObject({
        level: 'info',
        message: 'Performance: page_load',
        data: {
          metric: 'page_load',
          value: 1500,
          unit: 'ms',
          page: 'home'
        }
      });
    });

    test('should log user actions', () => {
      testLogger.setContext({ userId: 'user123' });
      testLogger.logUserAction('button_click', { buttonId: 'submit' });
      
      expect(testLogger.logBuffer[0]).toMatchObject({
        level: 'info',
        message: 'User action: button_click',
        data: {
          userAction: 'button_click',
          userId: 'user123',
          buttonId: 'submit'
        }
      });
    });

    test('should log security events', () => {
      const securityLogger = new Logger({
        level: 'debug',
        enableConsole: false,
        enableRemoteLogging: false,
        enableAlerts: true
      });
      
      // Mock the sendAlert method to prevent actual alerts
      securityLogger.sendAlert = vi.fn();
      
      securityLogger.logSecurity('failed_login', 'warn', { ip: '1.2.3.4' });
      
      expect(securityLogger.logBuffer[0]).toMatchObject({
        level: 'warn',
        message: 'Security: failed_login',
        data: {
          securityEvent: 'failed_login',
          severity: 'warn',
          ip: '1.2.3.4'
        }
      });
      
      expect(securityLogger.sendAlert).toHaveBeenCalledWith(
        'security',
        'Security event: failed_login',
        expect.any(Object)
      );
      
      securityLogger.destroy();
    });
  });

  describe('Error Tracking and Alerts', () => {
    let alertLogger;

    beforeEach(() => {
      alertLogger = new Logger({
        level: 'debug',
        enableConsole: false,
        enableRemoteLogging: false,
        enableAlerts: true,
        alertThresholds: {
          errorCount: 3,
          errorRate: 0.5
        }
      });
      alertLogger.sendAlert = vi.fn();
    });

    afterEach(() => {
      alertLogger.destroy();
    });

    test('should track errors for alerting', () => {
      // Advance time between errors so they get different Date.now() keys
      alertLogger.error('Error 1');
      vi.advanceTimersByTime(1);
      alertLogger.error('Error 2');
      vi.advanceTimersByTime(1);
      alertLogger.error('Error 3');
      
      expect(alertLogger.errorCounts.size).toBe(3);
      expect(alertLogger.sendAlert).toHaveBeenCalledWith(
        'high_error_count',
        '3 errors in last 5 minutes',
        expect.objectContaining({
          errorCount: 3,
          threshold: 3
        })
      );
    });

    test('should clean up old error counts', () => {
      // Add old errors
      const oldTimestamp = Date.now() - 10 * 60 * 1000; // 10 minutes ago
      alertLogger.errorCounts.set(oldTimestamp, { test: 'old' });
      
      // Add new error to trigger cleanup
      alertLogger.error('New error');
      
      expect(alertLogger.errorCounts.has(oldTimestamp)).toBe(false);
      expect(alertLogger.errorCounts.size).toBe(1);
    });

    test('should alert on high API error rate', () => {
      // Simulate requests with high error rate
      alertLogger.totalRequests = 10;
      alertLogger.totalErrors = 6; // 60% error rate
      
      alertLogger.checkApiErrorAlerts();
      
      expect(alertLogger.sendAlert).toHaveBeenCalledWith(
        'high_error_rate',
        'API error rate: 60.00%',
        expect.objectContaining({
          errorRate: 0.6,
          totalRequests: 10,
          totalErrors: 6
        })
      );
    });
  });

  describe('Buffer Management', () => {
    test('should limit buffer size', () => {
      const limitedLogger = new Logger({
        maxBufferSize: 3,
        enableConsole: false,
        enableRemoteLogging: false
      });
      
      limitedLogger.info('Log 1');
      limitedLogger.info('Log 2');
      limitedLogger.info('Log 3');
      limitedLogger.info('Log 4');
      limitedLogger.info('Log 5');
      
      expect(limitedLogger.logBuffer).toHaveLength(3);
      expect(limitedLogger.logBuffer[0].message).toBe('Log 3');
      
      limitedLogger.destroy();
    });

    test('should flush buffer periodically', async () => {
      const flushLogger = new Logger({
        enableConsole: false,
        enableRemoteLogging: true,
        remoteEndpoint: 'https://test.com/logs',
        flushInterval: 100
      });
      
      fetch.mockResolvedValue({
        ok: true,
        status: 200
      });
      
      flushLogger.info('Test log');
      expect(flushLogger.logBuffer).toHaveLength(1);
      
      // Advance time to trigger one flush interval
      await vi.advanceTimersByTimeAsync(150);
      
      expect(fetch).toHaveBeenCalledWith(
        'https://test.com/logs',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          }),
          body: expect.stringContaining('Test log')
        })
      );
      
      flushLogger.destroy();
    });

    test('should handle flush failures gracefully', async () => {
      const flushLogger = new Logger({
        enableConsole: false,
        enableRemoteLogging: true,
        remoteEndpoint: 'https://test.com/logs'
      });
      
      fetch.mockRejectedValue(new Error('Network error'));
      
      flushLogger.info('Test log');
      
      // Should not throw when flush fails
      await expect(flushLogger.flush()).resolves.toBeUndefined();
      
      flushLogger.destroy();
    });
  });

  describe('Console Logging', () => {
    test('should format console output correctly', () => {
      const consoleLogger = new Logger({
        level: 'debug',
        enableConsole: true,
        enableRemoteLogging: false
      });
      
      consoleLogger.debug('Debug message', { test: true });
      consoleLogger.info('Info message');
      consoleLogger.warn('Warning message');
      consoleLogger.error('Error message');
      consoleLogger.fatal('Fatal message');
      
      // logToConsole uses .filter(Boolean) to remove falsy/empty args
      expect(console.debug).toHaveBeenCalledWith(
        expect.stringContaining('🔍 [DEBUG]'),
        { test: true }
      );
      expect(console.info).toHaveBeenCalledWith(
        expect.stringContaining('ℹ️ [INFO]')
      );
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('⚠️ [WARN]')
      );
      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining('❌ [ERROR]')
      );
      
      consoleLogger.destroy();
    });
  });

  describe('Statistics and Monitoring', () => {
    test('should provide logger statistics', () => {
      testLogger.info('Test log 1');
      testLogger.error('Test error');
      testLogger.totalRequests = 10;
      testLogger.totalErrors = 2;
      
      const stats = testLogger.getStats();
      
      expect(stats).toMatchObject({
        totalLogs: 2,
        totalErrors: 1,
        recentErrorCount: 1,
        apiStats: {
          totalRequests: 10,
          totalErrors: 2,
          errorRate: '20.00%'
        }
      });
    });
  });

  describe('Global Helper Functions', () => {
    test('should use global logError helper', () => {
      const error = new Error('Global error test');
      logError(error, { context: 'test' });
      
      // Should use global logger instance
      expect(logger.logBuffer.length).toBeGreaterThan(0);
    });

    test('should use global logApiCall helper', () => {
      logApiCall('GET', '/test', 200, 100);
      
      expect(logger.totalRequests).toBeGreaterThan(0);
    });

    test('should use global logPerformance helper', () => {
      const initialLength = logger.logBuffer.length;
      logPerformance('test_metric', 500);
      
      expect(logger.logBuffer.length).toBe(initialLength + 1);
    });

    test('should use global logUserAction helper', () => {
      const initialLength = logger.logBuffer.length;
      logUserAction('test_action', { test: true });
      
      expect(logger.logBuffer.length).toBe(initialLength + 1);
    });

    test('should use global logSecurity helper', () => {
      const initialLength = logger.logBuffer.length;
      logSecurity('test_security_event', 'warn', { test: true });
      
      // logSecurity adds 2 entries: the security log + sendAlert's internal log
      expect(logger.logBuffer.length).toBe(initialLength + 2);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('should handle circular references in data', () => {
      const circularObj = { name: 'test' };
      circularObj.self = circularObj;
      
      // Should not throw
      expect(() => testLogger.info('Circular test', circularObj)).not.toThrow();
    });

    test('should handle undefined and null values', () => {
      testLogger.info('Undefined test', undefined);
      testLogger.info('Null test', null);
      testLogger.error('Error with null', null, { context: 'test' });
      
      expect(testLogger.logBuffer).toHaveLength(3);
    });

    test('should handle missing error properties', () => {
      const minimalError = { message: 'Minimal error' };
      testLogger.error('Minimal error test', minimalError);
      
      const serializedError = testLogger.logBuffer[0].error;
      expect(serializedError.message).toBe('Minimal error');
      expect(serializedError.name).toBeUndefined();
    });

    test('should generate unique log IDs', () => {
      testLogger.info('Log 1');
      testLogger.info('Log 2');
      
      const id1 = testLogger.logBuffer[0].id;
      const id2 = testLogger.logBuffer[1].id;
      
      expect(id1).toMatch(/^log_/);
      expect(id2).toMatch(/^log_/);
      expect(id1).not.toBe(id2);
    });
  });

  describe('Cleanup and Resource Management', () => {
    test('should clean up resources on destroy', () => {
      const resourceLogger = new Logger({
        enableConsole: false,
        flushInterval: 1000
      });
      
      expect(resourceLogger.flushTimer).toBeDefined();
      expect(resourceLogger.errorTrackingTimer).toBeDefined();
      
      resourceLogger.destroy();
      
      expect(resourceLogger.flushTimer).toBeNull();
      expect(resourceLogger.errorTrackingTimer).toBeNull();
      expect(resourceLogger.logBuffer).toHaveLength(0);
      expect(resourceLogger.errorBuffer).toHaveLength(0);
    });

    test('should flush on fatal errors', async () => {
      const fatalLogger = new Logger({
        enableConsole: false,
        enableRemoteLogging: true,
        remoteEndpoint: 'https://test.com/logs'
      });
      
      fetch.mockResolvedValue({ ok: true, status: 200 });
      
      fatalLogger.fatal('Fatal error');
      
      // Should trigger immediate flush
      expect(fetch).toHaveBeenCalled();
      
      fatalLogger.destroy();
    });
  });
});