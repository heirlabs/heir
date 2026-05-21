/**
 * Authentication Middleware for Integrations Service
 * 
 * Validates JWTs issued by the main HEIR service.
 * Uses the same JWT_SECRET for cross-service auth.
 */
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('Auth');

/**
 * Validate JWT token from cookies or Authorization header
 */
export function validateToken(req, res, next) {
  // Get token from cookie or Authorization header
  const token = req.cookies?.token || 
                req.headers.authorization?.split(' ')[1] ||
                req.headers['x-auth-token'];
  
  if (!token) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required'
      }
    });
  }
  
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    
    // Attach user info to request
    req.user = {
      _id: decoded.userId || decoded._id || decoded.sub,
      email: decoded.email,
      tier: decoded.tier || decoded.subscription?.tier,
      ...decoded
    };
    
    next();
  } catch (err) {
    logger.warn('Token validation failed', { error: err.message });
    
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'Token has expired. Please log in again.'
        }
      });
    }
    
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid authentication token'
      }
    });
  }
}

/**
 * Optional auth - attach user if token present, but don't require it
 */
export function optionalAuth(req, res, next) {
  const token = req.cookies?.token || 
                req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return next();
  }
  
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = {
      _id: decoded.userId || decoded._id || decoded.sub,
      email: decoded.email,
      tier: decoded.tier || decoded.subscription?.tier,
      ...decoded
    };
  } catch (err) {
    // Token invalid but continue without user
    logger.debug('Optional auth failed', { error: err.message });
  }
  
  next();
}

/**
 * Require specific subscription tier
 */
export function requireTier(...allowedTiers) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required'
        }
      });
    }
    
    const userTier = req.user.tier || 'basic';
    
    // Tier hierarchy
    const tierOrder = ['basic', 'standard', 'premium', 'family_office', 'god'];
    const userTierIndex = tierOrder.indexOf(userTier);
    
    // Check if user has at least one of the required tiers
    const hasAccess = allowedTiers.some(tier => {
      const requiredIndex = tierOrder.indexOf(tier);
      return userTierIndex >= requiredIndex;
    });
    
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'TIER_REQUIRED',
          message: `This feature requires ${allowedTiers[0]} tier or higher`,
          requiredTier: allowedTiers[0],
          currentTier: userTier
        }
      });
    }
    
    next();
  };
}

export default {
  validateToken,
  optionalAuth,
  requireTier
};
