import express from 'express';
import { dataRoomLimiter } from '../middleware/rateLimiter.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('DataRoom');
const router = express.Router();

// Password verification endpoint with rate limiting to prevent brute force
router.post('/verify', dataRoomLimiter, (req, res) => {
  const { password } = req.body;
  const correctPassword = process.env.DATAROOM_PW;

  if (!correctPassword) {
    logger.error('DATAROOM_PW environment variable not set');
    return res.status(500).json({ error: 'Data room not configured' });
  }

  if (password === correctPassword) {
    logger.info('Access granted');
    return res.status(200).json({ success: true });
  } else {
    // Don't log the incorrect password for security
    logger.warn('Access denied - incorrect password attempt');
    return res.status(401).json({ error: 'Invalid password' });
  }
});

export default router;

