import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getSecret } from '../config/secrets.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('Auth');


export const verifyAuth = async (req, res, next) => {
  const JWT_SECRET = getSecret('JWT_SECRET');
  if (!JWT_SECRET) {
    logger.error('JWT_SECRET not available from secret manager');
    return res.status(500).json({ error: 'Authentication service unavailable' });
  }

  // Check for token in cookie first, then fall back to authorization header
  const token = req.cookies?.heir_auth || (req.headers.authorization?.split(' ')[1]);
  
  if (!token) {
    return res.status(401).json({ error: 'No authentication token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    logger.debug('JWT verified successfully', { userId: decoded.id });
    const user = await User.findById(decoded.id);
    
    if (!user) {
      logger.warn('JWT valid but user not found', { userId: decoded.id });
      return res.status(401).json({ error: 'User not found' });
    }
    
    req.user = user;
    req.userAddress = user.email; // For backwards compatibility
    logger.debug('User authenticated successfully', { userId: user._id, email: user.email });
    next();
  } catch (err) {
    logger.warn('JWT verification failed', { error: err.message, token: token?.slice(0, 10) + '...' });
    return res.status(401).json({ error: 'Invalid token' });
  }
};

