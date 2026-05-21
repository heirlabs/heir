import mongoose from 'mongoose';
import { PLUGIN_CATEGORIES, PLUGIN_STATUS, DISTRIBUTION_TYPES } from '../types/pluginManifest.js';

/**
 * Plugin Model
 * Represents a plugin/integration listing in the marketplace
 */
const pluginSchema = new mongoose.Schema({
  // Unique slug identifier (e.g., 'salesforce-crm')
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^[a-z0-9-]+$/
  },
  
  // Display name
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  
  // Short description for cards/listings
  shortDescription: {
    type: String,
    required: true,
    maxlength: 200
  },
  
  // Full description (markdown supported)
  description: {
    type: String,
    required: true,
    maxlength: 10000
  },
  
  // Category for marketplace filtering
  category: {
    type: String,
    required: true,
    enum: Object.values(PLUGIN_CATEGORIES),
    index: true
  },
  
  // Tags for search/filtering
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  
  // Vendor/Publisher information
  vendor: {
    name: { type: String, required: true },
    url: { type: String },
    support: { type: String },
    email: { type: String },
    verified: { type: Boolean, default: false }
  },
  
  // Display icons
  icons: {
    small: { type: String },   // 32x32
    medium: { type: String },  // 64x64
    large: { type: String }    // 128x128
  },
  
  // Screenshots/images for marketplace listing
  screenshots: [{
    url: { type: String },
    caption: { type: String }
  }],
  
  // Current published version reference
  currentVersion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PluginVersion'
  },
  
  // Version string for quick access
  currentVersionString: {
    type: String
  },
  
  // Publication status
  status: {
    type: String,
    enum: Object.values(PLUGIN_STATUS),
    default: PLUGIN_STATUS.DRAFT,
    index: true
  },
  
  // Distribution type
  distributionType: {
    type: String,
    enum: Object.values(DISTRIBUTION_TYPES),
    default: DISTRIBUTION_TYPES.CURATED
  },
  
  // Is this bundled with HEIR (curated first-party)?
  isBundled: {
    type: Boolean,
    default: false
  },
  
  // Is this a featured plugin in the marketplace?
  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  },
  
  // Visibility/availability
  visibility: {
    type: String,
    enum: ['public', 'beta', 'private', 'internal'],
    default: 'public'
  },
  
  // Subscription tier required (null = all tiers)
  tierRequired: {
    type: String,
    enum: ['basic', 'standard', 'premium', 'family_office', null],
    default: null
  },
  
  // Usage statistics
  stats: {
    installCount: { type: Number, default: 0 },
    activeConnections: { type: Number, default: 0 },
    rating: { type: Number, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 }
  },
  
  // Documentation links
  documentation: {
    setup: { type: String },
    api: { type: String },
    faq: { type: String }
  },
  
  // External links
  links: {
    website: { type: String },
    changelog: { type: String },
    github: { type: String }
  },
  
  // Admin notes (internal)
  adminNotes: {
    type: String
  },
  
  // Audit timestamps
  publishedAt: { type: Date },
  deprecatedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Indexes
pluginSchema.index({ name: 'text', shortDescription: 'text', tags: 'text' });
pluginSchema.index({ category: 1, status: 1 });
pluginSchema.index({ status: 1, visibility: 1 });
pluginSchema.index({ 'stats.installCount': -1 });

// Pre-save hook
pluginSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Static: Get published plugins for marketplace
pluginSchema.statics.getMarketplace = function(options = {}) {
  const { 
    category = null, 
    search = null, 
    featured = null,
    limit = 50, 
    skip = 0 
  } = options;
  
  const query = { 
    status: PLUGIN_STATUS.PUBLISHED,
    visibility: { $in: ['public', 'beta'] }
  };
  
  if (category) {
    query.category = category;
  }
  
  if (featured !== null) {
    query.isFeatured = featured;
  }
  
  let q = this.find(query)
    .select('-adminNotes')
    .sort({ isFeatured: -1, 'stats.installCount': -1, name: 1 })
    .skip(skip)
    .limit(limit);
  
  if (search) {
    q = this.find({
      ...query,
      $text: { $search: search }
    }, { score: { $meta: 'textScore' } })
      .select('-adminNotes')
      .sort({ score: { $meta: 'textScore' } })
      .skip(skip)
      .limit(limit);
  }
  
  return q;
};

// Static: Get plugin by slug with version
pluginSchema.statics.getBySlug = function(slug) {
  return this.findOne({ slug })
    .populate('currentVersion')
    .select('-adminNotes');
};

// Instance: Increment install count
pluginSchema.methods.recordInstall = async function() {
  this.stats.installCount += 1;
  await this.save();
};

// Instance: Update active connections count
pluginSchema.methods.updateActiveConnections = async function(count) {
  this.stats.activeConnections = count;
  await this.save();
};

const Plugin = mongoose.model('Plugin', pluginSchema);

export default Plugin;
