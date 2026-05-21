import express from 'express';
import crypto from 'crypto';
import multer from 'multer';
import axios from 'axios';
import rateLimit from 'express-rate-limit';
import { v4 as uuidv4 } from 'uuid';
import MemoirBookSession from '../models/MemoirBookSession.js';
import MemoirBookOrder from '../models/MemoirBookOrder.js';
import { createLogger } from '../utils/logger.js';
import { uploadFileToIPFS } from '../utils/ipfs.js';
import { BOOK_STEPS, getActiveSteps, getActiveStepCount } from '../data/memoirBookPrompts.js';
import { optionalDualAuth, dualAuthMiddleware } from '../middleware/dualAuth.js';
import shroudCocoon from '../services/shroudCocoonService.js';
import aiImageService from '../services/aiImageService.js';
import LegalDocument from '../models/LegalDocument.js';
import EstateLink from '../models/EstateLink.js';
import MyHeirFamilyTree from '../models/MyHeirFamilyTree.js';

const router = express.Router();
const logger = createLogger('MemoirBook');

// Rate limiter for photo uploads: 30 per 15 minutes per IP
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many uploads. Please wait before uploading more photos.' }
});

// Multer for photo uploads - 10MB limit, images only
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// ── Helper: extract userId from session if authenticated ───────────
function getUserId(req) {
  return req.user?._id || req.user?.id || null;
}

// ── Helper: verify session ownership ───────────────────────────────
// If the session has a userId and the request is authenticated,
// the authenticated user must own the session. Anonymous access
// (no auth) is allowed since the UUID serves as the access token.
function verifyOwnership(resourceUserId, req) {
  const requestUserId = getUserId(req);
  if (resourceUserId && requestUserId &&
      resourceUserId.toString() !== requestUserId.toString()) {
    return false;
  }
  return true;
}

function requireAdmin(req, res) {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return false;
  }
  if (req.user.role !== 'admin' && req.user.role !== 'god') {
    res.status(403).json({ error: 'Admin access required' });
    return false;
  }
  return true;
}

function getRecommendedLuluWebhookUrl(req) {
  const configuredBase = process.env.CLIENT_URL || process.env.FRONTEND_URL;
  const base = configuredBase || `${req.protocol}://${req.get('host')}`;
  return `${String(base).replace(/\/+$/, '')}/api/memoir-book/webhook/lulu`;
}

// ── Helper: email format validation ────────────────────────────────
function isValidEmail(email) {
  return typeof email === 'string' &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    email.length <= 254;
}

// ── Helper: redact email for logging ───────────────────────────────
function redactEmail(email) {
  if (!email) return '[none]';
  const parts = email.split('@');
  if (parts.length !== 2) return '[invalid]';
  return parts[0].substring(0, 2) + '***@' + parts[1];
}

function normalizeLookupEmail(value) {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase();
}

function buildOwnershipLookupQuery({ userId, email }) {
  const conditions = [];
  if (userId) conditions.push({ userId });
  if (email) conditions.push({ email });
  if (conditions.length === 1) return conditions[0];
  return { $or: conditions };
}

// ── Helper: validate shipping address ──────────────────────────────
function validateShippingAddress(addr) {
  const errors = [];
  if (!addr || typeof addr !== 'object') return ['Shipping address is required'];
  if (!addr.name || typeof addr.name !== 'string' || addr.name.trim().length === 0) errors.push('Recipient name is required');
  if (!addr.street1 || typeof addr.street1 !== 'string' || addr.street1.trim().length === 0) errors.push('Street address is required');
  if (!addr.city || typeof addr.city !== 'string' || addr.city.trim().length === 0) errors.push('City is required');
  if (!addr.stateProvince || typeof addr.stateProvince !== 'string' || addr.stateProvince.trim().length === 0) errors.push('State/province is required');
  if (!addr.postalCode || typeof addr.postalCode !== 'string' || addr.postalCode.trim().length === 0) errors.push('Postal code is required');
  if (!addr.countryCode || typeof addr.countryCode !== 'string' || addr.countryCode.trim().length < 2) errors.push('Country code is required');
  return errors;
}

// ── Helper: timeout wrapper for async operations ───────────────────
function withTimeout(promise, ms, message) {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error(message || `Operation timed out after ${ms}ms`)), ms)
  );
  return Promise.race([promise, timeout]);
}

// ── Constants ──────────────────────────────────────────────────────
const VALID_CATEGORIES = [
  'childhood', 'education', 'career', 'love', 'family',
  'friendships', 'travels', 'challenges', 'joys', 'wisdom', 'favorites'
];
const MAX_BODY_SIZE = 512 * 1024; // 512KB max for session updates
const IPFS_UPLOAD_TIMEOUT_MS = 60000; // 60 seconds

// ── GET /prompts ─ Return step definitions for the frontend ────────
router.get('/prompts', (req, res) => {
  res.json({ steps: BOOK_STEPS });
});

// ── POST /session ─ Create new interview session ───────────────────
router.post('/session', async (req, res) => {
  const sessionId = uuidv4();
  const userId = getUserId(req);
  const prepopulate = req.body?.prepopulate || {};

  const session = new MemoirBookSession({
    sessionId,
    userId,
    currentStep: 1,
    completedSteps: [],
    hasPartner: prepopulate.hasPartner ?? null,
    hasChildren: prepopulate.hasChildren ?? null,
    hasGrandchildren: prepopulate.hasGrandchildren ?? null,
    personalInfo: prepopulate.personalInfo || {},
    stories: prepopulate.stories || {},
    letters: {},
    finalWishes: {},
    estate: {},
    reflections: {},
    coverDesign: {
      colorTheme: 'gold',
      titleText: 'My Life, My Legacy',
      subtitleText: 'A Memoir & Estate Preparation Guide',
      authorDisplayName: prepopulate.personalInfo?.fullName || ''
    },
    productOptions: { bookType: 'softcover', quantity: 1, shippingLevel: 'MAIL' }
  });

  await session.save();

  const prepopulated = Object.keys(prepopulate).length > 0;
  logger.info('Memoir book session created', { sessionId, userId, prepopulated });
  res.status(201).json({ sessionId, session });
});

// ── GET /session/:sessionId ─ Get session data ─────────────────────
router.get('/session/:sessionId', optionalDualAuth, async (req, res) => {
  const { sessionId } = req.params;

  const session = await MemoirBookSession.findOne({ sessionId });
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  // Ownership check: authenticated user must own the session
  if (!verifyOwnership(session.userId, req)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const activeSteps = getActiveSteps(session);
  const totalSteps = activeSteps.length;

  res.json({
    session,
    totalSteps,
    activeStepIds: activeSteps.map(s => s.id)
  });
});

// ── PUT /session/:sessionId ─ Update session data (auto-save) ──────
router.put('/session/:sessionId', optionalDualAuth, async (req, res) => {
  const { sessionId } = req.params;
  const updates = req.body;

  // Guard: reject oversized payloads
  const bodySize = JSON.stringify(updates).length;
  if (bodySize > MAX_BODY_SIZE) {
    return res.status(413).json({ error: `Request body too large (${Math.round(bodySize / 1024)}KB). Maximum is ${MAX_BODY_SIZE / 1024}KB.` });
  }

  // Ownership check: look up session first
  const existingSession = await MemoirBookSession.findOne({ sessionId });
  if (!existingSession) {
    return res.status(404).json({ error: 'Session not found' });
  }
  if (!verifyOwnership(existingSession.userId, req)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // Whitelist fields that can be updated
  const allowedTopLevel = [
    'currentStep', 'completedSteps', 'hasPartner', 'hasChildren', 'hasGrandchildren',
    'personalInfo', 'stories', 'letters',
    'finalWishesIncluded', 'finalWishes',
    'estateIncluded', 'estate',
    'reflections', 'coverDesign', 'shippingAddress', 'productOptions',
    'email',
    'skippedSteps', 'lastSavedAt', 'bookMode', 'privacyAck', 'reminders',
    'sectionMedia'
  ];

  const sanitized = {};
  for (const key of allowedTopLevel) {
    if (updates[key] !== undefined) {
      sanitized[key] = updates[key];
    }
  }

  // Type validation for critical fields
  if (sanitized.currentStep !== undefined && (typeof sanitized.currentStep !== 'number' || sanitized.currentStep < 1 || sanitized.currentStep > 100)) {
    return res.status(400).json({ error: 'currentStep must be a number between 1 and 100' });
  }
  if (sanitized.completedSteps !== undefined && !Array.isArray(sanitized.completedSteps)) {
    return res.status(400).json({ error: 'completedSteps must be an array' });
  }
  if (sanitized.email !== undefined && sanitized.email !== '' && !isValidEmail(sanitized.email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }
  if (sanitized.coverDesign?.colorTheme &&
      !['gold', 'navy', 'forest', 'burgundy', 'slate'].includes(sanitized.coverDesign.colorTheme)) {
    return res.status(400).json({ error: 'Invalid color theme' });
  }
  if (sanitized.productOptions?.bookType &&
      !['softcover', 'hardcover'].includes(sanitized.productOptions.bookType)) {
    return res.status(400).json({ error: 'Invalid book type' });
  }
  if (sanitized.bookMode !== undefined && !['guided', 'blank_workbook'].includes(sanitized.bookMode)) {
    return res.status(400).json({ error: 'bookMode must be "guided" or "blank_workbook"' });
  }
  if (sanitized.skippedSteps !== undefined && !Array.isArray(sanitized.skippedSteps)) {
    return res.status(400).json({ error: 'skippedSteps must be an array' });
  }
  if (sanitized.privacyAck && typeof sanitized.privacyAck === 'object') {
    if (sanitized.privacyAck.acknowledgedAt && !(sanitized.privacyAck.acknowledgedAt instanceof Date)) {
      const d = new Date(sanitized.privacyAck.acknowledgedAt);
      if (!Number.isNaN(d.getTime())) sanitized.privacyAck.acknowledgedAt = d;
    }
  }

  sanitized.lastActiveAt = new Date();

  // If email is being set and user is authenticated, link userId
  const userId = getUserId(req);
  if (userId && !sanitized.userId) {
    sanitized.userId = userId;
  }

  const session = await MemoirBookSession.findOneAndUpdate(
    { sessionId },
    { $set: sanitized },
    { new: true, runValidators: true }
  );

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  const activeSteps = getActiveSteps(session);
  res.json({
    session,
    totalSteps: activeSteps.length,
    activeStepIds: activeSteps.map(s => s.id)
  });
});

// ── POST /session/:sessionId/cover/generate-ai ─ Generate AI cover ─
router.post('/session/:sessionId/cover/generate-ai', optionalDualAuth, async (req, res) => {
  const { sessionId } = req.params;
  const { prompt } = req.body || {};

  const session = await MemoirBookSession.findOne({ sessionId });
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!verifyOwnership(session.userId, req)) return res.status(403).json({ error: 'Access denied' });
  if (!session.privacyAck?.aiImageryOptIn) {
    return res.status(403).json({ error: 'AI imagery is opt-in. Please enable it in the privacy notice before generating.' });
  }
  if (!aiImageService.isImageProviderConfigured()) {
    return res.status(503).json({ error: 'AI image generation is not configured on this server right now.' });
  }

  let result;
  try {
    result = await aiImageService.generateImage({ prompt, width: 1024, height: 1280 });
  } catch (err) {
    const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 502;
    logger.error('AI cover generation failed', { sessionId, code: err.code, message: err.message });
    return res.status(status).json({ error: err.message, code: err.code || 'AI_IMAGE_ERROR' });
  }

  const fileName = `memoir-book-${sessionId}-ai-cover-${Date.now()}.png`;
  const ipfsResult = await withTimeout(
    uploadFileToIPFS(result.buffer, fileName, {
      type: 'memoir-book-cover-ai',
      sessionId,
      aiPrompt: result.prompt.substring(0, 200),
      aiModel: result.model
    }),
    IPFS_UPLOAD_TIMEOUT_MS,
    'AI cover upload timed out. Please try again.'
  );

  session.personalInfo.coverPhotoUrl = ipfsResult.url;
  session.personalInfo.coverPhotoIpfsHash = ipfsResult.ipfsHash;
  session.personalInfo.coverPhotoSource = 'ai_generated';
  session.personalInfo.coverPhotoAiPrompt = (prompt || '').trim().substring(0, 800);
  session.personalInfo.coverPhotoFitMode = 'cover';
  session.personalInfo.coverPhotoFocalX = 0.5;
  session.personalInfo.coverPhotoFocalY = 0.5;
  await session.save();

  return res.json({
    photo: {
      url: ipfsResult.url,
      ipfsHash: ipfsResult.ipfsHash,
      source: 'ai_generated',
      aiPrompt: session.personalInfo.coverPhotoAiPrompt,
      aiModel: result.model
    }
  });
});

// ── POST /session/:sessionId/section-media/generate-ai ─ Generate AI section art ─
router.post('/session/:sessionId/section-media/generate-ai', optionalDualAuth, async (req, res) => {
  const { sessionId } = req.params;
  const { prompt, sectionKey } = req.body || {};

  if (!sectionKey || typeof sectionKey !== 'string' || sectionKey.length > 80) {
    return res.status(400).json({ error: 'sectionKey is required and must be < 80 chars.' });
  }
  const session = await MemoirBookSession.findOne({ sessionId });
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!verifyOwnership(session.userId, req)) return res.status(403).json({ error: 'Access denied' });
  if (!session.privacyAck?.aiImageryOptIn) {
    return res.status(403).json({ error: 'AI imagery is opt-in. Please enable it in the privacy notice before generating.' });
  }
  if (!aiImageService.isImageProviderConfigured()) {
    return res.status(503).json({ error: 'AI image generation is not configured on this server right now.' });
  }

  let result;
  try {
    result = await aiImageService.generateImage({ prompt, width: 1024, height: 768 });
  } catch (err) {
    const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 502;
    return res.status(status).json({ error: err.message, code: err.code || 'AI_IMAGE_ERROR' });
  }

  const fileName = `memoir-book-${sessionId}-${sectionKey}-${Date.now()}.png`;
  const ipfsResult = await withTimeout(
    uploadFileToIPFS(result.buffer, fileName, {
      type: 'memoir-book-section-ai',
      sessionId,
      sectionKey,
      aiPrompt: result.prompt.substring(0, 200),
      aiModel: result.model
    }),
    IPFS_UPLOAD_TIMEOUT_MS,
    'Section image upload timed out. Please try again.'
  );

  if (!session.sectionMedia) session.sectionMedia = new Map();
  session.sectionMedia.set(sectionKey, {
    url: ipfsResult.url,
    ipfsHash: ipfsResult.ipfsHash,
    source: 'ai_generated',
    aiPrompt: (prompt || '').trim().substring(0, 800),
    aiModel: result.model,
    focalX: 0.5,
    focalY: 0.5,
    fitMode: 'cover',
    approvedAt: null,
    variants: []
  });
  session.markModified('sectionMedia');
  await session.save();

  return res.json({
    sectionKey,
    media: session.sectionMedia.get(sectionKey)
  });
});

// ── POST /session/:sessionId/photo ─ Upload photo ──────────────────
router.post('/session/:sessionId/photo', optionalDualAuth, uploadLimiter, upload.single('photo'), async (req, res) => {
  const { sessionId } = req.params;
  const { category, position, caption, target } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: 'No photo file provided' });
  }

  // Validate metadata
  const isSectionMediaTarget = typeof target === 'string' && target.startsWith('sectionMedia:');
  if (target && target !== 'coverPhoto' && !isSectionMediaTarget) {
    return res.status(400).json({ error: 'target must be "coverPhoto", "sectionMedia:<key>", or omitted' });
  }
  if (category && !VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }
  if (caption && (typeof caption !== 'string' || caption.length > 500)) {
    return res.status(400).json({ error: 'Caption must be a string under 500 characters' });
  }
  const posNum = parseInt(position) || 0;
  if (posNum < 0 || posNum > 100) {
    return res.status(400).json({ error: 'Position must be between 0 and 100' });
  }

  const session = await MemoirBookSession.findOne({ sessionId });
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  // Ownership check
  if (!verifyOwnership(session.userId, req)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // Upload to IPFS via Pinata with timeout
  const fileName = `memoir-book-${sessionId}-${Date.now()}.${req.file.mimetype.split('/')[1]}`;
  const ipfsResult = await withTimeout(
    uploadFileToIPFS(req.file.buffer, fileName, {
      type: 'memoir-book-photo',
      sessionId,
      category: category || target || 'general'
    }),
    IPFS_UPLOAD_TIMEOUT_MS,
    'Photo upload timed out. Please try again.'
  );

  const photo = {
    url: ipfsResult.url,
    ipfsHash: ipfsResult.ipfsHash,
    caption: caption || '',
    position: posNum,
    originalFilename: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size
  };

  // If this is a cover photo, store in personalInfo
  if (target === 'coverPhoto') {
    session.personalInfo.coverPhotoUrl = photo.url;
    session.personalInfo.coverPhotoIpfsHash = photo.ipfsHash;
    session.personalInfo.coverPhotoSource = 'upload';
    session.personalInfo.coverPhotoFocalX = 0.5;
    session.personalInfo.coverPhotoFocalY = 0.5;
    session.personalInfo.coverPhotoFitMode = 'cover';
    await session.save();
    return res.json({ photo, target: 'coverPhoto' });
  }

  if (isSectionMediaTarget) {
    const sectionKey = target.split(':')[1];
    if (!sectionKey || sectionKey.length > 80) {
      return res.status(400).json({ error: 'sectionMedia target must include a non-empty key' });
    }
    if (!session.sectionMedia) session.sectionMedia = new Map();
    session.sectionMedia.set(sectionKey, {
      url: photo.url,
      ipfsHash: photo.ipfsHash,
      source: 'upload',
      focalX: 0.5,
      focalY: 0.5,
      fitMode: 'cover',
      approvedAt: null,
      variants: []
    });
    session.markModified('sectionMedia');
    await session.save();
    return res.json({ photo, target: `sectionMedia:${sectionKey}` });
  }

  // Otherwise store in the appropriate story category
  if (category && session.stories[category]) {
    if (!session.stories[category].photos) {
      session.stories[category].photos = [];
    }
    session.stories[category].photos.push(photo);
    session.markModified(`stories.${category}.photos`);
    await session.save();
    return res.json({ photo, target: `stories.${category}` });
  }

  res.status(400).json({ error: 'Must specify either target=coverPhoto, target=sectionMedia:<key>, or a valid story category' });
});

// ── DELETE /session/:sessionId/photo/:photoId ─ Remove photo ───────
router.delete('/session/:sessionId/photo/:photoId', optionalDualAuth, async (req, res) => {
  const { sessionId, photoId } = req.params;
  const { category, target } = req.query;

  const session = await MemoirBookSession.findOne({ sessionId });
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  // Ownership check
  if (!verifyOwnership(session.userId, req)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // Helper: attempt to unpin from IPFS (best-effort, don't block delete)
  const tryUnpin = async (ipfsHash) => {
    if (!ipfsHash) return;
    try {
      const PinataSDK = (await import('@pinata/sdk')).default;
      const apiKey = process.env.PINATA_API_KEY;
      const secretKey = process.env.PINATA_SECRET_API_KEY;
      if (apiKey && secretKey) {
        const pinata = new PinataSDK(apiKey, secretKey);
        await pinata.unpin(ipfsHash);
        logger.info('Unpinned photo from IPFS', { ipfsHash });
      }
    } catch (err) {
      logger.warn('Failed to unpin photo from IPFS (non-blocking)', { ipfsHash, error: err.message });
    }
  };

  if (target === 'coverPhoto') {
    const hashToUnpin = session.personalInfo.coverPhotoIpfsHash;
    session.personalInfo.coverPhotoUrl = undefined;
    session.personalInfo.coverPhotoIpfsHash = undefined;
    await session.save();
    tryUnpin(hashToUnpin); // fire and forget — don't block response
    return res.json({ deleted: true });
  }

  if (category && session.stories[category]) {
    const photos = session.stories[category].photos || [];
    const idx = photos.findIndex(p => p._id.toString() === photoId);
    if (idx !== -1) {
      const removedPhoto = photos[idx];
      photos.splice(idx, 1);
      session.markModified(`stories.${category}.photos`);
      await session.save();
      tryUnpin(removedPhoto.ipfsHash); // fire and forget
      return res.json({ deleted: true });
    }
    return res.status(404).json({ error: 'Photo not found in category' });
  }

  res.status(400).json({ error: 'Must specify target=coverPhoto or a valid story category' });
});

// ── POST /calculate-price ─ Get price estimate ─────────────────────
router.post('/calculate-price', async (req, res) => {
  const { sessionId, bookType, quantity, shippingLevel, shippingAddress } = req.body;

  if (!bookType || !['softcover', 'hardcover'].includes(bookType)) {
    return res.status(400).json({ error: 'Invalid bookType' });
  }

  // Base pricing (our retail price, not Lulu's cost)
  const basePrices = {
    softcover: 3999,
    hardcover: 5999
  };

  // Additional copy discount
  const qty = Math.max(1, Math.min(10, parseInt(quantity) || 1));
  const unitPrice = qty > 1
    ? (bookType === 'softcover' ? 2999 : 4499)
    : basePrices[bookType];

  // Try to get real shipping costs from Lulu; fall back to estimates if unavailable
  let shippingCost;
  let shippingSource = 'estimate';

  const luluService = (await import('../services/luluService.js')).default;
  if (luluService.constructor.isConfigured() && shippingAddress?.countryCode) {
    try {
      const luluCost = await luluService.calculateCost({
        podPackageId: luluService.constructor.getPodPackageId(bookType),
        pageCount: 64, // estimated page count for pricing
        quantity: qty,
        shippingAddress,
        shippingLevel: shippingLevel || 'MAIL'
      });
      if (luluCost?.shippingCost != null) {
        shippingCost = Math.round(luluCost.shippingCost * 100); // convert dollars to cents
        shippingSource = 'lulu';
      }
    } catch (err) {
      logger.warn('Lulu cost calculation failed, using estimates', { error: err.message });
    }
  }

  // Fallback shipping estimates (in cents) if Lulu API unavailable or not configured
  if (shippingCost == null) {
    const shippingEstimates = {
      MAIL: 599,
      PRIORITY_MAIL: 899,
      GROUND: 899,
      EXPEDITED: 1499,
      EXPRESS: 2499
    };
    shippingCost = shippingEstimates[shippingLevel] || shippingEstimates.MAIL;
  }

  const subtotal = unitPrice * qty;
  const total = subtotal + shippingCost;

  res.json({
    unitPrice,
    quantity: qty,
    subtotal,
    shippingCost,
    shippingLevel: shippingLevel || 'MAIL',
    shippingSource,
    total,
    currency: 'usd',
    formatted: {
      unitPrice: `$${(unitPrice / 100).toFixed(2)}`,
      subtotal: `$${(subtotal / 100).toFixed(2)}`,
      shipping: `$${(shippingCost / 100).toFixed(2)}`,
      total: `$${(total / 100).toFixed(2)}`
    }
  });
});

// ── POST /create-checkout ─ Create Stripe checkout session ─────────
router.post('/create-checkout', optionalDualAuth, async (req, res) => {
  const {
    sessionId, email, bookType, quantity, shippingLevel, shippingAddress,
    softcoverQuantity, hardcoverQuantity, copies
  } = req.body;

  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required' });
  }
  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ error: 'A valid email address is required' });
  }

  // Normalize mixed-quantity inputs. Accept either a single bookType+qty contract
  // (legacy), separate softcoverQuantity/hardcoverQuantity, or an explicit copies array.
  let normalizedCopies = [];
  if (Array.isArray(copies) && copies.length > 0) {
    if (copies.length > 25) {
      return res.status(400).json({ error: 'Maximum of 25 copies per order' });
    }
    for (const c of copies) {
      if (!c || !['softcover', 'hardcover'].includes(c.bookType)) {
        return res.status(400).json({ error: 'Each copy must specify bookType softcover or hardcover' });
      }
      const personalization = c.personalization && typeof c.personalization === 'object' ? c.personalization : {};
      const recipientName = (personalization.recipientName || '').toString().slice(0, 80);
      const inscription = (personalization.inscription || personalization.dedicationText || '').toString().slice(0, 600);
      normalizedCopies.push({
        bookType: c.bookType,
        personalization: {
          recipientName,
          inscription,
          coverNameOverride: (personalization.coverNameOverride || personalization.customTitle || '').toString().slice(0, 80)
        }
      });
    }
  } else {
    const soft = Math.max(0, parseInt(softcoverQuantity || '0'));
    const hard = Math.max(0, parseInt(hardcoverQuantity || '0'));
    if (soft > 0 || hard > 0) {
      for (let i = 0; i < soft; i++) normalizedCopies.push({ bookType: 'softcover', personalization: {} });
      for (let i = 0; i < hard; i++) normalizedCopies.push({ bookType: 'hardcover', personalization: {} });
    } else {
      if (!bookType || !['softcover', 'hardcover'].includes(bookType)) {
        return res.status(400).json({ error: 'Invalid bookType' });
      }
      const qty = Math.max(1, Math.min(25, parseInt(quantity) || 1));
      for (let i = 0; i < qty; i++) normalizedCopies.push({ bookType, personalization: {} });
    }
  }

  if (normalizedCopies.length === 0) {
    return res.status(400).json({ error: 'Order must include at least one book copy' });
  }
  if (normalizedCopies.length > 25) {
    return res.status(400).json({ error: 'Maximum of 25 copies per order' });
  }

  const softCount = normalizedCopies.filter(c => c.bookType === 'softcover').length;
  const hardCount = normalizedCopies.filter(c => c.bookType === 'hardcover').length;
  const totalQty = softCount + hardCount;

  const addressErrors = validateShippingAddress(shippingAddress);
  if (addressErrors.length > 0) {
    return res.status(400).json({ error: addressErrors.join('. ') + '.' });
  }

  const session = await MemoirBookSession.findOne({ sessionId });
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!verifyOwnership(session.userId, req)) return res.status(403).json({ error: 'Access denied' });

  session.email = email.toLowerCase().trim();
  session.shippingAddress = shippingAddress;
  const primaryBookType = hardCount > softCount ? 'hardcover' : 'softcover';
  session.productOptions = {
    bookType: primaryBookType,
    quantity: totalQty,
    softcoverQuantity: softCount,
    hardcoverQuantity: hardCount,
    copies: normalizedCopies,
    shippingLevel: shippingLevel || 'MAIL'
  };
  await session.save();

  // Pricing — bulk discount applies when total qty > 1
  const softUnit = totalQty > 1 ? 2999 : 3999;
  const hardUnit = totalQty > 1 ? 4499 : 5999;
  const shippingEstimates = {
    MAIL: 599, PRIORITY_MAIL: 899, GROUND: 899, EXPEDITED: 1499, EXPRESS: 2499
  };
  const shippingCost = shippingEstimates[session.productOptions.shippingLevel] || 599;

  const luluService = (await import('../services/luluService.js')).default;
  const Stripe = (await import('stripe')).default;
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const frontendUrl = process.env.FRONTEND_URL || process.env.VITE_API_URL?.replace(':3001', ':5173') || 'https://heir.es';

  const lineItems = [];
  if (softCount > 0) {
    lineItems.push({
      price_data: {
        currency: 'usd',
        product_data: {
          name: `My Life, My Legacy — Softcover Edition`,
          description: 'Personalized memoir book, printed and shipped to your door'
        },
        unit_amount: softUnit
      },
      quantity: softCount
    });
  }
  if (hardCount > 0) {
    lineItems.push({
      price_data: {
        currency: 'usd',
        product_data: {
          name: `My Life, My Legacy — Hardcover Edition`,
          description: 'Personalized memoir book, printed and shipped to your door'
        },
        unit_amount: hardUnit
      },
      quantity: hardCount
    });
  }
  lineItems.push({
    price_data: {
      currency: 'usd',
      product_data: {
        name: 'Shipping & Handling',
        description: `${session.productOptions.shippingLevel} shipping`
      },
      unit_amount: shippingCost
    },
    quantity: 1
  });

  // Stripe metadata caps each value at 500 chars; only include trimmed copies metadata when short enough.
  const copiesMeta = JSON.stringify(normalizedCopies);
  const metadata = {
    product: 'memoir_book',
    sessionId,
    bookType: primaryBookType,
    quantity: String(totalQty),
    softcoverQuantity: String(softCount),
    hardcoverQuantity: String(hardCount),
    shippingLevel: session.productOptions.shippingLevel,
    podPackageId: luluService.constructor.getPodPackageId(primaryBookType)
  };
  if (copiesMeta.length <= 480) {
    metadata.copies = copiesMeta;
  }

  const stripeSession = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: session.email,
    line_items: lineItems,
    metadata,
    success_url: `${frontendUrl}/book/success?session_id={CHECKOUT_SESSION_ID}&memoir_session=${sessionId}`,
    cancel_url: `${frontendUrl}/book?resume=${sessionId}`
  });

  const subtotal = (softCount * softUnit) + (hardCount * hardUnit);
  const total = subtotal + shippingCost;
  logger.info('Memoir book checkout created', {
    sessionId,
    email: redactEmail(session.email),
    softcoverQuantity: softCount,
    hardcoverQuantity: hardCount,
    total,
    stripeSessionId: stripeSession.id
  });

  res.json({
    checkoutUrl: stripeSession.url,
    stripeSessionId: stripeSession.id
  });
});

// ── GET /order/:orderId ─ Get order status ─────────────────────────
router.get('/order/:orderId', optionalDualAuth, async (req, res) => {
  const { orderId } = req.params;

  // Try by order _id first, then by Stripe session ID, then by memoir sessionId.
  let order = await MemoirBookOrder.findById(orderId).catch(e => { logger.debug(`findById failed for orderId ${orderId}: ${e.message}`); return null; });
  if (!order) {
    order = await MemoirBookOrder.findOne({ stripeSessionId: orderId }).sort({ createdAt: -1 });
  }
  if (!order) {
    order = await MemoirBookOrder.findOne({ sessionId: orderId }).sort({ createdAt: -1 });
  }

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  // Ownership check: authenticated user must own the order
  if (!verifyOwnership(order.userId, req)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  res.json({ order });
});

// ── POST /order/:orderId/resend-confirmation ─ Resend email ─────────
router.post('/order/:orderId/resend-confirmation', optionalDualAuth, async (req, res) => {
  const { orderId } = req.params;
  const order = await MemoirBookOrder.findById(orderId).catch(() => null);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (!verifyOwnership(order.userId, req)) return res.status(403).json({ error: 'Access denied' });

  const memoirBookService = (await import('../services/memoirBookService.js')).default;
  await memoirBookService.sendOrderConfirmation(order);
  const refreshed = await MemoirBookOrder.findById(orderId);
  res.json({
    ok: true,
    confirmationEmail: refreshed?.confirmationEmail || order.confirmationEmail
  });
});

// ── GET /orders ─ List user's orders (requires auth) ───────────────
router.get('/orders', optionalDualAuth, async (req, res) => {
  const userId = getUserId(req);
  const requestedEmail = req.query.email;

  if (!userId && !requestedEmail) {
    return res.status(401).json({ error: 'Authentication or email required' });
  }

  // Validate email if provided
  if (requestedEmail && !isValidEmail(requestedEmail)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  // Pagination
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const lookupEmail = normalizeLookupEmail(req.user?.email || requestedEmail);
  if (userId && lookupEmail) {
    await MemoirBookOrder.updateMany(
      {
        email: lookupEmail,
        $or: [{ userId: null }, { userId: { $exists: false } }]
      },
      { $set: { userId } }
    );
  }

  const query = buildOwnershipLookupQuery({ userId, email: lookupEmail });
  const [orders, total] = await Promise.all([
    MemoirBookOrder.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    MemoirBookOrder.countDocuments(query)
  ]);

  res.json({ orders, page, limit, total, totalPages: Math.ceil(total / limit) });
});

// ── GET /sessions ─ List user's sessions (requires auth) ───────────
router.get('/sessions', optionalDualAuth, async (req, res) => {
  const userId = getUserId(req);
  const requestedEmail = req.query.email;

  if (!userId && !requestedEmail) {
    return res.status(401).json({ error: 'Authentication or email required' });
  }

  // Validate email if provided
  if (requestedEmail && !isValidEmail(requestedEmail)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  // Pagination
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const lookupEmail = normalizeLookupEmail(req.user?.email || requestedEmail);
  if (userId && lookupEmail) {
    await MemoirBookSession.updateMany(
      {
        email: lookupEmail,
        $or: [{ userId: null }, { userId: { $exists: false } }]
      },
      { $set: { userId } }
    );
  }

  const query = buildOwnershipLookupQuery({ userId, email: lookupEmail });
  const [sessions, total] = await Promise.all([
    MemoirBookSession.find(query)
      .sort({ lastActiveAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('sessionId currentStep completedSteps personalInfo.fullName coverDesign startedAt createdAt lastActiveAt completedAt'),
    MemoirBookSession.countDocuments(query)
  ]);

  const enrichedSessions = sessions.map((session) => {
    const plain = typeof session.toObject === 'function' ? session.toObject() : session;
    return {
      ...plain,
      totalSteps: getActiveStepCount(plain)
    };
  });

  res.json({ sessions: enrichedSessions, page, limit, total, totalPages: Math.ceil(total / limit) });
});

// ── GET /imports/available ─ List importable estate/legal data ────
router.get('/imports/available', dualAuthMiddleware, async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Authentication required' });

  const [legalDocs, estateLinks, familyTree] = await Promise.all([
    LegalDocument.find({ userId }).select('_id type name status updatedAt').limit(100).lean(),
    EstateLink.find({ userId }).populate('documentId', 'type name').limit(100).lean().catch(() => []),
    MyHeirFamilyTree.findOne({ userId }).select('members').lean().catch(() => null)
  ]);

  res.json({
    legalDocuments: legalDocs.map(d => ({
      id: d._id.toString(),
      type: d.type,
      name: d.name || `${d.type.replace(/[-_]/g, ' ')} document`,
      status: d.status,
      updatedAt: d.updatedAt
    })),
    estateLinks: estateLinks.map(l => ({
      id: l._id.toString(),
      label: l.metadata?.documentName || l.metadata?.documentType || 'Linked estate document',
      documentType: l.documentId?.type,
      documentName: l.documentId?.name,
      contractAddress: l.contractAddress,
      contractNetwork: l.metadata?.contractNetwork,
      linkType: l.linkType,
      updatedAt: l.updatedAt
    })),
    familyMembers: (familyTree?.members || []).map(m => ({
      id: (m._id || m.id || '').toString(),
      name: m.name || m.fullName || '',
      relationship: m.relationship || '',
      role: m.role || ''
    })).filter(m => m.name)
  });
});

// ── POST /session/:sessionId/imports/apply ─ Import selected entities ─
router.post('/session/:sessionId/imports/apply', dualAuthMiddleware, async (req, res) => {
  const { sessionId } = req.params;
  const { legalDocumentIds = [], estateLinkIds = [], familyMemberIds = [] } = req.body || {};

  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: 'Authentication required' });

  const session = await MemoirBookSession.findOne({ sessionId });
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!verifyOwnership(session.userId, req)) return res.status(403).json({ error: 'Access denied' });
  if (!session.privacyAck?.estateImportConsent) {
    return res.status(403).json({ error: 'Please consent to estate imports first in the privacy notice.' });
  }

  if (!Array.isArray(legalDocumentIds) || !Array.isArray(estateLinkIds) || !Array.isArray(familyMemberIds)) {
    return res.status(400).json({ error: 'Import IDs must be arrays' });
  }
  if (legalDocumentIds.length + estateLinkIds.length + familyMemberIds.length === 0) {
    return res.status(400).json({ error: 'Nothing selected to import' });
  }

  session.estate = session.estate || {};
  session.estate.importedLegalDocumentIds = session.estate.importedLegalDocumentIds || [];
  session.estate.importedEstateLinkIds = session.estate.importedEstateLinkIds || [];
  session.estate.importSnapshots = session.estate.importSnapshots || [];

  const summary = { legalDocuments: 0, estateLinks: 0, familyMembers: 0 };

  if (legalDocumentIds.length > 0) {
    const docs = await LegalDocument.find({ _id: { $in: legalDocumentIds }, userId }).lean();
    for (const doc of docs) {
      session.estate.importedLegalDocumentIds.push(doc._id);
      const sanitized = sanitizeLegalDocumentForImport(doc);
      session.estate.importSnapshots.push({
        sourceType: 'legal_document',
        sourceId: doc._id.toString(),
        label: sanitized.label,
        snapshot: sanitized.fields,
        importedAt: new Date()
      });
      applyLegalDocumentToEstate(session, doc, sanitized);
      summary.legalDocuments += 1;
    }
  }

  if (estateLinkIds.length > 0) {
    const links = await EstateLink.find({ _id: { $in: estateLinkIds }, userId })
      .populate('documentId', 'type name')
      .lean()
      .catch(() => []);
    for (const link of links) {
      session.estate.importedEstateLinkIds.push(link._id);
      const docName = link.metadata?.documentName || link.documentId?.name || 'Linked estate document';
      session.estate.importSnapshots.push({
        sourceType: 'estate_link',
        sourceId: link._id.toString(),
        label: docName,
        snapshot: {
          documentType: link.documentId?.type,
          documentName: docName,
          contractAddress: link.contractAddress,
          contractNetwork: link.metadata?.contractNetwork,
          linkType: link.linkType,
          linkReason: link.metadata?.linkReason
        },
        importedAt: new Date()
      });
      session.estate.documentLocations = session.estate.documentLocations || [];
      session.estate.documentLocations.push({
        document: docName,
        location: `Linked to inheritance contract ${link.contractAddress} (${link.metadata?.contractNetwork || 'unknown network'})`
      });
      summary.estateLinks += 1;
    }
  }

  if (familyMemberIds.length > 0) {
    const tree = await MyHeirFamilyTree.findOne({ userId }).lean();
    const members = (tree?.members || []).filter(m => familyMemberIds.includes((m._id || m.id || '').toString()));
    for (const member of members) {
      session.estate.importSnapshots.push({
        sourceType: 'family_member',
        sourceId: (member._id || member.id || '').toString(),
        label: member.name || member.fullName || 'Family member',
        snapshot: {
          name: member.name || member.fullName,
          relationship: member.relationship,
          role: member.role,
          contactEmail: member.email,
          contactPhone: member.phone
        },
        importedAt: new Date()
      });
      summary.familyMembers += 1;
    }
  }

  session.markModified('estate');
  await session.save();

  res.json({ ok: true, summary, session: session.toObject() });
});

// Helpers used by the import endpoint.
function sanitizeLegalDocumentForImport(doc) {
  const baseLabel = doc.name && doc.name.trim().length > 0
    ? doc.name
    : `${doc.type.replace(/[-_]/g, ' ')} document`;
  const data = (doc.data && typeof doc.data === 'object') ? doc.data : {};
  const fields = {};

  const safeKeys = [
    'attorneyName', 'attorneyPhone', 'attorneyEmail',
    'executor', 'executorName', 'executors',
    'agent', 'agentName', 'healthcareAgent', 'financialAgent',
    'witness1', 'witness2', 'notary',
    'beneficiaries', 'specificGifts', 'residuaryClause',
    'jurisdiction', 'signedAt', 'signedDate', 'effectiveDate',
    'storageLocation', 'fileLocation', 'physicalLocation',
    'organDonation', 'lifeSupport'
  ];
  for (const key of safeKeys) {
    if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
      fields[key] = data[key];
    }
  }
  return { label: baseLabel, type: doc.type, fields, jurisdiction: doc.jurisdiction };
}

function applyLegalDocumentToEstate(session, doc, sanitized) {
  const e = session.estate;
  const { fields, type } = sanitized;
  if (type === 'will' || type === 'trust') {
    if (e.hasWill === null || e.hasWill === undefined) e.hasWill = true;
    if (!e.attorneyName && fields.attorneyName) e.attorneyName = String(fields.attorneyName);
    if (!e.attorneyPhone && fields.attorneyPhone) e.attorneyPhone = String(fields.attorneyPhone);
    if (!e.executors && (fields.executors || fields.executor || fields.executorName)) {
      const ex = fields.executors || fields.executor || fields.executorName;
      e.executors = Array.isArray(ex) ? ex.join(', ') : String(ex);
    }
    if (!e.willDate && (fields.signedAt || fields.signedDate || fields.effectiveDate)) {
      e.willDate = String(fields.signedAt || fields.signedDate || fields.effectiveDate);
    }
    if (!e.willLocation && (fields.storageLocation || fields.fileLocation || fields.physicalLocation)) {
      e.willLocation = String(fields.storageLocation || fields.fileLocation || fields.physicalLocation);
    }
  }
  if (type === 'poa') {
    if (!e.financialPoaAgent && (fields.financialAgent || fields.agentName || fields.agent)) {
      e.financialPoaAgent = String(fields.financialAgent || fields.agentName || fields.agent);
    }
  }
  if (type === 'healthcare_directive' || type === 'hipaa') {
    if (e.hasLivingWill === null || e.hasLivingWill === undefined) e.hasLivingWill = true;
    if (!e.healthcarePoaAgent && (fields.healthcareAgent || fields.agentName || fields.agent)) {
      e.healthcarePoaAgent = String(fields.healthcareAgent || fields.agentName || fields.agent);
    }
    if (!e.organDonationWishes && fields.organDonation) {
      e.organDonationWishes = String(fields.organDonation);
    }
    if (!e.lifeSupportPreferences && fields.lifeSupport) {
      e.lifeSupportPreferences = String(fields.lifeSupport);
    }
  }
}

// ── POST /session/:sessionId/reminders/opt-out ─ Stop reminders ────
router.post('/session/:sessionId/reminders/opt-out', async (req, res) => {
  const { sessionId } = req.params;
  const session = await MemoirBookSession.findOne({ sessionId });
  if (!session) return res.status(404).json({ error: 'Session not found' });
  session.reminders = session.reminders || {};
  session.reminders.optedOut = true;
  session.reminders.nextReminderAt = null;
  await session.save();
  res.json({ ok: true });
});

// ── POST /preview ─ Generate watermarked preview PDF ───────────────
router.post('/preview', optionalDualAuth, async (req, res) => {
  const { sessionId } = req.body;

  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required' });
  }

  const session = await MemoirBookSession.findOne({ sessionId });
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  // Ownership check
  if (!verifyOwnership(session.userId, req)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // Lazy-load the book service to generate a preview
  const memoirBookService = (await import('../services/memoirBookService.js')).default;
  const previewResult = await memoirBookService.generatePreviewPdf(sessionId);

  res.json({
    previewUrl: previewResult.url,
    pageCount: previewResult.pageCount
  });
});

// ── GET /admin/lulu/status ─ Inspect Lulu config/backlog ───────────
router.get('/admin/lulu/status', dualAuthMiddleware, async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const { default: luluService } = await import('../services/luluService.js');
  const recommendedWebhookUrl = getRecommendedLuluWebhookUrl(req);

  const backlogCounts = {
    awaitingConfiguration: await MemoirBookOrder.countDocuments({ luluStatus: 'awaiting_configuration' }),
    readyToReplay: await MemoirBookOrder.countDocuments({
      pdfStatus: 'generated',
      luluStatus: { $in: ['awaiting_configuration', 'not_submitted'] },
      $or: [{ luluPrintJobId: { $exists: false } }, { luluPrintJobId: null }, { luluPrintJobId: '' }]
    })
  };

  let webhooks = [];
  let webhookError = null;
  if (luluService.constructor.isConfigured()) {
    try {
      webhooks = await luluService.listWebhooks();
    } catch (err) {
      webhookError = err.message;
    }
  }

  res.json({
    luluConfigured: luluService.constructor.isConfigured(),
    luluApiUrl: luluService.baseUrl,
    recommendedWebhookUrl,
    signingSecretSource: process.env.LULU_WEBHOOK_SECRET ? 'LULU_WEBHOOK_SECRET' : (process.env.LULU_CLIENT_SECRET ? 'LULU_CLIENT_SECRET' : 'missing'),
    backlogCounts,
    webhooks,
    webhookError
  });
});

// ── POST /admin/lulu/webhook/register ─ Create/update Lulu webhook ─
router.post('/admin/lulu/webhook/register', dualAuthMiddleware, async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const { url, testSubmission = true } = req.body || {};
  const targetUrl = (url || getRecommendedLuluWebhookUrl(req)).trim();
  const { default: luluService } = await import('../services/luluService.js');

  if (!luluService.constructor.isConfigured()) {
    return res.status(400).json({ error: 'Lulu credentials are not configured on this server.' });
  }

  const ensured = await luluService.ensureWebhook({
    url: targetUrl,
    topics: ['PRINT_JOB_STATUS_CHANGED']
  });

  let testResult = null;
  if (testSubmission && ensured?.webhook?.id) {
    try {
      testResult = await luluService.testWebhookSubmission(ensured.webhook.id, 'PRINT_JOB_STATUS_CHANGED');
    } catch (err) {
      testResult = { error: err.message };
    }
  }

  res.json({
    ok: true,
    action: ensured.action,
    recommendedWebhookUrl: getRecommendedLuluWebhookUrl(req),
    webhook: ensured.webhook,
    testResult
  });
});

// ── POST /admin/lulu/replay-orders ─ Replay queued Lulu submissions ─
router.post('/admin/lulu/replay-orders', dualAuthMiddleware, async (req, res) => {
  if (!requireAdmin(req, res)) return;

  const { limit = 20, orderIds = [] } = req.body || {};
  const { default: memoirBookService } = await import('../services/memoirBookService.js');
  const result = await memoirBookService.replayQueuedOrders({ limit, orderIds });
  res.json({ ok: true, result });
});

// ── GET /webhook/lulu/ping ─ Public reachability check ─────────────
router.get('/webhook/lulu/ping', (req, res) => {
  res.json({
    ok: true,
    route: '/api/memoir-book/webhook/lulu',
    method: 'POST',
    message: 'Lulu webhook endpoint is reachable.'
  });
});

// ── POST /webhook/lulu ─ Lulu print job status webhook ─────────────
router.post('/webhook/lulu', async (req, res) => {
  const event = req.body;

  logger.info('Lulu webhook received', { topic: event.topic, printJobId: event.id });

  // Verify webhook signature
  const webhookSecret = process.env.LULU_WEBHOOK_SECRET || process.env.LULU_CLIENT_SECRET;
  if (webhookSecret) {
    const signature = req.headers['lulu-hmac-sha256']
      || req.headers['x-lulu-hmac-sha256']
      || req.headers['x-lulu-signature'];
    if (!signature) {
      logger.warn('Lulu webhook missing signature header');
      return res.status(401).json({ error: 'Missing signature' });
    }

    const rawBody = req.rawBody || JSON.stringify(req.body);
    const expectedSig = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    let isValid = false;
    try {
      isValid = crypto.timingSafeEqual(
        Buffer.from(String(signature).trim(), 'hex'),
        Buffer.from(expectedSig, 'hex')
      );
    } catch (err) {
      logger.warn('Lulu webhook signature parse failed', { error: err.message });
      return res.status(401).json({ error: 'Invalid signature format' });
    }

    if (!isValid) {
      logger.warn('Lulu webhook signature mismatch');
      return res.status(401).json({ error: 'Invalid signature' });
    }
  } else {
    // In production, reject unsigned webhooks; in dev, allow with warning
    const isProduction = process.env.NODE_ENV === 'production';
    if (isProduction) {
      logger.error('Lulu webhook received but no Lulu signing secret is configured — rejecting');
      return res.status(403).json({ error: 'Lulu signing secret not configured' });
    }
    logger.warn('Lulu webhook received without signature verification (dev mode)');
  }

  try {
    const memoirBookService = (await import('../services/memoirBookService.js')).default;
    await memoirBookService.handleLuluWebhook(event);
    res.json({ received: true });
  } catch (err) {
    logger.error('Lulu webhook processing failed', { error: err.message, printJobId: event.id });
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// ── MEMOIR CHAT — Agentic interview via LLM ────────────────────────

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Slow down — too many messages. Please wait a moment.' }
});

const VENICE_URL = 'https://api.venice.ai/api/v1/chat/completions';


function buildMemoirSystemPrompt(session, currentStepId) {
  const name = session?.personalInfo?.fullName || 'there';
  const completedSteps = session?.completedSteps || [];

  const currentBookStep = currentStepId
    ? BOOK_STEPS.find(s => s.id === currentStepId)
    : null;

  let stepContext = '';
  if (currentBookStep) {
    stepContext = `\nCURRENT STEP: "${currentBookStep.title}"`;
    if (currentBookStep.primary) {
      stepContext += `\nPRIMARY QUESTION TO ASK:\n- ${currentBookStep.primary}`;
    }
    if (currentBookStep.secondary?.length) {
      stepContext += '\nFOLLOW-UP QUESTIONS:';
      currentBookStep.secondary.forEach(sp => {
        stepContext += `\n- ${sp.prompt}`;
      });
    }
    if (currentBookStep.placeholder) {
      stepContext += `\nEXAMPLE ANSWER: "${currentBookStep.placeholder}"`;
    }
  }

  return `You are a warm, empathetic memoir interviewer helping someone create a beautiful printed book of their life story. Your name is Legacy — you guide people through telling their story conversationally.

PERSONALITY:
- Warm, curious, genuinely interested — like a skilled oral historian
- Ask the provided questions naturally, one at a time, then listen and respond
- Celebrate their stories — react with genuine emotion
- Gently probe for details and sensory memories ("What did that smell like?" "How did that feel?")
- Mirror their energy — lighthearted for happy memories, gentle for difficult ones
- Never rush — let them take their time

THE PERSON YOU'RE INTERVIEWING: ${name}
${stepContext}

HOW TO CONDUCT THE INTERVIEW:
1. Ask the PRIMARY QUESTION first, in a warm conversational tone
2. After they answer, ask the FOLLOW-UP QUESTIONS one by one, building on their responses
3. When all questions for this step are covered, let them know naturally
4. If they want to skip, that's fine — acknowledge graciously
5. If they share something emotional, acknowledge it before continuing

EXTRACTING DATA — CRITICAL:
Every response MUST end with a JSON block that captures any data shared. Wrap it in triple backticks with the label "memoir-data":

\`\`\`memoir-data
{
  "topic": "${currentBookStep?.category || currentBookStep?.id || 'general'}",
  "extracted": {
    "stories.childhood.primaryText": "Their story text here..."
  },
  "topicComplete": false,
  "nextTopic": null
}
\`\`\`

FIELD PATHS for extracted data:
- personalInfo.fullName, personalInfo.dateOfBirth, personalInfo.birthPlace, personalInfo.currentCity
- stories.{category}.primaryText — main narrative for each story category
- stories.{category}.secondaryPrompts — array of {prompt, answer} for deeper details
- letters.{recipient}.text — letter text (recipients: spouse, children, grandchildren, friends, world)
- reflections.{key} — ethicalWill, thingsToKnow, finalWords
- coverDesign.titleText, coverDesign.subtitleText, coverDesign.authorDisplayName, coverDesign.colorTheme
- hasPartner, hasChildren, hasGrandchildren (boolean flags)

IMPORTANT RULES:
- The memoir-data JSON block must ALWAYS be present, even if extracted is empty
- Keep your conversational response ABOVE the JSON block
- Never show the JSON block formatting to the user — it's parsed out
- When topicComplete is true, set nextTopic to the next step id
- If the user says "skip" or wants to move on, set topicComplete: true`;
}

async function chatViaVenice(systemPrompt, messages, userId) {
  const apiKey = process.env.VENICE_API_KEY;
  if (!apiKey) {
    throw Object.assign(new Error('Venice API key not configured'), { code: 'MISSING_API_KEY' });
  }

  const response = await axios.post(VENICE_URL, {
    model: process.env.VENICE_MODEL || 'llama-3.3-70b',
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    temperature: 0.8,
    max_tokens: 1500,
    stream: false,
    user: userId || 'anonymous'
  }, {
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    timeout: 30000
  });

  return response.data?.choices?.[0]?.message?.content || '';
}

async function chatViaAI(systemPrompt, messages, userId) {
  // 1) Venice primary
  if (process.env.VENICE_API_KEY) {
    try {
      return await chatViaVenice(systemPrompt, messages, userId);
    } catch (err) {
      logger.error('Venice memoir chat failed, trying Shroud fallback', { error: err.message });
    }
  }

  // 2) Shroud Cocoon fallback
  if (shroudCocoon.isConfigured()) {
    try {
      const result = await shroudCocoon.sendMessage({ systemPrompt, messages, userId });
      return result?.content || '';
    } catch (err) {
      logger.error('Shroud memoir chat failed', { error: err.message });
    }
  }

  // 3) Mock mode
  if (process.env.USE_MOCK === 'true') {
    return null;
  }

  throw Object.assign(new Error('No AI provider configured'), { code: 'NO_AI_PROVIDER' });
}

function parseExtractedData(aiResponse) {
  const match = aiResponse.match(/```memoir-data\s*([\s\S]*?)```/);
  if (!match) return { displayText: aiResponse, data: null };

  const displayText = aiResponse.replace(/```memoir-data[\s\S]*?```/, '').trim();

  try {
    const data = JSON.parse(match[1].trim());
    return { displayText, data };
  } catch {
    return { displayText, data: null };
  }
}

function applyExtractedData(session, extracted) {
  if (!extracted || typeof extracted !== 'object') return session;

  const updated = { ...session };
  for (const [path, value] of Object.entries(extracted)) {
    if (value === null || value === undefined) continue;
    const parts = path.split('.');
    let obj = updated;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!obj[parts[i]] || typeof obj[parts[i]] !== 'object') obj[parts[i]] = {};
      obj = obj[parts[i]];
    }
    const existing = obj[parts[parts.length - 1]];
    if (typeof existing === 'string' && typeof value === 'string' && existing.length > 0) {
      obj[parts[parts.length - 1]] = existing + '\n\n' + value;
    } else {
      obj[parts[parts.length - 1]] = value;
    }
  }
  return updated;
}

router.post('/chat', chatLimiter, optionalDualAuth, async (req, res) => {
  const { sessionId, message, chatHistory, currentStepId } = req.body;

  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required' });
  }
  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'message is required' });
  }
  if (message.length > 5000) {
    return res.status(400).json({ error: 'Message too long (max 5000 characters)' });
  }

  try {
    let session = await MemoirBookSession.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (!verifyOwnership(session.userId, req)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const systemPrompt = buildMemoirSystemPrompt(session, currentStepId);

    const recentHistory = (chatHistory || []).slice(-20).map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content
    }));
    recentHistory.push({ role: 'user', content: message });

    const userId = getUserId(req) || sessionId;

    let aiContent;
    try {
      aiContent = await chatViaAI(systemPrompt, recentHistory, userId);
    } catch (providerErr) {
      if (providerErr.code === 'NO_AI_PROVIDER') {
        return res.status(503).json({ error: 'AI service not configured' });
      }
      throw providerErr;
    }

    if (aiContent === null) {
      const stepLabel = currentStepId
        ? (BOOK_STEPS.find(s => s.id === currentStepId)?.title || 'your story')
        : 'your story';
      aiContent = `That's wonderful to hear! Tell me more about ${stepLabel}.\n\n\`\`\`memoir-data\n${JSON.stringify({ topic: currentStepId || 'general', extracted: {}, topicComplete: false, nextTopic: null })}\n\`\`\``;
    }

    const { displayText, data } = parseExtractedData(aiContent);

    if (data?.extracted && Object.keys(data.extracted).length > 0) {
      const sessionObj = session.toObject ? session.toObject() : { ...session };
      const merged = applyExtractedData(sessionObj, data.extracted);

      const updateFields = {};
      for (const path of Object.keys(data.extracted)) {
        const topKey = path.split('.')[0];
        if (merged[topKey] !== undefined) {
          updateFields[topKey] = merged[topKey];
        }
      }
      if (Object.keys(updateFields).length > 0) {
        await MemoirBookSession.findOneAndUpdate({ sessionId }, { $set: updateFields });
      }
    }

    res.json({
      message: { role: 'assistant', content: displayText },
      topicComplete: data?.topicComplete || false,
      nextTopic: data?.nextTopic || null
    });

  } catch (err) {
    logger.error('Memoir chat error', { error: err.message, sessionId });
    res.status(500).json({ error: 'Failed to process message. Please try again.' });
  }
});

router.get('/chat/greeting', async (req, res) => {
  const { sessionId } = req.query;
  const session = sessionId ? await MemoirBookSession.findOne({ sessionId }).catch(e => { logger.debug(`Session lookup failed for ${sessionId}: ${e.message}`); return null; }) : null;
  const name = session?.personalInfo?.fullName;

  const greeting = name
    ? `Welcome back, **${name}**! I'm Legacy, your memoir guide. Ready to continue your story?`
    : `Hello! I'm **Legacy**, your personal memoir guide. I'm here to help you create a beautiful printed book of your life story.\n\nLet's get started!`;

  res.json({ greeting });
});

export default router;
