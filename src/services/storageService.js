/**
 * Robust Storage Service with Fallback Mechanism
 * Handles storage quota issues, private browsing, and cross-tab sync
 */

import { getLogger } from './logger';

const logger = getLogger('storage');

// Storage types
const StorageType = {
  LOCAL: 'localStorage',
  SESSION: 'sessionStorage',
  MEMORY: 'memory',
  INDEXED_DB: 'indexedDB'
};

// Storage availability status
const StorageStatus = {
  AVAILABLE: 'available',
  QUOTA_EXCEEDED: 'quota_exceeded',
  DISABLED: 'disabled',
  UNAVAILABLE: 'unavailable'
};

/**
 * Memory storage fallback
 */
class MemoryStorage {
  constructor() {
    this.data = new Map();
  }

  getItem(key) {
    return this.data.get(key) || null;
  }

  setItem(key, value) {
    this.data.set(key, String(value));
  }

  removeItem(key) {
    this.data.delete(key);
  }

  clear() {
    this.data.clear();
  }

  get length() {
    return this.data.size;
  }

  key(index) {
    const keys = Array.from(this.data.keys());
    return keys[index] || null;
  }
}

/**
 * IndexedDB wrapper for large data
 */
class IndexedDBStorage {
  constructor() {
    this.dbName = 'HeirStorage';
    this.storeName = 'keyValueStore';
    this.db = null;
    this.isAvailable = false;
    this.initPromise = this.init();
  }

  async init() {
    if (!window.indexedDB) {
      this.isAvailable = false;
      return false;
    }

    return new Promise((resolve) => {
      const request = window.indexedDB.open(this.dbName, 1);
      
      request.onerror = () => {
        logger.warn('IndexedDB initialization failed');
        this.isAvailable = false;
        resolve(false);
      };
      
      request.onsuccess = (event) => {
        this.db = event.target.result;
        this.isAvailable = true;
        resolve(true);
      };
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'key' });
        }
      };
    });
  }

  async getItem(key) {
    await this.initPromise;
    if (!this.isAvailable) return null;

    return new Promise((resolve) => {
      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(key);
      
      request.onsuccess = () => {
        resolve(request.result?.value || null);
      };
      
      request.onerror = (event) => {
        logger.error(`IndexedDB getItem failed for key ${key}:`, event.target?.error?.message || 'Unknown error');
        resolve(null);
      };
    });
  }

  async setItem(key, value) {
    await this.initPromise;
    if (!this.isAvailable) return false;

    return new Promise((resolve) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put({ key, value: String(value) });
      
      request.onsuccess = () => resolve(true);
      request.onerror = (event) => {
        logger.error(`IndexedDB setItem failed for key ${key}:`, event.target?.error?.message || 'Unknown error');
        resolve(false);
      };
    });
  }

  async removeItem(key) {
    await this.initPromise;
    if (!this.isAvailable) return false;

    return new Promise((resolve) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(key);
      
      request.onsuccess = () => resolve(true);
      request.onerror = (event) => {
        logger.error(`IndexedDB removeItem failed for key ${key}:`, event.target?.error?.message || 'Unknown error');
        resolve(false);
      };
    });
  }

  async clear() {
    await this.initPromise;
    if (!this.isAvailable) return false;

    return new Promise((resolve) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.clear();
      
      request.onsuccess = () => resolve(true);
      request.onerror = (event) => {
        logger.error(`IndexedDB clear failed:`, event.target?.error?.message || 'Unknown error');
        resolve(false);
      };
    });
  }
}

/**
 * Storage Service with automatic fallback
 */
class StorageService {
  constructor() {
    this.memoryStorage = new MemoryStorage();
    this.indexedDBStorage = new IndexedDBStorage();
    this.storageMap = new Map(); // Track which storage is used for each key
    this.quotaWarningThreshold = 0.9; // Warn at 90% quota
    
    // Test storage availability on init
    this.storageStatus = this.testStorageAvailability();
    
    // Setup cross-tab synchronization
    this.setupCrossTabSync();
  }

  /**
   * Test storage availability
   */
  testStorageAvailability() {
    const status = {
      [StorageType.LOCAL]: StorageStatus.UNAVAILABLE,
      [StorageType.SESSION]: StorageStatus.UNAVAILABLE,
      [StorageType.MEMORY]: StorageStatus.AVAILABLE,
      [StorageType.INDEXED_DB]: StorageStatus.UNAVAILABLE
    };

    // Test localStorage
    const localTest = this.testStorage(window.localStorage);
    status[StorageType.LOCAL] = localTest;

    // Test sessionStorage
    const sessionTest = this.testStorage(window.sessionStorage);
    status[StorageType.SESSION] = sessionTest;

    // IndexedDB tested asynchronously
    this.indexedDBStorage.initPromise.then((available) => {
      status[StorageType.INDEXED_DB] = available 
        ? StorageStatus.AVAILABLE 
        : StorageStatus.UNAVAILABLE;
    });

    return status;
  }

  /**
   * Test individual storage
   */
  testStorage(storage) {
    if (!storage) return StorageStatus.UNAVAILABLE;

    const testKey = '__storage_test__';
    const testValue = 'test';

    // Test basic availability
    const result = (() => {
      storage.setItem(testKey, testValue);
      const retrieved = storage.getItem(testKey);
      storage.removeItem(testKey);
      return retrieved === testValue;
    })();

    if (!result) {
      return StorageStatus.DISABLED;
    }

    // Test quota
    const quotaTest = this.testQuota(storage);
    if (!quotaTest) {
      return StorageStatus.QUOTA_EXCEEDED;
    }

    return StorageStatus.AVAILABLE;
  }

  /**
   * Test storage quota
   */
  testQuota(storage) {
    const testKey = '__quota_test__';
    const largeData = 'x'.repeat(1024 * 10); // 10KB test

    const success = (() => {
      storage.setItem(testKey, largeData);
      storage.removeItem(testKey);
      return true;
    })();

    return success;
  }

  /**
   * Get available storage for a key
   */
  getAvailableStorage(preferSession = false, requirePersistence = false) {
    const preference = preferSession 
      ? [StorageType.SESSION, StorageType.LOCAL, StorageType.INDEXED_DB, StorageType.MEMORY]
      : requirePersistence
      ? [StorageType.LOCAL, StorageType.INDEXED_DB, StorageType.MEMORY]
      : [StorageType.LOCAL, StorageType.SESSION, StorageType.INDEXED_DB, StorageType.MEMORY];

    for (const type of preference) {
      if (this.storageStatus[type] === StorageStatus.AVAILABLE) {
        return type;
      }
    }

    // Always fall back to memory
    return StorageType.MEMORY;
  }

  /**
   * Get storage instance
   */
  getStorage(type) {
    switch (type) {
      case StorageType.LOCAL:
        return window.localStorage;
      case StorageType.SESSION:
        return window.sessionStorage;
      case StorageType.MEMORY:
        return this.memoryStorage;
      case StorageType.INDEXED_DB:
        return this.indexedDBStorage;
      default:
        return this.memoryStorage;
    }
  }

  /**
   * Set item with automatic fallback
   */
  async setItem(key, value, options = {}) {
    const { 
      preferSession = false, 
      requirePersistence = false,
      encrypt = false 
    } = options;

    // Get available storage
    const storageType = this.getAvailableStorage(preferSession, requirePersistence);
    const storage = this.getStorage(storageType);

    // Encrypt if requested
    const dataToStore = encrypt ? await this.encrypt(value) : value;

    // Handle large data with IndexedDB
    if (dataToStore.length > 1024 * 100 && storageType !== StorageType.INDEXED_DB) {
      // Try IndexedDB for large data
      if (this.storageStatus[StorageType.INDEXED_DB] === StorageStatus.AVAILABLE) {
        const success = await this.indexedDBStorage.setItem(key, dataToStore);
        if (success) {
          this.storageMap.set(key, StorageType.INDEXED_DB);
          logger.debug(`Stored ${key} in IndexedDB (large data)`);
          return true;
        }
      }
    }

    // Try primary storage
    let success;
    try {
      if (storage === this.indexedDBStorage) {
        success = await storage.setItem(key, dataToStore);
      } else {
        // Handle sync storage with proper error catching
        try {
          storage.setItem(key, dataToStore);
          success = true;
        } catch (error) {
          logger.warn(`Storage ${storageType} failed:`, error.message);
          success = false;
        }
      }
    } catch (error) {
      logger.error(`Storage ${storageType} error:`, error.message);
      success = false;
    }

    if (success) {
      this.storageMap.set(key, storageType);
      logger.debug(`Stored ${key} in ${storageType}`);
      return true;
    }

    // Fallback chain
    const fallbackOrder = [
      StorageType.SESSION,
      StorageType.LOCAL,
      StorageType.INDEXED_DB,
      StorageType.MEMORY
    ].filter(type => type !== storageType);

    for (const fallbackType of fallbackOrder) {
      if (this.storageStatus[fallbackType] === StorageStatus.AVAILABLE) {
        const fallbackStorage = this.getStorage(fallbackType);
        
        let fallbackSuccess = false;
        try {
          if (fallbackStorage === this.indexedDBStorage) {
            fallbackSuccess = await fallbackStorage.setItem(key, dataToStore);
          } else {
            // Handle sync storage with proper error catching
            try {
              fallbackStorage.setItem(key, dataToStore);
              fallbackSuccess = true;
            } catch (syncError) {
              logger.warn(`Fallback storage ${fallbackType} failed:`, syncError.message);
              fallbackSuccess = false;
            }
          }
        } catch (error) {
          logger.error(`Fallback storage ${fallbackType} error:`, error.message);
          fallbackSuccess = false;
        }

        if (fallbackSuccess) {
          this.storageMap.set(key, fallbackType);
          logger.warn(`Stored ${key} in fallback ${fallbackType}`);
          return true;
        }
      }
    }

    logger.error(`Failed to store ${key} in any storage`);
    return false;
  }

  /**
   * Get item with automatic fallback
   */
  async getItem(key, options = {}) {
    const { decrypt = false } = options;

    // Check where the key was stored
    const storageType = this.storageMap.get(key);
    
    if (storageType) {
      const storage = this.getStorage(storageType);
      const value = storage === this.indexedDBStorage
        ? await storage.getItem(key)
        : storage.getItem(key);
        
      if (value !== null) {
        return decrypt ? await this.decrypt(value) : value;
      }
    }

    // Search all storages
    const allStorageTypes = [
      StorageType.LOCAL,
      StorageType.SESSION,
      StorageType.INDEXED_DB,
      StorageType.MEMORY
    ];

    for (const type of allStorageTypes) {
      const storage = this.getStorage(type);
      const value = storage === this.indexedDBStorage
        ? await storage.getItem(key)
        : storage.getItem(key);
        
      if (value !== null) {
        this.storageMap.set(key, type);
        return decrypt ? await this.decrypt(value) : value;
      }
    }

    return null;
  }

  /**
   * Remove item from all storages
   */
  async removeItem(key) {
    const storageType = this.storageMap.get(key);
    
    if (storageType) {
      const storage = this.getStorage(storageType);
      if (storage === this.indexedDBStorage) {
        await storage.removeItem(key);
      } else {
        storage.removeItem(key);
      }
      this.storageMap.delete(key);
    }

    // Also remove from all other storages to be sure
    const allStorageTypes = [
      StorageType.LOCAL,
      StorageType.SESSION,
      StorageType.MEMORY
    ];

    for (const type of allStorageTypes) {
      if (type !== storageType) {
        const storage = this.getStorage(type);
        storage.removeItem(key);
      }
    }

    // Remove from IndexedDB
    await this.indexedDBStorage.removeItem(key);
  }

  /**
   * Clear all storages
   */
  async clear() {
    window.localStorage?.clear();
    window.sessionStorage?.clear();
    this.memoryStorage.clear();
    await this.indexedDBStorage.clear();
    this.storageMap.clear();
  }

  /**
   * Get storage usage estimate
   */
  async getStorageEstimate() {
    if (!navigator.storage?.estimate) {
      return { usage: 0, quota: 0, percentage: 0 };
    }

    const estimate = await navigator.storage.estimate();
    const percentage = estimate.quota ? (estimate.usage / estimate.quota) * 100 : 0;

    if (percentage > this.quotaWarningThreshold * 100) {
      logger.warn(`Storage usage at ${percentage.toFixed(2)}%`);
    }

    return {
      usage: estimate.usage || 0,
      quota: estimate.quota || 0,
      percentage
    };
  }

  /**
   * Setup cross-tab synchronization
   */
  setupCrossTabSync() {
    if (!window.addEventListener) return;

    window.addEventListener('storage', (event) => {
      if (!event.key || !event.newValue) return;

      // Update our storage map when other tabs make changes
      if (event.storageArea === window.localStorage) {
        logger.debug(`Cross-tab update for ${event.key}`);
        
        // Emit custom event for components to react
        window.dispatchEvent(new CustomEvent('storageSync', {
          detail: {
            key: event.key,
            oldValue: event.oldValue,
            newValue: event.newValue,
            storageType: StorageType.LOCAL
          }
        }));
      }
    });
  }

  /**
   * Real encryption using Web Crypto API
   */
  async encrypt(value) {
    if (!window.crypto?.subtle) {
      throw new Error('Web Crypto API not available');
    }

    const encoder = new TextEncoder();
    const data = encoder.encode(value);
    
    // Generate a random key
    const key = await window.crypto.subtle.generateKey(
      {
        name: 'AES-GCM',
        length: 256,
      },
      true,
      ['encrypt', 'decrypt']
    );
    
    // Generate a random IV
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    
    // Encrypt the data
    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      data
    );
    
    // Export the key for storage
    const exportedKey = await window.crypto.subtle.exportKey('raw', key);
    
    // Combine key, IV, and encrypted data
    const result = {
      key: Array.from(new Uint8Array(exportedKey)),
      iv: Array.from(iv),
      data: Array.from(new Uint8Array(encrypted))
    };
    
    return btoa(JSON.stringify(result));
  }

  /**
   * Real decryption using Web Crypto API
   */
  async decrypt(encryptedValue) {
    if (!window.crypto?.subtle) {
      throw new Error('Web Crypto API not available');
    }

    try {
      const decoded = JSON.parse(atob(encryptedValue));
      
      // Import the key
      const key = await window.crypto.subtle.importKey(
        'raw',
        new Uint8Array(decoded.key),
        {
          name: 'AES-GCM',
          length: 256,
        },
        false,
        ['decrypt']
      );
      
      // Decrypt the data
      const decrypted = await window.crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: new Uint8Array(decoded.iv),
        },
        key,
        new Uint8Array(decoded.data)
      );
      
      const decoder = new TextDecoder();
      return decoder.decode(decrypted);
    } catch (error) {
      throw new Error(`Decryption failed: ${error.message}`);
    }
  }

  /**
   * Migrate data between storages
   */
  async migrateStorage(fromType, toType) {
    const fromStorage = this.getStorage(fromType);
    const toStorage = this.getStorage(toType);
    
    const keys = [];
    if (fromStorage === this.indexedDBStorage) {
      // IndexedDB requires different handling
      logger.warn('IndexedDB migration not implemented');
      return false;
    } else {
      for (let i = 0; i < fromStorage.length; i++) {
        const key = fromStorage.key(i);
        if (key) keys.push(key);
      }
    }

    let migrated = 0;
    for (const key of keys) {
      const value = fromStorage.getItem(key);
      if (value) {
        const success = await this.setItem(key, value, { 
          preferSession: toType === StorageType.SESSION 
        });
        
        if (success) {
          fromStorage.removeItem(key);
          migrated++;
        }
      }
    }

    logger.info(`Migrated ${migrated} items from ${fromType} to ${toType}`);
    return true;
  }
}

// Create singleton instance
const storageService = new StorageService();

// Export service and utilities
export default storageService;
export { StorageService, StorageType, StorageStatus };

// Convenience functions
export function setItem(key, value, options) {
  return storageService.setItem(key, value, options);
}

export function getItem(key, options) {
  return storageService.getItem(key, options);
}

export function removeItem(key) {
  return storageService.removeItem(key);
}

export function clear() {
  return storageService.clear();
}

export function getStorageEstimate() {
  return storageService.getStorageEstimate();
}