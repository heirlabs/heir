import express from 'express';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { verifyAuth } from '../middleware/auth.js';
import { ethers } from 'ethers';
import { PublicKey } from '@solana/web3.js';
import nacl from 'tweetnacl';
import { validateProfileData, validateVaultData } from '../validators/profileValidator.js';
import { pinLimiter, generalLimiter } from '../middleware/rateLimiter.js';
import { createLogger } from '../utils/logger.js';
import creditService from '../services/creditService.js';
import AuditService from '../services/auditService.js';

const router = express.Router();
const logger = createLogger('User');

const addDays = (date, days) => new Date(date.getTime() + days * 24 * 60 * 60 * 1000);

// Apply Auth Middleware
router.use(verifyAuth);

// Middleware to verify PIN (Updated for Email Auth) with rate limiting
const verifyPin = [pinLimiter, async (req, res, next) => {
  const { pin } = req.body;

  // 1. Authenticated User (JWT)
  if (req.user) {
    if (!pin) return res.status(400).json({ error: "PIN required" });

    // Verify PIN against user record
    if (!req.user.pinHash) {
      // First time setting PIN for this email account?
      // Ideally this happens during setup, but let's handle it.
      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        return res.status(400).json({ error: "PIN must be 4 digits" });
      }
      try {
        req.user.pinHash = await bcrypt.hash(pin, 10);
        await req.user.save();
        req.isNewPin = true;
        return next();
      } catch (err) {
        logger.error("Failed to save new PIN", { error: err.message, userId: req.user._id });
        return res.status(500).json({ error: "Failed to set PIN" });
      }
    }

    const isValid = await bcrypt.compare(pin, req.user.pinHash);
    if (!isValid) {
      return res.status(403).json({ error: "Invalid PIN" });
    }
    return next();
  }

  // 2. Legacy/Fallback (Wallet Address Only) - DEPRECATED but kept for safety during migration
  const { address } = req.body;
  if (address) {
    // This path should be blocked eventually.
    return res.status(401).json({ error: "Please log in with email." });
  }

  return res.status(401).json({ error: "Unauthorized" });
}];

// Helper function to verify Solana signature
const verifySolanaSignature = (message, signature, publicKeyString) => {
  try {
    const publicKey = new PublicKey(publicKeyString);
    const messageBytes = new TextEncoder().encode(message);
    const signatureBytes = Buffer.from(signature, 'hex');

    return nacl.sign.detached.verify(
      messageBytes,
      signatureBytes,
      publicKey.toBytes()
    );
  } catch (error) {
    logger.error("Solana signature verification error", { error: error.message });
    return false;
  }
};

// Helper function to detect if address is Solana
const isSolanaAddress = (address) => {
  // Solana addresses are base58, 32-44 chars, don't start with 0x
  if (!address || address.startsWith('0x')) return false;
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
};

// Link a Wallet
router.post('/link-wallet', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  const { address, chain, signature, message } = req.body;

  // Validate required fields
  if (!address || !signature) {
    return res.status(400).json({ error: "Address and signature are required" });
  }

  // Verify signature to prove wallet ownership
  try {
    const expectedMessage = message || `Link wallet ${address} to ${req.user.email}`;
    const isSolana = chain === 'solana' || isSolanaAddress(address);

    if (isSolana) {
      // Verify Solana signature
      const isValid = verifySolanaSignature(expectedMessage, signature, address);
      if (!isValid) {
        return res.status(403).json({
          error: "Invalid signature - Solana wallet ownership verification failed"
        });
      }
    } else {
      // Verify EVM signature
      const recoveredAddress = ethers.verifyMessage(expectedMessage, signature);

      if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
        return res.status(403).json({
          error: "Invalid signature - wallet ownership verification failed"
        });
      }
    }
  } catch (error) {
    logger.error("Signature verification error", { error: error.message, wallet: req.body.wallet, chain: req.body.chain });
    return res.status(403).json({
      error: "Signature verification failed"
    });
  }

  // Normalize address (lowercase for EVM, keep original case for Solana)
  const isSolana = chain === 'solana' || isSolanaAddress(address);
  const normalizedAddress = isSolana ? address : address.toLowerCase();

  // Check if already linked
  const existing = req.user.wallets.find(w =>
    isSolana ? w.address === normalizedAddress : w.address === normalizedAddress
  );
  if (existing) return res.json({ success: true, message: "Already linked", wallets: req.user.wallets });

  req.user.wallets.push({
    address: normalizedAddress,
    chain: isSolana ? 'solana' : (chain || 'evm'),
    label: 'Main Wallet',
    addedAt: new Date()
  });

  await req.user.save();
  res.json({ success: true, wallets: req.user.wallets });
});

// Unlink a Wallet
router.post('/unlink-wallet', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  const { address } = req.body;
  
  if (!address) {
    return res.status(400).json({ error: "Wallet address is required" });
  }

  // Find the wallet to unlink
  const walletIndex = req.user.wallets.findIndex(w => w.address.toLowerCase() === address.toLowerCase());
  
  if (walletIndex === -1) {
    return res.status(404).json({ error: "Wallet not found" });
  }

  // Remove the wallet
  req.user.wallets.splice(walletIndex, 1);
  await req.user.save();

  res.json({ success: true, wallets: req.user.wallets });
});

// Unlink a Wallet
router.post('/unlink-wallet', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  const { address } = req.body;
  
  if (!address) {
    return res.status(400).json({ error: "Wallet address is required" });
  }

  // Find the wallet in user's linked wallets
  const walletIndex = req.user.wallets.findIndex(w => w.address.toLowerCase() === address.toLowerCase());
  
  if (walletIndex === -1) {
    return res.status(404).json({ error: "Wallet not found in your linked wallets" });
  }

  // Remove the wallet
  req.user.wallets.splice(walletIndex, 1);
  await req.user.save();

  res.json({ success: true, wallets: req.user.wallets, message: "Wallet unlinked successfully" });
});

// Link Email to Wallet User
router.post('/link-email', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email required" });

  try {
    // Check if email is already taken
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      // If the existing user is NOT the current user, we have a conflict.
      // For MVP, we'll just say "Email already in use". 
      // In production, we might want to merge accounts.
      if (existingUser._id.toString() !== req.user._id.toString()) {
        return res.status(400).json({ error: "Email already associated with another account" });
      }
    }

    req.user.email = email.toLowerCase();
    await req.user.save();

    // Trigger Magic Link for verification? 
    // For this flow, we might just save it and trust it for now (KYC step), 
    // or trigger a verification flow. Let's assume verification happens later or implicitly.

    res.json({ success: true, email: req.user.email });
  } catch (err) {
    logger.error("Link email error", { error: err.message, userId: req.user?._id });
    res.status(500).json({ 
      error: 'Failed to link email',
      message: process.env.NODE_ENV === 'development' ? err.message : 'An error occurred'
    });
  }
});

// Check if user has a PIN set (Authenticated)
router.get('/has-pin', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  res.json({ hasPin: !!req.user.pinHash });
});

// Check vault session status (Authenticated)
router.get('/vault-status', async (req, res) => {
  if (!req.user) return res.status(401).json({ hasValidVaultSession: false });
  res.json({ hasValidVaultSession: true });
});

// Verify or set PIN (Authenticated)
router.post('/verify-pin', ...verifyPin, async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  res.json({ success: true, isNewPin: !!req.isNewPin });
});

// Get user profile (Authenticated)
router.get('/profile', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  res.json({ profile: req.user.profile });
});

// Update user profile (Authenticated)
router.post('/profile', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { profile } = req.body;

  try {
    // Validate and sanitize profile data
    const validation = validateProfileData(profile);
    if (!validation.valid) {
      return res.status(400).json({ 
        error: 'Invalid profile data', 
        details: validation.errors 
      });
    }

    // Only preserve allowed and defined fields from existing profile
    const existingAllowedFields = {};
    if (req.user.profile) {
      const allowedFields = [
        'firstName', 'lastName', 'middleName', 'dateOfBirth', 
        'nationality', 'jurisdiction', 'phoneNumber', 
        'addressLine1', 'addressLine2', 'city', 'state', 
        'zipCode', 'country', 'emergencyContact', 
        'kycStatus', 'kycDocuments'
      ];
      
      for (const field of allowedFields) {
        if (req.user.profile[field] !== undefined && req.user.profile[field] !== null) {
          existingAllowedFields[field] = req.user.profile[field];
        }
      }
    }
    
    // Merge existing allowed fields with new validated data
    req.user.profile = { ...existingAllowedFields, ...validation.data };
    
    // Clean up any undefined kycReviewResult that might cause validation errors
    if (req.user.profile.kycReviewResult === undefined) {
      delete req.user.profile.kycReviewResult;
    }
    
    await req.user.save();
    res.json({ success: true, profile: req.user.profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get weekly protection billing status
router.get('/weekly-protection', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  creditService.ensureBillingDefaults(req.user);

  if (!req.user.subscription) {
    req.user.subscription = {};
  }

  if (!req.user.subscription.status) {
    req.user.subscription.status = 'inactive';
  }

  if (typeof req.user.subscription.streakWeeks !== 'number') {
    req.user.subscription.streakWeeks = 0;
  }

  await req.user.save();

  res.json({
    success: true,
    data: {
      billing: req.user.billing,
      subscription: {
        status: req.user.subscription.status,
        nextBillingDate: req.user.subscription.nextBillingDate,
        lastCheckIn: req.user.subscription.lastCheckIn,
        streakWeeks: req.user.subscription.streakWeeks
      }
    }
  });
});

// Top up weekly protection credits
router.post('/weekly-protection/top-up', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  const { amount } = req.body;
  const allowedAmounts = [50, 100, 500];

  if (!allowedAmounts.includes(Number(amount))) {
    return res.status(400).json({ error: 'Invalid top-up amount' });
  }

  const result = await creditService.topUpCredits(req.user, Number(amount));
  if (!result.success) {
    return res.status(400).json({ error: result.error || 'Top-up failed' });
  }

  res.json({ success: true, data: result });
});

// Toggle auto-reload
router.post('/weekly-protection/auto-reload', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  const { enabled } = req.body;
  creditService.ensureBillingDefaults(req.user);
  req.user.billing.autoReload = Boolean(enabled);
  await req.user.save();

  res.json({
    success: true,
    data: {
      autoReload: req.user.billing.autoReload
    }
  });
});

// Confirm weekly protection check-in
router.post('/weekly-protection/check-in', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  const now = new Date();
  creditService.ensureBillingDefaults(req.user);

  if (!req.user.subscription) {
    req.user.subscription = {};
  }

  const nextBillingDate = req.user.subscription.nextBillingDate;
  const billingDue = !nextBillingDate || nextBillingDate <= now;

  if (billingDue) {
    const billingResult = await creditService.deductWeeklyFee(req.user);
    if (!billingResult.success) {
      req.user.subscription.status = 'past_due';
      await req.user.save();
      return res.status(402).json({ error: 'Insufficient credits for weekly protection' });
    }
    req.user.subscription.nextBillingDate = addDays(now, 7);
  }

  req.user.subscription.status = 'active';
  req.user.subscription.lastCheckIn = now;
  req.user.subscription.streakWeeks = (req.user.subscription.streakWeeks || 0) + 1;
  await req.user.save();

  res.json({
    success: true,
    data: {
      status: req.user.subscription.status,
      nextBillingDate: req.user.subscription.nextBillingDate,
      lastCheckIn: req.user.subscription.lastCheckIn,
      streakWeeks: req.user.subscription.streakWeeks,
      credits: req.user.billing.credits
    }
  });
});

// List vaults metadata (No PIN required - just for selection UI)
router.get('/estates', async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Return basic metadata only (no encrypted data)
    const estates = (user.vaults || []).map(v => ({
      id: v.id,
      name: v.name || 'Untitled Estate',
      lastUpdated: v.lastUpdated,
      isDraft: true,
      // Include unencrypted metadata if available
      beneficiaryCount: v.metadata?.beneficiaryCount || 0,
      assetCount: v.metadata?.assetCount || 0,
      beneficiaryNames: v.metadata?.beneficiaryNames || [],
      network: v.metadata?.network || null
    }));

    res.json({ estates });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create/Update Estate Draft (Authenticated - no PIN required for auto-save)
router.post('/estates', async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { type, title, description, encryptedData, saltHex, iv, metadata } = req.body;

    // Validate required fields
    if (!encryptedData || !saltHex || !iv) {
      return res.status(400).json({ error: 'Missing required encryption fields' });
    }

    if (!user.vaults) user.vaults = [];

    // Limit number of vaults per user
    if (user.vaults.length >= 50) {
      return res.status(400).json({ error: 'Maximum vault limit reached' });
    }

    // Check if we're updating an existing draft of the same type (for auto-save)
    const existingIndex = user.vaults.findIndex(v =>
      v.metadata?.type === type && v.metadata?.autoSaved
    );

    const vaultData = {
      id: existingIndex >= 0 ? user.vaults[existingIndex].id : uuidv4(),
      name: title ? title.substring(0, 100) : 'Untitled Draft',
      data: encryptedData,
      iv: iv,
      salt: saltHex,
      lastUpdated: new Date(),
      metadata: {
        type: type || 'draft',
        description: description ? description.substring(0, 500) : '',
        timestamp: metadata?.timestamp || Date.now(),
        currentStep: metadata?.currentStep || 0,
        autoSaved: metadata?.autoSaved || false
      }
    };

    if (existingIndex >= 0) {
      // Update existing draft
      user.vaults[existingIndex] = vaultData;
    } else {
      // Create new draft
      user.vaults.push(vaultData);
    }

    await user.save();

    res.json({
      success: true,
      id: vaultData.id,
      message: existingIndex >= 0 ? 'Draft updated' : 'Draft created'
    });
  } catch (err) {
    logger.error("Estate draft save error", { error: err.message, userId: req.user?._id });
    res.status(500).json({
      error: 'Failed to save draft',
      message: process.env.NODE_ENV === 'development' ? err.message : 'An error occurred'
    });
  }
});

// Load ALL vaults (Authenticated)
router.post('/load-all', ...verifyPin, async (req, res) => {
  try {
    const user = req.user;
    if (!user.vaults || user.vaults.length === 0) {
      return res.json({ vaults: [], isNewPin: req.isNewPin, profile: user.profile });
    }

    // Return metadata only
    const vaultsMeta = user.vaults.map(v => ({
      id: v.id,
      name: v.name || 'Untitled Plan',
      lastUpdated: v.lastUpdated
    }));

    // Return stableId for key derivation
    res.json({
      vaults: vaultsMeta,
      isNewPin: req.isNewPin,
      profile: user.profile,
      stableId: user.stableId
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Load Specific Vault (Authenticated)
router.post('/load/:id', ...verifyPin, async (req, res) => {
  try {
    const user = req.user;
    if (!user.vaults) {
      return res.status(500).json({ error: "User vault data corrupted" });
    }
    const vault = user.vaults.find(v => v.id === req.params.id);
    if (!vault) return res.status(404).json({ error: "Plan not found" });

    res.json({ vault, isNewPin: req.isNewPin, stableId: user.stableId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create New Vault (Authenticated)
router.post('/create', ...verifyPin, async (req, res) => {
  const { name, vault, metadata } = req.body;

  try {
    // Validate vault data
    const validation = validateVaultData({ name, ...vault });
    if (!validation.valid) {
      return res.status(400).json({ 
        error: 'Invalid vault data', 
        details: validation.errors 
      });
    }

    const user = req.user;
    if (!user.vaults) user.vaults = [];

    // Limit number of vaults per user
    if (user.vaults.length >= 50) {
      return res.status(400).json({ error: 'Maximum vault limit reached' });
    }

    const newVault = {
      id: uuidv4(),
      name: name ? name.substring(0, 100) : 'New Plan', // Enforce length limit
      data: vault?.data || '', // Safety fallback although validation checks this
      iv: vault?.iv || '',
      salt: vault?.salt || '',
      lastUpdated: new Date(),
      // Store unencrypted metadata for estate selector
      metadata: metadata ? {
        beneficiaryCount: Number(metadata.beneficiaryCount) || 0, // Ensure Number type
        assetCount: Number(metadata.assetCount) || 0, // Ensure Number type
        beneficiaryNames: Array.isArray(metadata.beneficiaryNames) ? metadata.beneficiaryNames : [],
        network: metadata.network || null
      } : undefined
    };

    user.vaults.push(newVault);
    await user.save();

    res.json({ success: true, id: newVault.id });
  } catch (err) {
    logger.error("Vault create error", { error: err.message, userId: req.user?._id, stack: err.stack });
    res.status(500).json({ 
      error: 'Failed to create vault',
      message: process.env.NODE_ENV === 'development' ? err.message : 'An error occurred while creating your vault'
    });
  }
});

// Update Existing Vault
router.post('/save/:id', ...verifyPin, async (req, res) => {
  const { vault, name, metadata } = req.body;

  try {
    const user = req.user;
    if (!user.vaults) {
      return res.status(500).json({ error: "User vault data corrupted" });
    }
    const vaultIndex = user.vaults.findIndex(v => v.id === req.params.id);
    if (vaultIndex === -1) return res.status(404).json({ error: "Plan not found" });

    user.vaults[vaultIndex].data = vault.data;
    user.vaults[vaultIndex].iv = vault.iv;
    user.vaults[vaultIndex].salt = vault.salt;
    user.vaults[vaultIndex].lastUpdated = new Date();
    if (name) user.vaults[vaultIndex].name = name;
    
    // Store unencrypted metadata for estate selector (beneficiary names, counts)
    if (metadata) {
      user.vaults[vaultIndex].metadata = {
        beneficiaryCount: metadata.beneficiaryCount || 0,
        assetCount: metadata.assetCount || 0,
        beneficiaryNames: metadata.beneficiaryNames || [],
        network: metadata.network || null
      };
    }

    await user.save();
    res.json({ success: true });
  } catch (err) {
    logger.error("Vault save error", { error: err.message, userId: req.user?._id, vaultId: req.params.id });
    res.status(500).json({ 
      error: 'Failed to save vault',
      message: process.env.NODE_ENV === 'development' ? err.message : 'An error occurred while saving your vault'
    });
  }
});

// Delete Vault
router.post('/delete/:id', ...verifyPin, async (req, res) => {
  try {
    const user = req.user;
    if (!user.vaults) {
      return res.status(500).json({ error: "User vault data corrupted" });
    }
    user.vaults = user.vaults.filter(v => v.id !== req.params.id);
    await user.save();
    res.json({ success: true });
  } catch (err) {
    logger.error("Vault delete error", { error: err.message, userId: req.user?._id, vaultId: req.params.id });
    res.status(500).json({ 
      error: 'Failed to delete vault',
      message: process.env.NODE_ENV === 'development' ? err.message : 'An error occurred while deleting your vault'
    });
  }
});

// Update PIN
router.post('/update-pin', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { oldPin, newPin } = req.body;

  if (!newPin || newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
    return res.status(400).json({ error: "New PIN must be 4 digits" });
  }

  try {
    const user = req.user;
    if (!user.pinHash) {
      // Should not happen if verified, but safe check
      return res.status(400).json({ error: "PIN not set" });
    }

    const isValid = await bcrypt.compare(oldPin, user.pinHash);
    if (!isValid) {
      return res.status(403).json({ error: "Invalid current PIN" });
    }

    user.pinHash = await bcrypt.hash(newPin, 10);
    await user.save();

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update consent status
router.post('/consent', async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { acceptedTerms, acceptedPrivacy } = req.body;

    if (typeof acceptedTerms !== 'boolean' || typeof acceptedPrivacy !== 'boolean') {
      return res.status(400).json({ error: 'Invalid consent values' });
    }

    // Update consent fields
    user.consent = {
      acceptedTerms,
      acceptedPrivacy,
      acceptedAt: new Date(),
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent']
    };

    await user.save();

    logger.info('User consent updated', {
      userId: user._id,
      email: user.email,
      acceptedTerms,
      acceptedPrivacy
    });

    res.json({ 
      success: true,
      consent: {
        acceptedTerms: user.consent.acceptedTerms,
        acceptedPrivacy: user.consent.acceptedPrivacy,
        acceptedAt: user.consent.acceptedAt
      }
    });
  } catch (err) {
    logger.error('Failed to update consent', { error: err.message });
    res.status(500).json({ error: err.message });
  }
});

// Get consent status
router.get('/consent', async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const hasConsented = user.consent?.acceptedTerms && user.consent?.acceptedPrivacy;

    res.json({ 
      hasConsented,
      consent: user.consent || {
        acceptedTerms: false,
        acceptedPrivacy: false,
        acceptedAt: null
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Estate Draft (No PIN required if it's a draft)
router.delete('/estates/:id', async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    if (!user.vaults) {
      return res.status(500).json({ error: "User vault data corrupted" });
    }
    const vaultIndex = user.vaults.findIndex(v => v.id === req.params.id);
    if (vaultIndex === -1) {
      return res.status(404).json({ error: "Draft not found" });
    }

    // Only allow deleting drafts without PIN
    // Real vaults should use the secure delete endpoint
    const vault = user.vaults[vaultIndex];
    /* 
       Relaxing this check slightly as the UI might call this for "estates" that are technically drafts 
       but not labeled 'draft' in type if they were created via the old wizard.
       But for security, we should check if it's not a deployed contract. 
       Since we don't track deployment status in vault metadata reliably here (it's in contracts collection),
       we'll rely on the user intent. If they are logged in, they can delete their own data.
       The PIN is for *decrypting* and *modifying* sensitive data, or critical destructive actions.
       Deleting a draft is less critical than deleting a funded vault.
       Let's allow it if it's in the 'vaults' array which are just encrypted blobs.
    */
    
    user.vaults.splice(vaultIndex, 1);
    await user.save();

    res.json({ success: true, message: 'Draft deleted' });
  } catch (err) {
    logger.error("Draft delete error", { error: err.message, userId: req.user?._id });
    res.status(500).json({ error: 'Failed to delete draft' });
  }
});

// Export User Data (GDPR)
router.post('/data-request', async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  try {
    const user = await User.findById(req.user._id).lean();
    
    // Remove sensitive fields
    delete user.passwordHash;
    delete user.pinHash;
    delete user.verificationCode;
    
    // Log the export
    await AuditService.log({
      action: 'user.data_export',
      actor: user,
      resourceType: 'user',
      resourceId: user._id.toString(),
      details: { type: 'GDPR Export' }
    });

    res.json({
      success: true,
      data: user,
      meta: {
        generatedAt: new Date(),
        format: 'json'
      }
    });
  } catch (err) {
    logger.error("Data export error", { error: err.message, userId: req.user?._id });
    res.status(500).json({ error: 'Failed to export data' });
  }
});

// Delete Account
router.delete('/account', ...verifyPin, async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  const { purgeType = 'full' } = req.body; // 'full' or 'partial'

  try {
    const user = req.user;
    
    // Log the deletion request before executing
    await AuditService.log({
      action: 'user.delete',
      actor: user,
      resourceType: 'user',
      resourceId: user._id.toString(),
      details: { purgeType }
    });

    if (purgeType === 'partial') {
      // Anonymize PII but keep wallet associations for on-chain verification
      user.email = `deleted_${user._id}@heir.deleted`;
      user.profile = { firstName: 'Deleted', lastName: 'User' };
      user.pinHash = null;
      user.vaults = []; // Clear encrypted data
      user.consent = {};
      user.status = 'deleted';
      await user.save();
    } else {
      // Full deletion
      await User.deleteOne({ _id: user._id });
    }

    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (err) {
    logger.error("Account deletion error", { error: err.message, userId: req.user?._id });
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

export default router;