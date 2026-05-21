/**
 * Verification Routes
 * 
 * API endpoints for submitting and checking credential verification jobs.
 */

import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import VerificationJob from '../models/VerificationJob.js';
import { getProviderForCredential } from '../providers/index.js';

const router = express.Router();

/**
 * POST /api/verify
 * Queue a new credential verification job
 */
router.post('/', async (req, res) => {
  try {
    const {
      advisorId,
      credentialType,
      licenseNumber,
      jurisdiction,
      applicantName
    } = req.body;
    
    // Validate required fields
    if (!advisorId || !credentialType || !licenseNumber || !jurisdiction?.country) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['advisorId', 'credentialType', 'licenseNumber', 'jurisdiction.country']
      });
    }
    
    // Check if there's already a pending job for this credential
    const existingJob = await VerificationJob.findOne({
      advisorId,
      credentialType,
      licenseNumber,
      status: { $in: ['queued', 'in_progress', 'manual_review'] }
    });
    
    if (existingJob) {
      return res.status(409).json({
        error: 'Verification already in progress',
        jobId: existingJob.jobId,
        status: existingJob.status
      });
    }
    
    // Create job record
    const jobId = uuidv4();
    const job = await VerificationJob.create({
      jobId,
      advisorId,
      credentialType,
      licenseNumber,
      jurisdiction,
      applicantName,
      status: 'queued',
      queuedAt: new Date()
    });
    
    // Determine which provider to use
    const provider = getProviderForCredential(credentialType, jurisdiction);
    
    // Add to Bull queue if available
    const queue = req.app.locals.verificationQueue;
    if (queue) {
      await queue.add({
        jobId,
        credentialType,
        licenseNumber,
        jurisdiction,
        applicantName,
        provider: provider?.name || 'manual'
      }, {
        jobId // Use our jobId as Bull's job ID for easy lookup
      });
      
      console.log(`Queued verification job ${jobId} for ${credentialType}`);
    } else {
      // No queue available, escalate to manual review
      job.status = 'manual_review';
      job.failureReason = 'Job queue not available, requires manual review';
      await job.save();
      console.warn(`Queue unavailable, job ${jobId} set to manual review`);
    }
    
    res.status(201).json({
      jobId,
      status: job.status,
      credentialType,
      provider: provider?.name || 'manual',
      message: job.status === 'queued' 
        ? 'Verification job queued successfully'
        : 'Job requires manual review'
    });
    
  } catch (error) {
    console.error('Error creating verification job:', error);
    res.status(500).json({ error: 'Failed to create verification job' });
  }
});

/**
 * GET /api/verify/:jobId
 * Check status of a verification job
 */
router.get('/:jobId', async (req, res) => {
  try {
    const job = await VerificationJob.findOne({ jobId: req.params.jobId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    // Don't expose raw response in normal queries
    const response = {
      jobId: job.jobId,
      advisorId: job.advisorId,
      credentialType: job.credentialType,
      licenseNumber: job.licenseNumber,
      jurisdiction: job.jurisdiction,
      status: job.status,
      providerUsed: job.providerUsed,
      verificationMethod: job.verificationMethod,
      queuedAt: job.queuedAt,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      attempts: job.attempts
    };
    
    // Include verified data if successful
    if (job.status === 'verified' && job.verifiedData) {
      response.verifiedData = job.verifiedData;
    }
    
    // Include failure reason if failed
    if (job.status === 'failed' || job.status === 'manual_review') {
      response.failureReason = job.failureReason;
    }
    
    res.json(response);
    
  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({ error: 'Failed to fetch job status' });
  }
});

/**
 * GET /api/verify/advisor/:advisorId
 * Get all verification jobs for an advisor
 */
router.get('/advisor/:advisorId', async (req, res) => {
  try {
    const jobs = await VerificationJob.find({ 
      advisorId: req.params.advisorId 
    }).sort({ createdAt: -1 });
    
    res.json({
      advisorId: req.params.advisorId,
      jobs: jobs.map(job => ({
        jobId: job.jobId,
        credentialType: job.credentialType,
        licenseNumber: job.licenseNumber,
        jurisdiction: job.jurisdiction,
        status: job.status,
        verifiedData: job.status === 'verified' ? job.verifiedData : undefined,
        failureReason: ['failed', 'manual_review'].includes(job.status) ? job.failureReason : undefined,
        createdAt: job.createdAt,
        completedAt: job.completedAt
      }))
    });
    
  } catch (error) {
    console.error('Error fetching advisor jobs:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

/**
 * POST /api/verify/:jobId/cancel
 * Cancel a pending verification job
 */
router.post('/:jobId/cancel', async (req, res) => {
  try {
    const job = await VerificationJob.findOne({ jobId: req.params.jobId });
    
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    if (!['queued', 'manual_review'].includes(job.status)) {
      return res.status(400).json({ 
        error: 'Cannot cancel job',
        reason: `Job is ${job.status}`
      });
    }
    
    job.status = 'cancelled';
    job.completedAt = new Date();
    await job.save();
    
    // Remove from Bull queue if possible
    const queue = req.app.locals.verificationQueue;
    if (queue) {
      const bullJob = await queue.getJob(job.jobId);
      if (bullJob) {
        await bullJob.remove();
      }
    }
    
    res.json({
      jobId: job.jobId,
      status: 'cancelled',
      message: 'Job cancelled successfully'
    });
    
  } catch (error) {
    console.error('Error cancelling job:', error);
    res.status(500).json({ error: 'Failed to cancel job' });
  }
});

/**
 * GET /api/verify/stats
 * Get verification statistics
 */
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await VerificationJob.getStats();
    
    // Get stats by credential type
    const byType = await VerificationJob.aggregate([
      { $group: { _id: '$credentialType', count: { $sum: 1 } } }
    ]);
    
    // Get recent completion rate
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentJobs = await VerificationJob.find({
      createdAt: { $gte: last24h }
    });
    
    const completed = recentJobs.filter(j => j.status === 'verified').length;
    const completionRate = recentJobs.length > 0 
      ? Math.round((completed / recentJobs.length) * 100) 
      : 0;
    
    res.json({
      overview: stats,
      byType: byType.reduce((acc, t) => ({ ...acc, [t._id]: t.count }), {}),
      last24Hours: {
        total: recentJobs.length,
        completed,
        completionRate: `${completionRate}%`
      }
    });
    
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;

