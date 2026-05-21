/**
 * Webhook Utilities
 * 
 * Sends notifications to the main HEIR backend when verifications complete.
 */

import crypto from 'crypto';
import { config } from '../config/index.js';

/**
 * Generate HMAC signature for webhook payload
 */
function generateSignature(payload, secret) {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(JSON.stringify(payload));
  return hmac.digest('hex');
}

/**
 * Send webhook notification to main app
 * @param {Object} job - VerificationJob document
 */
export async function sendWebhookNotification(job) {
  const webhookUrl = config.mainAppWebhookUrl;
  const webhookSecret = config.mainAppWebhookSecret;
  
  if (!webhookUrl) {
    console.warn('[Webhook] No webhook URL configured, skipping notification');
    return;
  }
  
  const payload = {
    event: 'credential.verification.completed',
    timestamp: new Date().toISOString(),
    data: {
      jobId: job.jobId,
      advisorId: job.advisorId,
      credentialType: job.credentialType,
      licenseNumber: job.licenseNumber,
      jurisdiction: job.jurisdiction,
      status: job.status,
      verificationMethod: job.verificationMethod,
      providerUsed: job.providerUsed,
      verifiedData: job.verifiedData,
      failureReason: job.failureReason,
      completedAt: job.completedAt
    }
  };
  
  const signature = generateSignature(payload, webhookSecret);
  
  console.log(`[Webhook] Sending notification for job ${job.jobId} to ${webhookUrl}`);
  
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': signature,
      'X-Webhook-Event': 'credential.verification.completed',
      'X-Webhook-Timestamp': payload.timestamp
    },
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`Webhook failed with status ${response.status}: ${errorText}`);
  }
  
  console.log(`[Webhook] Notification sent successfully for job ${job.jobId}`);
  
  return response;
}

/**
 * Verify incoming webhook signature (for main app to verify callbacks)
 */
export function verifyWebhookSignature(payload, signature, secret) {
  const expectedSignature = generateSignature(payload, secret);
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

export default { sendWebhookNotification, verifyWebhookSignature };

