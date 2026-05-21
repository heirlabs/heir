/**
 * Production-ready rate limiting utility for API calls
 * Includes memory management, security validation, and monitoring
 */

import { rateLimitMonitor } from './rate-limit-monitor.js';

class RateLimiter {
  constructor(maxRequests = 10, windowMs = 60000, options = {}) {
    // Validate inputs
    if (maxRequests <= 0 || windowMs <= 0) {
      throw new Error('RateLimiter: maxRequests and windowMs must be positive numbers');
    }
    if (maxRequests > 1000) {
      throw new Error('RateLimiter: maxRequests too high, potential security risk');
    }
    
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = new Map();
    
    // Configuration options
    this.maxKeys = options.maxKeys || 10000; // Prevent memory exhaustion
    this.cleanupInterval = options.cleanupInterval || 300000; // 5 minutes
    this.enableMetrics = options.enableMetrics !== false;
    
    // Metrics
    this.metrics = {
      totalRequests: 0,
      blockedRequests: 0,
      currentKeys: 0,
      memoryCleanups: 0
    };
    
    // Start cleanup timer
    this.startCleanupTimer();
  }

  /**
   * Memory cleanup timer to prevent memory leaks
   */
  startCleanupTimer() {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.cleanupInterval);
    
    // Don't keep process alive
    if (this.cleanupTimer.unref) {
      this.cleanupTimer.unref();
    }
  }
  
  /**
   * Clean up expired entries and enforce memory limits
   */
  cleanup() {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    let keysRemoved = 0;
    
    // Remove expired entries
    for (const [key, timestamps] of this.requests.entries()) {
      const validTimestamps = timestamps.filter(ts => ts > windowStart);
      
      if (validTimestamps.length === 0) {
        this.requests.delete(key);
        keysRemoved++;
      } else {
        this.requests.set(key, validTimestamps);
      }
    }
    
    // Enforce memory limits - remove oldest keys if too many
    if (this.requests.size > this.maxKeys) {
      const keysToRemove = Array.from(this.requests.keys())
        .slice(0, this.requests.size - this.maxKeys);
      
      keysToRemove.forEach(key => this.requests.delete(key));
      keysRemoved += keysToRemove.length;
    }
    
    // Update metrics
    this.metrics.memoryCleanups++;
    this.metrics.currentKeys = this.requests.size;
    
    if (keysRemoved > 0) {
      console.debug(`RateLimiter: Cleaned up ${keysRemoved} expired keys`);
    }
  }

  /**
   * Validate and sanitize key input
   * @param {string} key - Key to validate
   * @returns {string} - Sanitized key
   */
  validateKey(key) {
    if (typeof key !== 'string') {
      throw new Error('RateLimiter: key must be a string');
    }
    
    // Sanitize key to prevent injection attacks
    const sanitizedKey = key.slice(0, 100).replace(/[^\w\-:\/\.]/g, '_');
    
    if (!sanitizedKey) {
      throw new Error('RateLimiter: invalid key after sanitization');
    }
    
    return sanitizedKey;
  }

  /**
   * Check if a request is allowed for a given key
   * @param {string} key - Unique identifier for the rate limit (e.g., API endpoint)
   * @returns {boolean} - Whether the request is allowed
   */
  isAllowed(key) {
    const startTime = Date.now();
    
    try {
      const sanitizedKey = this.validateKey(key);
      const now = Date.now();
      const windowStart = now - this.windowMs;

      // Update metrics
      this.metrics.totalRequests++;

      // Get existing requests for this key
      if (!this.requests.has(sanitizedKey)) {
        this.requests.set(sanitizedKey, []);
      }

      const keyRequests = this.requests.get(sanitizedKey);

      // Efficient cleanup: remove old requests (O(n) worst case, but only when needed)
      let validStartIndex = 0;
      while (validStartIndex < keyRequests.length && keyRequests[validStartIndex] <= windowStart) {
        validStartIndex++;
      }
      
      const validRequests = keyRequests.slice(validStartIndex);
      this.requests.set(sanitizedKey, validRequests);

      const allowed = validRequests.length < this.maxRequests;

      // Check if we're at the limit
      if (!allowed) {
        this.metrics.blockedRequests++;
        
        if (this.enableMetrics) {
          console.warn(`Rate limit exceeded for ${sanitizedKey}. ${validRequests.length}/${this.maxRequests} requests in window.`);
        }
      } else {
        // Add current request
        validRequests.push(now);
        this.requests.set(sanitizedKey, validRequests);
      }

      this.metrics.currentKeys = this.requests.size;

      // Record monitoring data
      const responseTime = Date.now() - startTime;
      rateLimitMonitor.recordCheck(sanitizedKey, allowed, responseTime, validRequests.length, this.maxRequests);
      
      // Record memory usage periodically
      if (Math.random() < 0.1) { // 10% of requests
        const totalTimestamps = Array.from(this.requests.values()).reduce((sum, arr) => sum + arr.length, 0);
        rateLimitMonitor.recordMemoryUsage(this.requests.size, totalTimestamps);
      }

      return allowed;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      rateLimitMonitor.recordError(error, key);
      console.error('RateLimiter: Error in isAllowed:', error.message);
      // Fail open for availability, but log the error
      return true;
    }
  }

  /**
   * Get the time until the next request is allowed
   * @param {string} key - Unique identifier for the rate limit
   * @returns {number} - Milliseconds until next request is allowed, or 0 if allowed now
   */
  getRetryAfter(key) {
    try {
      const sanitizedKey = this.validateKey(key);
      
      if (!this.requests.has(sanitizedKey)) {
        return 0;
      }

      const keyRequests = this.requests.get(sanitizedKey);
      if (keyRequests.length < this.maxRequests) {
        return 0;
      }

      const now = Date.now();
      const oldestRequest = keyRequests[0];
      const retryAfter = (oldestRequest + this.windowMs) - now;

      return Math.max(0, retryAfter);
    } catch (error) {
      console.error('RateLimiter: Error in getRetryAfter:', error.message);
      return 0;
    }
  }

  /**
   * Clear all rate limit data for a key
   * @param {string} key - Unique identifier to clear
   */
  clear(key) {
    try {
      const sanitizedKey = this.validateKey(key);
      this.requests.delete(sanitizedKey);
      this.metrics.currentKeys = this.requests.size;
    } catch (error) {
      console.error('RateLimiter: Error in clear:', error.message);
    }
  }

  /**
   * Clear all rate limit data
   */
  clearAll() {
    this.requests.clear();
    this.metrics.currentKeys = 0;
  }

  /**
   * Get current metrics for monitoring
   * @returns {Object} - Current metrics
   */
  getMetrics() {
    return {
      ...this.metrics,
      requestsMapSize: this.requests.size,
      hitRate: this.metrics.totalRequests > 0 
        ? ((this.metrics.totalRequests - this.metrics.blockedRequests) / this.metrics.totalRequests * 100).toFixed(2)
        : '0.00'
    };
  }

  /**
   * Get detailed performance report from monitoring system
   * @returns {Object} - Detailed performance report
   */
  getPerformanceReport() {
    return rateLimitMonitor.getPerformanceReport();
  }

  /**
   * Destroy rate limiter and clean up resources
   */
  destroy() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    this.clearAll();
  }
}

// Global rate limiter instances
export const apiRateLimiter = new RateLimiter(30, 60000); // 30 requests per minute for API calls
export const pollingRateLimiter = new RateLimiter(6, 60000); // 6 requests per minute for polling

/**
 * Wrapper function for rate-limited API calls
 * @param {string} key - Unique identifier for this API endpoint
 * @param {Function} apiCall - Function that returns a Promise for the API call
 * @param {RateLimiter} limiter - Rate limiter instance to use
 * @returns {Promise} - Result of the API call or null if rate limited
 */
export async function rateLimitedApiCall(key, apiCall, limiter = apiRateLimiter) {
  if (!limiter.isAllowed(key)) {
    const retryAfter = limiter.getRetryAfter(key);
    console.warn(`API call to ${key} rate limited. Try again in ${Math.ceil(retryAfter / 1000)}s`);
    
    // Return a rejected promise with rate limit info
    return Promise.reject(new Error(`Rate limited. Retry in ${Math.ceil(retryAfter / 1000)}s`));
  }

  try {
    return await apiCall();
  } catch (error) {
    // If we get a 429 error, clear the rate limiter to respect server limits
    if (error.status === 429 || error.message?.includes('429') || error.message?.includes('too many')) {
      console.warn(`Server rate limit hit for ${key}. Clearing local rate limiter.`);
      limiter.clear(key);
    }
    throw error;
  }
}

/**
 * Debounced function caller with rate limiting
 * @param {Function} func - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} - Debounced function
 */
export function debounceWithRateLimit(func, delay = 1000) {
  let timeoutId;
  let lastCall = 0;

  return function (...args) {
    const now = Date.now();
    
    clearTimeout(timeoutId);
    
    // If enough time has passed, call immediately
    if (now - lastCall >= delay) {
      lastCall = now;
      return func.apply(this, args);
    }
    
    // Otherwise, schedule for later
    timeoutId = setTimeout(() => {
      lastCall = Date.now();
      func.apply(this, args);
    }, delay - (now - lastCall));
  };
}

export default RateLimiter;