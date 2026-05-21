import mongoose from 'mongoose';

const usernameRequestSchema = new mongoose.Schema({
  requestedUsername: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },
  waitlistEntryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WaitlistEntry',
    required: true
  },
  email: {
    type: String,
    lowercase: true,
    trim: true
  },
  reason: {
    type: String,
    trim: true,
    maxlength: 500
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'denied'],
    default: 'pending',
    index: true
  },
  adminNotes: {
    type: String,
    trim: true
  },
  reviewedBy: {
    type: String
  },
  reviewedAt: {
    type: Date
  }
}, { timestamps: true });

// Index for efficient queries
usernameRequestSchema.index({ status: 1, createdAt: -1 });
usernameRequestSchema.index({ waitlistEntryId: 1, status: 1 });

export default mongoose.model('UsernameRequest', usernameRequestSchema);
