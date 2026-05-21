/**
 * Runtime Verification System
 * Validates that critical code paths actually work as expected in production
 * Provides real-time verification without breaking the user experience
 */

import { getLogger } from '../services/logger';

const logger = getLogger('runtime-verification');

/**
 * Verification results storage
 */
class VerificationResults {
  constructor() {
    this.results = new Map();
    this.failures = [];
    this.lastVerification = new Map();
  }
  
  record(testName, success, details = {}) {
    const result = {
      testName,
      success,
      details,
      timestamp: new Date(),
      stack: new Error().stack
    };
    
    this.results.set(testName, result);
    this.lastVerification.set(testName, Date.now());
    
    if (!success) {
      this.failures.push(result);
      logger.error(`Runtime verification failed: ${testName}`, details);
    } else {
      logger.debug(`Runtime verification passed: ${testName}`, details);
    }
  }
  
  getResult(testName) {
    return this.results.get(testName);
  }
  
  getFailures() {
    return [...this.failures];
  }
  
  getAllResults() {
    return Array.from(this.results.values());
  }
  
  shouldRerun(testName, intervalMs = 5 * 60 * 1000) { // 5 minutes default
    const lastRun = this.lastVerification.get(testName);
    return !lastRun || (Date.now() - lastRun) > intervalMs;
  }
  
  clear() {
    this.results.clear();
    this.failures.length = 0;
    this.lastVerification.clear();
  }
}

const verificationResults = new VerificationResults();

/**
 * Runtime verification decorator
 * Wraps functions to verify they work correctly in production
 */
export function runtimeVerify(testName, verificationFn, options = {}) {
  const { interval = 5 * 60 * 1000, critical = false, fallback = null } = options;
  
  return function(originalFn) {
    return async function(...args) {
      // Run verification if needed
      if (verificationResults.shouldRerun(testName, interval)) {
        try {
          const verificationResult = await verificationFn(...args);
          verificationResults.record(testName, verificationResult.success, verificationResult.details);
          
          if (!verificationResult.success && critical) {
            if (fallback) {
              logger.warn(`Critical verification failed, using fallback: ${testName}`);
              return await fallback(...args);
            } else {
              throw new Error(`Critical runtime verification failed: ${testName}`);
            }
          }
        } catch (error) {
          verificationResults.record(testName, false, { error: error.message, stack: error.stack });
          
          if (critical) {
            if (fallback) {
              logger.error(`Critical verification error, using fallback: ${testName}`, error);
              return await fallback(...args);
            } else {
              throw error;
            }
          } else {
            logger.warn(`Non-critical verification failed: ${testName}`, error);
          }
        }
      }
      
      // Execute original function
      try {
        return await originalFn(...args);
      } catch (error) {
        // Record runtime failure
        verificationResults.record(`${testName}_runtime`, false, { 
          error: error.message, 
          stack: error.stack,
          args: args.map(arg => typeof arg === 'object' ? '[Object]' : String(arg))
        });
        throw error;
      }
    };
  };
}

/**
 * Built-in verifications for critical systems
 */
export const verifications = {
  /**
   * Verify Solana address validation actually works
   */
  async solanaDressValidation() {
    try {
      const { isValidSolanaAddress } = await import('../services/helius');
      
      // Test known valid addresses
      const validTests = [
        '11111111111111111111111111111112', // System Program
        'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', // Token Program
      ];
      
      const invalidTests = [
        'invalid',
        '',
        '111111111111111111111111111111111111111111111', // Too long
        'I11111111111111111111111111111111111111111111', // Invalid character
      ];
      
      // Verify valid addresses
      for (const address of validTests) {
        if (!isValidSolanaAddress(address)) {
          return { 
            success: false, 
            details: { error: `Failed to validate known valid address: ${address}` }
          };
        }
      }
      
      // Verify invalid addresses are rejected
      for (const address of invalidTests) {
        if (isValidSolanaAddress(address)) {
          return { 
            success: false, 
            details: { error: `Incorrectly validated invalid address: ${address}` }
          };
        }
      }
      
      return { success: true, details: { validatedAddresses: validTests.length + invalidTests.length } };
    } catch (error) {
      return { success: false, details: { error: error.message } };
    }
  },

  /**
   * Verify encryption actually encrypts (not just base64)
   */
  async encryptionVerification() {
    try {
      // Skip if Web Crypto API not available
      if (!window?.crypto?.subtle) {
        return { success: true, details: { skipped: 'Web Crypto API not available' } };
      }
      
      const storageService = (await import('../services/storageService')).default;
      
      const testData = 'Test encryption data 🔒';
      const encrypted = await storageService.encrypt(testData);
      
      // Verify it's not just base64 encoded original
      const simpleBase64 = btoa(encodeURIComponent(testData));
      if (encrypted === simpleBase64) {
        return { 
          success: false, 
          details: { error: 'Encryption is just base64 encoding, not real encryption' }
        };
      }
      
      // Verify it actually decrypts
      const decrypted = await storageService.decrypt(encrypted);
      if (decrypted !== testData) {
        return { 
          success: false, 
          details: { error: 'Decryption failed to return original data' }
        };
      }
      
      // Verify different encryptions of same data are different
      const encrypted2 = await storageService.encrypt(testData);
      if (encrypted === encrypted2) {
        return { 
          success: false, 
          details: { error: 'Encryption is deterministic (should be random)' }
        };
      }
      
      return { success: true, details: { encryptedLength: encrypted.length } };
    } catch (error) {
      return { success: false, details: { error: error.message } };
    }
  },

  /**
   * Verify Islamic inheritance calculations are accurate
   */
  async islamicInheritanceVerification() {
    try {
      const { calculateIslamicInheritance } = await import('../utils/islamicInheritance');
      
      // Test case: Simple inheritance with widow and children
      const testCase = {
        wife: 1,
        sons: 1,
        daughters: 1
      };
      
      const result = calculateIslamicInheritance(testCase, 100000);
      
      // Wife should get 1/8 (12.5%) when there are children
      if (Math.abs(result.shares.wife.percentage - 12.5) > 0.01) {
        return { 
          success: false, 
          details: { error: `Wife should get 12.5%, got ${result.shares.wife.percentage}%` }
        };
      }
      
      // Total should equal 100%
      const totalPercentage = Object.values(result.shares)
        .reduce((sum, share) => sum + share.percentage, 0);
      
      if (Math.abs(totalPercentage - 100) > 0.01) {
        return { 
          success: false, 
          details: { error: `Total should be 100%, got ${totalPercentage}%` }
        };
      }
      
      // Test Awl case
      const awlCase = { husband: 1, mother: 1, fullSisters: 2 };
      const awlResult = calculateIslamicInheritance(awlCase, 100000);
      
      if (!awlResult.calculations.hasAwl) {
        return { 
          success: false, 
          details: { error: 'Awl case should detect proportional reduction' }
        };
      }
      
      return { success: true, details: { 
        testCases: 2, 
        basicInheritance: result.summary,
        awlHandled: true 
      }};
    } catch (error) {
      return { success: false, details: { error: error.message } };
    }
  },

  /**
   * Verify storage system actually stores and retrieves data
   */
  async storageVerification() {
    try {
      const storageService = (await import('../services/storageService')).default;
      
      const testKey = `runtime_test_${Date.now()}`;
      const testValue = 'Runtime verification test data';
      
      // Test storage
      const stored = await storageService.setItem(testKey, testValue);
      if (!stored) {
        return { success: false, details: { error: 'Failed to store data' } };
      }
      
      // Test retrieval
      const retrieved = await storageService.getItem(testKey);
      if (retrieved !== testValue) {
        return { 
          success: false, 
          details: { error: `Retrieved data doesn't match. Expected: ${testValue}, Got: ${retrieved}` }
        };
      }
      
      // Test removal
      await storageService.removeItem(testKey);
      const afterRemoval = await storageService.getItem(testKey);
      if (afterRemoval !== null) {
        return { 
          success: false, 
          details: { error: 'Data not properly removed' }
        };
      }
      
      return { success: true, details: { operations: 3 } };
    } catch (error) {
      return { success: false, details: { error: error.message } };
    }
  },

  /**
   * Verify error handler actually handles errors
   */
  async errorHandlerVerification() {
    try {
      const errorHandler = (await import('../services/errorHandler')).default;
      
      const testError = new Error('Runtime verification test error');
      testError.code = 'RUNTIME_TEST';
      
      const initialHistoryLength = errorHandler.getHistory().length;
      
      // Handle error
      const result = errorHandler.handle(testError);
      
      // Verify error was processed
      if (!result.code || result.code !== 'RUNTIME_TEST') {
        return { 
          success: false, 
          details: { error: 'Error handler did not preserve error code' }
        };
      }
      
      // Verify error was added to history
      const newHistoryLength = errorHandler.getHistory().length;
      if (newHistoryLength !== initialHistoryLength + 1) {
        return { 
          success: false, 
          details: { error: 'Error was not added to history' }
        };
      }
      
      // Test listener functionality
      let listenerCalled = false;
      const testListener = () => { listenerCalled = true; };
      
      errorHandler.addListener(testListener);
      errorHandler.handle(new Error('Listener test'));
      errorHandler.removeListener(testListener);
      
      if (!listenerCalled) {
        return { 
          success: false, 
          details: { error: 'Error listener was not called' }
        };
      }
      
      return { success: true, details: { historyUpdated: true, listenersWork: true } };
    } catch (error) {
      return { success: false, details: { error: error.message } };
    }
  },

  /**
   * Verify feature flags actually control features
   */
  async featureFlagsVerification() {
    try {
      const { FeatureFlags } = await import('../config/featureFlags');
      
      // Test isEnabled function
      const defiEnabled = FeatureFlags.isEnabled('DEFI_INTEGRATION');
      const debugEnabled = FeatureFlags.isEnabled('DEBUG');
      
      // These should return boolean values
      if (typeof defiEnabled !== 'boolean' || typeof debugEnabled !== 'boolean') {
        return { 
          success: false, 
          details: { error: 'Feature flags should return boolean values' }
        };
      }
      
      // Test nested feature access
      const stakingEnabled = FeatureFlags.isEnabled('DEFI_INTEGRATION.staking');
      if (typeof stakingEnabled !== 'boolean') {
        return { 
          success: false, 
          details: { error: 'Nested feature flags should return boolean values' }
        };
      }
      
      // Test getMessage function
      const defiMessage = FeatureFlags.getMessage('DEFI_INTEGRATION');
      if (defiMessage && typeof defiMessage !== 'string') {
        return { 
          success: false, 
          details: { error: 'Feature flag messages should be strings or null' }
        };
      }
      
      return { success: true, details: { 
        featuresChecked: 3,
        messageSystem: defiMessage ? 'working' : 'no_message'
      }};
    } catch (error) {
      return { success: false, details: { error: error.message } };
    }
  }
};

/**
 * Run all critical verifications
 */
export async function runAllVerifications() {
  const results = {};
  
  for (const [name, verificationFn] of Object.entries(verifications)) {
    try {
      const result = await verificationFn();
      results[name] = result;
      verificationResults.record(name, result.success, result.details);
    } catch (error) {
      const errorResult = { success: false, details: { error: error.message } };
      results[name] = errorResult;
      verificationResults.record(name, false, errorResult.details);
    }
  }
  
  return results;
}

/**
 * Get verification dashboard data
 */
export function getVerificationDashboard() {
  const allResults = verificationResults.getAllResults();
  const failures = verificationResults.getFailures();
  
  const stats = {
    total: allResults.length,
    passed: allResults.filter(r => r.success).length,
    failed: failures.length,
    lastRun: allResults.length > 0 ? Math.max(...allResults.map(r => r.timestamp.getTime())) : null
  };
  
  return {
    stats,
    results: allResults,
    failures,
    health: failures.length === 0 ? 'healthy' : failures.length < 3 ? 'warning' : 'critical'
  };
}

/**
 * Start periodic verification (for production monitoring)
 */
export function startPeriodicVerification(intervalMs = 10 * 60 * 1000) { // 10 minutes default
  const runVerification = async () => {
    try {
      await runAllVerifications();
    } catch (error) {
      logger.error('Periodic verification failed', error);
    }
  };
  
  // Run immediately
  runVerification();
  
  // Then run periodically
  return setInterval(runVerification, intervalMs);
}

/**
 * Export verification results for external monitoring
 */
export { verificationResults };

export default {
  runtimeVerify,
  verifications,
  runAllVerifications,
  getVerificationDashboard,
  startPeriodicVerification,
  verificationResults
};