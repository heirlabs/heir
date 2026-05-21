import express from 'express';
import { dualAuthMiddleware as verifyAuth } from '../middleware/dualAuth.js';
import UsageLog from '../models/UsageLog.js';
import Subscription from '../models/Subscription.js';
import ApiKey from '../models/ApiKey.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('Usage');

/**
 * GET /api/v1/usage/summary
 * Get dashboard summary statistics
 */
router.get('/summary', verifyAuth, async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    switch (period) {
      case '24h':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    
    // Get summary from UsageLog
    const summary = await UsageLog.getUserSummary(req.user._id, startDate, now);
    
    // Get subscription info for context
    const subscription = await Subscription.findOne({ user: req.user._id });
    const limits = subscription?.getEffectiveLimits() || Subscription.getPlanLimits('free');
    
    // Get API key count
    const apiKeyCount = await ApiKey.countDocuments({ 
      owner: req.user._id, 
      status: 'active' 
    });
    
    res.json({
      success: true,
      data: {
        period,
        summary: {
          totalRequests: summary.totalRequests,
          successRequests: summary.successRequests,
          errorRequests: summary.errorRequests,
          successRate: Math.round(summary.successRate * 10) / 10,
          avgResponseTime: summary.avgResponseTime,
          maxResponseTime: summary.maxResponseTime,
          minResponseTime: summary.minResponseTime
        },
        plan: {
          name: subscription?.plan || 'free',
          usage: subscription?.usage?.currentMonth || 0,
          limit: limits.requestsPerMonth,
          percentUsed: limits.requestsPerMonth === -1 
            ? 0 
            : Math.round(((subscription?.usage?.currentMonth || 0) / limits.requestsPerMonth) * 100)
        },
        apiKeys: {
          active: apiKeyCount,
          limit: limits.apiKeys
        }
      }
    });
  } catch (error) {
    logger.error('Error fetching usage summary', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * GET /api/v1/usage/timeline
 * Get time-series data for charts
 */
router.get('/timeline', verifyAuth, async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    
    const timeline = await UsageLog.getTimeline(req.user._id, period);
    
    // Format for frontend chart
    const formattedTimeline = timeline.map(point => ({
      date: point.date,
      label: new Date(point.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      }),
      requests: point.requests,
      errors: point.errors,
      latency: point.latency,
      successRate: point.successRate
    }));
    
    res.json({
      success: true,
      data: {
        period,
        timeline: formattedTimeline
      }
    });
  } catch (error) {
    logger.error('Error fetching timeline', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * GET /api/v1/usage/endpoints
 * Get per-endpoint breakdown
 */
router.get('/endpoints', verifyAuth, async (req, res) => {
  try {
    const { period = '30d', limit = 10 } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    switch (period) {
      case '24h':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    
    const endpoints = await UsageLog.getEndpointBreakdown(
      req.user._id, 
      startDate, 
      now, 
      parseInt(limit)
    );
    
    res.json({
      success: true,
      data: {
        period,
        endpoints
      }
    });
  } catch (error) {
    logger.error('Error fetching endpoint breakdown', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * GET /api/v1/usage/errors
 * Get recent error log
 */
router.get('/errors', verifyAuth, async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    const errors = await UsageLog.getRecentErrors(req.user._id, parseInt(limit));
    
    const formattedErrors = errors.map(err => ({
      id: err._id,
      endpoint: err.endpoint,
      method: err.method,
      statusCode: err.statusCode,
      error: err.error,
      timestamp: err.timestamp,
      ip: err.ip
    }));
    
    res.json({
      success: true,
      data: formattedErrors
    });
  } catch (error) {
    logger.error('Error fetching error log', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * GET /api/v1/usage/activity
 * Get recent API activity feed
 */
router.get('/activity', verifyAuth, async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    
    const activity = await UsageLog.getRecentActivity(req.user._id, parseInt(limit));
    
    const formattedActivity = activity.map(item => ({
      id: item._id,
      endpoint: item.endpoint,
      method: item.method,
      statusCode: item.statusCode,
      responseTime: item.responseTime,
      timestamp: item.timestamp
    }));
    
    res.json({
      success: true,
      data: formattedActivity
    });
  } catch (error) {
    logger.error('Error fetching activity', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * GET /api/v1/usage/keys/:keyId
 * Get usage stats for a specific API key
 */
router.get('/keys/:keyId', verifyAuth, async (req, res) => {
  try {
    const { keyId } = req.params;
    const { period = '30d' } = req.query;
    
    // Verify ownership
    const apiKey = await ApiKey.findOne({ _id: keyId, owner: req.user._id });
    if (!apiKey) {
      return res.status(404).json({
        success: false,
        error: { message: 'API key not found' }
      });
    }
    
    // Calculate date range
    const now = new Date();
    let startDate;
    switch (period) {
      case '24h':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    
    // Get stats specific to this key
    const stats = await UsageLog.aggregate([
      {
        $match: {
          apiKey: apiKey._id,
          timestamp: { $gte: startDate, $lte: now }
        }
      },
      {
        $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          successRequests: { $sum: { $cond: [{ $lt: ['$statusCode', 400] }, 1, 0] } },
          avgResponseTime: { $avg: '$responseTime' }
        }
      }
    ]);
    
    const keyStats = stats[0] || { totalRequests: 0, successRequests: 0, avgResponseTime: 0 };
    
    res.json({
      success: true,
      data: {
        keyId,
        keyPrefix: apiKey.keyPrefix,
        name: apiKey.name,
        period,
        stats: {
          totalRequests: keyStats.totalRequests,
          successRate: keyStats.totalRequests > 0 
            ? Math.round((keyStats.successRequests / keyStats.totalRequests) * 1000) / 10
            : 100,
          avgResponseTime: Math.round(keyStats.avgResponseTime || 0)
        }
      }
    });
  } catch (error) {
    logger.error('Error fetching key usage', { error: error.message, keyId: req.params.keyId });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

/**
 * GET /api/v1/usage/export
 * Export usage data as CSV
 */
router.get('/export', verifyAuth, async (req, res) => {
  try {
    const { period = '30d', format = 'json' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    
    const logs = await UsageLog.find({
      user: req.user._id,
      timestamp: { $gte: startDate, $lte: now }
    })
      .sort({ timestamp: -1 })
      .limit(10000) // Reasonable limit for export
      .select('endpoint method statusCode responseTime timestamp ip')
      .lean();
    
    if (format === 'csv') {
      // Generate CSV
      const headers = ['timestamp', 'method', 'endpoint', 'status', 'response_time_ms', 'ip'];
      const rows = logs.map(log => [
        new Date(log.timestamp).toISOString(),
        log.method,
        log.endpoint,
        log.statusCode,
        log.responseTime,
        log.ip
      ]);
      
      const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=api-usage-${period}.csv`);
      return res.send(csv);
    }
    
    // Default JSON format
    res.json({
      success: true,
      data: {
        period,
        count: logs.length,
        logs
      }
    });
  } catch (error) {
    logger.error('Error exporting usage data', { error: error.message, userId: req.user._id });
    res.status(500).json({ success: false, error: { message: error.message } });
  }
});

export default router;

