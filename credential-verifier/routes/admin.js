/**
 * Admin Routes
 * 
 * Administrative endpoints for manual credential review and management.
 */

import express from 'express';
import VerificationJob from '../models/VerificationJob.js';
import { sendWebhookNotification } from '../utils/webhook.js';

const router = express.Router();

// Simple API key auth for admin routes
const adminAuth = (req, res, next) => {
  const apiKey = req.headers['x-admin-api-key'];
  const expectedKey = process.env.ADMIN_API_KEY;
  
  if (!expectedKey) {
    // In development, allow without key
    if (process.env.NODE_ENV !== 'production') {
      return next();
    }
    return res.status(500).json({ error: 'Admin API not configured' });
  }
  
  if (apiKey !== expectedKey) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  next();
};

router.use(adminAuth);

/**
 * GET /api/admin/pending
 * Get jobs pending manual review
 */
router.get('/pending', async (req, res) => {
  try {
    const { 
      country, 
      credentialType,
      page = 1, 
      limit = 50 
    } = req.query;
    
    const query = { status: 'manual_review' };
    
    if (country) {
      query['jurisdiction.country'] = country;
    }
    if (credentialType) {
      query.credentialType = credentialType;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [jobs, total] = await Promise.all([
      VerificationJob.find(query)
        .sort({ createdAt: 1 })
        .skip(skip)
        .limit(parseInt(limit)),
      VerificationJob.countDocuments(query)
    ]);
    
    res.json({
      jobs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
    
  } catch (error) {
    console.error('Error fetching pending reviews:', error);
    res.status(500).json({ error: 'Failed to fetch pending reviews' });
  }
});

/**
 * GET /api/admin/job/:jobId
 * Get full job details including raw response
 */
router.get('/job/:jobId', async (req, res) => {
  try {
    const job = await VerificationJob.findOne({ jobId: req.params.jobId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    res.json({ job });
    
  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({ error: 'Failed to fetch job' });
  }
});

/**
 * POST /api/admin/review/:jobId
 * Submit admin review decision
 */
router.post('/review/:jobId', async (req, res) => {
  try {
    const { 
      decision, // 'approved', 'rejected', 'needs_info'
      notes,
      verifiedData, // Optional override of verified data
      reviewerId
    } = req.body;
    
    if (!decision || !['approved', 'rejected', 'needs_info'].includes(decision)) {
      return res.status(400).json({ 
        error: 'Invalid decision',
        validDecisions: ['approved', 'rejected', 'needs_info']
      });
    }
    
    const job = await VerificationJob.findOne({ jobId: req.params.jobId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    if (job.status !== 'manual_review') {
      return res.status(400).json({ 
        error: 'Job is not pending manual review',
        currentStatus: job.status
      });
    }
    
    // Update admin review
    job.adminReview = {
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      decision,
      notes
    };
    
    // Update status based on decision
    if (decision === 'approved') {
      job.status = 'verified';
      job.verificationMethod = 'manual';
      job.completedAt = new Date();
      
      if (verifiedData) {
        job.verifiedData = verifiedData;
      }
    } else if (decision === 'rejected') {
      job.status = 'failed';
      job.failureReason = notes || 'Rejected by admin review';
      job.completedAt = new Date();
    }
    // 'needs_info' keeps status as manual_review
    
    await job.save();
    
    // Send webhook notification for completed reviews
    if (['approved', 'rejected'].includes(decision)) {
      try {
        await sendWebhookNotification(job);
        job.webhookSent = true;
        job.webhookSentAt = new Date();
        await job.save();
      } catch (webhookError) {
        console.error('Webhook notification failed:', webhookError);
        job.webhookError = webhookError.message;
        await job.save();
      }
    }
    
    res.json({
      jobId: job.jobId,
      status: job.status,
      decision,
      message: `Review ${decision} successfully recorded`
    });
    
  } catch (error) {
    console.error('Error submitting review:', error);
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

/**
 * POST /api/admin/job/:jobId/retry
 * Retry a failed verification job
 */
router.post('/job/:jobId/retry', async (req, res) => {
  try {
    const job = await VerificationJob.findOne({ jobId: req.params.jobId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    if (!['failed', 'manual_review'].includes(job.status)) {
      return res.status(400).json({ 
        error: 'Cannot retry job',
        reason: `Job status is ${job.status}`
      });
    }
    
    // Reset job for retry
    job.status = 'queued';
    job.failureReason = null;
    job.errorDetails = null;
    job.queuedAt = new Date();
    await job.save();
    
    // Re-queue in Bull
    const queue = req.app.locals.verificationQueue;
    if (queue) {
      await queue.add({
        jobId: job.jobId,
        credentialType: job.credentialType,
        licenseNumber: job.licenseNumber,
        jurisdiction: job.jurisdiction,
        applicantName: job.applicantName,
        isRetry: true
      }, {
        jobId: job.jobId
      });
    } else {
      job.status = 'manual_review';
      job.failureReason = 'Queue unavailable for retry';
      await job.save();
    }
    
    res.json({
      jobId: job.jobId,
      status: job.status,
      message: 'Job queued for retry'
    });
    
  } catch (error) {
    console.error('Error retrying job:', error);
    res.status(500).json({ error: 'Failed to retry job' });
  }
});

/**
 * POST /api/admin/job/:jobId/documents
 * Upload verification documents for manual review
 */
router.post('/job/:jobId/documents', async (req, res) => {
  try {
    const { documents } = req.body; // Array of { name, url }
    
    if (!documents || !Array.isArray(documents)) {
      return res.status(400).json({ error: 'Documents array required' });
    }
    
    const job = await VerificationJob.findOne({ jobId: req.params.jobId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    // Initialize admin review if needed
    if (!job.adminReview) {
      job.adminReview = {};
    }
    
    if (!job.adminReview.documentsUploaded) {
      job.adminReview.documentsUploaded = [];
    }
    
    // Add documents
    const now = new Date();
    documents.forEach(doc => {
      job.adminReview.documentsUploaded.push({
        name: doc.name,
        url: doc.url,
        uploadedAt: now
      });
    });
    
    await job.save();
    
    res.json({
      jobId: job.jobId,
      documentsCount: job.adminReview.documentsUploaded.length,
      message: 'Documents uploaded successfully'
    });
    
  } catch (error) {
    console.error('Error uploading documents:', error);
    res.status(500).json({ error: 'Failed to upload documents' });
  }
});

/**
 * GET /api/admin/stats
 * Get detailed admin statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await VerificationJob.getStats();
    
    // Average processing time for completed jobs
    const completedJobs = await VerificationJob.find({
      status: 'verified',
      startedAt: { $exists: true },
      completedAt: { $exists: true }
    }).limit(100);
    
    let avgProcessingTime = 0;
    if (completedJobs.length > 0) {
      const totalTime = completedJobs.reduce((sum, job) => {
        return sum + (job.completedAt - job.startedAt);
      }, 0);
      avgProcessingTime = Math.round(totalTime / completedJobs.length / 1000); // seconds
    }
    
    // Provider usage
    const providerStats = await VerificationJob.aggregate([
      { $match: { providerUsed: { $exists: true } } },
      { $group: { _id: '$providerUsed', count: { $sum: 1 } } }
    ]);
    
    // Manual review backlog
    const manualReviewBacklog = await VerificationJob.countDocuments({
      status: 'manual_review'
    });
    
    // Oldest pending review
    const oldestPending = await VerificationJob.findOne({
      status: 'manual_review'
    }).sort({ createdAt: 1 });
    
    res.json({
      overview: stats,
      avgProcessingTimeSeconds: avgProcessingTime,
      providerUsage: providerStats.reduce((acc, p) => ({ ...acc, [p._id]: p.count }), {}),
      manualReview: {
        backlog: manualReviewBacklog,
        oldestPendingSince: oldestPending?.createdAt
      }
    });
    
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;

