import mongoose from 'mongoose';

/**
 * SyncRun Model
 * Tracks individual sync execution attempts for integrations
 */
const syncRunSchema = new mongoose.Schema({
  // Connection this sync is for
  connection: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'IntegrationConnection',
    required: true,
    index: true
  },
  
  // User reference for quick queries
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Plugin slug for easy filtering
  pluginSlug: {
    type: String,
    required: true,
    index: true
  },
  
  // What triggered this sync
  trigger: {
    type: String,
    enum: ['manual', 'scheduled', 'webhook', 'api', 'system'],
    required: true
  },
  
  // Sync direction
  direction: {
    type: String,
    enum: ['import', 'export', 'bidirectional'],
    required: true
  },
  
  // Entities being synced in this run
  entities: [{
    type: String,
    enum: ['contacts', 'households', 'accounts', 'positions', 'transactions', 'notes', 'tasks', 'documents']
  }],
  
  // Sync type
  syncType: {
    type: String,
    enum: ['full', 'incremental', 'delta'],
    default: 'incremental'
  },
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'running', 'success', 'partial', 'failed', 'cancelled'],
    default: 'pending',
    index: true
  },
  
  // Timing
  startedAt: { type: Date },
  completedAt: { type: Date },
  durationMs: { type: Number },
  
  // Progress tracking
  progress: {
    currentEntity: { type: String },
    currentPage: { type: Number },
    totalPages: { type: Number },
    percentComplete: { type: Number, min: 0, max: 100 }
  },
  
  // Results per entity
  results: {
    type: Map,
    of: {
      fetched: { type: Number, default: 0 },
      created: { type: Number, default: 0 },
      updated: { type: Number, default: 0 },
      deleted: { type: Number, default: 0 },
      skipped: { type: Number, default: 0 },
      errors: { type: Number, default: 0 }
    }
  },
  
  // Summary totals
  summary: {
    totalFetched: { type: Number, default: 0 },
    totalCreated: { type: Number, default: 0 },
    totalUpdated: { type: Number, default: 0 },
    totalDeleted: { type: Number, default: 0 },
    totalSkipped: { type: Number, default: 0 },
    totalErrors: { type: Number, default: 0 }
  },
  
  // Error details
  errors: [{
    entity: { type: String },
    recordId: { type: String },
    code: { type: String },
    message: { type: String },
    details: { type: mongoose.Schema.Types.Mixed },
    occurredAt: { type: Date, default: Date.now }
  }],
  
  // Final error if sync failed
  error: {
    code: { type: String },
    message: { type: String },
    stack: { type: String }
  },
  
  // Cursors at start and end of sync (for resume/debugging)
  cursors: {
    start: { type: Map, of: String },
    end: { type: Map, of: String }
  },
  
  // Request/Response metrics
  metrics: {
    apiCalls: { type: Number, default: 0 },
    totalBytes: { type: Number, default: 0 },
    rateLimitHits: { type: Number, default: 0 },
    retries: { type: Number, default: 0 }
  },
  
  // Metadata
  metadata: {
    initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    requestId: { type: String },
    notes: { type: String }
  },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now }
});

// Indexes for common queries
syncRunSchema.index({ connection: 1, createdAt: -1 });
syncRunSchema.index({ user: 1, createdAt: -1 });
syncRunSchema.index({ pluginSlug: 1, status: 1, createdAt: -1 });
syncRunSchema.index({ status: 1, createdAt: -1 });

// TTL index - remove old sync runs after 90 days
syncRunSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

// Static: Create a new sync run
syncRunSchema.statics.startRun = async function(data) {
  const run = new this({
    connection: data.connection,
    user: data.user,
    pluginSlug: data.pluginSlug,
    trigger: data.trigger,
    direction: data.direction,
    entities: data.entities,
    syncType: data.syncType || 'incremental',
    status: 'running',
    startedAt: new Date(),
    cursors: {
      start: data.cursors || new Map()
    },
    metadata: data.metadata || {}
  });
  
  await run.save();
  return run;
};

// Static: Get recent runs for a connection
syncRunSchema.statics.getRecentRuns = function(connectionId, options = {}) {
  const { limit = 20, status = null } = options;
  
  const query = { connection: connectionId };
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Static: Get user's sync history
syncRunSchema.statics.getUserHistory = function(userId, options = {}) {
  const { limit = 50, pluginSlug = null, status = null } = options;
  
  const query = { user: userId };
  if (pluginSlug) query.pluginSlug = pluginSlug;
  if (status) query.status = status;
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Instance: Update progress
syncRunSchema.methods.updateProgress = async function(progress) {
  Object.assign(this.progress, progress);
  await this.save();
};

// Instance: Add entity results
syncRunSchema.methods.addEntityResults = async function(entity, results) {
  if (!this.results) {
    this.results = new Map();
  }
  
  this.results.set(entity, results);
  
  // Update summary
  this.summary.totalFetched += results.fetched || 0;
  this.summary.totalCreated += results.created || 0;
  this.summary.totalUpdated += results.updated || 0;
  this.summary.totalDeleted += results.deleted || 0;
  this.summary.totalSkipped += results.skipped || 0;
  this.summary.totalErrors += results.errors || 0;
  
  await this.save();
};

// Instance: Record an error
syncRunSchema.methods.addError = async function(error) {
  this.errors.push({
    entity: error.entity,
    recordId: error.recordId,
    code: error.code,
    message: error.message,
    details: error.details,
    occurredAt: new Date()
  });
  
  this.summary.totalErrors += 1;
  
  // Keep only last 100 errors
  if (this.errors.length > 100) {
    this.errors = this.errors.slice(-100);
  }
  
  await this.save();
};

// Instance: Complete the run
syncRunSchema.methods.complete = async function(status, options = {}) {
  const { error = null, cursors = null } = options;
  
  this.status = status;
  this.completedAt = new Date();
  this.durationMs = this.completedAt - this.startedAt;
  
  if (error) {
    this.error = {
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message,
      stack: error.stack
    };
  }
  
  if (cursors) {
    this.cursors.end = cursors;
  }
  
  this.progress.percentComplete = 100;
  
  await this.save();
};

// Instance: Cancel the run
syncRunSchema.methods.cancel = async function(reason = null) {
  this.status = 'cancelled';
  this.completedAt = new Date();
  this.durationMs = this.completedAt - this.startedAt;
  
  if (reason) {
    this.metadata.notes = reason;
  }
  
  await this.save();
};

// Instance: Increment metrics
syncRunSchema.methods.recordApiCall = async function(bytes = 0) {
  this.metrics.apiCalls += 1;
  this.metrics.totalBytes += bytes;
  await this.save();
};

// Instance: Record rate limit hit
syncRunSchema.methods.recordRateLimitHit = async function() {
  this.metrics.rateLimitHits += 1;
  await this.save();
};

const SyncRun = mongoose.model('SyncRun', syncRunSchema);

export default SyncRun;
