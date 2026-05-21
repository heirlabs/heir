import express from 'express';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import crypto from 'crypto';
import { createLogger } from '../utils/logger.js';
import User from '../models/User.js';

const logger = createLogger('Authenticator');
const router = express.Router();

// Store temporary secrets during setup (in production, use Redis or similar)
const tempSecrets = new Map();

// Generate secret and QR code for authenticator app setup
router.post('/setup', async (req, res) => {
  const { ownerAddress, appName = 'HEIR.ES Vault' } = req.body;
  
  if (!ownerAddress) {
    return res.status(400).json({ error: 'Owner address is required' });
  }

  try {
    // Generate a unique secret for this user
    const secret = speakeasy.generateSecret({
      name: `${appName} (${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)})`,
      length: 32
    });

    // Store temporarily (expires in 10 minutes)
    const setupId = crypto.randomBytes(16).toString('hex');
    tempSecrets.set(setupId, {
      secret: secret.base32,
      ownerAddress,
      createdAt: Date.now()
    });

    // Clean up old entries
    setTimeout(() => {
      tempSecrets.delete(setupId);
    }, 600000); // 10 minutes

    // Generate QR code as data URL
    const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      success: true,
      setupId,
      secret: secret.base32,
      qrCode: qrCodeDataUrl,
      manualEntry: secret.base32
    });
  } catch (error) {
    logger.error('Error setting up authenticator', error);
    res.status(500).json({ error: 'Failed to setup authenticator' });
  }
});

// Verify OTP code from authenticator app
router.post('/verify', async (req, res) => {
  const { setupId, code, ownerAddress } = req.body;

  if (!setupId || !code) {
    return res.status(400).json({ error: 'Setup ID and verification code are required' });
  }

  try {
    // Get temporary secret
    const tempData = tempSecrets.get(setupId);
    
    if (!tempData) {
      return res.status(400).json({ error: 'Setup session expired or invalid' });
    }

    // Verify the setup is for the correct owner
    if (ownerAddress && tempData.ownerAddress !== ownerAddress) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Check if setup expired (10 minutes)
    if (Date.now() - tempData.createdAt > 600000) {
      tempSecrets.delete(setupId);
      return res.status(400).json({ error: 'Setup session expired' });
    }

    // Verify the OTP code
    const verified = speakeasy.totp.verify({
      secret: tempData.secret,
      encoding: 'base32',
      token: code,
      window: 2 // Allow 2 time windows for clock drift
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    // Save to database (optional - depends on your user model)
    try {
      let user = await User.findOne({ walletAddress: tempData.ownerAddress });
      if (user) {
        user.authenticatorSecret = tempData.secret;
        user.authenticatorEnabled = true;
        await user.save();
      }
    } catch (dbError) {
      logger.warn('Could not save authenticator to user profile', dbError);
      // Continue anyway - the authenticator is still set up
    }

    // Clean up temp storage
    tempSecrets.delete(setupId);

    res.json({
      success: true,
      message: 'Authenticator verified successfully'
    });
  } catch (error) {
    logger.error('Error verifying authenticator', error);
    res.status(500).json({ error: 'Failed to verify authenticator' });
  }
});

// Verify OTP for existing setup (for proof of life)
router.post('/verify-otp', async (req, res) => {
  const { ownerAddress, code } = req.body;

  if (!ownerAddress || !code) {
    return res.status(400).json({ error: 'Owner address and code are required' });
  }

  try {
    // Get user's stored secret
    const user = await User.findOne({ walletAddress: ownerAddress });
    
    if (!user || !user.authenticatorSecret) {
      return res.status(400).json({ error: 'Authenticator not set up for this address' });
    }

    // Verify the OTP code
    const verified = speakeasy.totp.verify({
      secret: user.authenticatorSecret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    res.json({
      success: true,
      message: 'OTP verified successfully'
    });
  } catch (error) {
    logger.error('Error verifying OTP', error);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
});

// Remove authenticator setup
router.post('/remove', async (req, res) => {
  const { ownerAddress, code } = req.body;

  if (!ownerAddress || !code) {
    return res.status(400).json({ error: 'Owner address and verification code are required' });
  }

  try {
    const user = await User.findOne({ walletAddress: ownerAddress });
    
    if (!user || !user.authenticatorSecret) {
      return res.status(400).json({ error: 'Authenticator not set up for this address' });
    }

    // Verify OTP before removing
    const verified = speakeasy.totp.verify({
      secret: user.authenticatorSecret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    // Remove authenticator
    user.authenticatorSecret = undefined;
    user.authenticatorEnabled = false;
    await user.save();

    res.json({
      success: true,
      message: 'Authenticator removed successfully'
    });
  } catch (error) {
    logger.error('Error removing authenticator', error);
    res.status(500).json({ error: 'Failed to remove authenticator' });
  }
});

export default router;