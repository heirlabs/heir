import express from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import rateLimit from 'express-rate-limit';
import { ethers } from 'ethers';
import { Connection, PublicKey } from '@solana/web3.js';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import { DeployedContract } from '../models/DeployedContract.js';
import AuditLog from '../models/AuditLog.js';
import { GovAlert } from '../models/GovAlert.js';
import { TrustDocument } from '../models/TrustDocument.js';
import { createLogger } from '../utils/logger.js';
import { verifyGovAuth } from '../middleware/govAuth.js';
import { logAudit } from '../middleware/auditLogger.js';
import NotificationDispatcher from '../services/notificationDispatcher.js';

const logger = createLogger('Gov');
const router = express.Router();

// JWT Secret - Required in production
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  logger.error('FATAL: JWT_SECRET must be set in production!');
  process.exit(1);
}

const JWT_SECRET =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV !== 'production'
    ? 'dev-secret-key-ONLY-for-development'
    : undefined);

// Email Transport (Brevo/SMTP)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
  port: process.env.SMTP_PORT || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS || process.env.EMAIL_PASSWORD,
  },
});

const getGovApprovedEmails = () => {
  const raw = process.env.GOV_APPROVED_EMAILS || '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
};

const isGovEmailAllowed = (email) => {
  const approved = getGovApprovedEmails();
  if (approved.length === 0) return false;
  return approved.includes(String(email || '').trim().toLowerCase());
};

const getGovCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
});

const govMagicLinkLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many login link requests. Please wait before requesting another.',
      retryAfter: req.rateLimit.resetTime,
    });
  },
});

const govAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many authentication attempts. Please try again later.',
      retryAfter: req.rateLimit.resetTime,
    });
  },
});

// POST /api/gov/auth/magic-link - Request magic link (allowlisted emails only)
router.post('/auth/magic-link', govMagicLinkLimiter, async (req, res) => {
  const { email } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!normalizedEmail) return res.status(400).json({ error: 'Email required' });

  if (!process.env.GOV_APPROVED_EMAILS) {
    logger.error('GOV_APPROVED_EMAILS not set - gov portal disabled');
    return res.status(503).json({ error: 'Government portal is not configured' });
  }

  if (!isGovEmailAllowed(normalizedEmail)) {
    // Avoid leaking allowlist details
    logger.warn('Gov portal login denied (email not allowlisted)', { email: normalizedEmail });
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    let user = await User.findOne({ email: normalizedEmail });

    // Create user if doesn't exist (gov users are still Users for now)
    if (!user) {
      user = new User({ email: normalizedEmail });
    }

    // Generate token + hash
    const token = crypto.randomBytes(32).toString('hex');
    const hash = crypto.createHash('sha256').update(token).digest('hex');

    user.auth.magicLinkToken = hash;
    user.auth.magicLinkExpires = Date.now() + 30 * 60 * 1000; // 30 mins
    await user.save();

    // Send Email - Use CLIENT_URL from env, fallback to production URL
    const clientUrl = process.env.CLIENT_URL || 'https://h3ir.com';
    const link = `${clientUrl}/gov?token=${token}&email=${encodeURIComponent(normalizedEmail)}`;

    // In dev mode only, return link if no SMTP configured
    // SECURITY: Never expose devLink in production
    if (process.env.NODE_ENV !== 'production' && !process.env.SMTP_USER) {
      logger.debug('Gov Magic Link (Dev Mode)', { link, email: normalizedEmail });
      return res.json({ success: true, devLink: link });
    }

    // In production without SMTP, fail gracefully
    if (!process.env.SMTP_USER) {
      logger.error('SMTP not configured in production - cannot send gov magic link');
      return res
        .status(503)
        .json({ error: 'Email service unavailable. Please try again later.' });
    }

    const smtpFrom = process.env.SMTP_FROM || 'HEIR <noreply@heir.es>';
    logger.debug('Sending gov magic link email', {
      to: normalizedEmail,
      from: smtpFrom,
      smtpHost: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
      smtpConfigured: !!process.env.SMTP_USER
    });

    // Plain-text version for better deliverability
    const textContent = `Government Regulator Portal Login

You requested a secure login link for the Heir government regulator dashboard.

Click here to access the dashboard:
${link}

This link will expire in 30 minutes.

If you didn't request this login, you can safely ignore this email.

© ${new Date().getFullYear()} Heir Protocol.`;

    const emailResult = await transporter.sendMail({
      from: smtpFrom,
      to: normalizedEmail,
      subject: 'Government Regulator Portal Login',
      text: textContent,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Government Regulator Portal Login</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #0a0a0a; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #ffffff;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0a0a0a;">
            <tr>
              <td align="center" style="padding: 40px 0;">
                <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #111111; border-radius: 16px; border: 1px solid #333333; overflow: hidden;">
                  <tr>
                    <td align="center" style="padding: 40px 0 20px 0;">
                      <img src="https://www.heir.es/assets/logo-geometric.png" alt="Heir Logo" width="60" height="60" style="display: block;" />
                      <h1 style="margin: 20px 0 0 0; font-size: 18px; letter-spacing: 2px; color: #ffffff; text-transform: uppercase;">HEIR</h1>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding: 0 40px;">
                      <h2 style="color: #cfb53b; font-size: 24px; margin-bottom: 16px; font-weight: 300;">Government Regulator Portal</h2>
                      <p style="color: #cccccc; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                        You requested a secure login link. Click below to access the regulator dashboard.
                      </p>
                      <table border="0" cellspacing="0" cellpadding="0">
                        <tr>
                          <td align="center" style="border-radius: 30px; background: linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%);">
                            <a href="${link}" target="_blank" style="font-size: 16px; font-family: Helvetica, Arial, sans-serif; color: #000000; text-decoration: none; padding: 14px 36px; border-radius: 30px; display: inline-block; font-weight: bold;">Access Dashboard</a>
                          </td>
                        </tr>
                      </table>
                      <p style="color: #666666; font-size: 13px; margin-top: 28px; line-height: 1.5;">
                        This link will expire in 30 minutes.<br/>
                        If you didn't request this login, you can safely ignore this email.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding: 24px 40px; background-color: #050505; border-top: 1px solid #222222;">
                      <p style="color: #444444; font-size: 12px; margin: 0;">
                        &copy; ${new Date().getFullYear()} Heir Protocol.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    });

    // Log detailed send results for debugging deliverability
    logger.info('Gov magic link email sent', { 
      email: normalizedEmail,
      messageId: emailResult.messageId,
      accepted: emailResult.accepted,
      rejected: emailResult.rejected,
      response: emailResult.response
    });
    return res.json({ success: true, messageId: emailResult.messageId });
  } catch (err) {
    logger.error('Gov magic link generation failed', {
      email: normalizedEmail,
      errorMessage: err.message,
      errorCode: err.code,
      command: err.command,
      response: err.response
    });
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/gov/auth/verify - Verify token & set gov session cookie
router.post('/auth/verify', govAuthLimiter, async (req, res) => {
  const { email, token, deviceId } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const rawToken = String(token || '').trim();

  if (!normalizedEmail || !rawToken) {
    return res.status(400).json({ error: 'Missing credentials' });
  }

  if (!isGovEmailAllowed(normalizedEmail)) {
    logger.warn('Gov verify denied (email not allowlisted)', { email: normalizedEmail });
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const user = await User.findOne({
      email: normalizedEmail,
      'auth.magicLinkToken': hash,
      'auth.magicLinkExpires': { $gt: Date.now() },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired link' });
    }

    // Clear token
    user.auth.magicLinkToken = undefined;
    user.auth.magicLinkExpires = undefined;
    await user.save();

    // Access token (15 minutes)
    const accessToken = jwt.sign(
      { id: user._id, email: user.email, scope: 'gov' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    // Refresh token (30 days)
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
      deviceId: deviceId || crypto.randomBytes(16).toString('hex'),
    };
    const refreshTokenDoc = await RefreshToken.createForUser(user._id, deviceInfo, 30);

    // Set cookies
    res.cookie('gov_auth', accessToken, {
      ...getGovCookieOptions(),
      maxAge: 15 * 60 * 1000,
    });
    res.cookie('gov_refresh', refreshTokenDoc.token, {
      ...getGovCookieOptions(),
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      success: true,
      user: {
        email: user.email,
      },
    });
  } catch (err) {
    logger.error('Gov token verify failed', err);
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/gov/auth/me - Current gov session
router.get('/auth/me', verifyGovAuth, async (req, res) => {
  return res.json({
    user: {
      email: req.user?.email || req.govUser?.email,
    },
  });
});

// POST /api/gov/auth/refresh - Refresh gov access token using gov_refresh cookie
router.post('/auth/refresh', govAuthLimiter, async (req, res) => {
  const refreshToken = req.cookies?.gov_refresh;

  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token provided' });
  }

  try {
    const tokenDoc = await RefreshToken.verifyToken(refreshToken);
    if (!tokenDoc) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const user = tokenDoc.userId;
    if (!user?.email || !isGovEmailAllowed(user.email)) {
      // Revoke if user is no longer allowlisted
      try {
        await tokenDoc.revoke();
      } catch (e) {
        logger.warn('Failed to revoke gov refresh token', e);
      }
      res.clearCookie('gov_auth');
      res.clearCookie('gov_refresh');
      return res.status(403).json({ error: 'Not authorized' });
    }

    const newAccessToken = jwt.sign(
      { id: user._id, email: user.email, scope: 'gov' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    res.cookie('gov_auth', newAccessToken, {
      ...getGovCookieOptions(),
      maxAge: 15 * 60 * 1000,
    });

    return res.json({
      success: true,
      user: { email: user.email },
    });
  } catch (err) {
    logger.error('Gov token refresh failed', err);
    return res.status(500).json({ error: 'Failed to refresh token' });
  }
});

// POST /api/gov/auth/logout - Clear gov cookies
router.post('/auth/logout', (req, res) => {
  res.clearCookie('gov_auth');
  res.clearCookie('gov_refresh');
  return res.json({ success: true });
});

// --- Data endpoints (MVP) ---

// GET /api/gov/data/overview
router.get('/data/overview', verifyGovAuth, async (req, res) => {
  try {
    const [totalTrusts, activeTrusts, claimedTrusts, terminatedTrusts] = await Promise.all([
      DeployedContract.countDocuments({}),
      DeployedContract.countDocuments({ status: 'active' }),
      DeployedContract.countDocuments({ status: 'claimed' }),
      DeployedContract.countDocuments({ status: 'terminated' }),
    ]);

    const byNetworkAgg = await DeployedContract.aggregate([
      { $group: { _id: '$network', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    return res.json({
      trustRegistry: {
        totalTrusts,
        activeTrusts,
        pendingTrusts: 0,
        terminatedTrusts,
        claimedTrusts,
      },
      networks: byNetworkAgg.map((r) => ({ network: r._id, count: r.count })),
    });
  } catch (err) {
    logger.error('Gov overview fetch failed', err);
    return res.status(500).json({ error: 'Failed to load overview' });
  }
});

// GET /api/gov/data/drafts - list user vaults (draft plans) using metadata only (no decryption)
router.get('/data/drafts', verifyGovAuth, async (req, res) => {
  try {
    const {
      q,
      network,
      from,
      to,
      page = '1',
      limit = '25',
    } = req.query || {};

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);

    const match = {};
    if (network) match['vaults.metadata.network'] = String(network);

    if (from || to) {
      const lastUpdated = {};
      if (from) {
        const d = new Date(from);
        if (!Number.isNaN(d.getTime())) lastUpdated.$gte = d;
      }
      if (to) {
        const d = new Date(to);
        if (!Number.isNaN(d.getTime())) lastUpdated.$lte = d;
      }
      if (Object.keys(lastUpdated).length > 0) match['vaults.lastUpdated'] = lastUpdated;
    }

    if (q) {
      const term = String(q).trim();
      if (term) {
        match.$or = [
          { 'vaults.id': { $regex: term, $options: 'i' } },
          { 'vaults.name': { $regex: term, $options: 'i' } },
        ];
      }
    }

    const basePipeline = [
      { $match: { vaults: { $exists: true, $ne: [] } } },
      { $unwind: '$vaults' },
      Object.keys(match).length ? { $match: match } : null,
    ].filter(Boolean);

    const [result] = await User.aggregate([
      ...basePipeline,
      { $sort: { 'vaults.lastUpdated': -1 } },
      {
        $facet: {
          items: [
            { $skip: (safePage - 1) * safeLimit },
            { $limit: safeLimit },
            {
              $project: {
                _id: 1,
                draftId: '$vaults.id',
                name: '$vaults.name',
                lastUpdated: '$vaults.lastUpdated',
                network: '$vaults.metadata.network',
                beneficiaryCount: { $ifNull: ['$vaults.metadata.beneficiaryCount', 0] },
                assetCount: { $ifNull: ['$vaults.metadata.assetCount', 0] },
              },
            },
          ],
          total: [{ $count: 'count' }],
        },
      },
    ]);

    const total = result?.total?.[0]?.count || 0;
    const drafts = (result?.items || []).map((d) => {
      const userRef = crypto
        .createHash('sha256')
        .update(String(d._id))
        .digest('hex')
        .slice(0, 12);

      return {
        draftId: d.draftId,
        // NOTE: Name can include PII; keep it server-side for searching but do not return it.
        lastUpdated: d.lastUpdated,
        network: d.network || null,
        beneficiaryCount: d.beneficiaryCount || 0,
        assetCount: d.assetCount || 0,
        userRef,
      };
    });

    return res.json({
      page: safePage,
      limit: safeLimit,
      total,
      drafts,
    });
  } catch (err) {
    logger.error('Gov drafts fetch failed', err);
    return res.status(500).json({ error: 'Failed to load drafts' });
  }
});

// GET /api/gov/data/trusts - list deployed contracts as trusts (filters + search)
router.get('/data/trusts', verifyGovAuth, async (req, res) => {
  try {
    const {
      q,
      status,
      network,
      type,
      from,
      to,
      page = '1',
      limit = '25',
    } = req.query || {};

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);

    const query = {};
    if (status) query.status = status;
    if (network) query.network = network;
    if (type) query.type = type;

    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) query.createdAt.$lte = new Date(to);
    }

    if (q) {
      const term = String(q).trim();
      if (term) {
        query.$or = [
          { contractAddress: { $regex: term, $options: 'i' } },
          { userAddress: { $regex: term, $options: 'i' } },
          { deploymentTx: { $regex: term, $options: 'i' } },
        ];
      }
    }

    const [total, trusts] = await Promise.all([
      DeployedContract.countDocuments(query),
      DeployedContract.find(query)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .select(
          'contractAddress userAddress network type status deploymentTx createdAt contractInfo'
        )
        .lean(),
    ]);

    return res.json({
      page: safePage,
      limit: safeLimit,
      total,
      trusts,
    });
  } catch (err) {
    logger.error('Gov trusts fetch failed', err);
    return res.status(500).json({ error: 'Failed to load trusts' });
  }
});

// GET /api/gov/data/transactions - uses deployments as a transaction feed for MVP
router.get('/data/transactions', verifyGovAuth, async (req, res) => {
  try {
    const { limit = '25' } = req.query || {};
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100);

    const txs = await DeployedContract.find({})
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .select('deploymentTx contractAddress userAddress network status type createdAt')
      .lean();

    return res.json({ transactions: txs });
  } catch (err) {
    logger.error('Gov transactions fetch failed', err);
    return res.status(500).json({ error: 'Failed to load transactions' });
  }
});

// ===== On-chain transaction monitoring =====

// Simple in-memory cache (short TTL) to avoid hammering RPCs
const onchainTxCache = new Map();
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

// Rate limiter for on-chain data endpoint
const onchainRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many on-chain requests. Please wait before retrying.',
      retryAfter: req.rateLimit.resetTime,
    });
  },
});

// Map network name → env var holding RPC URL
const EVM_RPC_ENV_MAP = {
  ethereum: 'EVM_RPC_URL_ETHEREUM',
  polygon: 'EVM_RPC_URL_POLYGON',
  base: 'EVM_RPC_URL_BASE',
  arbitrum: 'EVM_RPC_URL_ARBITRUM',
  optimism: 'EVM_RPC_URL_OPTIMISM',
  sepolia: 'EVM_RPC_URL_SEPOLIA',
  goerli: 'EVM_RPC_URL_GOERLI',
  mumbai: 'EVM_RPC_URL_MUMBAI',
  baseSepolia: 'EVM_RPC_URL_BASE_SEPOLIA',
};

const getEvmProvider = (network) => {
  const normalized = String(network || '').toLowerCase().replace(/[^a-z]/g, '');
  const envKey = EVM_RPC_ENV_MAP[normalized] || `EVM_RPC_URL_${normalized.toUpperCase()}`;
  const rpcUrl = process.env[envKey];
  if (!rpcUrl) return null;
  return new ethers.JsonRpcProvider(rpcUrl);
};

const getSolanaConnection = () => {
  const url = process.env.SOLANA_RPC_URL;
  if (!url) return null;
  return new Connection(url, 'confirmed');
};

// Explorer URL helpers
const getEvmExplorerTxUrl = (network, txHash) => {
  const explorers = {
    ethereum: 'https://etherscan.io/tx/',
    polygon: 'https://polygonscan.com/tx/',
    base: 'https://basescan.org/tx/',
    arbitrum: 'https://arbiscan.io/tx/',
    optimism: 'https://optimistic.etherscan.io/tx/',
    sepolia: 'https://sepolia.etherscan.io/tx/',
    goerli: 'https://goerli.etherscan.io/tx/',
    mumbai: 'https://mumbai.polygonscan.com/tx/',
    baseSepolia: 'https://sepolia.basescan.org/tx/',
  };
  const base = explorers[String(network || '').toLowerCase()] || '';
  return base ? `${base}${txHash}` : null;
};

const getSolanaExplorerTxUrl = (signature, cluster = 'mainnet-beta') => {
  const c = cluster === 'mainnet-beta' ? '' : `?cluster=${cluster}`;
  return `https://explorer.solana.com/tx/${signature}${c}`;
};

// Fetch recent on-chain transactions for a trust contract
// GET /api/gov/data/onchain/transactions?contractAddress=...&network=...&limit=25
router.get('/data/onchain/transactions', verifyGovAuth, onchainRateLimiter, async (req, res) => {
  const { contractAddress, network, limit = '25' } = req.query || {};

  if (!contractAddress) {
    return res.status(400).json({ error: 'contractAddress is required' });
  }
  if (!network) {
    return res.status(400).json({ error: 'network is required' });
  }

  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100);
  const normalizedNetwork = String(network).toLowerCase().trim();

  // Check cache
  const cacheKey = `${normalizedNetwork}:${contractAddress}:${safeLimit}`;
  const cached = onchainTxCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json({ transactions: cached.data, cached: true });
  }

  try {
    let transactions = [];

    // Solana handling
    if (normalizedNetwork === 'solana' || normalizedNetwork === 'devnet' || normalizedNetwork === 'mainnet-beta') {
      const connection = getSolanaConnection();
      if (!connection) {
        return res.status(503).json({ error: 'Solana RPC not configured (SOLANA_RPC_URL)' });
      }

      let pubkey;
      try {
        pubkey = new PublicKey(contractAddress);
      } catch {
        return res.status(400).json({ error: 'Invalid Solana address' });
      }

      const signatures = await connection.getSignaturesForAddress(pubkey, { limit: safeLimit });

      // Fetch parsed tx info (batched)
      const sigStrings = signatures.map((s) => s.signature);
      const txDetails = await connection.getParsedTransactions(sigStrings, { maxSupportedTransactionVersion: 0 });

      transactions = signatures.map((sig, i) => {
        const detail = txDetails[i];
        const ts = sig.blockTime ? new Date(sig.blockTime * 1000).toISOString() : null;
        return {
          txHash: sig.signature,
          network: normalizedNetwork,
          blockNumber: sig.slot,
          timestamp: ts,
          eventName: sig.err ? 'Failed' : (detail?.meta?.logMessages?.[0] || 'Confirmed'),
          explorerUrl: getSolanaExplorerTxUrl(sig.signature, normalizedNetwork === 'devnet' ? 'devnet' : 'mainnet-beta'),
        };
      });
    } else {
      // EVM handling
      const provider = getEvmProvider(normalizedNetwork);
      if (!provider) {
        return res.status(503).json({ error: `EVM RPC not configured for network: ${network}` });
      }

      // Check address validity
      if (!ethers.isAddress(contractAddress)) {
        return res.status(400).json({ error: 'Invalid EVM address' });
      }

      // Get latest block
      const latestBlock = await provider.getBlockNumber();
      // Scan last ~5000 blocks (varies per chain finality but reasonable for MVP)
      const fromBlock = Math.max(0, latestBlock - 5000);

      // Fetch logs emitted by the contract
      const logs = await provider.getLogs({
        address: contractAddress,
        fromBlock,
        toBlock: 'latest',
      });

      // Only keep most recent `safeLimit` logs
      const recentLogs = logs.slice(-safeLimit).reverse();

      // Fetch block timestamps for these logs (batch dedupe)
      const blockNumbers = [...new Set(recentLogs.map((l) => l.blockNumber))];
      const blockCache = {};
      await Promise.all(
        blockNumbers.map(async (bn) => {
          try {
            const b = await provider.getBlock(bn);
            blockCache[bn] = b?.timestamp ? new Date(b.timestamp * 1000).toISOString() : null;
          } catch {
            blockCache[bn] = null;
          }
        })
      );

      transactions = recentLogs.map((log) => {
        // Try to decode a simple event topic
        let eventName = 'Unknown';
        if (log.topics && log.topics[0]) {
          const topic = log.topics[0];
          // Known common heir events (could expand with ABI from DB)
          const knownEvents = {
            '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef': 'Transfer',
            '0x8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e0': 'OwnershipTransferred',
            '0x1ab1b02a1909cf91ba5fc80f38d146d9bb4c3b59c73e80cc39db26ec04c6f94d': 'CheckIn',
            '0x2f8788117e7eff1d82e926ec794901d17c78024a50270940304540a733656f0d': 'RoleGranted',
            '0xd0943372c08b438a88d4b39d77216901079eda9ca59d45349f50126a41820890': 'BeneficiaryAdded',
          };
          eventName = knownEvents[topic] || `Event(${topic.slice(0, 10)}...)`;
        }

        return {
          txHash: log.transactionHash,
          network: normalizedNetwork,
          blockNumber: log.blockNumber,
          timestamp: blockCache[log.blockNumber] || null,
          eventName,
          args: log.data?.slice(0, 66) || null, // First 32 bytes of data for reference
          explorerUrl: getEvmExplorerTxUrl(normalizedNetwork, log.transactionHash),
        };
      });
    }

    // Store in cache
    onchainTxCache.set(cacheKey, { ts: Date.now(), data: transactions });

    return res.json({ transactions, cached: false });
  } catch (err) {
    logger.error('Gov onchain transactions fetch failed', { network, contractAddress, error: err.message });
    return res.status(500).json({ error: err.message || 'Failed to load on-chain transactions' });
  }
});

// GET /api/gov/data/contract-state/:id - fetch full on-chain state for a deployed contract
router.get('/data/contract-state/:id', verifyGovAuth, async (req, res) => {
  const { id } = req.params;

  try {
    // 1. Fetch contract from DB
    const contract = await DeployedContract.findById(id).lean();
    if (!contract) {
      return res.status(404).json({ error: 'Contract not found' });
    }

    const { contractAddress, network, abi, contractInfo } = contract;
    const normalizedNetwork = String(network || '').toLowerCase();

    // Prepare response object
    const state = {
      dbData: {
        contractAddress: contract.contractAddress,
        userAddress: contract.userAddress,
        network: contract.network,
        type: contract.type,
        status: contract.status,
        deploymentTx: contract.deploymentTx,
        createdAt: contract.createdAt,
        contractInfo: contract.contractInfo || {},
      },
      onChain: null,
      balance: null,
      error: null,
    };

    // 2. Check if it's Solana or EVM
    if (normalizedNetwork === 'solana' || normalizedNetwork.includes('solana')) {
      // Solana state fetch
      const rpcUrl = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
      try {
        const connection = new Connection(rpcUrl, 'confirmed');
        const pubkey = new PublicKey(contractAddress);

        // Get account balance
        const balance = await connection.getBalance(pubkey);
        state.balance = {
          raw: balance,
          formatted: (balance / 1e9).toFixed(9),
          symbol: 'SOL',
        };

        // Try to get account info
        const accountInfo = await connection.getAccountInfo(pubkey);
        if (accountInfo) {
          state.onChain = {
            executable: accountInfo.executable,
            owner: accountInfo.owner?.toBase58(),
            lamports: accountInfo.lamports,
            dataLength: accountInfo.data?.length || 0,
            rentEpoch: accountInfo.rentEpoch,
          };
        }
      } catch (solErr) {
        logger.warn('Solana state fetch failed', { contractAddress, error: solErr.message });
        state.error = `Solana RPC error: ${solErr.message}`;
      }
    } else {
      // EVM state fetch
      const provider = getEvmProvider(normalizedNetwork);
      if (!provider) {
        state.error = `EVM RPC not configured for network: ${network}`;
        return res.json(state);
      }

      if (!ethers.isAddress(contractAddress)) {
        state.error = 'Invalid EVM address';
        return res.json(state);
      }

      try {
        // Get balance
        const balance = await provider.getBalance(contractAddress);
        const symbol = ['polygon', 'mumbai', 'amoy'].includes(normalizedNetwork)
          ? 'MATIC'
          : ['base', 'base-sepolia'].includes(normalizedNetwork)
          ? 'ETH'
          : 'ETH';
        state.balance = {
          raw: balance.toString(),
          formatted: ethers.formatEther(balance),
          symbol,
        };

        // If we have an ABI, try to read contract state
        if (abi && Array.isArray(abi) && abi.length > 0) {
          const contractInstance = new ethers.Contract(contractAddress, abi, provider);
          const onChainState = {};

          // List of common view functions to try
          const viewFunctions = [
            { name: 'owner', label: 'owner' },
            { name: 'isActive', label: 'isActive' },
            { name: 'isTerminated', label: 'isTerminated' },
            { name: 'defaultLockupPeriod', label: 'lockupPeriod' },
            { name: 'lastOwnerActivity', label: 'lastOwnerActivity' },
            { name: 'isClaimable', label: 'isClaimable' },
            { name: 'timeUntilClaimable', label: 'timeUntilClaimable' },
            { name: 'beneficiaryAddresses', label: 'beneficiaryAddresses' },
            { name: 'oracleAddress', label: 'oracleAddress' },
          ];

          // Try each view function
          for (const fn of viewFunctions) {
            // Check if function exists in ABI
            const hasFunction = abi.some(
              (item) =>
                item.type === 'function' &&
                item.name === fn.name &&
                (item.stateMutability === 'view' || item.stateMutability === 'pure')
            );

            if (hasFunction) {
              try {
                const result = await contractInstance[fn.name]();
                // Handle BigInt conversion
                if (typeof result === 'bigint') {
                  onChainState[fn.label] = result.toString();
                  // Add human-readable time for timestamps
                  if (fn.name === 'lastOwnerActivity' || fn.name === 'defaultLockupPeriod') {
                    const num = Number(result);
                    if (fn.name === 'lastOwnerActivity' && num > 1000000000) {
                      onChainState[`${fn.label}Formatted`] = new Date(num * 1000).toISOString();
                    } else if (fn.name === 'defaultLockupPeriod' || fn.name === 'timeUntilClaimable') {
                      const days = Math.floor(num / 86400);
                      const hours = Math.floor((num % 86400) / 3600);
                      onChainState[`${fn.label}Formatted`] = `${days}d ${hours}h`;
                    }
                  }
                } else if (Array.isArray(result)) {
                  onChainState[fn.label] = result.map((r) =>
                    typeof r === 'bigint' ? r.toString() : r
                  );
                } else {
                  onChainState[fn.label] = result;
                }
              } catch (fnErr) {
                // Function call failed - skip silently
                logger.debug(`Contract function ${fn.name} failed`, { error: fnErr.message });
              }
            }
          }

          // Try to get beneficiary details if we found addresses
          if (onChainState.beneficiaryAddresses && Array.isArray(onChainState.beneficiaryAddresses)) {
            const beneficiaryDetails = [];
            for (const addr of onChainState.beneficiaryAddresses) {
              try {
                const hasBeneficiaryFn = abi.some(
                  (item) =>
                    item.type === 'function' &&
                    item.name === 'beneficiaries' &&
                    (item.stateMutability === 'view' || item.stateMutability === 'pure')
                );
                if (hasBeneficiaryFn) {
                  const bInfo = await contractInstance.beneficiaries(addr);
                  beneficiaryDetails.push({
                    address: addr,
                    nativeShare: bInfo.nativeShare ? bInfo.nativeShare.toString() : null,
                    hasClaimed: bInfo.hasClaimed ?? null,
                  });
                } else {
                  beneficiaryDetails.push({ address: addr });
                }
              } catch {
                beneficiaryDetails.push({ address: addr });
              }
            }
            onChainState.beneficiaryDetails = beneficiaryDetails;
          }

          state.onChain = onChainState;
        } else {
          // No ABI - just get basic info
          const code = await provider.getCode(contractAddress);
          state.onChain = {
            hasCode: code !== '0x',
            codeLength: code.length,
          };
        }
      } catch (evmErr) {
        logger.warn('EVM state fetch failed', { contractAddress, network, error: evmErr.message });
        state.error = `EVM RPC error: ${evmErr.message}`;
      }
    }

    return res.json(state);
  } catch (err) {
    logger.error('Gov contract state fetch failed', { id, error: err.message });
    return res.status(500).json({ error: err.message || 'Failed to load contract state' });
  }
});

// ===== Beneficial Ownership Registry =====

// GET /api/gov/data/beneficiaries - Aggregate beneficiary data across all trusts
router.get('/data/beneficiaries', verifyGovAuth, async (req, res) => {
  try {
    const {
      q,
      trustAddress,
      network,
      minShare,
      page = '1',
      limit = '50',
    } = req.query || {};

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);

    // Build aggregation pipeline
    const matchStage = {};
    if (network) matchStage.network = network;
    if (trustAddress) matchStage.contractAddress = trustAddress;

    const pipeline = [
      { $match: { ...matchStage, 'contractInfo.distribution': { $exists: true } } },
      {
        $project: {
          contractAddress: 1,
          userAddress: 1,
          network: 1,
          status: 1,
          createdAt: 1,
          distribution: { $objectToArray: '$contractInfo.distribution' },
          beneficiaries: '$contractInfo.beneficiaries',
        },
      },
      { $unwind: { path: '$distribution', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          contractAddress: 1,
          userAddress: 1,
          network: 1,
          status: 1,
          createdAt: 1,
          beneficiaryAddress: '$distribution.k',
          share: '$distribution.v',
          beneficiaries: 1,
        },
      },
    ];

    // Filter by minimum share if specified
    if (minShare) {
      const minShareNum = parseFloat(minShare);
      if (!isNaN(minShareNum)) {
        pipeline.push({ $match: { share: { $gte: minShareNum } } });
      }
    }

    // Search filter
    if (q) {
      const term = String(q).trim();
      if (term) {
        pipeline.push({
          $match: {
            $or: [
              { beneficiaryAddress: { $regex: term, $options: 'i' } },
              { contractAddress: { $regex: term, $options: 'i' } },
            ],
          },
        });
      }
    }

    // Sort and paginate
    pipeline.push(
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          items: [
            { $skip: (safePage - 1) * safeLimit },
            { $limit: safeLimit },
          ],
          total: [{ $count: 'count' }],
        },
      }
    );

    const [result] = await DeployedContract.aggregate(pipeline);

    const total = result?.total?.[0]?.count || 0;
    const beneficiaries = (result?.items || []).map((item) => {
      // Try to find KYC info if beneficiary address matches a user wallet
      return {
        beneficiaryAddress: item.beneficiaryAddress,
        share: item.share,
        trustAddress: item.contractAddress,
        trustOwner: item.userAddress,
        network: item.network,
        trustStatus: item.status,
        trustCreatedAt: item.createdAt,
      };
    });

    return res.json({
      page: safePage,
      limit: safeLimit,
      total,
      beneficiaries,
    });
  } catch (err) {
    logger.error('Gov beneficiaries fetch failed', err);
    return res.status(500).json({ error: 'Failed to load beneficiaries' });
  }
});

// ===== KYC/AML Data Access =====

// GET /api/gov/data/users - List users with KYC status
router.get('/data/users', verifyGovAuth, async (req, res) => {
  try {
    const {
      q,
      kycStatus,
      hasWallet,
      page = '1',
      limit = '50',
    } = req.query || {};

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);

    const query = {};

    if (kycStatus) {
      query['kyc.status'] = kycStatus;
    }

    if (hasWallet === 'true') {
      query['wallets.0'] = { $exists: true };
    }

    if (q) {
      const term = String(q).trim();
      if (term) {
        // Search by partial email or wallet address (masked for privacy)
        query.$or = [
          { email: { $regex: term, $options: 'i' } },
          { 'wallets.address': { $regex: term, $options: 'i' } },
        ];
      }
    }

    const [total, users] = await Promise.all([
      User.countDocuments(query),
      User.find(query)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .select('email kyc wallets createdAt updatedAt')
        .lean(),
    ]);

    // Mask sensitive data
    const maskedUsers = users.map((u) => ({
      id: u._id,
      emailMasked: u.email ? `${u.email.slice(0, 3)}***@${u.email.split('@')[1] || '***'}` : null,
      kycStatus: u.kyc?.status || 'not_started',
      kycVerifiedAt: u.kyc?.verifiedAt || null,
      kycLevel: u.kyc?.level || null,
      walletCount: u.wallets?.length || 0,
      hasConnectedWallet: (u.wallets?.length || 0) > 0,
      createdAt: u.createdAt,
    }));

    return res.json({
      page: safePage,
      limit: safeLimit,
      total,
      users: maskedUsers,
    });
  } catch (err) {
    logger.error('Gov users fetch failed', err);
    return res.status(500).json({ error: 'Failed to load users' });
  }
});

// GET /api/gov/data/kyc/:userId - Get detailed KYC info for a specific user
router.get('/data/kyc/:userId', verifyGovAuth, async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId)
      .select('email kyc wallets createdAt updatedAt')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Log this access for audit trail
    await logAudit({
      entityType: 'user',
      entityId: userId,
      action: 'kyc_verify', // Using existing action for viewing
      severity: 'info',
      metadata: { action: 'gov_kyc_view' },
    }, req);

    // Return KYC data with some masking
    const response = {
      userId: user._id,
      emailMasked: user.email ? `${user.email.slice(0, 3)}***@${user.email.split('@')[1] || '***'}` : null,
      kyc: {
        status: user.kyc?.status || 'not_started',
        level: user.kyc?.level || null,
        verifiedAt: user.kyc?.verifiedAt || null,
        provider: user.kyc?.provider || null,
        // Mask sensitive fields
        countryCode: user.kyc?.countryCode || null,
        nationality: user.kyc?.nationality || null,
        // Don't expose: full name, DOB, document numbers
      },
      wallets: (user.wallets || []).map((w) => ({
        address: w.address,
        network: w.network || 'evm',
        verifiedAt: w.verifiedAt || null,
      })),
      accountCreatedAt: user.createdAt,
    };

    return res.json(response);
  } catch (err) {
    logger.error('Gov KYC fetch failed', { userId: req.params.userId, error: err.message });
    return res.status(500).json({ error: 'Failed to load KYC data' });
  }
});

// ===== Suspicious Activity Alerts =====

// GET /api/gov/data/alerts - List alerts with filters
router.get('/data/alerts', verifyGovAuth, async (req, res) => {
  try {
    const {
      status,
      severity,
      type,
      network,
      from,
      to,
      page = '1',
      limit = '50',
    } = req.query || {};

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);

    const query = {};

    if (status) query.status = status;
    if (severity) query.severity = severity;
    if (type) query.type = type;
    if (network) query.network = network;

    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) query.createdAt.$lte = new Date(to);
    }

    const [total, alerts] = await Promise.all([
      GovAlert.countDocuments(query),
      GovAlert.find(query)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .populate('reviewedBy', 'email')
        .lean(),
    ]);

    return res.json({
      page: safePage,
      limit: safeLimit,
      total,
      alerts,
    });
  } catch (err) {
    logger.error('Gov alerts fetch failed', err);
    return res.status(500).json({ error: 'Failed to load alerts' });
  }
});

// GET /api/gov/data/alerts/summary - Get alerts summary
router.get('/data/alerts/summary', verifyGovAuth, async (req, res) => {
  try {
    const summary = await GovAlert.getSummary();
    
    // Get recent critical alerts
    const criticalAlerts = await GovAlert.find({ severity: 'critical', status: 'new' })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    return res.json({
      ...summary,
      recentCritical: criticalAlerts,
    });
  } catch (err) {
    logger.error('Gov alerts summary failed', err);
    return res.status(500).json({ error: 'Failed to load alerts summary' });
  }
});

// GET /api/gov/data/alerts/:id - Get single alert detail
router.get('/data/alerts/:id', verifyGovAuth, async (req, res) => {
  try {
    const alert = await GovAlert.findById(req.params.id)
      .populate('reviewedBy', 'email')
      .lean();

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    return res.json(alert);
  } catch (err) {
    logger.error('Gov alert fetch failed', { id: req.params.id, error: err.message });
    return res.status(500).json({ error: 'Failed to load alert' });
  }
});

// PATCH /api/gov/data/alerts/:id - Update alert status
router.patch('/data/alerts/:id', verifyGovAuth, async (req, res) => {
  try {
    const { action, notes, externalRef } = req.body || {};
    const alert = await GovAlert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    const reviewerId = req.user?._id || req.govUser?._id;

    switch (action) {
      case 'review':
        await alert.markReviewed(reviewerId, notes);
        break;
      case 'dismiss':
        await alert.dismiss(reviewerId, notes);
        break;
      case 'escalate':
        await alert.escalate(reviewerId, externalRef, notes);
        break;
      case 'resolve':
        await alert.resolve(reviewerId, notes);
        break;
      default:
        return res.status(400).json({ error: 'Invalid action. Use: review, dismiss, escalate, resolve' });
    }

    // Log the action
    await logAudit({
      entityType: 'trust',
      entityId: alert.contractAddress || alert._id.toString(),
      action: 'update',
      severity: 'info',
      metadata: { alertAction: action, alertId: alert._id.toString() },
    }, req);

    return res.json({ success: true, alert });
  } catch (err) {
    logger.error('Gov alert update failed', { id: req.params.id, error: err.message });
    return res.status(500).json({ error: 'Failed to update alert' });
  }
});

// ===== Threshold Reporting =====

// GET /api/gov/data/threshold-report - Transactions above threshold
router.get('/data/threshold-report', verifyGovAuth, async (req, res) => {
  try {
    const {
      threshold = '10000', // Default $10,000 USD
      network,
      from,
      to,
      groupBy = 'daily', // daily, weekly, monthly
      page = '1',
      limit = '100',
    } = req.query || {};

    const thresholdValue = parseFloat(threshold) || 10000;
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);

    // Build query for deployed contracts with high-value distributions
    const query = {
      'contractInfo.totalValue': { $gte: thresholdValue },
    };

    if (network) query.network = network;

    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) query.createdAt.$lte = new Date(to);
    }

    // Get transactions/deployments above threshold
    const [total, transactions] = await Promise.all([
      DeployedContract.countDocuments(query),
      DeployedContract.find(query)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .select('contractAddress userAddress network status createdAt contractInfo deploymentTx')
        .lean(),
    ]);

    // Group by time period if requested
    let grouped = null;
    if (groupBy && ['daily', 'weekly', 'monthly'].includes(groupBy)) {
      const dateFormat = {
        daily: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        weekly: { $dateToString: { format: '%Y-W%V', date: '$createdAt' } },
        monthly: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
      };

      const groupedAgg = await DeployedContract.aggregate([
        { $match: query },
        {
          $group: {
            _id: dateFormat[groupBy],
            count: { $sum: 1 },
            totalValue: { $sum: { $ifNull: ['$contractInfo.totalValue', 0] } },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 52 }, // Max 52 periods
      ]);

      grouped = groupedAgg.map((g) => ({
        period: g._id,
        count: g.count,
        totalValue: g.totalValue,
      }));
    }

    // Format for regulatory export
    const formattedTransactions = transactions.map((t) => ({
      date: t.createdAt,
      trustAddress: t.contractAddress,
      ownerAddress: t.userAddress,
      network: t.network,
      status: t.status,
      estimatedValue: t.contractInfo?.totalValue || null,
      deploymentTx: t.deploymentTx,
      beneficiaryCount: Object.keys(t.contractInfo?.distribution || {}).length,
    }));

    return res.json({
      page: safePage,
      limit: safeLimit,
      total,
      threshold: thresholdValue,
      transactions: formattedTransactions,
      grouped,
    });
  } catch (err) {
    logger.error('Gov threshold report failed', err);
    return res.status(500).json({ error: 'Failed to generate threshold report' });
  }
});

// ===== Audit Trail =====

// GET /api/gov/data/audit - Get audit logs
router.get('/data/audit', verifyGovAuth, async (req, res) => {
  try {
    const {
      entityType,
      entityId,
      contractAddress,
      action,
      from,
      to,
      page = '1',
      limit = '50',
    } = req.query || {};

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);

    const query = {};

    if (entityType) query.entityType = entityType;
    if (entityId) query.entityId = entityId;
    if (contractAddress) query.contractAddress = contractAddress;
    if (action) query.action = action;

    if (from || to) {
      query.timestamp = {};
      if (from) query.timestamp.$gte = new Date(from);
      if (to) query.timestamp.$lte = new Date(to);
    }

    const [total, logs] = await Promise.all([
      AuditLog.countDocuments(query),
      AuditLog.find(query)
        .sort({ timestamp: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean(),
    ]);

    // Mask sensitive actor info
    const maskedLogs = logs.map((log) => ({
      ...log,
      actor: log.actor ? {
        ...log.actor,
        email: log.actor.email ? `${log.actor.email.slice(0, 3)}***` : null,
        ip: log.actor.ip ? log.actor.ip.replace(/\d+$/, 'xxx') : null,
      } : null,
    }));

    return res.json({
      page: safePage,
      limit: safeLimit,
      total,
      logs: maskedLogs,
    });
  } catch (err) {
    logger.error('Gov audit fetch failed', err);
    return res.status(500).json({ error: 'Failed to load audit logs' });
  }
});

// GET /api/gov/data/audit/contract/:address - Get audit trail for specific contract
router.get('/data/audit/contract/:address', verifyGovAuth, async (req, res) => {
  try {
    const { address } = req.params;
    const { from, to, limit = '100' } = req.query || {};

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);

    const logs = await AuditLog.getContractTrail(address, {
      limit: safeLimit,
      from,
      to,
    });

    return res.json({
      contractAddress: address,
      total: logs.length,
      logs,
    });
  } catch (err) {
    logger.error('Gov contract audit fetch failed', { address: req.params.address, error: err.message });
    return res.status(500).json({ error: 'Failed to load contract audit trail' });
  }
});

// ===== Document Repository =====

// GET /api/gov/data/documents - List documents with filters
router.get('/data/documents', verifyGovAuth, async (req, res) => {
  try {
    const {
      contractAddress,
      documentType,
      status,
      page = '1',
      limit = '50',
    } = req.query || {};

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);

    const query = { isDeleted: { $ne: true } };

    if (contractAddress) query.contractAddress = contractAddress;
    if (documentType) query.documentType = documentType;
    if (status) query.status = status;

    const [total, documents] = await Promise.all([
      TrustDocument.countDocuments(query),
      TrustDocument.find(query)
        .sort({ uploadedAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .populate('uploadedBy', 'email')
        .populate('verifiedBy', 'email')
        .lean(),
    ]);

    // Mask user emails
    const maskedDocs = documents.map((doc) => ({
      ...doc,
      uploadedBy: doc.uploadedBy ? { email: `${doc.uploadedBy.email?.slice(0, 3)}***` } : null,
      verifiedBy: doc.verifiedBy ? { email: `${doc.verifiedBy.email?.slice(0, 3)}***` } : null,
    }));

    return res.json({
      page: safePage,
      limit: safeLimit,
      total,
      documents: maskedDocs,
    });
  } catch (err) {
    logger.error('Gov documents fetch failed', err);
    return res.status(500).json({ error: 'Failed to load documents' });
  }
});

// GET /api/gov/data/documents/:id - Get document metadata
router.get('/data/documents/:id', verifyGovAuth, async (req, res) => {
  try {
    const doc = await TrustDocument.findById(req.params.id)
      .populate('uploadedBy', 'email')
      .populate('verifiedBy', 'email')
      .populate('requestedBy', 'email')
      .lean();

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Log access
    await logAudit({
      entityType: 'document',
      entityId: req.params.id,
      action: 'update', // Using update for viewing in gov context
      severity: 'info',
      metadata: { action: 'gov_document_view' },
    }, req);

    return res.json(doc);
  } catch (err) {
    logger.error('Gov document fetch failed', { id: req.params.id, error: err.message });
    return res.status(500).json({ error: 'Failed to load document' });
  }
});

// POST /api/gov/data/documents/:contractAddress/request - Request document from user
router.post('/data/documents/:contractAddress/request', verifyGovAuth, async (req, res) => {
  try {
    const { contractAddress } = req.params;
    const { documentType, notes } = req.body || {};

    if (!documentType) {
      return res.status(400).json({ error: 'documentType is required' });
    }

    // Find the contract and its owner
    const contract = await DeployedContract.findOne({ contractAddress }).lean();
    if (!contract) {
      return res.status(404).json({ error: 'Contract not found' });
    }

    // Find user by wallet address
    const user = await User.findOne({ 'wallets.address': contract.userAddress }).lean();
    if (!user) {
      return res.status(404).json({ error: 'Contract owner user not found' });
    }

    // Create document request
    const requestDoc = await TrustDocument.createRequest({
      contractAddress,
      userId: user._id,
      documentType,
      requestedBy: req.user?._id || req.govUser?._id,
      requestNotes: notes,
    });

    // Log the request
    await logAudit({
      entityType: 'document',
      entityId: requestDoc._id.toString(),
      contractAddress,
      action: 'document_request',
      severity: 'info',
      metadata: { documentType, notes },
    }, req);

    // Send notification to user about document request
    try {
      await NotificationDispatcher.sendCustomEmail({
        toEmail: user.email,
        toName: user.profile?.firstName || 'User',
        subject: 'Document Request from Government Regulator',
        htmlContent: `
          <p>A government regulator has requested a document for contract ${contractAddress}.</p>
          <p><strong>Document Type:</strong> ${documentType}</p>
          <p><strong>Notes:</strong> ${notes || 'None'}</p>
          <p>Please log in to your dashboard to upload this document.</p>
        `,
        textContent: `Regulator requested ${documentType} for ${contractAddress}. Log in to upload.`
      });
    } catch (notifErr) {
      logger.warn('Failed to send gov document request notification', { error: notifErr.message });
    }

    return res.json({
      success: true,
      request: {
        id: requestDoc._id,
        contractAddress,
        documentType,
        status: 'pending',
        requestedAt: requestDoc.requestedAt,
      },
    });
  } catch (err) {
    logger.error('Gov document request failed', { contractAddress: req.params.contractAddress, error: err.message });
    return res.status(500).json({ error: 'Failed to create document request' });
  }
});

// GET /api/gov/data/documents/:id/download - Download document (placeholder for file storage integration)
router.get('/data/documents/:id/download', verifyGovAuth, async (req, res) => {
  try {
    const doc = await TrustDocument.findById(req.params.id).lean();

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check access level
    if (doc.accessLevel === 'private') {
      return res.status(403).json({ error: 'Document is private' });
    }

    // Log download
    await logAudit({
      entityType: 'document',
      entityId: req.params.id,
      action: 'document_upload', // Using existing action for download tracking
      severity: 'info',
      metadata: { action: 'gov_document_download' },
    }, req);

    // In production, this would return a signed URL or stream the file
    // For now, return the storage reference
    return res.json({
      message: 'Download endpoint - file storage integration required',
      storageKey: doc.storageKey,
      storageProvider: doc.storageProvider,
      filename: doc.originalFilename,
      mimeType: doc.mimeType,
    });
  } catch (err) {
    logger.error('Gov document download failed', { id: req.params.id, error: err.message });
    return res.status(500).json({ error: 'Failed to download document' });
  }
});

export default router;

