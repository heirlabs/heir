import mongoose from 'mongoose';

const delegationSchema = new mongoose.Schema({
  delegationId: {
    type: String,
    required: true
  },
  fromAgent: {
    type: String,
    required: true
  },
  toAgent: {
    type: String,
    required: true
  },
  fromSwarm: {
    type: String,
    enum: ['wealth', 'accounting', 'legal']
  },
  toSwarm: {
    type: String,
    enum: ['wealth', 'accounting', 'legal']
  },
  context: String,
  reason: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'agent', 'system'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  agentId: String,
  agentName: String,
  toolsExecuted: [{
    tool: String,
    params: mongoose.Schema.Types.Mixed,
    result: mongoose.Schema.Types.Mixed,
    success: Boolean,
    executedAt: Date
  }],
  delegations: [delegationSchema],
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const swarmSessionSchema = new mongoose.Schema({
  // Session identification
  sessionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  // User association
  userId: {
    type: String,
    required: true,
    index: true
  },

  // Session topic/title
  topic: {
    type: String,
    default: 'General wealth planning consultation'
  },

  // Session status
  status: {
    type: String,
    enum: ['active', 'paused', 'completed', 'abandoned'],
    default: 'active'
  },

  // Initial agent that started the session
  initialAgent: {
    type: String,
    default: 'lead_wealth_advisor'
  },

  // Current active agent
  currentAgent: {
    type: String
  },

  // All agents consulted during this session
  agentsConsulted: [{
    type: String
  }],

  // Delegation history
  delegations: [delegationSchema],

  // Messages in the session
  messages: [messageSchema],

  // User context for this session
  userContext: {
    jurisdiction: String,
    legalFramework: String,
    culturalTradition: String,
    estateValue: Number,
    goals: [String]
  },

  // Interview progress (auto-saved)
  interviewProgress: {
    currentSection: String,
    completedSections: [String],
    answers: mongoose.Schema.Types.Mixed,
    savedAt: Date
  },

  // Credits tracking
  creditsUsed: {
    type: Number,
    default: 0
  },

  // Credit transactions
  creditTransactions: [{
    operation: String,
    amount: Number,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],

  // Tools executed in this session
  toolsExecuted: [{
    tool: String,
    count: {
      type: Number,
      default: 1
    },
    lastExecuted: Date
  }],

  // Session timing
  startedAt: {
    type: Date,
    default: Date.now
  },
  lastActivityAt: {
    type: Date,
    default: Date.now
  },
  endedAt: Date,

  // Session duration in minutes
  durationMinutes: Number,

  // Session summary (generated at end)
  summary: {
    agentsConsultedCount: Number,
    delegationCount: Number,
    messageCount: Number,
    toolsUsedCount: Number,
    outcome: String,
    keyTopics: [String]
  },

  // Recovery data (in case of disconnect)
  recoveryData: {
    lastMessageIndex: Number,
    lastAgentState: mongoose.Schema.Types.Mixed
  }

}, {
  timestamps: true
});

// Indexes
swarmSessionSchema.index({ userId: 1, createdAt: -1 });
swarmSessionSchema.index({ status: 1, updatedAt: -1 });
swarmSessionSchema.index({ userId: 1, status: 1 });

// Method to add a message
swarmSessionSchema.methods.addMessage = function(role, content, agentId = null, agentName = null, toolsExecuted = [], delegations = []) {
  this.messages.push({
    role,
    content,
    agentId,
    agentName,
    toolsExecuted,
    delegations,
    timestamp: new Date()
  });
  this.lastActivityAt = new Date();

  // Update agents consulted
  if (agentId && !this.agentsConsulted.includes(agentId)) {
    this.agentsConsulted.push(agentId);
  }

  // Update current agent
  if (agentId) {
    this.currentAgent = agentId;
  }

  return this.save();
};

// Method to record a delegation
swarmSessionSchema.methods.recordDelegation = function(delegation) {
  this.delegations.push(delegation);

  // Update agents consulted
  if (!this.agentsConsulted.includes(delegation.toAgent)) {
    this.agentsConsulted.push(delegation.toAgent);
  }

  // Update current agent
  this.currentAgent = delegation.toAgent;
  this.lastActivityAt = new Date();

  return this.save();
};

// Method to add credit usage
swarmSessionSchema.methods.addCreditUsage = function(operation, amount) {
  this.creditTransactions.push({
    operation,
    amount,
    timestamp: new Date()
  });
  this.creditsUsed += amount;
  this.lastActivityAt = new Date();

  return this.save();
};

// Method to track tool execution
swarmSessionSchema.methods.trackToolExecution = function(toolName) {
  const existing = this.toolsExecuted.find(t => t.tool === toolName);
  if (existing) {
    existing.count += 1;
    existing.lastExecuted = new Date();
  } else {
    this.toolsExecuted.push({
      tool: toolName,
      count: 1,
      lastExecuted: new Date()
    });
  }
  this.lastActivityAt = new Date();

  return this.save();
};

// Method to end the session
swarmSessionSchema.methods.endSession = function(outcome = null) {
  this.status = 'completed';
  this.endedAt = new Date();
  this.durationMinutes = Math.round((this.endedAt - this.startedAt) / 60000);

  this.summary = {
    agentsConsultedCount: this.agentsConsulted.length,
    delegationCount: this.delegations.length,
    messageCount: this.messages.length,
    toolsUsedCount: this.toolsExecuted.reduce((sum, t) => sum + t.count, 0),
    outcome: outcome || 'Session completed'
  };

  return this.save();
};

// Method to pause the session (for recovery)
swarmSessionSchema.methods.pauseSession = function() {
  this.status = 'paused';
  this.recoveryData = {
    lastMessageIndex: this.messages.length - 1,
    lastAgentState: {
      currentAgent: this.currentAgent,
      timestamp: new Date()
    }
  };

  return this.save();
};

// Method to resume a paused session
swarmSessionSchema.methods.resumeSession = function() {
  this.status = 'active';
  this.lastActivityAt = new Date();

  return this.save();
};

// Static to find active session for user
swarmSessionSchema.statics.findActiveForUser = function(userId) {
  return this.findOne({
    userId,
    status: 'active'
  }).sort({ lastActivityAt: -1 });
};

// Static to find session by sessionId
swarmSessionSchema.statics.findBySessionId = function(sessionId) {
  return this.findOne({ sessionId });
};

// Static to get user's session history
swarmSessionSchema.statics.getUserHistory = function(userId, limit = 20, skip = 0) {
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .select('-messages -recoveryData'); // Exclude large fields for list view
};

// Static to get session stats for a user
swarmSessionSchema.statics.getUserStats = function(userId) {
  return this.aggregate([
    { $match: { userId } },
    {
      $group: {
        _id: null,
        totalSessions: { $sum: 1 },
        completedSessions: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        totalCreditsUsed: { $sum: '$creditsUsed' },
        totalMessages: { $sum: { $size: '$messages' } },
        avgDurationMinutes: { $avg: '$durationMinutes' },
        uniqueAgentsConsulted: { $addToSet: '$agentsConsulted' }
      }
    },
    {
      $project: {
        _id: 0,
        totalSessions: 1,
        completedSessions: 1,
        totalCreditsUsed: 1,
        totalMessages: 1,
        avgDurationMinutes: { $round: ['$avgDurationMinutes', 1] },
        uniqueAgentsCount: {
          $size: {
            $reduce: {
              input: '$uniqueAgentsConsulted',
              initialValue: [],
              in: { $setUnion: ['$$value', '$$this'] }
            }
          }
        }
      }
    }
  ]);
};

// Auto-cleanup old abandoned sessions (older than 24 hours)
swarmSessionSchema.statics.cleanupAbandoned = function() {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return this.updateMany(
    {
      status: 'active',
      lastActivityAt: { $lt: cutoff }
    },
    {
      $set: { status: 'abandoned' }
    }
  );
};

const SwarmSession = mongoose.model('SwarmSession', swarmSessionSchema);

export default SwarmSession;
