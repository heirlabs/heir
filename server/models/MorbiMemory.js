import mongoose from 'mongoose';

const { Schema } = mongoose;

const MAX_MESSAGES = 50;

const messageSchema = new Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system', 'tool'],
    required: true
  },
  content: {
    type: Schema.Types.Mixed,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

/**
 * MorbiMemory - Per-user, per-thread conversation history for Morbi H200 chat.
 * Each document is one thread. Users can have multiple threads.
 */
const MorbiMemorySchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  threadId: {
    type: String,
    required: true,
    default: 'default'
  },
  title: {
    type: String,
    default: ''
  },
  messages: {
    type: [messageSchema],
    default: []
  }
}, {
  timestamps: true
});

MorbiMemorySchema.index({ userId: 1, threadId: 1 }, { unique: true });
MorbiMemorySchema.index({ userId: 1, updatedAt: -1 });

/**
 * Append messages and trim to max
 */
MorbiMemorySchema.methods.appendMessages = function (newMessages) {
  this.messages.push(...newMessages);
  if (this.messages.length > MAX_MESSAGES) {
    this.messages = this.messages.slice(-MAX_MESSAGES);
  }
  this.updatedAt = new Date();
  return this.save();
};

/**
 * Get messages formatted for OpenAI API (role + content)
 */
MorbiMemorySchema.methods.getMessagesForApi = function () {
  return this.messages.map((m) => ({
    role: m.role,
    content: m.content
  }));
};

export default mongoose.model('MorbiMemory', MorbiMemorySchema);
