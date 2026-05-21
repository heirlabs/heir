import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { createLogger } from '../utils/logger.js';
import Identity from '../models/Identity.js';

const router = express.Router();
const logger = createLogger('IdentityRoutes');

/**
 * @route POST /api/identity/register
 * @desc Register a new decentralized identity
 */
router.post('/register', verifyAuth, asyncHandler(async (req, res) => {
  const { address, displayName, chains, primaryChain, publicProfile, encryptedData, verificationLevel } = req.body;

  if (!address) {
    return res.status(400).json({ error: 'Address is required' });
  }

  const normalizedAddress = address.toLowerCase();
  const existing = await Identity.findOne({ address: normalizedAddress });
  if (existing) {
    return res.status(409).json({ error: 'Identity already registered for this address' });
  }

  const identity = new Identity({
    address: normalizedAddress,
    userId: req.user._id,
    displayName: displayName || '',
    chains: chains || [8453],
    primaryChain: primaryChain || 8453,
    publicProfile: publicProfile || {},
    encryptedData: encryptedData || { ciphertext: null, iv: null },
    verificationLevel: verificationLevel || 'basic',
    status: 'active',
    syncStatus: (chains || [8453]).map(chainId => ({
      chainId,
      status: 'pending',
    })),
  });

  await identity.save();
  logger.info('Identity registered', { address: normalizedAddress, userId: req.user._id });
  res.status(201).json(identity);
}));

/**
 * @route GET /api/identity/:address
 * @desc Get identity details by address
 */
router.get('/:address', verifyAuth, asyncHandler(async (req, res) => {
  const identity = await Identity.findOne({
    address: req.params.address.toLowerCase(),
    status: { $ne: 'revoked' },
  });

  if (!identity) {
    return res.status(404).json({ error: 'Identity not found' });
  }

  res.json(identity);
}));

/**
 * @route PUT /api/identity/:address
 * @desc Update identity metadata
 */
router.put('/:address', verifyAuth, asyncHandler(async (req, res) => {
  const normalizedAddress = req.params.address.toLowerCase();
  const identity = await Identity.findOne({ address: normalizedAddress });

  if (!identity) {
    return res.status(404).json({ error: 'Identity not found' });
  }

  if (identity.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: 'Not authorized to update this identity' });
  }

  const { displayName, avatar, bio, publicProfile, encryptedData, verificationLevel } = req.body;

  if (displayName !== undefined) identity.displayName = displayName;
  if (avatar !== undefined) identity.avatar = avatar;
  if (bio !== undefined) identity.bio = bio;
  if (publicProfile !== undefined) identity.publicProfile = { ...identity.publicProfile, ...publicProfile };
  if (encryptedData) identity.encryptedData = encryptedData;
  if (verificationLevel) identity.verificationLevel = verificationLevel;

  await identity.save();
  logger.info('Identity updated', { address: normalizedAddress });
  res.json(identity);
}));

/**
 * @route DELETE /api/identity/:address
 * @desc Revoke an identity
 */
router.delete('/:address', verifyAuth, asyncHandler(async (req, res) => {
  const normalizedAddress = req.params.address.toLowerCase();
  const identity = await Identity.findOne({ address: normalizedAddress });

  if (!identity) {
    return res.status(404).json({ error: 'Identity not found' });
  }

  if (identity.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: 'Not authorized to revoke this identity' });
  }

  identity.status = 'revoked';
  identity.revokedAt = new Date();
  await identity.save();

  logger.info('Identity revoked', { address: normalizedAddress });
  res.json({ success: true, revokedAt: identity.revokedAt });
}));

/**
 * @route POST /api/identity/mint-credential
 * @desc Record a minted soul-bound credential
 */
router.post('/mint-credential', verifyAuth, asyncHandler(async (req, res) => {
  const { recipientAddress, tokenId, chainId, credentialType, verificationLevel, txHash, metadataURI } = req.body;

  if (!recipientAddress || !tokenId || !chainId || !credentialType) {
    return res.status(400).json({ error: 'recipientAddress, tokenId, chainId, and credentialType are required' });
  }

  const normalizedAddress = recipientAddress.toLowerCase();
  let identity = await Identity.findOne({ address: normalizedAddress });

  if (!identity) {
    identity = new Identity({
      address: normalizedAddress,
      userId: req.user._id,
      chains: [chainId],
      primaryChain: chainId,
      status: 'active',
    });
  }

  identity.credentials.push({
    tokenId: tokenId.toString(),
    chainId,
    credentialType,
    verificationLevel: verificationLevel || 'basic',
    txHash,
    metadataURI,
    isRevoked: false,
  });

  await identity.save();
  logger.info('Credential minted', { address: normalizedAddress, tokenId, chainId, credentialType });

  const addedCredential = identity.credentials[identity.credentials.length - 1];
  res.status(201).json(addedCredential);
}));

/**
 * @route POST /api/identity/verify
 * @desc Verify an identity proof
 */
router.post('/verify', verifyAuth, asyncHandler(async (req, res) => {
  const { address, sourceChain, verificationData } = req.body;

  if (!address) {
    return res.status(400).json({ error: 'Address is required' });
  }

  const normalizedAddress = address.toLowerCase();
  const identity = await Identity.findOne({
    address: normalizedAddress,
    status: 'active',
  });

  if (!identity) {
    return res.json({ verified: false, reason: 'Identity not found or inactive' });
  }

  const hasCredentials = identity.credentials.length > 0;
  const matchesLevel = !verificationData?.verificationLevel ||
    identity.verificationLevel === verificationData.verificationLevel;
  const isOnChain = !sourceChain || identity.chains.includes(sourceChain);

  const verified = hasCredentials && matchesLevel && isOnChain;

  logger.info('Identity verification', { address: normalizedAddress, verified });
  res.json({
    verified,
    address: normalizedAddress,
    verificationLevel: identity.verificationLevel,
    credentialCount: identity.credentials.length,
    sourceChain,
  });
}));

/**
 * @route GET /api/identity/:address/credentials
 * @desc Get all credentials for an address
 */
router.get('/:address/credentials', verifyAuth, asyncHandler(async (req, res) => {
  const identity = await Identity.findOne({
    address: req.params.address.toLowerCase(),
  });

  if (!identity) {
    return res.status(404).json({ error: 'Identity not found' });
  }

  res.json(identity.credentials);
}));

/**
 * @route POST /api/identity/attest
 * @desc Add attestation to an identity
 */
router.post('/attest', verifyAuth, asyncHandler(async (req, res) => {
  const { address, attestationType, attestationData, attester, expiresAt } = req.body;

  if (!address || !attestationType) {
    return res.status(400).json({ error: 'address and attestationType are required' });
  }

  const normalizedAddress = address.toLowerCase();
  const identity = await Identity.findOne({ address: normalizedAddress, status: 'active' });

  if (!identity) {
    return res.status(404).json({ error: 'Identity not found or inactive' });
  }

  const attestation = {
    attester: attester || req.user.email || 'unknown',
    attestationType,
    attestationData: attestationData || {},
    expiresAt: expiresAt || null,
  };

  identity.attestations.push(attestation);
  await identity.save();

  logger.info('Attestation added', { address: normalizedAddress, attestationType });
  res.status(201).json(identity.attestations[identity.attestations.length - 1]);
}));

/**
 * @route GET /api/identity/:address/attestations
 * @desc Get all attestations for an address
 */
router.get('/:address/attestations', verifyAuth, asyncHandler(async (req, res) => {
  const identity = await Identity.findOne({
    address: req.params.address.toLowerCase(),
  });

  if (!identity) {
    return res.status(404).json({ error: 'Identity not found' });
  }

  const activeAttestations = identity.attestations.filter(
    a => !a.expiresAt || new Date(a.expiresAt) > new Date()
  );

  res.json(activeAttestations);
}));

/**
 * @route POST /api/identity/bridge/sync
 * @desc Sync identity cross-chain or broadcast attestation/revocation
 */
router.post('/bridge/sync', verifyAuth, asyncHandler(async (req, res) => {
  const { type, message, targetChain, sourceAddress, tokenId, attestation } = req.body;

  if (!type) {
    return res.status(400).json({ error: 'Sync type is required' });
  }

  switch (type) {
    case 'sync': {
      if (!sourceAddress || !targetChain) {
        return res.status(400).json({ error: 'sourceAddress and targetChain are required' });
      }

      const normalizedAddress = sourceAddress.toLowerCase();
      const identity = await Identity.findOne({ address: normalizedAddress });

      if (!identity) {
        return res.status(404).json({ error: 'Identity not found' });
      }

      if (!identity.chains.includes(targetChain)) {
        identity.chains.push(targetChain);
      }

      const existingSync = identity.syncStatus.find(s => s.chainId === targetChain);
      if (existingSync) {
        existingSync.status = 'synced';
        existingSync.lastSynced = new Date();
        existingSync.messageHash = message?.messageHash || null;
        existingSync.error = null;
      } else {
        identity.syncStatus.push({
          chainId: targetChain,
          status: 'synced',
          lastSynced: new Date(),
          messageHash: message?.messageHash || null,
        });
      }

      await identity.save();
      logger.info('Identity synced cross-chain', { address: normalizedAddress, targetChain });
      res.json({ success: true, txHash: message?.messageHash });
      break;
    }

    case 'link': {
      const { sourceAddress: src, targetAddress, targetChain: tChain } = req.body;

      if (!src || !targetAddress || !tChain) {
        return res.status(400).json({ error: 'sourceAddress, targetAddress, and targetChain are required' });
      }

      const identity = await Identity.findOne({ address: src.toLowerCase() });
      if (!identity) {
        return res.status(404).json({ error: 'Source identity not found' });
      }

      const alreadyLinked = identity.linkedIdentities.some(
        l => l.address === targetAddress.toLowerCase() && l.chainId === tChain
      );

      if (!alreadyLinked) {
        identity.linkedIdentities.push({
          address: targetAddress.toLowerCase(),
          chainId: tChain,
          verified: false,
        });
        await identity.save();
      }

      logger.info('Identity linked cross-chain', { source: src, target: targetAddress, chain: tChain });
      res.json({ success: true, linkedIdentities: identity.linkedIdentities });
      break;
    }

    case 'attestation': {
      if (!sourceAddress || !targetChain || !attestation) {
        return res.status(400).json({ error: 'sourceAddress, targetChain, and attestation are required' });
      }

      const identity = await Identity.findOne({ address: sourceAddress.toLowerCase(), status: 'active' });
      if (!identity) {
        return res.status(404).json({ error: 'Identity not found' });
      }

      identity.attestations.push({
        attester: attestation.attester || req.user.email || 'unknown',
        attestationType: `cross_chain_${attestation.type}`,
        attestationData: { ...attestation.data, sourceChain: targetChain, messageHash: message?.messageHash },
      });

      await identity.save();
      logger.info('Cross-chain attestation recorded', { address: sourceAddress, targetChain });
      res.json({ success: true, txHash: message?.messageHash });
      break;
    }

    case 'revocation': {
      if (!tokenId) {
        return res.status(400).json({ error: 'tokenId is required for revocation' });
      }

      const identity = await Identity.findOne({
        'credentials.tokenId': tokenId.toString(),
        status: 'active',
      });

      if (!identity) {
        return res.status(404).json({ error: 'Credential not found' });
      }

      const credential = identity.credentials.find(c => c.tokenId === tokenId.toString());
      if (credential) {
        credential.isRevoked = true;
        credential.revokedAt = new Date();
        await identity.save();
      }

      logger.info('Cross-chain revocation', { tokenId, targetChain });
      res.json({ success: true, txHash: message?.messageHash });
      break;
    }

    default:
      return res.status(400).json({ error: `Unknown sync type: ${type}` });
  }
}));

/**
 * @route GET /api/identity/:address/sync-status
 * @desc Get cross-chain sync status
 */
router.get('/:address/sync-status', verifyAuth, asyncHandler(async (req, res) => {
  const identity = await Identity.findOne({
    address: req.params.address.toLowerCase(),
  });

  if (!identity) {
    return res.status(404).json({ error: 'Identity not found' });
  }

  const chains = {};
  for (const sync of identity.syncStatus) {
    chains[sync.chainId] = {
      status: sync.status,
      lastSynced: sync.lastSynced,
      txHash: sync.txHash,
    };
  }

  res.json({
    address: identity.address,
    chains,
    linkedIdentities: identity.linkedIdentities,
  });
}));

/**
 * @route POST /api/identity/revoke
 * @desc Record on-chain credential revocation
 */
router.post('/revoke', verifyAuth, asyncHandler(async (req, res) => {
  const { tokenId, chainId, txHash } = req.body;

  if (!tokenId) {
    return res.status(400).json({ error: 'tokenId is required' });
  }

  const identity = await Identity.findOne({
    'credentials.tokenId': tokenId.toString(),
  });

  if (!identity) {
    return res.status(404).json({ error: 'Credential not found' });
  }

  const credential = identity.credentials.find(
    c => c.tokenId === tokenId.toString() && (!chainId || c.chainId === chainId)
  );

  if (!credential) {
    return res.status(404).json({ error: 'Credential not found on specified chain' });
  }

  credential.isRevoked = true;
  credential.revokedAt = new Date();
  await identity.save();

  logger.info('Credential revoked', { tokenId, chainId, txHash });
  res.json({ success: true, tokenId, revokedAt: credential.revokedAt });
}));

export default router;
