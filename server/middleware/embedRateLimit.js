import rateLimit from 'express-rate-limit';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('EmbedRateLimit');

/**
 * Rate limiting middleware for public embed endpoints
 * Prevents abuse of embedding functionality
 */
export const embedRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs for embeds
  message: {
    success: false,
    error: 'Too many embed requests from this IP, please try again later.'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res) => {
    logger.warn('Embed rate limit exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path
    });
    
    res.status(429).send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Rate Limited</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            display: flex; 
            justify-content: center; 
            align-items: center; 
            height: 100vh; 
            margin: 0;
            background: #f5f5f5;
          }
          .error-container {
            text-align: center;
            padding: 2rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .error-icon { font-size: 3rem; margin-bottom: 1rem; }
          .error-title { color: #333; margin-bottom: 0.5rem; }
          .error-message { color: #666; }
        </style>
      </head>
      <body>
        <div class="error-container">
          <div class="error-icon">⏱️</div>
          <h1 class="error-title">Rate Limited</h1>
          <p class="error-message">Too many requests. Please try again in a few minutes.</p>
        </div>
      </body>
      </html>
    `);
  }
});

/**
 * More restrictive rate limiting for builder API endpoints
 */
export const builderRateLimit = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20, // Limit each IP to 20 requests per windowMs
  message: {
    success: false,
    error: 'Too many builder requests, please slow down.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Builder rate limit exceeded', {
      userId: req.user?._id,
      ip: req.ip,
      path: req.path
    });
    
    res.status(429).json({
      success: false,
      error: 'Too many requests. Please wait a few minutes before trying again.'
    });
  }
});

export default { embedRateLimit, builderRateLimit };