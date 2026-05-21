/**
 * Dual Auth Middleware
 * 
 * Validates both legacy JWT tokens and Logto tokens.
 * This allows a seamless migration where both auth systems work simultaneously.
 * 
 * Supports:
 * - Legacy JWT tokens (magic link, Apple ID)
 * - Logto access tokens
 * - Logto organization tokens (with organization context)
 * 
 * IMPORTANT: Legacy auth (magic link, Apple ID) remains fully functional.
 * Logto is only used when explicitly enabled via feature flags.
 * 
 * @see https://docs.logto.io/end-user-flows/organization-experience/setup-app-service-with-management-api
 */

import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { AuthFeatureFlags } from '../config/authFeatureFlags.js';
import LogtoService from '../services/logtoService.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('DualAuth');

// Legacy JWT configuration (same as existing auth.js)
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-secret-key-ONLY-for-development' : undefined);
const DEV_USER_ID = new mongoose.Types.ObjectId('000000000000000000000001');

// Organization token claim
const ORGANIZATION_CLAIM = 'urn:logto:organization_id';
const ORGANIZATION_ROLES_CLAIM = 'urn:logto:organization_roles';

/**
 * Verify legacy JWT token (existing implementation)
 * @param {string} token - JWT token
 * @returns {Promise<object|null>} - User or null
 */
async function verifyLegacyToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);
    return user || null;
  } catch (error) {
    return null;
  }
}

/**
 * Verify Logto token and extract organization context
 * @param {string} token - Logto access token
 * @returns {Promise<{user: object, payload: object, organization: object|null}|null>}
 */
async function verifyLogtoToken(token) {
  if (!AuthFeatureFlags.isLogtoEnabled || !LogtoService.isConfigured()) {
    return null;
  }

  const result = await LogtoService.verifyAndGetUser(token);
  
  if (!result) {
    return null;
  }

  // Extract organization context from token if present
  // This supports organization-scoped tokens per Logto docs
  const { payload } = result;
  let organization = null;

  if (payload[ORGANIZATION_CLAIM]) {
    organization = {
      id: payload[ORGANIZATION_CLAIM],
      roles: payload[ORGANIZATION_ROLES_CLAIM] || [],
      // Extract scopes relevant to this organization
      scopes: payload.scope?.split(' ').filter(s => s.startsWith('org:')) || [],
    };
    
    logger.debug('Organization context extracted from token', {
      organizationId: organization.id,
      roles: organization.roles,
    });
  }

  return { ...result, organization };
}

/**
 * Dual Auth Middleware
 * 
 * Attempts to authenticate using both legacy and Logto tokens.
 * The order of attempts is controlled by feature flags.
 */
export const dualAuthMiddleware = async (req, res, next) => {
  // DEV BYPASS: Skip auth in development with header
  const devBypass = req.headers['x-dev-bypass'] === 'true';
  if (process.env.NODE_ENV !== 'production' && devBypass) {
    req.user = {
      _id: DEV_USER_ID,
      email: 'dev@test.com',
      profile: {
        firstName: 'Dev',
        lastName: 'Tester',
        kycVerified: true,
        jurisdiction: 'US-CA'
      },
      role: 'user',
      vaults: [],
      languageCode: 'en'
    };
    req.authProvider = 'dev-bypass';
    logger.debug('[DEV] Auth bypass active');
    return next();
  }

  // Get token from cookie or authorization header
  const token = req.cookies?.heir_auth || (req.headers.authorization?.split(' ')[1]);
  
  if (!token) {
    return res.status(401).json({ error: 'No authentication token provided' });
  }

  let user = null;
  let authProvider = null;
  let logtoPayload = null;
  let organization = null;

  // Determine verification order based on feature flags
  const shouldTryLogtoFirst = AuthFeatureFlags.shouldTryLogtoFirst;
  const shouldTryLegacy = AuthFeatureFlags.shouldTryLegacy;

  if (shouldTryLogtoFirst) {
    // Try Logto first
    const logtoResult = await verifyLogtoToken(token);
    if (logtoResult) {
      user = logtoResult.user;
      logtoPayload = logtoResult.payload;
      organization = logtoResult.organization;
      authProvider = 'logto';
      logger.debug('Authenticated via Logto', { email: user.email });
    }
  }

  // If Logto didn't work (or wasn't tried), try legacy
  if (!user && shouldTryLegacy) {
    user = await verifyLegacyToken(token);
    if (user) {
      authProvider = 'legacy';
      logger.debug('Authenticated via legacy JWT', { email: user.email });
    }
  }

  // If still no user and we haven't tried Logto yet, try it now
  if (!user && !shouldTryLogtoFirst && AuthFeatureFlags.isLogtoEnabled) {
    const logtoResult = await verifyLogtoToken(token);
    if (logtoResult) {
      user = logtoResult.user;
      logtoPayload = logtoResult.payload;
      organization = logtoResult.organization;
      authProvider = 'logto';
      logger.debug('Authenticated via Logto (fallback)', { email: user.email });
    }
  }

  if (!user) {
    logger.debug('All authentication methods failed');
    return res.status(401).json({ error: 'Invalid token' });
  }

  // Attach user and auth info to request
  req.user = user;
  req.userAddress = user.email; // For backwards compatibility
  req.authProvider = authProvider;
  req.logtoPayload = logtoPayload;
  
  // Attach organization context if present (for organization-scoped operations)
  req.organization = organization;
  
  // Helper to check organization permissions
  req.hasOrganizationPermission = (permission) => {
    if (!organization) return false;
    return organization.scopes?.includes(permission) || 
           organization.scopes?.includes('org:admin');
  };
  
  // Helper to check organization role
  req.hasOrganizationRole = (role) => {
    if (!organization) return false;
    return organization.roles?.includes(role);
  };

  next();
};

/**
 * Optional auth middleware - doesn't fail if no token
 * Useful for endpoints that work differently for authenticated vs anonymous users
 */
export const optionalDualAuth = async (req, res, next) => {
  const token = req.cookies?.heir_auth || (req.headers.authorization?.split(' ')[1]);
  
  if (!token) {
    req.user = null;
    req.authProvider = null;
    return next();
  }

  // Try to authenticate, but don't fail if it doesn't work
  try {
    let user = null;
    let authProvider = null;

    if (AuthFeatureFlags.shouldTryLogtoFirst) {
      const logtoResult = await verifyLogtoToken(token);
      if (logtoResult) {
        user = logtoResult.user;
        authProvider = 'logto';
      }
    }

    if (!user && AuthFeatureFlags.shouldTryLegacy) {
      user = await verifyLegacyToken(token);
      if (user) {
        authProvider = 'legacy';
      }
    }

    req.user = user;
    req.authProvider = authProvider;
  } catch (error) {
    req.user = null;
    req.authProvider = null;
  }

  next();
};

/**
 * Get the legacy verifyAuth function for routes that should ONLY use legacy auth
 * This is the same as the original auth middleware, unchanged
 */
export { verifyAuth } from './auth.js';

/**
 * Middleware to require organization context
 * Use after dualAuthMiddleware for routes that require organization-scoped access
 */
export const requireOrganization = (req, res, next) => {
  if (!req.organization) {
    return res.status(403).json({ 
      error: 'Organization context required',
      code: 'ORGANIZATION_REQUIRED'
    });
  }
  next();
};

/**
 * Middleware factory to require specific organization permission
 * @param {string} permission - Required permission (e.g., 'org:create', 'org:manage')
 */
export const requireOrganizationPermission = (permission) => {
  return (req, res, next) => {
    if (!req.organization) {
      return res.status(403).json({ 
        error: 'Organization context required',
        code: 'ORGANIZATION_REQUIRED'
      });
    }

    if (!req.hasOrganizationPermission(permission)) {
      logger.warn('Organization permission denied', {
        userId: req.user?._id,
        organizationId: req.organization.id,
        requiredPermission: permission,
        userScopes: req.organization.scopes,
      });
      
      return res.status(403).json({ 
        error: `Permission '${permission}' required`,
        code: 'PERMISSION_DENIED'
      });
    }

    next();
  };
};

/**
 * Middleware factory to require specific organization role
 * @param {string} role - Required role (e.g., 'admin', 'member')
 */
export const requireOrganizationRole = (role) => {
  return (req, res, next) => {
    if (!req.organization) {
      return res.status(403).json({ 
        error: 'Organization context required',
        code: 'ORGANIZATION_REQUIRED'
      });
    }

    if (!req.hasOrganizationRole(role)) {
      logger.warn('Organization role denied', {
        userId: req.user?._id,
        organizationId: req.organization.id,
        requiredRole: role,
        userRoles: req.organization.roles,
      });
      
      return res.status(403).json({ 
        error: `Role '${role}' required`,
        code: 'ROLE_DENIED'
      });
    }

    next();
  };
};

export default dualAuthMiddleware;
