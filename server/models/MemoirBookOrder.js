import mongoose from 'mongoose';

const MemoirBookOrderSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', sparse: true },
  email: { type: String, required: true, index: true },

  // Stripe Payment
  stripeSessionId: { type: String, index: true },
  stripePaymentIntentId: String,
  amountPaid: Number,
  currency: { type: String, default: 'usd' },

  // PDF Generation
  pdfStatus: {
    type: String,
    enum: ['pending', 'generating', 'generated', 'failed'],
    default: 'pending'
  },
  interiorPdfUrl: String,
  interiorPdfIpfsHash: String,
  coverPdfUrl: String,
  coverPdfIpfsHash: String,
  previewPdfUrl: String,
  previewPdfIpfsHash: String,
  pdfGeneratedAt: Date,
  pdfError: String,
  pageCount: Number,

  // Lulu Print Job
  luluPrintJobId: { type: String, sparse: true },
  luluLineItemId: String,
  luluStatus: {
    type: String,
    enum: [
      'not_submitted',
      'awaiting_configuration',
      'created',
      'unpaid',
      'production_ready',
      'in_production',
      'shipped',
      'rejected',
      'canceled'
    ],
    default: 'not_submitted'
  },
  luluStatusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    details: String
  }],
  trackingNumber: String,
  trackingUrl: String,
  shippedAt: Date,
  estimatedDelivery: Date,

  // Cost Breakdown
  costBreakdown: {
    printingCost: Number,
    shippingCost: Number,
    platformMargin: Number,
    totalCharged: Number
  },

  // Product Snapshot (frozen at order time)
  productSnapshot: {
    podPackageId: String,
    pageCount: Number,
    bookType: { type: String, enum: ['softcover', 'hardcover'] },
    quantity: Number,
    shippingLevel: String,
    softcoverQuantity: { type: Number, default: 0 },
    hardcoverQuantity: { type: Number, default: 0 },
    copies: [{
      bookType: { type: String, enum: ['softcover', 'hardcover'] },
      personalization: {
        recipientName: String,
        inscription: String,
        coverNameOverride: String
      },
      interiorPdfUrl: String,
      coverPdfUrl: String,
      luluPrintJobId: String,
      luluStatus: String
    }]
  },

  // Confirmation email tracking
  confirmationEmail: {
    sentAt: Date,
    messageId: String,
    error: String,
    attempts: { type: Number, default: 0 }
  },

  // Shipping Address Snapshot
  shippingAddressSnapshot: {
    name: String,
    street1: String,
    street2: String,
    city: String,
    stateProvince: String,
    postalCode: String,
    countryCode: String,
    phone: String
  }
}, { timestamps: true });

MemoirBookOrderSchema.index({ stripePaymentIntentId: 1 });

export default mongoose.model('MemoirBookOrder', MemoirBookOrderSchema);
