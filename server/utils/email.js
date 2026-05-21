import nodemailer from 'nodemailer';
import { createLogger } from './logger.js';

const logger = createLogger('EmailService');

// Create reusable transporter
let transporter = null;

/**
 * Initialize email transporter
 */
function initTransporter() {
  if (!process.env.SMTP_HOST) {
    logger.warn('Email service not configured (SMTP_HOST missing)');
    return null;
  }

  try {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS || process.env.EMAIL_PASSWORD
      },
      // Add additional Brevo-specific options
      pool: true,
      maxConnections: 1,
      maxMessages: 10,
      tls: {
        rejectUnauthorized: false
      },
      debug: process.env.NODE_ENV === 'development',
      logger: process.env.NODE_ENV === 'development'
    });

    // Test the connection
    transporter.verify((error, success) => {
      if (error) {
        logger.error('SMTP connection verification failed:', error);
      } else {
        logger.info('SMTP connection verified successfully');
      }
    });

    logger.info('Email transporter initialized', {
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      user: process.env.SMTP_USER,
      hasPassword: !!(process.env.SMTP_PASS || process.env.EMAIL_PASSWORD)
    });
    return transporter;
  } catch (error) {
    logger.error('Failed to initialize email transporter', error);
    return null;
  }
}

/**
 * Send an email
 */
export async function sendEmail({ to, subject, text, html }) {
  if (!transporter) {
    transporter = initTransporter();
  }

  if (!transporter) {
    logger.warn('Email not sent - service not configured');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || 'Heir Protocol <noreply@heir.es>',
      to,
      subject,
      text,
      html: html || text
    };

    logger.debug('Sending email with options', {
      from: mailOptions.from,
      to: mailOptions.to,
      subject: mailOptions.subject
    });

    const info = await transporter.sendMail(mailOptions);
    
    logger.info('Email sent successfully', {
      messageId: info.messageId,
      to,
      subject,
      response: info.response
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error('Failed to send email', { 
      to, 
      subject, 
      error: error.message,
      errorCode: error.code,
      command: error.command,
      response: error.response
    });
    return { success: false, error: error.message };
  }
}

/**
 * Send payment failure notification
 */
export async function sendPaymentFailureEmail(user, invoice) {
  const subject = 'Payment Failed - Heir Protocol Subscription';
  
  const text = `
Dear ${user.name || 'Valued Customer'},

We were unable to process your recent payment for your Heir Protocol subscription.

Invoice Details:
- Amount: $${(invoice.amount_due / 100).toFixed(2)}
- Plan: ${user.subscription.plan}
- Status: Past Due

Your subscription features may be limited until payment is resolved.

Please update your payment method to continue enjoying uninterrupted service:
${process.env.APP_URL || 'https://heirprotocol.com'}/account/billing

If you believe this is an error or need assistance, please contact our support team.

Best regards,
The Heir Protocol Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #dc2626; color: white; padding: 20px; text-align: center; }
    .content { background: #f9fafb; padding: 20px; margin-top: 20px; }
    .alert { background: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0; }
    .button { display: inline-block; padding: 12px 24px; background: #3b82f6; color: white; text-decoration: none; border-radius: 6px; margin-top: 20px; }
    .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Payment Failed</h1>
    </div>
    <div class="content">
      <p>Dear ${user.name || 'Valued Customer'},</p>
      
      <div class="alert">
        <strong>⚠️ Action Required:</strong> We were unable to process your recent payment for your Heir Protocol subscription.
      </div>
      
      <h3>Invoice Details:</h3>
      <ul>
        <li><strong>Amount:</strong> $${(invoice.amount_due / 100).toFixed(2)}</li>
        <li><strong>Plan:</strong> ${user.subscription.plan}</li>
        <li><strong>Status:</strong> Past Due</li>
      </ul>
      
      <p>Your subscription features may be limited until payment is resolved.</p>
      
      <center>
        <a href="${process.env.APP_URL || 'https://heirprotocol.com'}/account/billing" class="button">
          Update Payment Method
        </a>
      </center>
      
      <p>If you believe this is an error or need assistance, please contact our support team.</p>
    </div>
    <div class="footer">
      <p>© 2024 Heir Protocol. All rights reserved.</p>
      <p>This is an automated message. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return await sendEmail({
    to: user.email,
    subject,
    text,
    html
  });
}

/**
 * Send subscription welcome email
 */
export async function sendSubscriptionWelcomeEmail(user, plan) {
  const subject = `Welcome to Heir Protocol ${plan.charAt(0).toUpperCase() + plan.slice(1)} Plan`;
  
  const planFeatures = {
    basic: '2 trusts, 50 timer credits/month, $100 gas credits',
    family: '5 trusts, 200 timer credits/month, $500 gas credits',
    estate: '20 trusts, unlimited timer credits, $5,000 gas credits'
  };

  const text = `
Welcome to Heir Protocol!

Thank you for subscribing to our ${plan} plan. Your subscription is now active.

Plan Features:
${planFeatures[plan] || 'Premium features included'}

Getting Started:
1. Create your first trust at ${process.env.APP_URL || 'https://heirprotocol.com'}/trusts/new
2. Add beneficiaries and configure your Dead Man's Switch
3. Set up SMS notifications for peace of mind

Need help? Visit our support center or reply to this email.

Best regards,
The Heir Protocol Team
  `.trim();

  return await sendEmail({
    to: user.email,
    subject,
    text
  });
}

/**
 * Send subscription cancellation email
 */
export async function sendSubscriptionCancellationEmail(user) {
  const subject = 'Subscription Cancelled - Heir Protocol';
  
  const text = `
Dear ${user.name || 'Valued Customer'},

Your Heir Protocol subscription has been cancelled as requested.

You will continue to have access to your subscription features until the end of your current billing period.

We're sorry to see you go. If you have any feedback or if there's anything we can do to improve our service, please let us know.

You can reactivate your subscription at any time by visiting:
${process.env.APP_URL || 'https://heirprotocol.com'}/account/billing

Best regards,
The Heir Protocol Team
  `.trim();

  return await sendEmail({
    to: user.email,
    subject,
    text
  });
}

export default {
  sendEmail,
  sendPaymentFailureEmail,
  sendSubscriptionWelcomeEmail,
  sendSubscriptionCancellationEmail
};