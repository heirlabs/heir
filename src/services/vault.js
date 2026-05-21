import { API } from '../config';
import { CsrfService } from './csrf';

// Encryption Constants
const SALT_LENGTH = 16; // bytes
const IV_LENGTH = 12; // bytes (AES-GCM)
const ITERATIONS = 100000;
const ALGORITHM = 'AES-GCM';
const HASH = 'SHA-256';

// Configurable timeouts and TTLs (can be overridden via environment or user preferences)
const CONFIG = {
  VAULT_TTL_MS: parseInt(import.meta.env.VITE_VAULT_TTL_MS) || (24 * 60 * 60 * 1000), // 24 hours
  TOKEN_REFRESH_DELAY_MS: parseInt(import.meta.env.VITE_TOKEN_REFRESH_DELAY_MS) || (45 * 60 * 1000), // 45 minutes
  SESSION_CACHE_TTL_MS: parseInt(import.meta.env.VITE_SESSION_CACHE_TTL_MS) || 30000, // 30 seconds
  VAULT_CACHE_TTL_MS: parseInt(import.meta.env.VITE_VAULT_CACHE_TTL_MS) || (24 * 60 * 60 * 1000), // 24 hours
  MAGIC_LINK_TIMEOUT_MS: parseInt(import.meta.env.VITE_MAGIC_LINK_TIMEOUT_MS) || 30000, // 30 seconds
};

// Utils
const enc = new TextEncoder();
const dec = new TextDecoder();

// API Configuration Validation
const validateApiConfig = () => {
  const requiredEnvVars = {
    'VITE_API_URL': import.meta.env.VITE_API_URL,
    'API.URL': API.URL
  };
  
  const missing = [];
  const invalid = [];
  
  for (const [name, value] of Object.entries(requiredEnvVars)) {
    if (!value) {
      missing.push(name);
    } else if (!value.startsWith('http')) {
      invalid.push(`${name}: ${value}`);
    }
  }
  
  if (missing.length > 0) {
    throw new Error(`Missing required API configuration: ${missing.join(', ')}`);
  }
  
  if (invalid.length > 0) {
    throw new Error(`Invalid API URLs (must start with http): ${invalid.join(', ')}`);
  }
  
  // Validate that we're not accidentally pointing to localhost in production
  if (import.meta.env.PROD && API.URL.includes('localhost')) {
    throw new Error('Production build cannot use localhost API URLs');
  }
};

// Runtime validation for security-critical operations
const validateSecurityContext = (operation, requirements = {}) => {
  const context = {
    hasSecureContext: window.isSecureContext,
    hasCrypto: !!window.crypto?.subtle,
    hasStorage: !!window.localStorage && !!window.sessionStorage,
    cookiesEnabled: navigator.cookieEnabled,
    operation
  };
  
  // Essential requirements for all operations
  if (!context.hasSecureContext) {
    throw new Error('Secure context (HTTPS) required for cryptographic operations');
  }
  
  if (!context.hasCrypto) {
    throw new Error('Web Crypto API not available - browser may be too old');
  }
  
  if (!context.hasStorage) {
    throw new Error('Local storage not available - required for session management');
  }
  
  if (!context.cookiesEnabled && requirements.requiresCookies !== false) {
    throw new Error('Cookies must be enabled for authentication');
  }
  
  return context;
};

// Production error logging utility
const logError = (context, error, metadata = {}) => {
  const errorLog = {
    timestamp: new Date().toISOString(),
    context,
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack
    },
    metadata,
    userAgent: navigator.userAgent,
    url: window.location.href
  };
  
  // In production, send to error tracking service
  if (import.meta.env.PROD) {
    // Replace with your error tracking service (Sentry, LogRocket, etc.)
    console.error('[VAULT_ERROR]', errorLog);
    // TODO: Send to external error tracking service
  } else {
    console.error(`[${context}]`, error, metadata);
  }
};

const createSessionError = (code, message, metadata = {}) => {
  const error = new Error(message);
  error.code = code;
  Object.assign(error, metadata);
  return error;
};

const buffToHex = (buf) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
const hexToBuff = (hex) => new Uint8Array(hex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));

// Storage utility - handles both session and localStorage with fallbacks
const Storage = {
  set(key, value, useSession = true) {
    const stores = useSession ? [sessionStorage, localStorage] : [localStorage];
    const fallbackKey = useSession ? key + '_fallback' : key;
    
    for (let i = 0; i < stores.length; i++) {
      try {
        stores[i].setItem(i === 0 ? key : fallbackKey, value);
        return true;
      } catch (e) {
        if (i === stores.length - 1) {
          console.warn(`Storage failed for ${key}:`, e);
          return false;
        }
      }
    }
  },

  get(key, useSession = true) {
    const keys = useSession ? [key, key + '_fallback'] : [key];
    const stores = useSession ? [sessionStorage, localStorage] : [localStorage];
    
    for (let i = 0; i < keys.length; i++) {
      try {
        const value = stores[i].getItem(keys[i]);
        if (value) return value;
      } catch (e) {
        logError('STORAGE_GET', e, { key: keys[i], storageType: i === 0 ? 'session' : 'localStorage' });
        // Continue to next storage option
      }
    }
    return null;
  },

  remove(key, useSession = true) {
    const keys = useSession ? [key, key + '_fallback'] : [key];
    const stores = [sessionStorage, localStorage];
    
    keys.forEach(k => {
      stores.forEach(store => {
        try { 
          store.removeItem(k); 
        } catch (e) { 
          logError('STORAGE_REMOVE', e, { key: k, storageType: store === sessionStorage ? 'session' : 'localStorage' });
        }
      });
    });
  },

  // Set with JSON serialization and expiration
  setJSON(key, data, ttlMs, useSession = true) {
    const expiry = Date.now() + ttlMs;
    const success1 = this.set(key, JSON.stringify(data), useSession);
    const success2 = this.set(key + '_expiry', expiry.toString(), useSession);
    return success1 && success2;
  },

  // Get with JSON parsing and expiration check
  getJSON(key, useSession = true) {
    const data = this.get(key, useSession);
    const expiry = this.get(key + '_expiry', useSession);
    
    if (!data || !expiry) return null;
    
    const expiryTime = parseInt(expiry);
    if (isNaN(expiryTime) || Date.now() >= expiryTime) {
      this.remove(key, useSession);
      this.remove(key + '_expiry', useSession);
      return null;
    }
    
    try {
      return JSON.parse(data);
    } catch {
      this.remove(key, useSession);
      this.remove(key + '_expiry', useSession);
      return null;
    }
  }
};

// Initialize and validate configuration on module load
try {
  validateApiConfig();
} catch (error) {
  console.error('VaultService configuration error:', error);
  // In development, we can continue. In production, this should fail fast.
  if (import.meta.env.PROD) {
    throw error;
  }
}

export const VaultService = {
  // Core state (Simplified)
  user: null,
  sessionCheckPromise: null,
  lastSessionCheck: 0,
  tokenRefreshTimer: null,
  vaultUnlockStatus: null,
  vaultUnlockExpiry: 0,
  cachedVaults: null,
  cachedProfile: null,

  setUser(user) { this.user = user; },
  getStoredAccessToken() {
    const tokenKeys = ['heir_jwt', 'heir_access_token', 'token', 'authToken'];
    const stores = [localStorage, sessionStorage];

    for (const store of stores) {
      for (const key of tokenKeys) {
        try {
          const token = store.getItem(key);
          if (token) {
            return token;
          }
        } catch (error) {
          logError('AUTH_TOKEN_READ', error, { key });
        }
    }
    }

    return null;
  },
  setStoredAccessToken(token) {
    if (!token) return;

    try {
      localStorage.setItem('heir_jwt', token);
      localStorage.setItem('heir_access_token', token);
    } catch (error) {
      logError('AUTH_TOKEN_WRITE', error);
    }
  },
  getStoredRefreshToken() {
    const tokenKeys = ['heir_refresh_token'];
    const stores = [sessionStorage, localStorage];

    for (const store of stores) {
      for (const key of tokenKeys) {
        try {
          const token = store.getItem(key);
          if (token) {
            return token;
          }
        } catch (error) {
          logError('REFRESH_TOKEN_READ', error, { key });
        }
      }
    }

    return null;
  },
  setStoredRefreshToken(token) {
    if (!token) return;

    try {
      sessionStorage.setItem('heir_refresh_token', token);
    } catch (error) {
      logError('REFRESH_TOKEN_WRITE', error);
    }
  },
  clearStoredAuthTokens() {
    const storagePairs = [
      [localStorage, ['heir_jwt', 'heir_access_token', 'heir_email']],
      [sessionStorage, ['heir_refresh_token']]
    ];

    storagePairs.forEach(([store, keys]) => {
      keys.forEach((key) => {
        try {
          store.removeItem(key);
        } catch (error) {
          logError('AUTH_TOKEN_CLEAR', error, { key });
        }
      });
    });
  },
  getAuthHeader() {
    const accessToken = this.getStoredAccessToken();
    return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  },

  // Check if vault is still unlocked (separate from JWT session)
  isVaultUnlocked() {
    // Check in-memory status first
    if (this.vaultUnlockStatus && Date.now() < this.vaultUnlockExpiry) {
      return true;
    }
    
    // Check storage with fallbacks
    const storedExpiry = Storage.get('vaultUnlockExpiry', true);
    if (storedExpiry) {
      const expiryTime = parseInt(storedExpiry);
      if (!isNaN(expiryTime) && Date.now() < expiryTime) {
        this.vaultUnlockStatus = true;
        this.vaultUnlockExpiry = expiryTime;
        return true;
      }
      // Expired, clean up
      Storage.remove('vaultUnlockExpiry', true);
    }
    
    return false;
  },

  // Set vault unlock status (configurable expiry)
  setVaultUnlocked(status = true) {
    const VAULT_TTL = CONFIG.VAULT_TTL_MS;
    
    this.vaultUnlockStatus = status;
    this.vaultUnlockExpiry = status ? Date.now() + VAULT_TTL : 0;
    
    if (status) {
      const success = Storage.set('vaultUnlockExpiry', this.vaultUnlockExpiry.toString(), true);
      if (!success) {
        this.vaultUnlockStatus = false;
        this.vaultUnlockExpiry = 0;
        throw new Error('Unable to persist vault unlock status - storage unavailable');
      }
    } else {
      this.clearAllCaches();
    }
  },
  
  // Clear all cached data and storage
  clearAllCaches() {
    // Clear memory
    this.cachedVaults = null;
    this.cachedProfile = null;
    
    // Clear storage
    Storage.remove('vaultUnlockExpiry', true);
    Storage.remove('heir_cached_vaults', false);
    Storage.remove('heir_cached_profile', false); 
    Storage.remove('heir_next_token_refresh', false);
  },
  
  // Unified cache getter (Clean & Concise)
  getCache(type) {
    if (!this.isVaultUnlocked()) return null;
    
    const memoryCache = type === 'vaults' ? this.cachedVaults : this.cachedProfile;
    if (memoryCache) return memoryCache;
    
    const cached = Storage.getJSON(`heir_cached_${type}`, false);
    if (cached) {
      // Restore to memory for faster access
      if (type === 'vaults') this.cachedVaults = cached;
      else this.cachedProfile = cached;
    }
    
    return cached;
  },

  getCachedVaults() { return this.getCache('vaults'); },
  getCachedProfile() { return this.getCache('profile'); },
  
  // Validate vault unlock status with server
  async validateVaultUnlock() {
    if (!this.isVaultUnlocked()) {
      return false;
    }
    
    try {
      const response = await fetch(`${API.USER}/vault-status`, {
        method: 'GET',
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.hasValidVaultSession || false;
      } else if (response.status === 401) {
        // Unauthorized - vault unlock is invalid
        console.warn('Server invalidated vault unlock status');
        this.setVaultUnlocked(false);
        return false;
      }
    } catch (error) {
      logError('VAULT_UNLOCK_VALIDATION', error, {
        vaultUnlockStatus: this.vaultUnlockStatus,
        vaultUnlockExpiry: this.vaultUnlockExpiry
      });
      // Don't invalidate on network error - assume valid unless server says otherwise
    }
    
    // Default to client-side validation if server check fails
    return this.isVaultUnlocked();
  },

  /**
   * Derive an AES-GCM key from PIN + stableId using PBKDF2.
   * This ensures the server never sees the key, only the encrypted blob.
   */
  async deriveKey(pin, stableId, saltHex) {
    validateSecurityContext('deriveKey', { requiresCookies: false });
    
    if (!pin || typeof pin !== 'string' || pin.length < 4) {
      throw new Error('PIN must be at least 4 characters');
    }
    
    if (!stableId || typeof stableId !== 'string') {
      throw new Error('Stable ID required for encryption');
    }

    // Combine PIN and Stable ID for the key material
    // This decouples encryption from the wallet address
    const keyInput = `${pin}:${stableId}`;

    let salt;
    if (saltHex) {
      salt = hexToBuff(saltHex);
    } else {
      salt = window.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    }

    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(keyInput),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    const key = await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: ITERATIONS,
        hash: HASH
      },
      keyMaterial,
      { name: ALGORITHM, length: 256 },
      false, // Non-exportable
      ['encrypt', 'decrypt']
    );

    return { key, saltHex: buffToHex(salt) };
  },

  async encrypt(data, key) {
    validateSecurityContext('encrypt', { requiresCookies: false });
    
    if (!data) {
      throw new Error('Data is required for encryption');
    }
    
    if (!key) {
      throw new Error('Encryption key is required');
    }
    
    const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const encodedData = enc.encode(JSON.stringify(data));

    const encryptedContent = await window.crypto.subtle.encrypt(
      { name: ALGORITHM, iv: iv },
      key,
      encodedData
    );

    return {
      data: buffToHex(encryptedContent),
      iv: buffToHex(iv)
    };
  },

  async decrypt(encryptedHex, key, ivHex) {
    validateSecurityContext('decrypt', { requiresCookies: false });
    
    if (!encryptedHex || !key || !ivHex) {
      throw new Error('Encrypted data, key, and IV are all required for decryption');
    }
    
    const encryptedContent = hexToBuff(encryptedHex);
    const iv = hexToBuff(ivHex);

    try {
      const decryptedContent = await window.crypto.subtle.decrypt(
        { name: ALGORITHM, iv: iv },
        key,
        encryptedContent
      );
      return JSON.parse(dec.decode(decryptedContent));
    } catch {
      // Decryption failed - likely wrong PIN or corrupted data
      throw new Error('Failed to decrypt vault. Please check your PIN.');
    }
  },

  // --- AUTH API ---

  async requestMagicLink(email) {
    // Create AbortController for timeout handling
    // iOS Safari can hang on network issues, so we add explicit timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CONFIG.MAGIC_LINK_TIMEOUT_MS);

    try {
      const response = await fetch(`${API.URL}/api/auth/magic-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      // Check if response is JSON (server might return HTML on error)
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned an invalid response. Please try again.');
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send magic link');
      }

      return data;
    } catch (error) {
      clearTimeout(timeoutId);

      // Handle abort/timeout
      if (error.name === 'AbortError') {
        throw new Error('Request timed out. Please check your connection and try again.');
      }

      // Handle fetch failures (network errors, "Load failed" on Safari)
      if (error.name === 'TypeError' && error.message?.includes('Load failed')) {
        throw new Error('Unable to connect to server. Please check your internet connection.');
      }

      // Handle JSON parse errors (server returned HTML)
      if (error instanceof SyntaxError) {
        throw new Error('Server error. Please try again in a few moments.');
      }

      throw error instanceof Error ? error : new Error('Network error occurred');
    }
  },

  async verifyLogin(email, token) {
    // Magic link verification doesn't need CSRF - the token itself is the security
    const response = await fetch(`${API.URL}/api/auth/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ email, token })
    });

    const data = await response.json();
    if (data.success) {
      this.setUser(data.user);
      // Store JWT for Chrome extension auth handoff
      if (data.accessToken) {
        this.setStoredAccessToken(data.accessToken);
        localStorage.setItem('heir_email', data.user?.email || '');
      }
      if (data.refreshToken) {
        this.setStoredRefreshToken(data.refreshToken);
      }
    }
    return data;
  },

  // Token refresh management (Simplified & Consolidated)
  async refreshToken() {
    const storedRefreshToken = this.getStoredRefreshToken();
    const requestInit = {
      method: 'POST',
      headers: {},
      credentials: 'include'
    };

    if (storedRefreshToken) {
      requestInit.headers['Content-Type'] = 'application/json';
      requestInit.body = JSON.stringify({ refreshToken: storedRefreshToken });
    }

    const response = await fetch(`${API.URL}/api/auth/refresh`, requestInit);
    
    if (!response.ok) {
      let errorMessage = `Token refresh failed: ${response.status}`;
      const contentType = response.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
        } catch {
          // Fall back to status-based message when the body cannot be parsed.
        }
      }

      const error = createSessionError('TOKEN_REFRESH_FAILED', errorMessage, {
        status: response.status
      });
      throw error;
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      if (data.accessToken) {
        this.setStoredAccessToken(data.accessToken);
      }
      if (data.refreshToken) {
        this.setStoredRefreshToken(data.refreshToken);
      }
      if (data.user) {
        this.setUser(data.user);
      }
      return data;
    }

    return response;
  },

  scheduleTokenRefresh(delayMs = CONFIG.TOKEN_REFRESH_DELAY_MS) {
    this.clearTokenRefreshTimer();
    
    const refreshTime = Date.now() + delayMs;
    Storage.set('heir_next_token_refresh', refreshTime.toString(), false);
    
    this.tokenRefreshTimer = setTimeout(async () => {
      try {
        console.log('🔄 Refreshing token proactively...');
        await this.refreshToken();
        console.log('✅ Token refresh successful');
        this.scheduleTokenRefresh(); // Schedule next refresh
      } catch (error) {
        logError('TOKEN_REFRESH_SCHEDULED', error, {
          delayMs,
          nextRefreshTime: refreshTime
        });
        this.clearTokenRefreshTimer();
        Storage.remove('heir_next_token_refresh', false);
      }
    }, delayMs);
  },

  resumeTokenRefresh() {
    if (this.tokenRefreshTimer) return;
    
    const storedTime = Storage.get('heir_next_token_refresh', false);
    if (!storedTime) return;
    
    const refreshTime = parseInt(storedTime);
    const delay = Math.max(0, refreshTime - Date.now());
    
    if (delay === 0) {
      // Time passed, refresh immediately
      this.refreshToken()
        .then(() => this.scheduleTokenRefresh())
        .catch((error) => {
          logError('TOKEN_REFRESH_RESUME', error, {
            delay: 0,
            storedTime,
            refreshTime
          });
          Storage.remove('heir_next_token_refresh', false);
        });
    } else {
      // Resume scheduled refresh
      console.log(`⏰ Resuming token refresh in ${Math.round(delay / 60000)} minutes`);
      this.scheduleTokenRefresh(delay);
    }
  },

  clearTokenRefreshTimer() {
    if (this.tokenRefreshTimer) {
      clearTimeout(this.tokenRefreshTimer);
      this.tokenRefreshTimer = null;
    }
  },

  setupTokenRefresh() { this.scheduleTokenRefresh(); }, // Backwards compatibility

  async checkSession(options = {}) {
    const { throwOnTransientFailure = false } = options;

    if (this.sessionCheckPromise) {
      return this.sessionCheckPromise;
    }

    // Return cached user if recent (configurable)
    const CACHE_TTL = CONFIG.SESSION_CACHE_TTL_MS;
    if (this.user && (Date.now() - this.lastSessionCheck) < CACHE_TTL) {
      return this.user;
    }

    this.sessionCheckPromise = (async () => {
      const getRecentUser = () => {
        const STALE_THRESHOLD = 5 * 60 * 1000;
        if (this.user && (Date.now() - this.lastSessionCheck) < STALE_THRESHOLD) {
          return this.user;
        }
        return null;
      };

      const handleTransientFailure = (code, message, metadata = {}) => {
        const recentUser = getRecentUser();
        if (recentUser) {
          return recentUser;
        }

        if (throwOnTransientFailure) {
          throw createSessionError(code, message, metadata);
        }

        return null;
      };

      try {
        let response = await fetch(`${API.URL}/api/auth/me`, {
          headers: this.getAuthHeader(),
          credentials: 'include'
        });

        // Service unavailable — backend DB is down, retry with backoff
        // Do NOT clear user/session; the issue is infrastructure, not auth
        if (response.status === 503) {
          logError('SESSION_CHECK_SERVICE_UNAVAILABLE', new Error('Service unavailable (503)'), {
            user: this.user ? { id: this.user.id } : null
          });
          const recentUser = getRecentUser();
          if (recentUser) {
            return recentUser;
          }
          await new Promise(resolve => setTimeout(resolve, 5000));
          response = await fetch(`${API.URL}/api/auth/me`, {
            headers: this.getAuthHeader(),
            credentials: 'include'
          });
          if (response.status === 503) {
            return handleTransientFailure(
              'AUTH_UNAVAILABLE',
              'Authentication service is temporarily unavailable.',
              { status: 503 }
            );
          }
        }

        if (response.status >= 500) {
          return handleTransientFailure(
            'AUTH_UNAVAILABLE',
            'Authentication service is temporarily unavailable.',
            { status: response.status }
          );
        }

        // Auto-refresh on 401
        if (response.status === 401) {
          try {
            await this.refreshToken();
            this.setupTokenRefresh(); // Ensure refresh cycle is active
            response = await fetch(`${API.URL}/api/auth/me`, {
              headers: this.getAuthHeader(),
              credentials: 'include'
            });
          } catch (refreshError) {
            logError('SESSION_CHECK_REFRESH', refreshError, {
              originalStatus: response.status,
              refreshStatus: refreshError?.status,
              vaultUnlocked: this.isVaultUnlocked()
            });

            if (refreshError?.status === 429) {
              return handleTransientFailure(
                'AUTH_RATE_LIMITED',
                'Session refresh is temporarily rate limited.',
                { status: 429 }
              );
            }

            if (refreshError?.status >= 500) {
              return handleTransientFailure(
                'AUTH_UNAVAILABLE',
                'Authentication service is temporarily unavailable.',
                { status: refreshError.status }
              );
            }

            // Refresh failed with a confirmed auth error - preserve vault unlock if valid
            if (!this.isVaultUnlocked()) this.user = null;
            return null;
          }
        }

        if (response.status >= 500) {
          return handleTransientFailure(
            'AUTH_UNAVAILABLE',
            'Authentication service is temporarily unavailable.',
            { status: response.status }
          );
        }

        if (response.ok) {
          const data = await response.json();
          this.setUser(data.user);
          this.lastSessionCheck = Date.now();

          // Resume or set up proactive token refresh on successful session check
          if (!this.tokenRefreshTimer) {
            this.resumeTokenRefresh();
          }

          return data.user;
        }
        // Session invalid - but preserve vault unlock status if still valid
        if (!this.isVaultUnlocked()) {
          this.user = null;
        }
        return null;
      } catch (networkError) {
        if (networkError?.code === 'AUTH_UNAVAILABLE' || networkError?.code === 'AUTH_RATE_LIMITED') {
          throw networkError;
        }

        logError('SESSION_CHECK_NETWORK', networkError, {
          lastSessionCheck: this.lastSessionCheck,
          user: this.user ? { id: this.user.id } : null
        });
        const recentUser = getRecentUser();
        if (recentUser) {
          return recentUser;
        }

        if (throwOnTransientFailure) {
          throw createSessionError(
            'AUTH_UNAVAILABLE',
            'Unable to verify the current session right now.',
            { cause: networkError?.message }
          );
        }

        this.user = null;
        return null;
      }
    })();

    try {
      return await this.sessionCheckPromise;
    } finally {
      this.sessionCheckPromise = null;
      this.lastSessionCheck = Date.now();
    }
  },

  async logout() {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/auth/logout`, {
        method: 'POST',
        headers: csrfHeaders,
        credentials: 'include'
      });

      if (response.ok) {
        this.user = null;
        this.clearStoredAuthTokens();
        CsrfService.clearToken();
        return true;
      }

      throw new Error('Failed to logout');
    } catch (e) {
      // Even on error, clear local state
      this.user = null;
      this.clearStoredAuthTokens();
      CsrfService.clearToken();
      throw e instanceof Error ? e : new Error('Logout failed');
    }
  },

  // --- USER API ---

  async linkWallet(address, chain, signature, message) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.USER}/link-wallet`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include',
      body: JSON.stringify({ address, chain, signature, message })
    });
    return await response.json();
  },

  async unlinkWallet(address) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.USER}/unlink-wallet`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include',
      body: JSON.stringify({ address })
    });
    return await response.json();
  },

  async checkHasPin() {
    const response = await fetch(`${API.USER}/has-pin`, {
      credentials: 'include'
    });
    if (!response.ok) {
      return false;
    }
    const data = await response.json();
    return data.hasPin;
  },

  // Get all vaults metadata (no decryption)
  async loadAllVaults(pin) {
    // No CSRF needed - PIN provides security
    let response = await fetch(`${API.USER}/load-all`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ pin })
    });

    // If unauthorized, try to refresh token and retry
    if (response.status === 401) {
      const refreshResponse = await fetch(`${API.URL}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include'
      });

      if (refreshResponse.ok) {
        // Retry the original request with fresh token
        response = await fetch(`${API.USER}/load-all`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({ pin })
        });
      }
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to load vaults');
    }

    const result = await response.json(); // { vaults: [], isNewPin, profile, stableId }
    
    // Cache data in memory and storage (configurable TTL)
    const CACHE_TTL = CONFIG.VAULT_CACHE_TTL_MS;
    
    this.cachedVaults = result.vaults || [];
    this.cachedProfile = result.profile || null;
    
    // Persist to storage with automatic expiration
    Storage.setJSON('heir_cached_vaults', this.cachedVaults, CACHE_TTL, false);
    Storage.setJSON('heir_cached_profile', this.cachedProfile, CACHE_TTL, false);
    
    // Mark vault as unlocked and setup token refresh
    this.setVaultUnlocked(true);
    if (!this.tokenRefreshTimer) this.resumeTokenRefresh();
    
    return result;
  },

  // Create new vault
  async createVault(data, pin, name) {
    validateSecurityContext('createVault');
    
    if (!this.user || !this.user.stableId) {
      throw new Error('User not authenticated');
    }
    
    if (!data || typeof data !== 'object') {
      throw new Error('Valid vault data is required');
    }
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      throw new Error('Vault name is required');
    }

    // 1. Derive Key (using stableId)
    const { key, saltHex } = await this.deriveKey(pin, this.user.stableId);

    // 2. Encrypt
    const { data: encryptedData, iv } = await this.encrypt(data, key);

    // 3. Extract metadata for estate selector (unencrypted, just names/counts)
    const metadata = {
      beneficiaryCount: data.beneficiaries?.length || 0,
      assetCount: data.assets?.length || 0,
      beneficiaryNames: (data.beneficiaries || []).map(b => b.name || b.firstName || 'Unnamed'),
      network: data.network || data.selectedNetwork || null
    };

    // 4. Send to Server (no CSRF - PIN provides security)
    const response = await fetch(`${API.USER}/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        pin,
        name,
        metadata,
        vault: {
          data: encryptedData,
          iv,
          salt: saltHex
        }
      })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to create vault');
    }
    return result; // { success, id }
  },

  // Load specific vault by ID and decrypt
  async loadVault(pin, vaultId) {
    validateSecurityContext('loadVault');
    
    if (!vaultId || typeof vaultId !== 'string') {
      throw new Error('Valid vault ID is required');
    }
    
    // No CSRF needed - PIN provides security
    const response = await fetch(`${API.USER}/load/${vaultId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ pin })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to load vault');
    }

    const resData = await response.json();

    // Server returns the stableId used for this user, ensure we have it
    const stableId = resData.stableId || this.user.stableId;

    if (!resData.vault || !resData.vault.data) {
      return { data: null, isNewPin: resData.isNewPin };
    }

    const { data, iv, salt, id, name } = resData.vault;

    // 2. Derive Key (using stableId)
    const { key } = await this.deriveKey(pin, stableId, salt);

    // 3. Decrypt
    const decryptedData = await this.decrypt(data, key, iv);
    return {
      data: decryptedData,
      isNewPin: resData.isNewPin,
      id,
      name
    };
  },

  // Save (Update) specific vault
  async saveVault(data, pin, vaultId, name) {
    validateSecurityContext('saveVault');
    
    if (!vaultId || typeof vaultId !== 'string') {
      throw new Error('Vault ID required for update');
    }
    
    if (!this.user || !this.user.stableId) {
      throw new Error('User not authenticated');
    }
    
    if (!data || typeof data !== 'object') {
      throw new Error('Valid vault data is required');
    }

    // 1. Derive Key
    const { key, saltHex } = await this.deriveKey(pin, this.user.stableId);

    // 2. Encrypt
    const { data: encryptedData, iv } = await this.encrypt(data, key);

    // 3. Extract metadata for estate selector (unencrypted, just names/counts)
    const metadata = {
      beneficiaryCount: data.beneficiaries?.length || 0,
      assetCount: data.assets?.length || 0,
      beneficiaryNames: (data.beneficiaries || []).map(b => b.name || b.firstName || 'Unnamed'),
      network: data.network || data.selectedNetwork || null
    };

    // 4. Send to Server (no CSRF - PIN provides security)
    const response = await fetch(`${API.USER}/save/${vaultId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        pin,
        name,
        metadata,
        vault: {
          data: encryptedData,
          iv,
          salt: saltHex
        }
      })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to save vault');
    }
    return result;
  },

  async deleteVault(pin, vaultId) {
    // No CSRF needed - PIN provides security
    const response = await fetch(`${API.USER}/delete/${vaultId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ pin })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to delete vault');
    }
    return result;
  },

  async deleteDraft(draftId) {
    // Get CSRF headers for DELETE operation
    const csrfHeaders = await CsrfService.getHeaders();
    
    const response = await fetch(`${API.USER}/estates/${draftId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include'
    });

    if (!response.ok) {
      // Handle different error types
      if (response.status === 403) {
        throw new Error('Authorization failed. Please refresh the page and try again.');
      } else if (response.status === 404) {
        throw new Error('Draft not found. It may have already been deleted.');
      }
      
      // Try to get error message from response
      try {
        const result = await response.json();
        throw new Error(result.error || `Failed to delete draft (${response.status})`);
      } catch (e) {
        if (e.message && !e.message.includes('Failed to delete')) {
          throw e;
        }
        throw new Error(`Failed to delete draft (${response.status})`);
      }
    }
    
    const result = await response.json();
    return result;
  },

  async updatePin(oldPin, newPin) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.USER}/update-pin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include',
      body: JSON.stringify({ oldPin, newPin })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update PIN');
    }
    return result;
  },

  // Profile Management
  async updateProfile(profileData) {
    let response = await fetch(`${API.USER}/profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ profile: profileData })
    });

    // If unauthorized, try to refresh token and retry
    if (response.status === 401) {
      const refreshResponse = await fetch(`${API.URL}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include'
      });

      if (refreshResponse.ok) {
        response = await fetch(`${API.USER}/profile`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({ profile: profileData })
        });
      }
    }

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update profile');
    }
    return result;
  },

  // Weekly Protection Billing
  async getWeeklyProtection() {
    const response = await fetch(`${API.USER}/weekly-protection`, {
      credentials: 'include'
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to load weekly protection status');
    }

    return result.data;
  },

  async topUpWeeklyCredits(amount) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.USER}/weekly-protection/top-up`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include',
      body: JSON.stringify({ amount })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to top up credits');
    }

    return result.data;
  },

  async toggleWeeklyAutoReload(enabled) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.USER}/weekly-protection/auto-reload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include',
      body: JSON.stringify({ enabled })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to update auto-reload');
    }

    return result.data;
  },

  async checkInWeeklyProtection() {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.USER}/weekly-protection/check-in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include'
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to confirm weekly protection');
    }

    return result.data;
  },

  // Beneficiary API
  async getBeneficiaryContracts(identity) {
    const response = await fetch(`${API.CONTRACTS}/beneficiary/${identity}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch beneficiary contracts');
    }

    const data = await response.json();
    return data.contracts || [];
  },

  async linkEmailToWallet(email) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.USER}/link-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include',
      body: JSON.stringify({ email })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to link email');
    }
    return result;
  },

  /**
   * Get detailed claim status for a specific contract
   * Returns status (pending/grace/claimable/claimed), countdown, assets, etc.
   */
  async getClaimStatus(contractAddress, beneficiaryAddress) {
    const response = await fetch(`${API.CONTRACTS}/${contractAddress}/claim-status?beneficiary=${beneficiaryAddress}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch claim status');
    }

    return await response.json();
  },

  /**
   * Get claim history for a beneficiary
   */
  async getClaimHistory(beneficiaryAddress) {
    const response = await fetch(`${API.CONTRACTS}/beneficiary/${beneficiaryAddress}/history`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch claim history');
    }

    return await response.json();
  },

  /**
   * Send email verification code for beneficiary email discovery
   */
  async sendBeneficiaryVerification(email) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.USER}/beneficiary/send-verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include',
      body: JSON.stringify({ email })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to send verification');
    }
    return result;
  },

  /**
   * Verify beneficiary email and discover contracts
   */
  async verifyBeneficiaryEmail(email, code) {
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.USER}/beneficiary/verify-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders
      },
      credentials: 'include',
      body: JSON.stringify({ email, code })
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Failed to verify email');
    }
    return result;
  },

  /**
   * Get all estates (drafts and deployed contracts) for estate selector
   * This doesn't require PIN - returns only metadata for selection UI
   */
  async getContracts() {
    try {
      const estatesResponse = await fetch(`${API.USER}/estates`, {
        credentials: 'include'
      });

      let drafts = [];
      if (estatesResponse.ok) {
        const data = await estatesResponse.json();
        drafts = data.estates || [];
      }

      let contracts = [];
      if (this.user?.wallets?.length > 0) {
        for (const wallet of this.user.wallets) {
          try {
            const contractsResponse = await fetch(`${API.CONTRACTS}/user/${wallet.address}`, {
              credentials: 'include'
            });
            if (contractsResponse.ok) {
              const data = await contractsResponse.json();
              contracts = [...contracts, ...(data.contracts || [])];
            }
          } catch (contractError) {
            logError('GET_CONTRACTS_WALLET', contractError, {
              walletAddress: wallet.address,
              chain: wallet.chain
            });
            // Continue with other wallets even if one fails
          }
        }
      }

      return { drafts, contracts };
    } catch (error) {
      logError('GET_CONTRACTS', error, {
        userWallets: this.user?.wallets?.length || 0
      });
      return { drafts: [], contracts: [] };
    }
  },

  /**
   * Get all draft contracts (including founder estate plans)
   * Returns just the drafts array for compatibility
   */
  async getDraftContracts() {
    try {
      const { drafts } = await this.getContracts();
      return drafts;
    } catch (error) {
      logError('GET_DRAFT_CONTRACTS', error);
      return [];
    }
  },

  /**
   * Save a draft contract (estate plan or founder estate plan) 
   * Encrypts with PIN and stores via API
   */
  async saveDraftContract(draftData, pin) {
    try {
      if (!this.user?.stableId) {
        throw new Error('User not authenticated or missing stable ID');
      }

      // Encrypt the draft data with user's PIN
      const { key, saltHex } = await this.deriveKey(pin, this.user.stableId);
      const { data: encryptedData, iv } = await this.encrypt(draftData, key);

      const payload = {
        type: draftData.type || 'contract',
        title: draftData.title || 'Draft Contract',
        description: draftData.description || 'Estate planning draft',
        encryptedData,
        saltHex,
        iv,
        metadata: {
          timestamp: draftData.timestamp || Date.now(),
          currentStep: draftData.currentStep || 0,
          autoSaved: draftData.autoSaved || false
        }
      };

      const response = await fetch(`${API.USER}/estates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...await CsrfService.getHeaders()
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to save draft: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      return result;
      
    } catch (err) {
      logError('SAVE_DRAFT_CONTRACT', err, {
        draftType: draftData.type,
        hasStableId: !!this.user?.stableId,
        currentStep: draftData.currentStep
      });
      throw err;
    }
  }
};