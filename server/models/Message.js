import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['image', 'document', 'link'],
    required: true
  },
  url: {
    type: String,
    required: true
  },
  name: String,
  size: Number,
  mimeType: String
}, { _id: false });

const messageSchema = new mongoose.Schema({
  // Reference to conversation
  conversationId: {
    type: String,
    required: true,
    index: true
  },

  // Sender
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Recipient
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Message content
  content: {
    type: String,
    required: true,
    maxlength: 5000
  },

  // Content type
  contentType: {
    type: String,
    enum: ['text', 'file', 'link', 'system'],
    default: 'text'
  },

  // Attachments
  attachments: [attachmentSchema],

  // Read status
  readAt: {
    type: Date,
    default: null
  },

  // Delivery status
  deliveredAt: {
    type: Date,
    default: null
  },

  // Soft delete flags (per user)
  deletedBySender: {
    type: Boolean,
    default: false
  },
  deletedByRecipient: {
    type: Boolean,
    default: false
  },

  // Edit history
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: Date,

  // Reply to another message
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },

  // Metadata for system messages
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ recipient: 1, readAt: 1 });

// Get messages for a conversation
messageSchema.statics.getForConversation = async function(conversationId, userId, options = {}) {
  const { limit = 50, before, after } = options;
  
  const query = {
    conversationId,
    $or: [
      { sender: userId, deletedBySender: { $ne: true } },
      { recipient: userId, deletedByRecipient: { $ne: true } }
    ]
  };
  
  if (before) {
    query.createdAt = { $lt: new Date(before) };
  }
  if (after) {
    query.createdAt = { ...query.createdAt, $gt: new Date(after) };
  }
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('sender', 'email profile')
    .populate('replyTo', 'content sender');
};

// Mark messages as read
messageSchema.statics.markAsRead = async function(conversationId, userId) {
  const now = new Date();
  
  const result = await this.updateMany(
    {
      conversationId,
      recipient: userId,
      readAt: null
    },
    {
      $set: { readAt: now }
    }
  );
  
  return result.modifiedCount;
};

// Get unread count for a user
messageSchema.statics.getUnreadCount = async function(userId) {
  return this.countDocuments({
    recipient: userId,
    readAt: null,
    deletedByRecipient: { $ne: true }
  });
};

export default mongoose.model('Message', messageSchema);

