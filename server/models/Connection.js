import mongoose from 'mongoose';

const connectionSchema = new mongoose.Schema({
  // User who sent the request
  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // User who received the request
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Connection status
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'blocked'],
    default: 'pending'
  },

  // Type of connection
  connectionType: {
    type: String,
    enum: ['peer', 'advisor', 'family', 'professional'],
    default: 'peer'
  },

  // Optional intro message
  message: {
    type: String,
    maxlength: 500,
    default: ''
  },

  // Timestamps
  acceptedAt: Date,
  rejectedAt: Date,
  blockedAt: Date,

  // Who blocked (if applicable)
  blockedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Compound index to prevent duplicate connections
connectionSchema.index({ requester: 1, recipient: 1 }, { unique: true });
connectionSchema.index({ status: 1 });
connectionSchema.index({ requester: 1, status: 1 });
connectionSchema.index({ recipient: 1, status: 1 });

// Helper to check if two users are connected
connectionSchema.statics.areConnected = async function(userId1, userId2) {
  const connection = await this.findOne({
    $or: [
      { requester: userId1, recipient: userId2 },
      { requester: userId2, recipient: userId1 }
    ],
    status: 'accepted'
  });
  return !!connection;
};

// Helper to check if user is blocked
connectionSchema.statics.isBlocked = async function(userId1, userId2) {
  const connection = await this.findOne({
    $or: [
      { requester: userId1, recipient: userId2 },
      { requester: userId2, recipient: userId1 }
    ],
    status: 'blocked'
  });
  return !!connection;
};

// Helper to get all connections for a user
connectionSchema.statics.getConnections = async function(userId, status = 'accepted') {
  return this.find({
    $or: [
      { requester: userId },
      { recipient: userId }
    ],
    status
  }).populate('requester recipient', 'email profile');
};

// Helper to get pending requests for a user
connectionSchema.statics.getPendingRequests = async function(userId) {
  return this.find({
    recipient: userId,
    status: 'pending'
  }).populate('requester', 'email profile');
};

// Helper to get connection between two users
connectionSchema.statics.getConnection = async function(userId1, userId2) {
  return this.findOne({
    $or: [
      { requester: userId1, recipient: userId2 },
      { requester: userId2, recipient: userId1 }
    ]
  });
};

export default mongoose.model('Connection', connectionSchema);

