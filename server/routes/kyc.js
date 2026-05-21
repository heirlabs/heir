import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import kycService from '../services/kycService.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('KYCRoutes');

/**
 * @route GET /api/kyc/status
 * @desc Get user's KYC verification status
 */
router.get('/status', verifyAuth, asyncHandler(async (req, res) => {
  try {
    const user = req.user;
    
    if (!kycService.isAvailable()) {
      return res.json({
        available: false,
        message: 'KYC verification is not available'
      });
    }

    const kycStatus = user.profile?.kycStatus || 'not_started';
    const applicantId = user.profile?.kycApplicantId;
    
    let detailedStatus = null;
    if (applicantId && kycStatus !== 'not_started') {
      try {
        detailedStatus = await kycService.getApplicantStatus(applicantId);
      } catch (error) {
        logger.warn('Failed to get detailed KYC status', {
          userId: user._id,
          applicantId,
          error: error.message
        });
      }
    }

    res.json({
      available: true,
      status: kycStatus,
      verified: user.profile?.kycVerified || false,
      completedAt: user.profile?.kycCompletedAt,
      applicantId,
      detailedStatus,
      rejectionReason: user.profile?.kycRejectionReason
    });
  } catch (error) {
    logger.error('Failed to get KYC status', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to get KYC status' });
  }
}));

/**
 * @route POST /api/kyc/start
 * @desc Start KYC verification process
 */
router.post('/start', verifyAuth, authLimiter, asyncHandler(async (req, res) => {
  try {
    const user = req.user;
    
    if (!kycService.isAvailable()) {
      return res.status(503).json({
        error: 'KYC verification is not available'
      });
    }

    // Check if KYC is already completed
    if (user.profile?.kycVerified) {
      return res.json({
        success: true,
        status: 'already_verified',
        message: 'KYC verification already completed'
      });
    }

    // Check if there's an existing applicant
    if (user.profile?.kycApplicantId && user.profile?.kycStatus === 'pending') {
      return res.json({
        success: true,
        status: 'in_progress',
        applicantId: user.profile.kycApplicantId,
        message: 'KYC verification is already in progress'
      });
    }

    // Create new applicant
    const result = await kycService.createApplicant(user);
    
    res.json({
      success: true,
      status: 'created',
      applicantId: result.applicantId,
      message: 'KYC verification process started'
    });
  } catch (error) {
    logger.error('Failed to start KYC', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to start KYC verification' });
  }
}));

/**
 * @route POST /api/kyc/access-token
 * @desc Generate access token for frontend KYC SDK
 */
router.post('/access-token', verifyAuth, authLimiter, asyncHandler(async (req, res) => {
  try {
    const user = req.user;
    const { levelName = 'basic-kyc-level' } = req.body;
    
    if (!kycService.isAvailable()) {
      return res.status(503).json({
        error: 'KYC verification is not available'
      });
    }

    const tokenData = await kycService.generateAccessToken(user, levelName);
    
    res.json({
      success: true,
      accessToken: tokenData.token,
      userId: tokenData.userId,
      applicantId: tokenData.applicantId,
      expires: tokenData.expires
    });
  } catch (error) {
    logger.error('Failed to generate KYC access token', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to generate access token' });
  }
}));

/**
 * @route POST /api/kyc/validate/:operation
 * @desc Validate if KYC is sufficient for specific operation
 */
router.post('/validate/:operation', verifyAuth, asyncHandler(async (req, res) => {
  try {
    const user = req.user;
    const { operation } = req.params;
    const { amount } = req.body;
    
    if (!kycService.isAvailable()) {
      return res.json({
        valid: true,
        reason: 'KYC validation disabled'
      });
    }

    const validation = await kycService.validateKYCForOperation(user, operation);
    
    // For amount-based validations
    if (amount && validation.valid === false) {
      const requirements = kycService.getKYCRequirements(operation);
      if (requirements.threshold && amount < requirements.threshold) {
        validation.valid = true;
        validation.reason = `Amount below KYC threshold ($${requirements.threshold})`;
      }
    }

    res.json(validation);
  } catch (error) {
    logger.error('Failed to validate KYC', {
      error: error.message,
      userId: req.user._id,
      operation: req.params.operation
    });
    res.status(500).json({ error: 'Failed to validate KYC' });
  }
}));

/**
 * @route POST /api/kyc/webhook
 * @desc Handle KYC webhooks from Sumsub
 */
router.post('/webhook', express.raw({ type: 'application/json' }), asyncHandler(async (req, res) => {
  try {
    if (!kycService.isAvailable()) {
      return res.status(503).json({ error: 'KYC service not available' });
    }

    const signature = req.headers['x-payload-digest'] || req.headers['x-signature'];
    const result = await kycService.handleWebhook(req.body, signature);
    
    res.json(result);
  } catch (error) {
    logger.error('KYC webhook processing failed', {
      error: error.message,
      headers: req.headers
    });
    res.status(400).json({ error: 'Webhook processing failed' });
  }
}));

/**
 * @route GET /api/kyc/compliance-report
 * @desc Generate KYC compliance report (admin only)
 */
router.get('/compliance-report', verifyAuth, asyncHandler(async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin' && req.user.role !== 'god') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    if (!kycService.isAvailable()) {
      return res.status(503).json({ error: 'KYC service not available' });
    }

    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    const report = await kycService.generateComplianceReport(start, end);
    
    res.json({
      success: true,
      report
    });
  } catch (error) {
    logger.error('Failed to generate compliance report', {
      error: error.message,
      userId: req.user._id
    });
    res.status(500).json({ error: 'Failed to generate report' });
  }
}));

export default router;