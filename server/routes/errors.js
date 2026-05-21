import express from 'express';
import { createLogger } from '../utils/logger.js';
import { errorReportLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
const logger = createLogger('Errors');
const CRITICAL_SEVERITIES = new Set(['critical', 'high']);

async function notifyCriticalError(errorData) {
  if (!process.env.SLACK_WEBHOOK_URL) {
    return;
  }

  try {
    const response = await fetch(process.env.SLACK_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `Frontend ${errorData.severity || 'error'} reported`,
        attachments: [
          {
            color: 'danger',
            fields: [
              { title: 'Message', value: errorData.message || 'Unknown error', short: false },
              { title: 'Error ID', value: errorData.errorId || 'unknown', short: true },
              { title: 'URL', value: errorData.url || 'unknown', short: true },
              { title: 'Timestamp', value: errorData.timestamp || new Date().toISOString(), short: true }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      logger.warn('Failed to notify Slack about frontend error', {
        status: response.status,
        errorId: errorData.errorId
      });
    }
  } catch (error) {
    logger.error('Slack notification for frontend error failed', {
      error: error.message,
      errorId: errorData.errorId
    });
  }
}

// POST /api/errors - Receive error reports from frontend (rate limited to prevent log flooding)
router.post('/', errorReportLimiter, (req, res) => {
  try {
    const errorData = req.body;
    
    // Log the error for monitoring
    logger.error('Frontend error reported', {
      errorId: errorData.errorId,
      message: errorData.message,
      url: errorData.url,
      timestamp: errorData.timestamp,
      sessionId: errorData.sessionId,
      userId: errorData.userId
    });

    const severity = String(errorData.severity || '').toLowerCase();
    if (CRITICAL_SEVERITIES.has(severity)) {
      void notifyCriticalError(errorData);
    }
    
    res.status(200).json({ 
      success: true, 
      received: true,
      errorId: errorData.errorId 
    });
  } catch (err) {
    logger.error('Failed to process error report', { error: err.message });
    res.status(200).json({ success: true, received: true }); // Always return 200 to avoid cascading
  }
});

// GET /api/errors - Health check for error service
router.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'error-reporting' });
});

export default router;

