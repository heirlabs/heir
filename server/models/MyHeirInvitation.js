import mongoose from 'mongoose';

const myHeirInvitationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['vip_to_client', 'client_to_family'],
      required: true,
      index: true,
    },
    inviterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    inviterRole: {
      type: String,
      enum: ['vip', 'client'],
      required: true,
    },
    inviteeEmail: { type: String, required: true, lowercase: true, trim: true },
    inviteeName: { type: String, trim: true },
    relationship: { type: String, trim: true },
    familyTreeMemberId: { type: String },
    token: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'expired', 'revoked'],
      default: 'pending',
      index: true,
    },
    permissions: { type: [String], default: [] },
    brevoMessageId: { type: String },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date },
    linkedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('MyHeirInvitation', myHeirInvitationSchema);
