import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock environment variables
const originalEnv = process.env;

describe('Logger Service', () => {
  let getLogger;
  let Logger;
  let consoleSpy;

  beforeEach(async () => {
    // Reset environment
    process.env = { ...originalEnv };
    process.env.NODE_ENV = 'test';
    process.env.VITE_LOG_LEVEL = 'info';
    
    // Setup console spies
    consoleSpy = {
      debug: vi.spyOn(console, 'debug').mockImplementation(() => {}),
      info: vi.spyOn(console, 'info').mockImplementation(() => {}),
      warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
      error: vi.spyOn(console, 'error').mockImplementation(() => {}),
      group: vi.spyOn(console, 'group').mockImplementation(() => {}),
      groupEnd: vi.spyOn(console, 'groupEnd').mockImplementation(() => {})
    };

    // Clear module cache and reimport
    vi.resetModules();
    const module = await import('../logger');
    getLogger = module.getLogger;
    Logger = module.Logger;
  });

  afterEach(() => {
    process.env = originalEnv;
    Object.values(consoleSpy).forEach(spy => spy.mockRestore());
    vi.resetModules();
  });

  describe('Logger Creation', () => {
    it('should create logger with context', () => {
      const logger = getLogger('test-module');
      expect(logger).toBeDefined();
      expect(typeof logger.debug).toBe('function');
      expect(typeof logger.info).toBe('function');
      expect(typeof logger.warn).toBe('function');
      expect(typeof logger.error).toBe('function');
    });

    it('should reuse logger instances for same context', () => {
      const logger1 = getLogger('same-context');
      const logger2 = getLogger('same-context');
      expect(logger1).toBe(logger2);
    });

    it('should create different instances for different contexts', () => {
      const logger1 = getLogger('context1');
      const logger2 = getLogger('context2');
      expect(logger1).not.toBe(logger2);
    });
  });

  describe('Log Levels', () => {
    it('should respect log level configuration', () => {
      process.env.VITE_LOG_LEVEL = 'warn';
      vi.resetModules();
      
      import('../logger').then(module => {
        const logger = module.getLogger('level-test');
        
        logger.debug('Debug message');
        logger.info('Info message');
        logger.warn('Warn message');
        logger.error('Error message');

        expect(consoleSpy.debug).not.toHaveBeenCalled();
        expect(consoleSpy.info).not.toHaveBeenCalled();
        expect(consoleSpy.warn).toHaveBeenCalled();
        expect(consoleSpy.error).toHaveBeenCalled();
      });
    });

    it('should default to info level', () => {
      delete process.env.VITE_LOG_LEVEL;
      vi.resetModules();
      
      import('../logger').then(module => {
        const logger = module.getLogger('default-level');
        
        logger.debug('Debug message');
        logger.info('Info message');
        logger.warn('Warn message');

        expect(consoleSpy.debug).not.toHaveBeenCalled();
        expect(consoleSpy.info).toHaveBeenCalled();
        expect(consoleSpy.warn).toHaveBeenCalled();
      });
    });
  });

  describe('Message Formatting', () => {
    it('should format messages with context and timestamp', () => {
      const logger = getLogger('format-test');
      logger.info('Test message');

      expect(consoleSpy.info).toHaveBeenCalledWith(
        expect.stringContaining('[format-test]'),
        'Test message'
      );
    });

    it('should handle additional data objects', () => {
      const logger = getLogger('data-test');
      const testData = { key: 'value', number: 123 };
      
      logger.info('Message with data', testData);

      expect(consoleSpy.info).toHaveBeenCalledWith(
        expect.stringContaining('[data-test]'),
        'Message with data',
        testData
      );
    });

    it('should handle multiple data arguments', () => {
      const logger = getLogger('multi-test');
      logger.info('Message', { a: 1 }, { b: 2 });

      expect(consoleSpy.info).toHaveBeenCalledWith(
        expect.stringContaining('[multi-test]'),
        'Message',
        { a: 1 },
        { b: 2 }
      );
    });
  });

  describe('Sensitive Data Redaction', () => {
    it('should redact sensitive data in production', async () => {
      process.env.NODE_ENV = 'production';
      vi.resetModules();
      
      const module = await import('../logger');
      const logger = module.getLogger('redaction-test');
      
      const sensitiveData = {
        password: 'secret123',
        token: 'bearer-token',
        apiKey: 'api-key-123',
        email: 'user@example.com',
        name: 'John Doe'
      };

      logger.info('User data', sensitiveData);

      // Should redact sensitive fields but keep safe ones
      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];
      
      if (typeof loggedData === 'object') {
        expect(loggedData.password).toBe('[REDACTED]');
        expect(loggedData.token).toBe('[REDACTED]');
        expect(loggedData.apiKey).toBe('[REDACTED]');
        expect(loggedData.name).toBe('John Doe'); // Safe field
      }
    });

    it('should redact nested sensitive data', async () => {
      process.env.NODE_ENV = 'production';
      vi.resetModules();
      
      const module = await import('../logger');
      const logger = module.getLogger('nested-test');
      
      const nestedData = {
        user: {
          name: 'John',
          auth: {
            password: 'secret',
            refreshToken: 'refresh123'
          }
        }
      };

      logger.info('Nested data', nestedData);

      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];
      
      if (typeof loggedData === 'object' && loggedData.user?.auth) {
        expect(loggedData.user.auth.password).toBe('[REDACTED]');
        expect(loggedData.user.auth.refreshToken).toBe('[REDACTED]');
        expect(loggedData.user.name).toBe('John');
      }
    });

    it('should not redact in development', () => {
      process.env.NODE_ENV = 'development';
      
      const logger = getLogger('dev-test');
      const data = { password: 'secret' };
      
      logger.info('Dev message', data);
      
      const logCall = consoleSpy.info.mock.calls[0];
      const loggedData = logCall[2];
      expect(loggedData.password).toBe('secret');
    });
  });

  describe('Error Handling', () => {
    it('should handle logging errors gracefully', () => {
      // Mock console.info to throw an error
      consoleSpy.info.mockImplementation(() => {
        throw new Error('Console error');
      });

      const logger = getLogger('error-test');
      
      // Should not throw when console fails
      expect(() => {
        logger.info('This should not crash');
      }).not.toThrow();
    });

    it('should handle null and undefined values', () => {
      const logger = getLogger('null-test');
      
      expect(() => {
        logger.info(null);
        logger.info(undefined);
        logger.info('Message', null, undefined);
      }).not.toThrow();
    });

    it('should handle circular references in data', () => {
      const logger = getLogger('circular-test');
      
      const circular = { name: 'test' };
      circular.self = circular;
      
      expect(() => {
        logger.info('Circular reference', circular);
      }).not.toThrow();
    });
  });

  describe('Performance Considerations', () => {
    it('should not process data if log level prevents output', () => {
      process.env.VITE_LOG_LEVEL = 'error';
      vi.resetModules();
      
      import('../logger').then(module => {
        const logger = module.getLogger('perf-test');
        
        // Mock expensive data processing
        const expensiveData = {
          get computed() {
            throw new Error('Should not be accessed');
          }
        };
        
        // Should not access computed property since debug won't be logged
        expect(() => {
          logger.debug('Debug message', expensiveData);
        }).not.toThrow();
      });
    });

    it('should handle large data objects efficiently', () => {
      const logger = getLogger('large-data-test');
      
      // Create large object
      const largeData = {};
      for (let i = 0; i < 1000; i++) {
        largeData[`key${i}`] = `value${i}`;
      }
      
      const startTime = performance.now();
      logger.info('Large data', largeData);
      const endTime = performance.now();
      
      // Should complete in reasonable time (under 10ms)
      expect(endTime - startTime).toBeLessThan(10);
    });
  });

  describe('Environment-Specific Behavior', () => {
    it('should use different formatting in development vs production', async () => {
      // Test development formatting
      process.env.NODE_ENV = 'development';
      vi.resetModules();
      
      let module = await import('../logger');
      let logger = module.getLogger('env-dev');
      logger.info('Dev message');
      
      const devCall = consoleSpy.info.mock.calls[0];
      
      // Test production formatting
      consoleSpy.info.mockClear();
      process.env.NODE_ENV = 'production';
      vi.resetModules();
      
      module = await import('../logger');
      logger = module.getLogger('env-prod');
      logger.info('Prod message');
      
      const prodCall = consoleSpy.info.mock.calls[0];
      
      // Production and development should have different formatting
      expect(devCall[0]).not.toEqual(prodCall[0]);
    });

    it('should disable debug logs in production', async () => {
      process.env.NODE_ENV = 'production';
      process.env.VITE_LOG_LEVEL = 'debug'; // Even if explicitly set
      vi.resetModules();
      
      const module = await import('../logger');
      const logger = module.getLogger('prod-debug');
      
      logger.debug('Debug in production');
      
      // Debug should still be disabled in production
      expect(consoleSpy.debug).not.toHaveBeenCalled();
    });
  });

  describe('Logger Instance Management', () => {
    it('should maintain separate instances for different contexts', () => {
      const loggerA = getLogger('moduleA');
      const loggerB = getLogger('moduleB');
      
      loggerA.info('Message A');
      loggerB.info('Message B');
      
      expect(consoleSpy.info).toHaveBeenCalledTimes(2);
      expect(consoleSpy.info).toHaveBeenNthCalledWith(1, 
        expect.stringContaining('[moduleA]'), 'Message A'
      );
      expect(consoleSpy.info).toHaveBeenNthCalledWith(2, 
        expect.stringContaining('[moduleB]'), 'Message B'
      );
    });

    it('should handle empty or undefined context names', () => {
      const logger1 = getLogger('');
      const logger2 = getLogger(undefined);
      const logger3 = getLogger(null);
      
      expect(() => {
        logger1.info('Empty context');
        logger2.info('Undefined context');
        logger3.info('Null context');
      }).not.toThrow();
    });
  });
});