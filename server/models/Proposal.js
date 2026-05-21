import mongoose from 'mongoose';

const actionSchema = new mongoose.Schema({
  type: { type: String, required: true },
  target: { type: String, default: '' },
  value: { type: String, default: '' },
  description: { type: String, default: '' },
  data: { type: mongoose.Schema.Types.Mixed, default: null },
});

const voteSchema = new mongoose.Schema({
  voterAddress: { type: String, required: true, lowercase: true },
  vote: { type: String, enum: ['for', 'against', 'abstain'], required: true },
  weight: { type: Number, required: true },
  reason: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
});

const proposalSchema = new mongoose.Schema({
  daoId: { type: mongoose.Schema.Types.ObjectId, ref: 'DAO', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  type: { type: String, enum: ['standard', 'emergency', 'constitutional'], default: 'standard' },
  category: {
    type: String,
    enum: ['beneficiary_change', 'asset_allocation', 'emergency', 'parameter_change', 'treasury', 'membership'],
    required: true,
  },
  proposerAddress: { type: String, required: true, lowercase: true },
  actions: [actionSchema],

  votingPeriod: { type: Number, required: true },
  votingDelay: { type: Number, default: 0 },
  timelockDelay: { type: Number, default: 0 },
  quorumPercent: { type: Number, required: true },
  approvalThreshold: { type: Number, required: true },
  totalVotingPower: { type: Number, default: 100 },
  snapshotBlock: { type: Number, default: null },

  votesFor: { type: Number, default: 0 },
  votesAgainst: { type: Number, default: 0 },
  votesAbstain: { type: Number, default: 0 },
  votes: [voteSchema],

  queuedAt: { type: Number, default: null },
  executedAt: { type: Number, default: null },
  cancelledAt: { type: Number, default: null },
  cancelled: { type: Boolean, default: false },
  executed: { type: Boolean, default: false },

  createdAt: { type: Number, default: () => Math.floor(Date.now() / 1000) },
}, {
  timestamps: { createdAt: false, updatedAt: true },
});

proposalSchema.index({ daoId: 1, createdAt: -1 });
proposalSchema.index({ proposerAddress: 1 });
proposalSchema.index({ 'votes.voterAddress': 1 });

const Proposal = mongoose.model('Proposal', proposalSchema);
export default Proposal;
