import mongoose from 'mongoose';

const { Schema, Types } = mongoose;

/**
 * Subscription Model
 * Tracks user subscription plans and usage limits for the Developer API
 */
const SubscriptionSchema = new Schema({
  user: {
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  
  // Stripe integration
  stripeCustomerId: {
    type: String,
    sparse: true,
    index: true
  },
  stripeSubscriptionId: {
    type: String,
    sparse: true
  },
  stripePriceId: {
    type: String
  },
  
  // Plan details
  plan: {
    type: String,
    enum: ['free', 'developer', 'partner', 'enterprise', 'advisor_free', 'advisor_pro'],
    default: 'free',
    index: true
  },
  status: {
    type: String,
    enum: ['active', 'past_due', 'canceled', 'trialing', 'paused'],
    default: 'active'
  },
  
  // Billing cycle
  currentPeriodStart: {
    type: Date
  },
  currentPeriodEnd: {
    type: Date
  },
  cancelAtPeriodEnd: {
    type: Boolean,
    default: false
  },
  trialEnd: {
    type: Date
  },
  
  // Plan limits (can be customized for enterprise)
  limits: {
    requestsPerMonth: {
      type: Number,
      default: 3000 // Free tier
    },
    requestsPerDay: {
      type: Number,
      default: 100 // Free tier
    },
    apiKeys: {
      type: Number,
      default: 1
    },
    webhooks: {
      type: Number,
      default: 0
    },
    embed: {
      type: Boolean,
      default: false
    },
    prioritySupport: {
      type: Boolean,
      default: false
    },
    customBranding: {
      type: Boolean,
      default: false
    },
    // Advisor-specific limits
    clientInvites: {
      type: Number,
      default: 0 // Number of clients advisor can invite per month
    },
    leadsViewable: {
      type: Number,
      default: 0 // Number of lead contact details viewable per month
    },
    featuredListing: {
      type: Boolean,
      default: false // Priority placement in advisor directory
    },
    whiteLabelPdf: {
      type: Boolean,
      default: false // Custom branding on exported PDFs
    },
    clientCrm: {
      type: Boolean,
      default: false // Access to client management tools
    },
    analyticsAccess: {
      type: Boolean,
      default: false // Access to profile analytics
    }
  },
  
  // Usage tracking
  usage: {
    currentMonth: {
      type: Number,
      default: 0
    },
    currentDay: {
      type: Number,
      default: 0
    },
    lastReset: {
      type: Date,
      default: Date.now
    },
    lastDayReset: {
      type: Date,
      default: Date.now
    },
    // Advisor-specific usage tracking
    clientInvitesUsed: {
      type: Number,
      default: 0
    },
    leadsViewed: {
      type: Number,
      default: 0
    }
  },
  
  // Payment method info (cached from Stripe)
  paymentMethod: {
    brand: String,
    last4: String,
    expMonth: Number,
    expYear: Number
  },
  
  // Custom enterprise settings
  enterprise: {
    companyName: String,
    contactEmail: String,
    customLimits: Boolean,
    dedicatedSupport: Boolean,
    slaLevel: String
  },
  
  // Metadata
  metadata: {
    type: Map,
    of: Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Plan limits configuration
const PLAN_LIMITS = {
  free: {
    requestsPerMonth: 3000,
    requestsPerDay: 100,
    apiKeys: 1,
    webhooks: 0,
    embed: false,
    prioritySupport: false,
    customBranding: false,
    clientInvites: 0,
    leadsViewable: 0,
    featuredListing: false,
    whiteLabelPdf: false,
    clientCrm: false,
    analyticsAccess: false
  },
  developer: {
    requestsPerMonth: 10000,
    requestsPerDay: 500,
    apiKeys: 5,
    webhooks: 5,
    embed: false,
    prioritySupport: false,
    customBranding: false,
    clientInvites: 0,
    leadsViewable: 0,
    featuredListing: false,
    whiteLabelPdf: false,
    clientCrm: false,
    analyticsAccess: false
  },
  partner: {
    requestsPerMonth: 100000,
    requestsPerDay: 5000,
    apiKeys: -1, // Unlimited
    webhooks: -1,
    embed: true,
    prioritySupport: true,
    customBranding: true,
    clientInvites: 0,
    leadsViewable: 0,
    featuredListing: false,
    whiteLabelPdf: false,
    clientCrm: false,
    analyticsAccess: false
  },
  enterprise: {
    requestsPerMonth: -1, // Unlimited
    requestsPerDay: -1,
    apiKeys: -1,
    webhooks: -1,
    embed: true,
    prioritySupport: true,
    customBranding: true,
    clientInvites: -1,
    leadsViewable: -1,
    featuredListing: true,
    whiteLabelPdf: true,
    clientCrm: true,
    analyticsAccess: true
  },
  // Advisor-specific plans
  advisor_free: {
    requestsPerMonth: 1000,
    requestsPerDay: 50,
    apiKeys: 0,
    webhooks: 0,
    embed: false,
    prioritySupport: false,
    customBranding: false,
    clientInvites: 3, // 3 client invites per month
    leadsViewable: 5, // Can view 5 lead contact details per month
    featuredListing: false,
    whiteLabelPdf: false,
    clientCrm: false,
    analyticsAccess: false // Basic profile only
  },
  advisor_pro: {
    requestsPerMonth: 10000,
    requestsPerDay: 500,
    apiKeys: 1,
    webhooks: 2,
    embed: false,
    prioritySupport: true,
    customBranding: false,
    clientInvites: -1, // Unlimited client invites
    leadsViewable: -1, // Unlimited lead views
    featuredListing: true, // Priority in directory
    whiteLabelPdf: true, // Custom branding on PDFs
    clientCrm: true, // Full CRM access
    analyticsAccess: true // Full analytics dashboard
  }
};

// Static method to get plan limits
SubscriptionSchema.statics.getPlanLimits = function(plan) {
  return PLAN_LIMITS[plan] || PLAN_LIMITS.free;
};

// Instance method to check if within limits
SubscriptionSchema.methods.canMakeRequest = function() {
  const limits = PLAN_LIMITS[this.plan] || PLAN_LIMITS.free;
  
  // Unlimited
  if (limits.requestsPerMonth === -1) return true;
  
  // Check monthly limit
  if (this.usage.currentMonth >= limits.requestsPerMonth) {
    return false;
  }
  
  // Check daily limit
  if (limits.requestsPerDay !== -1 && this.usage.currentDay >= limits.requestsPerDay) {
    return false;
  }
  
  return true;
};

// Instance method to increment usage
SubscriptionSchema.methods.incrementUsage = async function() {
  const now = new Date();
  const lastReset = new Date(this.usage.lastReset);
  const lastDayReset = new Date(this.usage.lastDayReset);
  
  // Reset monthly counter if new month
  if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
    this.usage.currentMonth = 0;
    this.usage.clientInvitesUsed = 0; // Reset advisor invites
    this.usage.leadsViewed = 0; // Reset advisor lead views
    this.usage.lastReset = now;
  }
  
  // Reset daily counter if new day
  if (now.toDateString() !== lastDayReset.toDateString()) {
    this.usage.currentDay = 0;
    this.usage.lastDayReset = now;
  }
  
  this.usage.currentMonth += 1;
  this.usage.currentDay += 1;
  
  await this.save();
};

// Instance method to get effective limits (considering custom enterprise limits)
SubscriptionSchema.methods.getEffectiveLimits = function() {
  const baseLimits = PLAN_LIMITS[this.plan] || PLAN_LIMITS.free;
  
  // If custom limits are set (enterprise), use those
  if (this.enterprise?.customLimits) {
    return {
      ...baseLimits,
      ...this.limits
    };
  }
  
  return baseLimits;
};

// Instance method to check if advisor can invite more clients
SubscriptionSchema.methods.canInviteClient = function() {
  const limits = PLAN_LIMITS[this.plan] || PLAN_LIMITS.free;
  
  // Unlimited
  if (limits.clientInvites === -1) return true;
  
  // No invites allowed
  if (limits.clientInvites === 0) return false;
  
  return this.usage.clientInvitesUsed < limits.clientInvites;
};

// Instance method to check if advisor can view more leads
SubscriptionSchema.methods.canViewLead = function() {
  const limits = PLAN_LIMITS[this.plan] || PLAN_LIMITS.free;
  
  // Unlimited
  if (limits.leadsViewable === -1) return true;
  
  // No leads allowed
  if (limits.leadsViewable === 0) return false;
  
  return this.usage.leadsViewed < limits.leadsViewable;
};

// Instance method to increment client invite usage
SubscriptionSchema.methods.incrementClientInvite = async function() {
  this.usage.clientInvitesUsed += 1;
  await this.save();
};

// Instance method to increment lead view usage
SubscriptionSchema.methods.incrementLeadView = async function() {
  this.usage.leadsViewed += 1;
  await this.save();
};

// Check if this is an advisor plan
SubscriptionSchema.methods.isAdvisorPlan = function() {
  return this.plan === 'advisor_free' || this.plan === 'advisor_pro';
};

// Check if advisor has pro features
SubscriptionSchema.methods.hasProFeatures = function() {
  return this.plan === 'advisor_pro' || this.plan === 'enterprise';
};

// Instance method to update plan (called from Stripe webhook)
SubscriptionSchema.methods.updatePlan = async function(newPlan, stripeData = {}) {
  const oldPlan = this.plan;
  this.plan = newPlan;
  
  // Update limits based on new plan
  const newLimits = PLAN_LIMITS[newPlan] || PLAN_LIMITS.free;
  this.limits = newLimits;
  
  // Update Stripe data if provided
  if (stripeData.subscriptionId) {
    this.stripeSubscriptionId = stripeData.subscriptionId;
  }
  if (stripeData.priceId) {
    this.stripePriceId = stripeData.priceId;
  }
  if (stripeData.currentPeriodEnd) {
    this.currentPeriodEnd = new Date(stripeData.currentPeriodEnd * 1000);
  }
  if (stripeData.currentPeriodStart) {
    this.currentPeriodStart = new Date(stripeData.currentPeriodStart * 1000);
  }
  
  await this.save();
  
  return { oldPlan, newPlan };
};

// Pre-save hook to set default limits based on plan
SubscriptionSchema.pre('save', function() {
  if (this.isNew || this.isModified('plan')) {
    const limits = PLAN_LIMITS[this.plan] || PLAN_LIMITS.free;
    
    // Only update limits if not custom enterprise
    if (!this.enterprise?.customLimits) {
      this.limits = limits;
    }
  }
});

// Index for finding subscriptions that need usage reset
SubscriptionSchema.index({ 'usage.lastReset': 1 });
SubscriptionSchema.index({ 'usage.lastDayReset': 1 });

// Export plan limits for use elsewhere
export const PlanLimits = PLAN_LIMITS;

const Subscription = mongoose.model('Subscription', SubscriptionSchema);

export default Subscription;

