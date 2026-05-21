import mongoose from 'mongoose';

const externalEntitySchema = new mongoose.Schema({
  connectionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'IntegrationConnection',
    required: true,
    index: true
  },
  provider: {
    type: String,
    required: true,
    index: true
  },
  entityType: {
    type: String, // 'contact', 'account', 'note', etc.
    required: true,
    index: true
  },
  externalId: {
    type: String,
    required: true
  },
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  lastSyncedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index for uniqueness per connection
externalEntitySchema.index({ connectionId: 1, entityType: 1, externalId: 1 }, { unique: true });

export default mongoose.model('ExternalEntity', externalEntitySchema);
