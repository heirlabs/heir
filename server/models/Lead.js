import mongoose from 'mongoose';

const leadSchema = new mongoose.Schema({
  // Contact Information
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  name: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  
  // Source Tracking
  source: {
    type: String,
    enum: ['email', 'web', 'telegram', 'referral', 'api', 'advisor'],
    default: 'email'
  },
  sourceDetails: {
    referralCode: String,
    advisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'AdvisorProfile' },
    utmSource: String,
    utmMedium: String,
    utmCampaign: String,
    landingPage: String
  },
  
  // Lead Qualification
  score: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  estateValue: {
    type: String,
    enum: ['under_100k', '100k_500k', '500k_1m', '1m_5m', '5m_10m', '10m_plus', 'unknown'],
    default: 'unknown'
  },
  jurisdiction: {
    type: String,
    trim: true
  },
  framework: {
    type: String,
    enum: ['secular', 'islamic', 'jewish', 'hindu', 'christian', 'chinese', 'japanese', 'african_customary', 'indigenous', 'mixed', 'unknown'],
    default: 'unknown'
  },
  urgency: {
    type: String,
    enum: ['low', 'medium', 'high', 'immediate'],
    default: 'low'
  },
  needs: [{
    type: String,
    enum: ['will', 'trust', 'smart_contract', 'tax_planning', 'business_succession', 'cross_border', 'digital_assets', 'insurance', 'consultation']
  }],
  
  // Sales Pipeline
  stage: {
    type: String,
    enum: ['new', 'qualified', 'consultation', 'proposal', 'negotiation', 'closed_won', 'closed_lost'],
    default: 'new'
  },
  stageHistory: [{
    stage: String,
    enteredAt: { type: Date, default: Date.now },
    exitedAt: Date,
    reason: String
  }],
  assignedAgent: {
    type: String,
    default: 'lead_wealth_advisor'
  },
  
  // Engagement Tracking
  conversations: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SwarmConversation'
  }],
  lastContact: {
    type: Date
  },
  nextFollowUp: {
    type: Date
  },
  totalMessages: {
    type: Number,
    default: 0
  },
  totalResponses: {
    type: Number,
    default: 0
  },
  
  // Automation Sequences
  sequence: {
    name: String,
    currentStep: { type: Number, default: 0 },
    startedAt: Date,
    pausedAt: Date,
    completedAt: Date,
    nextAction: Date
  },
  
  // Conversion Data
  stripeCustomerId: {
    type: String,
    sparse: true
  },
  subscriptionId: {
    type: String,
    sparse: true
  },
  checkoutSessions: [{
    sessionId: String,
    planId: String,
    createdAt: { type: Date, default: Date.now },
    completedAt: Date,
    status: { type: String, enum: ['pending', 'completed', 'expired', 'abandoned'] }
  }],
  totalRevenue: {
    type: Number,
    default: 0
  },
  convertedAt: {
    type: Date
  },
  
  // User Link (if they become a registered user)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    sparse: true
  },
  
  // Notes & Tags
  notes: [{
    content: String,
    addedBy: String, // agent ID or 'system'
    addedAt: { type: Date, default: Date.now }
  }],
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  
  // Lost Lead Tracking
  lostReason: {
    type: String,
    enum: ['no_response', 'not_qualified', 'competitor', 'price', 'timing', 'other']
  },
  lostDetails: String
  
}, {
  timestamps: true
});

// Indexes for efficient queries
leadSchema.index({ email: 1 }, { unique: true });
leadSchema.index({ stage: 1, score: -1 });
leadSchema.index({ 'sequence.nextAction': 1 });
leadSchema.index({ nextFollowUp: 1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ assignedAgent: 1, stage: 1 });

// Virtual for full name
leadSchema.virtual('displayName').get(function() {
  return this.name || this.email.split('@')[0];
});

// Method to advance pipeline stage
leadSchema.methods.advanceStage = function(newStage, reason) {
  if (this.stageHistory.length > 0) {
    this.stageHistory[this.stageHistory.length - 1].exitedAt = new Date();
  }
  this.stageHistory.push({
    stage: newStage,
    enteredAt: new Date(),
    reason
  });
  this.stage = newStage;
  return this.save();
};

// Method to add a note
leadSchema.methods.addNote = function(content, addedBy = 'system') {
  this.notes.push({ content, addedBy });
  return this.save();
};

// Static to find leads needing follow-up
leadSchema.statics.findDueFollowUps = function() {
  return this.find({
    nextFollowUp: { $lte: new Date() },
    stage: { $nin: ['closed_won', 'closed_lost'] }
  }).sort({ nextFollowUp: 1 });
};

// Static to find leads with due sequence actions
leadSchema.statics.findDueSequenceActions = function() {
  return this.find({
    'sequence.nextAction': { $lte: new Date() },
    'sequence.completedAt': null,
    'sequence.pausedAt': null,
    stage: { $nin: ['closed_won', 'closed_lost'] }
  }).sort({ 'sequence.nextAction': 1 });
};

// Static to get pipeline summary
leadSchema.statics.getPipelineSummary = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$stage',
        count: { $sum: 1 },
        totalScore: { $sum: '$score' },
        avgScore: { $avg: '$score' },
        totalRevenue: { $sum: '$totalRevenue' }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

const Lead = mongoose.model('Lead', leadSchema);

export default Lead;
