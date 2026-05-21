import mongoose from 'mongoose';
import crypto from 'crypto';

const conversationSchema = new mongoose.Schema({
  // Unique conversation ID (hash of sorted participant IDs)
  conversationId: {
    type: String,
    required: true,
    unique: true
  },

  // Participants (always 2 for direct messages)
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],

  // Last message preview
  lastMessage: {
    content: String,
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    sentAt: Date
  },

  // Unread counts per participant
  unreadCounts: {
    type: Map,
    of: Number,
    default: new Map()
  },

  // Conversation state per participant
  participantState: {
    type: Map,
    of: {
      isArchived: { type: Boolean, default: false },
      isDeleted: { type: Boolean, default: false },
      isMuted: { type: Boolean, default: false },
      lastReadAt: Date
    },
    default: new Map()
  },

  // Is this conversation active
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
conversationSchema.index({ participants: 1 });
conversationSchema.index({ 'lastMessage.sentAt': -1 });

// Generate conversation ID from two user IDs
conversationSchema.statics.generateConversationId = function(userId1, userId2) {
  const sorted = [userId1.toString(), userId2.toString()].sort();
  return crypto.createHash('sha256').update(sorted.join('_')).digest('hex').substring(0, 24);
};

// Find or create conversation between two users
conversationSchema.statics.findOrCreate = async function(userId1, userId2) {
  const conversationId = this.generateConversationId(userId1, userId2);
  
  let conversation = await this.findOne({ conversationId });
  
  if (!conversation) {
    conversation = await this.create({
      conversationId,
      participants: [userId1, userId2],
      unreadCounts: new Map([
        [userId1.toString(), 0],
        [userId2.toString(), 0]
      ]),
      participantState: new Map([
        [userId1.toString(), { isArchived: false, isDeleted: false, isMuted: false }],
        [userId2.toString(), { isArchived: false, isDeleted: false, isMuted: false }]
      ])
    });
  }
  
  return conversation;
};

// Get conversations for a user
conversationSchema.statics.getForUser = async function(userId, options = {}) {
  const { limit = 50, skip = 0, includeArchived = false } = options;
  
  const query = {
    participants: userId,
    isActive: true
  };
  
  if (!includeArchived) {
    query[`participantState.${userId}.isArchived`] = { $ne: true };
    query[`participantState.${userId}.isDeleted`] = { $ne: true };
  }
  
  return this.find(query)
    .sort({ 'lastMessage.sentAt': -1 })
    .skip(skip)
    .limit(limit)
    .populate('participants', 'email profile')
    .populate('lastMessage.sender', 'email profile');
};

export default mongoose.model('Conversation', conversationSchema);

