import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema({
  address: { type: String, required: true, lowercase: true },
  name: { type: String, default: '' },
  role: { type: String, enum: ['admin', 'member', 'guardian'], default: 'member' },
  votingWeight: { type: Number, required: true },
  joinedAt: { type: Date, default: Date.now },
}, { _id: false });

const governanceParamsSchema = new mongoose.Schema({
  votingPeriod: { type: Number, default: 604800 },
  votingDelay: { type: Number, default: 86400 },
  proposalThreshold: { type: Number, default: 1 },
  quorum: { type: Number, default: 51 },
}, { _id: false });

const budgetSchema = new mongoose.Schema({
  category: { type: String, required: true },
  limit: { type: String, required: true },
  spent: { type: String, default: '0' },
  proposalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Proposal' },
  updatedAt: { type: Date, default: Date.now },
}, { _id: false });

const treasuryAssetSchema = new mongoose.Schema({
  type: { type: String, enum: ['native', 'erc20', 'nft'], default: 'native' },
  address: { type: String, default: null },
  symbol: { type: String, default: 'ETH' },
  decimals: { type: Number, default: 18 },
  balance: { type: String, default: '0' },
  valueUSD: { type: Number, default: 0 },
}, { _id: false });

const treasuryTransactionSchema = new mongoose.Schema({
  type: { type: String, enum: ['deposit', 'withdrawal', 'budget_set', 'allocation'], required: true },
  asset: treasuryAssetSchema,
  amount: { type: String, required: true },
  from: { type: String },
  to: { type: String },
  symbol: { type: String, default: 'ETH' },
  proposalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Proposal' },
  timestamp: { type: Date, default: Date.now },
  txHash: { type: String },
});

const delegationSchema = new mongoose.Schema({
  delegator: { type: String, required: true, lowercase: true },
  delegatee: { type: String, required: true, lowercase: true },
  daoId: { type: mongoose.Schema.Types.ObjectId, ref: 'DAO', required: true },
  createdAt: { type: Date, default: Date.now },
});

const daoSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  creatorAddress: { type: String, required: true, lowercase: true },
  votingPowerType: { type: String, enum: ['equal', 'weighted', 'timelocked'], default: 'equal' },
  members: [memberSchema],
  governanceParams: { type: governanceParamsSchema, default: () => ({}) },
  estateId: { type: String, default: null },
  treasury: {
    assets: [treasuryAssetSchema],
    totalValueUSD: { type: Number, default: 0 },
    budgets: [budgetSchema],
    transactions: [treasuryTransactionSchema],
  },
  delegations: [delegationSchema],
  status: { type: String, enum: ['active', 'dissolved'], default: 'active' },
}, {
  timestamps: true,
});

daoSchema.index({ creatorAddress: 1 });
daoSchema.index({ 'members.address': 1 });
daoSchema.index({ status: 1 });

const DAO = mongoose.model('DAO', daoSchema);
export default DAO;
