import mongoose from 'mongoose';
import { AUTH_TYPES, CAPABILITIES, HEIR_API_SCOPES } from '../types/pluginManifest.js';

/**
 * PluginVersion Model
 * Represents a specific version of a plugin with its full manifest
 */
const pluginVersionSchema = new mongoose.Schema({
  // Reference to parent plugin
  plugin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Plugin',
    required: true,
    index: true
  },
  
  // Semantic version string
  version: {
    type: String,
    required: true,
    match: /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/
  },
  
  // Parsed version components for comparison
  versionParts: {
    major: { type: Number, required: true },
    minor: { type: Number, required: true },
    patch: { type: Number, required: true },
    prerelease: { type: String }
  },
  
  // Changelog/release notes for this version
  changelog: {
    type: String,
    maxlength: 5000
  },
  
  // Data capabilities this version provides
  capabilities: [{
    type: String,
    enum: Object.values(CAPABILITIES)
  }],
  
  // HEIR API scopes needed by this version
  heirScopes: [{
    type: String,
    enum: Object.values(HEIR_API_SCOPES)
  }],
  
  // Connector configuration (for integration plugins)
  connector: {
    // Authentication type
    authType: {
      type: String,
      enum: Object.values(AUTH_TYPES),
      required: true
    },
    
    // Provider identifier (used for adapter lookup)
    provider: {
      type: String,
      required: true
    },
    
    // OAuth configuration
    oauth: {
      authorizationUrl: { type: String },
      tokenUrl: { type: String },
      revokeUrl: { type: String },
      scopes: [{ type: String }],
      pkce: { type: Boolean, default: false },
      // Some providers need custom parameters
      additionalParams: {
        type: Map,
        of: String
      }
    },
    
    // API Key configuration (for API_KEY auth type)
    apiKey: {
      headerName: { type: String },
      queryParam: { type: String }
    },
    
    // API configuration
    api: {
      baseUrl: { type: String },
      version: { type: String },
      // Rate limiting info
      rateLimit: {
        requests: { type: Number },
        windowMs: { type: Number }
      }
    },
    
    // Webhook configuration
    webhooks: {
      supported: { type: Boolean, default: false },
      verifySignature: { type: Boolean, default: true },
      signatureHeader: { type: String },
      events: [{ type: String }]
    }
  },
  
  // Feature flags for this version
  features: {
    realTimeSync: { type: Boolean, default: false },
    bulkSync: { type: Boolean, default: true },
    webhookIngestion: { type: Boolean, default: false },
    bidirectionalSync: { type: Boolean, default: false },
    incrementalSync: { type: Boolean, default: false }
  },
  
  // Requirements for this version
  requirements: {
    minHeirVersion: { type: String },
    tierRequired: { type: String },
    // Required environment variables (names only, not values)
    envVars: [{ type: String }]
  },
  
  // Distribution configuration
  distribution: {
    // For bundled plugins, this points to the server-side adapter
    adapterPath: { type: String },
    // For remote plugins (Phase 3), URL to fetch the element
    remoteUrl: { type: String },
    // Integrity hash for remote code
    integrityHash: { type: String }
  },
  
  // Publication status for this version
  status: {
    type: String,
    enum: ['draft', 'review', 'published', 'deprecated', 'yanked'],
    default: 'draft',
    index: true
  },
  
  // Review/approval info
  review: {
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String }
  },
  
  // Timestamps
  publishedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Compound index for version lookup
pluginVersionSchema.index({ plugin: 1, version: 1 }, { unique: true });
pluginVersionSchema.index({ plugin: 1, status: 1, 'versionParts.major': -1, 'versionParts.minor': -1, 'versionParts.patch': -1 });

// Pre-save: Parse version parts
pluginVersionSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Parse version into parts
  const match = this.version.match(/^(\d+)\.(\d+)\.(\d+)(-(.+))?$/);
  if (match) {
    this.versionParts = {
      major: parseInt(match[1], 10),
      minor: parseInt(match[2], 10),
      patch: parseInt(match[3], 10),
      prerelease: match[5] || null
    };
  }
  
  next();
});

// Static: Get latest published version for a plugin
pluginVersionSchema.statics.getLatest = function(pluginId) {
  return this.findOne({
    plugin: pluginId,
    status: 'published'
  }).sort({
    'versionParts.major': -1,
    'versionParts.minor': -1,
    'versionParts.patch': -1
  });
};

// Static: Get all versions for a plugin
pluginVersionSchema.statics.getVersionHistory = function(pluginId, options = {}) {
  const { includeUnpublished = false, limit = 20 } = options;
  
  const query = { plugin: pluginId };
  if (!includeUnpublished) {
    query.status = { $in: ['published', 'deprecated'] };
  }
  
  return this.find(query)
    .sort({ 'versionParts.major': -1, 'versionParts.minor': -1, 'versionParts.patch': -1 })
    .limit(limit);
};

// Instance: Check if version satisfies a requirement
pluginVersionSchema.methods.satisfiesVersion = function(requiredVersion) {
  const required = requiredVersion.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!required) return true;
  
  const reqMajor = parseInt(required[1], 10);
  const reqMinor = parseInt(required[2], 10);
  const reqPatch = parseInt(required[3], 10);
  
  if (this.versionParts.major > reqMajor) return true;
  if (this.versionParts.major < reqMajor) return false;
  if (this.versionParts.minor > reqMinor) return true;
  if (this.versionParts.minor < reqMinor) return false;
  return this.versionParts.patch >= reqPatch;
};

const PluginVersion = mongoose.model('PluginVersion', pluginVersionSchema);

export default PluginVersion;
