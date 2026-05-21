import mongoose from 'mongoose';

const myHeirTimeCapsuleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipientId: { type: String },
    recipientEmail: { type: String, trim: true, lowercase: true },
    deliveryDate: { type: Date, required: true },
    deliveryTrigger: {
      type: String,
      enum: ['date', 'death', 'missed_checkin'],
      default: 'date',
    },
    contentType: {
      type: String,
      enum: ['text', 'audio', 'video', 'photo'],
      default: 'text',
    },
    content: { type: String, required: true },
    isDelivered: { type: Boolean, default: false },
    deliveredVia: { type: String, enum: ['brevo', 'in_app'], default: 'in_app' },
  },
  { timestamps: true }
);

myHeirTimeCapsuleSchema.index({ userId: 1, deliveryDate: 1 });

export default mongoose.model('MyHeirTimeCapsule', myHeirTimeCapsuleSchema);
