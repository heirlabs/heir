import mongoose from 'mongoose';

/**
 * VIP Certification Model
 * Tracks a professional's progress through the VIP Professional certification program
 */

const trainingModuleSchema = new mongoose.Schema({
  moduleId: {
    type: String,
    required: true
  },
  completedAt: {
    type: Date,
    default: null
  },
  score: {
    type: Number,
    min: 0,
    max: 100,
    default: null
  }
}, { _id: false });

const examAttemptSchema = new mongoose.Schema({
  attemptedAt: {
    type: Date,
    default: Date.now
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  passed: {
    type: Boolean,
    required: true
  },
  version: {
    type: String,
    default: '1.0'
  },
  answers: {
    type: mongoose.Schema.Types.Mixed, // Store question IDs and selected answers
    default: {}
  }
}, { _id: false });

const vipCertificationSchema = new mongoose.Schema({
  // Link to User
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // Link to Advisor Profile (must be verified advisor)
  advisorProfileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdvisorProfile',
    required: true
  },

  // Certification Status
  status: {
    type: String,
    enum: ['not_started', 'in_progress', 'certified', 'revoked', 'expired'],
    default: 'not_started',
    index: true
  },

  // Training Progress
  training: {
    modules: [trainingModuleSchema],
    startedAt: {
      type: Date,
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    }
  },

  // Exam Results
  exam: {
    attempts: [examAttemptSchema],
    passedAt: {
      type: Date,
      default: null
    },
    currentVersion: {
      type: String,
      default: '1.0'
    },
    maxAttempts: {
      type: Number,
      default: 3
    }
  },

  // Terms Acceptance
  termsAcceptedAt: {
    type: Date,
    default: null
  },
  termsVersion: {
    type: String,
    default: null
  },

  // Issuance Information
  issuedAt: {
    type: Date,
    default: null
  },
  issuedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  certificateId: {
    type: String,
    default: null // Unique certificate identifier for verification
  },

  // Revocation Information
  revokedAt: {
    type: Date,
    default: null
  },
  revokedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  revocationReason: {
    type: String,
    default: null
  },

  // Expiration (annual renewal requirement)
  expiresAt: {
    type: Date,
    default: null
  },

  // Usage Statistics
  stats: {
    copilotSessionCount: {
      type: Number,
      default: 0
    },
    lastCopilotSessionAt: {
      type: Date,
      default: null
    },
    clientsServed: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Indexes
vipCertificationSchema.index({ advisorProfileId: 1 });
vipCertificationSchema.index({ status: 1, expiresAt: 1 });
vipCertificationSchema.index({ certificateId: 1 }, { sparse: true });

// Virtual: Check if user can use VIP features
vipCertificationSchema.virtual('isActive').get(function() {
  if (this.status !== 'certified') return false;
  if (this.expiresAt && new Date() > this.expiresAt) return false;
  return true;
});

// Virtual: Calculate training progress percentage
vipCertificationSchema.virtual('trainingProgress').get(function() {
  if (!this.training.modules || this.training.modules.length === 0) return 0;
  const completed = this.training.modules.filter(m => m.completedAt).length;
  return Math.round((completed / this.training.modules.length) * 100);
});

// Virtual: Remaining exam attempts
vipCertificationSchema.virtual('remainingExamAttempts').get(function() {
  return Math.max(0, this.exam.maxAttempts - (this.exam.attempts?.length || 0));
});

// Static: Find certified VIPs
vipCertificationSchema.statics.findCertified = function() {
  return this.find({
    status: 'certified',
    $or: [
      { expiresAt: null },
      { expiresAt: { $gt: new Date() } }
    ]
  });
};

// Static: Find by user
vipCertificationSchema.statics.findByUserId = function(userId) {
  return this.findOne({ userId });
};

// Static: Check if user is active VIP
vipCertificationSchema.statics.isActiveVip = async function(userId) {
  const cert = await this.findOne({ userId });
  if (!cert) return false;
  return cert.isActive;
};

// Method: Check eligibility to start VIP program
vipCertificationSchema.methods.checkEligibility = async function() {
  const AdvisorProfile = mongoose.model('AdvisorProfile');
  const advisor = await AdvisorProfile.findById(this.advisorProfileId);
  
  if (!advisor) {
    return { eligible: false, reason: 'Advisor profile not found' };
  }
  
  if (advisor.verificationStatus !== 'verified') {
    return { eligible: false, reason: 'Advisor must be verified to start VIP certification' };
  }
  
  return { eligible: true };
};

// Method: Complete a training module
vipCertificationSchema.methods.completeModule = function(moduleId, score = null) {
  const module = this.training.modules.find(m => m.moduleId === moduleId);
  if (module) {
    module.completedAt = new Date();
    if (score !== null) module.score = score;
  } else {
    this.training.modules.push({
      moduleId,
      completedAt: new Date(),
      score
    });
  }
  
  // Check if all modules are complete
  const allComplete = this.training.modules.every(m => m.completedAt);
  if (allComplete && !this.training.completedAt) {
    this.training.completedAt = new Date();
  }
  
  // Update status if just started
  if (this.status === 'not_started') {
    this.status = 'in_progress';
    this.training.startedAt = new Date();
  }
  
  return this.save();
};

// Method: Submit exam attempt
vipCertificationSchema.methods.submitExamAttempt = function(score, version, answers = {}) {
  const passingScore = 80; // 80% to pass
  const passed = score >= passingScore;
  
  this.exam.attempts.push({
    attemptedAt: new Date(),
    score,
    passed,
    version,
    answers
  });
  
  if (passed && !this.exam.passedAt) {
    this.exam.passedAt = new Date();
    this.exam.currentVersion = version;
  }
  
  return { passed, score, passingScore };
};

// Method: Issue certification
vipCertificationSchema.methods.issue = function(issuedBy, certificateId = null) {
  this.status = 'certified';
  this.issuedAt = new Date();
  this.issuedBy = issuedBy;
  this.certificateId = certificateId || `VIP-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  
  // Set expiration to 1 year from now
  const expiry = new Date();
  expiry.setFullYear(expiry.getFullYear() + 1);
  this.expiresAt = expiry;
  
  // Clear any previous revocation
  this.revokedAt = null;
  this.revokedBy = null;
  this.revocationReason = null;
  
  return this.save();
};

// Method: Revoke certification
vipCertificationSchema.methods.revoke = function(revokedBy, reason) {
  this.status = 'revoked';
  this.revokedAt = new Date();
  this.revokedBy = revokedBy;
  this.revocationReason = reason;
  
  return this.save();
};

// Method: Increment copilot usage stats
vipCertificationSchema.methods.recordCopilotSession = function() {
  this.stats.copilotSessionCount += 1;
  this.stats.lastCopilotSessionAt = new Date();
  return this.save();
};

// Ensure virtuals are included in JSON
vipCertificationSchema.set('toJSON', { virtuals: true });
vipCertificationSchema.set('toObject', { virtuals: true });

export default mongoose.model('VipCertification', vipCertificationSchema);
