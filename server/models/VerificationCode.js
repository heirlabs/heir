import mongoose from 'mongoose';

const verificationCodeSchema = new mongoose.Schema({
  identifier: {
    type: String,
    required: true,
    index: true // For quick lookups
  },
  code: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['phone', 'email', 'sms', 'whatsapp', 'telegram', 'authenticator'],
    default: 'phone'
  },
  expiresAt: {
    type: Date,
    required: true
    // TTL index is added below via schema.index()
  }
}, {
  timestamps: true
});

// TTL index to automatically delete expired codes
verificationCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Method to check if code is valid
verificationCodeSchema.methods.isValid = function() {
  return new Date() < this.expiresAt;
};

// Static method to create a new code
verificationCodeSchema.statics.createCode = async function(identifier, type = 'phone', expirationMinutes = 5) {
  // Delete any existing codes for this identifier
  await this.deleteMany({ identifier });
  
  // Generate secure 6-digit code
  const crypto = await import('crypto');
  const code = crypto.randomInt(100000, 999999).toString();
  
  // Create new verification code
  return this.create({
    identifier,
    code,
    type,
    expiresAt: new Date(Date.now() + expirationMinutes * 60 * 1000)
  });
};

// Static method to verify code
verificationCodeSchema.statics.verifyCode = async function(identifier, code) {
  const verification = await this.findOne({
    identifier,
    code,
    expiresAt: { $gt: new Date() }
  });
  
  if (verification) {
    // Delete the code after successful verification
    await verification.deleteOne();
    return true;
  }
  
  return false;
};

const VerificationCode = mongoose.model('VerificationCode', verificationCodeSchema);

export default VerificationCode;