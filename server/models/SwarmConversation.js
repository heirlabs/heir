import mongoose from 'mongoose';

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
  agentId: {
    type: String // Which agent sent this message (if role is 'agent')
  },
  toolsInvoked: [{
    tool: String,
    params: mongoose.Schema.Types.Mixed,
    result: mongoose.Schema.Types.Mixed,
    executedAt: { type: Date, default: Date.now }
  }],
  metadata: {
    channel: String, // 'email', 'web', 'telegram'
    emailMessageId: String, // Brevo message ID if sent via email
    sentiment: String, // 'positive', 'neutral', 'negative'
    intent: String // detected intent
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const swarmConversationSchema = new mongoose.Schema({
  // Lead association
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    required: true
  },
  
  // Channel information
  channel: {
    type: String,
    enum: ['email', 'web', 'telegram', 'api'],
    required: true
  },
  
  // Primary agent handling this conversation
  primaryAgentId: {
    type: String,
    default: 'lead_wealth_advisor'
  },
  
  // All agents involved in this conversation
  agentsInvolved: [{
    type: String
  }],
  
  // Messages in the conversation
  messages: [messageSchema],
  
  // Conversation status
  status: {
    type: String,
    enum: ['active', 'waiting_response', 'resolved', 'escalated', 'archived'],
    default: 'active'
  },
  
  // Conversation outcome/summary
  outcome: {
    type: String
  },
  outcomeCategory: {
    type: String,
    enum: ['qualified', 'scheduled_consultation', 'sent_proposal', 'converted', 'disqualified', 'no_response', 'other']
  },
  
  // Tools and actions used
  toolsUsed: [{
    tool: String,
    count: { type: Number, default: 1 },
    lastUsed: Date
  }],
  
  // Credits and costs
  creditsUsed: {
    type: Number,
    default: 0
  },
  
  // Delegations within this conversation
  delegations: [{
    fromAgent: String,
    toAgent: String,
    reason: String,
    timestamp: { type: Date, default: Date.now }
  }],
  
  // Email thread tracking (for email conversations)
  emailThread: {
    subject: String,
    inReplyTo: String, // Message-ID being replied to
    references: [String] // Thread reference IDs
  },
  
  // Session tracking
  sessionId: {
    type: String
  },
  
  // Resolution tracking
  resolvedAt: Date,
  resolvedBy: String, // agent ID that resolved
  
  // Follow-up scheduling
  followUpScheduled: Date,
  followUpType: {
    type: String,
    enum: ['email', 'call', 'meeting']
  }
  
}, {
  timestamps: true
});

// Indexes
swarmConversationSchema.index({ leadId: 1, createdAt: -1 });
swarmConversationSchema.index({ status: 1, updatedAt: -1 });
swarmConversationSchema.index({ sessionId: 1 });
swarmConversationSchema.index({ 'emailThread.inReplyTo': 1 });

// Method to add a user message
swarmConversationSchema.methods.addUserMessage = function(content, metadata = {}) {
  this.messages.push({
    role: 'user',
    content,
    metadata,
    timestamp: new Date()
  });
  this.status = 'active';
  return this.save();
};

// Method to add an agent response
swarmConversationSchema.methods.addAgentResponse = function(content, agentId, toolsInvoked = []) {
  this.messages.push({
    role: 'agent',
    content,
    agentId,
    toolsInvoked,
    timestamp: new Date()
  });
  
  // Track agent involvement
  if (!this.agentsInvolved.includes(agentId)) {
    this.agentsInvolved.push(agentId);
  }
  
  // Track tools used
  for (const tool of toolsInvoked) {
    const existing = this.toolsUsed.find(t => t.tool === tool.tool);
    if (existing) {
      existing.count += 1;
      existing.lastUsed = new Date();
    } else {
      this.toolsUsed.push({ tool: tool.tool, count: 1, lastUsed: new Date() });
    }
  }
  
  this.status = 'waiting_response';
  return this.save();
};

// Method to record a delegation
swarmConversationSchema.methods.recordDelegation = function(fromAgent, toAgent, reason) {
  this.delegations.push({ fromAgent, toAgent, reason });
  this.primaryAgentId = toAgent;
  if (!this.agentsInvolved.includes(toAgent)) {
    this.agentsInvolved.push(toAgent);
  }
  return this.save();
};

// Method to resolve the conversation
swarmConversationSchema.methods.resolve = function(outcome, outcomeCategory, resolvedBy) {
  this.status = 'resolved';
  this.outcome = outcome;
  this.outcomeCategory = outcomeCategory;
  this.resolvedAt = new Date();
  this.resolvedBy = resolvedBy;
  return this.save();
};

// Static to find active conversations for a lead
swarmConversationSchema.statics.findActiveForLead = function(leadId) {
  return this.findOne({
    leadId,
    status: { $in: ['active', 'waiting_response'] }
  }).sort({ updatedAt: -1 });
};

// Static to get conversation stats
swarmConversationSchema.statics.getStats = function(startDate, endDate) {
  const match = {};
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = startDate;
    if (endDate) match.createdAt.$lte = endDate;
  }
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$channel',
        totalConversations: { $sum: 1 },
        resolvedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
        },
        avgMessages: { $avg: { $size: '$messages' } },
        totalCredits: { $sum: '$creditsUsed' }
      }
    }
  ]);
};

const SwarmConversation = mongoose.model('SwarmConversation', swarmConversationSchema);

export default SwarmConversation;
