/**
 * localStorage Fallback Edge Cases Tests
 * Comprehensive testing of localStorage-based auto-save edge cases
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock environment for testing
const originalLocalStorage = global.localStorage;
const originalSessionStorage = global.sessionStorage;
const originalFetch = global.fetch;
const originalConsole = global.console;

describe('localStorage Fallback Edge Cases', () => {
  beforeEach(() => {
    // Setup clean localStorage mock
    global.localStorage = {
      data: {},
      setItem(key, value) { 
        if (this.throwError) throw new Error('localStorage disabled');
        if (this.quotaExceeded) throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        this.data[key] = String(value);
      },
      getItem(key) { 
        if (this.throwError) throw new Error('localStorage disabled');
        return this.data[key] || null;
      },
      removeItem(key) { 
        if (this.throwError) throw new Error('localStorage disabled');
        delete this.data[key];
      },
      clear() { 
        if (this.throwError) throw new Error('localStorage disabled');
        this.data = {};
      },
      get length() { return Object.keys(this.data).length; },
      key(index) { return Object.keys(this.data)[index] || null; },
      throwError: false,
      quotaExceeded: false
    };
    
    global.sessionStorage = {
      data: {},
      setItem(key, value) { this.data[key] = String(value); },
      getItem(key) { return this.data[key] || null; },
      removeItem(key) { delete this.data[key]; },
      clear() { this.data = {}; }
    };
    
    global.fetch = vi.fn();
    global.console = { ...originalConsole, error: vi.fn(), warn: vi.fn(), log: vi.fn() };
  });

  afterEach(() => {
    global.localStorage = originalLocalStorage;
    global.sessionStorage = originalSessionStorage;
    global.fetch = originalFetch;
    global.console = originalConsole;
    vi.clearAllMocks();
  });

  describe('Storage Availability Edge Cases', () => {
    it('should handle localStorage completely disabled (undefined)', () => {
      global.localStorage = undefined;
      
      const safeAutoSave = (data) => {
        try {
          if (typeof Storage !== 'undefined' && global.localStorage) {
            global.localStorage.setItem('heir_backup', JSON.stringify(data));
            return { success: true, method: 'localStorage' };
          }
          // Fallback to sessionStorage
          if (global.sessionStorage) {
            global.sessionStorage.setItem('heir_temp_backup', JSON.stringify(data));
            return { success: true, method: 'sessionStorage' };
          }
          return { success: false, error: 'No storage available' };
        } catch (error) {
          // In-memory fallback
          if (!global.heirInMemoryBackup) global.heirInMemoryBackup = {};
          global.heirInMemoryBackup.data = data;
          global.heirInMemoryBackup.timestamp = Date.now();
          return { success: true, method: 'memory', warning: 'Data will be lost on page refresh' };
        }
      };
      
      const testData = { assets: [{ id: 1, amount: '100' }] };
      const result = safeAutoSave(testData);
      
      expect(result.success).toBe(true);
      expect(result.method).toBe('sessionStorage');
      expect(global.sessionStorage.getItem('heir_temp_backup')).toBeTruthy();
    });

    it('should handle localStorage throwing errors on access', () => {
      global.localStorage.throwError = true;
      
      const testData = { beneficiaries: [{ id: 1, name: 'John' }] };
      
      const safeAutoSave = (data) => {
        try {
          global.localStorage.setItem('heir_backup', JSON.stringify(data));
          return { success: true, method: 'localStorage' };
        } catch (error) {
          try {
            global.sessionStorage.setItem('heir_temp_backup', JSON.stringify(data));
            return { success: true, method: 'sessionStorage' };
          } catch (sessionError) {
            return { success: false, error: 'All storage failed' };
          }
        }
      };
      
      const result = safeAutoSave(testData);
      expect(result.success).toBe(true);
      expect(result.method).toBe('sessionStorage');
    });

    it('should handle quota exceeded errors gracefully', () => {
      global.localStorage.quotaExceeded = true;
      
      const testData = { assets: Array.from({ length: 1000 }, (_, i) => ({ id: i, data: 'x'.repeat(1000) })) };
      
      const safeAutoSave = (data) => {
        try {
          global.localStorage.setItem('heir_backup', JSON.stringify(data));
          return { success: true, method: 'localStorage' };
        } catch (error) {
          if (error.name === 'QuotaExceededError' || error.message.includes('quota')) {
            // Try to clear old data and retry
            try {
              global.localStorage.removeItem('heir_old_backup');
              global.localStorage.setItem('heir_backup', JSON.stringify(data));
              return { success: true, method: 'localStorage', cleaned: true };
            } catch (retryError) {
              // Fallback to sessionStorage with reduced data
              const reducedData = { ...data, assets: data.assets.slice(0, 10) };
              global.sessionStorage.setItem('heir_temp_backup', JSON.stringify(reducedData));
              return { success: true, method: 'sessionStorage', reduced: true };
            }
          }
          throw error;
        }
      };
      
      const result = safeAutoSave(testData);
      expect(result.success).toBe(true);
      expect(result.method).toBe('sessionStorage');
      expect(result.reduced).toBe(true);
    });
  });

  describe('Data Corruption and Recovery', () => {
    it('should handle corrupted localStorage data', () => {
      global.localStorage.setItem('heir_draft_backup', 'invalid-json-{');
      
      const safeRestore = () => {
        try {
          const stored = global.localStorage.getItem('heir_draft_backup');
          if (!stored) return null;
          
          try {
            return JSON.parse(stored);
          } catch (parseError) {
            console.warn('Corrupted backup detected, attempting recovery');
            
            // Try to fix common JSON corruption
            let fixedData = stored
              .replace(/,\s*}/g, '}')  // Remove trailing commas
              .replace(/,\s*]/g, ']')  // Remove trailing commas in arrays
              .replace(/[""]/g, '"')   // Fix smart quotes
              .replace(/'/g, '"');     // Convert single quotes
            
            try {
              return JSON.parse(fixedData);
            } catch (fixError) {
              // Move corrupted data to quarantine
              global.localStorage.setItem('heir_corrupted_backup_' + Date.now(), stored);
              global.localStorage.removeItem('heir_draft_backup');
              console.error('Backup moved to quarantine due to corruption');
              return null;
            }
          }
        } catch (storageError) {
          console.error('Storage access failed');
          return null;
        }
      };
      
      const result = safeRestore();
      expect(result).toBeNull();
      expect(global.console.warn).toHaveBeenCalledWith('Corrupted backup detected, attempting recovery');
      expect(global.localStorage.getItem('heir_draft_backup')).toBeNull();
      expect(Object.keys(global.localStorage.data).some(key => key.startsWith('heir_corrupted_backup_'))).toBe(true);
    });

    it('should handle partial data corruption with field validation', () => {
      const partiallyCorruptedData = JSON.stringify({
        blockchain: 'evm',
        assets: [
          { id: 1, amount: '100', symbol: 'ETH' },
          { id: 2, amount: null, symbol: undefined, corrupted: true }
        ],
        beneficiaries: [
          { id: 1, name: 'John', address: '0x742d35cc6664bb4d4c9f3dedc7abE8a4D8F0fE7d', percentage: 50 },
          { id: 2, name: '', address: 'invalid', percentage: -10 }
        ]
      });
      
      global.localStorage.setItem('heir_draft_backup', partiallyCorruptedData);
      
      const safeRestoreWithValidation = () => {
        const stored = global.localStorage.getItem('heir_draft_backup');
        if (!stored) return null;
        
        try {
          const data = JSON.parse(stored);
          
          // Validate and clean data
          const cleaned = {
            blockchain: data.blockchain || 'evm',
            assets: (data.assets || []).filter(asset => 
              asset.id && 
              asset.amount && 
              !isNaN(parseFloat(asset.amount)) &&
              asset.symbol &&
              !asset.corrupted
            ),
            beneficiaries: (data.beneficiaries || []).filter(ben =>
              ben.id &&
              ben.name &&
              ben.name.trim().length > 0 &&
              ben.address &&
              ben.address.length > 10 &&
              ben.percentage &&
              ben.percentage > 0 &&
              ben.percentage <= 100
            )
          };
          
          // Check if significant data was lost
          const originalAssets = (data.assets || []).length;
          const originalBeneficiaries = (data.beneficiaries || []).length;
          const cleanedAssets = cleaned.assets.length;
          const cleanedBeneficiaries = cleaned.beneficiaries.length;
          
          if (originalAssets > 0 && cleanedAssets === 0) {
            throw new Error('All assets were corrupted');
          }
          if (originalBeneficiaries > 0 && cleanedBeneficiaries === 0) {
            throw new Error('All beneficiaries were corrupted');
          }
          
          return {
            data: cleaned,
            recovery: {
              assetsLost: originalAssets - cleanedAssets,
              beneficiariesLost: originalBeneficiaries - cleanedBeneficiaries
            }
          };
        } catch (error) {
          console.error('Data recovery failed:', error.message);
          return null;
        }
      };
      
      const result = safeRestoreWithValidation();
      expect(result).not.toBeNull();
      expect(result.data.assets).toHaveLength(1);
      expect(result.data.beneficiaries).toHaveLength(1);
      expect(result.recovery.assetsLost).toBe(1);
      expect(result.recovery.beneficiariesLost).toBe(1);
    });
  });

  describe('Concurrent Access and Race Conditions', () => {
    it('should handle multiple rapid save operations', async () => {
      let saveOperations = 0;
      const originalSetItem = global.localStorage.setItem;
      
      global.localStorage.setItem = function(key, value) {
        saveOperations++;
        // Simulate async storage operation
        return new Promise(resolve => {
          setTimeout(() => {
            originalSetItem.call(this, key, value);
            resolve();
          }, Math.random() * 10);
        });
      };
      
      const rapidSave = async (data, id) => {
        try {
          await global.localStorage.setItem('heir_draft_backup', JSON.stringify({
            ...data,
            lastSaveId: id,
            timestamp: Date.now()
          }));
          return { success: true, id };
        } catch (error) {
          return { success: false, id, error: error.message };
        }
      };
      
      // Simulate rapid saves from user typing
      const savePromises = Array.from({ length: 10 }, (_, i) => 
        rapidSave({ assets: [{ amount: `${i}` }] }, i)
      );
      
      const results = await Promise.allSettled(savePromises);
      expect(results.every(r => r.status === 'fulfilled')).toBe(true);
      expect(saveOperations).toBe(10);
      
      // Restore original method
      global.localStorage.setItem = originalSetItem;
    });

    it('should handle save operations during navigation/page unload', () => {
      let unloadHandlers = [];
      
      global.addEventListener = vi.fn((event, handler) => {
        if (event === 'beforeunload') {
          unloadHandlers.push(handler);
        }
      });
      
      const setupAutoSave = () => {
        const saveOnUnload = (event) => {
          const formData = { assets: [{ id: 1, amount: '100' }] };
          try {
            // Synchronous save required during unload
            global.localStorage.setItem('heir_emergency_backup', JSON.stringify({
              ...formData,
              emergencySave: true,
              timestamp: Date.now()
            }));
          } catch (error) {
            // Set a flag for next page load
            global.sessionStorage.setItem('heir_save_failed', 'true');
          }
        };
        
        global.addEventListener('beforeunload', saveOnUnload);
        return saveOnUnload;
      };
      
      const handler = setupAutoSave();
      expect(global.addEventListener).toHaveBeenCalledWith('beforeunload', handler);
      
      // Simulate page unload
      unloadHandlers.forEach(h => h(new Event('beforeunload')));
      
      const emergencyData = global.localStorage.getItem('heir_emergency_backup');
      expect(emergencyData).toBeTruthy();
      
      const parsed = JSON.parse(emergencyData);
      expect(parsed.emergencySave).toBe(true);
      expect(parsed.assets).toHaveLength(1);
    });
  });

  describe('Storage Size and Performance Edge Cases', () => {
    it('should handle extremely large form data efficiently', () => {
      const largeFormData = {
        blockchain: 'evm',
        assets: Array.from({ length: 1000 }, (_, i) => ({
          id: i,
          type: 'token',
          amount: `${(i + 1) * 1000}`,
          contractAddress: '0x' + 'a'.repeat(38) + i.toString(16).padStart(2, '0'),
          symbol: `TOKEN${i}`,
          decimals: 18,
          metadata: {
            name: `Token ${i}`,
            description: `This is token number ${i} with a long description that adds significant size to the data structure. `.repeat(10),
            image: `https://example.com/token${i}.jpg`,
            attributes: Array.from({ length: 20 }, (_, j) => ({
              trait_type: `Attribute ${j}`,
              value: `Value ${j} for token ${i}`
            }))
          }
        })),
        beneficiaries: Array.from({ length: 100 }, (_, i) => ({
          id: i,
          name: `Beneficiary ${i}`,
          address: '0x' + 'b'.repeat(38) + i.toString(16).padStart(2, '0'),
          percentage: 1, // 100 beneficiaries with 1% each
          relationship: 'family',
          notes: `Extended notes for beneficiary ${i}. `.repeat(50)
        }))
      };
      
      const performanceTest = () => {
        const startTime = performance.now();
        
        try {
          const serialized = JSON.stringify(largeFormData);
          const sizeKB = Math.round(serialized.length / 1024);
          
          if (sizeKB > 5120) { // > 5MB
            throw new Error('Data too large for localStorage');
          }
          
          global.localStorage.setItem('heir_large_backup', serialized);
          
          const retrieved = global.localStorage.getItem('heir_large_backup');
          const parsed = JSON.parse(retrieved);
          
          const endTime = performance.now();
          
          return {
            success: true,
            sizeKB,
            timeMs: endTime - startTime,
            assetsCount: parsed.assets.length,
            beneficiariesCount: parsed.beneficiaries.length
          };
        } catch (error) {
          return {
            success: false,
            error: error.message,
            timeMs: performance.now() - startTime
          };
        }
      };
      
      const result = performanceTest();
      expect(result.success).toBe(true);
      expect(result.sizeKB).toBeGreaterThan(100);
      expect(result.timeMs).toBeLessThan(1000); // Should complete within 1 second
      expect(result.assetsCount).toBe(1000);
      expect(result.beneficiariesCount).toBe(100);
    });

    it('should implement smart cleanup of old backups', () => {
      const maxBackups = 5;
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours
      
      // Setup multiple backups with different timestamps
      const now = Date.now();
      global.localStorage.setItem('heir_backup_1', JSON.stringify({ timestamp: now - (7 * 24 * 60 * 60 * 1000) })); // 7 days old
      global.localStorage.setItem('heir_backup_2', JSON.stringify({ timestamp: now - (2 * 60 * 60 * 1000) })); // 2 hours old
      global.localStorage.setItem('heir_backup_3', JSON.stringify({ timestamp: now - (12 * 60 * 60 * 1000) })); // 12 hours old
      global.localStorage.setItem('heir_backup_4', JSON.stringify({ timestamp: now - (30 * 60 * 1000) })); // 30 minutes old
      global.localStorage.setItem('heir_backup_5', JSON.stringify({ timestamp: now - (5 * 60 * 1000) })); // 5 minutes old
      global.localStorage.setItem('heir_backup_6', JSON.stringify({ timestamp: now - (1 * 60 * 1000) })); // 1 minute old
      global.localStorage.setItem('other_data', 'should not be affected');
      
      const cleanupOldBackups = () => {
        const backupKeys = [];
        for (let i = 0; i < global.localStorage.length; i++) {
          const key = global.localStorage.key(i);
          if (key && key.startsWith('heir_backup_')) {
            backupKeys.push(key);
          }
        }
        
        // Get backup data with timestamps
        const backups = backupKeys.map(key => {
          try {
            const data = JSON.parse(global.localStorage.getItem(key));
            return {
              key,
              timestamp: data.timestamp || 0
            };
          } catch {
            return { key, timestamp: 0 };
          }
        }).filter(Boolean);
        
        // Remove old backups (older than maxAge)
        const now = Date.now();
        let removedOld = 0;
        backups.forEach(backup => {
          if (now - backup.timestamp > maxAge) {
            global.localStorage.removeItem(backup.key);
            removedOld++;
          }
        });
        
        // Keep only the most recent backups
        const remaining = backups
          .filter(backup => now - backup.timestamp <= maxAge)
          .sort((a, b) => b.timestamp - a.timestamp);
        
        let removedExcess = 0;
        if (remaining.length > maxBackups) {
          const toRemove = remaining.slice(maxBackups);
          toRemove.forEach(backup => {
            global.localStorage.removeItem(backup.key);
            removedExcess++;
          });
        }
        
        return { removedOld, removedExcess };
      };
      
      const result = cleanupOldBackups();
      expect(result.removedOld).toBe(1); // Only backup_1 was older than 24 hours
      // After removing old, 5 remain (2-6), which equals maxBackups (5), so no excess
      expect(result.removedExcess).toBe(0);
      
      // Verify other data wasn't affected
      expect(global.localStorage.getItem('other_data')).toBe('should not be affected');
      
      // Count remaining backups
      let remainingBackups = 0;
      for (let i = 0; i < global.localStorage.length; i++) {
        const key = global.localStorage.key(i);
        if (key && key.startsWith('heir_backup_')) {
          remainingBackups++;
        }
      }
      expect(remainingBackups).toBe(5); // 6 original - 1 old = 5 remaining
    });
  });

  describe('Browser Compatibility Edge Cases', () => {
    it('should handle Safari private mode localStorage restrictions', () => {
      // Safari private mode throws on setItem but allows getItem
      global.localStorage.setItem = () => {
        throw new DOMException('QuotaExceededError: DOM Exception 22');
      };
      
      const safariPrivateModeFallback = (data) => {
        try {
          global.localStorage.setItem('test', 'test');
          global.localStorage.removeItem('test');
          // Normal localStorage works
          global.localStorage.setItem('heir_backup', JSON.stringify(data));
          return { success: true, method: 'localStorage' };
        } catch (error) {
          // Likely Safari private mode or storage disabled
          if (global.sessionStorage) {
            try {
              global.sessionStorage.setItem('heir_session_backup', JSON.stringify(data));
              return { 
                success: true, 
                method: 'sessionStorage',
                warning: 'Data will be lost when browser closes (private mode)'
              };
            } catch (sessionError) {
              // Both storage types failed, use memory
              if (!global.heirMemoryBackup) global.heirMemoryBackup = new Map();
              global.heirMemoryBackup.set('backup', data);
              return { 
                success: true, 
                method: 'memory',
                warning: 'Data will be lost on page refresh'
              };
            }
          }
          return { success: false, error: 'No storage available' };
        }
      };
      
      const testData = { assets: [{ id: 1, amount: '100' }] };
      const result = safariPrivateModeFallback(testData);
      
      expect(result.success).toBe(true);
      expect(result.method).toBe('sessionStorage');
      expect(result.warning).toContain('private mode');
    });

    it('should handle IE11 localStorage quirks', () => {
      // IE11 has quirky behavior with localStorage
      const originalJSON = JSON.stringify;
      global.JSON.stringify = function(obj, replacer, space) {
        if (obj === undefined) return 'undefined';
        if (typeof obj === 'function') return 'null';
        return originalJSON(obj, replacer, space);
      };
      
      const ie11SafeStorage = (data) => {
        try {
          // IE11 doesn't handle undefined values well
          const cleanData = JSON.parse(JSON.stringify(data, (key, value) => {
            if (value === undefined) return null;
            if (typeof value === 'function') return null;
            return value;
          }));
          
          const serialized = JSON.stringify(cleanData);
          global.localStorage.setItem('heir_ie11_backup', serialized);
          
          return { success: true, cleaned: true };
        } catch (error) {
          return { success: false, error: error.message };
        }
      };
      
      const testData = {
        assets: [{ id: 1, amount: '100', metadata: undefined }],
        undefinedField: undefined,
        functionField: () => {}
      };
      
      const result = ie11SafeStorage(testData);
      expect(result.success).toBe(true);
      expect(result.cleaned).toBe(true);
      
      const stored = global.localStorage.getItem('heir_ie11_backup');
      const parsed = JSON.parse(stored);
      expect(parsed.undefinedField).toBeNull();
      expect(parsed.functionField).toBeNull();
      expect(parsed.assets[0].metadata).toBeNull();
      
      // Restore original JSON.stringify
      global.JSON.stringify = originalJSON;
    });
  });
});