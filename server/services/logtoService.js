/**
 * Logto Service
 * 
 * Handles Logto token verification, user management, and Management API integration.
 * Implements M2M (Machine-to-Machine) authentication for server-side operations.
 * 
 * @see https://docs.logto.io/end-user-flows/organization-experience/setup-app-service-with-management-api
 */

import { createRemoteJWKSet, jwtVerify } from 'jose';
import crypto from 'crypto';
import { createLogger } from '../utils/logger.js';
import User from '../models/User.js';
import WaitlistEntry from '../models/WaitlistEntry.js';
import VIPWaitlistEntry from '../models/VIPWaitlistEntry.js';

const logger = createLogger('LogtoService');

// Logto configuration
const LOGTO_ENDPOINT = process.env.LOGTO_ENDPOINT;
const LOGTO_APP_ID_WEB = process.env.LOGTO_APP_ID_WEB;
const LOGTO_APP_ID_IOS = process.env.LOGTO_APP_ID_IOS;

// Allowed audiences (both web and iOS app IDs)
const ALLOWED_AUDIENCES = [LOGTO_APP_ID_WEB, LOGTO_APP_ID_IOS].filter(Boolean);

// M2M (Machine-to-Machine) configuration for Management API
const LOGTO_M2M_APP_ID = process.env.LOGTO_MANAGEMENT_API_APP_ID;
const LOGTO_M2M_APP_SECRET = process.env.LOGTO_MANAGEMENT_API_APP_SECRET;

if (!LOGTO_M2M_APP_ID || !LOGTO_M2M_APP_SECRET) {
  logger.warn('Logto M2M credentials not configured (LOGTO_MANAGEMENT_API_APP_ID / LOGTO_MANAGEMENT_API_APP_SECRET missing) — tier sync to Logto disabled');
}

// JWKS client (lazy initialized)
let jwksClient = null;

// M2M token cache
let m2mTokenCache = {
  token: null,
  expiresAt: 0,
};

/**
 * Get or create JWKS client for token verification
 */
const getJwksClient = () => {
  if (!LOGTO_ENDPOINT) {
    throw new Error('LOGTO_ENDPOINT not configured');
  }
  
  if (!jwksClient) {
    const jwksUrl = new URL(`${LOGTO_ENDPOINT}/oidc/jwks`);
    jwksClient = createRemoteJWKSet(jwksUrl);
    logger.info('Initialized Logto JWKS client', { jwksUrl: jwksUrl.toString() });
  }
  
  return jwksClient;
};

/**
 * Get M2M access token for Management API calls
 * Implements token caching to avoid unnecessary token requests
 * @returns {Promise<string>} - Access token
 */
const getM2MAccessToken = async () => {
  // Check cache first (with 60s buffer before expiry)
  if (m2mTokenCache.token && Date.now() < m2mTokenCache.expiresAt - 60000) {
    return m2mTokenCache.token;
  }

  if (!LOGTO_ENDPOINT || !LOGTO_M2M_APP_ID || !LOGTO_M2M_APP_SECRET) {
    throw new Error('Logto Management API credentials not configured');
  }

  logger.debug('Acquiring new M2M access token');

  const tokenResponse = await fetch(`${LOGTO_ENDPOINT}/oidc/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: LOGTO_M2M_APP_ID,
      client_secret: LOGTO_M2M_APP_SECRET,
      resource: `${LOGTO_ENDPOINT}/api`,
      scope: 'all',
    }),
  });

  if (!tokenResponse.ok) {
    const error = await tokenResponse.text();
    logger.error('Failed to get M2M access token', { error, status: tokenResponse.status });
    throw new Error('Failed to authenticate with Logto Management API');
  }

  const data = await tokenResponse.json();
  
  // Cache the token
  m2mTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in * 1000),
  };

  logger.info('M2M access token acquired successfully');
  return data.access_token;
};

/**
 * Make an authenticated request to Logto Management API
 * @param {string} endpoint - API endpoint (e.g., '/api/users')
 * @param {object} options - Fetch options
 * @returns {Promise<object>} - API response
 */
const callManagementAPI = async (endpoint, options = {}) => {
  const token = await getM2MAccessToken();
  
  const url = `${LOGTO_ENDPOINT}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    logger.error('Management API call failed', { 
      endpoint, 
      status: response.status, 
      error 
    });
    throw new Error(`Management API error: ${response.status}`);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return null;
  }

  return response.json();
};

export const LogtoService = {
  /**
   * Verify a Logto access token and return the payload
   * @param {string} token - The access token to verify
   * @returns {Promise<object|null>} - Token payload or null if invalid
   */
  async verifyToken(token) {
    if (!LOGTO_ENDPOINT) {
      logger.warn('Logto not configured, skipping token verification');
      return null;
    }

    if (ALLOWED_AUDIENCES.length === 0) {
      logger.warn('No Logto app IDs configured (LOGTO_APP_ID_WEB or LOGTO_APP_ID_IOS)');
      return null;
    }

    // Check if token looks like a JWT (3 parts separated by dots)
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) {
      logger.warn('Token is not a JWT (opaque token received). Expected ID token.');
      return null;
    }

    try {
      const jwks = getJwksClient();
      
      logger.debug('Verifying Logto token', { 
        allowedAudiences: ALLOWED_AUDIENCES,
        issuer: `${LOGTO_ENDPOINT}/oidc`
      });
      
      // Try verifying with each allowed audience
      for (const audience of ALLOWED_AUDIENCES) {
        try {
          const { payload } = await jwtVerify(token, jwks, {
            issuer: `${LOGTO_ENDPOINT}/oidc`,
            audience: audience,
          });

          logger.info('Logto token verified successfully', { 
            sub: payload.sub,
            email: payload.email,
            audience 
          });

          return payload;
        } catch (audienceError) {
          logger.debug('Audience mismatch, trying next', { 
            tried: audience, 
            error: audienceError.message 
          });
          // If audience mismatch, try next audience
          if (audienceError.code === 'ERR_JWT_CLAIM_VALIDATION_FAILED' && 
              audienceError.claim === 'aud') {
            continue;
          }
          // Other errors should be thrown
          throw audienceError;
        }
      }
      
      // None of the audiences matched - log the token's actual audience for debugging
      try {
        const payloadB64 = tokenParts[1];
        const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString());
        logger.warn('Token audience does not match configured app IDs', {
          tokenAudience: payload.aud,
          configuredAudiences: ALLOWED_AUDIENCES
        });
      } catch (e) {
        logger.warn('Logto token audience does not match any configured app ID');
      }
      return null;
    } catch (error) {
      logger.warn('Logto token verification failed', { 
        error: error.message,
        code: error.code 
      });
      return null;
    }
  },

  /**
   * Find or link a user by Logto subject ID
   * @param {object} logtoPayload - The verified Logto token payload
   * @returns {Promise<object|null>} - User document or null
   */
  async findOrLinkUser(logtoPayload) {
    if (!logtoPayload || !logtoPayload.sub) {
      return null;
    }

    const { sub: logtoId, email } = logtoPayload;

    try {
      // First, try to find by logtoId
      let user = await User.findOne({ logtoId });
      
      if (user) {
        logger.debug('Found user by logtoId', { logtoId, email: user.email });
        return user;
      }

      // If not found by logtoId, try to find by email and link
      if (email) {
        user = await User.findOne({ email: email.toLowerCase() });
        
        if (user) {
          // Link the logtoId to existing user
          user.logtoId = logtoId;
          await user.save();
          logger.info('Linked logtoId to existing user', { 
            logtoId, 
            email: user.email,
            userId: user._id 
          });
          return user;
        }
      }

      // User not found - they need to be created
      // For now, return null - user creation should happen through proper signup flow
      logger.debug('No user found for Logto subject', { logtoId, email });
      return null;
    } catch (error) {
      logger.error('Error finding/linking Logto user', { 
        error: error.message,
        logtoId,
        email 
      });
      return null;
    }
  },

  /**
   * Verify token and get user in one call
   * @param {string} token - The access token
   * @returns {Promise<{user: object, payload: object}|null>}
   */
  async verifyAndGetUser(token) {
    const payload = await this.verifyToken(token);
    
    if (!payload) {
      return null;
    }

    const user = await this.findOrLinkUser(payload);
    
    if (!user) {
      // Token is valid but user doesn't exist in our system
      logger.warn('Valid Logto token but no user found', { 
        logtoId: payload.sub,
        email: payload.email 
      });
      return null;
    }

    return { user, payload };
  },

  /**
   * Check if Logto is properly configured
   */
  isConfigured() {
    return !!(LOGTO_ENDPOINT && ALLOWED_AUDIENCES.length > 0);
  },

  /**
   * Check if Management API is configured
   */
  isManagementAPIConfigured() {
    return !!(LOGTO_ENDPOINT && LOGTO_M2M_APP_ID && LOGTO_M2M_APP_SECRET);
  },

  /**
   * Get Logto configuration info (for debugging)
   */
  getConfigInfo() {
    return {
      endpoint: LOGTO_ENDPOINT || 'NOT SET',
      appIdWeb: LOGTO_APP_ID_WEB ? `${LOGTO_APP_ID_WEB.substring(0, 8)}...` : 'NOT SET',
      appIdIOS: LOGTO_APP_ID_IOS ? `${LOGTO_APP_ID_IOS.substring(0, 8)}...` : 'NOT SET',
      allowedAudiences: ALLOWED_AUDIENCES.length,
      m2mConfigured: this.isManagementAPIConfigured(),
      isConfigured: this.isConfigured(),
    };
  },

  // ========================================
  // Management API Methods
  // ========================================

  /**
   * Create a user in Logto via Management API
   * @param {object} userData - User data
   * @param {string} userData.email - User email (required)
   * @param {string} [userData.name] - User display name
   * @param {object} [userData.customData] - Custom user data
   * @returns {Promise<object>} - Created user
   */
  async createUser(userData) {
    if (!this.isManagementAPIConfigured()) {
      throw new Error('Management API not configured');
    }

    const { email, name, customData = {} } = userData;

    logger.info('Creating user in Logto', { email });

    const user = await callManagementAPI('/api/users', {
      method: 'POST',
      body: JSON.stringify({
        primaryEmail: email.toLowerCase(),
        name: name || email.split('@')[0],
        customData,
      }),
    });

    logger.info('User created in Logto', { logtoId: user.id, email });
    return user;
  },

  /**
   * Get a user from Logto by ID
   * @param {string} userId - Logto user ID
   * @returns {Promise<object|null>} - User or null
   */
  async getUserById(userId) {
    if (!this.isManagementAPIConfigured()) {
      return null;
    }

    try {
      return await callManagementAPI(`/api/users/${userId}`);
    } catch (error) {
      logger.debug('User not found in Logto', { userId });
      return null;
    }
  },

  /**
   * Find a user in Logto by email
   * @param {string} email - User email
   * @returns {Promise<object|null>} - User or null
   */
  async getUserByEmail(email) {
    if (!this.isManagementAPIConfigured()) {
      return null;
    }

    try {
      const users = await callManagementAPI(
        `/api/users?search=${encodeURIComponent(email)}&searchFields=primaryEmail`
      );
      
      // Find exact match
      const user = users?.find(u => 
        u.primaryEmail?.toLowerCase() === email.toLowerCase()
      );
      
      return user || null;
    } catch (error) {
      logger.debug('Error finding user by email', { email, error: error.message });
      return null;
    }
  },

  /**
   * Update user custom data in Logto
   * @param {string} userId - Logto user ID
   * @param {object} customData - Custom data to merge
   * @returns {Promise<object>} - Updated user
   */
  async updateUserCustomData(userId, customData) {
    if (!this.isManagementAPIConfigured()) {
      throw new Error('Management API not configured');
    }

    logger.debug('Updating user custom data', { userId });

    // Get current user to merge custom data
    const currentUser = await this.getUserById(userId);
    const mergedData = { ...currentUser?.customData, ...customData };

    return await callManagementAPI(`/api/users/${userId}/custom-data`, {
      method: 'PATCH',
      body: JSON.stringify({ customData: mergedData }),
    });
  },

  /**
   * Create or get a user - useful for sign-up flows
   * @param {object} userData - User data
   * @returns {Promise<{user: object, created: boolean}>}
   */
  async findOrCreateUser(userData) {
    const { email } = userData;

    // Check if user exists
    let logtoUser = await this.getUserByEmail(email);
    
    if (logtoUser) {
      return { user: logtoUser, created: false };
    }

    // Create new user
    logtoUser = await this.createUser(userData);
    return { user: logtoUser, created: true };
  },

  /**
   * Sync a local user with Logto
   * Creates the user in Logto if not exists, or links them
   * @param {object} localUser - Local MongoDB user
   * @returns {Promise<object>} - Updated local user with logtoId
   */
  async syncUserWithLogto(localUser) {
    if (!this.isManagementAPIConfigured()) {
      logger.warn('Management API not configured, skipping Logto sync');
      return localUser;
    }

    // If already linked, verify it still exists
    if (localUser.logtoId) {
      const logtoUser = await this.getUserById(localUser.logtoId);
      if (logtoUser) {
        return localUser;
      }
      // User was deleted from Logto, clear the link
      localUser.logtoId = null;
    }

    try {
      // Try to find by email first
      let logtoUser = await this.getUserByEmail(localUser.email);

      if (!logtoUser) {
        // Create in Logto
        const name = localUser.profile?.firstName && localUser.profile?.lastName
          ? `${localUser.profile.firstName} ${localUser.profile.lastName}`
          : localUser.email.split('@')[0];

        logtoUser = await this.createUser({
          email: localUser.email,
          name,
          customData: {
            heirUserId: localUser._id.toString(),
            syncedAt: new Date().toISOString(),
          },
        });
      }

      // Link the Logto ID
      localUser.logtoId = logtoUser.id;
      await localUser.save();

      logger.info('User synced with Logto', { 
        email: localUser.email, 
        logtoId: logtoUser.id 
      });

      return localUser;
    } catch (error) {
      logger.error('Failed to sync user with Logto', { 
        email: localUser.email, 
        error: error.message 
      });
      return localUser;
    }
  },

  // ========================================
  // Platform Integration Methods
  // ========================================

  /**
   * Find or create User and WaitlistEntry records for Logto authentication.
   * This unified method handles platform access by ensuring both records exist
   * and are properly linked.
   *
   * @param {object} logtoPayload - The verified Logto token payload
   * @param {string} logtoPayload.sub - Logto subject ID
   * @param {string} [logtoPayload.email] - User email
   * @param {string} [logtoPayload.name] - User display name
   * @param {object} [options] - Additional options
   * @param {boolean} [options.isVIP] - Whether to handle VIPWaitlistEntry instead
   * @param {string} [options.referralCode] - Referral code for signup bonus
   * @returns {Promise<{user: object, waitlistEntry: object, vipWaitlistEntry?: object, userCreated: boolean, waitlistCreated: boolean}>}
   */
  async findOrCreateUserAndWaitlist(logtoPayload, options = {}) {
    const { sub: logtoId, email, name } = logtoPayload;
    const { isVIP = false, referralCode = null } = options;
    const normalizedEmail = email ? email.toLowerCase() : null;

    if (!logtoId) {
      throw new Error('Logto ID is required');
    }

    logger.info('findOrCreateUserAndWaitlist called', {
      logtoId: logtoId.substring(0, 20) + '...',
      hasEmail: !!email,
      isVIP,
      hasReferralCode: !!referralCode
    });

    let user = null;
    let waitlistEntry = null;
    let vipWaitlistEntry = null;
    let userCreated = false;
    let waitlistCreated = false;
    let vipWaitlistCreated = false;

    // ========================================
    // Step 1: Find or Create User
    // ========================================

    // Try to find by logtoId first
    user = await User.findOne({ logtoId });

    if (!user && normalizedEmail) {
      // Try to find by email and link
      user = await User.findOne({ email: normalizedEmail });
      if (user && !user.logtoId) {
        user.logtoId = logtoId;
        await user.save();
        logger.info('Linked logtoId to existing User', { userId: user._id, logtoId });
      }
    }

    if (!user) {
      // Create new User
      const firstName = name?.split(' ')[0] || '';
      const lastName = name?.split(' ').slice(1).join(' ') || '';

      user = new User({
        email: normalizedEmail,
        logtoId,
        profile: { firstName, lastName },
        auth: { approvalStatus: 'approved' }, // Auto-approve Logto users
      });
      await user.save();
      userCreated = true;
      logger.info('Created new User from Logto', { userId: user._id, email: normalizedEmail, logtoId });
    }

    // ========================================
    // Step 2: Find or Create WaitlistEntry (Regular)
    // ========================================

    // Try to find by logtoId first
    waitlistEntry = await WaitlistEntry.findOne({ logtoId });

    if (!waitlistEntry && normalizedEmail) {
      // Try to find by email
      waitlistEntry = await WaitlistEntry.findOne({ email: normalizedEmail });
      if (waitlistEntry && !waitlistEntry.logtoId) {
        try {
          waitlistEntry.logtoId = logtoId;
          // Also link userId if not set
          if (!waitlistEntry.userId) {
            waitlistEntry.userId = user._id;
          }
          await waitlistEntry.save();
          logger.info('Linked logtoId to existing WaitlistEntry', { waitlistId: waitlistEntry._id, logtoId });
        } catch (linkError) {
          if (linkError.code === 11000) {
            // Duplicate key - another entry has this logtoId
            logger.warn('LogtoId collision on WaitlistEntry link', { logtoId, email: normalizedEmail });
            const existing = await WaitlistEntry.findOne({ logtoId });
            if (existing) waitlistEntry = existing;
          } else {
            throw linkError;
          }
        }
      }
    }

    if (!waitlistEntry) {
      // Create new WaitlistEntry with signup bonus
      const newReferralCode = crypto.randomBytes(4).toString('hex');

      // Handle referral
      let referrer = null;
      if (referralCode) {
        referrer = await WaitlistEntry.findOne({
          $or: [{ referralCode }, { username: referralCode }]
        });
      }

      waitlistEntry = new WaitlistEntry({
        logtoId,
        email: normalizedEmail,
        userId: user._id,
        referralCode: newReferralCode,
        points: 100, // Signup bonus
        referredBy: referrer?._id || null,
      });
      await waitlistEntry.save();
      waitlistCreated = true;
      logger.info('Created new WaitlistEntry from Logto', { waitlistId: waitlistEntry._id, points: 100 });

      // Award referral points to referrer
      if (referrer) {
        referrer.referralCount = (referrer.referralCount || 0) + 1;
        referrer.points = (referrer.points || 0) + 100;
        referrer.lastReferralAt = new Date();
        await referrer.save();
        logger.info('Awarded referral points', { referrerId: referrer._id, newPoints: referrer.points });
      }
    } else {
      // Ensure userId is linked
      if (!waitlistEntry.userId) {
        waitlistEntry.userId = user._id;
        await waitlistEntry.save();
        logger.debug('Linked userId to existing WaitlistEntry', { waitlistId: waitlistEntry._id, userId: user._id });
      }
    }

    // ========================================
    // Step 3: Find or Create VIPWaitlistEntry (if isVIP)
    // ========================================

    if (isVIP) {
      // Try to find by logtoId first
      vipWaitlistEntry = await VIPWaitlistEntry.findOne({ logtoId });

      if (!vipWaitlistEntry && normalizedEmail) {
        // Try to find by email
        vipWaitlistEntry = await VIPWaitlistEntry.findOne({ email: normalizedEmail });
        if (vipWaitlistEntry && !vipWaitlistEntry.logtoId) {
          try {
            vipWaitlistEntry.logtoId = logtoId;
            if (!vipWaitlistEntry.userId) {
              vipWaitlistEntry.userId = user._id;
            }
            await vipWaitlistEntry.save();
            logger.info('Linked logtoId to existing VIPWaitlistEntry', { vipWaitlistId: vipWaitlistEntry._id, logtoId });
          } catch (linkError) {
            if (linkError.code === 11000) {
              logger.warn('LogtoId collision on VIPWaitlistEntry link', { logtoId, email: normalizedEmail });
              const existing = await VIPWaitlistEntry.findOne({ logtoId });
              if (existing) vipWaitlistEntry = existing;
            } else {
              throw linkError;
            }
          }
        }
      }

      if (!vipWaitlistEntry) {
        // Create new VIPWaitlistEntry with signup bonus
        const newVIPReferralCode = crypto.randomBytes(4).toString('hex');

        // Handle VIP referral
        let vipReferrer = null;
        if (referralCode) {
          vipReferrer = await VIPWaitlistEntry.findOne({
            $or: [{ referralCode }, { username: referralCode }]
          });
        }

        vipWaitlistEntry = new VIPWaitlistEntry({
          logtoId,
          email: normalizedEmail,
          userId: user._id,
          referralCode: newVIPReferralCode,
          points: 100, // Signup bonus
          referredBy: vipReferrer?._id || null,
        });
        await vipWaitlistEntry.save();
        vipWaitlistCreated = true;
        logger.info('Created new VIPWaitlistEntry from Logto', { vipWaitlistId: vipWaitlistEntry._id, points: 100 });

        // Award referral points to VIP referrer
        if (vipReferrer) {
          vipReferrer.referralCount = (vipReferrer.referralCount || 0) + 1;
          vipReferrer.points = (vipReferrer.points || 0) + 100;
          vipReferrer.lastReferralAt = new Date();
          await vipReferrer.save();
          logger.info('Awarded VIP referral points', { vipReferrerId: vipReferrer._id, newPoints: vipReferrer.points });
        }
      } else {
        // Ensure userId is linked
        if (!vipWaitlistEntry.userId) {
          vipWaitlistEntry.userId = user._id;
          await vipWaitlistEntry.save();
          logger.debug('Linked userId to existing VIPWaitlistEntry', { vipWaitlistId: vipWaitlistEntry._id, userId: user._id });
        }
      }
    }

    // Update lastLoginAt for waitlist entries
    const now = new Date();
    if (waitlistEntry) {
      waitlistEntry.lastLoginAt = now;
      await waitlistEntry.save();
    }
    if (vipWaitlistEntry) {
      vipWaitlistEntry.lastLoginAt = now;
      await vipWaitlistEntry.save();
    }

    return {
      user,
      waitlistEntry,
      vipWaitlistEntry: isVIP ? vipWaitlistEntry : null,
      userCreated,
      waitlistCreated,
      vipWaitlistCreated: isVIP ? vipWaitlistCreated : false,
    };
  },

  // ========================================
  // Organization API Methods (for future use)
  // ========================================

  /**
   * List all organizations
   * @returns {Promise<Array>} - List of organizations
   */
  async listOrganizations() {
    if (!this.isManagementAPIConfigured()) {
      return [];
    }

    return await callManagementAPI('/api/organizations');
  },

  /**
   * Create an organization
   * @param {object} orgData - Organization data
   * @returns {Promise<object>} - Created organization
   */
  async createOrganization(orgData) {
    if (!this.isManagementAPIConfigured()) {
      throw new Error('Management API not configured');
    }

    const { name, description } = orgData;

    logger.info('Creating organization in Logto', { name });

    return await callManagementAPI('/api/organizations', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
  },

  /**
   * Add a user to an organization
   * @param {string} organizationId - Organization ID
   * @param {string} userId - User ID
   * @returns {Promise<void>}
   */
  async addUserToOrganization(organizationId, userId) {
    if (!this.isManagementAPIConfigured()) {
      throw new Error('Management API not configured');
    }

    logger.info('Adding user to organization', { organizationId, userId });

    await callManagementAPI(`/api/organizations/${organizationId}/users`, {
      method: 'POST',
      body: JSON.stringify({ userIds: [userId] }),
    });
  },

  /**
   * Remove a user from an organization
   * @param {string} organizationId - Organization ID
   * @param {string} userId - User ID
   * @returns {Promise<void>}
   */
  async removeUserFromOrganization(organizationId, userId) {
    if (!this.isManagementAPIConfigured()) {
      throw new Error('Management API not configured');
    }

    logger.info('Removing user from organization', { organizationId, userId });

    await callManagementAPI(`/api/organizations/${organizationId}/users/${userId}`, {
      method: 'DELETE',
    });
  },

  /**
   * Get organization members
   * @param {string} organizationId - Organization ID
   * @returns {Promise<Array>} - List of users
   */
  async getOrganizationMembers(organizationId) {
    if (!this.isManagementAPIConfigured()) {
      return [];
    }

    return await callManagementAPI(`/api/organizations/${organizationId}/users`);
  },

  // ========================================
  // Webhook Event Handlers
  // ========================================

  /**
   * Handle Logto webhook events
   * @param {string} event - Event type
   * @param {object} payload - Event payload
   */
  async handleWebhookEvent(event, payload) {
    logger.info('Processing Logto webhook', { event });

    switch (event) {
      case 'User.Created':
        await this.handleUserCreated(payload);
        break;
      case 'User.Deleted':
        await this.handleUserDeleted(payload);
        break;
      case 'User.Data.Updated':
        await this.handleUserUpdated(payload);
        break;
      default:
        logger.debug('Unhandled Logto webhook event', { event });
    }
  },

  /**
   * Handle user created event from Logto
   */
  async handleUserCreated(payload) {
    const { id: logtoId, primaryEmail: email, name } = payload;

    if (!email) {
      logger.warn('User created without email, skipping', { logtoId });
      return;
    }

    // Check if user already exists locally
    let user = await User.findOne({ email: email.toLowerCase() });

    if (user) {
      // Link to existing user
      if (!user.logtoId) {
        user.logtoId = logtoId;
        await user.save();
        logger.info('Linked existing user to Logto', { email, logtoId });
      }
      return;
    }

    // Create new local user
    user = new User({
      email: email.toLowerCase(),
      logtoId,
      profile: {
        firstName: name?.split(' ')[0] || '',
        lastName: name?.split(' ').slice(1).join(' ') || '',
      },
      authProvider: 'logto',
    });

    await user.save();
    logger.info('Created local user from Logto webhook', { email, logtoId });
  },

  /**
   * Handle user deleted event from Logto
   */
  async handleUserDeleted(payload) {
    const { id: logtoId } = payload;

    // Clear the logtoId from local user (don't delete the user)
    const result = await User.updateOne(
      { logtoId },
      { $unset: { logtoId: 1 } }
    );

    if (result.modifiedCount > 0) {
      logger.info('Unlinked deleted Logto user', { logtoId });
    }
  },

  /**
   * Handle user updated event from Logto
   */
  async handleUserUpdated(payload) {
    const { id: logtoId, primaryEmail: email, name } = payload;

    const user = await User.findOne({ logtoId });
    
    if (!user) {
      logger.debug('User update received but not found locally', { logtoId });
      return;
    }

    // Update email if changed
    if (email && user.email !== email.toLowerCase()) {
      user.email = email.toLowerCase();
    }

    // Update name if provided
    if (name) {
      user.profile = user.profile || {};
      user.profile.firstName = name.split(' ')[0] || user.profile.firstName;
      user.profile.lastName = name.split(' ').slice(1).join(' ') || user.profile.lastName;
    }

    await user.save();
    logger.debug('Updated local user from Logto', { logtoId, email });
  },

  /**
   * Create an OIDC application via Logto Management API (RFC 7591 DCR proxy).
   * @param {object} payload - Logto POST /api/applications JSON body
   * @returns {Promise<object>}
   */
  async createOidcApplication(payload) {
    return callManagementAPI('/api/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export default LogtoService;
