import { doubleCsrf } from 'csrf-csrf';
import crypto from 'crypto';

// Get secret - must be consistent
const getSecret = () => {
  // SECURITY: In production, CSRF_SECRET must be set
  if (process.env.NODE_ENV === 'production' && !process.env.CSRF_SECRET) {
    console.error('FATAL: CSRF_SECRET must be set in production!');
    process.exit(1);
  }
  
  // In development, use default only if not set
  const secret = process.env.CSRF_SECRET || 'heir-csrf-secret-dev-only';
  if (!process.env.CSRF_SECRET && process.env.NODE_ENV !== 'production') {
    console.warn('CSRF_SECRET not set - using development default');
  }
  return secret;
};

// Configure CSRF protection with double submit cookie pattern
const isProduction = process.env.NODE_ENV === 'production';

const {
  invalidCsrfTokenError,
  generateCsrfToken,
  validateRequest,
  doubleCsrfProtection
} = doubleCsrf({
  getSecret,
  // Session identifier for CSRF - use IP + user-agent hash for stateless operation
  getSessionIdentifier: (req) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const ua = req.headers['user-agent'] || 'unknown';
    return crypto.createHash('sha256').update(`${ip}:${ua}`).digest('hex').slice(0, 32);
  },
  cookieName: 'heir-csrf',
  cookieOptions: {
    httpOnly: true,
    secure: isProduction, // Must be true in production for sameSite: 'none'
    sameSite: isProduction ? 'none' : 'lax', // 'none' required for cross-origin cookies in prod
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    path: '/'
  },
  size: 64,
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  getCsrfTokenFromRequest: (req) => {
    // Check header first, then body
    const token = req.headers['x-csrf-token'] || req.body?.csrfToken;
    return token;
  }
});

// Middleware to generate and send CSRF token
export const csrfToken = (req, res) => {
  try {
    // Ensure we can generate a token (v4 API uses generateCsrfToken with options object)
    const token = generateCsrfToken(req, res, { overwrite: true });
    res.json({ csrfToken: token });
  } catch (error) {
    console.error('CSRF token generation error:', error.message, error.stack);
    // Return a fallback response that allows the app to continue
    // This prevents complete failure when CSRF has issues
    res.status(500).json({ 
      error: 'Failed to generate CSRF token', 
      details: error.message,
      suggestion: 'Clear cookies and try again'
    });
  }
};

// Error handler for CSRF token validation failures
export const csrfErrorHandler = (error, req, res, next) => {
  if (error === invalidCsrfTokenError) {
    res.status(403).json({ 
      error: 'Invalid CSRF token',
      code: 'CSRF_VALIDATION_FAILED'
    });
  } else {
    next(error);
  }
};

export { doubleCsrfProtection };