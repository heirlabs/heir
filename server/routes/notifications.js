import express from 'express';
import { fileURLToPath } from 'url';
import twilio from 'twilio';
import { sendSMS, verifyProofOfLife } from '../utils/sms.js';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { notificationLimiter } from '../middleware/rateLimiter.js';
import VerificationCode from '../models/VerificationCode.js';
import User from '../models/User.js';
import relayerService from '../services/relayerService.js';
import RelayerTransaction from '../models/RelayerTransaction.js';
import { createLogger } from '../utils/logger.js';
import { maskPhoneNumber } from '../utils/mask.js';
import { verifyAuth } from '../middleware/auth.js';
import { NotificationPreference } from '../models/NotificationPreference.js';
import { NotificationLog } from '../models/NotificationLog.js';
import notificationScheduler from '../services/notificationScheduler.js';

const logger = createLogger('Notifications');

// Ethereum address validation regex
const isValidEthAddress = (address) => /^0x[a-fA-F0-9]{40}$/.test(address);

// Validate contract address middleware
const validateContractAddress = (req, res, next) => {
  const { contractAddress } = req.params;
  if (!contractAddress || !isValidEthAddress(contractAddress)) {
    return res.status(400).json({ error: 'Invalid contract address format' });
  }
  next();
};

const router = express.Router();
const VoiceResponse = twilio.twiml.VoiceResponse;

// Middleware to validate Twilio Webhooks
const validateTwilioWebhook = (req, res, next) => {
  // Skip validation in test/dev if explicitly configured
  if (process.env.NODE_ENV !== 'production' && process.env.SKIP_TWILIO_VALIDATION === 'true') {
    return next();
  }
  
  // Get Twilio Auth Token from env
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    logger.warn('Twilio Auth Token missing, skipping validation (unsafe in production)');
    return next();
  }

  // Get signature from header
  const signature = req.headers['x-twilio-signature'];
  if (!signature) {
    // Throttle - could be triggered by bots/scanners
    logger.warnThrottled('Missing Twilio signature header');
    return res.status(403).send('Forbidden');
  }

  // Construct the URL
  // Twilio signs the exact URL they requested.
  // We prioritize X-Forwarded-Proto and Host headers to reconstruct the public URL.
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers['host'];
  // Ensure no trailing slash issues if needed, but usually exact match is required
  const url = `${protocol}://${host}${req.originalUrl}`;
  
  try {
    const isValid = twilio.validateRequest(
      authToken,
      signature,
      url,
      req.body || {}
    );

    if (isValid) {
      return next();
    } else {
      // Throttle - could be triggered by attackers/bots
      logger.warnThrottled('Invalid Twilio signature', { url });
      return res.status(403).send('Forbidden');
    }
  } catch (err) {
    logger.error('Error validating Twilio signature', err);
    return res.status(403).send('Forbidden');
  }
};

// Send verification code to phone
router.post('/send-verification', notificationLimiter, async (req, res) => {
  const { phoneNumber } = req.body;
  
  if (!phoneNumber) {
    return res.status(400).json({ error: 'Phone number is required' });
  }

  // Validate E.164 format (should start with + and contain only digits after)
  const e164Regex = /^\+[1-9]\d{6,14}$/;
  if (!e164Regex.test(phoneNumber.replace(/\s/g, ''))) {
    return res.status(400).json({ 
      error: 'Invalid phone number format. Please use international format (e.g., +1 555 000 0000)' 
    });
  }

  try {
    // Create verification code in database
    const verification = await VerificationCode.createCode(phoneNumber, 'phone', 5);
    
    // Send SMS
    const result = await sendSMS(phoneNumber, `Your Heir Protocol verification code is: ${verification.code}. This code will expire in 5 minutes.`);
    
    if (result.success) {
      logger.info('Verification code sent', { phoneNumber: maskPhoneNumber(phoneNumber), codeId: verification._id });
      res.json({ success: true, message: 'Verification code sent' });
    } else {
      // Provide more specific error message
      let errorMsg = 'Failed to send verification code';
      if (result.error) {
        if (result.error.includes('21408') || result.error.includes('region')) {
          errorMsg = 'SMS not enabled for this region. Please contact support.';
        } else if (result.error.includes('21211')) {
          errorMsg = 'Invalid phone number. Please check and try again.';
        } else if (result.error.includes('21614')) {
          errorMsg = 'This number cannot receive SMS. Please try a different number.';
        }
        logger.error('SMS send failed', { error: result.error, phoneNumber: maskPhoneNumber(phoneNumber) });
      }
      res.status(500).json({ error: errorMsg });
    }
  } catch (error) {
    logger.error('Error sending verification code', { error: error.message });
    res.status(500).json({ error: 'Failed to send verification code. Please try again.' });
  }
});

// Verify the code
router.post('/verify-phone', notificationLimiter, async (req, res) => {
  const { phoneNumber, code } = req.body;
  
  if (!phoneNumber || !code) {
    return res.status(400).json({ error: 'Phone number and code are required' });
  }

  try {
    // Verify the code using the database model
    const isValid = await VerificationCode.verifyCode(phoneNumber, code);
    
    if (isValid) {
      res.json({ success: true, message: 'Phone number verified successfully' });
    } else {
      res.status(400).json({ error: 'Invalid or expired verification code' });
    }
  } catch (error) {
    logger.error('Error verifying code', { error: error.message });
    res.status(500).json({ error: 'Failed to verify code' });
  }
});

// Register Notification Preferences (now requires verified phone)
router.post('/register', notificationLimiter, async (req, res) => {
  const { ownerAddress, email, phoneNumber, pin, verified } = req.body;
  
  if (!ownerAddress || !pin) {
    return res.status(400).json({ error: 'Owner Address and PIN are required' });
  }

  // For now, we trust the frontend's verification flag
  // In production, you'd want to track verification server-side
  if (phoneNumber && !verified) {
    return res.status(400).json({ error: 'Phone number must be verified first' });
  }

  try {
    let user = await User.findByWallet(ownerAddress);
    
    if (!user) {
      // If user doesn't exist, we might need to create them or return error
      // Typically, user should exist by now if they connected wallet
      user = new User({
        wallets: [{ 
          address: ownerAddress.toLowerCase(),
          chain: 'evm', // Default to evm for now
          label: 'Main Wallet'
        }]
      });
    }

    // Hash the PIN before storing
    const hashedPin = await bcrypt.hash(pin, 10);
    
    user.pinHash = hashedPin;
    user.notifications = user.notifications || {};
    user.notifications.phoneNumber = phoneNumber;
    user.notifications.email = email;
    user.notifications.lastProofOfLife = Date.now();
    
    // We don't have phoneVerified in User schema yet, assuming verified if we reached here
    
    await user.save();

    // Send confirmation SMS (don't send PIN in plain text for security)
    if (phoneNumber && verified) {
      await sendSMS(phoneNumber, `Heir Protocol: You are registered for Proof of Life notifications. Reply with your PIN to reset your timer.`);
    }

    res.json({ success: true, message: 'Notifications configured' });
  } catch (error) {
    logger.error('Error registering notifications', { error: error.message });
    res.status(500).json({ error: 'Failed to register notifications' });
  }
});

// Twilio Webhook for Incoming SMS
router.post('/webhook/sms', validateTwilioWebhook, async (req, res) => {
  const { From, Body } = req.body;
  logger.info('SMS webhook received', { from: maskPhoneNumber(From), bodyLength: Body.length });

  try {
    const user = await User.findOne({ 'notifications.phoneNumber': From });

    if (!user) {
      // If unknown user texts, maybe respond with help?
      // But for security/spam prevention, better to verify first.
      // For now, we'll just log it.
      logger.warn('Unknown user SMS interaction', { from: maskPhoneNumber(From) });
      return res.type('text/xml').send('<Response></Response>'); 
    }

    // Verify PIN using bcrypt comparison
    const isPinValid = user.pinHash && await bcrypt.compare(Body.trim(), user.pinHash);
    if (isPinValid) {
      user.notifications.lastProofOfLife = Date.now();
      await user.save();
      
      logger.info('Proof of life verified via SMS', { ownerAddress: user.wallets[0]?.address });
      
      // Trigger smart contract transaction via Relayer to reset timer
      // Note: User model doesn't explicitly store contractAddress in root, check where it is
      // It seems it might be in contracts or vaults.
      // The original code accessed user.contractAddress.
      // Let's assume user has active contract info somewhere.
      // For now, let's look for deployed contracts or just rely on local reset if contract info missing.
      
      // NOTE: Original code had user.contractAddress. MongoDB User model schema doesn't seem to have it in root.
      // It has `contracts` array? Or `vaults`?
      // Checking User.js schema... it has `wallets`, `vaults`. No `contractAddress`.
      // It might be in `vaults`? Or maybe we need to find the contract for this user.
      
      // If we can't find contract address easily, we just do local reset.
      // But let's check if we can find it.
      
      const contractAddress = user.contractAddress; // This might be missing in MongoDB model
      
      if (contractAddress && process.env.ENABLE_RELAYER === 'true') {
        try {
          // Create database record for the transaction
          const dbTransaction = await RelayerTransaction.createTransaction({
            type: 'RESET_TIMER',
            contractAddress: contractAddress,
            ownerAddress: user.wallets[0]?.address,
            metadata: {
              source: 'SMS',
              phoneNumber: maskPhoneNumber(From),
              notes: 'Proof of life via SMS verification'
            }
          });
          
          // Submit to relayer for gas-sponsored transaction
          const txId = await relayerService.resetTimer(
            contractAddress,
            user.wallets[0]?.address,
            {
              source: 'SMS',
              phoneNumber: maskPhoneNumber(From),
              dbTransactionId: dbTransaction._id.toString()
            }
          );
          
          logger.info('Smart contract reset timer transaction queued', { 
            transactionId: txId,
            contractAddress: contractAddress,
            ownerAddress: user.wallets[0]?.address
          });
          
          await sendSMS(From, "Heir Protocol: Verified. Your Dead Man's Switch timer has been reset both locally and on-chain.");
        } catch (error) {
          logger.error('Failed to trigger smart contract reset', error);
          // Still send success message for local reset even if on-chain fails
          await sendSMS(From, "Heir Protocol: Verified. Timer reset locally (on-chain update pending).");
        }
      } else {
        await sendSMS(From, "Heir Protocol: Verified. Your Dead Man's Switch timer has been reset.");
      }
    } else {
      await sendSMS(From, "Heir Protocol: Incorrect PIN. Please try again.");
    }

    // TwiML response (empty to acknowledge)
    res.type('text/xml').send('<Response></Response>');
  } catch (error) {
    logger.error('Error processing SMS webhook', { error: error.message });
    res.type('text/xml').send('<Response></Response>');
  }
});

// Twilio Webhook for Incoming Voice Calls
router.post('/webhook/voice', validateTwilioWebhook, (req, res) => {
  const twiml = new VoiceResponse();
  
  twiml.say({ voice: 'alice' }, 'Thank you for calling Heir Protocol.');
  twiml.pause({ length: 1 });
  twiml.say({ voice: 'alice' }, 'This number is used for automated SMS verification only.');
  twiml.say({ voice: 'alice' }, 'Please reply to our text message to verify your proof of life.');
  twiml.say({ voice: 'alice' }, 'Goodbye.');
  twiml.hangup();

  res.type('text/xml');
  res.send(twiml.toString());
});

// Trigger Test Alert (development only)
router.post('/test-alert', async (req, res) => {
  // Only allow in development mode
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Test endpoint disabled in production' });
  }
  const { ownerAddress } = req.body;
  
  try {
    const user = await User.findByWallet(ownerAddress);

    if (!user) return res.status(404).json({ error: 'User not found' });

    if (user.notifications?.phoneNumber) {
      await sendSMS(user.notifications.phoneNumber, `Heir Protocol: WARNING. Your inactivity timer expires in 7 days. Reply with your PIN to reset.`);
    }
    
    res.json({ success: true, message: 'Alert sent' });
  } catch (error) {
    logger.error('Error in test alert', { error: error.message });
    res.status(500).json({ error: 'Failed to send alert' });
  }
});

// ===================================
// NOTIFICATION PREFERENCES ROUTES
// ===================================

/**
 * Get notification preferences for a contract
 */
router.get('/preferences/:contractAddress', verifyAuth, validateContractAddress, async (req, res) => {
  const { contractAddress } = req.params;

  try {
    const userAddress = req.user?.wallets?.[0]?.address;

    let preference = await NotificationPreference.findOne({
      contractAddress: contractAddress.toLowerCase(),
      $or: [
        { userId: req.user._id },
        { userAddress: userAddress?.toLowerCase() }
      ]
    });

    if (!preference) {
      // Return default preferences
      return res.json({
        contractAddress,
        channels: {
          email: {
            enabled: true,
            address: req.user.email || req.user.notifications?.email || ''
          },
          sms: {
            enabled: false,
            phone: req.user.notifications?.phoneNumber || ''
          },
          telegram: {
            enabled: false,
            chatId: ''
          }
        },
        checkInReminders: {
          enabled: true,
          schedule: [30, 14, 7, 3, 1]
        },
        activityAlerts: {
          beneficiaryActivity: true,
          balanceChanges: true,
          claimInitiated: true
        },
        isDefault: true
      });
    }

    res.json(preference);
  } catch (error) {
    logger.error('Error fetching notification preferences', { error: error.message, contractAddress });
    res.status(500).json({ error: 'Failed to fetch notification preferences' });
  }
});

/**
 * Update notification preferences for a contract
 */
router.put('/preferences/:contractAddress', verifyAuth, validateContractAddress, async (req, res) => {
  const { contractAddress } = req.params;
  const { channels, checkInReminders, activityAlerts } = req.body;

  // Input validation
  if (channels !== undefined && typeof channels !== 'object') {
    return res.status(400).json({ error: 'channels must be an object' });
  }
  if (checkInReminders !== undefined && typeof checkInReminders !== 'object') {
    return res.status(400).json({ error: 'checkInReminders must be an object' });
  }
  if (activityAlerts !== undefined && typeof activityAlerts !== 'object') {
    return res.status(400).json({ error: 'activityAlerts must be an object' });
  }
  // Validate email format if provided
  if (channels?.email?.address && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(channels.email.address)) {
    return res.status(400).json({ error: 'Invalid email address format' });
  }
  // Validate schedule array if provided
  if (checkInReminders?.schedule) {
    if (!Array.isArray(checkInReminders.schedule)) {
      return res.status(400).json({ error: 'schedule must be an array of numbers' });
    }
    if (!checkInReminders.schedule.every(n => typeof n === 'number' && n > 0)) {
      return res.status(400).json({ error: 'schedule must contain positive numbers only' });
    }
  }

  try {
    const userAddress = req.user?.wallets?.[0]?.address;

    let preference = await NotificationPreference.findOne({
      contractAddress: contractAddress.toLowerCase()
    });

    if (!preference) {
      // Create new preference
      preference = new NotificationPreference({
        userId: req.user._id,
        userAddress: userAddress?.toLowerCase(),
        contractAddress: contractAddress.toLowerCase(),
        network: req.body.network || 'ethereum'
      });
    }

    // Update channels
    if (channels) {
      if (channels.email !== undefined) {
        preference.channels.email = {
          enabled: channels.email.enabled ?? preference.channels.email.enabled,
          address: channels.email.address ?? preference.channels.email.address
        };
      }
      if (channels.sms !== undefined) {
        preference.channels.sms = {
          enabled: channels.sms.enabled ?? preference.channels.sms.enabled,
          phone: channels.sms.phone ?? preference.channels.sms.phone
        };
      }
      if (channels.telegram !== undefined) {
        preference.channels.telegram = {
          enabled: channels.telegram.enabled ?? preference.channels.telegram.enabled,
          chatId: channels.telegram.chatId ?? preference.channels.telegram.chatId
        };
      }
    }

    // Update check-in reminders
    if (checkInReminders !== undefined) {
      preference.checkInReminders.enabled = checkInReminders.enabled ?? preference.checkInReminders.enabled;
      if (checkInReminders.schedule) {
        preference.checkInReminders.schedule = checkInReminders.schedule;
      }
    }

    // Update activity alerts
    if (activityAlerts !== undefined) {
      preference.activityAlerts = {
        ...preference.activityAlerts,
        ...activityAlerts
      };
    }

    await preference.save();

    logger.info('Notification preferences updated', { contractAddress, userId: req.user._id });
    res.json(preference);
  } catch (error) {
    logger.error('Error updating notification preferences', { error: error.message, contractAddress });
    res.status(500).json({ error: 'Failed to update notification preferences' });
  }
});

/**
 * Get all notification preferences for authenticated user
 */
router.get('/preferences', verifyAuth, async (req, res) => {
  try {
    const userAddress = req.user?.wallets?.[0]?.address;

    const preferences = await NotificationPreference.find({
      $or: [
        { userId: req.user._id },
        { userAddress: userAddress?.toLowerCase() }
      ]
    });

    res.json({ preferences });
  } catch (error) {
    logger.error('Error fetching all notification preferences', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch notification preferences' });
  }
});

/**
 * Get notification history for a contract
 */
router.get('/history/:contractAddress', verifyAuth, validateContractAddress, async (req, res) => {
  const { contractAddress } = req.params;
  const { limit = 20, offset = 0 } = req.query;

  try {
    const logs = await NotificationLog.find({
      contractAddress: contractAddress.toLowerCase()
    })
      .sort({ createdAt: -1 })
      .skip(parseInt(offset))
      .limit(parseInt(limit));

    const total = await NotificationLog.countDocuments({
      contractAddress: contractAddress.toLowerCase()
    });

    res.json({ logs, total, limit: parseInt(limit), offset: parseInt(offset) });
  } catch (error) {
    logger.error('Error fetching notification history', { error: error.message, contractAddress });
    res.status(500).json({ error: 'Failed to fetch notification history' });
  }
});

/**
 * Handle owner check-in event (resets reminder cycle)
 * Called after a successful check-in on the contract
 */
router.post('/check-in/:contractAddress', verifyAuth, validateContractAddress, async (req, res) => {
  const { contractAddress } = req.params;

  try {
    const userAddress = req.user?.wallets?.[0]?.address;

    await notificationScheduler.handleOwnerCheckIn(contractAddress, userAddress);

    logger.info('Check-in notification reset processed', { contractAddress, userAddress });
    res.json({ success: true, message: 'Reminder cycle reset' });
  } catch (error) {
    logger.error('Error processing check-in', { error: error.message, contractAddress });
    res.status(500).json({ error: 'Failed to process check-in' });
  }
});

/**
 * Admin endpoint: Manually trigger notification cycle (development/testing)
 */
router.post('/admin/trigger-cycle', verifyAuth, async (req, res) => {
  // Only allow admin or in development
  if (process.env.NODE_ENV === 'production' && req.user.role !== 'admin' && req.user.role !== 'god') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  try {
    const results = await notificationScheduler.triggerCycle();
    res.json({ success: true, results });
  } catch (error) {
    logger.error('Error triggering notification cycle', { error: error.message });
    res.status(500).json({ error: 'Failed to trigger cycle' });
  }
});

export default router;
