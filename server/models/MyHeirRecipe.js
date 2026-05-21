import mongoose from 'mongoose';

const ingredientSchema = new mongoose.Schema(
  {
    item: { type: String, required: true, trim: true },
    amount: { type: String, default: '' },
  },
  { _id: false }
);

const myHeirRecipeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    linkedPersonId: { type: String },
    linkedPersonName: { type: String, trim: true },
    story: { type: String, default: '' },
    ingredients: { type: [ingredientSchema], default: [] },
    steps: { type: [String], default: [] },
    voiceRecordingUrl: { type: String },
    photos: { type: [String], default: [] },
    isSharedWithFamily: { type: Boolean, default: true },
    contributors: { type: [mongoose.Schema.Types.ObjectId], ref: 'User', default: [] },
  },
  { timestamps: true }
);

myHeirRecipeSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('MyHeirRecipe', myHeirRecipeSchema);
