import mongoose from 'mongoose';

const MyHeirMediaSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mediaType: {
      type: String,
      enum: ['photo', 'voice', 'video'],
      required: true,
      index: true,
    },
    ipfsHash: {
      type: String,
      required: true,
      index: true,
    },
    ipfsUrl: String,
    originalFilename: String,
    mimeType: String,
    size: Number,
    inference: {
      description: String,
      objects: [String],
      emotions: [String],
      topics: [String],
      transcription: String,
    },
    voiceCloning: {
      sampleId: String,
      addedToVoice: Boolean,
      duration: Number,
    },
    isProcessed: {
      type: Boolean,
      default: false,
      index: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

export default mongoose.model('MyHeirMedia', MyHeirMediaSchema);
