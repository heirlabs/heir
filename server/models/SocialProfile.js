import mongoose from 'mongoose';

const socialProfileSchema = new mongoose.Schema({
  // Link to User model
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // Public identity
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  handle: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-z0-9_]{3,30}$/, 'Handle must be 3-30 characters, alphanumeric and underscores only']
  },
  avatar: {
    type: String,
    default: null
  },
  coverImage: {
    type: String,
    default: null
  },
  bio: {
    type: String,
    maxlength: 280,
    default: ''
  },
  location: {
    type: String,
    maxlength: 100,
    default: ''
  },
  website: {
    type: String,
    maxlength: 200,
    default: ''
  },

  // Professional info (optional)
  profession: {
    type: String,
    maxlength: 100,
    default: ''
  },
  company: {
    type: String,
    maxlength: 100,
    default: ''
  },
  credentials: [{
    type: String,
    maxlength: 100
  }],

  // Privacy settings - private by default
  privacy: {
    isDiscoverable: {
      type: Boolean,
      default: false
    },
    showLocation: {
      type: Boolean,
      default: false
    },
    showProfession: {
      type: Boolean,
      default: false
    },
    allowMessages: {
      type: String,
      enum: ['everyone', 'connections', 'none'],
      default: 'connections'
    },
    allowConnectionRequests: {
      type: Boolean,
      default: true
    },
    showInAdvisorDirectory: {
      type: Boolean,
      default: false
    }
  },

  // Verification badges - synced from other systems
  badges: {
    kycVerified: {
      type: Boolean,
      default: false
    },
    emailVerified: {
      type: Boolean,
      default: false
    },
    walletVerified: {
      type: Boolean,
      default: false
    },
    advisorVerified: {
      type: Boolean,
      default: false
    },
    premiumMember: {
      type: Boolean,
      default: false
    },
    vipProvider: {
      type: Boolean,
      default: false
    },
    vipIssuedAt: {
      type: Date,
      default: null
    }
  },

  // Stats (cached for performance)
  stats: {
    connectionCount: {
      type: Number,
      default: 0
    },
    postCount: {
      type: Number,
      default: 0
    },
    helpfulVotes: {
      type: Number,
      default: 0
    }
  },

  // Interests for matching and discovery
  interests: [{
    type: String,
    enum: [
      'estate_planning',
      'crypto_assets',
      'real_estate',
      'business_succession',
      'family_trusts',
      'charitable_giving',
      'tax_planning',
      'international_planning',
      'islamic_inheritance',
      'civil_law',
      'common_law'
    ]
  }],

  // Jurisdictions user is interested in
  jurisdictions: [{
    type: String,
    maxlength: 50
  }],

  // Social links
  socialLinks: {
    twitter: String,
    linkedin: String,
    telegram: String
  },

  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  lastActiveAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
socialProfileSchema.index({ 'privacy.isDiscoverable': 1, 'badges.kycVerified': 1 });
socialProfileSchema.index({ interests: 1 });
socialProfileSchema.index({ jurisdictions: 1 });
socialProfileSchema.index({ displayName: 'text', bio: 'text' });

// Helper to find by handle
socialProfileSchema.statics.findByHandle = function(handle) {
  return this.findOne({ handle: handle.toLowerCase() });
};

// Helper to find discoverable profiles
socialProfileSchema.statics.findDiscoverable = function(filters = {}) {
  const query = {
    'privacy.isDiscoverable': true,
    'badges.kycVerified': true,
    isActive: true
  };
  
  if (filters.interests?.length) {
    query.interests = { $in: filters.interests };
  }
  if (filters.jurisdictions?.length) {
    query.jurisdictions = { $in: filters.jurisdictions };
  }
  
  return this.find(query);
};

// Method to get public profile (respects privacy settings)
socialProfileSchema.methods.toPublicProfile = function(isConnection = false) {
  const profile = {
    _id: this._id,
    userId: this.userId,
    displayName: this.displayName,
    handle: this.handle,
    avatar: this.avatar,
    coverImage: this.coverImage,
    bio: this.bio,
    badges: this.badges,
    stats: this.stats,
    interests: this.interests,
    createdAt: this.createdAt
  };

  // Add optional fields based on privacy settings
  if (this.privacy.showLocation) {
    profile.location = this.location;
  }
  if (this.privacy.showProfession) {
    profile.profession = this.profession;
    profile.company = this.company;
    profile.credentials = this.credentials;
  }
  
  // Connections can see more
  if (isConnection) {
    profile.socialLinks = this.socialLinks;
    profile.website = this.website;
    profile.jurisdictions = this.jurisdictions;
  }

  return profile;
};

export default mongoose.model('SocialProfile', socialProfileSchema);

