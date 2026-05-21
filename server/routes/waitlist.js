import express from 'express';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import WaitlistEntry from '../models/WaitlistEntry.js';
import UsernameRequest from '../models/UsernameRequest.js';
import StripeService from '../services/stripeService.js';
import { createLogger } from '../utils/logger.js';
import databaseService from '../services/databaseService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logger = createLogger('Waitlist');
const router = express.Router();

// Return 503 immediately when DB is unavailable instead of hanging for 30s
router.use((req, res, next) => {
  if (!databaseService.isReady()) {
    logger.warn('Waitlist request rejected: database unavailable', {
      method: req.method,
      path: req.path
    });
    return res.status(503).json({
      error: 'Service temporarily unavailable',
      message: 'Database connection is being restored. Please retry shortly.',
      retryAfter: 30
    });
  }
  next();
});

const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-secret-key-ONLY-for-development' : undefined);
const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

// Load word lists
let bannedWords = { strict: [], offensive: [], partial: [] };
let reservedNames = { system: [], corporations: [], startups: [], celebrities: [] };
let premiumWords = { '3': [], '4': [], '5': [] };

try {
  const loadJson = (filename) => {
    const filePath = path.join(__dirname, '../data', filename);
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
    return null;
  };

  bannedWords = loadJson('banned_words.json') || bannedWords;
  reservedNames = loadJson('reserved_names.json') || reservedNames;
  premiumWords = loadJson('premium_words.json') || premiumWords;
} catch (error) {
  logger.error('Failed to load username lists', { error: error.message });
}

// Flatten reserved lists for easier checking
const allReserved = new Set([
  ...(reservedNames.system || []),
  ...(reservedNames.corporations || []),
  ...(reservedNames.startups || []),
  ...(reservedNames.celebrities || [])
]);

// Helper to check username status
const checkUsernameStatus = (username) => {
  // 1. Check banned words (Strict/Offensive - Exact Match)
  if (bannedWords.strict?.includes(username) || bannedWords.offensive?.includes(username)) {
    return { valid: false, reason: 'Username not allowed' };
  }

  // 2. Check partial matches for highly offensive terms
  if (bannedWords.partial?.some(word => username.includes(word))) {
    return { valid: false, reason: 'Username contains restricted terms' };
  }

  // 3. Check reserved names
  if (allReserved.has(username)) {
    return { valid: false, reason: 'Reserved name' };
  }

  // 4. Check premium words (3, 4, 5 letters from dictionary)
  const len = String(username.length);
  if (['3', '4', '5'].includes(len) && premiumWords[len]?.includes(username)) {
    return { valid: true, isPremium: true, reason: 'Premium username' };
  }

  return { valid: true, isPremium: false };
};

// Get premium username pricing based on length
const getPremiumPrice = (username) => {
  const len = username.length;
  if (len === 3) return { price: 199900, display: '$1,999', category: '3-letter' };
  if (len === 4) return { price: 499900, display: '$4,999', category: '4-letter' };
  if (len === 5) return { price: 999900, display: '$9,999', category: '5-letter' };
  return null;
};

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
    return res.status(401).json({ error: 'Waitlist authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'waitlist') {
      return res.status(401).json({ error: 'Invalid waitlist session' });
    }
    req.waitlistAuth = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid waitlist session' });
  }
};

const normalizeUsername = (value) => value.trim().toLowerCase();

router.get('/check/:username', async (req, res) => {
  const rawUsername = req.params.username || '';
  const username = normalizeUsername(rawUsername);
  
  if (!USERNAME_REGEX.test(username)) {
    return res.json({ available: false, reason: 'invalid' });
  }

  // Check banned/reserved/premium status
  const status = checkUsernameStatus(username);
  if (!status.valid) {
    return res.json({ available: false, reason: status.reason });
  }

  const existing = await WaitlistEntry.findOne({ username }).select('_id').lean();
  
  // If it's available and premium, return that info
  if (!existing && status.isPremium) {
    return res.json({ 
      available: true, 
      isPremium: true,
      reason: 'Premium username - requires payment' 
    });
  }

  res.json({ available: !existing });
});

router.get('/public/:username', async (req, res) => {
  const usernameOrCode = normalizeUsername(req.params.username || '');
  
  // Check if user is authenticated
  const authToken = req.headers.authorization?.replace('Bearer ', '');
  let isAuthenticated = false;
  
  if (authToken) {
    try {
      // Verify token to check if user is authenticated
      const decoded = jwt.verify(authToken, process.env.JWT_SECRET || 'dev-secret');
      isAuthenticated = !!decoded.id;
    } catch (err) {
      // Invalid token, treat as non-authenticated
      isAuthenticated = false;
    }
  }
  
  // Look up by username OR referralCode to support pending users
  const entry = await WaitlistEntry.findOne({
    $or: [{ username: usernameOrCode }, { referralCode: usernameOrCode }]
  }).select('username referralCode points referralCount requestedUsername usernameStatus').lean();
  
  if (!entry) {
    return res.status(404).json({ error: 'Referral not found' });
  }
  
  // Hide sensitive data for non-authenticated users
  if (!isAuthenticated) {
    res.json({ 
      success: true, 
      entry: {
        username: entry.username,
        referralCode: entry.referralCode,
        requestedUsername: entry.requestedUsername,
        usernameStatus: entry.usernameStatus,
        points: null,  // Hidden for non-authenticated
        referralCount: null,  // Hidden for non-authenticated
        statsHidden: true  // Flag to indicate stats are hidden
      }
    });
  } else {
    res.json({ success: true, entry });
  }
});

router.get('/leaderboard', async (req, res) => {
  const leaders = await WaitlistEntry.find({ username: { $exists: true, $ne: null } })
    .sort({ points: -1, referralCount: -1, createdAt: 1 })
    .limit(25)
    .select('username points referralCount')
    .lean();
  res.json({ success: true, leaders });
});

router.get('/referral/:code', async (req, res) => {
  const code = normalizeUsername(req.params.code || '');
  // Search by referralCode or username (they're the same, but just in case)
  const referrer = await WaitlistEntry.findOne({ 
    $or: [{ referralCode: code }, { username: code }] 
  }).select('username referralCode').lean();
  if (!referrer) {
    return res.status(404).json({ error: 'Referral not found' });
  }

  res.cookie('heir_referral', referrer.referralCode || referrer.username, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 14 * 24 * 60 * 60 * 1000
  });

  res.json({ success: true, referrer: { username: referrer.username } });
});

router.get('/me', requireWaitlistAuth, async (req, res) => {
  const entry = await WaitlistEntry.findById(req.waitlistAuth.id).lean();
  if (!entry) {
    return res.status(404).json({ error: 'Waitlist entry not found' });
  }
  res.json({
    success: true,
    entry: {
      id: entry._id,
      username: entry.username,
      referralCode: entry.referralCode,
      points: entry.points,
      referralCount: entry.referralCount,
      requestedUsername: entry.requestedUsername,
      usernameStatus: entry.usernameStatus
    }
  });
});

// Check username availability (POST for frontend compatibility)
router.post('/check-username', async (req, res) => {
  const rawUsername = req.body.username || '';
  const username = normalizeUsername(rawUsername);
  
  if (!USERNAME_REGEX.test(username)) {
    return res.json({ available: false, message: 'Invalid username format. Use 3-20 lowercase letters, numbers, or underscores.' });
  }

  // Check banned/reserved/premium status
  const status = checkUsernameStatus(username);
  if (!status.valid) {
    return res.json({ available: false, message: status.reason });
  }

  const existing = await WaitlistEntry.findOne({ username }).select('_id').lean();
  
  // Check for pending username requests too
  const pendingRequest = await UsernameRequest.findOne({ 
    requestedUsername: username, 
    status: 'pending' 
  }).select('_id').lean();

  if (existing || pendingRequest) {
    return res.json({ available: false, message: 'Username is already taken' });
  }
  
  // If it's available and premium, return pricing info
  if (status.isPremium) {
    const pricing = getPremiumPrice(username);
    return res.json({
      available: true,
      isPremium: true,
      premiumCategory: pricing?.category,
      price: pricing?.price,
      priceDisplay: pricing?.display,
      message: `Premium ${pricing?.category} username`
    });
  }

  res.json({ available: true });
});

// Claim username (requires auth)
router.post('/claim-username', requireWaitlistAuth, async (req, res) => {
  const rawUsername = req.body.username || '';
  const username = normalizeUsername(rawUsername);
  
  if (!USERNAME_REGEX.test(username)) {
    return res.status(400).json({ error: 'Invalid username format. Use 3-20 lowercase letters, numbers, or underscores.' });
  }

  // Check banned/reserved/premium status
  const status = checkUsernameStatus(username);
  if (!status.valid) {
    return res.status(400).json({ error: status.reason || 'Username not allowed' });
  }

  // Check if username is already taken
  const existing = await WaitlistEntry.findOne({ username }).select('_id').lean();
  if (existing) {
    return res.status(409).json({ error: 'Username is already taken' });
  }

  // Get the user's entry
  const entry = await WaitlistEntry.findById(req.waitlistAuth.id);
  if (!entry) {
    return res.status(404).json({ error: 'Waitlist entry not found' });
  }
  
  // Check if user already has a username
  if (entry.username) {
    return res.status(400).json({ error: 'You have already claimed a username' });
  }

  // Handle premium usernames - require payment verification
  if (status.isPremium) {
    const { paymentIntentId } = req.body;

    if (!paymentIntentId) {
      const pricing = getPremiumPrice(username);
      return res.status(402).json({
        error: 'Premium username requires payment',
        isPremium: true,
        premiumCategory: pricing?.category,
        price: pricing?.price,
        priceDisplay: pricing?.display
      });
    }

    // Verify the payment with Stripe
    const paymentVerified = await StripeService.verifyPayment(paymentIntentId);
    if (!paymentVerified) {
      return res.status(402).json({
        error: 'Payment verification failed',
        isPremium: true
      });
    }

    // Mark as premium username
    entry.isPremium = true;
    entry.premiumPaymentId = paymentIntentId;
    logger.info('Premium username payment verified', { userId: entry._id, username, paymentIntentId });
  }

  // Assign the username
  entry.username = username;
  entry.referralCode = username; // Update referral code to match username
  entry.usernameStatus = 'approved';
  await entry.save();

  logger.info('Username claimed', { userId: entry._id, username });

  res.json({
    success: true,
    entry: {
      id: entry._id,
      username: entry.username,
      referralCode: entry.referralCode,
      points: entry.points,
      referralCount: entry.referralCount
    }
  });
});

// Create payment intent for premium username purchase
router.post('/premium-payment-intent', requireWaitlistAuth, async (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const normalized = normalizeUsername(username);
  if (!USERNAME_REGEX.test(normalized)) {
    return res.status(400).json({ error: 'Invalid username format' });
  }

  // Verify it's a premium username
  const status = checkUsernameStatus(normalized);
  if (!status.valid) {
    return res.status(400).json({ error: status.reason || 'Username not allowed' });
  }
  if (!status.isPremium) {
    return res.status(400).json({ error: 'This is not a premium username' });
  }

  // Check if already taken
  const existing = await WaitlistEntry.findOne({ username: normalized }).select('_id').lean();
  if (existing) {
    return res.status(409).json({ error: 'Username is already taken' });
  }

  // Check for pending requests
  const pendingRequest = await UsernameRequest.findOne({
    requestedUsername: normalized,
    status: 'pending'
  }).select('_id').lean();
  if (pendingRequest) {
    return res.status(409).json({ error: 'Username has a pending request' });
  }

  // Get user's entry for email
  const entry = await WaitlistEntry.findById(req.waitlistAuth.id);
  if (!entry) {
    logger.error('Waitlist entry not found for premium payment', { authId: req.waitlistAuth.id });
    return res.status(404).json({ error: 'Waitlist entry not found' });
  }

  if (entry.username) {
    return res.status(400).json({ error: 'You have already claimed a username' });
  }

  // Get pricing
  const pricing = getPremiumPrice(normalized);
  if (!pricing) {
    return res.status(400).json({ error: 'Unable to determine pricing' });
  }

  // Validate email exists
  if (!entry.email) {
    logger.error('User has no email for premium payment', { userId: entry._id });
    return res.status(400).json({ error: 'No email associated with your account' });
  }

  try {
    logger.info('Creating premium payment intent', {
      userId: entry._id,
      username: normalized,
      email: entry.email,
      price: pricing.price
    });

    const paymentIntent = await StripeService.createPaymentIntent(
      pricing.price / 100, // Convert cents to dollars
      entry.email,
      {
        type: 'premium_username',
        username: normalized,
        category: pricing.category,
        userId: entry._id.toString()
      }
    );

    logger.info('Premium username payment intent created', {
      userId: entry._id,
      username: normalized,
      price: pricing.price,
      paymentId: paymentIntent.paymentId
    });

    res.json({
      success: true,
      clientSecret: paymentIntent.clientSecret,
      paymentId: paymentIntent.paymentId,
      price: pricing.price,
      priceDisplay: pricing.display
    });
  } catch (error) {
    logger.error('Failed to create payment intent', {
      error: error.message,
      stack: error.stack,
      userId: entry._id,
      email: entry.email
    });
    res.status(500).json({ error: `Failed to create payment: ${error.message}` });
  }
});

// Admin: Export waitlist as CSV for TestFlight
// Protected by simple admin key in header
router.get('/export/csv', async (req, res) => {
  const adminKey = req.headers['x-admin-key'];
  const expectedKey = process.env.ADMIN_API_KEY;
  
  if (!expectedKey || adminKey !== expectedKey) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const entries = await WaitlistEntry.find({})
      .sort({ createdAt: -1 })
      .select('email username appleUserId points referralCount createdAt')
      .lean();

    // TestFlight format: First Name, Last Name, Email, Group(s)
    // Since we only have email/username, we'll use username as first name
    const csvHeader = 'First Name,Last Name,Email,Groups';
    const csvRows = entries
      .filter(e => e.email) // Only include entries with emails
      .map(e => {
        const firstName = e.username || 'Waitlist';
        const lastName = 'User';
        const email = e.email;
        const groups = 'Beta Testers'; // Default TestFlight group
        return `${firstName},${lastName},${email},${groups}`;
      });

    const csv = [csvHeader, ...csvRows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=heir-testflight-${Date.now()}.csv`);
    res.send(csv);

    logger.info('Waitlist CSV exported', { count: csvRows.length });
  } catch (error) {
    logger.error('CSV export failed', { error: error.message });
    res.status(500).json({ error: 'Export failed' });
  }
});

// Admin: Get raw waitlist data as JSON
router.get('/export/json', async (req, res) => {
  const adminKey = req.headers['x-admin-key'];
  const expectedKey = process.env.ADMIN_API_KEY;
  
  if (!expectedKey || adminKey !== expectedKey) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const entries = await WaitlistEntry.find({})
      .sort({ createdAt: -1 })
      .select('email username appleUserId points referralCount referredBy createdAt')
      .lean();

    res.json({
      success: true,
      count: entries.length,
      entries
    });
  } catch (error) {
    logger.error('JSON export failed', { error: error.message });
    res.status(500).json({ error: 'Export failed' });
  }
});

router.post('/register', requireWaitlistAuth, async (req, res) => {
  if (!req.headers.authorization) {
    return res.status(401).json({ error: 'Authorization header required' });
  }

  const rawUsername = req.body.username || '';
  const username = normalizeUsername(rawUsername);
  if (!USERNAME_REGEX.test(username)) {
    return res.status(400).json({ error: 'Invalid username' });
  }

  // Check banned/reserved/premium status
  const status = checkUsernameStatus(username);
  if (!status.valid) {
    return res.status(400).json({ error: status.reason || 'Username not allowed' });
  }

  // Block premium usernames without payment
  if (status.isPremium) {
    const { paymentIntentId } = req.body;
    let paymentVerified = false;

    if (paymentIntentId) {
      paymentVerified = await StripeService.verifyPayment(paymentIntentId);
    }

    if (!paymentVerified) {
      // Determine price based on length (annual pricing)
      const len = username.length;
      let cost = 100;
      if (len === 3) cost = 1999;
      else if (len === 4) cost = 4999;
      else if (len === 5) cost = 9999;

      return res.status(402).json({ 
        error: 'Premium username requires payment',
        isPremium: true,
        cost
      });
    }
  }

  const existing = await WaitlistEntry.findOne({ username }).select('_id').lean();
  if (existing) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  const entry = await WaitlistEntry.findById(req.waitlistAuth.id);
  if (!entry) {
    return res.status(404).json({ error: 'Waitlist entry not found' });
  }
  if (entry.username) {
    return res.status(409).json({ error: 'Username already set' });
  }

  entry.username = username;
  entry.referralCode = username;
  if (status.isPremium) {
    entry.isPremium = true;
  }

  // Handle referral if not already linked during signup
  const referralCode = req.cookies?.heir_referral || (req.body.referralCode || '').toLowerCase();
  if (referralCode && referralCode !== username && !entry.referredBy) {
    // Search by referralCode OR username (username becomes referralCode after registration)
    const referrer = await WaitlistEntry.findOne({
      $or: [{ referralCode }, { username: referralCode }]
    });
    if (referrer) {
      entry.referredBy = referrer._id;
      referrer.points += 100;
      referrer.referralCount += 1;
      referrer.lastReferralAt = new Date();
      await referrer.save();
    }
  }

  await entry.save();

  res.clearCookie('heir_referral');
  res.json({
    success: true,
    entry: {
      id: entry._id,
      username: entry.username,
      referralCode: entry.referralCode,
      points: entry.points,
      referralCount: entry.referralCount
    }
  });
});

// ============ Username Request Endpoints ============

// Submit a username request (requires waitlist auth)
router.post('/username-request', requireWaitlistAuth, async (req, res) => {
  const { requestedUsername, reason } = req.body;
  
  if (!requestedUsername) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const normalized = normalizeUsername(requestedUsername);
  if (!USERNAME_REGEX.test(normalized)) {
    return res.status(400).json({ error: 'Invalid username format. Use 3-20 lowercase letters, numbers, or underscores.' });
  }

  // Check if username is available
  const existing = await WaitlistEntry.findOne({ username: normalized });
  if (existing) {
    return res.status(400).json({ error: 'Username is already taken' });
  }

  // Check if user already has a pending request for this username
  const existingRequest = await UsernameRequest.findOne({
    waitlistEntryId: req.waitlistAuth.id,
    requestedUsername: normalized,
    status: 'pending'
  });
  if (existingRequest) {
    return res.status(400).json({ error: 'You already have a pending request for this username' });
  }

  // Get user's email
  const entry = await WaitlistEntry.findById(req.waitlistAuth.id);
  if (!entry) {
    return res.status(404).json({ error: 'Waitlist entry not found' });
  }

  const request = await UsernameRequest.create({
    requestedUsername: normalized,
    waitlistEntryId: req.waitlistAuth.id,
    email: entry.email,
    reason: reason?.substring(0, 500) || ''
  });

  // Sync request to WaitlistEntry for admin visibility
  entry.requestedUsername = normalized;
  entry.usernameStatus = 'pending';
  entry.usernameRequestedAt = new Date();
  await entry.save();

  logger.info('Username request submitted', { 
    requestId: request._id, 
    username: normalized, 
    userId: req.waitlistAuth.id 
  });

  res.json({
    success: true,
    request: {
      id: request._id,
      requestedUsername: request.requestedUsername,
      status: request.status,
      createdAt: request.createdAt
    }
  });
});

// Get user's username requests
router.get('/username-requests', requireWaitlistAuth, async (req, res) => {
  const requests = await UsernameRequest.find({ waitlistEntryId: req.waitlistAuth.id })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, requests });
});

// Admin: Get all pending username requests
router.get('/admin/username-requests', async (req, res) => {
  const apiKey = req.headers['x-admin-key'];
  if (apiKey !== process.env.ADMIN_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { status = 'pending' } = req.query;
  const query = status === 'all' ? {} : { status };
  
  const requests = await UsernameRequest.find(query)
    .sort({ createdAt: -1 })
    .populate('waitlistEntryId', 'email username')
    .lean();

  res.json({ success: true, requests });
});

// Admin: Approve username request
router.post('/admin/username-requests/:id/approve', async (req, res) => {
  const apiKey = req.headers['x-admin-key'];
  if (apiKey !== process.env.ADMIN_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const request = await UsernameRequest.findById(req.params.id);
  if (!request) {
    return res.status(404).json({ error: 'Request not found' });
  }
  if (request.status !== 'pending') {
    return res.status(400).json({ error: 'Request already processed' });
  }

  // Check if username is still available
  const existing = await WaitlistEntry.findOne({ username: request.requestedUsername });
  if (existing) {
    return res.status(400).json({ error: 'Username is no longer available' });
  }

  // Assign the username to the user
  const entry = await WaitlistEntry.findById(request.waitlistEntryId);
  if (!entry) {
    return res.status(404).json({ error: 'User not found' });
  }

  entry.username = request.requestedUsername;
  entry.referralCode = request.requestedUsername;
  await entry.save();

  request.status = 'approved';
  request.reviewedAt = new Date();
  request.adminNotes = req.body.notes || '';
  await request.save();

  logger.info('Username request approved', { 
    requestId: request._id, 
    username: request.requestedUsername 
  });

  res.json({ 
    success: true, 
    message: `Username "${request.requestedUsername}" assigned to user`,
    request
  });
});

// Admin: Deny username request
router.post('/admin/username-requests/:id/deny', async (req, res) => {
  const apiKey = req.headers['x-admin-key'];
  if (apiKey !== process.env.ADMIN_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const request = await UsernameRequest.findById(req.params.id);
  if (!request) {
    return res.status(404).json({ error: 'Request not found' });
  }
  if (request.status !== 'pending') {
    return res.status(400).json({ error: 'Request already processed' });
  }

  request.status = 'denied';
  request.reviewedAt = new Date();
  request.adminNotes = req.body.notes || req.body.reason || '';
  await request.save();

  logger.info('Username request denied', { 
    requestId: request._id, 
    username: request.requestedUsername 
  });

  res.json({ success: true, message: 'Request denied', request });
});

export default router;
