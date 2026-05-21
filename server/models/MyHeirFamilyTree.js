import mongoose from 'mongoose';

const familyMemberSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    relationship: { type: String, required: true },
    birthDate: { type: Date },
    isLiving: { type: Boolean, default: true },
    isBeneficiary: { type: Boolean, default: false },
    beneficiaryShare: { type: Number, default: 0 },
    isInvited: { type: Boolean, default: false },
    invitedAt: { type: Date },
    hasAccepted: { type: Boolean, default: false },
    linkedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    parentIds: { type: [String], default: [] },
    metadata: {
      story: { type: String, default: '' },
      photos: { type: [String], default: [] },
    },
  },
  { _id: false }
);

const myHeirFamilyTreeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    members: { type: [familyMemberSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('MyHeirFamilyTree', myHeirFamilyTreeSchema);
