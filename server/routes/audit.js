import express from 'express';
import AuditService from '../services/auditService.js';
import { requireScope } from '../middleware/apiKeyAuth.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('AuditRoutes');

/**
 * GET /api/v1/audit-logs
 * Retrieve audit logs for the authenticated user/organization
 * Query params: action, startDate, endDate, limit, skip
 */
router.get('/', requireScope('users:read'), async (req, res) => {
  try {
    const userId = req.user._id;
    const { action, startDate, endDate, limit, skip } = req.query;

    const result = await AuditService.getLogs({
      userId,
      action,
      startDate,
      endDate,
      limit: parseInt(limit) || 50,
      skip: parseInt(skip) || 0
    });

    res.json({
      success: true,
      data: result.logs,
      pagination: {
        total: result.total,
        limit: result.limit,
        skip: result.skip
      }
    });
  } catch (error) {
    logger.error('Failed to fetch audit logs', { error: error.message, userId: req.user?._id });
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to retrieve audit logs'
      }
    });
  }
});

export default router;
