import mongoose from 'mongoose';

const { Schema } = mongoose;

const CreditExpirationSchema = new Schema({
  creditType: {
    type: String,
    enum: ['storage', 'inference', 'voice', 'chat', 'clone_setup'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  purchaseId: {
    type: Schema.Types.ObjectId,
    ref: 'MyHeirPurchase'
  }
}, { _id: false });

const MyHeirWalletSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    sparse: true
  },
  estateId: {
    type: Schema.Types.ObjectId,
    ref: 'Estate',
    sparse: true
  },
  balances: {
    storage: { type: Number, default: 0 },
    inference: { type: Number, default: 0 },
    voice: { type: Number, default: 0 },
    chat: { type: Number, default: 0 },
    clone_setup: { type: Number, default: 0 }
  },
  storageUsed: {
    currentBytes: { type: Number, default: 0 },
    peakBytes: { type: Number, default: 0 },
    lastCalculatedAt: Date
  },
  autoReload: {
    enabled: { type: Boolean, default: false },
    packType: { type: String, enum: ['STARTER', 'STANDARD', 'PREMIUM', 'PRO'] },
    thresholds: {
      storage: { type: Number, default: 0.5 },
      inference: { type: Number, default: 5 },
      chat: { type: Number, default: 10 },
      voice: { type: Number, default: 5 }
    },
    maxMonthlySpend: { type: Number, default: 50 },
    spentThisMonth: { type: Number, default: 0 },
    monthlyResetAt: Date
  },
  expirations: [CreditExpirationSchema],
  freeTierUsed: {
    storage: { type: Boolean, default: false },
    inference: { type: Boolean, default: false },
    chat: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

MyHeirWalletSchema.index({ userId: 1 }, { unique: true, sparse: true });
MyHeirWalletSchema.index({ estateId: 1 }, { unique: true, sparse: true });

export default mongoose.model('MyHeirWallet', MyHeirWalletSchema);
