import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * EstateRef - reference to an existing HEIR estate concept
 * Estates in HEIR are either:
 *  - drafts: stored on User.vaults[].id
 *  - deployed: stored as DeployedContract documents (contractAddress + network)
 *
 * A plan must point at one (or both, when a draft has been deployed).
 */
const estateRefSchema = new Schema(
  {
    vaultId: { type: String, default: null, index: true },
    contractAddress: { type: String, lowercase: true, default: null, index: true },
    network: { type: String, default: null },
    label: { type: String, default: null }
  },
  { _id: false }
);

const beneficiarySnapshotSchema = new Schema(
  {
    familyMemberId: { type: String, default: null, index: true },
    linkedUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    relationship: { type: String, trim: true, maxlength: 80 },
    birthDate: { type: Date, default: null },
    isMinor: { type: Boolean, default: false },
    walletAddress: { type: String, lowercase: true, default: null }
  },
  { _id: false }
);

const guardianApprovalSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    email: { type: String, lowercase: true, trim: true },
    role: {
      type: String,
      enum: ['primary', 'co_guardian', 'successor'],
      default: 'co_guardian'
    },
    invitedAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date, default: null }
  },
  { _id: false }
);

const vaultConfigSchema = new Schema(
  {
    network: { type: String, default: null },
    chainId: { type: Number, default: null },
    stablecoinSymbol: { type: String, default: null },
    stablecoinAddress: { type: String, lowercase: true, default: null },
    stablecoinDecimals: { type: Number, default: 6 },
    vaultAddress: { type: String, lowercase: true, default: null },
    deploymentTxHash: { type: String, default: null },
    deployedAt: { type: Date, default: null },
    controllerAddresses: [{ type: String, lowercase: true }],
    multisigThreshold: { type: Number, default: 1 }
  },
  { _id: false }
);

const policySchema = new Schema(
  {
    minimumContributionUsd: { type: Number, default: 0 },
    maximumLifetimeContributionUsd: { type: Number, default: null },
    monthlyComputeSpendCapUsd: { type: Number, default: null },
    perRequestComputeCapUsd: { type: Number, default: null },
    maturityAge: { type: Number, default: 18, min: 0, max: 99 },
    maturityDate: { type: Date, default: null },
    earlyWithdrawalAllowed: { type: Boolean, default: false },
    earlyWithdrawalRequiresGuardians: { type: Boolean, default: true },
    guardianApprovalsRequiredForWithdrawal: { type: Number, default: 1, min: 0, max: 10 },
    guardianApprovalsRequiredForCompute: { type: Number, default: 0, min: 0, max: 10 },
    childMayDirectlyRedeemAfterMaturity: { type: Boolean, default: true }
  },
  { _id: false }
);

const shroudConfigSchema = new Schema(
  {
    environment: {
      type: String,
      enum: ['dev', 'stage', 'prod'],
      default: 'prod'
    },
    accountReference: { type: String, default: null },
    apiKeyId: { type: String, default: null },
    cuBalanceCache: { type: Number, default: 0 },
    cuPriceUsdCache: { type: Number, default: null },
    cuPriceCachedAt: { type: Date, default: null },
    lastReconciledAt: { type: Date, default: null }
  },
  { _id: false }
);

const complianceSchema = new Schema(
  {
    disclosuresVersion: { type: String, default: null },
    disclosuresAcceptedAt: { type: Date, default: null },
    disclosuresAcceptedByIp: { type: String, default: null },
    kycRequired: { type: Boolean, default: true },
    kycStatusSnapshot: {
      type: String,
      enum: ['not_started', 'pending', 'approved', 'rejected', 'on_hold'],
      default: 'not_started'
    },
    jurisdiction: { type: String, default: 'US' }
  },
  { _id: false }
);

const financialsSchema = new Schema(
  {
    principalContributedUsd: { type: Number, default: 0 },
    principalContributedRaw: { type: String, default: '0' },
    withdrawalsUsd: { type: Number, default: 0 },
    withdrawalsRaw: { type: String, default: '0' },
    computeSpentUsd: { type: Number, default: 0 },
    computeSpentRaw: { type: String, default: '0' },
    feesUsd: { type: Number, default: 0 },
    currentVaultBalanceRaw: { type: String, default: '0' },
    currentVaultBalanceUsd: { type: Number, default: 0 },
    currentValueUpdatedAt: { type: Date, default: null }
  },
  { _id: false }
);

const computeSavingsPlanSchema = new Schema(
  {
    ownerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    estate: { type: estateRefSchema, required: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    beneficiary: { type: beneficiarySnapshotSchema, required: true },
    guardians: { type: [guardianApprovalSchema], default: [] },
    vault: { type: vaultConfigSchema, default: () => ({}) },
    policy: { type: policySchema, default: () => ({}) },
    shroud: { type: shroudConfigSchema, default: () => ({}) },
    compliance: { type: complianceSchema, default: () => ({}) },
    financials: { type: financialsSchema, default: () => ({}) },
    status: {
      type: String,
      enum: ['draft', 'pending_kyc', 'pending_vault', 'active', 'paused', 'matured', 'closed'],
      default: 'draft',
      index: true
    },
    closedAt: { type: Date, default: null },
    closedReason: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

computeSavingsPlanSchema.index({ ownerUserId: 1, status: 1 });
computeSavingsPlanSchema.index({ 'estate.contractAddress': 1, status: 1 });
computeSavingsPlanSchema.index({ 'estate.vaultId': 1, status: 1 });
computeSavingsPlanSchema.index({ 'vault.vaultAddress': 1 }, { sparse: true });
// Reconciler scans active/paused/matured plans that have a vault attached. Without
// this composite index, the periodic job would degrade to a collection scan once
// plan count grows past low thousands.
computeSavingsPlanSchema.index(
  { status: 1, 'vault.vaultAddress': 1 },
  { partialFilterExpression: { 'vault.vaultAddress': { $exists: true, $type: 'string' } } }
);

computeSavingsPlanSchema.methods.canManage = function canManage(userId) {
  if (!userId) return false;
  if (this.ownerUserId.toString() === userId.toString()) return true;
  return this.guardians.some(
    (g) =>
      g.userId &&
      g.userId.toString() === userId.toString() &&
      g.role === 'primary' &&
      g.acceptedAt
  );
};

computeSavingsPlanSchema.methods.canView = function canView(userId) {
  if (this.canManage(userId)) return true;
  if (!userId) return false;
  return this.guardians.some(
    (g) => g.userId && g.userId.toString() === userId.toString()
  );
};

computeSavingsPlanSchema.methods.requireOpen = function requireOpen() {
  const open = ['active', 'paused', 'pending_vault', 'pending_kyc'];
  if (!open.includes(this.status)) {
    const err = new Error(`Plan is ${this.status} and cannot accept this operation`);
    err.statusCode = 409;
    throw err;
  }
};

const ComputeSavingsPlan =
  mongoose.models.ComputeSavingsPlan ||
  mongoose.model('ComputeSavingsPlan', computeSavingsPlanSchema);

export default ComputeSavingsPlan;
