import MemoirBookSession from '../models/MemoirBookSession.js';
import MemoirBookOrder from '../models/MemoirBookOrder.js';
import luluService from './luluService.js';
import pdfService from './pdfService.js';
import { uploadPDFToIPFS } from '../utils/ipfs.js';
import { getActiveSteps } from '../data/memoirBookPrompts.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('MemoirBookService');

// Cached email service reference (lazy-loaded once, then reused)
let cachedEmailService = null;

function normalizeMemoirStatus(status) {
  return luluService.constructor.normalizeStatus(status);
}

function normalizePersonalization(personalization = {}) {
  const recipientName = (personalization.recipientName || '').toString().trim().slice(0, 80);
  const inscription = (personalization.inscription || personalization.dedicationText || '').toString().trim().slice(0, 600);
  const coverNameOverride = (personalization.coverNameOverride || personalization.customTitle || '').toString().trim().slice(0, 80);

  return {
    recipientName,
    inscription,
    coverNameOverride
  };
}

function normalizeCopy(copy = {}) {
  return {
    bookType: copy.bookType === 'hardcover' ? 'hardcover' : 'softcover',
    personalization: normalizePersonalization(copy.personalization || {}),
    interiorPdfUrl: copy.interiorPdfUrl || null,
    coverPdfUrl: copy.coverPdfUrl || null,
    luluPrintJobId: copy.luluPrintJobId || null,
    luluStatus: normalizeMemoirStatus(copy.luluStatus || 'not_submitted')
  };
}

// Redact email for safe logging
function redactEmail(email) {
  if (!email) return '[none]';
  const parts = email.split('@');
  if (parts.length !== 2) return '[invalid]';
  return parts[0].substring(0, 2) + '***@' + parts[1];
}

class MemoirBookService {
  constructor() {
    this.processingWorker = null;
    this.processingInFlight = false;
    this.processingIntervalMs = null;
  }

  // ── Session Management ─────────────────────────────────────────

  async getSession(sessionId) {
    const session = await MemoirBookSession.findOne({ sessionId });
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }
    return session;
  }

  startProcessingWorker(intervalMs = parseInt(process.env.MEMOIR_BOOK_PROCESSOR_INTERVAL_MS || '60000', 10)) {
    if (this.processingWorker) return;
    this.processingIntervalMs = Math.max(10000, intervalMs);

    this.processingWorker = setInterval(() => {
      this.recoverStalledOrders().catch((err) => {
        logger.error('Memoir processing worker failed', { error: err.message, stack: err.stack });
      });
    }, this.processingIntervalMs);
    this.processingWorker.unref?.();

    this.recoverStalledOrders().catch((err) => {
      logger.error('Initial memoir recovery run failed', { error: err.message, stack: err.stack });
    });
  }

  stopProcessingWorker() {
    if (!this.processingWorker) return;
    clearInterval(this.processingWorker);
    this.processingWorker = null;
    this.processingIntervalMs = null;
  }

  getWorkerStatus() {
    return {
      running: Boolean(this.processingWorker),
      inFlight: this.processingInFlight,
      intervalMs: this.processingIntervalMs || Math.max(10000, parseInt(process.env.MEMOIR_BOOK_PROCESSOR_INTERVAL_MS || '60000', 10))
    };
  }

  async recoverStalledOrders({ staleMinutes = 5, limit = 10 } = {}) {
    if (this.processingInFlight) return;
    this.processingInFlight = true;

    try {
      const staleBefore = new Date(Date.now() - (Math.max(1, staleMinutes) * 60 * 1000));
      const candidates = await MemoirBookOrder.find({
        $or: [
          { pdfStatus: 'pending' },
          { pdfStatus: 'generating', updatedAt: { $lt: staleBefore } },
          { pdfStatus: 'generated', luluStatus: { $in: ['not_submitted', 'awaiting_configuration'] } }
        ]
      })
        .sort({ updatedAt: 1 })
        .limit(Math.max(1, Math.min(50, parseInt(limit, 10) || 10)));

      for (const order of candidates) {
        try {
          if (order.pdfStatus === 'generated') {
            if (!order.luluPrintJobId && luluService.constructor.isConfigured()) {
              await this.submitToLulu(order._id.toString());
            }
            continue;
          }

          if (order.pdfStatus === 'generating') {
            order.pdfStatus = 'pending';
            await order.save();
          }

          await this.generateWithRetry(order._id.toString(), 3);
        } catch (err) {
          logger.error('Memoir order recovery failed', {
            orderId: order._id,
            pdfStatus: order.pdfStatus,
            luluStatus: order.luluStatus,
            error: err.message
          });
        }
      }
    } finally {
      this.processingInFlight = false;
    }
  }

  // ── Order Processing (called by Stripe webhook) ────────────────

  async processOrder({
    sessionId,
    stripeSessionId,
    stripePaymentIntentId,
    email,
    bookType,
    quantity,
    shippingLevel,
    podPackageId,
    amountPaid,
    softcoverQuantity,
    hardcoverQuantity,
    copies
  }) {
    // Idempotency check
    const existingOrder = await MemoirBookOrder.findOne({ stripeSessionId });
    if (existingOrder) {
      logger.info('Duplicate processOrder call detected, returning existing order', {
        orderId: existingOrder._id,
        sessionId,
        stripeSessionId
      });
      return existingOrder;
    }

    const session = await this.getSession(sessionId);

    // Normalize mixed-order quantities & copies
    const normalizedSoft = Number.isFinite(parseInt(softcoverQuantity))
      ? parseInt(softcoverQuantity)
      : (bookType === 'softcover' ? (parseInt(quantity) || 1) : 0);
    const normalizedHard = Number.isFinite(parseInt(hardcoverQuantity))
      ? parseInt(hardcoverQuantity)
      : (bookType === 'hardcover' ? (parseInt(quantity) || 1) : 0);
    const totalQuantity = Math.max(1, normalizedSoft + normalizedHard);

    const sessionCopies = Array.isArray(session.productOptions?.copies) && session.productOptions.copies.length > 0
      ? session.productOptions.copies
      : null;

    let normalizedCopies = Array.isArray(copies) && copies.length > 0
      ? copies.map(normalizeCopy)
      : (sessionCopies ? sessionCopies.map(normalizeCopy) : null);
    if (!normalizedCopies) {
      normalizedCopies = [];
      for (let i = 0; i < normalizedSoft; i++) {
        normalizedCopies.push(normalizeCopy({ bookType: 'softcover', personalization: {} }));
      }
      for (let i = 0; i < normalizedHard; i++) {
        normalizedCopies.push(normalizeCopy({ bookType: 'hardcover', personalization: {} }));
      }
      if (normalizedCopies.length === 0) {
        normalizedCopies.push(normalizeCopy({ bookType: bookType === 'hardcover' ? 'hardcover' : 'softcover', personalization: {} }));
      }
    }

    const primaryBookType = bookType
      || (normalizedHard > 0 && normalizedSoft === 0 ? 'hardcover' : 'softcover');

    const order = new MemoirBookOrder({
      sessionId,
      userId: session.userId,
      email: email.toLowerCase(),
      stripeSessionId,
      stripePaymentIntentId,
      amountPaid,
      currency: 'usd',
      pdfStatus: 'pending',
      luluStatus: 'not_submitted',
      productSnapshot: {
        podPackageId: podPackageId || luluService.constructor.getPodPackageId(primaryBookType),
        pageCount: null,
        bookType: primaryBookType,
        quantity: totalQuantity,
        shippingLevel: shippingLevel || 'MAIL',
        softcoverQuantity: normalizedSoft,
        hardcoverQuantity: normalizedHard,
        copies: normalizedCopies
      },
      shippingAddressSnapshot: { ...session.shippingAddress },
      costBreakdown: {
        totalCharged: amountPaid
      }
    });

    await order.save();
    logger.info('Memoir book order created', {
      orderId: order._id,
      sessionId,
      softcoverQuantity: normalizedSoft,
      hardcoverQuantity: normalizedHard,
      copies: normalizedCopies.length,
      email: redactEmail(email)
    });

    session.completedAt = new Date();
    if (session.reminders) {
      session.reminders.suppressed = true;
      session.reminders.nextReminderAt = null;
    }
    await session.save();

    await this.sendOrderConfirmation(order);

    this.generateWithRetry(order._id.toString(), 3).catch(err => {
      logger.error('PDF generation exhausted all retries', {
        orderId: order._id,
        error: err.message
      });
    });

    return order;
  }

  /**
   * Retry PDF generation up to maxAttempts times with exponential backoff.
   * On final failure, marks order as failed and logs for ops attention.
   */
  async generateWithRetry(orderId, maxAttempts = 3) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.generateAndSubmit(orderId);
        return; // Success
      } catch (err) {
        logger.error(`PDF generation attempt ${attempt}/${maxAttempts} failed`, {
          orderId,
          error: err.message,
          stack: err.stack
        });

        if (attempt < maxAttempts) {
          const delayMs = Math.pow(2, attempt) * 5000; // 10s, 20s
          await new Promise(resolve => setTimeout(resolve, delayMs));
        } else {
          // All retries exhausted — mark order as failed
          const order = await MemoirBookOrder.findById(orderId);
          if (order) {
            order.pdfStatus = 'failed';
            order.pdfError = err.message;
            await order.save();
          }
        }
      }
    }
  }

  // ── PDF Generation & Lulu Submission Pipeline ──────────────────

  async generateAndSubmit(orderId) {
    // Atomic guard: only proceed if the order is still in 'pending' status.
    // This prevents duplicate PDF generation from concurrent retry attempts or webhook replays.
    const order = await MemoirBookOrder.findOneAndUpdate(
      { _id: orderId, pdfStatus: { $in: ['pending', 'failed'] } },
      { $set: { pdfStatus: 'generating' } },
      { new: true }
    );
    if (!order) {
      // Either order doesn't exist, or it's already generating/generated
      const existing = await MemoirBookOrder.findById(orderId);
      if (!existing) throw new Error(`Order not found: ${orderId}`);
      if (existing.pdfStatus === 'generating') {
        logger.info('PDF generation already in progress, skipping', { orderId });
        return;
      }
      if (existing.pdfStatus === 'generated') {
        logger.info('PDF already generated, skipping to Lulu submission', { orderId });
        // Still try to submit to Lulu if not yet submitted
        if (existing.luluStatus === 'not_submitted' && luluService.constructor.isConfigured()) {
          await this.submitToLulu(orderId);
        }
        return;
      }
      throw new Error(`Order ${orderId} in unexpected pdfStatus: ${existing.pdfStatus}`);
    }

    const session = await this.getSession(order.sessionId);
    const { MemoirBookHtmlGenerator } = await import('../generators/memoirBookHtml.js');
    const generator = new MemoirBookHtmlGenerator(session);

    // Generate interior HTML
    const interiorHtml = generator.generateFullBook();
    const interiorBuffer = await pdfService.htmlToPdf(interiorHtml);

    // Calculate page count from generated PDF
    // pdf-lib can read the page count from the buffer
    const { PDFDocument } = await import('pdf-lib');
    const interiorPdf = await PDFDocument.load(interiorBuffer);
    let pageCount = interiorPdf.getPageCount();

    // Ensure even page count (Lulu requirement)
    if (pageCount % 2 !== 0) {
      pageCount += 1;
      // Add a blank page
      interiorPdf.addPage([612, 792]);
    }

    const finalInteriorBuffer = Buffer.from(await interiorPdf.save());

    // Generate cover HTML and PDF
    const coverHtml = generator.generateCover(pageCount);
    const spineWidth = luluService.constructor.calculateSpineWidth(pageCount);
    const coverWidthInches = 8.5 + spineWidth + 8.5 + 0.25; // back + spine + front + 2x bleed
    const coverHeightInches = 11 + 0.25; // trim + 2x bleed

    const coverBuffer = await pdfService.htmlToPdf(coverHtml);

    // Step 2: Upload to IPFS
    const interiorIpfs = await uploadPDFToIPFS(
      finalInteriorBuffer,
      `memoir-interior-${order.sessionId}.pdf`,
      { type: 'memoir-book-interior', orderId: order._id.toString() }
    );

    const coverIpfs = await uploadPDFToIPFS(
      coverBuffer,
      `memoir-cover-${order.sessionId}.pdf`,
      { type: 'memoir-book-cover', orderId: order._id.toString() }
    );

    order.interiorPdfUrl = interiorIpfs.url;
    order.interiorPdfIpfsHash = interiorIpfs.ipfsHash;
    order.coverPdfUrl = coverIpfs.url;
    order.coverPdfIpfsHash = coverIpfs.ipfsHash;
    order.pageCount = pageCount;
    order.productSnapshot.pageCount = pageCount;
    order.pdfStatus = 'generated';
    order.pdfGeneratedAt = new Date();
    await order.save();

    logger.info('Memoir book PDFs generated and uploaded', {
      orderId: order._id,
      pageCount,
      interiorHash: interiorIpfs.ipfsHash,
      coverHash: coverIpfs.ipfsHash
    });

    // Step 3: Submit to Lulu (if configured)
    if (luluService.constructor.isConfigured()) {
      await this.submitToLulu(order._id.toString());
    } else {
      order.luluStatus = 'awaiting_configuration';
      order.luluStatusHistory.push({
        status: 'awaiting_configuration',
        timestamp: new Date(),
        details: 'Lulu API credentials not configured. Print job queued for manual submission.'
      });
      await order.save();
      logger.error('LULU NOT CONFIGURED — paid order awaiting manual print submission', {
        orderId: order._id,
        sessionId: order.sessionId,
        email: redactEmail(order.email)
      });
    }
  }

  async submitToLulu(orderId) {
    const order = await MemoirBookOrder.findById(orderId);
    if (!order) {
      throw new Error(`Order not found: ${orderId}`);
    }

    if (order.pdfStatus !== 'generated') {
      throw new Error(`Cannot submit to Lulu: PDF status is ${order.pdfStatus}`);
    }

    const result = await luluService.createPrintJob({
      interiorUrl: order.interiorPdfUrl,
      coverUrl: order.coverPdfUrl,
      podPackageId: order.productSnapshot.podPackageId,
      pageCount: order.productSnapshot.pageCount,
      quantity: order.productSnapshot.quantity,
      shippingAddress: order.shippingAddressSnapshot,
      shippingLevel: order.productSnapshot.shippingLevel,
      contactEmail: order.email,
      externalId: order._id.toString()
    });

    order.luluPrintJobId = result.printJobId;
    order.luluLineItemId = result.lineItemId;
    order.luluStatus = result.status || 'created';
    order.luluStatusHistory.push({
      status: result.status || 'created',
      timestamp: new Date(),
      details: 'Print job submitted to Lulu'
    });
    await order.save();

    logger.info('Memoir book submitted to Lulu', {
      orderId: order._id,
      printJobId: result.printJobId,
      status: result.status
    });

    return result;
  }

  async replayQueuedOrders({ limit = 20, orderIds = [] } = {}) {
    const query = {
      pdfStatus: 'generated',
      luluStatus: { $in: ['awaiting_configuration', 'not_submitted'] }
    };
    if (Array.isArray(orderIds) && orderIds.length > 0) {
      query._id = { $in: orderIds };
    }

    const orders = await MemoirBookOrder.find(query)
      .sort({ createdAt: 1 })
      .limit(Math.max(1, Math.min(100, parseInt(limit) || 20)));

    const result = {
      attempted: 0,
      submitted: 0,
      skipped: 0,
      failed: 0,
      details: []
    };

    for (const order of orders) {
      result.attempted += 1;

      if (order.luluPrintJobId) {
        result.skipped += 1;
        result.details.push({
          orderId: order._id.toString(),
          status: 'skipped',
          reason: 'Order already has a Lulu print job ID'
        });
        continue;
      }

      try {
        const submission = await this.submitToLulu(order._id.toString());
        result.submitted += 1;
        result.details.push({
          orderId: order._id.toString(),
          status: 'submitted',
          printJobId: submission.printJobId,
          luluStatus: submission.status || null
        });
      } catch (err) {
        result.failed += 1;
        result.details.push({
          orderId: order._id.toString(),
          status: 'failed',
          error: err.message
        });
      }
    }

    return result;
  }

  // ── Preview PDF Generation ─────────────────────────────────────

  async generatePreviewPdf(sessionId) {
    const session = await this.getSession(sessionId);
    const { MemoirBookHtmlGenerator } = await import('../generators/memoirBookHtml.js');
    const generator = new MemoirBookHtmlGenerator(session);

    const previewHtml = generator.generatePreview();
    const previewBuffer = await pdfService.htmlToPdf(previewHtml);

    // Upload preview to IPFS
    const ipfsResult = await uploadPDFToIPFS(
      previewBuffer,
      `memoir-preview-${sessionId}.pdf`,
      { type: 'memoir-book-preview', sessionId }
    );

    // Get actual page count from generated PDF
    const { PDFDocument } = await import('pdf-lib');
    const previewPdf = await PDFDocument.load(previewBuffer);

    return {
      url: ipfsResult.url,
      ipfsHash: ipfsResult.ipfsHash,
      pageCount: previewPdf.getPageCount()
    };
  }

  // ── Lulu Webhook Handler ───────────────────────────────────────

  async handleLuluWebhook(event) {
    const printJobId = event.id || event.print_job_id;
    if (!printJobId) {
      throw new Error(`Lulu webhook missing print job ID: ${JSON.stringify(event).substring(0, 200)}`);
    }

    // Retry lookup with delay to handle race condition where Lulu fires webhook
    // before our submitToLulu has saved the printJobId to the order
    let order = null;
    const maxRetries = 3;
    const retryDelayMs = 2000;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      order = await MemoirBookOrder.findOne({ luluPrintJobId: String(printJobId) });
      if (order) break;
      if (attempt < maxRetries) {
        logger.info(`Order not found for Lulu webhook, retrying (${attempt}/${maxRetries})`, { printJobId });
        await new Promise(resolve => setTimeout(resolve, retryDelayMs));
      }
    }

    if (!order) {
      throw new Error(`Order not found for Lulu print job after ${maxRetries} attempts: ${printJobId}`);
    }

    const newStatus = event.status?.name || event.new_status || event.topic;
    const previousStatus = order.luluStatus;

    order.luluStatus = newStatus;
    order.luluStatusHistory.push({
      status: newStatus,
      timestamp: new Date(),
      details: JSON.stringify(event.status?.messages || event.message || '')
    });

    // Extract tracking info if shipped
    if (newStatus === 'SHIPPED' || newStatus === 'shipped') {
      order.shippedAt = new Date();

      // Get tracking details from Lulu
      if (luluService.constructor.isConfigured()) {
        const jobStatus = await luluService.getPrintJobStatus(printJobId);
        if (jobStatus.trackingUrls?.length > 0) {
          order.trackingUrl = jobStatus.trackingUrls[0];
          // Extract tracking number from URL if available
          const trackingMatch = order.trackingUrl.match(/tracking[=/]([A-Z0-9]+)/i);
          if (trackingMatch) {
            order.trackingNumber = trackingMatch[1];
          }
        }
      }

      // Send shipping notification email
      await this.sendShippingNotification(order);
    }

    await order.save();

    logger.info('Lulu webhook processed', {
      orderId: order._id,
      printJobId,
      previousStatus,
      newStatus,
      trackingNumber: order.trackingNumber
    });
  }

  // ── Email Notifications ────────────────────────────────────────

  async loadEmailService() {
    // Return cached reference if available
    if (cachedEmailService) return cachedEmailService;

    try {
      const emailModule = await import('../utils/email.js');
      if (emailModule.sendEmail) {
        cachedEmailService = emailModule.sendEmail;
        return cachedEmailService;
      }
      logger.error('Email module loaded but sendEmail function not found');
      return null;
    } catch (err) {
      logger.error('Failed to import email service', { error: err.message, stack: err.stack });
      return null;
    }
  }

  async sendShippingNotification(order) {
    const sendEmail = await this.loadEmailService();
    if (!sendEmail) {
      logger.error('Cannot send shipping notification — email service unavailable', {
        orderId: order._id,
        email: redactEmail(order.email)
      });
      return;
    }

    try {
      await sendEmail({
        to: order.email,
        subject: 'Your Memoir Book Has Shipped!',
        html: `
          <h2>Your book is on its way!</h2>
          <p>Great news — your personalized "My Life, My Legacy" book has been printed and shipped.</p>
          ${order.trackingNumber ? `<p><strong>Tracking Number:</strong> ${order.trackingNumber}</p>` : ''}
          ${order.trackingUrl ? `<p><a href="${order.trackingUrl}">Track Your Package</a></p>` : ''}
          <p>Thank you for preserving your legacy with HEIR.</p>
        `
      });
    } catch (err) {
      logger.error('Failed to send shipping notification', { orderId: order._id, error: err.message });
    }
  }

  async sendOrderConfirmation(order) {
    const sendEmail = await this.loadEmailService();
    if (!order.confirmationEmail) order.confirmationEmail = {};

    if (!sendEmail) {
      order.confirmationEmail.error = 'Email service unavailable';
      order.confirmationEmail.attempts = (order.confirmationEmail.attempts || 0) + 1;
      await order.save();
      logger.error('Cannot send order confirmation — email service unavailable', {
        orderId: order._id,
        email: redactEmail(order.email)
      });
      return;
    }

    const soft = order.productSnapshot.softcoverQuantity || 0;
    const hard = order.productSnapshot.hardcoverQuantity || 0;
    const qty = order.productSnapshot.quantity || (soft + hard) || 1;
    const formatQuantity = () => {
      if (soft > 0 && hard > 0) return `${soft} softcover &amp; ${hard} hardcover`;
      if (hard > 0) return `${hard} hardcover`;
      if (soft > 0) return `${soft} softcover`;
      return `${qty} ${order.productSnapshot.bookType}`;
    };

    order.confirmationEmail.attempts = (order.confirmationEmail.attempts || 0) + 1;
    try {
      await sendEmail({
        to: order.email,
        subject: 'Your Memoir Book Order is Confirmed',
        html: `
          <h2>Order Confirmed</h2>
          <p>We've received your order for "My Life, My Legacy": <strong>${formatQuantity()}</strong>.</p>
          <p>We're now generating your personalized book. You'll receive another email once it ships.</p>
          <p><strong>Order ID:</strong> ${order._id}</p>
          <p><strong>Amount:</strong> $${(order.amountPaid / 100).toFixed(2)}</p>
        `
      });
      order.confirmationEmail.sentAt = new Date();
      order.confirmationEmail.error = null;
      await order.save();
    } catch (err) {
      order.confirmationEmail.error = err.message;
      await order.save();
      logger.error('Failed to send order confirmation', { orderId: order._id, error: err.message });
    }
  }
}

export default new MemoirBookService();
