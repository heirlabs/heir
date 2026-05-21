import mongoose from 'mongoose';

const relayerTransactionSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  type: {
    type: String,
    enum: ['RESET_TIMER', 'CLAIM', 'OTHER'],
    required: true
  },
  contractAddress: {
    type: String,
    required: true,
    index: true
  },
  ownerAddress: {
    type: String,
    required: true,
    index: true
  },
  txHash: {
    type: String,
    sparse: true,
    index: true
  },
  status: {
    type: String,
    enum: ['pending', 'submitted', 'confirmed', 'failed'],
    default: 'pending',
    index: true
  },
  gasUsed: String,
  gasPrice: String,
  totalCost: String,
  blockNumber: Number,
  error: String,
  retryCount: {
    type: Number,
    default: 0
  },
  metadata: {
    source: String, // 'SMS', 'API', 'SCHEDULED'
    userId: String,
    phoneNumber: String,
    notes: String
  },
  submittedAt: Date,
  confirmedAt: Date,
  failedAt: Date
}, {
  timestamps: true
});

// Indexes for efficient queries
relayerTransactionSchema.index({ status: 1, createdAt: -1 });
relayerTransactionSchema.index({ ownerAddress: 1, createdAt: -1 });
relayerTransactionSchema.index({ contractAddress: 1, createdAt: -1 });

// Static method to create a new transaction record
relayerTransactionSchema.statics.createTransaction = async function(data) {
  const transaction = new this({
    transactionId: data.id || Date.now().toString(),
    type: data.type,
    contractAddress: data.contractAddress,
    ownerAddress: data.ownerAddress,
    status: 'pending',
    metadata: data.metadata
  });
  
  return transaction.save();
};

// Update transaction with hash when submitted
relayerTransactionSchema.methods.markSubmitted = async function(txHash) {
  this.status = 'submitted';
  this.txHash = txHash;
  this.submittedAt = new Date();
  return this.save();
};

// Mark transaction as confirmed
relayerTransactionSchema.methods.markConfirmed = async function(receipt) {
  this.status = 'confirmed';
  this.confirmedAt = new Date();
  this.blockNumber = receipt.blockNumber;
  this.gasUsed = receipt.gasUsed.toString();
  this.gasPrice = receipt.gasPrice ? receipt.gasPrice.toString() : null;
  
  if (receipt.gasUsed && receipt.effectiveGasPrice) {
    const totalCost = receipt.gasUsed * receipt.effectiveGasPrice;
    this.totalCost = totalCost.toString();
  }
  
  return this.save();
};

// Mark transaction as failed
relayerTransactionSchema.methods.markFailed = async function(error) {
  this.status = 'failed';
  this.failedAt = new Date();
  this.error = error.message || error;
  return this.save();
};

// Get recent transactions for an owner
relayerTransactionSchema.statics.getRecentForOwner = async function(ownerAddress, limit = 10) {
  return this.find({ ownerAddress })
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Get pending transactions
relayerTransactionSchema.statics.getPending = async function() {
  return this.find({ 
    status: 'pending',
    retryCount: { $lt: 3 }
  }).sort({ createdAt: 1 });
};

// Clean up old transactions (older than 90 days)
relayerTransactionSchema.statics.cleanupOld = async function() {
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  return this.deleteMany({
    createdAt: { $lt: ninetyDaysAgo },
    status: { $in: ['confirmed', 'failed'] }
  });
};

const RelayerTransaction = mongoose.model('RelayerTransaction', relayerTransactionSchema);

export default RelayerTransaction;