import fetch from 'node-fetch';
import crypto from 'crypto';
import { createLogger } from './logger.js';

const logger = createLogger('WhatsAppService');

class WhatsAppService {
  constructor() {
    // WhatsApp Business API configuration
    this.apiUrl = process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    this.businessAccountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
    this.webhookVerifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
    
    // Check if WhatsApp is configured
    this.isConfigured = !!(this.phoneNumberId && this.accessToken);
    
    if (!this.isConfigured) {
      logger.warn('WhatsApp Business API not configured. Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN');
    }
  }

  /**
   * Send OTP via WhatsApp using a template message
   * @param {string} to - Recipient phone number in E.164 format
   * @param {string} otp - The OTP code to send
   * @param {object} options - Additional options
   */
  async sendOTP(to, otp, options = {}) {
    if (!this.isConfigured) {
      return { 
        success: false, 
        error: 'WhatsApp Business API not configured' 
      };
    }

    try {
      // Format phone number (remove + if present)
      const phoneNumber = to.replace(/^\+/, '');
      
      // WhatsApp template message for OTP
      // Note: You need to create and get this template approved by Meta
      const message = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'template',
        template: {
          name: 'heir_otp_verification', // Your approved template name
          language: {
            code: 'en'
          },
          components: [
            {
              type: 'body',
              parameters: [
                {
                  type: 'text',
                  text: otp
                },
                {
                  type: 'text',
                  text: '5 minutes' // Expiry time
                }
              ]
            },
            {
              type: 'button',
              sub_type: 'url',
              index: '0',
              parameters: [
                {
                  type: 'text',
                  text: otp // For deep link if configured
                }
              ]
            }
          ]
        }
      };

      const response = await fetch(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(message)
        }
      );

      const data = await response.json();

      if (response.ok && data.messages) {
        logger.info('WhatsApp OTP sent', { 
          to: phoneNumber, 
          messageId: data.messages[0].id 
        });
        
        return { 
          success: true, 
          messageId: data.messages[0].id 
        };
      } else {
        logger.error('WhatsApp API error', { error: data.error });
        return { 
          success: false, 
          error: data.error?.message || 'Failed to send WhatsApp message' 
        };
      }
    } catch (error) {
      logger.error('WhatsApp send failed', { error: error.message });
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Send proof of life alert via WhatsApp
   * @param {string} to - Recipient phone number
   * @param {string} message - Alert message
   * @param {object} options - Additional options
   */
  async sendProofOfLifeAlert(to, message, options = {}) {
    if (!this.isConfigured) {
      return { 
        success: false, 
        error: 'WhatsApp Business API not configured' 
      };
    }

    try {
      const phoneNumber = to.replace(/^\+/, '');
      
      // Use interactive message with buttons for better UX
      const whatsappMessage = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'interactive',
        interactive: {
          type: 'button',
          header: {
            type: 'text',
            text: '⚠️ HEIR PROTOCOL ALERT'
          },
          body: {
            text: message
          },
          footer: {
            text: 'Reply with your PIN to reset timer'
          },
          action: {
            buttons: [
              {
                type: 'reply',
                reply: {
                  id: 'verify_alive',
                  title: 'I\'m Alive'
                }
              },
              {
                type: 'reply',
                reply: {
                  id: 'need_help',
                  title: 'Need Help'
                }
              }
            ]
          }
        }
      };

      const response = await fetch(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(whatsappMessage)
        }
      );

      const data = await response.json();

      if (response.ok && data.messages) {
        logger.info('WhatsApp alert sent', { 
          to: phoneNumber, 
          messageId: data.messages[0].id 
        });
        
        return { 
          success: true, 
          messageId: data.messages[0].id 
        };
      } else {
        logger.error('WhatsApp alert failed', { error: data.error });
        return { 
          success: false, 
          error: data.error?.message || 'Failed to send alert' 
        };
      }
    } catch (error) {
      logger.error('WhatsApp alert error', { error: error.message });
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  /**
   * Verify webhook signature from WhatsApp
   * @param {string} signature - X-Hub-Signature-256 header
   * @param {string} body - Raw request body
   */
  verifyWebhookSignature(signature, body) {
    if (!this.accessToken) return false;
    
    const expectedSignature = crypto
      .createHmac('sha256', this.accessToken)
      .update(body)
      .digest('hex');
    
    return signature === `sha256=${expectedSignature}`;
  }

  /**
   * Handle incoming WhatsApp webhook
   * @param {object} body - Webhook body
   */
  async handleWebhook(body) {
    try {
      // Extract message data
      const entry = body.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      
      if (!value) {
        logger.warn('Invalid webhook payload');
        return { processed: false };
      }

      // Handle different message types
      if (value.messages) {
        for (const message of value.messages) {
          await this.processIncomingMessage(message, value.metadata);
        }
      }

      // Handle status updates
      if (value.statuses) {
        for (const status of value.statuses) {
          await this.processStatusUpdate(status);
        }
      }

      return { processed: true };
    } catch (error) {
      logger.error('Webhook processing failed', { error: error.message });
      return { processed: false, error: error.message };
    }
  }

  /**
   * Process incoming WhatsApp message
   * @private
   */
  async processIncomingMessage(message, metadata) {
    const from = message.from;
    const messageType = message.type;
    
    logger.info('Incoming WhatsApp message', { 
      from, 
      type: messageType,
      id: message.id 
    });

    // Handle text messages (PIN responses)
    if (messageType === 'text') {
      const text = message.text.body;
      
      // Check if this is a PIN response
      if (/^\d{4}$/.test(text)) {
        // This looks like a PIN
        await this.handlePinVerification(from, text);
      }
    }

    // Handle button responses
    if (messageType === 'interactive') {
      const buttonId = message.interactive.button_reply?.id;
      
      if (buttonId === 'verify_alive') {
        // Send PIN request
        await this.requestPin(from);
      } else if (buttonId === 'need_help') {
        // Send help message
        await this.sendHelpMessage(from);
      }
    }

    // Mark message as read
    await this.markAsRead(message.id);
  }

  /**
   * Handle PIN verification
   * @private
   */
  async handlePinVerification(from, pin) {
    // Import the verification handler
    const { verifyProofOfLife } = await import('./sms.js');
    
    // Format phone number with +
    const phoneNumber = `+${from}`;
    
    // Verify PIN using existing logic
    const result = await verifyProofOfLife(phoneNumber, pin);
    
    if (result.success) {
      // Send success message
      await this.sendTextMessage(
        from,
        '✅ Verified! Your Dead Man\'s Switch timer has been reset. Stay safe! 🛡️'
      );
    } else {
      // Send failure message
      await this.sendTextMessage(
        from,
        '❌ Incorrect PIN. Please try again or contact support if you need help.'
      );
    }
  }

  /**
   * Send simple text message
   * @private
   */
  async sendTextMessage(to, text) {
    if (!this.isConfigured) return;

    try {
      const response = await fetch(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: to.replace(/^\+/, ''),
            type: 'text',
            text: { body: text }
          })
        }
      );

      const data = await response.json();
      return data;
    } catch (error) {
      logger.error('Failed to send text message', { error: error.message });
    }
  }

  /**
   * Request PIN from user
   * @private
   */
  async requestPin(to) {
    await this.sendTextMessage(
      to,
      'Please reply with your 4-digit PIN to confirm you are alive and reset your inheritance timer.'
    );
  }

  /**
   * Send help message
   * @private
   */
  async sendHelpMessage(to) {
    await this.sendTextMessage(
      to,
      'If you\'re having trouble, please:\n' +
      '1. Make sure you\'re using the correct 4-digit PIN\n' +
      '2. Visit https://heir.es/help for assistance\n' +
      '3. Contact support@heir.es if you need immediate help'
    );
  }

  /**
   * Mark message as read
   * @private
   */
  async markAsRead(messageId) {
    if (!this.isConfigured) return;

    try {
      await fetch(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            status: 'read',
            message_id: messageId
          })
        }
      );
    } catch (error) {
      logger.error('Failed to mark as read', { error: error.message });
    }
  }

  /**
   * Process status update
   * @private
   */
  async processStatusUpdate(status) {
    logger.info('WhatsApp status update', {
      id: status.id,
      status: status.status,
      recipient: status.recipient_id,
      timestamp: status.timestamp
    });
    
    // You can implement additional logic here
    // e.g., update database, trigger notifications, etc.
  }
}

export default new WhatsAppService();