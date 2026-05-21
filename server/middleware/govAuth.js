import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('GovAuth');

// Ensure JWT_SECRET is set in production
if (!process.env.JWT_SECRET) {
  logger.error('FATAL: JWT_SECRET environment variable is not set!');
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
}

const JWT_SECRET =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV !== 'production'
    ? 'dev-secret-key-ONLY-for-development'
    : undefined);

const getGovApprovedEmails = () => {
  const raw = process.env.GOV_APPROVED_EMAILS || '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
};

const isGovEmailAllowed = (email) => {
  const approved = getGovApprovedEmails();
  if (approved.length === 0) return false;
  return approved.includes(String(email || '').trim().toLowerCase());
};

export const verifyGovAuth = async (req, res, next) => {
  // Dev-only bypass for local testing (frontend sends x-gov-dev-bypass in DEV_MODE)
  // SECURITY: Never allow this in production.
  const devBypassHeader = String(req.headers['x-gov-dev-bypass'] || '').toLowerCase();
  if (process.env.NODE_ENV !== 'production' && devBypassHeader === 'true') {
    const origin = String(req.headers.origin || '');
    const ip = String(req.ip || '');
    const isLocalOrigin =
      origin.includes('localhost') ||
      origin.includes('127.0.0.1') ||
      origin.includes('0.0.0.0');
    const isLoopbackIp =
      ip === '127.0.0.1' ||
      ip === '::1' ||
      ip.startsWith('::ffff:127.0.0.1');

    if (isLocalOrigin || isLoopbackIp) {
      req.govUser = { email: 'dev-bypass@local' };
      req.user = req.govUser;
      req.userAddress = req.govUser.email;
      return next();
    }
  }

  // Check for token in cookie first, then fall back to authorization header
  const token = req.cookies?.gov_auth || req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No authentication token provided' });
  }

  if (!process.env.GOV_APPROVED_EMAILS) {
    return res.status(503).json({ error: 'Government portal is not configured' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    if (decoded?.scope !== 'gov') {
      return res.status(401).json({ error: 'Invalid token scope' });
    }

    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ error: 'User not found' });

    if (!user.email || !isGovEmailAllowed(user.email)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Attach for downstream handlers
    req.govUser = user;
    req.user = user; // Keep compatibility with existing middleware patterns
    req.userAddress = user.email;

    next();
  } catch (err) {
    logger.warn('Gov auth verification failed', { message: err?.message });
    return res.status(401).json({ error: 'Invalid token' });
  }
};


