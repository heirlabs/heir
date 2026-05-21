import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import errorHandler, { ErrorSeverity, ErrorCategory } from '../errorHandler';

describe('ErrorHandler Service', () => {
  let originalEnv;
  let consoleSpy;
  let notificationCallback;

  beforeEach(() => {
    originalEnv = process.env.NODE_ENV;
    consoleSpy = {
      error: vi.spyOn(console, 'error').mockImplementation(() => {}),
      warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
      log: vi.spyOn(console, 'log').mockImplementation(() => {}),
      group: vi.spyOn(console, 'group').mockImplementation(() => {}),
      groupEnd: vi.spyOn(console, 'groupEnd').mockImplementation(() => {})
    };
    
    notificationCallback = vi.fn();
    errorHandler.setNotificationCallback(notificationCallback);
    errorHandler.clearHistory();
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    Object.values(consoleSpy).forEach(spy => spy.mockRestore());
    errorHandler.setNotificationCallback(null);
  });

  describe('Error Normalization', () => {
    it('should normalize Error objects correctly', () => {
      const error = new Error('Test error');
      error.code = 'TEST_ERROR';
      
      const result = errorHandler.handle(error);
      
      expect(result).toMatchObject({
        code: 'TEST_ERROR',
        message: 'Test error',
        category: ErrorCategory.UNKNOWN
      });
      expect(result.timestamp).toBeDefined();
      expect(result.stack).toBeDefined();
    });

    it('should normalize plain objects correctly', () => {
      const error = {
        code: 'CUSTOM_ERROR',
        message: 'Custom error message',
        details: { field: 'value' }
      };
      
      const result = errorHandler.handle(error);
      
      expect(result).toMatchObject({
        code: 'CUSTOM_ERROR',
        message: 'Custom error message',
        details: { field: 'value' }
      });
    });

    it('should normalize string errors', () => {
      const result = errorHandler.handle('Simple error string');
      
      expect(result).toMatchObject({
        code: 'UNKNOWN_ERROR',
        message: 'Simple error string',
        category: ErrorCategory.UNKNOWN
      });
    });
  });

  describe('Error Categorization', () => {
    it('should categorize authentication errors', () => {
      const authError = { code: 'AUTH_SESSION_EXPIRED', message: 'Session expired' };
      const result = errorHandler.handle(authError);
      expect(result.category).toBe(ErrorCategory.AUTH);
    });

    it('should categorize wallet errors', () => {
      const walletError = { code: 'WALLET_LOCKED', message: 'Wallet is locked' };
      const result = errorHandler.handle(walletError);
      expect(result.category).toBe(ErrorCategory.WALLET);
    });

    it('should categorize network errors', () => {
      const networkError = { code: 'NETWORK_ERROR', message: 'Network request failed' };
      const result = errorHandler.handle(networkError);
      expect(result.category).toBe(ErrorCategory.NETWORK);
    });

    it('should categorize validation errors', () => {
      const validationError = { code: 'VALIDATION_ERROR', message: 'Invalid input' };
      const result = errorHandler.handle(validationError);
      expect(result.category).toBe(ErrorCategory.VALIDATION);
    });

    it('should categorize DeFi errors', () => {
      const defiError = { code: 'DEFI_DISABLED', message: 'DeFi features disabled' };
      const result = errorHandler.handle(defiError);
      expect(result.category).toBe(ErrorCategory.DEFI);
    });
  });

  describe('User Messages', () => {
    it('should provide user-friendly messages for known error codes', () => {
      errorHandler.handle({ code: 'WALLET_LOCKED' });
      
      expect(notificationCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Please unlock your wallet to continue.'
        })
      );
    });

    it('should provide category-based messages for unknown errors', () => {
      errorHandler.handle({ code: 'UNKNOWN_AUTH_ERROR', category: ErrorCategory.AUTH });
      
      expect(notificationCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Authentication error. Please try logging in again.'
        })
      );
    });

    it('should sanitize technical details in production', () => {
      process.env.NODE_ENV = 'production';
      
      errorHandler.handle({
        code: 'API_ERROR',
        message: 'Failed at 0x1234567890abcdef1234567890abcdef12345678',
        category: ErrorCategory.API
      });
      
      expect(notificationCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('[address]')
        })
      );
    });
  });

  describe('Recovery Options', () => {
    it('should offer recovery for network errors', () => {
      errorHandler.handle({ code: 'NETWORK_ERROR' });
      
      expect(notificationCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'recovery',
          action: 'retry',
          label: 'Retry Connection'
        })
      );
    });

    it('should offer recovery for session expiry', () => {
      errorHandler.handle({ code: 'SESSION_EXPIRED' });
      
      expect(notificationCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'recovery',
          action: 'login',
          label: 'Log In Again'
        })
      );
    });

    it('should identify recoverable errors correctly', () => {
      const networkError = errorHandler.handle({ code: 'NETWORK_ERROR' });
      expect(errorHandler.isRecoverable(networkError)).toBe(true);
      
      const criticalError = errorHandler.handle({ code: 'CRITICAL_FAILURE' });
      expect(errorHandler.isRecoverable(criticalError)).toBe(false);
    });
  });

  describe('Error History', () => {
    it('should maintain error history', () => {
      errorHandler.handle({ code: 'ERROR_1' });
      errorHandler.handle({ code: 'ERROR_2' });
      errorHandler.handle({ code: 'ERROR_3' });
      
      const history = errorHandler.getHistory();
      expect(history).toHaveLength(3);
      expect(history[0].code).toBe('ERROR_1');
      expect(history[2].code).toBe('ERROR_3');
    });

    it('should limit history size', () => {
      // Add more than maxHistorySize errors
      for (let i = 0; i < 150; i++) {
        errorHandler.handle({ code: `ERROR_${i}` });
      }
      
      const history = errorHandler.getHistory();
      expect(history.length).toBeLessThanOrEqual(100);
    });

    it('should clear history on demand', () => {
      errorHandler.handle({ code: 'ERROR_1' });
      errorHandler.handle({ code: 'ERROR_2' });
      
      errorHandler.clearHistory();
      
      const history = errorHandler.getHistory();
      expect(history).toHaveLength(0);
    });
  });

  describe('Async Error Handling', () => {
    it('should wrap async functions correctly', async () => {
      const asyncFunc = errorHandler.wrapAsync(async (value) => {
        if (value === 'error') {
          throw new Error('Async error');
        }
        return value;
      });
      
      const result = await asyncFunc('success');
      expect(result).toBe('success');
      
      await expect(asyncFunc('error')).rejects.toThrow('Async error');
      
      const history = errorHandler.getHistory();
      expect(history[history.length - 1].message).toBe('Async error');
    });

    it('should wrap sync functions correctly', () => {
      const syncFunc = errorHandler.wrap((value) => {
        if (value === 'error') {
          throw new Error('Sync error');
        }
        return value;
      });
      
      const result = syncFunc('success');
      expect(result).toBe('success');
      
      expect(() => syncFunc('error')).toThrow('Sync error');
      
      const history = errorHandler.getHistory();
      expect(history[history.length - 1].message).toBe('Sync error');
    });
  });

  describe('Severity Levels', () => {
    it('should handle different severity levels', () => {
      errorHandler.handle({ code: 'TEST' }, {}, ErrorSeverity.CRITICAL);
      errorHandler.handle({ code: 'TEST' }, {}, ErrorSeverity.ERROR);
      errorHandler.handle({ code: 'TEST' }, {}, ErrorSeverity.WARNING);
      errorHandler.handle({ code: 'TEST' }, {}, ErrorSeverity.INFO);
      
      const history = errorHandler.getHistory();
      expect(history).toHaveLength(4);
      expect(history[0].level).toBe('CRITICAL');
      expect(history[1].level).toBe('ERROR');
      expect(history[2].level).toBe('WARNING');
      expect(history[3].level).toBe('INFO');
    });
  });

  describe('Listeners', () => {
    it('should notify registered listeners', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      
      errorHandler.addListener(listener1);
      errorHandler.addListener(listener2);
      
      const error = { code: 'TEST_ERROR' };
      errorHandler.handle(error);
      
      expect(listener1).toHaveBeenCalledWith(
        expect.objectContaining({ code: 'TEST_ERROR' }),
        ErrorSeverity.ERROR
      );
      expect(listener2).toHaveBeenCalled();
    });

    it('should remove listeners correctly', () => {
      const listener = vi.fn();
      
      errorHandler.addListener(listener);
      errorHandler.handle({ code: 'ERROR_1' });
      expect(listener).toHaveBeenCalledTimes(1);
      
      errorHandler.removeListener(listener);
      errorHandler.handle({ code: 'ERROR_2' });
      expect(listener).toHaveBeenCalledTimes(1); // Still 1, not called again
    });

    it('should handle listener errors gracefully', () => {
      const badListener = vi.fn(() => {
        throw new Error('Listener error');
      });
      const goodListener = vi.fn();
      
      errorHandler.addListener(badListener);
      errorHandler.addListener(goodListener);
      
      expect(() => errorHandler.handle({ code: 'TEST' })).not.toThrow();
      expect(goodListener).toHaveBeenCalled();
    });
  });

  describe('Context Tracking', () => {
    it('should preserve error context', () => {
      const context = {
        userId: '123',
        action: 'createVault',
        metadata: { key: 'value' }
      };
      
      const result = errorHandler.handle(
        { code: 'TEST_ERROR' },
        context
      );
      
      expect(result.context).toEqual(context);
    });

    it('should add function context in wrapped functions', async () => {
      const testFunc = errorHandler.wrapAsync(
        async function namedFunction() {
          throw new Error('Test error');
        },
        { module: 'test' }
      );
      
      await expect(testFunc('arg1', 123)).rejects.toThrow();
      
      const history = errorHandler.getHistory();
      const lastError = history[history.length - 1];
      
      expect(lastError.context).toMatchObject({
        function: 'namedFunction',
        arguments: ['string', 'number'],
        module: 'test'
      });
    });
  });
});