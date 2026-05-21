/**
 * Rate Limiting Utilities
 * 
 * Manages rate limits for external API/scraper calls on a per-provider basis.
 */

// In-memory rate limit state (per provider)
const rateLimitState = new Map();

/**
 * Create a rate limiter for a provider
 * @param {string} providerName - Name of the provider
 * @param {Object} config - { requests: number, perSeconds: number }
 */
export function createRateLimiter(providerName, config) {
  const { requests = 10, perSeconds = 60 } = config;
  
  if (!rateLimitState.has(providerName)) {
    rateLimitState.set(providerName, {
      timestamps: [],
      config: { requests, perSeconds }
    });
  }
  
  return {
    /**
     * Check if a request can be made (throws if rate limited)
     */
    check() {
      const state = rateLimitState.get(providerName);
      const now = Date.now();
      const windowStart = now - (state.config.perSeconds * 1000);
      
      // Remove old timestamps
      state.timestamps = state.timestamps.filter(ts => ts > windowStart);
      
      if (state.timestamps.length >= state.config.requests) {
        const oldestTimestamp = state.timestamps[0];
        const waitTime = Math.ceil((oldestTimestamp + (state.config.perSeconds * 1000) - now) / 1000);
        throw new Error(`Rate limit exceeded for ${providerName}. Try again in ${waitTime} seconds.`);
      }
      
      state.timestamps.push(now);
      return true;
    },
    
    /**
     * Get current rate limit status
     */
    status() {
      const state = rateLimitState.get(providerName);
      const now = Date.now();
      const windowStart = now - (state.config.perSeconds * 1000);
      
      const recentRequests = state.timestamps.filter(ts => ts > windowStart).length;
      
      return {
        provider: providerName,
        used: recentRequests,
        limit: state.config.requests,
        remaining: Math.max(0, state.config.requests - recentRequests),
        windowSeconds: state.config.perSeconds,
        resetAt: recentRequests > 0 
          ? new Date(state.timestamps[0] + (state.config.perSeconds * 1000))
          : null
      };
    },
    
    /**
     * Reset rate limit (for testing)
     */
    reset() {
      const state = rateLimitState.get(providerName);
      state.timestamps = [];
    }
  };
}

/**
 * Get rate limiter for a provider
 */
export function getRateLimiter(providerName) {
  if (!rateLimitState.has(providerName)) {
    throw new Error(`No rate limiter configured for ${providerName}`);
  }
  return createRateLimiter(providerName, rateLimitState.get(providerName).config);
}

/**
 * Get rate limit status for all providers
 */
export function getAllRateLimitStatus() {
  const status = {};
  
  for (const [name] of rateLimitState) {
    const limiter = createRateLimiter(name, rateLimitState.get(name).config);
    status[name] = limiter.status();
  }
  
  return status;
}

/**
 * Async rate-limited wrapper
 * Automatically waits if rate limited
 */
export async function withRateLimit(providerName, fn, maxWaitMs = 60000) {
  const limiter = getRateLimiter(providerName);
  const startTime = Date.now();
  
  while (true) {
    try {
      limiter.check();
      return await fn();
    } catch (error) {
      if (!error.message.includes('Rate limit exceeded')) {
        throw error;
      }
      
      // Check if we've waited too long
      if (Date.now() - startTime > maxWaitMs) {
        throw new Error(`Rate limit wait timeout exceeded for ${providerName}`);
      }
      
      // Extract wait time from error message
      const waitMatch = error.message.match(/(\d+) seconds/);
      const waitSeconds = waitMatch ? parseInt(waitMatch[1]) : 5;
      
      console.log(`[RateLimit] Waiting ${waitSeconds}s for ${providerName}...`);
      await new Promise(resolve => setTimeout(resolve, waitSeconds * 1000));
    }
  }
}

export default {
  createRateLimiter,
  getRateLimiter,
  getAllRateLimitStatus,
  withRateLimit
};

