import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * Commission Schema
 * Tracks all earnings and payouts for professional service providers
 */
const CommissionSchema = new Schema({
  professionalId: {
    type: Schema.Types.ObjectId,
    ref: 'ProfessionalProfile',
    required: true
  },
  
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Transaction Details
  transaction: {
    type: {
      type: String,
      enum: ['service', 'referral', 'bonus', 'adjustment', 'penalty'],
      required: true
    },
    serviceType: {
      type: String,
      enum: [
        'contract_generation',
        'document_drafting',
        'consultation',
        'filing_service',
        'trust_setup',
        'probate_service',
        'tax_planning',
        'estate_review',
        'custom_service'
      ]
    },
    description: { type: String, required: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'User' },
    clientName: String,
    referenceId: String, // Order ID, Contract ID, etc.
    referenceType: String // 'contract', 'filing', 'consultation', etc.
  },
  
  // Financial Details
  financial: {
    grossAmount: { type: Number, required: true }, // Total service value
    commissionRate: { type: Number, required: true }, // Percentage
    commissionAmount: { type: Number, required: true }, // Calculated commission
    bonusAmount: { type: Number, default: 0 },
    deductions: {
      platformFee: { type: Number, default: 0 },
      processingFee: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      other: { type: Number, default: 0 }
    },
    netAmount: { type: Number, required: true }, // Final payout amount
    currency: { type: String, default: 'USD' }
  },
  
  // Status & Payment
  status: {
    type: String,
    enum: ['pending', 'approved', 'processing', 'paid', 'failed', 'cancelled', 'disputed'],
    default: 'pending'
  },
  
  payment: {
    method: {
      type: String,
      enum: ['stripe_connect', 'bank_transfer', 'check', 'paypal'],
      default: 'stripe_connect'
    },
    stripePayoutId: String,
    stripeTransferId: String,
    bankDetails: {
      last4: String,
      bankName: String
    },
    processedAt: Date,
    paidAt: Date,
    failedAt: Date,
    failureReason: String,
    retryCount: { type: Number, default: 0 },
    maxRetries: { type: Number, default: 3 }
  },
  
  // Payout Batch
  payoutBatch: {
    batchId: String,
    scheduledDate: Date,
    batchStatus: String
  },
  
  // Approval Workflow
  approval: {
    required: { type: Boolean, default: false },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    approvalNotes: String,
    autoApproved: { type: Boolean, default: false }
  },
  
  // Dispute Management
  dispute: {
    isDisputed: { type: Boolean, default: false },
    disputedAt: Date,
    disputeReason: String,
    disputeResolution: String,
    resolvedAt: Date,
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  
  // Performance Metrics (for this transaction)
  metrics: {
    clientSatisfaction: Number, // 1-5 rating
    timeToComplete: Number, // hours
    qualityScore: Number, // 0-100
    bonusEligible: { type: Boolean, default: false }
  },
  
  // Metadata
  metadata: {
    source: String, // 'platform', 'referral', 'direct'
    campaign: String,
    promocode: String,
    notes: String,
    tags: [String]
  },
  
  // Compliance & Reporting
  compliance: {
    reported1099: { type: Boolean, default: false },
    reportedYear: Number,
    reportedQuarter: Number,
    invoiceNumber: String,
    invoiceUrl: String,
    receiptUrl: String
  },
  
  // Timestamps
  earnedAt: { type: Date, default: Date.now },
  approvedAt: Date,
  scheduledPayoutDate: Date,
  actualPayoutDate: Date
}, {
  timestamps: true
});

// Indexes
CommissionSchema.index({ professionalId: 1, status: 1 });
CommissionSchema.index({ userId: 1 });
CommissionSchema.index({ 'transaction.clientId': 1 });
CommissionSchema.index({ status: 1, scheduledPayoutDate: 1 });
CommissionSchema.index({ 'payoutBatch.batchId': 1 });
CommissionSchema.index({ earnedAt: -1 });
CommissionSchema.index({ 'compliance.reportedYear': 1, 'compliance.reportedQuarter': 1 });

// Calculate net amount before saving
CommissionSchema.pre('save', function() {
  if (this.isModified('financial')) {
    const { commissionAmount, bonusAmount, deductions } = this.financial;
    const totalDeductions = Object.values(deductions).reduce((sum, val) => sum + (val || 0), 0);
    this.financial.netAmount = commissionAmount + bonusAmount - totalDeductions;
  }
});

// Static methods for reporting
CommissionSchema.statics.getEarningsSummary = async function(professionalId, startDate, endDate) {
  const pipeline = [
    {
      $match: {
        professionalId,
        status: { $in: ['approved', 'processing', 'paid'] },
        earnedAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        totalGross: { $sum: '$financial.grossAmount' },
        totalCommission: { $sum: '$financial.commissionAmount' },
        totalBonus: { $sum: '$financial.bonusAmount' },
        totalDeductions: {
          $sum: {
            $add: [
              '$financial.deductions.platformFee',
              '$financial.deductions.processingFee',
              '$financial.deductions.tax',
              '$financial.deductions.other'
            ]
          }
        },
        totalNet: { $sum: '$financial.netAmount' },
        count: { $sum: 1 }
      }
    }
  ];
  
  const result = await this.aggregate(pipeline);
  return result[0] || {
    totalGross: 0,
    totalCommission: 0,
    totalBonus: 0,
    totalDeductions: 0,
    totalNet: 0,
    count: 0
  };
};

// Get pending payouts for batch processing
CommissionSchema.statics.getPendingPayouts = async function(cutoffDate) {
  return this.find({
    status: 'approved',
    scheduledPayoutDate: { $lte: cutoffDate },
    'payment.method': 'stripe_connect'
  }).populate('professionalId userId');
};

// Calculate bonus eligibility
CommissionSchema.methods.calculateBonus = function() {
  const { clientSatisfaction, timeToComplete, qualityScore } = this.metrics;
  
  // Bonus criteria
  if (clientSatisfaction >= 4.5 && qualityScore >= 90) {
    this.financial.bonusAmount = this.financial.commissionAmount * 0.1; // 10% bonus
    this.metrics.bonusEligible = true;
  }
  
  return this.financial.bonusAmount;
};

// Generate invoice number
CommissionSchema.methods.generateInvoiceNumber = function() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  this.compliance.invoiceNumber = `INV-${year}${month}-${random}`;
  return this.compliance.invoiceNumber;
};

// Create payout batch
CommissionSchema.statics.createPayoutBatch = async function(commissionIds, scheduledDate) {
  const batchId = `BATCH-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  
  await this.updateMany(
    { _id: { $in: commissionIds } },
    {
      $set: {
        'payoutBatch.batchId': batchId,
        'payoutBatch.scheduledDate': scheduledDate,
        'payoutBatch.batchStatus': 'scheduled',
        scheduledPayoutDate: scheduledDate
      }
    }
  );
  
  return batchId;
};

// Get commissions for 1099 reporting
CommissionSchema.statics.get1099Data = async function(year) {
  const startDate = new Date(year, 0, 1);
  const endDate = new Date(year, 11, 31, 23, 59, 59);
  
  const pipeline = [
    {
      $match: {
        status: 'paid',
        actualPayoutDate: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$professionalId',
        totalPaid: { $sum: '$financial.netAmount' },
        transactions: { $push: '$$ROOT' }
      }
    },
    {
      $lookup: {
        from: 'professionalprofiles',
        localField: '_id',
        foreignField: '_id',
        as: 'professional'
      }
    },
    {
      $unwind: '$professional'
    },
    {
      $match: {
        totalPaid: { $gte: 600 } // IRS threshold for 1099 reporting
      }
    }
  ];
  
  return this.aggregate(pipeline);
};

const Commission = mongoose.model('Commission', CommissionSchema);
export default Commission;