import mongoose from 'mongoose';

// Embedded sub-schema for `resource`. The earlier inline `{ type: String, id: String }`
// declaration was misinterpreted by Mongoose as `resource: String` (with `id` being a
// stray field), which silently failed every audit write that passed an object. Use an
// explicit Schema so both fields are persisted correctly.
const resourceSchema = new mongoose.Schema(
  {
    type: { type: String },
    id: { type: String }
  },
  { _id: false }
);

const auditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    index: true
  },
  actor: {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    email: String,
    ipAddress: String,
    userAgent: String
  },
  resource: { type: resourceSchema, default: () => ({}) },
  details: {
    type: mongoose.Schema.Types.Mixed
  },
  status: {
    type: String,
    enum: ['success', 'failure', 'warning'],
    default: 'success'
  },
  metadata: {
    type: Map,
    of: String
  }
}, {
  timestamps: true
});

// Indexes for efficient querying/filtering.
auditLogSchema.index({ 'actor.userId': 1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ 'resource.type': 1, 'resource.id': 1, createdAt: -1 });

// Retention: now that audit writes actually persist (the schema bug above used to
// silently drop them), the collection will grow unbounded without pruning. Default
// to 365 days; operators with stricter compliance regimes can override. Set to 0
// to disable automatic deletion entirely.
const retentionDays = Number(process.env.AUDIT_LOG_RETENTION_DAYS);
const ttlSeconds = Number.isFinite(retentionDays) && retentionDays > 0
  ? Math.floor(retentionDays * 24 * 60 * 60)
  : Number.isFinite(retentionDays) && retentionDays === 0
    ? null
    : 365 * 24 * 60 * 60;
if (ttlSeconds) {
  auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: ttlSeconds });
} else {
  auditLogSchema.index({ createdAt: -1 });
}

/**
 * Backwards-compatible static used by older call sites that pass an
 * `entityType`/`entityId`-shaped payload (integrations, plugins, integrationAudit).
 * Translates to the canonical `resource.{type,id}` schema, normalises the actor
 * (older callers pass `ip`, newer pass `ipAddress`), and never throws so audit
 * logging cannot block the host operation.
 */
auditLogSchema.statics.log = async function logCompat(input = {}) {
  try {
    const actor = input.actor || {};
    const resource = input.resource && input.resource.type
      ? input.resource
      : {
          type: input.entityType || input.resourceType,
          id: (input.entityId || input.resourceId || '').toString()
        };
    const doc = {
      action: input.action,
      actor: {
        userId: actor.userId || actor._id,
        email: actor.email,
        ipAddress: actor.ipAddress || actor.ip,
        userAgent: actor.userAgent
      },
      resource,
      details: input.details,
      status: input.status || 'success',
      metadata: input.metadata
    };
    return await this.create(doc);
  } catch (err) {
    // Audit must never break the host request.
    // eslint-disable-next-line no-console
    console.error('AuditLog.log failed:', err.message);
    return null;
  }
};

export default mongoose.model('AuditLog', auditLogSchema);
