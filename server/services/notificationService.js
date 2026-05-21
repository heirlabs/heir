/**
 * Notification Service
 * 
 * Handles email notifications for filing status updates and compliance reminders.
 * Uses SendGrid for reliable email delivery with templates.
 */

import sgMail from '@sendgrid/mail';
import { createLogger } from '../utils/logger.js';
import Filing from '../models/Filing.js';

const logger = createLogger('NotificationService');

// Initialize SendGrid
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
} else {
  logger.warn('SendGrid API key not configured - email notifications disabled');
}

// Email template IDs (configure these in SendGrid)
const EMAIL_TEMPLATES = {
  FILING_SUBMITTED: process.env.SENDGRID_TEMPLATE_FILING_SUBMITTED || 'd-filing-submitted',
  FILING_APPROVED: process.env.SENDGRID_TEMPLATE_FILING_APPROVED || 'd-filing-approved', 
  FILING_REJECTED: process.env.SENDGRID_TEMPLATE_FILING_REJECTED || 'd-filing-rejected',
  PAYMENT_RECEIPT: process.env.SENDGRID_TEMPLATE_PAYMENT_RECEIPT || 'd-payment-receipt',
  COMPLIANCE_REMINDER: process.env.SENDGRID_TEMPLATE_COMPLIANCE_REMINDER || 'd-compliance-reminder',
  DOCUMENT_SIGNED: process.env.SENDGRID_TEMPLATE_DOCUMENT_SIGNED || 'd-document-signed'
};

const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || 'filings@heir.es';
const FROM_NAME = process.env.SENDGRID_FROM_NAME || 'HEIR Filings';

class NotificationService {
  
  /**
   * Send filing submitted notification
   * @param {Object} filing - Filing document
   */
  async sendFilingSubmitted(filing) {
    try {
      const msg = {
        to: filing.contactInfo?.email,
        from: { email: FROM_EMAIL, name: FROM_NAME },
        templateId: EMAIL_TEMPLATES.FILING_SUBMITTED,
        dynamicTemplateData: {
          filingId: filing._id.toString(),
          filingType: filing.filingType,
          jurisdiction: `${filing.jurisdiction.state}, ${filing.jurisdiction.country.toUpperCase()}`,
          submittedAt: new Date(filing.createdAt).toLocaleDateString(),
          entityName: filing.data?.entityName || filing.data?.companyName || 'N/A',
          processingTime: this.getProcessingTime(filing),
          trackingUrl: `${process.env.FRONTEND_URL}/filings/${filing._id}`,
          contactEmail: FROM_EMAIL
        }
      };

      if (!msg.to) {
        logger.warn('No email address for filing submitted notification', { filingId: filing._id });
        return;
      }

      await sgMail.send(msg);
      logger.info('Filing submitted notification sent', { 
        filingId: filing._id, 
        email: msg.to 
      });
    } catch (error) {
      logger.error('Failed to send filing submitted notification', { 
        error: error.message,
        filingId: filing._id
      });
    }
  }

  /**
   * Send filing approved notification
   * @param {Object} filing - Filing document
   */
  async sendFilingApproved(filing) {
    try {
      const msg = {
        to: filing.contactInfo?.email,
        from: { email: FROM_EMAIL, name: FROM_NAME },
        templateId: EMAIL_TEMPLATES.FILING_APPROVED,
        dynamicTemplateData: {
          filingId: filing._id.toString(),
          filingType: filing.filingType,
          jurisdiction: `${filing.jurisdiction.state}, ${filing.jurisdiction.country.toUpperCase()}`,
          approvedAt: new Date().toLocaleDateString(),
          entityName: filing.data?.entityName || filing.data?.companyName || 'N/A',
          stateFileNumber: filing.stateFileNumber || 'Pending assignment',
          documentsUrl: `${process.env.FRONTEND_URL}/filings/${filing._id}/documents`,
          trackingUrl: `${process.env.FRONTEND_URL}/filings/${filing._id}`,
          contactEmail: FROM_EMAIL
        }
      };

      if (!msg.to) {
        logger.warn('No email address for filing approved notification', { filingId: filing._id });
        return;
      }

      await sgMail.send(msg);
      logger.info('Filing approved notification sent', { 
        filingId: filing._id, 
        email: msg.to 
      });
    } catch (error) {
      logger.error('Failed to send filing approved notification', { 
        error: error.message,
        filingId: filing._id
      });
    }
  }

  /**
   * Send filing rejected notification
   * @param {Object} filing - Filing document
   * @param {string} reason - Rejection reason
   */
  async sendFilingRejected(filing, reason) {
    try {
      const msg = {
        to: filing.contactInfo?.email,
        from: { email: FROM_EMAIL, name: FROM_NAME },
        templateId: EMAIL_TEMPLATES.FILING_REJECTED,
        dynamicTemplateData: {
          filingId: filing._id.toString(),
          filingType: filing.filingType,
          jurisdiction: `${filing.jurisdiction.state}, ${filing.jurisdiction.country.toUpperCase()}`,
          rejectedAt: new Date().toLocaleDateString(),
          entityName: filing.data?.entityName || filing.data?.companyName || 'N/A',
          rejectionReason: reason || 'Please contact support for details',
          resubmitUrl: `${process.env.FRONTEND_URL}/filings/new?retry=${filing._id}`,
          trackingUrl: `${process.env.FRONTEND_URL}/filings/${filing._id}`,
          contactEmail: FROM_EMAIL
        }
      };

      if (!msg.to) {
        logger.warn('No email address for filing rejected notification', { filingId: filing._id });
        return;
      }

      await sgMail.send(msg);
      logger.info('Filing rejected notification sent', { 
        filingId: filing._id, 
        email: msg.to 
      });
    } catch (error) {
      logger.error('Failed to send filing rejected notification', { 
        error: error.message,
        filingId: filing._id
      });
    }
  }

  /**
   * Send payment receipt notification
   * @param {Object} filing - Filing document
   * @param {Object} payment - Payment details
   */
  async sendPaymentReceipt(filing, payment) {
    try {
      const msg = {
        to: filing.contactInfo?.email,
        from: { email: FROM_EMAIL, name: FROM_NAME },
        templateId: EMAIL_TEMPLATES.PAYMENT_RECEIPT,
        dynamicTemplateData: {
          filingId: filing._id.toString(),
          filingType: filing.filingType,
          paymentId: payment.paymentIntentId || payment.id,
          amount: this.formatCurrency(payment.amount || filing.fees?.total || 0),
          paidAt: new Date().toLocaleDateString(),
          entityName: filing.data?.entityName || filing.data?.companyName || 'N/A',
          stateFee: this.formatCurrency(filing.fees?.stateFee || 0),
          serviceFee: this.formatCurrency(filing.fees?.serviceFee || 0),
          receiptUrl: payment.receiptUrl || `${process.env.FRONTEND_URL}/filings/${filing._id}/receipt`,
          trackingUrl: `${process.env.FRONTEND_URL}/filings/${filing._id}`,
          contactEmail: FROM_EMAIL
        }
      };

      if (!msg.to) {
        logger.warn('No email address for payment receipt notification', { filingId: filing._id });
        return;
      }

      await sgMail.send(msg);
      logger.info('Payment receipt notification sent', { 
        filingId: filing._id, 
        email: msg.to,
        amount: payment.amount
      });
    } catch (error) {
      logger.error('Failed to send payment receipt notification', { 
        error: error.message,
        filingId: filing._id
      });
    }
  }

  /**
   * Send compliance reminder notification
   * @param {string} email - Recipient email
   * @param {Object} reminder - Reminder details
   */
  async sendComplianceReminder(email, reminder) {
    try {
      const msg = {
        to: email,
        from: { email: FROM_EMAIL, name: FROM_NAME },
        templateId: EMAIL_TEMPLATES.COMPLIANCE_REMINDER,
        dynamicTemplateData: {
          reminderType: reminder.type, // 'annual_report', 'tax_filing', 'renewal', etc.
          reminderTitle: reminder.title,
          dueDate: new Date(reminder.dueDate).toLocaleDateString(),
          daysUntilDue: reminder.daysUntilDue,
          entityName: reminder.entityName,
          jurisdiction: reminder.jurisdiction,
          description: reminder.description,
          actionRequired: reminder.actionRequired,
          urgencyLevel: reminder.urgencyLevel, // 'high', 'medium', 'low'
          filingUrl: `${process.env.FRONTEND_URL}/filings/new?category=${reminder.category}`,
          calendarUrl: this.generateCalendarUrl(reminder),
          contactEmail: FROM_EMAIL
        }
      };

      await sgMail.send(msg);
      logger.info('Compliance reminder sent', { 
        email,
        reminderType: reminder.type,
        daysUntilDue: reminder.daysUntilDue
      });
    } catch (error) {
      logger.error('Failed to send compliance reminder', { 
        error: error.message,
        email,
        reminderType: reminder.type
      });
    }
  }

  /**
   * Send document signed notification
   * @param {Object} filing - Filing document
   * @param {Object} signatureDetails - Signature completion details
   */
  async sendDocumentSigned(filing, signatureDetails) {
    try {
      const msg = {
        to: filing.contactInfo?.email,
        from: { email: FROM_EMAIL, name: FROM_NAME },
        templateId: EMAIL_TEMPLATES.DOCUMENT_SIGNED,
        dynamicTemplateData: {
          filingId: filing._id.toString(),
          filingType: filing.filingType,
          documentName: signatureDetails.documentName || 'Filing Document',
          signedAt: new Date(signatureDetails.signedAt).toLocaleDateString(),
          signerName: signatureDetails.signerName,
          entityName: filing.data?.entityName || filing.data?.companyName || 'N/A',
          nextSteps: this.getNextStepsAfterSigning(filing),
          documentUrl: `${process.env.FRONTEND_URL}/filings/${filing._id}/documents`,
          trackingUrl: `${process.env.FRONTEND_URL}/filings/${filing._id}`,
          contactEmail: FROM_EMAIL
        }
      };

      if (!msg.to) {
        logger.warn('No email address for document signed notification', { filingId: filing._id });
        return;
      }

      await sgMail.send(msg);
      logger.info('Document signed notification sent', { 
        filingId: filing._id, 
        email: msg.to 
      });
    } catch (error) {
      logger.error('Failed to send document signed notification', { 
        error: error.message,
        filingId: filing._id
      });
    }
  }

  /**
   * Send bulk compliance reminders (for scheduled jobs)
   * @param {Array} reminders - Array of reminder objects with email and reminder details
   */
  async sendBulkComplianceReminders(reminders) {
    logger.info('Sending bulk compliance reminders', { count: reminders.length });
    
    const results = {
      sent: 0,
      failed: 0,
      errors: []
    };

    // Send in batches to avoid rate limits
    const BATCH_SIZE = 100;
    for (let i = 0; i < reminders.length; i += BATCH_SIZE) {
      const batch = reminders.slice(i, i + BATCH_SIZE);
      
      await Promise.allSettled(
        batch.map(async ({ email, reminder }) => {
          try {
            await this.sendComplianceReminder(email, reminder);
            results.sent++;
          } catch (error) {
            results.failed++;
            results.errors.push({
              email,
              reminderType: reminder.type,
              error: error.message
            });
          }
        })
      );

      // Rate limiting delay between batches
      if (i + BATCH_SIZE < reminders.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    logger.info('Bulk compliance reminders completed', results);
    return results;
  }

  /**
   * Get processing time estimate based on filing type and priority
   * @param {Object} filing - Filing document
   * @returns {string} Processing time estimate
   */
  getProcessingTime(filing) {
    const priority = filing.options?.priority || 'standard';
    
    const processingTimes = {
      'same_day': '1 business day',
      '24hour': '1 business day', 
      'rush': '2-3 business days',
      'standard': '5-10 business days'
    };

    return processingTimes[priority] || '5-10 business days';
  }

  /**
   * Format currency amount
   * @param {number} amount - Amount in cents or dollars
   * @returns {string} Formatted currency string
   */
  formatCurrency(amount) {
    // Assume amount is in cents if > 100, otherwise dollars
    const dollars = amount > 100 ? amount / 100 : amount;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(dollars);
  }

  /**
   * Generate calendar URL for reminder
   * @param {Object} reminder - Reminder details
   * @returns {string} Calendar URL
   */
  generateCalendarUrl(reminder) {
    const title = encodeURIComponent(`${reminder.title} - ${reminder.entityName}`);
    const details = encodeURIComponent(reminder.description);
    const date = new Date(reminder.dueDate);
    const dateStr = date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dateStr}/${dateStr}&details=${details}`;
  }

  /**
   * Get next steps after document signing
   * @param {Object} filing - Filing document
   * @returns {string} Next steps description
   */
  getNextStepsAfterSigning(filing) {
    switch (filing.status) {
      case 'pending_submission':
        return 'Your filing will now be submitted to the state for processing.';
      case 'pending_payment':
        return 'Please complete payment to submit your filing.';
      case 'ready_for_submission':
        return 'Your filing is ready for final submission.';
      default:
        return 'Your filing is being processed. We will notify you of any updates.';
    }
  }

  /**
   * Test email configuration
   * @param {string} testEmail - Email to send test to
   * @returns {Promise<boolean>} Whether test was successful
   */
  async testEmailConfiguration(testEmail) {
    try {
      const msg = {
        to: testEmail,
        from: { email: FROM_EMAIL, name: FROM_NAME },
        subject: 'HEIR Filings - Email Configuration Test',
        text: 'This is a test email to verify SendGrid configuration is working correctly.',
        html: `
          <h2>Email Configuration Test</h2>
          <p>This is a test email to verify SendGrid configuration is working correctly.</p>
          <p>If you received this email, your notification system is properly configured.</p>
          <hr>
          <p><small>HEIR Filings Notification Service</small></p>
        `
      };

      await sgMail.send(msg);
      logger.info('Test email sent successfully', { testEmail });
      return true;
    } catch (error) {
      logger.error('Failed to send test email', { 
        error: error.message,
        testEmail 
      });
      return false;
    }
  }
}

// Create singleton instance
const notificationService = new NotificationService();

export default notificationService;