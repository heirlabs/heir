import mongoose from 'mongoose';

const { Schema, Types } = mongoose;

/**
 * UsageLog Model
 * Tracks individual API requests for analytics and rate limiting
 */
const UsageLogSchema = new Schema({
  // References
  apiKey: {
    type: Types.ObjectId,
    ref: 'ApiKey',
    required: true,
    index: true
  },
  user: {
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Request details
  endpoint: {
    type: String,
    required: true,
    index: true
  },
  method: {
    type: String,
    required: true,
    enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']
  },
  
  // Response details
  statusCode: {
    type: Number,
    index: true
  },
  responseTime: {
    type: Number, // milliseconds
    index: true
  },
  responseSize: {
    type: Number // bytes
  },
  
  // Request metadata
  ip: {
    type: String
  },
  userAgent: {
    type: String
  },
  country: {
    type: String
  },
  
  // Error tracking
  error: {
    code: String,
    message: String
  },
  
  // Timestamp - primary field for analytics
  timestamp: {
    type: Date,
    default: Date.now,
    required: true
  },
  
  // Additional metadata
  metadata: {
    type: Map,
    of: Schema.Types.Mixed
  }
}, {
  // Disable updatedAt since logs are immutable
  timestamps: { createdAt: true, updatedAt: false },
  
  // Use a smaller collection name
  collection: 'usage_logs'
});

// Compound indexes for common queries
UsageLogSchema.index({ user: 1, timestamp: -1 }); // User's recent requests
UsageLogSchema.index({ apiKey: 1, timestamp: -1 }); // Key's recent requests
UsageLogSchema.index({ user: 1, endpoint: 1, timestamp: -1 }); // User's requests by endpoint
UsageLogSchema.index({ statusCode: 1, timestamp: -1 }); // Error monitoring
UsageLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 }); // TTL: 90 days

// Static method to log a request
UsageLogSchema.statics.logRequest = async function(data) {
  return this.create({
    apiKey: data.apiKeyId,
    user: data.userId,
    endpoint: data.endpoint,
    method: data.method,
    statusCode: data.statusCode,
    responseTime: data.responseTime,
    responseSize: data.responseSize,
    ip: data.ip,
    userAgent: data.userAgent,
    country: data.country,
    error: data.error,
    timestamp: data.timestamp || new Date(),
    metadata: data.metadata
  });
};

// Static method to get usage summary for a user
UsageLogSchema.statics.getUserSummary = async function(userId, startDate, endDate) {
  const match = {
    user: new Types.ObjectId(userId),
    timestamp: {
      $gte: startDate,
      $lte: endDate
    }
  };
  
  const [summary] = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalRequests: { $sum: 1 },
        successRequests: {
          $sum: { $cond: [{ $lt: ['$statusCode', 400] }, 1, 0] }
        },
        errorRequests: {
          $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] }
        },
        avgResponseTime: { $avg: '$responseTime' },
        maxResponseTime: { $max: '$responseTime' },
        minResponseTime: { $min: '$responseTime' },
        totalResponseSize: { $sum: '$responseSize' }
      }
    },
    {
      $project: {
        _id: 0,
        totalRequests: 1,
        successRequests: 1,
        errorRequests: 1,
        successRate: {
          $multiply: [
            { $divide: ['$successRequests', { $max: ['$totalRequests', 1] }] },
            100
          ]
        },
        avgResponseTime: { $round: ['$avgResponseTime', 0] },
        maxResponseTime: 1,
        minResponseTime: 1,
        totalResponseSize: 1
      }
    }
  ]);
  
  return summary || {
    totalRequests: 0,
    successRequests: 0,
    errorRequests: 0,
    successRate: 100,
    avgResponseTime: 0,
    maxResponseTime: 0,
    minResponseTime: 0,
    totalResponseSize: 0
  };
};

// Static method to get timeline data for charts
UsageLogSchema.statics.getTimeline = async function(userId, period = '7d') {
  const now = new Date();
  let startDate, groupFormat, labelFormat;
  
  switch (period) {
    case '24h':
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      groupFormat = { $hour: '$timestamp' };
      labelFormat = '%H:00';
      break;
    case '7d':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      groupFormat = { $dayOfMonth: '$timestamp' };
      labelFormat = '%m/%d';
      break;
    case '30d':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      groupFormat = { $dayOfMonth: '$timestamp' };
      labelFormat = '%m/%d';
      break;
    case '90d':
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      groupFormat = { $week: '$timestamp' };
      labelFormat = 'Week %V';
      break;
    default:
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      groupFormat = { $dayOfMonth: '$timestamp' };
  }
  
  const result = await this.aggregate([
    {
      $match: {
        user: new Types.ObjectId(userId),
        timestamp: { $gte: startDate, $lte: now }
      }
    },
    {
      $group: {
        _id: {
          period: groupFormat,
          year: { $year: '$timestamp' },
          month: { $month: '$timestamp' },
          day: { $dayOfMonth: '$timestamp' }
        },
        requests: { $sum: 1 },
        errors: { $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] } },
        avgLatency: { $avg: '$responseTime' }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    {
      $project: {
        _id: 0,
        date: {
          $dateFromParts: {
            year: '$_id.year',
            month: '$_id.month',
            day: '$_id.day'
          }
        },
        requests: 1,
        errors: 1,
        latency: { $round: ['$avgLatency', 0] },
        successRate: {
          $round: [
            {
              $multiply: [
                { $divide: [{ $subtract: ['$requests', '$errors'] }, { $max: ['$requests', 1] }] },
                100
              ]
            },
            1
          ]
        }
      }
    }
  ]);
  
  return result;
};

// Static method to get endpoint breakdown
UsageLogSchema.statics.getEndpointBreakdown = async function(userId, startDate, endDate, limit = 10) {
  return this.aggregate([
    {
      $match: {
        user: new Types.ObjectId(userId),
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: { endpoint: '$endpoint', method: '$method' },
        count: { $sum: 1 },
        avgLatency: { $avg: '$responseTime' },
        errors: { $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] } }
      }
    },
    { $sort: { count: -1 } },
    { $limit: limit },
    {
      $project: {
        _id: 0,
        endpoint: '$_id.endpoint',
        method: '$_id.method',
        count: 1,
        avgLatency: { $round: ['$avgLatency', 0] },
        errors: 1,
        successRate: {
          $round: [
            { $multiply: [{ $divide: [{ $subtract: ['$count', '$errors'] }, '$count'] }, 100] },
            1
          ]
        }
      }
    }
  ]);
};

// Static method to get recent errors
UsageLogSchema.statics.getRecentErrors = async function(userId, limit = 50) {
  return this.find({
    user: new Types.ObjectId(userId),
    statusCode: { $gte: 400 }
  })
    .sort({ timestamp: -1 })
    .limit(limit)
    .select('endpoint method statusCode error timestamp ip')
    .lean();
};

// Static method to get recent activity
UsageLogSchema.statics.getRecentActivity = async function(userId, limit = 20) {
  return this.find({
    user: new Types.ObjectId(userId)
  })
    .sort({ timestamp: -1 })
    .limit(limit)
    .select('endpoint method statusCode responseTime timestamp')
    .lean();
};

const UsageLog = mongoose.model('UsageLog', UsageLogSchema);

export default UsageLog;

