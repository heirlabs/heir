import mongoose from 'mongoose';
import { CONNECTION_STATUS, SYNC_STATUS } from '../types/pluginManifest.js';

/**
 * IntegrationConnection Model
 * Represents a user's installed plugin and connection state
 */
const integrationConnectionSchema = new mongoose.Schema({
  // User who installed this integration
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Plugin reference
  plugin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Plugin',
    required: true
  },
  
  // Plugin slug for quick lookups
  pluginSlug: {
    type: String,
    required: true,
    index: true
  },
  
  // Installed version
  installedVersion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PluginVersion',
    required: true
  },
  
  // Version string for quick access
  versionString: {
    type: String
  },
  
  // Connection status
  status: {
    type: String,
    enum: Object.values(CONNECTION_STATUS),
    default: CONNECTION_STATUS.DISCONNECTED,
    index: true
  },
  
  // Error info if status is ERROR
  error: {
    code: { type: String },
    message: { type: String },
    details: { type: mongoose.Schema.Types.Mixed },
    occurredAt: { type: Date }
  },
  
  // Reference to OAuth credential
  credential: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'OAuthCredential'
  },
  
  // Provider-specific configuration (non-sensitive)
  config: {
    // Instance URL for multi-tenant providers (e.g., Salesforce instance)
    instanceUrl: { type: String },
    // Organization/account ID on provider side
    externalOrgId: { type: String },
    // Custom configuration
    custom: { type: mongoose.Schema.Types.Mixed }
  },
  
  // Approved HEIR API scopes
  approvedHeirScopes: [{
    type: String
  }],
  
  // Approved provider scopes
  approvedProviderScopes: [{
    type: String
  }],
  
  // Sync configuration
  syncConfig: {
    // Auto-sync enabled
    autoSync: { type: Boolean, default: false },
    // Sync interval in minutes (if auto-sync enabled)
    intervalMinutes: { type: Number, default: 60 },
    // Entities to sync
    enabledEntities: [{
      type: String,
      enum: ['contacts', 'households', 'accounts', 'positions', 'transactions', 'notes', 'tasks', 'documents']
    }],
    // Direction: import (provider→HEIR), export (HEIR→provider), bidirectional
    direction: {
      type: String,
      enum: ['import', 'export', 'bidirectional'],
      default: 'import'
    }
  },
  
  // Sync state
  syncState: {
    status: {
      type: String,
      enum: Object.values(SYNC_STATUS),
      default: SYNC_STATUS.IDLE
    },
    lastSyncAt: { type: Date },
    lastSuccessfulSyncAt: { type: Date },
    lastSyncError: { type: String },
    // Cursor/pagination state for incremental sync
    cursors: {
      type: Map,
      of: String
    },
    // Sync statistics
    stats: {
      totalRecordsSynced: { type: Number, default: 0 },
      recordsCreated: { type: Number, default: 0 },
      recordsUpdated: { type: Number, default: 0 },
      recordsDeleted: { type: Number, default: 0 },
      errors: { type: Number, default: 0 }
    }
  },
  
  // Webhook configuration for this connection
  webhookConfig: {
    enabled: { type: Boolean, default: false },
    subscribedEvents: [{ type: String }],
    // Provider's webhook subscription ID (if registered)
    externalSubscriptionId: { type: String }
  },
  
  // Metadata
  metadata: {
    // User-provided label for this connection
    label: { type: String },
    // Notes
    notes: { type: String },
    // Source of installation (marketplace, api, admin)
    source: { 
      type: String,
      enum: ['marketplace', 'api', 'admin', 'migration'],
      default: 'marketplace'
    }
  },
  
  // Audit timestamps
  connectedAt: { type: Date },
  disconnectedAt: { type: Date },
  installedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Compound indexes
integrationConnectionSchema.index({ user: 1, pluginSlug: 1 }, { unique: true });
integrationConnectionSchema.index({ user: 1, status: 1 });
integrationConnectionSchema.index({ plugin: 1, status: 1 });
integrationConnectionSchema.index({ 'syncConfig.autoSync': 1, 'syncState.status': 1 });

// Pre-save hook
integrationConnectionSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Static: Get user's connections
integrationConnectionSchema.statics.getUserConnections = function(userId, options = {}) {
  const { status = null, includePlugin = true } = options;
  
  const query = { user: userId };
  if (status) {
    query.status = status;
  }
  
  let q = this.find(query);
  
  if (includePlugin) {
    q = q.populate('plugin', 'slug name shortDescription icons category');
  }
  
  return q.sort({ installedAt: -1 });
};

// Static: Get connection by user and plugin slug
integrationConnectionSchema.statics.getByUserAndSlug = function(userId, pluginSlug) {
  return this.findOne({ user: userId, pluginSlug })
    .populate('plugin')
    .populate('installedVersion');
};

// Static: Get all connections needing auto-sync
integrationConnectionSchema.statics.getDueForSync = function(thresholdMinutes = 5) {
  const cutoff = new Date(Date.now() - thresholdMinutes * 60 * 1000);
  
  return this.find({
    status: CONNECTION_STATUS.CONNECTED,
    'syncConfig.autoSync': true,
    'syncState.status': { $ne: SYNC_STATUS.SYNCING },
    $or: [
      { 'syncState.lastSyncAt': { $lt: cutoff } },
      { 'syncState.lastSyncAt': null }
    ]
  }).populate('plugin installedVersion credential');
};

// Instance: Mark as connected
integrationConnectionSchema.methods.markConnected = async function(instanceUrl = null) {
  this.status = CONNECTION_STATUS.CONNECTED;
  this.connectedAt = new Date();
  this.error = undefined;
  
  if (instanceUrl) {
    this.config.instanceUrl = instanceUrl;
  }
  
  await this.save();
};

// Instance: Mark as disconnected
integrationConnectionSchema.methods.markDisconnected = async function() {
  this.status = CONNECTION_STATUS.DISCONNECTED;
  this.disconnectedAt = new Date();
  this.credential = undefined;
  
  await this.save();
};

// Instance: Mark as error
integrationConnectionSchema.methods.markError = async function(code, message, details = null) {
  this.status = CONNECTION_STATUS.ERROR;
  this.error = {
    code,
    message,
    details,
    occurredAt: new Date()
  };
  
  await this.save();
};

// Instance: Update sync state
integrationConnectionSchema.methods.updateSyncState = async function(updates) {
  Object.assign(this.syncState, updates);
  this.syncState.lastSyncAt = new Date();
  
  if (updates.status === SYNC_STATUS.SUCCESS) {
    this.syncState.lastSuccessfulSyncAt = new Date();
    this.syncState.lastSyncError = undefined;
  }
  
  await this.save();
};

// Instance: Record sync result
integrationConnectionSchema.methods.recordSyncResult = async function(success, stats = {}, error = null) {
  this.syncState.status = success ? SYNC_STATUS.SUCCESS : SYNC_STATUS.FAILED;
  this.syncState.lastSyncAt = new Date();
  
  if (success) {
    this.syncState.lastSuccessfulSyncAt = new Date();
    this.syncState.lastSyncError = undefined;
    
    // Update stats
    if (stats.recordsCreated) this.syncState.stats.recordsCreated += stats.recordsCreated;
    if (stats.recordsUpdated) this.syncState.stats.recordsUpdated += stats.recordsUpdated;
    if (stats.recordsDeleted) this.syncState.stats.recordsDeleted += stats.recordsDeleted;
    this.syncState.stats.totalRecordsSynced = 
      this.syncState.stats.recordsCreated + 
      this.syncState.stats.recordsUpdated;
  } else {
    this.syncState.lastSyncError = error;
    this.syncState.stats.errors += 1;
  }
  
  await this.save();
};

const IntegrationConnection = mongoose.model('IntegrationConnection', integrationConnectionSchema);

export default IntegrationConnection;
