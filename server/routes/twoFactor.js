import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import twoFactorService from '../services/twoFactorService.js';
import { authLimiter, pinLimiter } from '../middleware/rateLimiter.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('TwoFactorRoutes');

/**
 * @route GET /api/2fa/status
 * @desc Get user's 2FA status
 */
router.get('/status', verifyAuth, asyncHandler(async (req, res) => {
  try {
    const status = twoFactorService.get2FAStatus(req.user);
    
    res.json({
      success: true,
      ...status
    });
  } catch (error) {
    logger.error('Failed to get 2FA status', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to get 2FA status' });
  }
}));

/**
 * @route POST /api/2fa/setup
 * @desc Start 2FA setup process
 */
router.post('/setup', verifyAuth, authLimiter, asyncHandler(async (req, res) => {
  try {
    const user = req.user;
    
    // Check if 2FA is already enabled
    if (user.security?.twoFactor?.enabled) {
      return res.status(400).json({
        error: '2FA is already enabled',
        message: 'Disable 2FA first before setting up again'
      });
    }

    // Check if setup is already in progress
    if (user.security?.twoFactor?.tempSecret) {
      return res.status(400).json({
        error: 'Setup already in progress',
        message: 'Complete the current setup or wait for it to expire'
      });
    }

    const setupData = await twoFactorService.setupTOTP(user);
    
    res.json({
      success: true,
      secret: setupData.secret,
      qrCode: setupData.qrCode,
      manualEntryKey: setupData.manualEntryKey,
      backupCodes: setupData.backupCodes,
      message: 'Scan the QR code with your authenticator app and verify with a code'
    });
  } catch (error) {
    logger.error('Failed to setup 2FA', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to setup 2FA' });
  }
}));

/**
 * @route POST /api/2fa/verify-setup
 * @desc Verify and activate 2FA setup
 */
router.post('/verify-setup', verifyAuth, pinLimiter, asyncHandler(async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        error: 'Verification code required'
      });
    }

    if (!twoFactorService.validateTokenFormat(token)) {
      return res.status(400).json({
        error: 'Invalid token format'
      });
    }

    const result = await twoFactorService.verifySetup(req.user, token);
    
    if (!result.valid) {
      return res.status(400).json({
        error: result.reason
      });
    }

    res.json({
      success: true,
      activated: result.activated,
      message: result.message
    });
  } catch (error) {
    logger.error('Failed to verify 2FA setup', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to verify 2FA setup' });
  }
}));

/**
 * @route POST /api/2fa/verify
 * @desc Verify 2FA token for authentication
 */
router.post('/verify', verifyAuth, pinLimiter, asyncHandler(async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        error: 'Verification code required'
      });
    }

    if (!twoFactorService.validateTokenFormat(token)) {
      return res.status(400).json({
        error: 'Invalid token format'
      });
    }

    const result = await twoFactorService.verifyToken(req.user, token);
    
    if (!result.valid) {
      return res.status(401).json({
        error: result.reason,
        backupCodeUsed: result.backupCodeUsed,
        remainingCodes: result.remainingCodes
      });
    }

    res.json({
      success: true,
      verified: true,
      backupCodeUsed: result.backupCodeUsed,
      remainingCodes: result.remainingCodes,
      warning: result.warning
    });
  } catch (error) {
    logger.error('Failed to verify 2FA token', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to verify 2FA token' });
  }
}));

/**
 * @route POST /api/2fa/backup-codes/regenerate
 * @desc Regenerate backup codes
 */
router.post('/backup-codes/regenerate', verifyAuth, authLimiter, asyncHandler(async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        error: 'Current 2FA token required to regenerate backup codes'
      });
    }

    // Verify current 2FA token
    const verification = await twoFactorService.verifyToken(req.user, token);
    if (!verification.valid) {
      return res.status(401).json({
        error: 'Invalid 2FA token'
      });
    }

    const backupCodes = await twoFactorService.regenerateBackupCodes(req.user);
    
    res.json({
      success: true,
      backupCodes,
      message: 'New backup codes generated. Store them securely.'
    });
  } catch (error) {
    logger.error('Failed to regenerate backup codes', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to regenerate backup codes' });
  }
}));

/**
 * @route POST /api/2fa/disable
 * @desc Disable 2FA for user
 */
router.post('/disable', verifyAuth, authLimiter, asyncHandler(async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        error: '2FA verification code required to disable 2FA'
      });
    }

    const result = await twoFactorService.disable2FA(req.user, token);
    
    if (!result.success) {
      return res.status(400).json({
        error: result.reason
      });
    }

    res.json({
      success: true,
      message: result.message
    });
  } catch (error) {
    logger.error('Failed to disable 2FA', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
}));

/**
 * @route GET /api/2fa/recovery-options
 * @desc Get available recovery options for 2FA
 */
router.get('/recovery-options', verifyAuth, asyncHandler(async (req, res) => {
  try {
    const recoveryOptions = twoFactorService.getRecoveryOptions(req.user);
    
    res.json({
      success: true,
      recoveryOptions
    });
  } catch (error) {
    logger.error('Failed to get recovery options', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to get recovery options' });
  }
}));

/**
 * @route POST /api/2fa/validate/:operation
 * @desc Check if 2FA is required for specific operation
 */
router.post('/validate/:operation', verifyAuth, asyncHandler(async (req, res) => {
  try {
    const { operation } = req.params;
    const { amount } = req.body;
    
    const required = twoFactorService.is2FARequired(req.user, operation);
    const requirements = twoFactorService.get2FARequirements(operation);
    
    // For amount-based operations
    if (amount && requirements.threshold && amount < requirements.threshold) {
      return res.json({
        required: false,
        reason: `Amount below 2FA threshold ($${requirements.threshold})`
      });
    }

    res.json({
      required,
      enforced: requirements.enforced,
      enabled: !!req.user.security?.twoFactor?.enabled,
      operation,
      requirements
    });
  } catch (error) {
    logger.error('Failed to validate 2FA requirement', {
      error: error.message,
      userId: req.user._id,
      operation: req.params.operation
    });
    res.status(500).json({ error: 'Failed to validate 2FA requirement' });
  }
}));

export default router;