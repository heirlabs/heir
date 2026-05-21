import express from 'express';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import VIPWaitlistEntry from '../models/VIPWaitlistEntry.js';
import StripeService from '../services/stripeService.js';
import { createLogger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logger = createLogger('VIPWaitlist');
const router = express.Router();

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

const getWaitlistToken = (req) => {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.replace('Bearer ', '').trim();
  }
  return req.cookies?.heir_vip_waitlist || null;
};

const requireWaitlistAuth = (req, res, next) => {
  const token = getWaitlistToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Waitlist authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'vip-waitlist') {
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

  const existing = await VIPWaitlistEntry.findOne({ username }).select('_id').lean();
  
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
      const decoded = jwt.verify(authToken, JWT_SECRET);
      isAuthenticated = !!decoded.id;
    } catch (err) {
      // Invalid token, treat as non-authenticated
      isAuthenticated = false;
    }
  }
  
  // Look up by username OR referralCode to support pending users
  const entry = await VIPWaitlistEntry.findOne({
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
  const leaders = await VIPWaitlistEntry.find({ username: { $exists: true, $ne: null } })
    .sort({ points: -1, referralCount: -1, createdAt: 1 })
    .limit(25)
    .select('username points referralCount')
    .lean();
  res.json({ success: true, leaders });
});

router.get('/referral/:code', async (req, res) => {
  const referralCode = normalizeUsername(req.params.code || '');
  const referrer = await VIPWaitlistEntry.findOne({ referralCode }).select('username referralCode').lean();
  if (!referrer) {
    return res.status(404).json({ error: 'Referral not found' });
  }

  res.cookie('heir_vip_referral', referralCode, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 14 * 24 * 60 * 60 * 1000
  });

  res.json({ success: true, referrer: { username: referrer.username } });
});

router.get('/me', requireWaitlistAuth, async (req, res) => {
  const entry = await VIPWaitlistEntry.findById(req.waitlistAuth.id).lean();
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

  const existing = await VIPWaitlistEntry.findOne({ username }).select('_id').lean();

  if (existing) {
    return res.json({ available: false, message: 'Username is already taken' });
  }
  
  // If it's available and premium, return that info
  if (status.isPremium) {
    return res.json({ 
      available: true, 
      isPremium: true,
      message: 'Premium username - may require payment' 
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
  const existing = await VIPWaitlistEntry.findOne({ username }).select('_id').lean();
  if (existing) {
    return res.status(409).json({ error: 'Username is already taken' });
  }

  // Get the user's entry
  const entry = await VIPWaitlistEntry.findById(req.waitlistAuth.id);
  if (!entry) {
    return res.status(404).json({ error: 'Waitlist entry not found' });
  }
  
  // Check if user already has a username
  if (entry.username) {
    return res.status(400).json({ error: 'You have already claimed a username' });
  }

  // Block premium usernames without payment
  if (status.isPremium) {
    return res.status(402).json({ 
      error: 'Premium username requires payment',
      isPremium: true
    });
  }

  // Assign the username
  entry.username = username;
  entry.referralCode = username; // Update referral code to match username
  entry.usernameStatus = 'approved';
  await entry.save();

  logger.info('VIP Username claimed', { userId: entry._id, username });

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
      // Determine price based on length
      const len = username.length;
      let cost = 100;
      if (len === 3) cost = 999;
      else if (len === 4) cost = 499;
      else if (len === 5) cost = 199;

      return res.status(402).json({ 
        error: 'Premium username requires payment',
        isPremium: true,
        cost
      });
    }
  }

  const existing = await VIPWaitlistEntry.findOne({ username }).select('_id').lean();
  if (existing) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  const entry = await VIPWaitlistEntry.findById(req.waitlistAuth.id);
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

  const referralCode = req.cookies?.heir_vip_referral || (req.body.referralCode || '').toLowerCase();
  if (referralCode && referralCode !== username) {
    const referrer = await VIPWaitlistEntry.findOne({ referralCode });
    if (referrer && !entry.referredBy) {
      entry.referredBy = referrer._id;
      referrer.points += 100;
      referrer.referralCount += 1;
      referrer.lastReferralAt = new Date();
      await referrer.save();
    }
  }

  await entry.save();

  res.clearCookie('heir_vip_referral');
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

export default router;
