import mongoose from 'mongoose';

const NotificationPreferenceSchema = new mongoose.Schema({
  // Link to user (can be by userId or wallet address)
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

  // Contract this preference applies to
  contractAddress: {
    type: String,
    required: true,
    index: true
  },
  network: {
    type: String,
    required: true
  },

  // Notification channels
  channels: {
    email: {
      enabled: { type: Boolean, default: true },
      address: { type: String, trim: true, lowercase: true }
    },
    sms: {
      enabled: { type: Boolean, default: false },
      phone: { type: String, trim: true }
    },
    telegram: {
      enabled: { type: Boolean, default: false },
      chatId: { type: String }
    }
  },

  // Check-in reminder settings
  checkInReminders: {
    enabled: { type: Boolean, default: true },
    // Days before expiry to send reminders
    schedule: {
      type: [Number],
      default: [30, 14, 7, 3, 1]
    },
    // Track which reminders have been sent for current cycle
    sentReminders: [{
      daysBeforeExpiry: Number,
      sentAt: Date
    }],
    // When the last check-in occurred (to reset sent reminders)
    lastCheckInAt: Date
  },

  // Activity alert settings
  activityAlerts: {
    beneficiaryActivity: { type: Boolean, default: true },
    balanceChanges: { type: Boolean, default: true },
    claimInitiated: { type: Boolean, default: true }
  },

  // Contract state cache (for scheduler efficiency)
  contractState: {
    lockupPeriodDays: Number,
    lastOwnerActivity: Date,
    claimableAt: Date,
    isActive: { type: Boolean, default: true }
  }
}, {
  timestamps: true
});

// Compound index for efficient lookups
NotificationPreferenceSchema.index({ contractAddress: 1, userAddress: 1 }, { unique: true });
NotificationPreferenceSchema.index({ 'contractState.claimableAt': 1, 'checkInReminders.enabled': 1 });

// Helper to find preferences for a user's contracts
NotificationPreferenceSchema.statics.findByUser = function(userAddress) {
  return this.find({ userAddress: userAddress.toLowerCase() });
};

// Helper to find preference for a specific contract
NotificationPreferenceSchema.statics.findByContract = function(contractAddress) {
  return this.findOne({ contractAddress: contractAddress.toLowerCase() });
};

// Helper to get all active contracts needing reminders
NotificationPreferenceSchema.statics.findDueForReminders = function(targetDate) {
  return this.find({
    'checkInReminders.enabled': true,
    'contractState.isActive': true,
    'contractState.claimableAt': { $lte: targetDate }
  });
};

export const NotificationPreference = mongoose.model('NotificationPreference', NotificationPreferenceSchema);
