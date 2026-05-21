import AuditLog from '../models/AuditLog.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('AuditService');

class AuditService {
  /**
   * Log an action to the audit log
   * @param {Object} params
   * @param {string} params.action - The action performed (e.g., 'contract.create')
   * @param {Object} params.actor - The user/system performing the action
   * @param {string} params.resourceType - Type of resource (e.g., 'contract', 'vault')
   * @param {string} params.resourceId - ID of the resource
   * @param {Object} [params.details] - Additional details about the action
   * @param {string} [params.status='success'] - Status of the action
   * @param {Object} [params.metadata] - Additional metadata
   */
  async log({ action, actor, resourceType, resourceId, details = {}, status = 'success', metadata = {} }) {
    try {
      const logEntry = new AuditLog({
        action,
        actor: {
          userId: actor.userId || actor._id, // Handle both formats
          email: actor.email,
          ipAddress: actor.ipAddress || actor.ip,
          userAgent: actor.userAgent
        },
        resource: {
          type: resourceType,
          id: resourceId
        },
        details,
        status,
        metadata
      });

      await logEntry.save();
      logger.debug(`Audit log created: ${action}`, { 
        actor: actor.email || 'system', 
        resource: `${resourceType}:${resourceId}` 
      });
      
      return logEntry;
    } catch (error) {
      logger.error('Failed to create audit log', { error: error.message, action });
      // Don't throw, just log the error so we don't block the main flow
      return null;
    }
  }

  /**
   * Get audit logs for a specific user or organization
   * @param {Object} query - Query parameters
   * @param {string} query.userId - Filter by user ID
   * @param {string} [query.action] - Filter by action
   * @param {Date} [query.startDate] - Filter by start date
   * @param {Date} [query.endDate] - Filter by end date
   * @param {number} [query.limit=50] - Limit results
   * @param {number} [query.skip=0] - Skip results
   */
  async getLogs(query) {
    const { userId, action, startDate, endDate, limit = 50, skip = 0 } = query;
    
    const filter = {};
    
    if (userId) {
      filter['actor.userId'] = userId;
    }
    
    if (action) {
      filter.action = action;
    }
    
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
      
    const total = await AuditLog.countDocuments(filter);
    
    return { logs, total, limit, skip };
  }
}

export default new AuditService();
