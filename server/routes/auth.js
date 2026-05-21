import express from 'express';
import jwt from 'jsonwebtoken';
import appleSignin from 'apple-signin-auth';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import WaitlistEntry from '../models/WaitlistEntry.js';
import VIPWaitlistEntry from '../models/VIPWaitlistEntry.js';
import RefreshToken from '../models/RefreshToken.js';
import LogtoService from '../services/logtoService.js';
import { AuthFeatureFlags } from '../config/authFeatureFlags.js';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { magicLinkLimiter, authLimiter, refreshLimiter } from '../middleware/rateLimiter.js';
import { createLogger } from '../utils/logger.js';
import databaseService from '../services/databaseService.js';

const logger = createLogger('Auth');

const router = express.Router();

// Return 503 immediately when DB is unavailable instead of hanging for 30s
router.use((req, res, next) => {
  if (!databaseService.isReady()) {
    void databaseService.attemptReconnection();
    logger.warn('Auth request rejected: database unavailable', {
      method: req.method,
      path: req.path
    });
    return res.status(503).json({
      error: 'Service temporarily unavailable',
      message: 'Database connection is being restored. Please retry shortly.',
      retryAfter: 30
    });
  }
  next();
});

router.get('/status', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'auth',
    database: true,
    timestamp: new Date().toISOString()
  });
});

// JWT Secret - Required in production
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  logger.error('FATAL: JWT_SECRET must be set in production!');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-secret-key-ONLY-for-development' : undefined);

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

// Test accounts for development/demo - auto-verify these
const TEST_ACCOUNTS = [
  'basic@testlocal.com',
  'standard@testlocal.com', 
  'premium@testlocal.com',
  'family@testlocal.com',
  'god@testlocal.com'
];

const APPROVAL_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ACCESS_TOKEN_TTL_SECONDS = 60 * 60; // 1 hour
const WAITLIST_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

/**
 * Update last login timestamp for engagement tracking
 * @param {Object} waitlistEntry - The waitlist entry to update
 */
async function updateLastLogin(waitlistEntry) {
  try {
    if (waitlistEntry && waitlistEntry._id) {
      await WaitlistEntry.findByIdAndUpdate(waitlistEntry._id, {
        lastLoginAt: new Date()
      });
    }
  } catch (error) {
    // Non-critical - log but don't fail auth
    logger.warn('Failed to update lastLoginAt', { error: error.message });
  }
}
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClient = googleClientId ? new OAuth2Client(googleClientId) : null;

// X (Twitter) OAuth configuration
const xClientId = process.env.X_CLIENT_ID;
const xClientSecret = process.env.X_CLIENT_SECRET;
const xCallbackUrl = process.env.X_CALLBACK_URL || `${process.env.FRONTEND_URL || 'http://localhost:5173'}/early`;

const getServerUrl = () =>
  process.env.SERVER_URL ||
  process.env.API_URL ||
  'https://api.h3ir.com';

const buildMagicLinkUrl = ({ source, token, email, clientUrl }) => {
  if (source === 'ios') {
    return `${clientUrl}/app/verify?token=${token}&email=${encodeURIComponent(email)}`;
  }
  if (source === 'extension') {
    return `${clientUrl}/login/verify?token=${token}&email=${encodeURIComponent(email)}&from=extension`;
  }
  return `${clientUrl}/login/verify?token=${token}&email=${encodeURIComponent(email)}`;
};

const sendMagicLinkEmail = async ({ email, link }) => {
  const smtpFrom = process.env.SMTP_FROM || 'HEIR <noreply@heir.es>';

  // In production without SMTP, fail gracefully with structured error
  if (!process.env.SMTP_USER) {
    if (process.env.NODE_ENV !== 'production') {
      logger.debug('Magic Link (Dev Mode)', { link });
      return { success: true, devLink: link };
    }
    logger.error('SMTP not configured in production - cannot send magic link');
    // Return error object instead of throwing to ensure JSON response
    return {
      success: false,
      error: 'Email service temporarily unavailable. Please try again in a few minutes.',
      code: 'SMTP_UNAVAILABLE'
    };
  }

  logger.debug('Sending magic link email', {
    to: email,
    from: smtpFrom,
    smtpHost: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
    smtpConfigured: !!process.env.SMTP_USER
  });

  // Plain-text version for better deliverability
  const textContent = `Log in to your Heir Vault

You requested a secure login link for your Heir account.

Click here to log in:
${link}

This link will expire in 30 minutes.

If you didn't request this login, you can safely ignore this email.

© ${new Date().getFullYear()} Heir Protocol. Secure. Immutable. Eternal.`;

  try {
    const emailResult = await transporter.sendMail({
      from: smtpFrom,
      to: email,
      subject: 'Log in to your Heir Vault',
      text: textContent,
      html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Log in to Heir</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #0a0a0a; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #ffffff;">
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0a0a0a;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #111111; border-radius: 16px; border: 1px solid #333333; overflow: hidden;">

                <!-- Header -->
                <tr>
                  <td align="center" style="padding: 40px 0 20px 0;">
                    <img src="https://www.heir.es/assets/logo-geometric.png" alt="Heir Logo" width="60" height="60" style="display: block;" />
                    <h1 style="margin: 20px 0 0 0; font-size: 24px; letter-spacing: 2px; color: #ffffff; text-transform: uppercase;">HEIR</h1>
                  </td>
                </tr>

                <!-- Content -->
                <tr>
                  <td align="center" style="padding: 0 40px;">
                    <h2 style="color: #cfb53b; font-size: 28px; margin-bottom: 20px; font-weight: 300;">Access Your Legacy Vault</h2>
                    <p style="color: #cccccc; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
                      You requested a secure login link for your Heir account. Click the button below to access your dashboard.
                    </p>

                    <!-- Button -->
                    <table border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td align="center" style="border-radius: 30px; background: linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%);">
                          <a href="${link}" target="_blank" style="font-size: 16px; font-family: Helvetica, Arial, sans-serif; color: #000000; text-decoration: none; padding: 16px 40px; border-radius: 30px; display: inline-block; font-weight: bold;">Log In to Vault</a>
                        </td>
                      </tr>
                    </table>

                    <p style="color: #666666; font-size: 14px; margin-top: 40px; line-height: 1.5;">
                      This link will expire in 30 minutes.<br/>
                      If you didn't request this login, you can safely ignore this email.
                    </p>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td align="center" style="padding: 30px 40px; background-color: #050505; border-top: 1px solid #222222;">
                    <p style="color: #444444; font-size: 12px; margin: 0;">
                      &copy; ${new Date().getFullYear()} Heir Protocol. Secure. Immutable. Eternal.
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
    });

    // Log detailed send results for debugging deliverability
    logger.info('Magic link email sent successfully', {
      to: email,
      messageId: emailResult.messageId,
      accepted: emailResult.accepted,
      rejected: emailResult.rejected,
      response: emailResult.response
    });

    return { success: true, messageId: emailResult.messageId };
  } catch (emailError) {
    // Return structured error instead of throwing
    // This ensures iOS Safari gets JSON, not HTML error page
    logger.error('Failed to send magic link email', {
      to: email,
      errorMessage: emailError.message,
      errorCode: emailError.code
    });
    return {
      success: false,
      error: 'Unable to deliver email. Please check your email address and try again.',
      code: 'EMAIL_DELIVERY_FAILED'
    };
  }
};

// 1. Request Magic Link
router.post('/magic-link', magicLinkLimiter, async (req, res) => {
  const { email, source } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });

  try {
    const normalizedEmail = email.toLowerCase();
    let user = await User.findOne({ email: normalizedEmail });
    
    // Create user if doesn't exist
    if (!user) {
      user = new User({ email: normalizedEmail });
      // Auto-approve new users to fix login issues
      user.auth = {
        approvalStatus: 'approved',
        approvalDecidedAt: new Date()
      };
    }

    // Auto-approve existing users (created before approval gate)
    if (!user.isNew && !user.auth?.approvalStatus) {
      user.auth = user.auth || {};
      user.auth.approvalStatus = 'approved';
      user.auth.approvalDecidedAt = new Date();
    }

    // Skip approval requirement if disabled via env variable or in development
    const requireApproval = process.env.REQUIRE_USER_APPROVAL === 'true' && process.env.NODE_ENV === 'production';
    
    if (requireApproval && user.auth?.approvalStatus === 'rejected') {
      return res.status(403).json({ error: 'Access denied. Email not approved.' });
    }

    if (requireApproval && user.auth?.approvalStatus !== 'approved') {
      const existingApproval =
        user.auth?.approvalTokenHash &&
        user.auth?.approvalExpires &&
        user.auth.approvalExpires > Date.now();

      if (!existingApproval) {
        const approvalToken = crypto.randomBytes(32).toString('hex');
        const approvalHash = crypto.createHash('sha256').update(approvalToken).digest('hex');

        user.auth = user.auth || {};
        user.auth.approvalStatus = 'pending';
        user.auth.approvalTokenHash = approvalHash;
        user.auth.approvalExpires = Date.now() + APPROVAL_TTL_MS;
        user.auth.approvalRequestedAt = new Date();
        await user.save();

        const approvalBase = getServerUrl();
        const encodedEmail = encodeURIComponent(normalizedEmail);
        const approveLink = `${approvalBase}/api/auth/approval?decision=approve&token=${approvalToken}&email=${encodedEmail}`;
        const denyLink = `${approvalBase}/api/auth/approval?decision=deny&token=${approvalToken}&email=${encodedEmail}`;

        const smtpFrom = process.env.SMTP_FROM || 'HEIR <noreply@heir.es>';

        try {
          const result = await transporter.sendMail({
            from: smtpFrom,
            to: process.env.ADMIN_ALERT_EMAIL || 'dev@heir.es',
            subject: `Approve login for ${normalizedEmail}`,
            text: `Approval required for ${normalizedEmail}.\n\nApprove: ${approveLink}\nDeny: ${denyLink}\n\nIf you did not request this, deny access.`,
            html: `
              <p>Approval required for <strong>${normalizedEmail}</strong>.</p>
              <p><a href="${approveLink}">Approve</a> | <a href="${denyLink}">Deny</a></p>
              <p>If you did not request this, deny access.</p>
            `
          });

          if (result.rejected && result.rejected.length > 0) {
            user.auth.approvalStatus = 'rejected';
            user.auth.approvalDecidedAt = new Date();
            await user.save();
            return res.status(403).json({ error: 'Access denied. Approval notice rejected.' });
          }
        } catch (emailError) {
          user.auth.approvalStatus = 'rejected';
          user.auth.approvalDecidedAt = new Date();
          await user.save();
          logger.error('Approval email failed', { error: emailError.message, email });
          return res.status(403).json({ error: 'Access denied. Approval failed.' });
        }
      }

      user.auth = user.auth || {};
      user.auth.magicLinkSource = source || 'web';
      user.auth.magicLinkRequestedAt = new Date();
      await user.save();

      return res.status(202).json({
        success: true,
        approvalRequired: true,
        approvalStatus: user.auth?.approvalStatus || 'pending'
      });
    }

    // Generate Token
    const token = crypto.randomBytes(32).toString('hex');
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    
    user.auth.magicLinkToken = hash;
    user.auth.magicLinkExpires = Date.now() + 30 * 60 * 1000; // 30 mins
    user.auth.magicLinkSource = source || 'web';
    user.auth.magicLinkRequestedAt = new Date();
    await user.save();
    
    // Send Email - Use CLIENT_URL from env, fallback to production URL
    const clientUrl = process.env.CLIENT_URL || 'https://heir.es';
    
    // Generate appropriate link based on source platform
    const link = buildMagicLinkUrl({
      source: source || 'web',
      token,
      email: normalizedEmail,
      clientUrl
    });

    // Auto-return verification link for test accounts (DEVELOPMENT ONLY)
    // SECURITY: Never expose devLink in production
    if (process.env.NODE_ENV !== 'production' && TEST_ACCOUNTS.includes(normalizedEmail)) {
      logger.info('Test account magic link generated (dev mode)', { email: normalizedEmail });
      return res.json({ success: true, devLink: link, isTestAccount: true });
    }
    
    const emailResult = await sendMagicLinkEmail({ email: normalizedEmail, link });

    // Handle structured error response from sendMagicLinkEmail
    if (emailResult.success === false) {
      return res.status(503).json({
        error: emailResult.error,
        code: emailResult.code
      });
    }

    res.json({ success: true, ...emailResult });
  } catch (err) {
    // Ensure we always return JSON with user-friendly message
    // This is critical for iOS Safari which shows "Load failed" on HTML responses
    logger.error('Magic link generation failed', {
      error: err.message,
      stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined
    });

    const userMessage = err.message?.includes('Email') || err.message?.includes('SMTP')
      ? 'Unable to send login email. Please try again in a few minutes.'
      : 'An error occurred. Please try again.';

    res.status(500).json({
      error: userMessage,
      code: 'MAGIC_LINK_ERROR'
    });
  }
});

// 0. Sign in with Apple (Waitlist)
router.post('/apple', authLimiter, async (req, res) => {
  const { identityToken } = req.body;
  if (!identityToken) {
    return res.status(400).json({ error: 'Identity token required' });
  }

  const clientId = process.env.APPLE_CLIENT_ID;
  if (!clientId) {
    logger.error('APPLE_CLIENT_ID is not configured');
    return res.status(500).json({ error: 'Apple Sign-In unavailable' });
  }

  try {
    const applePayload = await appleSignin.verifyIdToken(identityToken, {
      audience: clientId,
      ignoreExpiration: false
    });

    const appleUserId = applePayload.sub;
    if (!appleUserId) {
      return res.status(401).json({ error: 'Invalid Apple identity token' });
    }

    const normalizedEmail = applePayload.email ? applePayload.email.toLowerCase() : null;
    let waitlistEntry = await WaitlistEntry.findOne({ appleUserId });

    if (!waitlistEntry) {
      waitlistEntry = await WaitlistEntry.create({
        appleUserId,
        email: normalizedEmail,
        referralCode: crypto.randomBytes(4).toString('hex'),
        points: 100  // Give 100 points signup bonus
      });
    } else if (normalizedEmail && waitlistEntry.email !== normalizedEmail) {
      waitlistEntry.email = normalizedEmail;
      await waitlistEntry.save();
    }

    // Track last login for engagement reminders
    await updateLastLogin(waitlistEntry);

    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, appleUserId, type: 'waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.cookie('heir_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      },
      needsUsername: !waitlistEntry.username
    });
  } catch (error) {
    logger.warn('Apple sign-in failed', { message: error.message });
    res.status(401).json({ error: 'Apple sign-in failed' });
  }
});

// 0b. Sign in with Google (Waitlist)
router.post('/google', authLimiter, async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    return res.status(400).json({ error: 'ID token required' });
  }

  if (!googleClient) {
    logger.error('GOOGLE_CLIENT_ID is not configured');
    return res.status(500).json({ error: 'Google Sign-In unavailable' });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: googleClientId
    });
    const payload = ticket.getPayload();
    if (!payload?.sub) {
      return res.status(401).json({ error: 'Invalid Google identity token' });
    }

    const googleUserId = payload.sub;
    const normalizedEmail = payload.email ? payload.email.toLowerCase() : null;
    let waitlistEntry = await WaitlistEntry.findOne({ googleUserId });

    if (!waitlistEntry && normalizedEmail) {
      waitlistEntry = await WaitlistEntry.findOne({ email: normalizedEmail });
      if (waitlistEntry && !waitlistEntry.googleUserId) {
        waitlistEntry.googleUserId = googleUserId;
        await waitlistEntry.save();
      }
    }

    if (!waitlistEntry) {
      waitlistEntry = await WaitlistEntry.create({
        googleUserId,
        email: normalizedEmail,
        referralCode: crypto.randomBytes(4).toString('hex'),
        points: 100  // Give 100 points signup bonus
      });
    } else if (normalizedEmail && waitlistEntry.email !== normalizedEmail) {
      waitlistEntry.email = normalizedEmail;
      await waitlistEntry.save();
    }

    // Track last login for engagement reminders
    await updateLastLogin(waitlistEntry);

    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, googleUserId, type: 'waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.cookie('heir_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      },
      needsUsername: !waitlistEntry.username
    });
  } catch (error) {
    logger.error('Google sign-in failed', { 
      message: error.message, 
      stack: error.stack,
      code: error.code,
      googleClientIdSet: !!googleClientId,
      googleClientIdPrefix: googleClientId?.substring(0, 20)
    });
    // Return detailed error for debugging
    const errorCode = error.code || 'UNKNOWN';
    const errorMsg = error.message || '';
    res.status(401).json({ 
      error: 'Google sign-in failed',
      code: errorCode,
      // Return sanitized error message for debugging
      debug: errorMsg.substring(0, 100),
      hint: errorMsg.includes('audience') ? 'CLIENT_ID_MISMATCH' 
          : errorMsg.includes('expired') ? 'TOKEN_EXPIRED'
          : errorMsg.includes('Wrong recipient') ? 'CLIENT_ID_MISMATCH'
          : errorMsg.includes('Token used too late') ? 'TOKEN_EXPIRED'
          : errorMsg.includes('invalid') || errorMsg.includes('Invalid') ? 'INVALID_TOKEN'
          : 'CHECK_DEBUG'
    });
  }
});

// 0b2. Handle Google OAuth callback (Authorization Code Flow)
router.post('/google-callback', authLimiter, async (req, res) => {
  const { code, state } = req.body;
  if (!code) {
    return res.status(400).json({ error: 'Authorization code required' });
  }

  if (!googleClient) {
    logger.error('GOOGLE_CLIENT_ID is not configured');
    return res.status(500).json({ error: 'Google Sign-In unavailable' });
  }

  try {
    // Set up the OAuth2Client with redirect URI
    const oauth2Client = new OAuth2Client(
      googleClientId,
      process.env.GOOGLE_CLIENT_SECRET,
      `${process.env.FRONTEND_URL || 'http://localhost:5173'}/early`
    );

    // Exchange authorization code for tokens
    const { tokens } = await oauth2Client.getToken(code);
    
    if (!tokens.id_token) {
      return res.status(401).json({ error: 'No ID token received from Google' });
    }

    // Verify the ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: googleClientId
    });

    const payload = ticket.getPayload();
    if (!payload?.sub) {
      return res.status(401).json({ error: 'Invalid Google identity token' });
    }

    const googleUserId = payload.sub;
    const normalizedEmail = payload.email ? payload.email.toLowerCase() : null;
    let waitlistEntry = await WaitlistEntry.findOne({ googleUserId });

    if (!waitlistEntry && normalizedEmail) {
      waitlistEntry = await WaitlistEntry.findOne({ email: normalizedEmail });
      if (waitlistEntry && !waitlistEntry.googleUserId) {
        waitlistEntry.googleUserId = googleUserId;
        await waitlistEntry.save();
      }
    }

    if (!waitlistEntry) {
      waitlistEntry = await WaitlistEntry.create({
        googleUserId,
        email: normalizedEmail,
        referralCode: crypto.randomBytes(4).toString('hex'),
        points: 100  // Give 100 points signup bonus
      });
    } else if (normalizedEmail && waitlistEntry.email !== normalizedEmail) {
      waitlistEntry.email = normalizedEmail;
      await waitlistEntry.save();
    }

    // Track last login for engagement reminders
    await updateLastLogin(waitlistEntry);

    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, googleUserId, type: 'waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.cookie('heir_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      },
      needsUsername: !waitlistEntry.username
    });
  } catch (error) {
    logger.error('Google OAuth callback failed', { 
      message: error.message, 
      stack: error.stack,
      code: error.code,
      hasCode: !!code,
      hasState: !!state
    });
    
    const errorCode = error.code || 'UNKNOWN';
    const errorMsg = error.message || '';
    res.status(401).json({ 
      error: 'OAuth authentication failed',
      code: errorCode,
      debug: errorMsg.substring(0, 100),
      hint: errorMsg.includes('token') ? 'TOKEN_INVALID' 
          : errorMsg.includes('code') ? 'CODE_INVALID'
          : 'OAUTH_ERROR'
    });
  }
});

// X (Twitter) OAuth - Redirect to X for authorization
router.get('/twitter', authLimiter, async (req, res) => {
  if (!xClientId || !xClientSecret) {
    logger.error('X_CLIENT_ID or X_CLIENT_SECRET not configured');
    return res.status(500).json({ error: 'X Sign-In unavailable' });
  }

  // Generate a random state for CSRF protection
  const state = crypto.randomBytes(32).toString('hex');
  
  // Store state in session or memory (for simplicity, using query param)
  const authUrl = new URL('https://twitter.com/i/oauth2/authorize');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('client_id', xClientId);
  authUrl.searchParams.set('redirect_uri', xCallbackUrl);
  authUrl.searchParams.set('scope', 'tweet.read users.read');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', 'challenge');
  authUrl.searchParams.set('code_challenge_method', 'plain');

  res.redirect(authUrl.toString());
});

// X (Twitter) OAuth callback
router.post('/twitter-callback', authLimiter, async (req, res) => {
  const { code, state } = req.body;
  if (!code) {
    return res.status(400).json({ error: 'Authorization code required' });
  }

  if (!xClientId || !xClientSecret) {
    logger.error('X_CLIENT_ID or X_CLIENT_SECRET not configured');
    return res.status(500).json({ error: 'X Sign-In unavailable' });
  }

  try {
    // Exchange authorization code for access token
    const tokenResponse = await fetch('https://api.twitter.com/2/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${xClientId}:${xClientSecret}`).toString('base64')}`
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: xCallbackUrl,
        code_verifier: 'challenge'
      })
    });

    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok) {
      logger.error('X token exchange failed:', tokenData);
      return res.status(401).json({ error: 'X authentication failed' });
    }

    // Get user profile from X API
    const userResponse = await fetch('https://api.twitter.com/2/users/me', {
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`
      }
    });

    const userData = await userResponse.json();
    if (!userResponse.ok || !userData.data?.id) {
      logger.error('X user fetch failed:', userData);
      return res.status(401).json({ error: 'Failed to get X user data' });
    }

    const xUserId = userData.data.id;
    const xUsername = userData.data.username;

    logger.info('X OAuth user data received', { xUserId, xUsername });

    // Find or create waitlist entry
    let waitlistEntry = await WaitlistEntry.findOne({ xUserId });

    if (!waitlistEntry) {
      // Check for referral cookie
      const referralCode = req.cookies?.heir_referral;
      let referrer = null;
      
      if (referralCode) {
        referrer = await WaitlistEntry.findOne({
          $or: [{ referralCode }, { username: referralCode }]
        });
      }

      waitlistEntry = await WaitlistEntry.create({
        xUserId,
        username: xUsername,
        referralCode: crypto.randomBytes(4).toString('hex'),
        points: 100,  // Give 100 points signup bonus
        referredBy: referrer?._id || null
      });

      logger.info('Created waitlist entry from X OAuth', { 
        xUserId, 
        xUsername,
        entryId: waitlistEntry._id,
        referredBy: referrer?.username || null
      });

      // Award referral points to referrer
      if (referrer) {
        referrer.points += 100;
        referrer.referralCount += 1;
        referrer.lastReferralAt = new Date();
        await referrer.save();
        
        logger.info('Awarded referral points from X signup', { 
          referrer: referrer.username || referrer.referralCode,
          newUser: xUsername 
        });
        
        res.clearCookie('heir_referral');
      }
    } else {
      logger.info('Found existing waitlist entry for X user', { 
        xUserId, 
        entryId: waitlistEntry._id 
      });
    }

    // Track last login for engagement reminders
    await updateLastLogin(waitlistEntry);

    // Generate waitlist JWT token
    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, xUserId, type: 'waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      }
    });

  } catch (error) {
    logger.error('X OAuth callback failed', { 
      message: error.message, 
      stack: error.stack,
      hasCode: !!code,
      hasState: !!state
    });
    
    res.status(401).json({ 
      error: 'X authentication failed',
      debug: error.message?.substring(0, 100)
    });
  }
});

// 0b3. Logto Authentication Callback (Waitlist)
// This endpoint is called after a user completes Logto sign-in
// It syncs the Logto user with our waitlist system
router.post('/logto-callback', authLimiter, async (req, res) => {
  const { logtoId, email, name } = req.body;

  // Log incoming request for debugging
  logger.info('Logto callback received', {
    logtoId: logtoId?.substring(0, 20) + '...', // Truncate for privacy
    hasEmail: !!email,
    hasName: !!name,
    referralCookie: req.cookies?.heir_referral || 'none'
  });

  if (!logtoId) {
    return res.status(400).json({ error: 'Logto ID required' });
  }

  if (!AuthFeatureFlags.isLogtoEnabled) {
    return res.status(503).json({ error: 'Logto authentication is not enabled' });
  }

  try {
    const normalizedEmail = email ? email.toLowerCase() : null;
    
    // Find existing waitlist entry by logtoId or email
    let waitlistEntry = await WaitlistEntry.findOne({ logtoId });
    
    if (!waitlistEntry && normalizedEmail) {
      waitlistEntry = await WaitlistEntry.findOne({ email: normalizedEmail });
      if (waitlistEntry && !waitlistEntry.logtoId) {
        // Link logtoId to existing entry
        try {
          waitlistEntry.logtoId = logtoId;
          await waitlistEntry.save();
        } catch (linkError) {
          // If duplicate key on logtoId, another entry has this logtoId - fetch it instead
          if (linkError.code === 11000) {
            logger.warn('LogtoId already exists when linking to email entry', { logtoId, email: normalizedEmail });
            const existingLogtoEntry = await WaitlistEntry.findOne({ logtoId });
            if (existingLogtoEntry) {
              waitlistEntry = existingLogtoEntry;
            }
            // If no existing entry found, the error will be handled by continuing with current entry
          } else {
            throw linkError;
          }
        }
      }
    }
    
    if (!waitlistEntry) {
      // Check for referral cookie
      const referralCode = req.cookies?.heir_referral;
      let referrer = null;
      
      if (referralCode) {
        // Find referrer by referralCode or username
        referrer = await WaitlistEntry.findOne({
          $or: [{ referralCode }, { username: referralCode }]
        });
      }
      
      // Create new waitlist entry with retry for referralCode collisions
      let createAttempts = 0;
      const maxAttempts = 3;

      while (createAttempts < maxAttempts) {
        try {
          waitlistEntry = await WaitlistEntry.create({
            logtoId,
            email: normalizedEmail,
            referralCode: crypto.randomBytes(4).toString('hex'),
            points: 100,  // Signup bonus
            referredBy: referrer?._id || null
          });
          break; // Success
        } catch (createError) {
          createAttempts++;

          // Check if it's a duplicate key error
          if (createError.code === 11000) {
            const keyPattern = createError.keyPattern || {};

            // If it's a logtoId duplicate, the entry was created in a race condition - fetch it
            if (keyPattern.logtoId) {
              logger.warn('LogtoId duplicate detected, fetching existing entry', { logtoId });
              waitlistEntry = await WaitlistEntry.findOne({ logtoId });
              if (waitlistEntry) break;
            }

            // If it's a referralCode collision, retry with new code
            if (keyPattern.referralCode && createAttempts < maxAttempts) {
              logger.warn('ReferralCode collision, retrying', { attempt: createAttempts, logtoId });
              continue;
            }
          }

          // Re-throw if we couldn't handle the error
          throw createError;
        }
      }

      // Safety check - if all attempts exhausted due to collisions, throw error
      if (!waitlistEntry) {
        throw new Error('Failed to create waitlist entry after multiple attempts');
      }

      // Award referral points to referrer
      if (referrer) {
        referrer.points += 100;
        referrer.referralCount += 1;
        referrer.lastReferralAt = new Date();
        await referrer.save();
        
        logger.info('Awarded referral points', { 
          referrer: referrer.username || referrer.referralCode,
          newUser: logtoId 
        });
        
        // Clear the referral cookie
        res.clearCookie('heir_referral');
      }
      
      logger.info('Created waitlist entry from Logto', { 
        logtoId, 
        email: normalizedEmail,
        referredBy: referrer?.username || referrer?.referralCode || null
      });
    }

    // Track last login for engagement reminders
    await updateLastLogin(waitlistEntry);

    // Generate waitlist JWT token
    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, logtoId, type: 'waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.cookie('heir_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      },
      needsUsername: !waitlistEntry.username
    });
  } catch (error) {
    // Enhanced error logging for debugging
    const errorDetails = {
      message: error.message,
      name: error.name,
      code: error.code, // MongoDB error code if applicable
      logtoId,
      email: req.body.email,
      stack: error.stack?.split('\n').slice(0, 5).join('\n') // First 5 lines of stack
    };

    logger.error('Logto callback failed', errorDetails);

    // Return more specific error info in non-production or include error code
    const errorResponse = {
      error: 'Authentication failed',
      ...(process.env.NODE_ENV !== 'production' && { debug: error.message }),
      ...(error.code && { code: error.code })
    };

    res.status(500).json(errorResponse);
  }
});

// 0b3-VIP. Logto Authentication Callback (VIP Waitlist)
// This endpoint is called after a VIP user completes Logto sign-in
// It syncs the Logto user with our VIP waitlist system
router.post('/logto-callback-vip', authLimiter, async (req, res) => {
  const { logtoId, email, name } = req.body;

  // Log incoming request for debugging
  logger.info('Logto VIP callback received', {
    logtoId: logtoId?.substring(0, 20) + '...', // Truncate for privacy
    hasEmail: !!email,
    hasName: !!name,
    referralCookie: req.cookies?.heir_vip_referral || 'none'
  });

  if (!logtoId) {
    return res.status(400).json({ error: 'Logto ID required' });
  }

  if (!AuthFeatureFlags.isLogtoEnabled) {
    return res.status(503).json({ error: 'Logto authentication is not enabled' });
  }

  try {
    const normalizedEmail = email ? email.toLowerCase() : null;

    // Find existing VIP waitlist entry by logtoId or email
    let waitlistEntry = await VIPWaitlistEntry.findOne({ logtoId });

    if (!waitlistEntry && normalizedEmail) {
      waitlistEntry = await VIPWaitlistEntry.findOne({ email: normalizedEmail });
      if (waitlistEntry && !waitlistEntry.logtoId) {
        // Link logtoId to existing entry
        try {
          waitlistEntry.logtoId = logtoId;
          await waitlistEntry.save();
        } catch (linkError) {
          // If duplicate key on logtoId, another entry has this logtoId - fetch it instead
          if (linkError.code === 11000) {
            logger.warn('LogtoId already exists when linking to VIP email entry', { logtoId, email: normalizedEmail });
            const existingLogtoEntry = await VIPWaitlistEntry.findOne({ logtoId });
            if (existingLogtoEntry) {
              waitlistEntry = existingLogtoEntry;
            }
          } else {
            throw linkError;
          }
        }
      }
    }

    if (!waitlistEntry) {
      // Check for referral cookie
      const referralCode = req.cookies?.heir_vip_referral;
      let referrer = null;

      if (referralCode) {
        // Find referrer by referralCode or username
        referrer = await VIPWaitlistEntry.findOne({
          $or: [{ referralCode }, { username: referralCode }]
        });
      }

      // Create new VIP waitlist entry with retry for referralCode collisions
      let createAttempts = 0;
      const maxAttempts = 3;

      while (createAttempts < maxAttempts) {
        try {
          waitlistEntry = await VIPWaitlistEntry.create({
            logtoId,
            email: normalizedEmail,
            referralCode: crypto.randomBytes(4).toString('hex'),
            points: 100,  // Signup bonus
            referredBy: referrer?._id || null
          });
          break; // Success
        } catch (createError) {
          createAttempts++;

          // Check if it's a duplicate key error
          if (createError.code === 11000) {
            const keyPattern = createError.keyPattern || {};

            // If it's a logtoId duplicate, the entry was created in a race condition - fetch it
            if (keyPattern.logtoId) {
              logger.warn('LogtoId duplicate detected in VIP, fetching existing entry', { logtoId });
              waitlistEntry = await VIPWaitlistEntry.findOne({ logtoId });
              if (waitlistEntry) break;
            }

            // If it's a referralCode collision, retry with new code
            if (keyPattern.referralCode && createAttempts < maxAttempts) {
              logger.warn('ReferralCode collision in VIP, retrying', { attempt: createAttempts, logtoId });
              continue;
            }
          }

          // Re-throw if we couldn't handle the error
          throw createError;
        }
      }

      // Safety check - if all attempts exhausted due to collisions, throw error
      if (!waitlistEntry) {
        throw new Error('Failed to create VIP waitlist entry after multiple attempts');
      }

      // Award referral points to referrer
      if (referrer) {
        referrer.points += 100;
        referrer.referralCount += 1;
        referrer.lastReferralAt = new Date();
        await referrer.save();

        logger.info('Awarded VIP referral points', {
          referrer: referrer.username || referrer.referralCode,
          newUser: logtoId
        });

        // Clear the referral cookie
        res.clearCookie('heir_vip_referral');
      }

      logger.info('Created VIP waitlist entry from Logto', {
        logtoId,
        email: normalizedEmail,
        referredBy: referrer?.username || referrer?.referralCode || null
      });
    }

    // Generate VIP waitlist JWT token
    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, logtoId, type: 'vip-waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.cookie('heir_vip_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      },
      needsUsername: !waitlistEntry.username
    });
  } catch (error) {
    // Enhanced error logging for debugging
    const errorDetails = {
      message: error.message,
      name: error.name,
      code: error.code, // MongoDB error code if applicable
      logtoId,
      email: req.body.email,
      stack: error.stack?.split('\n').slice(0, 5).join('\n') // First 5 lines of stack
    };

    logger.error('Logto VIP callback failed', errorDetails);

    // Return more specific error info in non-production or include error code
    const errorResponse = {
      error: 'Authentication failed',
      ...(process.env.NODE_ENV !== 'production' && { debug: error.message }),
      ...(error.code && { code: error.code })
    };

    res.status(500).json(errorResponse);
  }
});

// ============================================================
// 0b5. Logto Platform Callbacks (Unified Auth for Platform Access)
// ============================================================

// 0b5a. Logto Platform Callback (Regular)
// Creates/links User and WaitlistEntry, issues platform + waitlist tokens
router.post('/logto-platform-callback', authLimiter, async (req, res) => {
  const { logtoId, email, name, referralCode } = req.body;

  logger.info('Logto platform callback received', {
    logtoId: logtoId?.substring(0, 20) + '...',
    hasEmail: !!email,
    hasName: !!name,
    hasReferralCode: !!referralCode,
    referralCookie: req.cookies?.heir_referral || 'none'
  });

  if (!logtoId) {
    return res.status(400).json({ error: 'Logto ID required' });
  }

  if (!AuthFeatureFlags.isLogtoEnabled) {
    return res.status(503).json({ error: 'Logto authentication is not enabled' });
  }

  try {
    // Use referral code from body or cookie
    const effectiveReferralCode = referralCode || req.cookies?.heir_referral;

    // Find or create User and WaitlistEntry
    const result = await LogtoService.findOrCreateUserAndWaitlist(
      { sub: logtoId, email, name },
      { isVIP: false, referralCode: effectiveReferralCode }
    );

    const { user, waitlistEntry, userCreated, waitlistCreated } = result;

    // Issue platform access token
    const accessToken = jwt.sign(
      { id: user._id, email: user.email, stableId: user.stableId, logtoId },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_TTL_SECONDS }
    );

    // Create refresh token
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
      deviceId: req.body.deviceId || crypto.randomBytes(16).toString('hex')
    };
    const refreshTokenDoc = await RefreshToken.createForUser(user._id, deviceInfo, 30);

    // Issue waitlist token
    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, logtoId, type: 'waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    // Set cookies
    res.cookie('heir_auth', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000
    });

    res.cookie('heir_refresh', refreshTokenDoc.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    });

    res.cookie('heir_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    // Clear referral cookie if used
    if (waitlistCreated && effectiveReferralCode) {
      res.clearCookie('heir_referral');
    }

    logger.info('Logto platform callback success', {
      userId: user._id,
      waitlistId: waitlistEntry._id,
      userCreated,
      waitlistCreated
    });

    res.json({
      success: true,
      accessToken,
      refreshToken: refreshTokenDoc.token,
      waitlistToken,
      user: {
        id: user._id,
        email: user.email,
        stableId: user.stableId,
        logtoId: user.logtoId,
        profile: user.profile,
        subscription: user.subscription
      },
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      },
      needsUsername: !waitlistEntry.username,
      userCreated,
      waitlistCreated
    });
  } catch (error) {
    logger.error('Logto platform callback failed', {
      message: error.message,
      logtoId,
      email,
      stack: error.stack?.split('\n').slice(0, 5).join('\n')
    });

    res.status(500).json({
      error: 'Authentication failed',
      ...(process.env.NODE_ENV !== 'production' && { debug: error.message })
    });
  }
});

// 0b5b. Logto Platform Callback (VIP)
// Creates/links User and VIPWaitlistEntry, issues platform + VIP waitlist tokens
router.post('/logto-platform-callback-vip', authLimiter, async (req, res) => {
  const { logtoId, email, name, referralCode } = req.body;

  logger.info('Logto VIP platform callback received', {
    logtoId: logtoId?.substring(0, 20) + '...',
    hasEmail: !!email,
    hasName: !!name,
    hasReferralCode: !!referralCode,
    referralCookie: req.cookies?.heir_vip_referral || 'none'
  });

  if (!logtoId) {
    return res.status(400).json({ error: 'Logto ID required' });
  }

  if (!AuthFeatureFlags.isLogtoEnabled) {
    return res.status(503).json({ error: 'Logto authentication is not enabled' });
  }

  try {
    // Use referral code from body or cookie
    const effectiveReferralCode = referralCode || req.cookies?.heir_vip_referral;

    // Find or create User and VIPWaitlistEntry
    const result = await LogtoService.findOrCreateUserAndWaitlist(
      { sub: logtoId, email, name },
      { isVIP: true, referralCode: effectiveReferralCode }
    );

    const { user, waitlistEntry, vipWaitlistEntry, userCreated, waitlistCreated, vipWaitlistCreated } = result;

    // Issue platform access token
    const accessToken = jwt.sign(
      { id: user._id, email: user.email, stableId: user.stableId, logtoId },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_TTL_SECONDS }
    );

    // Create refresh token
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
      deviceId: req.body.deviceId || crypto.randomBytes(16).toString('hex')
    };
    const refreshTokenDoc = await RefreshToken.createForUser(user._id, deviceInfo, 30);

    // Issue regular waitlist token (always created alongside)
    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, logtoId, type: 'waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    // Issue VIP waitlist token
    const vipWaitlistToken = jwt.sign(
      { id: vipWaitlistEntry._id, logtoId, type: 'vip-waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    // Set cookies
    res.cookie('heir_auth', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000
    });

    res.cookie('heir_refresh', refreshTokenDoc.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    });

    res.cookie('heir_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.cookie('heir_vip_waitlist', vipWaitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    // Clear referral cookies if used
    if (vipWaitlistCreated && effectiveReferralCode) {
      res.clearCookie('heir_vip_referral');
    }
    if (waitlistCreated) {
      res.clearCookie('heir_referral');
    }

    logger.info('Logto VIP platform callback success', {
      userId: user._id,
      waitlistId: waitlistEntry._id,
      vipWaitlistId: vipWaitlistEntry._id,
      userCreated,
      waitlistCreated,
      vipWaitlistCreated
    });

    res.json({
      success: true,
      accessToken,
      refreshToken: refreshTokenDoc.token,
      waitlistToken,
      vipWaitlistToken,
      user: {
        id: user._id,
        email: user.email,
        stableId: user.stableId,
        logtoId: user.logtoId,
        profile: user.profile,
        subscription: user.subscription
      },
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      },
      vipWaitlist: {
        id: vipWaitlistEntry._id,
        username: vipWaitlistEntry.username,
        referralCode: vipWaitlistEntry.referralCode,
        points: vipWaitlistEntry.points,
        referralCount: vipWaitlistEntry.referralCount
      },
      needsUsername: !vipWaitlistEntry.username,
      userCreated,
      waitlistCreated,
      vipWaitlistCreated
    });
  } catch (error) {
    logger.error('Logto VIP platform callback failed', {
      message: error.message,
      logtoId,
      email,
      stack: error.stack?.split('\n').slice(0, 5).join('\n')
    });

    res.status(500).json({
      error: 'Authentication failed',
      ...(process.env.NODE_ENV !== 'production' && { debug: error.message })
    });
  }
});

// 0b4. Logto User Sync (Legacy - kept for backward compatibility)
// Called after Logto authentication to sync/create the main user account
router.post('/logto-sync', authLimiter, async (req, res) => {
  const { logtoToken } = req.body;

  if (!logtoToken) {
    return res.status(400).json({ error: 'Logto token required' });
  }

  if (!AuthFeatureFlags.isLogtoEnabled) {
    return res.status(503).json({ error: 'Logto authentication is not enabled' });
  }

  try {
    // Verify the Logto token
    const payload = await LogtoService.verifyToken(logtoToken);

    if (!payload) {
      return res.status(401).json({ error: 'Invalid Logto token' });
    }

    const { sub: logtoId, email, name } = payload;
    const normalizedEmail = email?.toLowerCase();

    // Find or create user
    let user = await User.findOne({ logtoId });
    
    if (!user && normalizedEmail) {
      user = await User.findOne({ email: normalizedEmail });
      if (user && !user.logtoId) {
        // Link logtoId to existing user
        user.logtoId = logtoId;
        await user.save();
        logger.info('Linked Logto ID to existing user', { logtoId, email: normalizedEmail });
      }
    }

    if (!user) {
      // Create new user
      user = new User({
        email: normalizedEmail,
        logtoId,
        profile: {
          firstName: name?.split(' ')[0] || '',
          lastName: name?.split(' ').slice(1).join(' ') || '',
        },
        authProvider: 'logto',
        auth: {
          approvalStatus: 'approved',
          approvalDecidedAt: new Date()
        }
      });
      await user.save();
      logger.info('Created user from Logto sync', { logtoId, email: normalizedEmail });
    }

    // Issue access token
    const accessToken = jwt.sign(
      { id: user._id, email: user.email, stableId: user.stableId },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_TTL_SECONDS }
    );

    // Create refresh token
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
      deviceId: req.body.deviceId || crypto.randomBytes(16).toString('hex')
    };
    
    const refreshTokenDoc = await RefreshToken.createForUser(user._id, deviceInfo, 30);

    // Set cookies
    res.cookie('heir_auth', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000
    });

    res.cookie('heir_refresh', refreshTokenDoc.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000
    });

    res.json({
      success: true,
      accessToken,
      refreshToken: refreshTokenDoc.token,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      user: {
        email: user.email,
        stableId: user.stableId,
        profile: user.profile,
        wallets: user.wallets
      }
    });
  } catch (error) {
    logger.error('Logto sync failed', { message: error.message });
    res.status(500).json({ error: 'Sync failed' });
  }
});

// 0c. Sign in with Apple (VIP Waitlist)
router.post('/apple-vip', authLimiter, async (req, res) => {
  const { identityToken } = req.body;
  if (!identityToken) {
    return res.status(400).json({ error: 'Identity token required' });
  }

  const clientId = process.env.APPLE_CLIENT_ID;
  if (!clientId) {
    logger.error('APPLE_CLIENT_ID is not configured');
    return res.status(500).json({ error: 'Apple Sign-In unavailable' });
  }

  try {
    const applePayload = await appleSignin.verifyIdToken(identityToken, {
      audience: clientId,
      ignoreExpiration: false
    });

    const appleUserId = applePayload.sub;
    if (!appleUserId) {
      return res.status(401).json({ error: 'Invalid Apple identity token' });
    }

    const normalizedEmail = applePayload.email ? applePayload.email.toLowerCase() : null;
    let waitlistEntry = await VIPWaitlistEntry.findOne({ appleUserId });

    if (!waitlistEntry) {
      waitlistEntry = await VIPWaitlistEntry.create({
        appleUserId,
        email: normalizedEmail,
        referralCode: crypto.randomBytes(4).toString('hex'),
        points: 100  // Give 100 points signup bonus
      });
    } else if (normalizedEmail && waitlistEntry.email !== normalizedEmail) {
      waitlistEntry.email = normalizedEmail;
      await waitlistEntry.save();
    }

    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, appleUserId, type: 'vip-waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.cookie('heir_vip_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      },
      needsUsername: !waitlistEntry.username
    });
  } catch (error) {
    logger.warn('VIP Apple sign-in failed', { message: error.message });
    res.status(401).json({ error: 'Apple sign-in failed' });
  }
});

// 0d. Sign in with Google (VIP Waitlist)
router.post('/google-vip', authLimiter, async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    return res.status(400).json({ error: 'ID token required' });
  }

  if (!googleClient) {
    logger.error('GOOGLE_CLIENT_ID is not configured');
    return res.status(500).json({ error: 'Google Sign-In unavailable' });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: googleClientId
    });
    const payload = ticket.getPayload();
    if (!payload?.sub) {
      return res.status(401).json({ error: 'Invalid Google identity token' });
    }

    const googleUserId = payload.sub;
    const normalizedEmail = payload.email ? payload.email.toLowerCase() : null;
    let waitlistEntry = await VIPWaitlistEntry.findOne({ googleUserId });

    if (!waitlistEntry && normalizedEmail) {
      waitlistEntry = await VIPWaitlistEntry.findOne({ email: normalizedEmail });
      if (waitlistEntry && !waitlistEntry.googleUserId) {
        waitlistEntry.googleUserId = googleUserId;
        await waitlistEntry.save();
      }
    }

    if (!waitlistEntry) {
      waitlistEntry = await VIPWaitlistEntry.create({
        googleUserId,
        email: normalizedEmail,
        referralCode: crypto.randomBytes(4).toString('hex'),
        points: 100  // Give 100 points signup bonus
      });
    } else if (normalizedEmail && waitlistEntry.email !== normalizedEmail) {
      waitlistEntry.email = normalizedEmail;
      await waitlistEntry.save();
    }

    const waitlistToken = jwt.sign(
      { id: waitlistEntry._id, googleUserId, type: 'vip-waitlist' },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.cookie('heir_vip_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      },
      needsUsername: !waitlistEntry.username
    });
  } catch (error) {
    logger.warn('VIP Google sign-in failed', { message: error.message, code: error.code });
    const errorCode = error.code || 'UNKNOWN';
    const errorMsg = error.message || '';
    res.status(401).json({ 
      error: 'Google sign-in failed',
      code: errorCode,
      debug: errorMsg.substring(0, 100),
      hint: errorMsg.includes('audience') ? 'CLIENT_ID_MISMATCH' 
          : errorMsg.includes('expired') ? 'TOKEN_EXPIRED'
          : errorMsg.includes('Wrong recipient') ? 'CLIENT_ID_MISMATCH'
          : errorMsg.includes('Token used too late') ? 'TOKEN_EXPIRED'
          : errorMsg.includes('invalid') || errorMsg.includes('Invalid') ? 'INVALID_TOKEN'
          : 'CHECK_DEBUG'
    });
  }
});

// Wallet Authentication for Regular Waitlist
router.post('/wallet', authLimiter, async (req, res) => {
  const { walletAddress } = req.body;
  
  if (!walletAddress) {
    return res.status(400).json({ error: 'Wallet address required' });
  }

  try {
    // Find or create waitlist entry by wallet address
    let waitlistEntry = await WaitlistEntry.findOne({ walletAddress: walletAddress.toLowerCase() });

    if (!waitlistEntry) {
      // Generate a unique referral code
      const referralCode = crypto.randomBytes(4).toString('hex');
      
      waitlistEntry = await WaitlistEntry.create({
        walletAddress: walletAddress.toLowerCase(),
        referralCode,
        points: 100,  // Give 100 points signup bonus
        referralCount: 0
      });
    }

    // Track last login for engagement reminders
    await updateLastLogin(waitlistEntry);

    // Generate JWT token for the waitlist entry
    const waitlistToken = jwt.sign(
      { 
        id: waitlistEntry._id, 
        walletAddress: waitlistEntry.walletAddress,
        type: 'waitlist'
      },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.cookie('heir_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      }
    });
  } catch (error) {
    logger.error('Wallet authentication failed', { error: error.message, stack: error.stack });
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Wallet Authentication for VIP Waitlist
router.post('/wallet-vip', authLimiter, async (req, res) => {
  const { walletAddress } = req.body;
  
  if (!walletAddress) {
    return res.status(400).json({ error: 'Wallet address required' });
  }

  try {
    // Find or create VIP waitlist entry by wallet address
    let waitlistEntry = await VIPWaitlistEntry.findOne({ walletAddress: walletAddress.toLowerCase() });

    if (!waitlistEntry) {
      // Generate a unique referral code
      const referralCode = crypto.randomBytes(4).toString('hex');
      
      waitlistEntry = await VIPWaitlistEntry.create({
        walletAddress: walletAddress.toLowerCase(),
        referralCode,
        points: 100,  // Give 100 points signup bonus
        referralCount: 0
      });
    }

    // Generate JWT token for the VIP waitlist entry
    const waitlistToken = jwt.sign(
      { 
        id: waitlistEntry._id, 
        walletAddress: waitlistEntry.walletAddress,
        type: 'vip-waitlist'
      },
      JWT_SECRET,
      { expiresIn: WAITLIST_TOKEN_TTL_SECONDS }
    );

    res.cookie('heir_vip_waitlist', waitlistToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: WAITLIST_TOKEN_TTL_SECONDS * 1000
    });

    res.json({
      success: true,
      waitlistToken,
      waitlist: {
        id: waitlistEntry._id,
        username: waitlistEntry.username,
        referralCode: waitlistEntry.referralCode,
        points: waitlistEntry.points,
        referralCount: waitlistEntry.referralCount
      }
    });
  } catch (error) {
    logger.error('VIP wallet authentication failed', { error: error.message, stack: error.stack });
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Approval callback (devs-only)
router.get('/approval', async (req, res) => {
  const { email, token, decision } = req.query;
  if (!email || !token || !decision) {
    return res.status(400).send('Missing approval parameters.');
  }

  const normalizedEmail = String(email).toLowerCase();
  const approvalDecision = String(decision);
  if (!['approve', 'deny'].includes(approvalDecision)) {
    return res.status(400).send('Invalid decision.');
  }

  try {
    const hash = crypto.createHash('sha256').update(String(token)).digest('hex');
    const user = await User.findOne({
      email: normalizedEmail,
      'auth.approvalTokenHash': hash,
      'auth.approvalExpires': { $gt: Date.now() }
    });

    if (!user) {
      return res.status(404).send('Approval request not found or expired.');
    }

    user.auth.approvalStatus = approvalDecision === 'approve' ? 'approved' : 'rejected';
    user.auth.approvalDecidedAt = new Date();
    user.auth.approvalTokenHash = undefined;
    user.auth.approvalExpires = undefined;
    
    if (approvalDecision === 'approve') {
      const token = crypto.randomBytes(32).toString('hex');
      const hash = crypto.createHash('sha256').update(token).digest('hex');
      user.auth.magicLinkToken = hash;
      user.auth.magicLinkExpires = Date.now() + 30 * 60 * 1000; // 30 mins
      user.auth.magicLinkSource = user.auth.magicLinkSource || 'web';
      user.auth.magicLinkRequestedAt = new Date();
      await user.save();

      const clientUrl = process.env.CLIENT_URL || 'https://heir.es';
      const link = buildMagicLinkUrl({
        source: user.auth.magicLinkSource,
        token,
        email: normalizedEmail,
        clientUrl
      });

      try {
        await sendMagicLinkEmail({ email: normalizedEmail, link });
        return res.send(`Approved ${normalizedEmail}. Login email sent.`);
      } catch (emailError) {
        logger.error('Failed to send approved magic link email', { error: emailError.message, email: normalizedEmail });
        return res.send(`Approved ${normalizedEmail}. Email delivery failed.`);
      }
    }

    await user.save();

    return res.send(`Denied ${normalizedEmail}. Access is locked.`);
  } catch (error) {
    logger.error('Approval decision failed', { error: error.message, email: normalizedEmail });
    return res.status(500).send('Failed to process approval.');
  }
});

// Approval status check (used for client polling)
const handleApprovalStatus = async (req, res) => {
  const email = req.query?.email || req.body?.email;
  if (!email) return res.status(400).json({ error: 'Email required' });

  const normalizedEmail = String(email).toLowerCase();
  try {
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      success: true,
      approvalStatus: user.auth?.approvalStatus || 'pending'
    });
  } catch (error) {
    logger.error('Approval status lookup failed', { error: error.message, email: normalizedEmail });
    res.status(500).json({ error: 'Failed to check approval status' });
  }
};

router.get('/approval-status', authLimiter, handleApprovalStatus);
router.post('/approval-status', authLimiter, handleApprovalStatus);

// 2. Verify Token & Login
router.post('/verify', authLimiter, async (req, res) => {
  const { email, token } = req.body;
  if (!email || !token) return res.status(400).json({ error: 'Missing credentials' });

  try {
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({ 
      email: email.toLowerCase(),
      'auth.magicLinkToken': hash,
      'auth.magicLinkExpires': { $gt: Date.now() }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired link' });
    }

    if (user.auth?.approvalStatus === 'rejected') {
      return res.status(403).json({ error: 'Access denied. Email not approved.' });
    }

    if (!user.auth?.approvalStatus) {
      user.auth.approvalStatus = 'approved';
      user.auth.approvalDecidedAt = new Date();
    }

    if (user.auth?.approvalStatus !== 'approved') {
      return res.status(403).json({ error: 'Access pending approval.' });
    }

    // Clear token
    user.auth.magicLinkToken = undefined;
    user.auth.magicLinkExpires = undefined;
    await user.save();

    // Issue access token (1 hour)
    const accessToken = jwt.sign(
      { id: user._id, email: user.email, stableId: user.stableId },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_TTL_SECONDS }
    );

    // Create refresh token (30 days)
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
      deviceId: req.body.deviceId || crypto.randomBytes(16).toString('hex')
    };
    
    const refreshTokenDoc = await RefreshToken.createForUser(user._id, deviceInfo, 30);

    // Set access token as httpOnly cookie
    // Use sameSite: 'none' for cross-origin requests in production (frontend on different domain than API)
    res.cookie('heir_auth', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000
    });

    // Set refresh token as httpOnly cookie
    res.cookie('heir_refresh', refreshTokenDoc.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    });

    res.json({ 
      success: true,
      // Include tokens in response body for mobile apps (they can't easily use httpOnly cookies)
      accessToken,
      refreshToken: refreshTokenDoc.token,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      user: {
        email: user.email,
        stableId: user.stableId,
        profile: user.profile,
        wallets: user.wallets
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Get Current Session
router.get('/me', async (req, res) => {
  // Check for token in cookie first, then fall back to authorization header for backwards compatibility
  const token = req.cookies?.heir_auth || (req.headers.authorization?.split(' ')[1]);
  
  if (!token) return res.status(401).json({ error: 'No token' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);
    
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      user: {
        email: user.email,
        stableId: user.stableId,
        profile: user.profile,
        wallets: user.wallets
      }
    });
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// 4. Refresh token endpoint
// Mobile apps can pass refreshToken in request body OR via cookie
router.post('/refresh', refreshLimiter, async (req, res) => {
  // Support both cookie-based (web) and body-based (mobile) refresh tokens
  const refreshToken = req.cookies?.heir_refresh || req.body.refreshToken;
  
  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token provided' });
  }

  try {
    // Verify refresh token
    const tokenDoc = await RefreshToken.verifyToken(refreshToken);
    
    if (!tokenDoc) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const user = tokenDoc.userId;

    // Issue new access token
    const newAccessToken = jwt.sign(
      { id: user._id, email: user.email, stableId: user.stableId },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_TTL_SECONDS }
    );

    // Set new access token cookie (for web clients)
    res.cookie('heir_auth', newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000
    });

    res.json({ 
      success: true,
      // Include token in response body for mobile apps
      accessToken: newAccessToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      user: {
        email: user.email,
        stableId: user.stableId,
        profile: user.profile,
        wallets: user.wallets
      }
    });
  } catch (error) {
    logger.error('Token refresh failed', error);
    res.status(500).json({ error: 'Failed to refresh token' });
  }
});

// 5. Logout endpoint
// Mobile apps can pass refreshToken in request body OR via cookie
router.post('/logout', async (req, res) => {
  // Support both cookie-based (web) and body-based (mobile) refresh tokens
  const refreshToken = req.cookies?.heir_refresh || req.body.refreshToken;
  
  // Revoke refresh token if provided
  if (refreshToken) {
    try {
      const tokenDoc = await RefreshToken.findOne({ token: refreshToken });
      if (tokenDoc) {
        await tokenDoc.revoke();
      }
    } catch (error) {
      logger.error('Failed to revoke refresh token', error);
    }
  }
  
  res.clearCookie('heir_auth');
  res.clearCookie('heir_refresh');
  res.json({ success: true });
});

export default router;