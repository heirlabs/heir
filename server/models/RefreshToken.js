import mongoose from 'mongoose';
import crypto from 'crypto';

const refreshTokenSchema = new mongoose.Schema({
  token: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  expiresAt: {
    type: Date,
    required: true
    // TTL index is added below via schema.index()
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  // Track device/session info for security
  deviceInfo: {
    userAgent: String,
    ip: String,
    deviceId: String
  },
  // Allow revoking tokens
  revoked: {
    type: Boolean,
    default: false
  },
  revokedAt: Date
});

// TTL index to automatically delete expired tokens
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Generate secure refresh token
refreshTokenSchema.statics.generateToken = function() {
  return crypto.randomBytes(32).toString('hex');
};

// Create new refresh token for user
refreshTokenSchema.statics.createForUser = async function(userId, deviceInfo, expirationDays = 30) {
  // Revoke any existing tokens for this device
  if (deviceInfo?.deviceId) {
    await this.updateMany(
      { userId, 'deviceInfo.deviceId': deviceInfo.deviceId, revoked: false },
      { revoked: true, revokedAt: new Date() }
    );
  }

  const token = this.generateToken();
  
  return this.create({
    token,
    userId,
    expiresAt: new Date(Date.now() + expirationDays * 24 * 60 * 60 * 1000),
    deviceInfo
  });
};

// Verify and get refresh token
refreshTokenSchema.statics.verifyToken = async function(token) {
  const refreshToken = await this.findOne({
    token,
    revoked: false,
    expiresAt: { $gt: new Date() }
  }).populate('userId');
  
  return refreshToken;
};

// Revoke a token
refreshTokenSchema.methods.revoke = async function() {
  this.revoked = true;
  this.revokedAt = new Date();
  return this.save();
};

// Revoke all tokens for a user (logout from all devices)
refreshTokenSchema.statics.revokeAllForUser = async function(userId) {
  return this.updateMany(
    { userId, revoked: false },
    { revoked: true, revokedAt: new Date() }
  );
};

const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);

export default RefreshToken;