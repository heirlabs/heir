import express from 'express';
import jwt from 'jsonwebtoken';
import { createLogger } from '../utils/logger.js';
import {
  loadSnapshots,
  isValidSolanaAddress,
  checkEligibility,
  generateSigningMessage,
  linkWallet,
  getMigrationStatus,
  getMigrationLeaderboard,
  isWalletClaimed,
  processClaim,
  CONFIG
} from '../services/defaiMigrationService.js';

const logger = createLogger('DefaiMigration');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-secret-key-ONLY-for-development' : undefined);

// Load snapshots on module init
try {
  loadSnapshots();
} catch (error) {
  logger.error('Failed to load DEFAI snapshots on startup', { error: error.message });
}

// ===================
// AUTH MIDDLEWARE
// ===================

const getWaitlistToken = (req) => {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.replace('Bearer ', '').trim();
  }
  return req.cookies?.heir_waitlist || null;
};

const requireWaitlistAuth = (req, res, next) => {
  const token = getWaitlistToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'waitlist') {
      return res.status(401).json({ error: 'Invalid token type' });
    }
    req.waitlistId = decoded.entryId || decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// ===================
// RATE LIMITING (simple in-memory)
// ===================

const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const MAX_ATTEMPTS = 10;

const checkRateLimit = (userId) => {
  const now = Date.now();
  const userAttempts = rateLimitMap.get(userId) || { count: 0, windowStart: now };

  if (now - userAttempts.windowStart > RATE_LIMIT_WINDOW) {
    // Reset window
    rateLimitMap.set(userId, { count: 1, windowStart: now });
    return true;
  }

  if (userAttempts.count >= MAX_ATTEMPTS) {
    return false;
  }

  userAttempts.count++;
  rateLimitMap.set(userId, userAttempts);
  return true;
};

// Clean up old rate limit entries every hour to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitMap.entries()) {
    if (now - value.windowStart > RATE_LIMIT_WINDOW * 2) {
      rateLimitMap.delete(key);
    }
  }
}, RATE_LIMIT_WINDOW);

// ===================
// PUBLIC ENDPOINTS
// ===================

/**
 * GET /api/defai-migration/check/:address
 * Check if a wallet is eligible for DEFAI migration
 */
router.get('/check/:address', async (req, res) => {
  try {
    const { address } = req.params;

    if (!isValidSolanaAddress(address)) {
      return res.status(400).json({
        error: 'Invalid Solana wallet address',
        eligible: false
      });
    }

    const eligibility = checkEligibility(address);

    // Also check if already claimed
    const alreadyClaimed = await isWalletClaimed(address);

    res.json({
      ...eligibility,
      alreadyClaimed,
      message: alreadyClaimed
        ? 'This wallet has already been linked to another account'
        : eligibility.eligible
          ? `This wallet is eligible for ${eligibility.potentialPoints.toLocaleString()} migration points`
          : 'This wallet was not found in the DEFAI holder snapshots'
    });
  } catch (error) {
    logger.error('Error checking wallet eligibility', { error: error.message });
    res.status(500).json({ error: 'Failed to check eligibility' });
  }
});

/**
 * GET /api/defai-migration/leaderboard
 * Get DEFAI migration leaderboard
 */
router.get('/leaderboard', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const leaderboard = await getMigrationLeaderboard(limit);

    res.json({
      success: true,
      leaderboard
    });
  } catch (error) {
    logger.error('Error fetching leaderboard', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// ===================
// AUTHENTICATED ENDPOINTS
// ===================

/**
 * POST /api/defai-migration/nonce
 * Generate a signing message for wallet verification
 */
router.post('/nonce', requireWaitlistAuth, async (req, res) => {
  try {
    const { walletAddress } = req.body;

    if (!walletAddress || !isValidSolanaAddress(walletAddress)) {
      return res.status(400).json({ error: 'Invalid Solana wallet address' });
    }

    // Check rate limit
    if (!checkRateLimit(req.waitlistId)) {
      return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    }

    // Check if wallet already claimed
    const alreadyClaimed = await isWalletClaimed(walletAddress);
    if (alreadyClaimed) {
      return res.status(400).json({ error: 'This wallet has already been linked to another account' });
    }

    // Check eligibility before generating nonce
    const eligibility = checkEligibility(walletAddress);
    if (!eligibility.eligible) {
      return res.status(400).json({ error: 'This wallet is not eligible for DEFAI migration' });
    }

    // Generate signing message
    const { message, nonce, timestamp } = generateSigningMessage(walletAddress, req.waitlistId);

    res.json({
      success: true,
      message,
      nonce,
      timestamp,
      potentialPoints: eligibility.potentialPoints
    });
  } catch (error) {
    logger.error('Error generating nonce', { error: error.message, userId: req.waitlistId });
    res.status(500).json({ error: 'Failed to generate signing message' });
  }
});

/**
 * POST /api/defai-migration/link
 * Verify signature and link wallet to account
 */
router.post('/link', requireWaitlistAuth, async (req, res) => {
  try {
    const { walletAddress, signature, message } = req.body;
    // Parse timestamp as number (may come as string from JSON)
    const timestamp = typeof req.body.timestamp === 'string'
      ? parseInt(req.body.timestamp, 10)
      : req.body.timestamp;

    // Validate inputs
    if (!walletAddress || !signature || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!timestamp || isNaN(timestamp) || timestamp <= 0) {
      return res.status(400).json({ error: 'Invalid timestamp' });
    }

    if (!isValidSolanaAddress(walletAddress)) {
      return res.status(400).json({ error: 'Invalid Solana wallet address' });
    }

    // Check rate limit
    if (!checkRateLimit(req.waitlistId)) {
      return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    }

    // Process the link
    const result = await linkWallet(
      req.waitlistId,
      walletAddress.trim(),
      signature.trim(),
      message,
      timestamp
    );

    logger.info('Wallet linked successfully', {
      userId: req.waitlistId,
      walletAddress: walletAddress.slice(0, 8) + '...',
      pointsAwarded: result.pointsAwarded
    });

    res.json(result);
  } catch (error) {
    logger.error('Error linking wallet', { error: error.message, userId: req.waitlistId });

    // Return user-friendly error messages
    if (error.message.includes('expired') ||
        error.message.includes('Invalid') ||
        error.message.includes('already') ||
        error.message.includes('Maximum') ||
        error.message.includes('not eligible') ||
        error.message.includes('not found')) {
      return res.status(400).json({ error: error.message });
    }

    res.status(500).json({ error: 'Failed to link wallet' });
  }
});

/**
 * POST /api/defai-migration/claim
 * Claim vested DEFAI tokens
 */
router.post('/claim', requireWaitlistAuth, async (req, res) => {
  try {
    const result = await processClaim(req.waitlistId);
    
    logger.info('DEFAI tokens claimed', {
      userId: req.waitlistId,
      amount: result.claimedAmount,
      txHash: result.txHash
    });

    res.json(result);
  } catch (error) {
    logger.error('Claim failed', { error: error.message, userId: req.waitlistId });
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/defai-migration/status
 * Get user's DEFAI migration status
 */
router.get('/status', requireWaitlistAuth, async (req, res) => {
  try {
    const status = await getMigrationStatus(req.waitlistId);

    res.json({
      success: true,
      ...status
    });
  } catch (error) {
    logger.error('Error fetching migration status', { error: error.message, userId: req.waitlistId });
    res.status(500).json({ error: 'Failed to fetch migration status' });
  }
});

export default router;
