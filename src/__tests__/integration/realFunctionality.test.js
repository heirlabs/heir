/**
 * Real Integration Tests - No Mocks
 * These tests verify that actual functionality works as expected
 * without mocking away the core logic being tested
 */

import { describe, it, expect, beforeEach, afterEach, beforeAll } from 'vitest';

describe('Real Functionality Integration Tests', () => {
  describe('Real Solana Address Validation', () => {
    let isValidSolanaAddress;
    let createSolanaPublicKey;

    beforeAll(async () => {
      const module = await import('../../services/helius');
      isValidSolanaAddress = module.isValidSolanaAddress;
      createSolanaPublicKey = module.createSolanaPublicKey;
    });

    it('should validate real Solana addresses correctly', () => {
      // Real Solana program addresses
      const validAddresses = [
        '11111111111111111111111111111112', // System Program
        'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', // Token Program
        'So11111111111111111111111111111111111111112', // Wrapped SOL
        'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
        'DjVE6JNiYqPL2QXyCUUh8rNjHrbz9hXHNYt99MQ59qw1'  // Random valid address
      ];

      const invalidAddresses = [
        '', // Empty
        'invalid', // Too short
        '11111111111111111111111111111111111111111111111', // Too long
        '0000000000000000000000000000000000000000000', // Wrong length
        'InvalidCharacters123456789012345678901234567', // Invalid characters (no 0)
        'I11111111111111111111111111111111111111111111', // Invalid character 'I'
        'O11111111111111111111111111111111111111111111', // Invalid character 'O'
        '11111111111111111111111111111111111111111111'   // 43 chars (should be 44)
      ];

      // Test valid addresses
      validAddresses.forEach(address => {
        const result = isValidSolanaAddress(address);
        expect(result).toBe(true, `Should validate ${address} as valid`);
      });

      // Test invalid addresses
      invalidAddresses.forEach(address => {
        const result = isValidSolanaAddress(address);
        expect(result).toBe(false, `Should validate ${address} as invalid`);
      });
    });

    it('should create PublicKey-like objects from valid addresses', () => {
      const validAddress = '11111111111111111111111111111112';
      
      const publicKey = createSolanaPublicKey(validAddress);
      
      expect(publicKey.toString()).toBe(validAddress);
      expect(publicKey.toBuffer()).toBeInstanceOf(Uint8Array);
      expect(publicKey.toBuffer().length).toBe(32);
      expect(publicKey.equals({ toString: () => validAddress })).toBe(true);
      expect(publicKey.equals({ toString: () => 'different' })).toBe(false);
    });

    it('should reject invalid addresses in PublicKey creation', () => {
      const invalidAddress = 'invalid_address';
      
      expect(() => createSolanaPublicKey(invalidAddress)).toThrow('Invalid Solana address');
    });

    it('should handle base58 decoding edge cases correctly', () => {
      // Test leading zeros handling (addresses starting with '1')
      const addressWithLeadingOnes = '11111111111111111111111111111112';
      expect(isValidSolanaAddress(addressWithLeadingOnes)).toBe(true);
      
      // Test all max values (should be invalid)
      const allMax = 'z'.repeat(44);
      expect(isValidSolanaAddress(allMax)).toBe(false);
      
      // Test mixed case
      const mixedCase = 'DjVE6JNiYqPL2QXyCUUh8rNjHrbz9hXHNYt99MQ59qw1';
      expect(isValidSolanaAddress(mixedCase)).toBe(true);
    });
  });

  describe('Real Web Crypto API Encryption', () => {
    let StorageService;
    let storageService;

    beforeAll(async () => {
      // Only run if Web Crypto API is available
      if (!global.window?.crypto?.subtle) {
        // Mock minimal Web Crypto API for Node.js environment
        const { webcrypto } = await import('crypto');
        global.window = {
          crypto: webcrypto
        };
      }

      const module = await import('../../services/storageService');
      StorageService = module.StorageService;
      storageService = new StorageService();
    });

    it('should encrypt and decrypt data with real AES-GCM', async () => {
      const originalData = 'Sensitive user data that needs encryption';
      
      // Encrypt
      const encrypted = await storageService.encrypt(originalData);
      
      // Verify it's actually encrypted (not just base64 encoded)
      expect(encrypted).not.toBe(btoa(encodeURIComponent(originalData)));
      expect(encrypted).toMatch(/^[A-Za-z0-9+/=]+$/); // Base64 format
      
      // Decrypt
      const decrypted = await storageService.decrypt(encrypted);
      
      expect(decrypted).toBe(originalData);
    });

    it('should generate different ciphertexts for same plaintext', async () => {
      const data = 'Same plaintext data';
      
      const encrypted1 = await storageService.encrypt(data);
      const encrypted2 = await storageService.encrypt(data);
      
      // Should be different due to random IV and key
      expect(encrypted1).not.toBe(encrypted2);
      
      // But both should decrypt to same value
      const decrypted1 = await storageService.decrypt(encrypted1);
      const decrypted2 = await storageService.decrypt(encrypted2);
      
      expect(decrypted1).toBe(data);
      expect(decrypted2).toBe(data);
    });

    it('should handle large data correctly', async () => {
      const largeData = 'x'.repeat(100000); // 100KB of data
      
      const encrypted = await storageService.encrypt(largeData);
      const decrypted = await storageService.decrypt(encrypted);
      
      expect(decrypted).toBe(largeData);
      expect(decrypted.length).toBe(100000);
    });

    it('should handle Unicode characters correctly', async () => {
      const unicodeData = '🔒🚀💰 Unicode test with émojis and açcénts 中文字符';
      
      const encrypted = await storageService.encrypt(unicodeData);
      const decrypted = await storageService.decrypt(encrypted);
      
      expect(decrypted).toBe(unicodeData);
    });

    it('should fail gracefully on invalid encrypted data', async () => {
      const invalidEncrypted = 'invalid_encrypted_data';
      
      await expect(storageService.decrypt(invalidEncrypted)).rejects.toThrow();
    });

    it('should fail gracefully when Web Crypto API is unavailable', async () => {
      const originalCrypto = global.window.crypto;
      global.window.crypto = null;
      
      await expect(storageService.encrypt('test')).rejects.toThrow('Web Crypto API not available');
      
      // Restore
      global.window.crypto = originalCrypto;
    });
  });

  describe('Real Islamic Inheritance Calculations', () => {
    let IslamicInheritanceCalculator;
    let calculateIslamicInheritance;
    let validateIslamicInheritance;

    beforeAll(async () => {
      const module = await import('../../utils/islamicInheritance');
      IslamicInheritanceCalculator = module.IslamicInheritanceCalculator;
      calculateIslamicInheritance = module.calculateIslamicInheritance;
      validateIslamicInheritance = module.validateIslamicInheritance;
    });

    it('should calculate basic inheritance correctly (widow with children)', () => {
      const heirs = {
        wife: 1,
        sons: 2,
        daughters: 1
      };
      
      const result = calculateIslamicInheritance(heirs, 100000);
      
      // Wife gets 1/8 when there are children
      expect(result.shares.wife.percentage).toBe(12.5);
      expect(result.shares.wife.monetaryValue).toBe(12500);
      
      // Sons get 2 units each, daughters get 1 unit each
      // Total units: 2*2 + 1*1 = 5 units
      // Remainder after wife's share: 87.5%
      expect(result.shares.sons.percentage).toBe(70); // 4/5 * 87.5%
      expect(result.shares.daughters.percentage).toBe(17.5); // 1/5 * 87.5%
      
      // Verify total adds to 100%
      const totalPercentage = result.shares.wife.percentage + 
                             result.shares.sons.percentage + 
                             result.shares.daughters.percentage;
      expect(totalPercentage).toBe(100);
    });

    it('should handle Awl (proportional reduction) correctly', () => {
      const heirs = {
        husband: 1,
        mother: 1,
        fullSisters: 2
      };
      
      const result = calculateIslamicInheritance(heirs, 100000);
      
      // This should result in Awl (total > 100%)
      expect(result.calculations.hasAwl).toBe(true);
      expect(result.calculations.awlMultiplier.toDecimal()).toBeLessThan(1);
      
      // Verify total still equals 100% after Awl adjustment
      const totalPercentage = Object.values(result.shares).reduce(
        (sum, share) => sum + share.percentage, 0
      );
      expect(Math.abs(totalPercentage - 100)).toBeLessThan(0.01);
    });

    it('should validate heirs correctly', () => {
      // Valid configuration
      const validHeirs = { wife: 1, sons: 2, daughters: 1 };
      const validResult = validateIslamicInheritance(validHeirs);
      expect(validResult.isValid).toBe(true);
      expect(validResult.errors).toEqual([]);
      
      // Invalid: both husband and wife
      const invalidHeirs1 = { husband: 1, wife: 1, sons: 1 };
      const invalidResult1 = validateIslamicInheritance(invalidHeirs1);
      expect(invalidResult1.isValid).toBe(false);
      expect(invalidResult1.errors).toContain('Only one spouse (husband OR wife) is allowed');
      
      // Invalid: negative heirs
      const invalidHeirs2 = { sons: -1 };
      const invalidResult2 = validateIslamicInheritance(invalidHeirs2);
      expect(invalidResult2.isValid).toBe(false);
      expect(invalidResult2.errors).toContain('sons cannot be negative');
      
      // Invalid: father and paternal grandfather together
      const invalidHeirs3 = { father: 1, paternalGrandfather: 1 };
      const invalidResult3 = validateIslamicInheritance(invalidHeirs3);
      expect(invalidResult3.isValid).toBe(false);
      expect(invalidResult3.errors).toContain('Father and paternal grandfather cannot both be present (father excludes paternal grandfather)');
    });

    it('should handle complex real-world scenarios', () => {
      // Scenario: Deceased woman with husband, parents, and children
      const complexHeirs = {
        husband: 1,
        father: 1,
        mother: 1,
        sons: 1,
        daughters: 2
      };
      
      const result = calculateIslamicInheritance(complexHeirs, 1000000);
      
      // Husband gets 1/4 (25%) with children
      expect(result.shares.husband.percentage).toBe(25);
      
      // Mother gets 1/6 (16.67%) with children
      expect(Math.abs(result.shares.mother.percentage - 16.666666666666668)).toBeLessThan(0.01);
      
      // Father gets 1/6 (16.67%) plus residue
      expect(result.shares.father.percentage).toBeGreaterThan(16.67);
      
      // Verify calculation integrity
      expect(result.summary.totalDistributed).toBe(1000000);
      expect(result.summary.distributionPercentage).toBe(100);
    });

    it('should handle daughters without sons correctly', () => {
      const heirs = { daughters: 2 };
      
      const result = calculateIslamicInheritance(heirs, 100000);
      
      // Two or more daughters get 2/3 when no sons
      expect(result.shares.daughters.percentage).toBe(66.66666666666667);
      expect(result.shares.daughters.monetaryValue).toBe(66666.66666666667);
      
      // Each daughter gets equal share
      const individualPercentage = result.shares.daughters.percentage / 2;
      expect(Math.abs(individualPercentage - 33.33333333333334)).toBeLessThan(0.01);
    });

    it('should handle edge case with only grandmothers', () => {
      const heirs = {
        paternalGrandmother: 1,
        maternalGrandmother: 1
      };
      
      const result = calculateIslamicInheritance(heirs, 100000);
      
      // Both grandmothers share 1/6 equally
      expect(result.shares.paternalGrandmother.percentage).toBe(8.333333333333334); // 1/12
      expect(result.shares.maternalGrandmother.percentage).toBe(8.333333333333334); // 1/12
      
      // Total for grandmothers should be 1/6 (16.67%)
      const totalGrandmothers = result.shares.paternalGrandmother.percentage + 
                               result.shares.maternalGrandmother.percentage;
      expect(Math.abs(totalGrandmothers - 16.666666666666668)).toBeLessThan(0.01);
    });
  });

  describe('Real Storage Service Operations', () => {
    let storageService;
    let originalLocalStorage;
    let originalSessionStorage;

    beforeAll(async () => {
      const module = await import('../../services/storageService');
      storageService = module.default;
    });

    beforeEach(() => {
      // Save original storage
      originalLocalStorage = global.localStorage;
      originalSessionStorage = global.sessionStorage;
      
      // Create working storage mocks that actually store data
      const createWorkingStorage = () => {
        const storage = {};
        return {
          getItem: (key) => storage[key] || null,
          setItem: (key, value) => { storage[key] = String(value); },
          removeItem: (key) => { delete storage[key]; },
          clear: () => { Object.keys(storage).forEach(key => delete storage[key]); },
          get length() { return Object.keys(storage).length; },
          key: (index) => Object.keys(storage)[index] || null
        };
      };
      
      global.localStorage = createWorkingStorage();
      global.sessionStorage = createWorkingStorage();
    });

    afterEach(() => {
      // Restore original storage
      global.localStorage = originalLocalStorage;
      global.sessionStorage = originalSessionStorage;
    });

    it('should store and retrieve data across storage types', async () => {
      const testData = 'Test storage data';
      
      // Store in localStorage
      const stored = await storageService.setItem('testKey', testData);
      expect(stored).toBe(true);
      
      // Retrieve from storage
      const retrieved = await storageService.getItem('testKey');
      expect(retrieved).toBe(testData);
      
      // Verify it's actually in localStorage
      expect(global.localStorage.getItem('testKey')).toBe(testData);
    });

    it('should fallback to sessionStorage when localStorage fails', async () => {
      // Break localStorage
      global.localStorage.setItem = () => {
        throw new Error('LocalStorage quota exceeded');
      };
      
      const testData = 'Fallback test data';
      
      // Should fallback to sessionStorage
      const stored = await storageService.setItem('fallbackKey', testData);
      expect(stored).toBe(true);
      
      // Should be in sessionStorage
      expect(global.sessionStorage.getItem('fallbackKey')).toBe(testData);
      
      // Should retrieve correctly
      const retrieved = await storageService.getItem('fallbackKey');
      expect(retrieved).toBe(testData);
    });

    it('should handle storage quota estimation', async () => {
      // Mock navigator.storage
      global.navigator = {
        storage: {
          estimate: () => Promise.resolve({
            usage: 50 * 1024 * 1024,
            quota: 100 * 1024 * 1024
          })
        }
      };
      
      const estimate = await storageService.getStorageEstimate();
      
      expect(estimate.usage).toBe(50 * 1024 * 1024);
      expect(estimate.quota).toBe(100 * 1024 * 1024);
      expect(estimate.percentage).toBe(50);
    });

    it('should handle cross-tab synchronization events', async () => {
      const mockEventListener = vi.fn();
      global.window = {
        addEventListener: mockEventListener,
        dispatchEvent: vi.fn()
      };
      
      // Create new storage service to trigger event listener setup
      new (await import('../../services/storageService')).StorageService();
      
      // Verify event listener was set up
      expect(mockEventListener).toHaveBeenCalledWith('storage', expect.any(Function));
      
      // Simulate storage event
      const storageEventHandler = mockEventListener.mock.calls[0][1];
      const mockEvent = {
        key: 'testKey',
        oldValue: 'oldValue',
        newValue: 'newValue',
        storageArea: global.localStorage
      };
      
      storageEventHandler(mockEvent);
      
      // Verify custom event was dispatched
      expect(global.window.dispatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'storageSync'
        })
      );
    });

    it('should remove data from all storages', async () => {
      const testKey = 'removeTestKey';
      const testValue = 'removeTestValue';
      
      // Store in both localStorage and sessionStorage
      global.localStorage.setItem(testKey, testValue);
      global.sessionStorage.setItem(testKey, testValue);
      
      // Remove using storage service
      await storageService.removeItem(testKey);
      
      // Verify removed from both storages
      expect(global.localStorage.getItem(testKey)).toBeNull();
      expect(global.sessionStorage.getItem(testKey)).toBeNull();
    });

    it('should clear all storages', async () => {
      // Add data to both storages
      global.localStorage.setItem('key1', 'value1');
      global.sessionStorage.setItem('key2', 'value2');
      
      expect(global.localStorage.length).toBe(1);
      expect(global.sessionStorage.length).toBe(1);
      
      // Clear all
      await storageService.clear();
      
      // Verify all cleared
      expect(global.localStorage.length).toBe(0);
      expect(global.sessionStorage.length).toBe(0);
    });
  });

  describe('Real Error Handler Functionality', () => {
    let errorHandler;
    let originalConsole;

    beforeAll(async () => {
      const module = await import('../../services/errorHandler');
      errorHandler = module.default;
    });

    beforeEach(() => {
      originalConsole = global.console;
      global.console = {
        ...originalConsole,
        error: vi.fn(),
        warn: vi.fn(),
        group: vi.fn(),
        groupEnd: vi.fn()
      };
      
      errorHandler.clearHistory();
    });

    afterEach(() => {
      global.console = originalConsole;
    });

    it('should handle real Error objects correctly', () => {
      const realError = new Error('Real error message');
      realError.code = 'TEST_ERROR';
      realError.stack = 'Error: Real error message\n    at test location';
      
      const result = errorHandler.handle(realError);
      
      expect(result.code).toBe('TEST_ERROR');
      expect(result.message).toBe('Real error message');
      expect(result.stack).toBe('Error: Real error message\n    at test location');
      expect(result.timestamp).toBeInstanceOf(Date);
      
      // Verify it was logged
      expect(global.console.error).toHaveBeenCalled();
    });

    it('should maintain real error history', () => {
      const errors = [
        new Error('First error'),
        new Error('Second error'),
        { code: 'CUSTOM_ERROR', message: 'Third error' }
      ];
      
      errors.forEach(error => errorHandler.handle(error));
      
      const history = errorHandler.getHistory();
      expect(history).toHaveLength(3);
      expect(history[0].message).toBe('First error');
      expect(history[1].message).toBe('Second error');
      expect(history[2].message).toBe('Third error');
    });

    it('should call real listeners', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      
      errorHandler.addListener(listener1);
      errorHandler.addListener(listener2);
      
      const testError = new Error('Listener test');
      errorHandler.handle(testError);
      
      expect(listener1).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Listener test' }),
        expect.any(String)
      );
      expect(listener2).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Listener test' }),
        expect.any(String)
      );
    });

    it('should handle listener errors without crashing', () => {
      const badListener = vi.fn(() => {
        throw new Error('Listener error');
      });
      const goodListener = vi.fn();
      
      errorHandler.addListener(badListener);
      errorHandler.addListener(goodListener);
      
      // Should not throw even though listener fails
      expect(() => {
        errorHandler.handle(new Error('Test error'));
      }).not.toThrow();
      
      // Good listener should still be called
      expect(goodListener).toHaveBeenCalled();
    });

    it('should wrap functions and catch real errors', async () => {
      const errorThrowingFunction = (shouldThrow) => {
        if (shouldThrow) {
          throw new Error('Function error');
        }
        return 'success';
      };
      
      const wrapped = errorHandler.wrap(errorThrowingFunction);
      
      // Should work normally
      const result = wrapped(false);
      expect(result).toBe('success');
      
      // Should catch and handle error
      expect(() => wrapped(true)).toThrow('Function error');
      
      // Error should be in history
      const history = errorHandler.getHistory();
      expect(history[history.length - 1].message).toBe('Function error');
    });

    it('should wrap async functions correctly', async () => {
      const asyncErrorFunction = async (shouldThrow) => {
        if (shouldThrow) {
          throw new Error('Async error');
        }
        return 'async success';
      };
      
      const wrapped = errorHandler.wrapAsync(asyncErrorFunction);
      
      // Should work normally
      const result = await wrapped(false);
      expect(result).toBe('async success');
      
      // Should catch and handle async error
      await expect(wrapped(true)).rejects.toThrow('Async error');
      
      // Error should be in history
      const history = errorHandler.getHistory();
      expect(history[history.length - 1].message).toBe('Async error');
    });
  });
});