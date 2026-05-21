import crypto from 'crypto';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import { sendEmail } from './email.js';
import { sendSMS } from './sms.js';
import { createLogger } from './logger.js';
import { maskPhoneNumber, maskEmail } from './mask.js';

const logger = createLogger('OTPService');

class OTPService {
  constructor() {
    this.otpLength = 6;
    this.otpExpiry = 5 * 60 * 1000; // 5 minutes
    this.currencyFormatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    });
  }

  // Generate a random OTP code
  generateOTP(length = this.otpLength) {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < length; i++) {
      otp += digits[Math.floor(Math.random() * 10)];
    }
    return otp;
  }

  // Send OTP via Email using Brevo
  async sendEmailOTP(email, code, options = {}) {
    const { userName = 'User', contractName = 'Heir Protocol' } = options;
    
    try {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #cfb53b 0%, #8b7914 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: white; padding: 30px; border: 1px solid #e0e0e0; border-radius: 0 0 10px 10px; }
            .otp-box { background: #f5f5f5; border: 2px dashed #cfb53b; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
            .otp-code { font-size: 32px; font-weight: bold; color: #333; letter-spacing: 8px; font-family: monospace; }
            .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
            .button { display: inline-block; padding: 12px 30px; background: #cfb53b; color: white; text-decoration: none; border-radius: 5px; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🏛️ ${contractName}</h1>
              <p>Verification Required</p>
            </div>
            <div class="content">
              <h2>Hello ${userName},</h2>
              <p>Your verification code for the Dead Man's Switch is:</p>
              
              <div class="otp-box">
                <div class="otp-code">${code}</div>
                <p style="color: #666; margin-top: 10px;">This code expires in 5 minutes</p>
              </div>
              
              <div class="warning">
                <strong>⚠️ Security Notice:</strong><br>
                Never share this code with anyone. Heir Protocol will never ask for this code over phone or chat.
              </div>
              
              <p>If you didn't request this verification, please ignore this email.</p>
              
              <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
              
              <h3>What is this?</h3>
              <p>This verification ensures that you have access to this email for Proof of Life notifications. When configured, you'll receive alerts before your inheritance contract activates, allowing you to reset the timer if you're still active.</p>
            </div>
            <div class="footer">
              <p>© 2024 Heir Protocol | Secure Digital Inheritance</p>
              <p>This is an automated message, please do not reply</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const textContent = `
Heir Protocol - Verification Code

Your verification code is: ${code}

This code expires in 5 minutes.

Security Notice: Never share this code with anyone. Heir Protocol will never ask for this code over phone or chat.

If you didn't request this verification, please ignore this email.

© 2024 Heir Protocol
      `;

      const result = await sendEmail({
        to: email,
        subject: 'Heir Protocol - Verification Code',
        text: textContent,
        html: htmlContent
      });

      if (result.success) {
        logger.info('Email OTP sent', { email: maskEmail(email) });
        return { success: true };
      } else {
        logger.error('Failed to send email OTP', { error: result.error, email: maskEmail(email) });
        return { success: false, error: result.error };
      }
    } catch (error) {
      logger.error('Failed to send email OTP', { error: error.message, email: maskEmail(email) });
      return { success: false, error: error.message };
    }
  }

  // Send OTP via SMS (existing functionality)
  async sendSMSOTP(phoneNumber, code) {
    try {
      const message = `Your Heir Protocol verification code is: ${code}. This code will expire in 5 minutes.`;
      const result = await sendSMS(phoneNumber, message);
      
      if (result.success) {
        logger.info('SMS OTP sent', { phoneNumber: maskPhoneNumber(phoneNumber) });
      }
      
      return result;
    } catch (error) {
      logger.error('Failed to send SMS OTP', { error: error.message, phoneNumber: maskPhoneNumber(phoneNumber) });
      return { success: false, error: error.message };
    }
  }

  // Generate TOTP secret for authenticator apps
  generateTOTPSecret(ownerAddress, appName = 'Heir Protocol') {
    const secret = speakeasy.generateSecret({
      name: `${appName} (${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)})`,
      issuer: appName,
      length: 32
    });

    return {
      secret: secret.base32,
      url: secret.otpauth_url,
      qr: null // Will be generated separately
    };
  }

  // Generate QR code for TOTP setup
  async generateTOTPQR(otpauthUrl) {
    try {
      const qrDataUrl = await qrcode.toDataURL(otpauthUrl, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      return qrDataUrl;
    } catch (error) {
      logger.error('Failed to generate QR code', { error: error.message });
      throw error;
    }
  }

  // Verify TOTP code
  verifyTOTP(token, secret) {
    try {
      const verified = speakeasy.totp.verify({
        secret: secret,
        encoding: 'base32',
        token: token,
        window: 2 // Allow 2 intervals before/after for clock skew
      });
      return verified;
    } catch (error) {
      logger.error('Failed to verify TOTP', { error: error.message });
      return false;
    }
  }

  // Send proof of life alert via preferred method
  async sendProofOfLifeAlert(user, method, message) {
    const customMessage = message || 'WARNING: Your inheritance timer expires in 7 days. Please verify to reset.';
    
    switch (method.type) {
      case 'sms':
        return await sendSMS(
          method.identifier,
          `Heir Protocol: ${customMessage} Reply with your PIN to reset.`
        );
      
      case 'email':
        return await this.sendProofOfLifeEmail(
          method.identifier,
          user.ownerAddress,
          customMessage
        );
      
      case 'whatsapp':
        // Use WhatsApp Business API
        const whatsappService = (await import('./whatsappService.js')).default;
        return await whatsappService.sendProofOfLifeAlert(
          method.identifier,
          message
        );
      
      case 'telegram':
        // Use Telegram Bot API  
        const telegramService = (await import('./telegramService.js')).default;
        return await telegramService.sendProofOfLifeAlert(
          method.identifier,
          message
        );
      
      case 'authenticator':
        // Authenticator apps don't send alerts, user checks app
        return { success: true, passive: true };
      
      case 'passkey':
        // Passkeys are used for authentication, not alerts
        return { success: true, passive: true };
      
      default:
        return { success: false, error: 'Unknown method type' };
    }
  }

  buildWeeklyReportMessage({ weekNumber, estateValue, changePercent, streakWeeks, nextBillingDate } = {}) {
    const valueText = typeof estateValue === 'number'
      ? this.currencyFormatter.format(estateValue)
      : 'Not available';
    const changeText = typeof changePercent === 'number'
      ? `${changePercent >= 0 ? '+' : ''}${changePercent}%`
      : '+0%';
    const streakText = typeof streakWeeks === 'number' ? streakWeeks : 0;
    const nextBillingText = nextBillingDate
      ? new Date(nextBillingDate).toLocaleDateString('en-US')
      : 'Pending confirmation';

    return [
      `🛡️ Week ${weekNumber || 1} Protection Active`,
      `💰 Estate Value: ${valueText} (${changeText} this week)`,
      `🔥 Streak: ${streakText} Weeks`,
      `📆 Next Billing: ${nextBillingText}`,
      '',
      'Confirm & Protect to reset your timer.'
    ].join('\n');
  }

  // Send specialized proof of life email
  async sendProofOfLifeEmail(email, ownerAddress, message) {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .alert-header { background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: white; padding: 30px; border: 2px solid #dc3545; border-radius: 0 0 10px 10px; }
          .action-box { background: #f8f9fa; border: 2px solid #cfb53b; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
          .verify-button { display: inline-block; padding: 15px 40px; background: #cfb53b; color: #000; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 18px; }
          .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px; margin: 20px 0; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="alert-header">
            <h1>⚠️ PROOF OF LIFE REQUIRED</h1>
            <p>Inheritance Timer Alert</p>
          </div>
          <div class="content">
            <h2>Urgent Action Required</h2>
            <p><strong>${message}</strong></p>
            
            <div class="action-box">
              <p>To reset your Dead Man's Switch timer:</p>
              <a href="${process.env.FRONTEND_URL || 'https://heir.es'}/verify?address=${ownerAddress}" class="verify-button">
                VERIFY NOW
              </a>
              <p style="margin-top: 15px; color: #666;">Or reply to this email with your 4-digit PIN</p>
            </div>
            
            <div class="warning">
              <strong>What happens if you don't respond?</strong><br>
              After the timer expires, your beneficiaries will be able to claim their inheritance according to your smart contract settings.
            </div>
            
            <p>If you're unable to respond, your designated beneficiaries will be notified after the grace period.</p>
          </div>
          <div class="footer">
            <p>© 2024 Heir Protocol | Secure Digital Inheritance</p>
            <p>Contract: ${ownerAddress}</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const textContent = `
HEIR PROTOCOL - PROOF OF LIFE REQUIRED

${message}

To reset your Dead Man's Switch timer, visit:
${process.env.FRONTEND_URL || 'https://heir.es'}/verify?address=${ownerAddress}

Or reply to this email with your 4-digit PIN.

Contract: ${ownerAddress}

© 2024 Heir Protocol
    `;

    try {
      await sendEmail({
        to: email,
        subject: '⚠️ Heir Protocol - Proof of Life Required',
        text: textContent,
        html: htmlContent
      });
      
      logger.info('Proof of life email sent', { email: maskEmail(email), ownerAddress });
      return { success: true };
    } catch (error) {
      logger.error('Failed to send proof of life email', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  // Generate recovery codes
  generateRecoveryCodes(count = 8) {
    const codes = [];
    for (let i = 0; i < count; i++) {
      const code = crypto.randomBytes(4).toString('hex').toUpperCase();
      codes.push(`${code.slice(0, 4)}-${code.slice(4)}`);
    }
    return codes;
  }
}

export default new OTPService();
