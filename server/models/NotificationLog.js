import mongoose from 'mongoose';

const NotificationLogSchema = new mongoose.Schema({
  // Link to user
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  userAddress: {
    type: String,
    lowercase: true,
    index: true
  },

  // Contract reference
  contractAddress: {
    type: String,
    required: true,
    index: true
  },

  // Notification type
  type: {
    type: String,
    required: true,
    enum: [
      'check_in_reminder',
      'check_in_urgent',
      'check_in_critical',
      'beneficiary_added',
      'contract_funded',
      'contract_claimable',
      'contract_terminated',
      'claim_initiated',
      'claim_completed',
      'balance_change',
      'owner_checked_in'
    ],
    index: true
  },

  // Delivery channel
  channel: {
    type: String,
    required: true,
    enum: ['email', 'sms', 'telegram', 'push']
  },

  // Delivery status
  status: {
    type: String,
    required: true,
    enum: ['pending', 'sent', 'delivered', 'failed', 'bounced', 'opened', 'clicked'],
    default: 'pending'
  },

  // Recipient info
  recipient: {
    email: String,
    phone: String,
    telegramChatId: String
  },

  // Message content (for audit/debugging)
  content: {
    subject: String,
    body: String,
    templateId: String
  },

  // External service tracking
  externalId: String, // SendGrid message ID, Twilio SID, etc.

  // Timing
  scheduledFor: Date,
  sentAt: Date,
  deliveredAt: Date,
  openedAt: Date,

  // Error tracking
  error: {
    code: String,
    message: String,
    attempts: { type: Number, default: 0 }
  },

  // Additional context
  metadata: {
    daysBeforeExpiry: Number,
    contractName: String,
    beneficiaryName: String,
    amount: String,
    network: String
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
NotificationLogSchema.index({ createdAt: -1 });
NotificationLogSchema.index({ type: 1, status: 1 });
NotificationLogSchema.index({ contractAddress: 1, type: 1, createdAt: -1 });

// Helper to get recent notifications for a contract
NotificationLogSchema.statics.getRecentForContract = function(contractAddress, limit = 10) {
  return this.find({ contractAddress: contractAddress.toLowerCase() })
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Helper to check if a reminder was already sent
NotificationLogSchema.statics.wasReminderSent = function(contractAddress, type, sinceDate) {
  return this.findOne({
    contractAddress: contractAddress.toLowerCase(),
    type,
    status: { $in: ['sent', 'delivered', 'opened'] },
    createdAt: { $gte: sinceDate }
  });
};

// Helper to get failed notifications for retry
NotificationLogSchema.statics.getFailedForRetry = function(maxAttempts = 3) {
  return this.find({
    status: 'failed',
    'error.attempts': { $lt: maxAttempts },
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
  });
};

export const NotificationLog = mongoose.model('NotificationLog', NotificationLogSchema);
