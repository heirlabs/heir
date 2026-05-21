import mongoose from 'mongoose';
import User from '../models/User.js';

// Fixed ObjectId for dev testing (must match auth.js)
const DEV_USER_ID = new mongoose.Types.ObjectId('000000000000000000000001');

/**
 * Middleware to require KYC verification for social features
 * Users must have completed identity verification to participate in the community
 */
export const kycRequired = async (req, res, next) => {
  try {
    // DEV BYPASS: Skip KYC check in development with header
    const devBypass = req.headers['x-dev-bypass'] === 'true';
    if (process.env.NODE_ENV !== 'production' && devBypass) {
      // Create a mock user for testing if not present
      if (!req.user) {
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
      } else {
        // Force KYC verified for existing user
        req.user.profile = req.user.profile || {};
        req.user.profile.kycVerified = true;
      }
      console.log('[DEV] KYC bypass active for:', req.user.email);
      return next();
    }

    // User should already be set by verifyAuth middleware
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }

    // Check KYC status
    if (!req.user.profile?.kycVerified) {
      return res.status(403).json({ 
        error: 'KYC verification required to access social features',
        code: 'KYC_REQUIRED',
        redirectTo: '/verify-identity',
        message: 'Complete identity verification to join the HEIR community'
      });
    }

    next();
  } catch (err) {
    console.error('KYC middleware error:', err);
    return res.status(500).json({ 
      error: 'Error verifying KYC status',
      code: 'KYC_CHECK_ERROR'
    });
  }
};

/**
 * Middleware to check if user has a social profile
 * Creates one if it doesn't exist (for first-time social access)
 */
export const requireSocialProfile = async (req, res, next) => {
  try {
    const SocialProfile = (await import('../models/SocialProfile.js')).default;
    
    let socialProfile = await SocialProfile.findOne({ userId: req.user._id });
    
    if (!socialProfile) {
      // Return error - user needs to create profile first
      return res.status(403).json({
        error: 'Social profile required',
        code: 'PROFILE_REQUIRED',
        redirectTo: '/community/setup',
        message: 'Set up your community profile to continue'
      });
    }

    // Attach profile to request
    req.socialProfile = socialProfile;
    next();
  } catch (err) {
    console.error('Social profile middleware error:', err);
    return res.status(500).json({ 
      error: 'Error checking social profile',
      code: 'PROFILE_CHECK_ERROR'
    });
  }
};

/**
 * Combined middleware for routes that need both KYC and social profile
 */
export const socialAccess = [kycRequired, requireSocialProfile];

/**
 * Middleware to check if user is a verified advisor
 */
export const advisorRequired = async (req, res, next) => {
  try {
    const AdvisorProfile = (await import('../models/AdvisorProfile.js')).default;
    
    const advisorProfile = await AdvisorProfile.findOne({ 
      userId: req.user._id,
      verificationStatus: 'verified'
    });
    
    if (!advisorProfile) {
      return res.status(403).json({
        error: 'Verified advisor status required',
        code: 'ADVISOR_REQUIRED',
        message: 'This action requires verified advisor credentials'
      });
    }

    req.advisorProfile = advisorProfile;
    next();
  } catch (err) {
    console.error('Advisor middleware error:', err);
    return res.status(500).json({ 
      error: 'Error checking advisor status',
      code: 'ADVISOR_CHECK_ERROR'
    });
  }
};

/**
 * Middleware to check if user is a forum moderator
 */
export const moderatorRequired = async (req, res, next) => {
  try {
    const ForumCategory = (await import('../models/ForumCategory.js')).default;
    const categoryId = req.params.categoryId || req.body.categoryId;
    
    if (!categoryId) {
      return res.status(400).json({ error: 'Category ID required' });
    }
    
    const category = await ForumCategory.findById(categoryId);
    
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    const isModerator = category.moderators.some(
      modId => modId.toString() === req.user._id.toString()
    );
    const isAdmin = req.user.role === 'admin' || req.user.role === 'god';
    
    if (!isModerator && !isAdmin) {
      return res.status(403).json({
        error: 'Moderator privileges required',
        code: 'MODERATOR_REQUIRED'
      });
    }

    req.category = category;
    next();
  } catch (err) {
    console.error('Moderator middleware error:', err);
    return res.status(500).json({ 
      error: 'Error checking moderator status',
      code: 'MODERATOR_CHECK_ERROR'
    });
  }
};

export default { 
  kycRequired, 
  requireSocialProfile, 
  socialAccess, 
  advisorRequired,
  moderatorRequired 
};

