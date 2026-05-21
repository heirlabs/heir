import mongoose from 'mongoose';
import crypto from 'crypto';
import { config } from '../config/index.js';

/**
 * OAuthCredential Model
 * Securely stores OAuth tokens with encryption at rest
 * 
 * SECURITY: 
 * - Tokens are encrypted using AES-256-GCM
 * - Encryption key derived from OAUTH_ENCRYPTION_KEY env var
 * - Never expose refresh tokens to frontend
 */

// Encryption configuration
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

/**
 * Get encryption key from environment
 */
function getEncryptionKey() {
  const key = config.oauthEncryptionKey;
  if (!key) {
    throw new Error('OAUTH_ENCRYPTION_KEY environment variable is required');
  }
  // Hash to ensure 32-byte key
  return crypto.createHash('sha256').update(key).digest();
}

/**
 * Encrypt a string value
 */
function encrypt(text) {
  if (!text) return null;
  
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  
  // Format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypt a string value
 */
function decrypt(encryptedText) {
  if (!encryptedText) return null;
  
  const key = getEncryptionKey();
  const parts = encryptedText.split(':');
  
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted format');
  }
  
  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encrypted = parts[2];
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

const oauthCredentialSchema = new mongoose.Schema({
  // User who owns this credential
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Provider identifier (e.g., 'salesforce', 'wealthbox')
  provider: {
    type: String,
    required: true,
    lowercase: true,
    index: true
  },
  
  // Connection reference (optional, for lookup)
  connection: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'IntegrationConnection'
  },
  
  // Token type (usually 'Bearer')
  tokenType: {
    type: String,
    default: 'Bearer'
  },
  
  // Encrypted access token
  accessTokenEncrypted: {
    type: String,
    required: true
  },
  
  // Encrypted refresh token (if provided)
  refreshTokenEncrypted: {
    type: String
  },
  
  // Token expiration
  accessTokenExpiresAt: {
    type: Date
  },
  
  // Refresh token expiration (if applicable)
  refreshTokenExpiresAt: {
    type: Date
  },
  
  // Granted scopes (as returned by provider)
  scopes: [{
    type: String
  }],
  
  // Provider-specific data (non-sensitive)
  providerData: {
    // Instance URL (e.g., Salesforce instance)
    instanceUrl: { type: String },
    // User ID on provider
    externalUserId: { type: String },
    // Organization ID on provider
    externalOrgId: { type: String },
    // Additional metadata
    metadata: { type: mongoose.Schema.Types.Mixed }
  },
  
  // Token lifecycle tracking
  lifecycle: {
    // Number of times this token has been refreshed
    refreshCount: { type: Number, default: 0 },
    // Last refresh timestamp
    lastRefreshedAt: { type: Date },
    // Last used timestamp
    lastUsedAt: { type: Date },
    // When the credential was originally created
    originalGrantAt: { type: Date, default: Date.now }
  },
  
  // Status
  status: {
    type: String,
    enum: ['active', 'expired', 'revoked', 'error'],
    default: 'active',
    index: true
  },
  
  // Error tracking
  error: {
    code: { type: String },
    message: { type: String },
    occurredAt: { type: Date }
  },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Compound indexes
oauthCredentialSchema.index({ user: 1, provider: 1 }, { unique: true });
oauthCredentialSchema.index({ status: 1, accessTokenExpiresAt: 1 });

// Pre-save hook
oauthCredentialSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Virtual: Check if access token is expired
oauthCredentialSchema.virtual('isExpired').get(function() {
  if (!this.accessTokenExpiresAt) return false;
  // Consider expired 5 minutes before actual expiry
  const buffer = 5 * 60 * 1000;
  return new Date() > new Date(this.accessTokenExpiresAt.getTime() - buffer);
});

// Virtual: Check if refresh token is expired
oauthCredentialSchema.virtual('isRefreshExpired').get(function() {
  if (!this.refreshTokenExpiresAt) return false;
  return new Date() > this.refreshTokenExpiresAt;
});

// Static: Create new credential with encryption
oauthCredentialSchema.statics.createCredential = async function(data) {
  const {
    user,
    provider,
    connection,
    accessToken,
    refreshToken,
    expiresIn,
    refreshExpiresIn,
    scopes,
    tokenType,
    providerData
  } = data;
  
  const now = new Date();
  
  const credential = new this({
    user,
    provider,
    connection,
    tokenType: tokenType || 'Bearer',
    accessTokenEncrypted: encrypt(accessToken),
    refreshTokenEncrypted: refreshToken ? encrypt(refreshToken) : null,
    accessTokenExpiresAt: expiresIn ? new Date(now.getTime() + expiresIn * 1000) : null,
    refreshTokenExpiresAt: refreshExpiresIn ? new Date(now.getTime() + refreshExpiresIn * 1000) : null,
    scopes: scopes || [],
    providerData: providerData || {},
    lifecycle: {
      originalGrantAt: now,
      lastRefreshedAt: now
    }
  });
  
  await credential.save();
  return credential;
};

// Static: Find active credential for user+provider
oauthCredentialSchema.statics.findActive = function(userId, provider) {
  return this.findOne({
    user: userId,
    provider,
    status: 'active'
  });
};

// Instance: Get decrypted access token
oauthCredentialSchema.methods.getAccessToken = function() {
  return decrypt(this.accessTokenEncrypted);
};

// Instance: Get decrypted refresh token
oauthCredentialSchema.methods.getRefreshToken = function() {
  return decrypt(this.refreshTokenEncrypted);
};

// Instance: Update tokens after refresh
oauthCredentialSchema.methods.updateTokens = async function(data) {
  const {
    accessToken,
    refreshToken,
    expiresIn,
    refreshExpiresIn,
    scopes
  } = data;
  
  const now = new Date();
  
  this.accessTokenEncrypted = encrypt(accessToken);
  this.accessTokenExpiresAt = expiresIn ? new Date(now.getTime() + expiresIn * 1000) : null;
  
  if (refreshToken) {
    this.refreshTokenEncrypted = encrypt(refreshToken);
    if (refreshExpiresIn) {
      this.refreshTokenExpiresAt = new Date(now.getTime() + refreshExpiresIn * 1000);
    }
  }
  
  if (scopes) {
    this.scopes = scopes;
  }
  
  this.lifecycle.refreshCount += 1;
  this.lifecycle.lastRefreshedAt = now;
  this.status = 'active';
  this.error = undefined;
  
  await this.save();
};

// Instance: Mark as used
oauthCredentialSchema.methods.markUsed = async function() {
  this.lifecycle.lastUsedAt = new Date();
  await this.save();
};

// Instance: Mark as revoked
oauthCredentialSchema.methods.revoke = async function() {
  this.status = 'revoked';
  await this.save();
};

// Instance: Mark as error
oauthCredentialSchema.methods.markError = async function(code, message) {
  this.status = 'error';
  this.error = {
    code,
    message,
    occurredAt: new Date()
  };
  await this.save();
};

// Instance: Check if needs refresh
oauthCredentialSchema.methods.needsRefresh = function() {
  if (this.status !== 'active') return false;
  if (!this.accessTokenExpiresAt) return false;
  
  // Refresh if expiring within 10 minutes
  const buffer = 10 * 60 * 1000;
  return new Date() > new Date(this.accessTokenExpiresAt.getTime() - buffer);
};

// Instance: Get safe representation (no tokens)
oauthCredentialSchema.methods.toSafeObject = function() {
  return {
    id: this._id,
    provider: this.provider,
    status: this.status,
    scopes: this.scopes,
    providerData: this.providerData,
    isExpired: this.isExpired,
    accessTokenExpiresAt: this.accessTokenExpiresAt,
    lifecycle: {
      refreshCount: this.lifecycle.refreshCount,
      lastRefreshedAt: this.lifecycle.lastRefreshedAt,
      lastUsedAt: this.lifecycle.lastUsedAt
    },
    error: this.error,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

const OAuthCredential = mongoose.model('OAuthCredential', oauthCredentialSchema);

export default OAuthCredential;
