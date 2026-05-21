import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import crypto from 'crypto';
import { getSecret } from '../config/secrets.js';
import { createLogger } from '../utils/logger.js';
import User from '../models/User.js';

const logger = createLogger('TwoFactorService');

/**
 * Production 2FA service with TOTP, backup codes, and SMS fallback
 */
class TwoFactorService {
  constructor() {
    this.appName = 'HEIR.ES';
    this.issuer = 'heir.es';
    this.window = 2; // Allow 2 time steps (±60 seconds)
    this.backupCodeCount = 10;
  }

  /**
   * Setup TOTP for a user
   */
  async setupTOTP(user) {
    try {
      // Generate secret
      const secret = speakeasy.generateSecret({
        name: `${this.appName} (${user.email})`,
        issuer: this.issuer,
        length: 32
      });

      // Generate backup codes
      const backupCodes = this.generateBackupCodes();

      // Store temporary secret (not activated until verified)
      await User.findByIdAndUpdate(user._id, {
        'security.twoFactor.tempSecret': secret.base32,
        'security.twoFactor.backupCodes': backupCodes.map(code => ({
          code: this.hashBackupCode(code),
          used: false,
          createdAt: new Date()
        })),
        'security.twoFactor.setupStartedAt': new Date()
      });

      // Generate QR code
      const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

      logger.info('2FA setup initiated', {
        userId: user._id,
        email: user.email
      });

      return {
        secret: secret.base32,
        qrCode: qrCodeUrl,
        manualEntryKey: secret.base32,
        backupCodes: backupCodes // Show only during setup
      };
    } catch (error) {
      logger.error('Failed to setup TOTP', {
        error: error.message,
        userId: user._id
      });
      throw new Error('2FA setup failed');
    }
  }

  /**
   * Verify TOTP token during setup
   */
  async verifySetup(user, token) {
    try {
      const tempSecret = user.security?.twoFactor?.tempSecret;
      if (!tempSecret) {
        throw new Error('No 2FA setup in progress');
      }

      // Verify the token
      const verified = speakeasy.totp.verify({
        secret: tempSecret,
        encoding: 'base32',
        token: token.toString(),
        window: this.window
      });

      if (!verified) {
        logger.warn('Invalid 2FA token during setup', {
          userId: user._id,
          token: token.slice(0, 3) + '***'
        });
        return { valid: false, reason: 'Invalid verification code' };
      }

      // Activate 2FA
      await User.findByIdAndUpdate(user._id, {
        'security.twoFactor.enabled': true,
        'security.twoFactor.secret': tempSecret,
        'security.twoFactor.activatedAt': new Date(),
        'security.twoFactor.method': 'totp',
        $unset: { 'security.twoFactor.tempSecret': 1 }
      });

      logger.info('2FA activated successfully', {
        userId: user._id,
        email: user.email
      });

      return { 
        valid: true, 
        activated: true,
        message: '2FA has been successfully activated'
      };
    } catch (error) {
      logger.error('Failed to verify 2FA setup', {
        error: error.message,
        userId: user._id
      });
      throw error;
    }
  }

  /**
   * Verify 2FA token for authentication
   */
  async verifyToken(user, token, options = {}) {
    try {
      if (!user.security?.twoFactor?.enabled) {
        return { valid: false, reason: '2FA not enabled for user' };
      }

      const secret = user.security.twoFactor.secret;
      if (!secret) {
        return { valid: false, reason: '2FA not properly configured' };
      }

      // Check if it's a backup code
      if (token.length === 8 && /^[A-Z0-9]{8}$/.test(token)) {
        return await this.verifyBackupCode(user, token);
      }

      // Verify TOTP token
      const verified = speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token: token.toString(),
        window: this.window,
        time: options.time // For testing
      });

      if (verified) {
        // Update last used timestamp
        await User.findByIdAndUpdate(user._id, {
          'security.twoFactor.lastUsed': new Date()
        });

        logger.info('2FA token verified successfully', {
          userId: user._id
        });

        return { valid: true };
      } else {
        logger.warn('Invalid 2FA token', {
          userId: user._id,
          token: token.toString().slice(0, 3) + '***'
        });

        // Track failed attempts
        await this.trackFailedAttempt(user._id);

        return { valid: false, reason: 'Invalid verification code' };
      }
    } catch (error) {
      logger.error('Failed to verify 2FA token', {
        error: error.message,
        userId: user._id
      });
      throw error;
    }
  }

  /**
   * Verify backup code
   */
  async verifyBackupCode(user, code) {
    try {
      const hashedCode = this.hashBackupCode(code);
      const backupCodes = user.security?.twoFactor?.backupCodes || [];
      
      const codeIndex = backupCodes.findIndex(bc => 
        bc.code === hashedCode && !bc.used
      );

      if (codeIndex === -1) {
        logger.warn('Invalid backup code used', {
          userId: user._id,
          code: code.slice(0, 2) + '****'
        });
        return { valid: false, reason: 'Invalid or already used backup code' };
      }

      // Mark backup code as used
      backupCodes[codeIndex].used = true;
      backupCodes[codeIndex].usedAt = new Date();

      await User.findByIdAndUpdate(user._id, {
        'security.twoFactor.backupCodes': backupCodes,
        'security.twoFactor.lastBackupCodeUsed': new Date()
      });

      const remainingCodes = backupCodes.filter(bc => !bc.used).length;

      logger.info('Backup code used successfully', {
        userId: user._id,
        remainingCodes
      });

      return { 
        valid: true, 
        backupCodeUsed: true,
        remainingCodes,
        warning: remainingCodes < 3 ? 'Low backup codes remaining' : null
      };
    } catch (error) {
      logger.error('Failed to verify backup code', {
        error: error.message,
        userId: user._id
      });
      throw error;
    }
  }

  /**
   * Generate new backup codes
   */
  async regenerateBackupCodes(user) {
    try {
      if (!user.security?.twoFactor?.enabled) {
        throw new Error('2FA must be enabled to regenerate backup codes');
      }

      const backupCodes = this.generateBackupCodes();

      await User.findByIdAndUpdate(user._id, {
        'security.twoFactor.backupCodes': backupCodes.map(code => ({
          code: this.hashBackupCode(code),
          used: false,
          createdAt: new Date()
        })),
        'security.twoFactor.backupCodesRegeneratedAt': new Date()
      });

      logger.info('Backup codes regenerated', {
        userId: user._id,
        count: backupCodes.length
      });

      return backupCodes;
    } catch (error) {
      logger.error('Failed to regenerate backup codes', {
        error: error.message,
        userId: user._id
      });
      throw error;
    }
  }

  /**
   * Disable 2FA for a user
   */
  async disable2FA(user, verificationToken) {
    try {
      if (!user.security?.twoFactor?.enabled) {
        return { success: false, reason: '2FA is not enabled' };
      }

      // Verify current 2FA token before disabling
      const verification = await this.verifyToken(user, verificationToken);
      if (!verification.valid) {
        return { success: false, reason: 'Invalid verification code' };
      }

      // Disable 2FA and clear all related data
      await User.findByIdAndUpdate(user._id, {
        'security.twoFactor.enabled': false,
        'security.twoFactor.disabledAt': new Date(),
        $unset: {
          'security.twoFactor.secret': 1,
          'security.twoFactor.backupCodes': 1,
          'security.twoFactor.tempSecret': 1
        }
      });

      logger.info('2FA disabled', {
        userId: user._id,
        email: user.email
      });

      return { success: true, message: '2FA has been disabled' };
    } catch (error) {
      logger.error('Failed to disable 2FA', {
        error: error.message,
        userId: user._id
      });
      throw error;
    }
  }

  /**
   * Get 2FA status for user
   */
  get2FAStatus(user) {
    const twoFactor = user.security?.twoFactor || {};
    
    return {
      enabled: !!twoFactor.enabled,
      method: twoFactor.method || null,
      setupInProgress: !!twoFactor.tempSecret,
      activatedAt: twoFactor.activatedAt,
      lastUsed: twoFactor.lastUsed,
      backupCodesRemaining: twoFactor.backupCodes 
        ? twoFactor.backupCodes.filter(bc => !bc.used).length 
        : 0,
      requiresBackupCodeRefresh: this.shouldRefreshBackupCodes(twoFactor)
    };
  }

  /**
   * Check if 2FA is required for operation
   */
  is2FARequired(user, operation = 'general') {
    const requirements = this.get2FARequirements(operation);
    
    if (!requirements.required) {
      return false;
    }

    // Check if user has 2FA enabled
    if (!user.security?.twoFactor?.enabled) {
      return requirements.enforced;
    }

    return true;
  }

  /**
   * Get 2FA requirements for different operations
   */
  get2FARequirements(operation) {
    const requirements = {
      general: { required: false, enforced: false },
      high_value: { required: true, enforced: true, threshold: 10000 },
      admin: { required: true, enforced: true },
      account_changes: { required: true, enforced: false },
      contract_deployment: { required: true, enforced: false },
      beneficiary_changes: { required: true, enforced: false },
      password_change: { required: true, enforced: true },
      disable_2fa: { required: true, enforced: true }
    };

    return requirements[operation] || requirements.general;
  }

  /**
   * Generate secure backup codes
   */
  generateBackupCodes() {
    const codes = [];
    for (let i = 0; i < this.backupCodeCount; i++) {
      codes.push(this.generateBackupCode());
    }
    return codes;
  }

  /**
   * Generate single backup code
   */
  generateBackupCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(crypto.randomInt(0, chars.length));
    }
    return code;
  }

  /**
   * Hash backup code for storage
   */
  hashBackupCode(code) {
    const salt = getSecret('JWT_SECRET') || 'backup-code-salt';
    return crypto
      .createHmac('sha256', salt)
      .update(code.toUpperCase())
      .digest('hex');
  }

  /**
   * Track failed 2FA attempts
   */
  async trackFailedAttempt(userId) {
    try {
      await User.findByIdAndUpdate(userId, {
        $inc: { 'security.twoFactor.failedAttempts': 1 },
        'security.twoFactor.lastFailedAttempt': new Date()
      });
    } catch (error) {
      logger.error('Failed to track failed attempt', { error: error.message, userId });
    }
  }

  /**
   * Check if backup codes need refresh
   */
  shouldRefreshBackupCodes(twoFactor) {
    if (!twoFactor.backupCodes) return true;
    
    const remainingCodes = twoFactor.backupCodes.filter(bc => !bc.used).length;
    const threeMonthsAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const lastRegenerated = twoFactor.backupCodesRegeneratedAt || twoFactor.activatedAt;
    
    return remainingCodes < 3 || (lastRegenerated && lastRegenerated < threeMonthsAgo);
  }

  /**
   * Validate 2FA token format
   */
  validateTokenFormat(token) {
    if (!token) return false;
    
    const tokenStr = token.toString().replace(/\s/g, '');
    
    // TOTP token (6 digits)
    if (/^\d{6}$/.test(tokenStr)) return true;
    
    // Backup code (8 alphanumeric characters)
    if (/^[A-Z0-9]{8}$/.test(tokenStr.toUpperCase())) return true;
    
    return false;
  }

  /**
   * Get 2FA recovery options
   */
  getRecoveryOptions(user) {
    const twoFactor = user.security?.twoFactor || {};
    
    return {
      backupCodes: {
        available: twoFactor.backupCodes?.filter(bc => !bc.used).length || 0,
        total: twoFactor.backupCodes?.length || 0
      },
      smsRecovery: {
        available: !!user.notifications?.phoneNumber,
        phoneNumber: user.notifications?.phoneNumber 
          ? user.notifications.phoneNumber.replace(/(\d{3})\d{3}(\d{4})/, '$1***$2')
          : null
      },
      emailRecovery: {
        available: !!user.email,
        email: user.email 
          ? user.email.replace(/(.{2}).*(@.*)/, '$1***$2')
          : null
      }
    };
  }
}

// Export singleton instance
const twoFactorService = new TwoFactorService();

export default twoFactorService;