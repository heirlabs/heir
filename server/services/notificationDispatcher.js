import { createLogger } from '../utils/logger.js';
import { NotificationLog } from '../models/NotificationLog.js';
import { sendCustomEmail } from './brevo.js';

const logger = createLogger('NotificationDispatcher');

/**
 * Email templates for check-in reminders
 */
const CHECK_IN_TEMPLATES = {
  friendly: {
    subject: 'Friendly Reminder: Check in on your HEIR contract',
    urgency: 'low'
  },
  warning: {
    subject: 'Important: Your HEIR contract needs attention',
    urgency: 'medium'
  },
  urgent: {
    subject: 'Urgent: Only 1 week until your contract becomes claimable',
    urgency: 'high'
  },
  critical: {
    subject: 'CRITICAL: Your HEIR contract becomes claimable in 3 days',
    urgency: 'critical'
  },
  final: {
    subject: 'FINAL WARNING: Contract claimable tomorrow',
    urgency: 'critical'
  }
};

/**
 * Get template based on days remaining
 */
function getTemplateForDays(daysRemaining) {
  if (daysRemaining >= 30) return CHECK_IN_TEMPLATES.friendly;
  if (daysRemaining >= 14) return CHECK_IN_TEMPLATES.friendly;
  if (daysRemaining > 7) return CHECK_IN_TEMPLATES.warning;
  if (daysRemaining > 3) return CHECK_IN_TEMPLATES.urgent;
  if (daysRemaining > 1) return CHECK_IN_TEMPLATES.critical;
  return CHECK_IN_TEMPLATES.final;
}

/**
 * Build HTML email for check-in reminder
 */
function buildCheckInReminderHtml({ recipientName, daysRemaining, contractAddress, network, checkInUrl, urgency }) {
  const urgencyColors = {
    low: '#4F46E5',
    medium: '#F59E0B',
    high: '#EF4444',
    critical: '#DC2626'
  };

  const color = urgencyColors[urgency] || urgencyColors.low;

  const urgencyMessage = {
    low: `You have <strong>${daysRemaining} days</strong> remaining before your contract becomes claimable by beneficiaries.`,
    medium: `You have <strong>${daysRemaining} days</strong> remaining. Consider checking in soon to reset your timer.`,
    high: `<strong>Warning:</strong> Only <strong>${daysRemaining} days</strong> remaining! Please check in as soon as possible.`,
    critical: `<strong style="color: ${color};">URGENT:</strong> Your contract becomes claimable in <strong>${daysRemaining} day${daysRemaining === 1 ? '' : 's'}</strong>!`
  };

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1f2937; margin: 0; padding: 0; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, ${color} 0%, ${color}dd 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .countdown-box { background: #f9fafb; border-left: 4px solid ${color}; padding: 20px; margin: 20px 0; }
    .countdown-number { font-size: 48px; font-weight: bold; color: ${color}; }
    .countdown-label { color: #6b7280; font-size: 14px; }
    .contract-info { background: #f9fafb; border-radius: 8px; padding: 15px; margin: 20px 0; font-family: monospace; font-size: 12px; word-break: break-all; }
    .cta-button { display: inline-block; padding: 16px 32px; background: ${color}; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 18px; margin: 20px 0; }
    .footer { background: #f9fafb; padding: 20px 30px; text-align: center; font-size: 12px; color: #6b7280; }
    .footer a { color: #4F46E5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>HEIR Legacy Protection</h1>
      <p>Check-In Reminder</p>
    </div>
    <div class="content">
      <p>Hi ${recipientName},</p>

      <div class="countdown-box">
        <div class="countdown-number">${daysRemaining}</div>
        <div class="countdown-label">days until your contract becomes claimable</div>
      </div>

      <p>${urgencyMessage[urgency] || urgencyMessage.low}</p>

      <p>Your Dead Man's Switch is designed to protect your digital assets. To prove you're still active and reset the timer, simply click the button below to check in.</p>

      <div class="contract-info">
        <strong>Contract:</strong> ${contractAddress}<br>
        <strong>Network:</strong> ${network}
      </div>

      <center>
        <a href="${checkInUrl}" class="cta-button">Check In Now</a>
      </center>

      <p style="margin-top: 30px; color: #6b7280; font-size: 14px;">
        <strong>What happens if I don't check in?</strong><br>
        After the countdown expires, your beneficiaries will be able to claim the assets in this contract. This is by design - it ensures your assets transfer automatically if something happens to you.
      </p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} HEIR. Protecting your digital legacy.</p>
      <p><a href="https://heir.es">heir.es</a> | <a href="https://heir.es/estate">Manage Estate</a></p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Send check-in reminder email
 */
export async function sendCheckInReminder({
  userId,
  userAddress,
  toEmail,
  toName,
  contractAddress,
  network,
  daysRemaining,
  checkInUrl
}) {
  const template = getTemplateForDays(daysRemaining);
  const notificationType = daysRemaining <= 3 ? 'check_in_critical' :
                           daysRemaining <= 7 ? 'check_in_urgent' :
                           'check_in_reminder';

  // Create log entry first
  const logEntry = new NotificationLog({
    userId,
    userAddress,
    contractAddress,
    type: notificationType,
    channel: 'email',
    status: 'pending',
    recipient: { email: toEmail },
    content: {
      subject: template.subject,
      templateId: 'check_in_reminder'
    },
    metadata: {
      daysBeforeExpiry: daysRemaining,
      network
    }
  });

  try {
    const htmlContent = buildCheckInReminderHtml({
      recipientName: toName || toEmail.split('@')[0],
      daysRemaining,
      contractAddress,
      network,
      checkInUrl: checkInUrl || `https://heir.es/estate?contract=${contractAddress}`,
      urgency: template.urgency
    });

    const result = await sendCustomEmail({
      toEmail,
      toName,
      subject: template.subject,
      htmlContent,
      textContent: `HEIR Check-In Reminder: You have ${daysRemaining} days remaining before your contract (${contractAddress}) becomes claimable. Visit https://heir.es/estate to check in.`
    });

    if (!result.success) {
      throw new Error(result.error || 'Email send failed');
    }

    logEntry.status = 'sent';
    logEntry.sentAt = new Date();
    logEntry.externalId = result.messageId || null;
    await logEntry.save();

    logger.info('Check-in reminder sent', {
      toEmail,
      contractAddress,
      daysRemaining,
      messageId: result.messageId
    });

    return { success: true, messageId: result.messageId, logId: logEntry._id };
  } catch (error) {
    logEntry.status = 'failed';
    logEntry.error = {
      code: 'SEND_FAILED',
      message: error.message,
      attempts: 1
    };
    await logEntry.save();

    logger.error('Check-in reminder failed', { error: error.message, toEmail, contractAddress });
    return { success: false, error: error.message, logId: logEntry._id };
  }
}

/**
 * Send beneficiary notification (contract created, claimable, etc.)
 */
export async function sendBeneficiaryNotification({
  userId,
  userAddress,
  toEmail,
  toName,
  contractAddress,
  network,
  eventType, // 'contract_created', 'contract_funded', 'contract_claimable', 'contract_terminated'
  ownerName,
  metadata = {}
}) {
  const templates = {
    beneficiary_added: {
      subject: 'You\'ve been named as a beneficiary on HEIR',
      heading: 'You\'ve Been Named as a Beneficiary',
      message: `${ownerName || 'Someone'} has named you as a beneficiary in their digital inheritance contract on HEIR.`
    },
    contract_funded: {
      subject: 'Assets added to your inheritance contract',
      heading: 'Contract Has Been Funded',
      message: `The inheritance contract you're a beneficiary of has been funded with assets.`
    },
    contract_claimable: {
      subject: 'Your inheritance is now claimable',
      heading: 'Inheritance Ready to Claim',
      message: `The lockup period has expired. You can now claim your inheritance from the contract.`
    },
    contract_terminated: {
      subject: 'Inheritance contract has been terminated',
      heading: 'Contract Terminated',
      message: `The owner has terminated the inheritance contract. No further claims can be made.`
    }
  };

  const template = templates[eventType] || templates.beneficiary_added;

  const logEntry = new NotificationLog({
    userId,
    userAddress,
    contractAddress,
    type: eventType,
    channel: 'email',
    status: 'pending',
    recipient: { email: toEmail },
    content: { subject: template.subject },
    metadata: { ...metadata, network, beneficiaryName: toName }
  });

  try {
    const htmlContent = buildBeneficiaryNotificationHtml({
      recipientName: toName || toEmail.split('@')[0],
      heading: template.heading,
      message: template.message,
      contractAddress,
      network,
      eventType,
      portalUrl: `https://heir.es/beneficiary-dashboard?contract=${contractAddress}`
    });

    const result = await sendCustomEmail({
      toEmail,
      toName,
      subject: template.subject,
      htmlContent,
      textContent: `${template.heading}: ${template.message} Contract: ${contractAddress}. Visit https://heir.es/beneficiary-dashboard to learn more.`
    });

    if (!result.success) {
      throw new Error(result.error || 'Email send failed');
    }

    logEntry.status = 'sent';
    logEntry.sentAt = new Date();
    logEntry.externalId = result.messageId || null;
    await logEntry.save();

    logger.info('Beneficiary notification sent', {
      toEmail,
      contractAddress,
      eventType,
      messageId: result.messageId
    });

    return { success: true, messageId: result.messageId, logId: logEntry._id };
  } catch (error) {
    logEntry.status = 'failed';
    logEntry.error = {
      code: 'SEND_FAILED',
      message: error.message,
      attempts: 1
    };
    await logEntry.save();

    logger.error('Beneficiary notification failed', { error: error.message, toEmail, eventType });
    return { success: false, error: error.message, logId: logEntry._id };
  }
}

/**
 * Build HTML for beneficiary notifications
 */
function buildBeneficiaryNotificationHtml({ recipientName, heading, message, contractAddress, network, eventType, portalUrl }) {
  const isClaimable = eventType === 'contract_claimable';
  const buttonText = isClaimable ? 'Claim Your Inheritance' : 'View Details';
  const buttonColor = isClaimable ? '#10B981' : '#4F46E5';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1f2937; margin: 0; padding: 0; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .highlight-box { background: ${isClaimable ? '#ECFDF5' : '#EEF2FF'}; border: 1px solid ${isClaimable ? '#10B981' : '#4F46E5'}; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center; }
    .contract-info { background: #f9fafb; border-radius: 8px; padding: 15px; margin: 20px 0; font-family: monospace; font-size: 12px; word-break: break-all; }
    .cta-button { display: inline-block; padding: 16px 32px; background: ${buttonColor}; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; margin: 20px 0; }
    .footer { background: #f9fafb; padding: 20px 30px; text-align: center; font-size: 12px; color: #6b7280; }
    .footer a { color: #4F46E5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>HEIR</h1>
      <p>Digital Inheritance Platform</p>
    </div>
    <div class="content">
      <p>Hi ${recipientName},</p>

      <div class="highlight-box">
        <h2 style="margin: 0 0 10px; color: ${isClaimable ? '#059669' : '#4338CA'};">${heading}</h2>
        <p style="margin: 0; color: #6b7280;">${message}</p>
      </div>

      <div class="contract-info">
        <strong>Contract Address:</strong> ${contractAddress}<br>
        <strong>Network:</strong> ${network}
      </div>

      <center>
        <a href="${portalUrl}" class="cta-button">${buttonText}</a>
      </center>

      <p style="margin-top: 30px; color: #6b7280; font-size: 14px;">
        <strong>What is HEIR?</strong><br>
        HEIR is a digital inheritance platform that allows people to create smart contracts that automatically transfer digital assets to their beneficiaries. You've been named as a beneficiary in one of these contracts.
      </p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} HEIR. Protecting digital legacies.</p>
      <p><a href="https://heir.es">heir.es</a> | <a href="https://heir.es/beneficiary-dashboard">Beneficiary Portal</a></p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Send social connection request notification
 */
export async function sendConnectionRequest({
  userId,
  userAddress,
  toEmail,
  toName,
  requesterName,
  requesterHandle,
  connectionType,
  message
}) {
  const logEntry = new NotificationLog({
    userId,
    userAddress,
    type: 'connection_request',
    channel: 'email',
    status: 'pending',
    recipient: { email: toEmail },
    content: { subject: `Connection Request from ${requesterName}` },
    metadata: { requesterName, requesterHandle, connectionType }
  });

  try {
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1f2937; margin: 0; padding: 0; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .cta-button { display: inline-block; padding: 14px 28px; background: #4F46E5; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
    .footer { background: #f9fafb; padding: 20px 30px; text-align: center; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>New Connection Request</h1>
    </div>
    <div class="content">
      <p>Hi ${toName || 'User'},</p>
      <p><strong>${requesterName} (@${requesterHandle})</strong> wants to connect with you on HEIR.</p>
      ${message ? `<p><em>"${message}"</em></p>` : ''}
      <center>
        <a href="https://heir.es/social/connections" class="cta-button">View Request</a>
      </center>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} HEIR. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;

    const result = await sendCustomEmail({
      toEmail,
      toName,
      subject: `New connection request from ${requesterName}`,
      htmlContent,
      textContent: `${requesterName} wants to connect with you on HEIR. Visit https://heir.es/social/connections to respond.`
    });

    if (!result.success) {
      throw new Error(result.error || 'Email send failed');
    }

    logEntry.status = 'sent';
    logEntry.sentAt = new Date();
    logEntry.externalId = result.messageId || null;
    await logEntry.save();

    logger.info('Connection request notification sent', {
      toEmail,
      requesterName,
      messageId: result.messageId
    });

    return { success: true, messageId: result.messageId, logId: logEntry._id };
  } catch (error) {
    logEntry.status = 'failed';
    logEntry.error = {
      code: 'SEND_FAILED',
      message: error.message,
      attempts: 1
    };
    await logEntry.save();

    logger.error('Connection request notification failed', { error: error.message, toEmail });
    return { success: false, error: error.message, logId: logEntry._id };
  }
}

/**
 * Send social connection accepted notification
 */
export async function sendConnectionAccepted({
  userId,
  userAddress,
  toEmail,
  toName,
  accepterName,
  accepterHandle
}) {
  const logEntry = new NotificationLog({
    userId,
    userAddress,
    type: 'connection_accepted',
    channel: 'email',
    status: 'pending',
    recipient: { email: toEmail },
    content: { subject: `Connection Accepted: ${accepterName}` },
    metadata: { accepterName, accepterHandle }
  });

  try {
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1f2937; margin: 0; padding: 0; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #10B981 0%, #059669 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .cta-button { display: inline-block; padding: 14px 28px; background: #10B981; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
    .footer { background: #f9fafb; padding: 20px 30px; text-align: center; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Connection Accepted!</h1>
    </div>
    <div class="content">
      <p>Hi ${toName || 'User'},</p>
      <p><strong>${accepterName} (@${accepterHandle})</strong> accepted your connection request.</p>
      <center>
        <a href="https://heir.es/community/profile/${accepterHandle}" class="cta-button">View Profile</a>
      </center>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} HEIR. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;

    const result = await sendCustomEmail({
      toEmail,
      toName,
      subject: `${accepterName} accepted your connection request`,
      htmlContent,
      textContent: `${accepterName} accepted your connection request on HEIR. Visit their profile: https://heir.es/community/profile/${accepterHandle}`
    });

    if (!result.success) {
      throw new Error(result.error || 'Email send failed');
    }

    logEntry.status = 'sent';
    logEntry.sentAt = new Date();
    logEntry.externalId = result.messageId || null;
    await logEntry.save();

    logger.info('Connection accepted notification sent', {
      toEmail,
      accepterName,
      messageId: result.messageId
    });

    return { success: true, messageId: result.messageId, logId: logEntry._id };
  } catch (error) {
    logEntry.status = 'failed';
    logEntry.error = {
      code: 'SEND_FAILED',
      message: error.message,
      attempts: 1
    };
    await logEntry.save();

    logger.error('Connection accepted notification failed', { error: error.message, toEmail });
    return { success: false, error: error.message, logId: logEntry._id };
  }
}

/**
 * Retry failed notifications
 * Uses atomic update to prevent race conditions when multiple scheduler runs overlap
 */
export async function retryFailedNotifications(maxAttempts = 3) {
  const failedLogs = await NotificationLog.getFailedForRetry(maxAttempts);

  logger.info('Retrying failed notifications', { count: failedLogs.length });

  const results = [];
  for (const log of failedLogs) {
    try {
      // Use findOneAndUpdate with atomic increment to prevent race conditions
      // This ensures only one process can claim and increment a specific log
      const claimedLog = await NotificationLog.findOneAndUpdate(
        {
          _id: log._id,
          'error.attempts': log.error.attempts // Only claim if attempts haven't changed
        },
        {
          $inc: { 'error.attempts': 1 },
          $set: { 'error.lastRetryAt': new Date() }
        },
        { new: true }
      );

      // If another process already claimed this log, skip it
      if (!claimedLog) {
        logger.debug('Skipping retry - log already claimed by another process', { logId: log._id });
        continue;
      }

      // Re-dispatch based on type
      let result;
      if (claimedLog.type.startsWith('check_in')) {
        result = await sendCheckInReminder({
          userId: claimedLog.userId,
          userAddress: claimedLog.userAddress,
          toEmail: claimedLog.recipient.email,
          contractAddress: claimedLog.contractAddress,
          network: claimedLog.metadata?.network,
          daysRemaining: claimedLog.metadata?.daysBeforeExpiry || 7
        });
      } else {
        result = await sendBeneficiaryNotification({
          userId: claimedLog.userId,
          userAddress: claimedLog.userAddress,
          toEmail: claimedLog.recipient.email,
          contractAddress: claimedLog.contractAddress,
          network: claimedLog.metadata?.network,
          eventType: claimedLog.type
        });
      }

      results.push({ logId: claimedLog._id, success: result.success });
    } catch (error) {
      // Update error message on failure
      await NotificationLog.findByIdAndUpdate(log._id, {
        $set: { 'error.message': error.message }
      });
      results.push({ logId: log._id, success: false, error: error.message });
    }
  }

  return results;
}

export default {
  sendCheckInReminder,
  sendBeneficiaryNotification,
  sendConnectionRequest,
  sendConnectionAccepted,
  retryFailedNotifications
};
