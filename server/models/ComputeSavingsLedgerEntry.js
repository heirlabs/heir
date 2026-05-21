import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * Append-only ledger of all financial and compute events for a Compute Savings Plan.
 * Every state-mutating operation must produce a ledger entry with an idempotencyKey.
 *
 * Entry types:
 *  - contribution            : stablecoin deposit into estate vault
 *  - withdrawal_prepared     : withdrawal tx prepared (not yet on-chain)
 *  - withdrawal_settled      : withdrawal confirmed on-chain
 *  - shroud_cu_purchase      : stablecoin -> Shroud Credit Units conversion
 *  - shroud_compute_usage    : Shroud inference usage charged against CU balance
 *  - shroud_cu_refund        : Shroud refund to plan
 *  - reconciliation          : automated chain/Shroud reconciliation snapshot
 *  - fee                     : protocol/operational fee
 *  - adjustment              : admin/manual correction (must include reason)
 */

const counterpartySchema = new Schema(
  {
    kind: {
      type: String,
      enum: ['parent_wallet', 'estate_vault', 'beneficiary_wallet', 'shroud_account', 'external'],
      required: true
    },
    address: { type: String, lowercase: true, default: null },
    label: { type: String, default: null },
    accountReference: { type: String, default: null }
  },
  { _id: false }
);

const shroudUsageSchema = new Schema(
  {
    requestId: { type: String, default: null, index: true },
    model: { type: String, default: null },
    cuCharged: { type: Number, default: 0 },
    promptTokens: { type: Number, default: 0 },
    completionTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    teeAttestationHash: { type: String, default: null },
    selectiveDisclosureFields: [{ type: String }]
  },
  { _id: false }
);

const approvalSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, default: 'guardian' },
    approvedAt: { type: Date, default: Date.now },
    note: { type: String, default: null }
  },
  { _id: false }
);

const computeSavingsLedgerEntrySchema = new Schema(
  {
    planId: {
      type: Schema.Types.ObjectId,
      ref: 'ComputeSavingsPlan',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: [
        'contribution',
        'withdrawal_prepared',
        'withdrawal_settled',
        'shroud_cu_purchase',
        'shroud_compute_usage',
        'shroud_cu_refund',
        'reconciliation',
        'fee',
        'adjustment'
      ],
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['pending', 'settled', 'failed', 'reversed'],
      default: 'settled',
      index: true
    },
    idempotencyKey: {
      type: String,
      required: true
    },
    asset: {
      symbol: { type: String, default: null },
      address: { type: String, lowercase: true, default: null },
      decimals: { type: Number, default: 6 }
    },
    network: { type: String, default: null },
    amountRaw: { type: String, default: '0' },
    amountUsd: { type: Number, default: 0 },
    direction: {
      type: String,
      enum: ['credit', 'debit', 'neutral'],
      required: true
    },
    txHash: { type: String, default: null, index: true },
    blockNumber: { type: Number, default: null },
    confirmations: { type: Number, default: 0 },
    counterparty: { type: counterpartySchema, default: null },
    shroudUsage: { type: shroudUsageSchema, default: null },
    description: { type: String, default: null, maxlength: 1000 },
    createdBy: {
      userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      kind: {
        type: String,
        enum: ['user', 'system', 'webhook', 'admin'],
        default: 'user'
      }
    },
    approvals: { type: [approvalSchema], default: [] },
    settledAt: { type: Date, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

computeSavingsLedgerEntrySchema.index(
  { planId: 1, idempotencyKey: 1 },
  { unique: true }
);
computeSavingsLedgerEntrySchema.index({ planId: 1, createdAt: -1 });
computeSavingsLedgerEntrySchema.index({ planId: 1, type: 1, createdAt: -1 });
computeSavingsLedgerEntrySchema.index(
  { planId: 1, txHash: 1 },
  { sparse: true }
);

const ComputeSavingsLedgerEntry =
  mongoose.models.ComputeSavingsLedgerEntry ||
  mongoose.model('ComputeSavingsLedgerEntry', computeSavingsLedgerEntrySchema);

export default ComputeSavingsLedgerEntry;
