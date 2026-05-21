import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { createLogger } from '../utils/logger.js';
import SQUAD_CONFIG from '../config/squadSubscriptionConfig.js';

const logger = createLogger('SquadRateLimiter');

// Create Redis client if available
let redisClient = null;
if (process.env.REDIS_URL) {
  try {
    const { createClient } = await import('redis');
    redisClient = createClient({ url: process.env.REDIS_URL });
    await redisClient.connect();
    logger.info('Redis connected for rate limiting');
  } catch (error) {
    logger.warn('Redis not available, using memory store for rate limiting', { 
      error: error.message 
    });
  }
}

// Helper to create rate limiter
const createRateLimiter = (options) => {
  const config = {
    ...options,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        path: req.path,
        userId: req.waitlistId || req.user?._id
      });
      
      res.status(429).json({
        error: 'Too many requests',
        message: options.message || 'Please try again later',
        retryAfter: Math.ceil(options.windowMs / 1000)
      });
    },
    skip: (req) => {
      // Skip rate limiting for health checks
      return req.path === '/health' || req.path === '/metrics';
    }
  };
  
  // Use Redis store if available
  if (redisClient) {
    config.store = new RedisStore({
      client: redisClient,
      prefix: `rate_limit_${options.prefix || 'squad'}_`
    });
  }
  
  return rateLimit(config);
};

// Daily bonus claim rate limiter
export const dailyBonusLimiter = createRateLimiter({
  windowMs: SQUAD_CONFIG.rateLimiting.dailyBonus.windowMs,
  max: SQUAD_CONFIG.rateLimiting.dailyBonus.maxAttempts,
  message: 'Too many daily bonus claim attempts',
  prefix: 'daily_bonus',
  keyGenerator: (req) => {
    const userId = req.waitlistId || req.user?._id || req.ip;
    return `daily_bonus_${userId}`;
  }
});

// Checkout session rate limiter
export const checkoutLimiter = createRateLimiter({
  windowMs: SQUAD_CONFIG.rateLimiting.checkout.windowMs,
  max: SQUAD_CONFIG.rateLimiting.checkout.maxAttempts,
  message: 'Too many checkout attempts. Please wait before trying again.',
  prefix: 'checkout',
  keyGenerator: (req) => {
    const squadId = req.params.squadId;
    const userId = req.waitlistId || req.user?._id || req.ip;
    return `checkout_${squadId}_${userId}`;
  }
});

// Powerup change rate limiter
export const powerupChangeLimiter = createRateLimiter({
  windowMs: SQUAD_CONFIG.rateLimiting.powerupChange.windowMs,
  max: SQUAD_CONFIG.rateLimiting.powerupChange.maxAttempts,
  message: 'Too many powerup changes. Please wait before trying again.',
  prefix: 'powerup',
  keyGenerator: (req) => {
    const squadId = req.params.squadId;
    return `powerup_${squadId}`;
  }
});

// General API rate limiter for squad endpoints
export const generalSquadLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per 15 minutes
  message: 'Too many requests to squad API',
  prefix: 'squad_general',
  keyGenerator: (req) => {
    const userId = req.waitlistId || req.user?._id || req.ip;
    return `general_${userId}`;
  }
});

// Strict rate limiter for sensitive operations
export const strictLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 requests per hour
  message: 'Too many sensitive operation attempts',
  prefix: 'strict',
  keyGenerator: (req) => {
    const userId = req.waitlistId || req.user?._id || req.ip;
    return `strict_${userId}`;
  }
});

// IP-based rate limiter for non-authenticated requests
export const ipLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // 50 requests per 15 minutes per IP
  message: 'Too many requests from this IP',
  prefix: 'ip',
  keyGenerator: (req) => req.ip
});

// Dynamic rate limiter based on user tier
export const dynamicLimiter = (req, res, next) => {
  // Premium users get higher limits
  const isPremium = req.squad?.isPremium || false;
  const maxRequests = isPremium ? 200 : 100;
  
  const limiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: maxRequests,
    message: `Rate limit exceeded. ${isPremium ? 'Premium' : 'Free'} tier limit: ${maxRequests} requests per 15 minutes`,
    prefix: 'dynamic',
    keyGenerator: (req) => {
      const userId = req.waitlistId || req.user?._id || req.ip;
      return `dynamic_${isPremium ? 'premium' : 'free'}_${userId}`;
    }
  });
  
  limiter(req, res, next);
};

// Distributed rate limiting for multiple servers
export class DistributedRateLimiter {
  constructor(options) {
    this.options = options;
    this.buckets = new Map();
  }
  
  async isAllowed(key) {
    if (!redisClient) {
      // Fallback to local memory
      return this.localIsAllowed(key);
    }
    
    try {
      const multi = redisClient.multi();
      const bucketKey = `rate_bucket_${this.options.prefix}_${key}`;
      const now = Date.now();
      const windowStart = now - this.options.windowMs;
      
      // Remove old entries
      multi.zRemRangeByScore(bucketKey, 0, windowStart);
      
      // Count current entries
      multi.zCard(bucketKey);
      
      // Add new entry if under limit
      multi.zAdd(bucketKey, { score: now, value: `${now}_${Math.random()}` });
      
      // Set expiry
      multi.expire(bucketKey, Math.ceil(this.options.windowMs / 1000));
      
      const results = await multi.exec();
      const count = results[1];
      
      return count < this.options.max;
    } catch (error) {
      logger.error('Distributed rate limiter error', { error: error.message });
      // Fail open in case of Redis errors
      return true;
    }
  }
  
  localIsAllowed(key) {
    const now = Date.now();
    const windowStart = now - this.options.windowMs;
    
    if (!this.buckets.has(key)) {
      this.buckets.set(key, []);
    }
    
    const bucket = this.buckets.get(key);
    
    // Remove old entries
    const validEntries = bucket.filter(time => time > windowStart);
    
    if (validEntries.length >= this.options.max) {
      return false;
    }
    
    validEntries.push(now);
    this.buckets.set(key, validEntries);
    
    return true;
  }
}

// Cleanup on shutdown
process.on('SIGINT', async () => {
  if (redisClient) {
    await redisClient.quit();
    logger.info('Redis connection closed');
  }
});

export default {
  dailyBonusLimiter,
  checkoutLimiter,
  powerupChangeLimiter,
  generalSquadLimiter,
  strictLimiter,
  ipLimiter,
  dynamicLimiter,
  DistributedRateLimiter
};