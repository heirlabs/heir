import mongoose from 'mongoose';

/**
 * SwarmConfiguration Schema
 * Stores user-created custom swarm configurations for embedding
 */
const SwarmConfigurationSchema = new mongoose.Schema({
  // Unique identifier
  id: {
    type: String,
    unique: true,
    required: true,
    default: () => `swarm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  },

  // Owner information
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Basic configuration
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },

  description: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ''
  },

  // Status and visibility
  status: {
    type: String,
    enum: ['draft', 'active', 'archived'],
    default: 'draft',
    index: true
  },

  isPublic: {
    type: Boolean,
    default: false
  },

  // Selected agents
  selectedAgents: [{
    id: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    role: String,
    office: String,
    color: String,
    customBio: String, // Optional custom bio for this swarm
    enabled: {
      type: Boolean,
      default: true
    }
  }],

  // Lead agent configuration
  leadAgent: {
    id: String,
    name: String,
    role: String,
    customGreeting: String // Custom greeting for lead agent
  },

  // Layout configuration
  layout: {
    type: {
      type: String,
      enum: ['grid', 'circle', 'hierarchy', 'compact'],
      default: 'grid'
    },
    columns: {
      type: Number,
      min: 2,
      max: 6,
      default: 4
    },
    theme: {
      type: String,
      enum: ['professional', 'modern', 'minimal', 'classic'],
      default: 'professional'
    },
    showAnimation: {
      type: Boolean,
      default: true
    },
    showAgentBios: {
      type: Boolean,
      default: true
    },
    compactMode: {
      type: Boolean,
      default: false
    }
  },

  // Branding configuration
  branding: {
    firmName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ''
    },
    logo: {
      type: String, // Base64 encoded image or URL
      default: null
    },
    primaryColor: {
      type: String,
      match: /^#[0-9a-fA-F]{6}$/,
      default: '#6366f1'
    },
    accentColor: {
      type: String,
      match: /^#[0-9a-fA-F]{6}$/,
      default: '#8b5cf6'
    },
    welcomeMessage: {
      type: String,
      trim: true,
      maxlength: 500,
      default: 'Welcome to our AI advisory team. How can we assist you today?'
    },
    disclaimer: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: 'Our AI advisors provide educational guidance only. Always consult licensed professionals.'
    },
    hideHeader: {
      type: Boolean,
      default: false
    },
    hideFooter: {
      type: Boolean,
      default: false
    },
    showContactInfo: {
      type: Boolean,
      default: false
    },
    contactInfo: {
      phone: String,
      email: String,
      website: String,
      address: String
    }
  },

  // Interaction settings
  settings: {
    allowDelegation: {
      type: Boolean,
      default: true
    },
    sessionPersistence: {
      type: Boolean,
      default: true
    },
    analyticsEnabled: {
      type: Boolean,
      default: true
    },
    requireConsent: {
      type: Boolean,
      default: true
    },
    autoEndSession: {
      type: Number, // Minutes of inactivity
      default: 30,
      min: 5,
      max: 180
    },
    allowFileUpload: {
      type: Boolean,
      default: false
    },
    maxSessionDuration: {
      type: Number, // Minutes
      default: 60,
      min: 10,
      max: 240
    }
  },

  // Embedding configuration
  embedConfig: {
    allowedDomains: [{
      domain: String,
      verified: {
        type: Boolean,
        default: false
      },
      verifiedAt: Date
    }],
    showBranding: {
      type: Boolean,
      default: true
    },
    customCSS: {
      type: String,
      maxlength: 10000,
      default: ''
    },
    webhookUrl: String, // For consultation completion callbacks
    webhookSecret: String
  },

  // Usage statistics
  stats: {
    totalEmbeds: {
      type: Number,
      default: 0
    },
    totalSessions: {
      type: Number,
      default: 0
    },
    totalMessages: {
      type: Number,
      default: 0
    },
    lastUsed: Date,
    avgSessionDuration: {
      type: Number,
      default: 0
    },
    conversionRate: {
      type: Number,
      default: 0
    }
  },

  // Template information (if created from template)
  templateId: String,
  templateVersion: String,

  // Versioning
  version: {
    type: Number,
    default: 1
  },
  
  previousVersions: [{
    version: Number,
    config: mongoose.Schema.Types.Mixed,
    createdAt: Date,
    reason: String
  }],

  // Metadata
  tags: [{
    type: String,
    trim: true
  }],
  
  category: {
    type: String,
    enum: ['estate-planning', 'tax-advisory', 'business-law', 'family-law', 'general', 'custom'],
    default: 'custom'
  },

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  },

  lastDeployed: Date,
  
  archivedAt: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
SwarmConfigurationSchema.index({ userId: 1, status: 1 });
SwarmConfigurationSchema.index({ 'embedConfig.allowedDomains.domain': 1 });
SwarmConfigurationSchema.index({ category: 1, isPublic: 1 });
SwarmConfigurationSchema.index({ createdAt: -1 });

// Virtual for embed URL
SwarmConfigurationSchema.virtual('embedUrl').get(function() {
  const baseUrl = process.env.API_URL || 'https://api.heir.es';
  return `${baseUrl}/api/embed/swarm/${this.id}`;
});

// Virtual for agent count
SwarmConfigurationSchema.virtual('agentCount').get(function() {
  return this.selectedAgents?.length || 0;
});

// Pre-save middleware
SwarmConfigurationSchema.pre('save', function() {
  this.updatedAt = new Date();
  
  // Validate that lead agent is in selected agents
  if (this.leadAgent?.id) {
    const hasLeadAgent = this.selectedAgents.some(agent => agent.id === this.leadAgent.id);
    if (!hasLeadAgent) {
      this.leadAgent = null;
    }
  }
  
  // Auto-generate name if not provided
  if (!this.name || this.name.trim() === '') {
    this.name = `Custom Swarm - ${new Date().toLocaleDateString()}`;
  }
});

// Instance methods
SwarmConfigurationSchema.methods.deploy = function() {
  this.status = 'active';
  this.lastDeployed = new Date();
  return this.save();
};

SwarmConfigurationSchema.methods.archive = function() {
  this.status = 'archived';
  this.archivedAt = new Date();
  return this.save();
};

SwarmConfigurationSchema.methods.createVersion = function(reason = 'Manual save') {
  this.createVersionSnapshot(reason);
  return this.save();
};

/**
 * In-memory only version snapshot -- mutates the document without saving.
 * Use this when the caller will call save() afterward to avoid double-saves.
 */
SwarmConfigurationSchema.methods.createVersionSnapshot = function(reason = 'Manual save') {
  const previousVersion = {
    version: this.version,
    config: this.toObject(),
    createdAt: new Date(),
    reason
  };

  this.previousVersions.push(previousVersion);
  this.version += 1;

  if (this.previousVersions.length > 10) {
    this.previousVersions = this.previousVersions.slice(-10);
  }
};

SwarmConfigurationSchema.methods.addDomain = function(domain) {
  const existingDomain = this.embedConfig.allowedDomains.find(d => d.domain === domain);
  if (!existingDomain) {
    this.embedConfig.allowedDomains.push({ domain });
  }
  return this.save();
};

SwarmConfigurationSchema.methods.verifyDomain = function(domain) {
  const domainEntry = this.embedConfig.allowedDomains.find(d => d.domain === domain);
  if (domainEntry) {
    domainEntry.verified = true;
    domainEntry.verifiedAt = new Date();
  }
  return this.save();
};

SwarmConfigurationSchema.methods.updateStats = function(sessionStats) {
  this.stats.totalSessions += 1;
  this.stats.totalMessages += sessionStats.messageCount || 0;
  this.stats.lastUsed = new Date();
  
  // Update average session duration
  const currentAvg = this.stats.avgSessionDuration;
  const sessionCount = this.stats.totalSessions;
  this.stats.avgSessionDuration = ((currentAvg * (sessionCount - 1)) + (sessionStats.duration || 0)) / sessionCount;
  
  return this.save();
};

// Static methods
SwarmConfigurationSchema.statics.findByUser = function(userId, status = null) {
  const query = { userId };
  if (status) {
    query.status = status;
  }
  return this.find(query).sort({ updatedAt: -1 });
};

SwarmConfigurationSchema.statics.findPublicTemplates = function(category = null) {
  const query = { isPublic: true, status: 'active' };
  if (category) {
    query.category = category;
  }
  return this.find(query).sort({ 'stats.totalSessions': -1 });
};

SwarmConfigurationSchema.statics.getUsageStats = function(userId) {
  return this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalConfigs: { $sum: 1 },
        activeConfigs: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        totalSessions: { $sum: '$stats.totalSessions' },
        totalMessages: { $sum: '$stats.totalMessages' },
        avgSessionDuration: { $avg: '$stats.avgSessionDuration' }
      }
    }
  ]);
};

// Validation
SwarmConfigurationSchema.path('selectedAgents').validate(function(agents) {
  return agents && agents.length > 0;
}, 'At least one agent must be selected');

SwarmConfigurationSchema.path('branding.primaryColor').validate(function(color) {
  return /^#[0-9a-fA-F]{6}$/.test(color);
}, 'Primary color must be a valid hex color');

SwarmConfigurationSchema.path('branding.accentColor').validate(function(color) {
  return /^#[0-9a-fA-F]{6}$/.test(color);
}, 'Accent color must be a valid hex color');

const SwarmConfiguration = mongoose.model('SwarmConfiguration', SwarmConfigurationSchema);

export default SwarmConfiguration;