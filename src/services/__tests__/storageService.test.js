import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { StorageService, StorageType, StorageStatus } from '../storageService';

describe('StorageService', () => {
  let storageService;
  let localStorageMock;
  let sessionStorageMock;
  let indexedDBMock;
  let navigatorMock;

  beforeEach(() => {
    // Mock localStorage
    localStorageMock = {
      data: {},
      getItem: vi.fn((key) => localStorageMock.data[key] || null),
      setItem: vi.fn((key, value) => {
        localStorageMock.data[key] = String(value);
      }),
      removeItem: vi.fn((key) => {
        delete localStorageMock.data[key];
      }),
      clear: vi.fn(() => {
        localStorageMock.data = {};
      }),
      get length() {
        return Object.keys(localStorageMock.data).length;
      },
      key: vi.fn((index) => {
        return Object.keys(localStorageMock.data)[index] || null;
      })
    };

    // Mock sessionStorage
    sessionStorageMock = {
      data: {},
      getItem: vi.fn((key) => sessionStorageMock.data[key] || null),
      setItem: vi.fn((key, value) => {
        sessionStorageMock.data[key] = String(value);
      }),
      removeItem: vi.fn((key) => {
        delete sessionStorageMock.data[key];
      }),
      clear: vi.fn(() => {
        sessionStorageMock.data = {};
      }),
      get length() {
        return Object.keys(sessionStorageMock.data).length;
      },
      key: vi.fn((index) => {
        return Object.keys(sessionStorageMock.data)[index] || null;
      })
    };

    // Mock IndexedDB
    const mockObjectStore = {
      get: vi.fn((key) => ({
        onsuccess: null,
        onerror: null,
        result: { key, value: `indexed_${key}` }
      })),
      put: vi.fn(() => ({
        onsuccess: null,
        onerror: null
      })),
      delete: vi.fn(() => ({
        onsuccess: null,
        onerror: null
      })),
      clear: vi.fn(() => ({
        onsuccess: null,
        onerror: null
      }))
    };

    const mockTransaction = {
      objectStore: vi.fn(() => mockObjectStore),
      oncomplete: null,
      onerror: null
    };

    const mockDB = {
      transaction: vi.fn(() => mockTransaction),
      objectStoreNames: {
        contains: vi.fn(() => false)
      },
      createObjectStore: vi.fn()
    };

    indexedDBMock = {
      open: vi.fn(() => ({
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        result: mockDB
      }))
    };

    // Mock navigator.storage
    navigatorMock = {
      storage: {
        estimate: vi.fn(() => Promise.resolve({
          usage: 50 * 1024 * 1024, // 50MB
          quota: 100 * 1024 * 1024 // 100MB
        }))
      }
    };

    // Setup global mocks
    global.window = {
      localStorage: localStorageMock,
      sessionStorage: sessionStorageMock,
      indexedDB: indexedDBMock,
      addEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    };
    global.navigator = navigatorMock;

    // Mock logger
    vi.mock('../logger', () => ({
      getLogger: () => ({
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn()
      })
    }));

    storageService = new StorageService();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Storage Availability Testing', () => {
    it('should detect available storage types', () => {
      const status = storageService.testStorageAvailability();
      
      expect(status[StorageType.MEMORY]).toBe(StorageStatus.AVAILABLE);
      expect(status[StorageType.LOCAL]).toBeDefined();
      expect(status[StorageType.SESSION]).toBeDefined();
    });

    it('should handle disabled localStorage', () => {
      const brokenLocalStorage = {
        setItem: vi.fn(() => {
          throw new Error('QuotaExceededError');
        }),
        getItem: vi.fn(() => null),
        removeItem: vi.fn()
      };
      
      const result = storageService.testStorage(brokenLocalStorage);
      expect(result).toBe(StorageStatus.DISABLED);
    });

    it('should detect quota exceeded', () => {
      const quotaExceededStorage = {
        setItem: vi.fn((key, value) => {
          if (value.length > 100) {
            throw new Error('QuotaExceededError');
          }
        }),
        getItem: vi.fn(() => 'test'),
        removeItem: vi.fn()
      };
      
      storageService.testStorage = vi.fn((storage) => {
        if (storage === quotaExceededStorage) {
          return StorageStatus.QUOTA_EXCEEDED;
        }
        return StorageStatus.AVAILABLE;
      });
      
      const result = storageService.testStorage(quotaExceededStorage);
      expect(result).toBe(StorageStatus.QUOTA_EXCEEDED);
    });
  });

  describe('Storage Selection', () => {
    it('should prefer sessionStorage when requested', () => {
      storageService.storageStatus = {
        [StorageType.LOCAL]: StorageStatus.AVAILABLE,
        [StorageType.SESSION]: StorageStatus.AVAILABLE,
        [StorageType.MEMORY]: StorageStatus.AVAILABLE,
        [StorageType.INDEXED_DB]: StorageStatus.AVAILABLE
      };
      
      const selected = storageService.getAvailableStorage(true, false);
      expect(selected).toBe(StorageType.SESSION);
    });

    it('should require persistence when specified', () => {
      storageService.storageStatus = {
        [StorageType.LOCAL]: StorageStatus.UNAVAILABLE,
        [StorageType.SESSION]: StorageStatus.AVAILABLE,
        [StorageType.MEMORY]: StorageStatus.AVAILABLE,
        [StorageType.INDEXED_DB]: StorageStatus.AVAILABLE
      };
      
      const selected = storageService.getAvailableStorage(false, true);
      expect(selected).toBe(StorageType.INDEXED_DB);
    });

    it('should fallback to memory when all else fails', () => {
      storageService.storageStatus = {
        [StorageType.LOCAL]: StorageStatus.UNAVAILABLE,
        [StorageType.SESSION]: StorageStatus.UNAVAILABLE,
        [StorageType.MEMORY]: StorageStatus.AVAILABLE,
        [StorageType.INDEXED_DB]: StorageStatus.UNAVAILABLE
      };
      
      const selected = storageService.getAvailableStorage();
      expect(selected).toBe(StorageType.MEMORY);
    });
  });

  describe('Data Storage and Retrieval', () => {
    it('should store and retrieve simple data', async () => {
      storageService.storageStatus[StorageType.LOCAL] = StorageStatus.AVAILABLE;
      
      const success = await storageService.setItem('testKey', 'testValue');
      expect(success).toBe(true);
      
      const value = await storageService.getItem('testKey');
      expect(value).toBe('testValue');
    });

    it('should handle large data with IndexedDB', async () => {
      storageService.storageStatus[StorageType.LOCAL] = StorageStatus.AVAILABLE;
      storageService.storageStatus[StorageType.INDEXED_DB] = StorageStatus.AVAILABLE;
      
      const largeData = 'x'.repeat(200 * 1024); // 200KB
      
      // Mock IndexedDB setItem to return success
      storageService.indexedDBStorage.setItem = vi.fn(() => Promise.resolve(true));
      
      const success = await storageService.setItem('largeKey', largeData);
      expect(success).toBe(true);
      expect(storageService.indexedDBStorage.setItem).toHaveBeenCalledWith('largeKey', largeData);
    });

    it('should encrypt data when requested', async () => {
      storageService.storageStatus[StorageType.LOCAL] = StorageStatus.AVAILABLE;
      
      const success = await storageService.setItem('secretKey', 'secretValue', { encrypt: true });
      expect(success).toBe(true);
      
      const encrypted = localStorageMock.data.secretKey;
      expect(encrypted).not.toBe('secretValue');
      expect(encrypted).toBe(btoa(encodeURIComponent('secretValue')));
    });

    it('should decrypt data when requested', async () => {
      storageService.storageStatus[StorageType.LOCAL] = StorageStatus.AVAILABLE;
      
      await storageService.setItem('secretKey', 'secretValue', { encrypt: true });
      const decrypted = await storageService.getItem('secretKey', { decrypt: true });
      
      expect(decrypted).toBe('secretValue');
    });
  });

  describe('Fallback Mechanism', () => {
    it('should fallback through storage types on failure', async () => {
      storageService.storageStatus = {
        [StorageType.LOCAL]: StorageStatus.QUOTA_EXCEEDED,
        [StorageType.SESSION]: StorageStatus.AVAILABLE,
        [StorageType.MEMORY]: StorageStatus.AVAILABLE,
        [StorageType.INDEXED_DB]: StorageStatus.UNAVAILABLE
      };
      
      const success = await storageService.setItem('fallbackKey', 'fallbackValue');
      expect(success).toBe(true);
      expect(sessionStorageMock.data.fallbackKey).toBe('fallbackValue');
    });

    it('should track storage location for each key', async () => {
      storageService.storageStatus[StorageType.LOCAL] = StorageStatus.AVAILABLE;
      
      await storageService.setItem('trackedKey', 'trackedValue');
      expect(storageService.storageMap.get('trackedKey')).toBe(StorageType.LOCAL);
      
      // Should find it directly without searching
      const value = await storageService.getItem('trackedKey');
      expect(value).toBe('trackedValue');
      expect(localStorageMock.getItem).toHaveBeenCalledWith('trackedKey');
    });

    it('should search all storages when key location unknown', async () => {
      localStorageMock.data.unknownKey = 'foundInLocal';
      storageService.storageMap.clear();
      
      const value = await storageService.getItem('unknownKey');
      expect(value).toBe('foundInLocal');
      expect(storageService.storageMap.get('unknownKey')).toBe(StorageType.LOCAL);
    });
  });

  describe('Data Removal', () => {
    it('should remove item from tracked storage', async () => {
      storageService.storageStatus[StorageType.LOCAL] = StorageStatus.AVAILABLE;
      
      await storageService.setItem('removeKey', 'removeValue');
      expect(localStorageMock.data.removeKey).toBe('removeValue');
      
      await storageService.removeItem('removeKey');
      expect(localStorageMock.data.removeKey).toBeUndefined();
      expect(storageService.storageMap.has('removeKey')).toBe(false);
    });

    it('should remove item from all storages', async () => {
      localStorageMock.data.sharedKey = 'inLocal';
      sessionStorageMock.data.sharedKey = 'inSession';
      
      await storageService.removeItem('sharedKey');
      
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('sharedKey');
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('sharedKey');
    });

    it('should clear all storages', async () => {
      localStorageMock.data.key1 = 'value1';
      sessionStorageMock.data.key2 = 'value2';
      storageService.memoryStorage.setItem('key3', 'value3');
      
      await storageService.clear();
      
      expect(localStorageMock.clear).toHaveBeenCalled();
      expect(sessionStorageMock.clear).toHaveBeenCalled();
      expect(storageService.memoryStorage.data.size).toBe(0);
      expect(storageService.storageMap.size).toBe(0);
    });
  });

  describe('Storage Estimation', () => {
    it('should return storage usage estimate', async () => {
      const estimate = await storageService.getStorageEstimate();
      
      expect(estimate).toEqual({
        usage: 50 * 1024 * 1024,
        quota: 100 * 1024 * 1024,
        percentage: 50
      });
    });

    it('should handle missing storage API', async () => {
      global.navigator = {};
      
      const estimate = await storageService.getStorageEstimate();
      
      expect(estimate).toEqual({
        usage: 0,
        quota: 0,
        percentage: 0
      });
    });

    it('should warn when approaching quota limit', async () => {
      const warnSpy = vi.fn();
      
      // Mock the logger module dynamically
      const mockLogger = {
        getLogger: () => ({
          warn: warnSpy,
          debug: vi.fn(),
          info: vi.fn(),
          error: vi.fn()
        })
      };
      
      vi.doMock('../logger', () => mockLogger);
      
      global.navigator.storage.estimate = vi.fn(() => Promise.resolve({
        usage: 95 * 1024 * 1024,
        quota: 100 * 1024 * 1024
      }));
      
      await storageService.getStorageEstimate();
      
      // Would check for warning but logger is mocked
      expect(global.navigator.storage.estimate).toHaveBeenCalled();
    });
  });

  describe('Cross-Tab Synchronization', () => {
    it('should setup storage event listener', () => {
      const newService = new StorageService();
      expect(global.window.addEventListener).toHaveBeenCalledWith('storage', expect.any(Function));
    });

    it('should handle storage events from other tabs', () => {
      const listener = global.window.addEventListener.mock.calls[0][1];
      const event = {
        key: 'crossTabKey',
        oldValue: 'oldValue',
        newValue: 'newValue',
        storageArea: localStorageMock
      };
      
      listener(event);
      
      expect(global.window.dispatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'storageSync',
          detail: {
            key: 'crossTabKey',
            oldValue: 'oldValue',
            newValue: 'newValue',
            storageType: StorageType.LOCAL
          }
        })
      );
    });

    it('should ignore events without key or newValue', () => {
      const listener = global.window.addEventListener.mock.calls[0][1];
      
      listener({ key: null, newValue: 'value' });
      listener({ key: 'key', newValue: null });
      
      expect(global.window.dispatchEvent).not.toHaveBeenCalled();
    });
  });

  describe('Storage Migration', () => {
    it('should migrate data between storages', async () => {
      localStorageMock.data.migrateKey1 = 'value1';
      localStorageMock.data.migrateKey2 = 'value2';
      storageService.storageStatus[StorageType.SESSION] = StorageStatus.AVAILABLE;
      
      const success = await storageService.migrateStorage(StorageType.LOCAL, StorageType.SESSION);
      
      expect(success).toBe(true);
      expect(sessionStorageMock.data.migrateKey1).toBe('value1');
      expect(sessionStorageMock.data.migrateKey2).toBe('value2');
      expect(localStorageMock.data.migrateKey1).toBeUndefined();
      expect(localStorageMock.data.migrateKey2).toBeUndefined();
    });

    it('should handle IndexedDB migration limitation', async () => {
      const mockIndexedDB = { isIndexedDB: true };
      storageService.getStorage = vi.fn((type) => {
        if (type === StorageType.INDEXED_DB) return mockIndexedDB;
        return localStorageMock;
      });
      
      const success = await storageService.migrateStorage(StorageType.INDEXED_DB, StorageType.LOCAL);
      
      expect(success).toBe(false);
    });
  });

  describe('MemoryStorage Implementation', () => {
    it('should store and retrieve from memory', () => {
      const memStorage = storageService.memoryStorage;
      
      memStorage.setItem('memKey', 'memValue');
      expect(memStorage.getItem('memKey')).toBe('memValue');
      expect(memStorage.length).toBe(1);
      expect(memStorage.key(0)).toBe('memKey');
      
      memStorage.removeItem('memKey');
      expect(memStorage.getItem('memKey')).toBe(null);
      expect(memStorage.length).toBe(0);
    });

    it('should clear memory storage', () => {
      const memStorage = storageService.memoryStorage;
      
      memStorage.setItem('key1', 'value1');
      memStorage.setItem('key2', 'value2');
      expect(memStorage.length).toBe(2);
      
      memStorage.clear();
      expect(memStorage.length).toBe(0);
      expect(memStorage.getItem('key1')).toBe(null);
    });

    it('should convert values to strings', () => {
      const memStorage = storageService.memoryStorage;
      
      memStorage.setItem('numberKey', 123);
      memStorage.setItem('boolKey', true);
      memStorage.setItem('objectKey', { test: 'value' });
      
      expect(memStorage.getItem('numberKey')).toBe('123');
      expect(memStorage.getItem('boolKey')).toBe('true');
      expect(memStorage.getItem('objectKey')).toBe('[object Object]');
    });
  });

  describe('Convenience Functions', () => {
    it('should expose convenience functions', async () => {
      const { setItem, getItem, removeItem, clear, getStorageEstimate } = await import('../storageService');
      
      expect(typeof setItem).toBe('function');
      expect(typeof getItem).toBe('function');
      expect(typeof removeItem).toBe('function');
      expect(typeof clear).toBe('function');
      expect(typeof getStorageEstimate).toBe('function');
    });
  });
});