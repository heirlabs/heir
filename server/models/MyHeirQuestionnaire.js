import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    question: { type: String, required: true },
    answer: { type: String, default: '' },
    answeredAt: { type: Date },
  },
  { _id: false }
);

const myHeirQuestionnaireSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    questions: {
      type: [answerSchema],
      default: [],
    },
    completionPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

myHeirQuestionnaireSchema.index({ userId: 1, category: 1 }, { unique: true });

export default mongoose.model('MyHeirQuestionnaire', myHeirQuestionnaireSchema);
