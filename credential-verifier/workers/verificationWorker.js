/**
 * Verification Worker
 * 
 * Processes credential verification jobs from the Bull queue.
 */

import VerificationJob from '../models/VerificationJob.js';
import { getProviderForCredential, executeVerification } from '../providers/index.js';
import { sendWebhookNotification } from '../utils/webhook.js';

/**
 * Process a verification job
 * @param {Object} bullJob - Bull job object
 */
export async function processVerificationJob(bullJob) {
  const { 
    jobId, 
    credentialType, 
    licenseNumber, 
    jurisdiction, 
    applicantName,
    provider: preferredProvider 
  } = bullJob.data;
  
  console.log(`[Worker] Processing job ${jobId}: ${credentialType} - ${licenseNumber}`);
  
  // Find our job record
  const job = await VerificationJob.findOne({ jobId });
  
  if (!job) {
    console.error(`[Worker] Job ${jobId} not found in database`);
    throw new Error('Job not found');
  }
  
  // Mark as started
  const provider = getProviderForCredential(credentialType, jurisdiction);
  await job.markStarted(provider?.name || 'manual');
  
  try {
    // Execute verification with the appropriate provider
    const result = await executeVerification({
      credentialType,
      licenseNumber,
      jurisdiction,
      applicantName
    });
    
    if (result.success) {
      // Verification successful
      await job.markCompleted(result.verifiedData, result.rawResponse);
      
      console.log(`[Worker] Job ${jobId} verified successfully`);
      
      // Send webhook notification
      await notifyMainApp(job);
      
      return {
        status: 'verified',
        verifiedData: result.verifiedData
      };
      
    } else if (result.needsManualReview) {
      // Escalate to manual review
      await job.escalateToManual(result.reason);
      
      console.log(`[Worker] Job ${jobId} escalated to manual review: ${result.reason}`);
      
      return {
        status: 'manual_review',
        reason: result.reason
      };
      
    } else {
      // Verification failed
      await job.markFailed(result.reason, result.errorDetails);
      
      console.log(`[Worker] Job ${jobId} failed: ${result.reason}`);
      
      // Send webhook notification for failures
      await notifyMainApp(job);
      
      return {
        status: 'failed',
        reason: result.reason
      };
    }
    
  } catch (error) {
    console.error(`[Worker] Job ${jobId} error:`, error);
    
    // Check if we should retry or escalate
    if (job.attempts >= job.maxAttempts) {
      await job.escalateToManual(`Max attempts reached. Last error: ${error.message}`);
      return {
        status: 'manual_review',
        reason: 'Max retry attempts exceeded'
      };
    }
    
    // Mark failed but allow Bull to retry
    job.failureReason = error.message;
    job.errorDetails = { message: error.message, stack: error.stack };
    job.status = 'queued'; // Will be retried by Bull
    await job.save();
    
    // Re-throw to trigger Bull's retry mechanism
    throw error;
  }
}

/**
 * Send webhook notification to main app
 */
async function notifyMainApp(job) {
  try {
    await sendWebhookNotification(job);
    job.webhookSent = true;
    job.webhookSentAt = new Date();
    await job.save();
  } catch (error) {
    console.error(`[Worker] Webhook notification failed for job ${job.jobId}:`, error);
    job.webhookError = error.message;
    await job.save();
  }
}

export default { processVerificationJob };

