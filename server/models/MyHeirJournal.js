import mongoose from 'mongoose';

const insightSchema = new mongoose.Schema(
  {
    values: { type: [String], default: [] },
    memories: { type: [String], default: [] },
    relationships: { type: [String], default: [] },
    wishes: { type: [String], default: [] },
  },
  { _id: false }
);

const myHeirJournalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    mood: {
      type: String,
      default: 'neutral',
    },
    topics: {
      type: [String],
      default: [],
    },
    insights: {
      type: insightSchema,
      default: () => ({}),
    },
    promptUsed: {
      type: String,
      default: '',
    },
    isProcessed: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

myHeirJournalSchema.index({ userId: 1, date: -1 });

export default mongoose.model('MyHeirJournal', myHeirJournalSchema);
