import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * Multi-guardian approval requests for sensitive plan operations.
 * Used for withdrawals over policy thresholds and high-cost compute.
 *
 * Lifecycle:
 *   pending  -> approved | rejected | expired
 * Once `approved`, the linked operation may be executed exactly once.
 */
const decisionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, default: 'guardian' },
    decision: { type: String, enum: ['approve', 'reject'], required: true },
    note: { type: String, maxlength: 500 },
    decidedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const computeSavingsApprovalSchema = new Schema(
  {
    planId: {
      type: Schema.Types.ObjectId,
      ref: 'ComputeSavingsPlan',
      required: true,
      index: true
    },
    requestedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    operation: {
      type: String,
      enum: ['withdrawal', 'high_cost_inference', 'cu_purchase', 'plan_close', 'admin_adjustment'],
      required: true,
      index: true
    },
    operationPayload: {
      type: Schema.Types.Mixed,
      required: true
    },
    operationHash: {
      type: String,
      required: true
    },
    requiredApprovals: {
      type: Number,
      required: true,
      min: 1,
      max: 10
    },
    eligibleGuardianUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    decisions: { type: [decisionSchema], default: [] },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'expired', 'consumed'],
      default: 'pending',
      index: true
    },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
    consumedLedgerEntryId: {
      type: Schema.Types.ObjectId,
      ref: 'ComputeSavingsLedgerEntry',
      default: null
    },
    metadata: { type: Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

computeSavingsApprovalSchema.index({ planId: 1, operationHash: 1, status: 1 });
computeSavingsApprovalSchema.index({ planId: 1, status: 1, createdAt: -1 });

computeSavingsApprovalSchema.methods.approveCount = function approveCount() {
  return this.decisions.filter((d) => d.decision === 'approve').length;
};

computeSavingsApprovalSchema.methods.rejectCount = function rejectCount() {
  return this.decisions.filter((d) => d.decision === 'reject').length;
};

computeSavingsApprovalSchema.methods.guardianHasDecided = function guardianHasDecided(userId) {
  return this.decisions.some(
    (d) => d.userId && d.userId.toString() === userId.toString()
  );
};

computeSavingsApprovalSchema.methods.isExpired = function isExpired() {
  return this.expiresAt && this.expiresAt.getTime() < Date.now();
};

const ComputeSavingsApproval =
  mongoose.models.ComputeSavingsApproval ||
  mongoose.model('ComputeSavingsApproval', computeSavingsApprovalSchema);

export default ComputeSavingsApproval;
