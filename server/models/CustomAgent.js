import mongoose from 'mongoose';

/**
 * CustomAgent Schema
 * Stores user-registered custom AI agents connected via MCP
 */
const MonthlyUsageSchema = new mongoose.Schema({
  month: String, // YYYY-MM
  requests: Number,
  errors: Number,
  credits: Number
}, {
  _id: false,
  suppressReservedKeysWarning: true
});

const CustomAgentSchema = new mongoose.Schema({
  // Unique identifier
  agentId: {
    type: String,
    unique: true,
    required: true,
    index: true
  },

  // Owner information
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Basic information
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },

  description: {
    type: String,
    trim: true,
    maxlength: 500
  },

  category: {
    type: String,
    enum: ['legal', 'tax', 'financial', 'technical', 'general', 'custom'],
    default: 'custom'
  },

  // MCP Configuration
  mcpConfig: {
    type: {
      type: String,
      enum: ['stdio', 'http', 'websocket'],
      required: true
    },
    
    endpoint: {
      type: String,
      required: true
    },
    
    authentication: {
      type: {
        type: String,
        enum: ['none', 'apiKey', 'oauth2', 'basic'],
        default: 'none'
      },
      apiKey: {
        type: String,
        select: false // Don't return in queries by default
      },
      oauth2Config: {
        clientId: String,
        clientSecret: { type: String, select: false },
        tokenUrl: String,
        scope: String
      },
      basicAuth: {
        username: String,
        password: { type: String, select: false }
      }
    },
    
    environment: {
      type: Map,
      of: String
    },

    // Discovered capabilities
    capabilities: {
      tools: { type: Boolean, default: false },
      resources: { type: Boolean, default: false },
      sampling: { type: Boolean, default: false },
      tasks: { type: Boolean, default: false }
    },

    // Available tools
    tools: [{
      name: {
        type: String,
        required: true
      },
      description: String,
      inputSchema: mongoose.Schema.Types.Mixed,
      category: String,
      requiresAuth: { type: Boolean, default: false },
      rateLimit: {
        requestsPerMinute: Number,
        requestsPerHour: Number
      }
    }],

    // Available resources
    resources: [{
      uri: {
        type: String,
        required: true
      },
      name: String,
      description: String,
      mimeType: String,
      cacheDuration: Number // seconds
    }],

    // Connection settings
    connectionSettings: {
      timeout: {
        type: Number,
        default: 30000 // 30 seconds
      },
      maxRetries: {
        type: Number,
        default: 3
      },
      retryDelay: {
        type: Number,
        default: 1000 // 1 second
      },
      keepAlive: {
        type: Boolean,
        default: true
      },
      poolSize: {
        type: Number,
        default: 5
      }
    }
  },

  // Status
  status: {
    type: String,
    enum: ['pending', 'active', 'inactive', 'suspended', 'deleted'],
    default: 'pending',
    index: true
  },

  // Verification
  verificationStatus: {
    isVerified: {
      type: Boolean,
      default: false,
      index: true
    },
    verificationToken: {
      type: String,
      select: false
    },
    verificationMethod: {
      type: String,
      enum: ['manual', 'webhook', 'handshake', 'dns'],
      default: 'manual'
    },
    verifiedAt: Date,
    verifiedBy: String
  },

  // Rate Limiting
  rateLimits: {
    requestsPerMinute: {
      type: Number,
      default: 60
    },
    requestsPerHour: {
      type: Number,
      default: 1000
    },
    requestsPerDay: {
      type: Number,
      default: 10000
    },
    burstLimit: {
      type: Number,
      default: 100
    }
  },

  // Usage Statistics
  usage: {
    totalRequests: {
      type: Number,
      default: 0
    },
    totalErrors: {
      type: Number,
      default: 0
    },
    totalConnections: {
      type: Number,
      default: 0
    },
    averageResponseTime: {
      type: Number,
      default: 0
    },
    lastResponseTime: Number,
    
    // Tool-specific usage
    toolUsage: {
      type: Map,
      of: Number,
      default: new Map()
    },
    
    // Resource-specific usage
    resourceUsage: {
      type: Map,
      of: Number,
      default: new Map()
    },
    
    // Recent executions for debugging
    recentExecutions: [{
      toolName: String,
      executionTime: Number,
      timestamp: Date,
      success: Boolean,
      error: String
    }],
    
    // Monthly usage for billing
    monthlyUsage: [MonthlyUsageSchema]
  },

  // Health and Monitoring
  health: {
    status: {
      type: String,
      enum: ['healthy', 'degraded', 'unhealthy', 'unknown'],
      default: 'unknown'
    },
    lastHealthCheck: Date,
    consecutiveFailures: {
      type: Number,
      default: 0
    },
    uptime: {
      type: Number,
      default: 0 // percentage
    },
    latestLatency: Number,
    averageLatency: Number
  },

  // Permissions and Access Control
  permissions: {
    allowedUsers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    allowedDomains: [String],
    allowedIPs: [String],
    publicAccess: {
      type: Boolean,
      default: false
    },
    requireApiKey: {
      type: Boolean,
      default: false
    },
    apiKeys: [{
      key: { type: String, select: false },
      name: String,
      createdAt: Date,
      lastUsedAt: Date,
      expiresAt: Date
    }]
  },

  // Integration with Swarms
  swarmIntegration: {
    availableForSwarms: {
      type: Boolean,
      default: true
    },
    swarmCategories: [String],
    delegationCapable: {
      type: Boolean,
      default: true
    },
    preferredDelegationTargets: [String], // Other agent IDs
    incompatibleAgents: [String] // Agent IDs that shouldn't be in same swarm
  },

  // Metadata
  metadata: {
    icon: String, // URL or base64
    color: {
      type: String,
      match: /^#[0-9a-fA-F]{6}$/
    },
    tags: [String],
    version: String,
    author: String,
    website: String,
    documentation: String,
    supportEmail: String,
    customFields: {
      type: Map,
      of: mongoose.Schema.Types.Mixed
    }
  },

  // Audit and Compliance
  audit: {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: Date,
    complianceNotes: String,
    securityReview: {
      reviewed: { type: Boolean, default: false },
      reviewedAt: Date,
      reviewedBy: String,
      findings: String,
      riskLevel: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical']
      }
    }
  },

  // Error tracking
  errors: [{
    timestamp: Date,
    toolName: String,
    error: String,
    stackTrace: String,
    userId: mongoose.Schema.Types.ObjectId
  }],

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  },
  
  lastUsedAt: Date,
  
  lastConnectedAt: Date,
  
  deletedAt: Date

}, {
  suppressReservedKeysWarning: true,
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
CustomAgentSchema.index({ userId: 1, status: 1 });
CustomAgentSchema.index({ category: 1, status: 1 });
CustomAgentSchema.index({ 'verificationStatus.isVerified': 1, status: 1 });
CustomAgentSchema.index({ 'swarmIntegration.availableForSwarms': 1 });
CustomAgentSchema.index({ createdAt: -1 });
CustomAgentSchema.index({ lastUsedAt: -1 });

// Virtual for connection status
CustomAgentSchema.virtual('isActive').get(function() {
  return this.status === 'active' && this.verificationStatus.isVerified;
});

// Virtual for health status
CustomAgentSchema.virtual('healthStatus').get(function() {
  if (!this.health.lastHealthCheck) return 'unknown';
  
  const hoursSinceCheck = (Date.now() - this.health.lastHealthCheck) / (1000 * 60 * 60);
  if (hoursSinceCheck > 24) return 'stale';
  
  return this.health.status;
});

// Pre-save middleware
CustomAgentSchema.pre('save', function() {
  this.updatedAt = new Date();
  
  // Auto-suspend if too many consecutive failures
  if (this.health.consecutiveFailures > 10 && this.status === 'active') {
    this.status = 'suspended';
  }
});

// Instance methods
CustomAgentSchema.methods.toSafeObject = function() {
  const obj = this.toObject();
  
  // Remove sensitive fields
  const auth = obj.mcpConfig?.authentication;
  if (auth) {
    delete auth.apiKey;
    if (auth.oauth2Config) delete auth.oauth2Config.clientSecret;
    if (auth.basicAuth) delete auth.basicAuth.password;
  }
  if (obj.verificationStatus) delete obj.verificationStatus.verificationToken;
  if (obj.permissions) delete obj.permissions.apiKeys;
  
  return obj;
};

CustomAgentSchema.methods.updateHealth = function(status, latency = null) {
  this.health.status = status;
  this.health.lastHealthCheck = new Date();
  
  if (status === 'healthy') {
    this.health.consecutiveFailures = 0;
    if (latency) {
      this.health.latestLatency = latency;
      // Update average latency
      if (!this.health.averageLatency) {
        this.health.averageLatency = latency;
      } else {
        this.health.averageLatency = (this.health.averageLatency * 0.9) + (latency * 0.1);
      }
    }
  } else {
    this.health.consecutiveFailures += 1;
  }
  
  return this.save();
};

CustomAgentSchema.methods.incrementUsage = function(toolName = null, resourceUri = null) {
  this.usage.totalRequests += 1;
  this.lastUsedAt = new Date();
  
  if (toolName) {
    const currentCount = this.usage.toolUsage.get(toolName) || 0;
    this.usage.toolUsage.set(toolName, currentCount + 1);
  }
  
  if (resourceUri) {
    const currentCount = this.usage.resourceUsage.get(resourceUri) || 0;
    this.usage.resourceUsage.set(resourceUri, currentCount + 1);
  }
  
  // Update monthly usage
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthlyEntry = this.usage.monthlyUsage.find(m => m.month === currentMonth);
  
  if (monthlyEntry) {
    monthlyEntry.requests += 1;
  } else {
    this.usage.monthlyUsage.push({
      month: currentMonth,
      requests: 1,
      errors: 0,
      credits: 0
    });
  }
  
  return this.save();
};

CustomAgentSchema.methods.recordError = function(toolName, error) {
  this.usage.totalErrors += 1;
  
  this.errors.push({
    timestamp: new Date(),
    toolName,
    error: error.message || error,
    stackTrace: error.stack
  });
  
  // Keep only last 100 errors
  if (this.errors.length > 100) {
    this.errors = this.errors.slice(-100);
  }
  
  // Update monthly errors
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthlyEntry = this.usage.monthlyUsage.find(m => m.month === currentMonth);
  
  if (monthlyEntry) {
    monthlyEntry.errors += 1;
  }
  
  return this.save();
};

CustomAgentSchema.methods.canUserAccess = function(userId) {
  // Owner always has access
  if (this.userId.toString() === userId.toString()) {
    return true;
  }
  
  // Check if public access is allowed
  if (this.permissions.publicAccess) {
    return true;
  }
  
  // Check if user is in allowed list
  return this.permissions.allowedUsers.some(
    allowedUserId => allowedUserId.toString() === userId.toString()
  );
};

// Static methods
CustomAgentSchema.statics.findByUser = function(userId, includeInactive = false) {
  const query = { userId };
  if (!includeInactive) {
    query.status = 'active';
  }
  return this.find(query).sort({ createdAt: -1 });
};

CustomAgentSchema.statics.findPublicAgents = function(category = null) {
  const query = {
    'permissions.publicAccess': true,
    status: 'active',
    'verificationStatus.isVerified': true
  };
  
  if (category) {
    query.category = category;
  }
  
  return this.find(query).sort({ 'usage.totalRequests': -1 });
};

CustomAgentSchema.statics.getUsageStatistics = function(userId) {
  return this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalAgents: { $sum: 1 },
        activeAgents: {
          $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
        },
        totalRequests: { $sum: '$usage.totalRequests' },
        totalErrors: { $sum: '$usage.totalErrors' },
        averageUptime: { $avg: '$health.uptime' }
      }
    }
  ]);
};

const CustomAgent = mongoose.model('CustomAgent', CustomAgentSchema);

export default CustomAgent;