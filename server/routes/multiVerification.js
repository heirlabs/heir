import express from 'express';
import UserVerification from '../models/UserVerification.js';
import VerificationCode from '../models/VerificationCode.js';
import otpService from '../utils/otpService.js';
import webauthnService from '../utils/webauthnService.js';
import { notificationLimiter } from '../middleware/rateLimiter.js';
import { createLogger } from '../utils/logger.js';
import { maskIdentifier } from '../utils/mask.js';
import crypto from 'crypto';

const logger = createLogger('MultiVerification');
const router = express.Router();
const ALLOWED_METHOD_TYPES = new Set(['email', 'sms', 'whatsapp', 'telegram', 'authenticator', 'passkey']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,4}[-\s\.]?[0-9]{1,9}$/;

// Multi-chain address validation
const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
const SOLANA_ADDRESS_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const TON_ADDRESS_REGEX = /^(EQ|UQ)[A-Za-z0-9_-]{46}$/;

// Helper to check if address is EVM (for case normalization)
const isEVMAddress = (address) => EVM_ADDRESS_REGEX.test(address);

// Helper function to validate any blockchain address
const isValidOwnerAddress = (address) => {
  if (!address || typeof address !== 'string') return false;
  return EVM_ADDRESS_REGEX.test(address) ||
         SOLANA_ADDRESS_REGEX.test(address) ||
         TON_ADDRESS_REGEX.test(address);
};

// Normalize address for storage (lowercase EVM only, preserve case for others)
const normalizeAddress = (address) => {
  if (isEVMAddress(address)) {
    return address.toLowerCase();
  }
  return address;
};

// Add a new verification method
router.post('/add-method', notificationLimiter, async (req, res) => {
  const { ownerAddress, type, identifier, metadata } = req.body;
  
  if (!ownerAddress || !type || !identifier) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (!ALLOWED_METHOD_TYPES.has(type)) {
    return res.status(400).json({ error: 'Invalid verification method type' });
  }

  if (!isValidOwnerAddress(ownerAddress)) {
    return res.status(400).json({ error: 'Invalid owner address' });
  }

  if (type === 'email' && !EMAIL_REGEX.test(identifier)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  if ((type === 'sms' || type === 'whatsapp') && !PHONE_REGEX.test(identifier)) {
    return res.status(400).json({ error: 'Invalid phone number format' });
  }

  try {
    let user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      user = new UserVerification({
        ownerAddress: normalizeAddress(ownerAddress),
        verificationMethods: []
      });
    }

    // Check if method already exists
    const existingMethod = user.verificationMethods.find(
      m => m.type === type && m.identifier === identifier
    );
    
    if (existingMethod) {
      return res.status(400).json({ error: 'Verification method already exists' });
    }

    // Add the new method (unverified)
    const newMethod = {
      type,
      identifier,
      verified: false,
      priority: user.verificationMethods.length + 1,
      metadata: metadata || {}
    };

    user.verificationMethods.push(newMethod);
    await user.save();

    logger.info('Verification method added', { ownerAddress, type, identifier });
    res.json({ success: true, method: newMethod });
  } catch (error) {
    logger.error('Error adding verification method', { 
      error: error.message, 
      stack: error.stack,
      name: error.name 
    });
    res.status(500).json({ error: 'Failed to add verification method' });
  }
});

// Send OTP to any method
router.post('/send-otp', notificationLimiter, async (req, res) => {
  const { ownerAddress, type, identifier } = req.body;
  
  if (!ownerAddress || !type || !identifier) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const method = user.verificationMethods.find(
      m => m.type === type && m.identifier === identifier
    );
    
    if (!method) {
      return res.status(404).json({ error: 'Verification method not found' });
    }

    // Generate OTP code
    const code = otpService.generateOTP();
    
    // Store code in database with TTL
    await VerificationCode.createCode(identifier, type, 5); // 5 minute expiry
    await VerificationCode.updateOne(
      { identifier, type },
      { $set: { code } }
    );

    // Send OTP based on method type
    let result;
    switch (type) {
      case 'email':
        result = await otpService.sendEmailOTP(identifier, code, {
          userName: ownerAddress.slice(0, 6) + '...' + ownerAddress.slice(-4)
        });
        break;
      
      case 'sms':
        result = await otpService.sendSMSOTP(identifier, code);
        break;
      
      case 'whatsapp':
        const whatsappService = (await import('../utils/whatsappService.js')).default;
        result = await whatsappService.sendOTP(identifier, code);
        break;
      
      case 'telegram':
        const telegramService = (await import('../utils/telegramService.js')).default;
        result = await telegramService.sendOTP(identifier, code);
        break;
      
      case 'authenticator':
        // For authenticator, we don't send OTP, user generates it
        return res.json({ 
          success: true, 
          message: 'Enter the code from your authenticator app',
          requiresAppCode: true 
        });
      
      default:
        return res.status(400).json({ error: `Unsupported method type: ${type}` });
    }

    if (result.success) {
      logger.info('OTP sent', { ownerAddress, type, identifier });
      res.json({ success: true, message: 'Verification code sent' });
    } else {
      res.status(500).json({ error: result.error || 'Failed to send verification code' });
    }
  } catch (error) {
    logger.error('Error sending OTP', { error: error.message });
    res.status(500).json({ error: 'Failed to send verification code' });
  }
});

// Verify OTP for any method
router.post('/verify-method', notificationLimiter, async (req, res) => {
  const { ownerAddress, type, identifier, code } = req.body;
  
  if (!ownerAddress || !type || !code) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // For Telegram, find method by type (identifier might be pending_ or actual Telegram ID)
    let method;
    if (type === 'telegram') {
      method = user.verificationMethods.find(m => m.type === 'telegram');
      // If identifier provided, try to match it, otherwise use any Telegram method
      if (identifier && method) {
        // Check if identifier matches or is pending
        if (method.identifier !== identifier && !method.identifier.startsWith('pending_')) {
          method = user.verificationMethods.find(
            m => m.type === 'telegram' && (m.identifier === identifier || m.identifier.startsWith('pending_'))
          );
        }
      }
    } else {
      method = user.verificationMethods.find(
        m => m.type === type && m.identifier === identifier
      );
    }
    
    if (!method) {
      return res.status(404).json({ error: 'Verification method not found' });
    }

    let isValid = false;
    let actualIdentifier = identifier || method.identifier;

    // Verify based on method type
    if (type === 'authenticator') {
      // Verify TOTP code
      if (method.metadata?.totpSecret) {
        isValid = otpService.verifyTOTP(code, method.metadata.totpSecret);
      }
    } else if (type === 'telegram') {
      // For Telegram, use the actual Telegram ID from metadata or identifier
      const telegramId = method.metadata?.telegramUserId || method.identifier.replace('pending_', '');
      actualIdentifier = telegramId;
      isValid = await VerificationCode.verifyCode(telegramId, code);
    } else {
      // Verify regular OTP code from database
      isValid = await VerificationCode.verifyCode(actualIdentifier, code);
    }

    if (isValid) {
      // Update method identifier if it was pending
      if (type === 'telegram' && method.identifier.startsWith('pending_')) {
        const telegramId = method.metadata?.telegramUserId || actualIdentifier;
        method.identifier = telegramId;
        method.metadata = method.metadata || {};
        method.metadata.telegramUserId = telegramId;
      }
      
      // Mark method as verified
      await user.verifyMethod(type, method.identifier);
      
      logger.info('Method verified', { ownerAddress, type, identifier: method.identifier });
      res.json({ success: true, message: 'Verification successful' });
    } else {
      res.status(400).json({ error: 'Invalid or expired verification code' });
    }
  } catch (error) {
    logger.error('Error verifying method', { error: error.message });
    res.status(500).json({ error: 'Failed to verify method' });
  }
});

// Set up TOTP authenticator
router.post('/authenticator/setup', notificationLimiter, async (req, res) => {
  const { ownerAddress } = req.body;
  
  if (!ownerAddress) {
    return res.status(400).json({ error: 'Owner address required' });
  }

  try {
    let user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      user = new UserVerification({
        ownerAddress: normalizeAddress(ownerAddress),
        verificationMethods: []
      });
    }

    // Generate TOTP secret
    const totpData = otpService.generateTOTPSecret(ownerAddress);
    
    // Generate QR code
    const qrCode = await otpService.generateTOTPQR(totpData.url);

    // Store secret temporarily (will be saved when verified)
    const tempSecret = totpData.secret;
    
    // Add authenticator method if not exists
    const existingAuth = user.verificationMethods.find(m => m.type === 'authenticator');
    
    if (!existingAuth) {
      user.verificationMethods.push({
        type: 'authenticator',
        identifier: `auth_${ownerAddress}`,
        verified: false,
        priority: user.verificationMethods.length + 1,
        metadata: {
          totpSecret: tempSecret // Will be encrypted in production
        }
      });
      await user.save();
    } else if (!existingAuth.verified) {
      // Update existing unverified method
      existingAuth.metadata = existingAuth.metadata || {};
      existingAuth.metadata.totpSecret = tempSecret;
      await user.save();
    } else {
      return res.status(400).json({ error: 'Authenticator already set up' });
    }

    logger.info('TOTP setup initiated', { ownerAddress });
    res.json({
      success: true,
      secret: tempSecret,
      qrCode: qrCode,
      manualEntry: totpData.url,
      message: 'Scan the QR code with your authenticator app and verify with a code'
    });
  } catch (error) {
    logger.error('Error setting up authenticator', { error: error.message });
    res.status(500).json({ error: 'Failed to set up authenticator' });
  }
});

// Remove a verification method
router.delete('/remove-method', notificationLimiter, async (req, res) => {
  const { ownerAddress, type, identifier } = req.body;
  
  if (!ownerAddress || !type || !identifier) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Find the method to remove (handle both exact match and pending identifiers)
    const methodToRemove = user.verificationMethods.find(
      m => m.type === type && (m.identifier === identifier || 
           (type === 'telegram' && (m.identifier.startsWith('pending_') || identifier.startsWith('pending_'))))
    );
    
    if (!methodToRemove) {
      logger.warn('Method not found for removal', { ownerAddress, type, identifier });
      return res.status(404).json({ error: 'Method not found' });
    }

    // Don't allow removing the last verified method
    const verifiedMethods = user.verificationMethods.filter(m => m.verified);
    if (verifiedMethods.length <= 1 && methodToRemove.verified) {
      return res.status(400).json({ error: 'Cannot remove the last verified method' });
    }

    // Remove the method
    await user.removeMethod(type, methodToRemove.identifier);
    
    logger.info('Method removed', { ownerAddress, type, identifier: methodToRemove.identifier });
    res.json({ success: true, message: 'Method removed successfully' });
  } catch (error) {
    logger.error('Error removing method', { error: error.message, stack: error.stack });
    res.status(500).json({ error: 'Failed to remove method: ' + error.message });
  }
});

// Set primary verification method
router.put('/set-primary', notificationLimiter, async (req, res) => {
  const { ownerAddress, type, identifier } = req.body;
  
  if (!ownerAddress || !type || !identifier) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const method = user.verificationMethods.find(
      m => m.type === type && m.identifier === identifier && m.verified
    );
    
    if (!method) {
      return res.status(404).json({ error: 'Verified method not found' });
    }

    // Set as primary (priority 1) and adjust others
    user.verificationMethods.forEach(m => {
      if (m.type === type && m.identifier === identifier) {
        m.priority = 1;
      } else if (m.priority === 1) {
        m.priority = 2;
      }
    });

    user.preferredMethod = type;
    await user.save();
    
    logger.info('Primary method updated', { ownerAddress, type, identifier });
    res.json({ success: true, message: 'Primary method updated' });
  } catch (error) {
    logger.error('Error setting primary method', { error: error.message });
    res.status(500).json({ error: 'Failed to set primary method' });
  }
});

// Get user's verification methods
router.get('/methods/:ownerAddress', async (req, res) => {
  const { ownerAddress } = req.params;
  
  try {
    const user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      return res.json({ methods: [] });
    }

    // Don't expose sensitive data
    const methods = user.verificationMethods.map(m => ({
      type: m.type,
      identifier: maskIdentifier(m.type, m.identifier),
      verified: m.verified,
      verifiedAt: m.verifiedAt,
      priority: m.priority
    }));

    res.json({
      methods,
      preferredMethod: user.preferredMethod,
      lastProofOfLife: user.lastProofOfLife
    });
  } catch (error) {
    logger.error('Error fetching methods', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch methods' });
  }
});

// Generate recovery codes
router.post('/recovery-codes/generate', notificationLimiter, async (req, res) => {
  const { ownerAddress } = req.body;
  
  if (!ownerAddress) {
    return res.status(400).json({ error: 'Owner address required' });
  }

  try {
    const user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate new recovery codes
    const codes = otpService.generateRecoveryCodes();
    
    // Hash and store them
    const hashedCodes = await Promise.all(
      codes.map(code => crypto.createHash('sha256').update(code).digest('hex'))
    );
    
    user.recoveryCodesHash = hashedCodes;
    await user.save();
    
    logger.info('Recovery codes generated', { ownerAddress });
    res.json({
      success: true,
      codes,
      message: 'Save these recovery codes in a safe place. They can only be used once.'
    });
  } catch (error) {
    logger.error('Error generating recovery codes', { error: error.message });
    res.status(500).json({ error: 'Failed to generate recovery codes' });
  }
});

// WebAuthn/Passkey routes

// Generate registration options for new passkey
router.post('/webauthn/register-begin', notificationLimiter, async (req, res) => {
  const { ownerAddress, userName } = req.body;
  
  if (!ownerAddress) {
    return res.status(400).json({ error: 'Owner address required' });
  }

  try {
    let user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      user = new UserVerification({
        ownerAddress: normalizeAddress(ownerAddress),
        verificationMethods: []
      });
    }

    // Check if passkey method already exists
    const existingPasskey = user.verificationMethods.find(m => m.type === 'passkey');
    if (existingPasskey && existingPasskey.verified) {
      return res.status(400).json({ error: 'Passkey already registered' });
    }

    const result = await webauthnService.generateRegistration(ownerAddress, userName);

    if (result.success) {
      logger.info('WebAuthn registration initiated', { ownerAddress });
      res.json({
        success: true,
        options: result.options,
        message: 'Follow browser prompts to create your passkey'
      });
    } else {
      res.status(500).json({ error: result.error });
    }
  } catch (error) {
    logger.error('Error initiating WebAuthn registration', { error: error.message });
    res.status(500).json({ error: 'Failed to initiate passkey registration' });
  }
});

// Complete passkey registration
router.post('/webauthn/register-complete', notificationLimiter, async (req, res) => {
  const { ownerAddress, registrationResponse } = req.body;
  
  if (!ownerAddress || !registrationResponse) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const verification = await webauthnService.verifyRegistration(ownerAddress, registrationResponse);

    if (verification.success) {
      // Remove any existing unverified passkey method
      user.verificationMethods = user.verificationMethods.filter(
        m => !(m.type === 'passkey' && !m.verified)
      );

      // Add verified passkey method
      user.verificationMethods.push({
        type: 'passkey',
        identifier: `passkey_${ownerAddress}`,
        verified: true,
        verifiedAt: new Date(),
        priority: user.verificationMethods.length + 1,
        metadata: {
          credentialID: verification.credentialData.credentialID,
          publicKey: verification.credentialData.publicKey,
          counter: verification.credentialData.counter,
          transports: verification.credentialData.transports
        }
      });

      await user.save();

      logger.info('WebAuthn registration completed', { ownerAddress });
      res.json({
        success: true,
        message: 'Passkey registered successfully',
        verified: true
      });
    } else {
      res.status(400).json({ error: verification.error });
    }
  } catch (error) {
    logger.error('Error completing WebAuthn registration', { error: error.message });
    res.status(500).json({ error: 'Failed to complete passkey registration' });
  }
});

// Generate authentication options for existing passkey
router.post('/webauthn/authenticate-begin', notificationLimiter, async (req, res) => {
  const { ownerAddress } = req.body;
  
  if (!ownerAddress) {
    return res.status(400).json({ error: 'Owner address required' });
  }

  try {
    const user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const passkeyMethod = user.verificationMethods.find(
      m => m.type === 'passkey' && m.verified
    );

    if (!passkeyMethod) {
      return res.status(404).json({ error: 'No verified passkey found' });
    }

    const result = await webauthnService.generateAuthentication(ownerAddress, passkeyMethod.metadata);

    if (result.success) {
      logger.info('WebAuthn authentication initiated', { ownerAddress });
      res.json({
        success: true,
        options: result.options,
        message: 'Follow browser prompts to authenticate with your passkey'
      });
    } else {
      res.status(500).json({ error: result.error });
    }
  } catch (error) {
    logger.error('Error initiating WebAuthn authentication', { error: error.message });
    res.status(500).json({ error: 'Failed to initiate passkey authentication' });
  }
});

// Complete passkey authentication
router.post('/webauthn/authenticate-complete', notificationLimiter, async (req, res) => {
  const { ownerAddress, authenticationResponse } = req.body;
  
  if (!ownerAddress || !authenticationResponse) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const user = await UserVerification.findByOwner(ownerAddress);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const passkeyMethod = user.verificationMethods.find(
      m => m.type === 'passkey' && m.verified
    );

    if (!passkeyMethod) {
      return res.status(404).json({ error: 'No verified passkey found' });
    }

    const verification = await webauthnService.verifyAuthentication(
      ownerAddress, 
      authenticationResponse, 
      passkeyMethod.metadata
    );

    if (verification.success) {
      // Update counter for replay protection
      passkeyMethod.metadata.counter = verification.newCounter;
      user.lastProofOfLife = new Date();
      await user.save();

      logger.info('WebAuthn authentication successful', { ownerAddress });
      res.json({
        success: true,
        message: 'Passkey authentication successful',
        lastProofOfLife: user.lastProofOfLife
      });
    } else {
      res.status(400).json({ error: verification.error });
    }
  } catch (error) {
    logger.error('Error completing WebAuthn authentication', { error: error.message });
    res.status(500).json({ error: 'Failed to complete passkey authentication' });
  }
});

// Check WebAuthn support
router.get('/webauthn/support', (req, res) => {
  res.json({
    supported: webauthnService.isSupported(),
    authenticators: webauthnService.getSupportedAuthenticators(),
    requirements: {
      https: process.env.NODE_ENV === 'production',
      browser: 'Modern browser with WebAuthn support required',
      device: 'Device with biometric authentication or security key'
    }
  });
});

// Get Telegram user ID from username
router.get('/telegram/user-id/:username', notificationLimiter, async (req, res) => {
  const { username } = req.params;
  
  if (!username) {
    return res.status(400).json({ error: 'Username required' });
  }

  try {
    const telegramService = (await import('../utils/telegramService.js')).default;
    
    if (!telegramService.isConfigured) {
      return res.status(503).json({ error: 'Telegram bot not configured' });
    }

    // Remove @ if present
    const cleanUsername = username.replace('@', '');
    
    // Try to get user info from Telegram API
    const response = await telegramService.makeRequest('getChat', {
      chat_id: `@${cleanUsername}`
    });
    
    if (response.ok && response.result) {
      res.json({
        success: true,
        userId: response.result.id,
        username: response.result.username,
        firstName: response.result.first_name,
        lastName: response.result.last_name
      });
    } else {
      res.status(404).json({ 
        error: 'User not found. Make sure the username is correct and the user has interacted with the bot.',
        hint: 'Users need to start a chat with the bot first using /start'
      });
    }
  } catch (error) {
    logger.error('Error fetching Telegram user ID', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch Telegram user ID' });
  }
});

export default router;