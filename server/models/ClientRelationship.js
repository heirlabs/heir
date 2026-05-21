import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * Client Relationship Schema
 * Tracks the relationship between professionals and their clients
 */
const ClientRelationshipSchema = new Schema({
  professionalId: {
    type: Schema.Types.ObjectId,
    ref: 'ProfessionalProfile',
    required: true
  },
  
  clientId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Relationship Details
  status: {
    type: String,
    enum: ['prospect', 'active', 'completed', 'inactive', 'terminated'],
    default: 'prospect'
  },
  
  // How the client was acquired
  source: {
    type: String,
    enum: ['platform_lead', 'referral', 'direct_inquiry', 'existing_client', 'marketing'],
    required: true
  },
  
  leadId: {
    type: Schema.Types.ObjectId,
    ref: 'Lead'
  },
  
  // Service Details
  services: [{
    type: {
      type: String,
      enum: [
        'estate_planning',
        'will_drafting',
        'trust_setup',
        'probate_assistance',
        'tax_planning',
        'asset_protection',
        'business_succession',
        'consultation',
        'document_review',
        'contract_generation'
      ]
    },
    description: String,
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'cancelled']
    },
    startedAt: Date,
    completedAt: Date,
    fee: Number,
    notes: String
  }],
  
  // Financial Information
  billing: {
    totalValue: { type: Number, default: 0 },
    totalPaid: { type: Number, default: 0 },
    outstandingBalance: { type: Number, default: 0 },
    billingMethod: {
      type: String,
      enum: ['hourly', 'flat_fee', 'percentage', 'retainer']
    },
    hourlyRate: Number,
    lastInvoiceDate: Date,
    nextInvoiceDate: Date
  },
  
  // Communication & Timeline
  communication: {
    preferredMethod: {
      type: String,
      enum: ['email', 'phone', 'video_call', 'in_person']
    },
    lastContact: Date,
    nextScheduledContact: Date,
    notes: [{
      note: String,
      addedAt: { type: Date, default: Date.now },
      addedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      type: {
        type: String,
        enum: ['general', 'meeting', 'call', 'email', 'task', 'milestone']
      }
    }]
  },
  
  // Satisfaction & Feedback
  satisfaction: {
    rating: { type: Number, min: 1, max: 5 },
    feedback: String,
    ratedAt: Date,
    wouldRecommend: Boolean,
    testimonialPermission: { type: Boolean, default: false }
  },
  
  // Important Dates
  dates: {
    firstContact: Date,
    contractSigned: Date,
    serviceStarted: Date,
    serviceCompleted: Date,
    relationshipEnded: Date,
    lastActivity: { type: Date, default: Date.now }
  },
  
  // Contract & Legal
  contract: {
    signed: { type: Boolean, default: false },
    signedAt: Date,
    contractUrl: String,
    retainerAmount: Number,
    paymentTerms: String
  },
  
  // Metrics & Performance
  metrics: {
    responseTime: Number, // hours to first response
    projectDuration: Number, // days from start to completion
    revisionCount: Number,
    meetingCount: Number,
    documentCount: Number
  },
  
  // Privacy & Compliance
  privacy: {
    consentGiven: { type: Boolean, default: false },
    consentDate: Date,
    dataRetentionUntil: Date,
    canMarket: { type: Boolean, default: false },
    canTestimonial: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

// Indexes
ClientRelationshipSchema.index({ professionalId: 1, status: 1 });
ClientRelationshipSchema.index({ clientId: 1 });
ClientRelationshipSchema.index({ leadId: 1 });
ClientRelationshipSchema.index({ status: 1, 'dates.lastActivity': -1 });
ClientRelationshipSchema.index({ 'services.type': 1, 'services.status': 1 });

// Update last activity on save
ClientRelationshipSchema.pre('save', function() {
  if (this.isModified() && !this.isNew) {
    this.dates.lastActivity = new Date();
  }
});

// Calculate metrics
ClientRelationshipSchema.methods.calculateMetrics = function() {
  if (this.dates.serviceCompleted && this.dates.serviceStarted) {
    this.metrics.projectDuration = Math.ceil(
      (this.dates.serviceCompleted - this.dates.serviceStarted) / (1000 * 60 * 60 * 24)
    );
  }
  
  if (this.dates.firstContact && this.communication.notes.length > 0) {
    const firstResponse = this.communication.notes
      .sort((a, b) => a.addedAt - b.addedAt)[0];
    
    this.metrics.responseTime = Math.ceil(
      (firstResponse.addedAt - this.dates.firstContact) / (1000 * 60 * 60)
    );
  }
  
  this.metrics.meetingCount = this.communication.notes.filter(
    note => note.type === 'meeting'
  ).length;
  
  this.metrics.documentCount = this.services.filter(
    service => service.status === 'completed'
  ).length;
};

// Static methods for aggregation
ClientRelationshipSchema.statics.getClientStats = async function(professionalId, startDate, endDate) {
  const pipeline = [
    {
      $match: {
        professionalId,
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalValue: { $sum: '$billing.totalValue' },
        avgSatisfaction: { $avg: '$satisfaction.rating' }
      }
    }
  ];
  
  return this.aggregate(pipeline);
};

ClientRelationshipSchema.statics.getActiveClients = async function(professionalId) {
  return this.countDocuments({
    professionalId,
    status: { $in: ['active', 'prospect'] }
  });
};

ClientRelationshipSchema.statics.getCompletedClients = async function(professionalId) {
  return this.countDocuments({
    professionalId,
    status: 'completed'
  });
};

ClientRelationshipSchema.statics.getNewClients = async function(professionalId, since) {
  return this.countDocuments({
    professionalId,
    status: { $in: ['prospect', 'active'] },
    createdAt: { $gte: since }
  });
};

const ClientRelationship = mongoose.model('ClientRelationship', ClientRelationshipSchema);
export default ClientRelationship;