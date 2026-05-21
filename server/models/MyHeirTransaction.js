import mongoose from 'mongoose';

const { Schema } = mongoose;

const MyHeirTransactionSchema = new Schema({
  walletId: {
    type: Schema.Types.ObjectId,
    ref: 'MyHeirWallet',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['purchase', 'usage', 'refund', 'gift_sent', 'gift_received', 'expired', 'bonus'],
    required: true
  },
  creditType: {
    type: String,
    enum: ['storage', 'inference', 'voice', 'chat', 'clone_setup'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  purchase: {
    packType: String,
    priceUSD: Number,
    stripePaymentIntentId: String,
    stripePriceId: String
  },
  usage: {
    operation: String,
    resourceId: String,
    details: Schema.Types.Mixed
  },
  gift: {
    fromWalletId: { type: Schema.Types.ObjectId, ref: 'MyHeirWallet' },
    toWalletId: { type: Schema.Types.ObjectId, ref: 'MyHeirWallet' },
    message: String
  },
  balanceAfter: Number,
  description: String,
  metadata: Schema.Types.Mixed
}, {
  timestamps: true
});

MyHeirTransactionSchema.index({ walletId: 1, createdAt: -1 });
MyHeirTransactionSchema.index({ 'purchase.stripePaymentIntentId': 1 }, { sparse: true });

export default mongoose.model('MyHeirTransaction', MyHeirTransactionSchema);
