import UsageLog from '../models/UsageLog.js';
import Subscription from '../models/Subscription.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('UsageTracker');

/**
 * Usage tracking middleware
 * Logs API requests for analytics and enforces rate limits based on subscription
 */
export const trackUsage = async (req, res, next) => {
  const startTime = Date.now();
  
  // Store original end function
  const originalEnd = res.end;
  const originalJson = res.json;
  
  // Track response data
  let responseSize = 0;
  
  // Override res.json to capture response size
  res.json = function(data) {
    const jsonString = JSON.stringify(data);
    responseSize = Buffer.byteLength(jsonString, 'utf8');
    return originalJson.call(this, data);
  };
  
  // Override res.end to log after response
  res.end = function(chunk, encoding) {
    // Call original end
    originalEnd.call(this, chunk, encoding);
    
    // Log the request asynchronously (don't block response)
    setImmediate(async () => {
      try {
        // Only log if we have an API key (authenticated API request)
        if (req.apiKey) {
          const responseTime = Date.now() - startTime;
          
          // Create usage log entry
          await UsageLog.logRequest({
            apiKeyId: req.apiKey._id,
            userId: req.apiKey.owner,
            endpoint: req.path,
            method: req.method,
            statusCode: res.statusCode,
            responseTime,
            responseSize,
            ip: req.ip || req.connection?.remoteAddress,
            userAgent: req.get('user-agent'),
            error: res.statusCode >= 400 ? {
              code: res.statusCode.toString(),
              message: res.statusMessage
            } : undefined
          });
          
          // Increment subscription usage counter
          try {
            const subscription = await Subscription.findOne({ user: req.apiKey.owner });
            if (subscription) {
              await subscription.incrementUsage();
            }
          } catch (subError) {
            logger.warn('Failed to increment subscription usage', { error: subError.message });
          }
          
          logger.debug('Request logged', {
            apiKey: req.apiKey.keyPrefix,
            endpoint: req.path,
            status: res.statusCode,
            responseTime
          });
        }
      } catch (error) {
        // Don't let logging errors affect the response
        logger.error('Failed to log usage', { 
          error: error.message,
          endpoint: req.path 
        });
      }
    });
  };
  
  next();
};

/**
 * Rate limit checker middleware
 * Checks if the user has exceeded their subscription limits
 */
export const checkSubscriptionLimits = async (req, res, next) => {
  try {
    // Skip if no API key (not an authenticated API request)
    if (!req.apiKey) {
      return next();
    }
    
    // Get user's subscription
    let subscription = await Subscription.findOne({ user: req.apiKey.owner });
    
    // Create default free subscription if none exists
    if (!subscription) {
      subscription = await Subscription.create({
        user: req.apiKey.owner,
        plan: 'free',
        status: 'active'
      });
    }
    
    // Check if subscription is active
    if (subscription.status !== 'active' && subscription.status !== 'trialing') {
      return res.status(403).json({
        success: false,
        error: {
          code: 'SUBSCRIPTION_INACTIVE',
          message: 'Your subscription is not active. Please update your payment method.',
          status: subscription.status
        }
      });
    }
    
    // Check rate limits
    if (!subscription.canMakeRequest()) {
      const limits = subscription.getEffectiveLimits();
      
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'You have exceeded your API rate limit.',
          limits: {
            requestsPerMonth: limits.requestsPerMonth,
            requestsPerDay: limits.requestsPerDay,
            currentMonthUsage: subscription.usage.currentMonth,
            currentDayUsage: subscription.usage.currentDay
          },
          upgrade: subscription.plan !== 'enterprise' 
            ? 'Upgrade your plan for higher limits: /developers/billing'
            : undefined
        }
      });
    }
    
    // Attach subscription to request for downstream use
    req.subscription = subscription;
    
    next();
  } catch (error) {
    logger.error('Error checking subscription limits', { 
      error: error.message,
      userId: req.apiKey?.owner 
    });
    next(error);
  }
};

/**
 * Combined middleware that tracks usage and checks limits
 */
export const usageMiddleware = [checkSubscriptionLimits, trackUsage];

/**
 * Lightweight usage tracker for high-frequency endpoints
 * Batches writes to reduce database load
 */
class BatchedUsageTracker {
  constructor() {
    this.buffer = [];
    this.flushInterval = 5000; // Flush every 5 seconds
    this.maxBufferSize = 100; // Or when buffer reaches 100 items
    
    // Start flush interval
    setInterval(() => this.flush(), this.flushInterval);
  }
  
  add(logData) {
    this.buffer.push(logData);
    
    if (this.buffer.length >= this.maxBufferSize) {
      this.flush();
    }
  }
  
  async flush() {
    if (this.buffer.length === 0) return;
    
    const toWrite = this.buffer.splice(0, this.buffer.length);
    
    try {
      await UsageLog.insertMany(toWrite, { ordered: false });
      logger.debug(`Flushed ${toWrite.length} usage logs`);
    } catch (error) {
      logger.error('Failed to flush usage logs', { 
        error: error.message,
        count: toWrite.length 
      });
    }
  }
}

// Singleton instance
export const batchedTracker = new BatchedUsageTracker();

/**
 * High-performance usage tracker using batching
 * Use this for high-frequency endpoints
 */
export const trackUsageBatched = (req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    if (req.apiKey) {
      batchedTracker.add({
        apiKey: req.apiKey._id,
        user: req.apiKey.owner,
        endpoint: req.path,
        method: req.method,
        statusCode: res.statusCode,
        responseTime: Date.now() - startTime,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        timestamp: new Date()
      });
    }
  });
  
  next();
};

export default trackUsage;

