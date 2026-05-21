import mongoose from 'mongoose';
import crypto from 'crypto';

const { Schema } = mongoose;

/**
 * Professional Profile Schema
 * Extended profile for VIP professionals with full CRM and business features
 */
const ProfessionalProfileSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  
  advisorProfileId: {
    type: Schema.Types.ObjectId,
    ref: 'AdvisorProfile',
    required: true
  },
  
  // Professional Information
  professionalInfo: {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    title: { type: String, required: true },
    firm: String,
    bio: { type: String, required: true, minlength: 100 },
    yearsExperience: {
      type: String,
      enum: ['0-2', '3-5', '6-10', '11-20', '20+']
    },
    profilePhoto: String,
    coverPhoto: String,
    videoIntroduction: String
  },
  
  // Credentials & Verification
  credentials: {
    professionalType: {
      type: String,
      enum: ['attorney', 'cpa', 'cfp', 'trust_officer', 'wealth_manager'],
      required: true
    },
    licenses: [{
      type: { type: String },
      number: String,
      state: String,
      issueDate: Date,
      expiryDate: Date,
      documentUrl: String,
      verificationStatus: {
        type: String,
        enum: ['pending', 'verified', 'expired', 'revoked'],
        default: 'pending'
      },
      verifiedAt: Date,
      verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' }
    }],
    barNumber: String,
    cpaNumber: String,
    cfpNumber: String,
    additionalCertifications: [{
      name: String,
      issuer: String,
      number: String,
      issueDate: Date,
      expiryDate: Date
    }]
  },
  
  // Specializations & Services
  services: {
    specializations: [{
      type: String,
      enum: [
        'estate_planning',
        'trust_administration',
        'probate',
        'tax_planning',
        'asset_protection',
        'business_succession',
        'charitable_planning',
        'international_estate_planning',
        'digital_assets',
        'real_estate',
        'elder_law',
        'special_needs_planning'
      ]
    }],
    servicesOffered: [{
      name: String,
      description: String,
      basePrice: Number,
      priceUnit: {
        type: String,
        enum: ['flat', 'hourly', 'percentage', 'custom']
      }
    }],
    languages: [{ type: String }],
    jurisdictions: [{ type: String }], // States/countries they can practice in
    consultationFee: Number,
    consultationDuration: { type: Number, default: 60 }, // minutes
    acceptsProBono: { type: Boolean, default: false }
  },
  
  // Business Settings
  businessSettings: {
    acceptsLeads: { type: Boolean, default: true },
    leadRadius: { type: Number, default: 50 }, // miles
    maxActiveClients: { type: Number, default: 50 },
    availability: {
      type: String,
      enum: ['full_time', 'part_time', 'weekends', 'evenings', 'by_appointment'],
      default: 'full_time'
    },
    calendar: {
      provider: String, // 'google', 'outlook', 'calendly'
      url: String,
      autoSync: { type: Boolean, default: false }
    },
    autoResponder: {
      enabled: { type: Boolean, default: false },
      message: String
    },
    workingHours: [{
      day: String,
      start: String, // "09:00"
      end: String    // "17:00"
    }]
  },
  
  // Contact Information
  contact: {
    email: String,
    phone: String,
    website: String,
    linkedIn: String,
    twitter: String,
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: { type: String, default: 'USA' }
    }
  },
  
  // Performance Metrics
  metrics: {
    level: {
      type: String,
      enum: ['bronze', 'silver', 'gold', 'platinum'],
      default: 'bronze'
    },
    totalClients: { type: Number, default: 0 },
    activeClients: { type: Number, default: 0 },
    completedClients: { type: Number, default: 0 },
    documentsGenerated: { type: Number, default: 0 },
    contractsDeployed: { type: Number, default: 0 },
    copilotSessions: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    averageResponseTime: Number, // hours
    clientSatisfaction: { type: Number, default: 0 }, // percentage
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 }
  },
  
  // Financial Information
  financial: {
    stripeConnectAccountId: String,
    taxId: String,
    taxIdType: {
      type: String,
      enum: ['ssn', 'ein', 'itin']
    },
    preferredPayoutSchedule: {
      type: String,
      enum: ['daily', 'weekly', 'biweekly', 'monthly'],
      default: 'weekly'
    },
    commissionRate: { type: Number, default: 25 }, // percentage
    customCommissionRate: Number, // override for special arrangements
    bankAccountLast4: String,
    w9Submitted: { type: Boolean, default: false },
    w9SubmittedAt: Date
  },
  
  // Training & Certification
  training: {
    onboardingCompleted: { type: Boolean, default: false },
    onboardingCompletedAt: Date,
    trainingModules: [{
      moduleId: String,
      title: String,
      completedAt: Date,
      score: Number,
      attempts: Number
    }],
    certificationExams: [{
      examId: String,
      attemptedAt: Date,
      score: Number,
      passed: Boolean,
      certificateUrl: String
    }],
    continuingEducation: [{
      courseId: String,
      courseName: String,
      provider: String,
      completedAt: Date,
      credits: Number,
      certificateUrl: String
    }]
  },
  
  // Achievements & Gamification
  achievements: [{
    achievementId: String,
    name: String,
    description: String,
    icon: String,
    earnedAt: Date,
    category: {
      type: String,
      enum: ['client', 'revenue', 'quality', 'education', 'community']
    }
  }],
  
  // Referral System
  referral: {
    referralCode: { type: String, unique: true, sparse: true },
    referredBy: { type: Schema.Types.ObjectId, ref: 'ProfessionalProfile' },
    referrals: [{
      referredUserId: { type: Schema.Types.ObjectId, ref: 'User' },
      referredAt: Date,
      status: {
        type: String,
        enum: ['pending', 'active', 'inactive']
      },
      commissionEarned: { type: Number, default: 0 }
    }],
    totalReferralEarnings: { type: Number, default: 0 }
  },
  
  // Public Profile Settings
  publicProfile: {
    isPublic: { type: Boolean, default: true },
    slug: { type: String, unique: true, sparse: true },
    seoTitle: String,
    seoDescription: String,
    showRating: { type: Boolean, default: true },
    showReviews: { type: Boolean, default: true },
    showCaseStudies: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    featuredUntil: Date
  },
  
  // Marketing & Lead Generation
  marketing: {
    leadMagnet: {
      enabled: { type: Boolean, default: false },
      title: String,
      description: String,
      fileUrl: String,
      emailCapture: { type: Boolean, default: true }
    },
    testimonials: [{
      clientName: String,
      clientTitle: String,
      content: String,
      rating: Number,
      date: Date,
      verified: { type: Boolean, default: false }
    }],
    caseStudies: [{
      title: String,
      description: String,
      challenge: String,
      solution: String,
      results: String,
      clientIndustry: String,
      publishedAt: Date
    }]
  },
  
  // Compliance & Risk Management
  compliance: {
    backgroundCheckCompleted: { type: Boolean, default: false },
    backgroundCheckDate: Date,
    insuranceProvider: String,
    insurancePolicyNumber: String,
    insuranceExpiryDate: Date,
    malpracticeInsurance: { type: Boolean, default: false },
    bondAmount: Number,
    complianceNotes: [{
      note: String,
      addedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      addedAt: Date
    }]
  },
  
  // Status & Activity
  status: {
    isActive: { type: Boolean, default: true },
    isPaused: { type: Boolean, default: false },
    pausedReason: String,
    pausedUntil: Date,
    deactivatedAt: Date,
    deactivatedReason: String,
    lastActive: Date,
    lastLeadReceived: Date,
    lastClientOnboarded: Date
  }
}, {
  timestamps: true
});

// Indexes
ProfessionalProfileSchema.index({ 'metrics.level': 1, 'metrics.rating': -1 });
ProfessionalProfileSchema.index({ 'services.specializations': 1 });
ProfessionalProfileSchema.index({ 'contact.city': 1, 'contact.state': 1 });

// Generate referral code
ProfessionalProfileSchema.methods.generateReferralCode = function() {
  const baseCode = `${this.professionalInfo.firstName.substring(0, 2)}${this.professionalInfo.lastName.substring(0, 2)}`.toUpperCase();
  const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  this.referral.referralCode = `${baseCode}${randomSuffix}`;
  return this.referral.referralCode;
};

// Generate slug for public profile
ProfessionalProfileSchema.methods.generateSlug = function() {
  const baseSlug = `${this.professionalInfo.firstName}-${this.professionalInfo.lastName}`.toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  const randomSuffix = crypto.randomBytes(2).toString('hex');
  this.publicProfile.slug = `${baseSlug}-${randomSuffix}`;
  return this.publicProfile.slug;
};

// Calculate professional level based on metrics
ProfessionalProfileSchema.methods.calculateLevel = function() {
  const { totalClients, clientSatisfaction, totalRevenue } = this.metrics;
  
  if (totalRevenue >= 100000 && clientSatisfaction >= 95 && totalClients >= 100) {
    return 'platinum';
  } else if (totalRevenue >= 50000 && clientSatisfaction >= 90 && totalClients >= 50) {
    return 'gold';
  } else if (totalRevenue >= 20000 && clientSatisfaction >= 85 && totalClients >= 25) {
    return 'silver';
  }
  return 'bronze';
};

// Update metrics with optimized aggregation
ProfessionalProfileSchema.methods.updateMetrics = async function() {
  try {
    // Import models to avoid circular dependencies
    const { default: ClientRelationship } = await import('./ClientRelationship.js');
    const { default: Commission } = await import('./Commission.js');
    
    // Single aggregation for client metrics
    const clientMetrics = await ClientRelationship.aggregate([
      { $match: { professionalId: this._id } },
      {
        $facet: {
          counts: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 }
              }
            }
          ],
          satisfaction: [
            {
              $match: { 'satisfaction.rating': { $exists: true, $ne: null } }
            },
            {
              $group: {
                _id: null,
                avgSatisfaction: { $avg: '$satisfaction.rating' },
                totalReviews: { $sum: 1 }
              }
            }
          ],
          responseTime: [
            {
              $match: { 'metrics.responseTime': { $exists: true, $ne: null } }
            },
            {
              $group: {
                _id: null,
                avgResponseTime: { $avg: '$metrics.responseTime' }
              }
            }
          ],
          documents: [
            { $unwind: '$services' },
            { $match: { 'services.status': 'completed' } },
            { $count: 'total' }
          ]
        }
      }
    ]);
    
    // Commission metrics
    const [commissionData] = await Commission.aggregate([
      { $match: { professionalId: this._id, status: 'paid' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$financial.netAmount' }
        }
      }
    ]);
    
    // Process client counts
    const statusCounts = clientMetrics[0].counts.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {});
    
    // Update metrics efficiently
    Object.assign(this.metrics, {
      totalClients: Object.values(statusCounts).reduce((sum, count) => sum + count, 0),
      activeClients: statusCounts.active || 0,
      completedClients: statusCounts.completed || 0,
      totalRevenue: commissionData?.totalRevenue || 0,
      documentsGenerated: clientMetrics[0].documents[0]?.total || 0,
      contractsDeployed: clientMetrics[0].documents[0]?.total || 0
    });
    
    // Update satisfaction metrics
    const satisfaction = clientMetrics[0].satisfaction[0];
    if (satisfaction) {
      this.metrics.clientSatisfaction = Math.round((satisfaction.avgSatisfaction / 5) * 100);
      this.metrics.rating = satisfaction.avgSatisfaction;
      this.metrics.reviewCount = satisfaction.totalReviews;
    }
    
    // Update response time
    const responseTime = clientMetrics[0].responseTime[0];
    if (responseTime) {
      this.metrics.averageResponseTime = Math.round(responseTime.avgResponseTime);
    }
    
    // Recalculate level and save
    this.metrics.level = this.calculateLevel();
    this.status.lastActive = new Date();
    
    await this.save();
    return this.metrics;
    
  } catch (error) {
    console.error('Failed to update metrics:', error.message);
    // Graceful fallback
    this.metrics.level = this.calculateLevel();
    this.status.lastActive = new Date();
    await this.save();
    return this.metrics;
  }
};

// Check if professional can accept new leads
ProfessionalProfileSchema.methods.canAcceptLeads = function() {
  if (!this.status.isActive || this.status.isPaused) return false;
  if (!this.businessSettings.acceptsLeads) return false;
  if (this.metrics.activeClients >= this.businessSettings.maxActiveClients) return false;
  
  // Check if paused period has expired
  if (this.status.pausedUntil && this.status.pausedUntil > new Date()) {
    return false;
  }
  
  return true;
};

// Static method to find professionals for lead matching
ProfessionalProfileSchema.statics.findForLeadMatching = async function(criteria) {
  const {
    specialization,
    city,
    state,
    radius = 50,
    language,
    minRating = 0,
    maxClients = 100
  } = criteria;
  
  const query = {
    'status.isActive': true,
    'status.isPaused': false,
    'businessSettings.acceptsLeads': true,
    'metrics.activeClients': { $lt: maxClients }
  };
  
  if (specialization) {
    query['services.specializations'] = specialization;
  }
  
  if (state) {
    query['contact.state'] = state;
  }
  
  if (city && radius) {
    // This would need geospatial indexing for proper implementation
    query['contact.city'] = city;
  }
  
  if (language) {
    query['services.languages'] = language;
  }
  
  if (minRating) {
    query['metrics.rating'] = { $gte: minRating };
  }
  
  return this.find(query)
    .sort({ 'metrics.rating': -1, 'metrics.level': -1 })
    .limit(10);
};

const ProfessionalProfile = mongoose.model('ProfessionalProfile', ProfessionalProfileSchema);
export default ProfessionalProfile;