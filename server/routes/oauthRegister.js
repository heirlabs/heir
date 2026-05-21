/**
 * RFC 7591 OAuth 2.0 Dynamic Client Registration — proxy to Logto Management API.
 * POST /oauth/register
 */

import express from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { createLogger } from '../utils/logger.js';
import { createApplication, isLogtoManagementConfigured } from '../services/logtoManagement.js';

const logger = createLogger('OAuthRegister');

const router = express.Router();

const dcrLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: parseInt(process.env.OAUTH_REGISTER_MAX_PER_HOUR || '10', 10),
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: ipKeyGenerator,
  handler: (req, res) => {
    res.status(429).json({
      error: 'slow_down',
      error_description: 'Too many client registration requests from this IP',
    });
  },
});

const ALLOWED_GRANTS = new Set(['authorization_code', 'refresh_token']);
const ALLOWED_AUTH_METHODS = new Set(['none', 'client_secret_basic', 'client_secret_post']);

/**
 * @param {string} uri
 * @returns {boolean}
 */
function isValidRedirectUri(uri) {
  try {
    const u = new URL(uri);
    if (u.protocol === 'https:') return true;
    if (u.protocol === 'http:') {
      return u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    }
    return false;
  } catch {
    return false;
  }
}

router.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  next();
});

router.options('/register', (_req, res) => res.status(204).end());

router.post('/register', dcrLimiter, async (req, res) => {
  if (!isLogtoManagementConfigured()) {
    logger.warn('DCR requested but Logto Management API is not configured');
    return res.status(503).json({
      error: 'server_error',
      error_description:
        'Dynamic client registration is not configured (Logto M2M credentials missing)',
    });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};

  const redirectUris = body.redirect_uris;
  if (!Array.isArray(redirectUris) || redirectUris.length === 0) {
    return res.status(400).json({
      error: 'invalid_redirect_uri',
      error_description: 'redirect_uris must be a non-empty array of URIs',
    });
  }
  for (const uri of redirectUris) {
    if (typeof uri !== 'string' || !isValidRedirectUri(uri)) {
      return res.status(400).json({
        error: 'invalid_redirect_uri',
        error_description: `Invalid redirect URI: ${String(uri)}`,
      });
    }
  }

  let grantTypes = Array.isArray(body.grant_types) ? [...body.grant_types] : null;
  if (!grantTypes || grantTypes.length === 0) {
    grantTypes = ['authorization_code', 'refresh_token'];
  }
  for (const g of grantTypes) {
    if (!ALLOWED_GRANTS.has(g)) {
      return res.status(400).json({
        error: 'invalid_client_metadata',
        error_description: `Unsupported grant_type: ${g}`,
      });
    }
  }

  let responseTypes = Array.isArray(body.response_types) ? [...body.response_types] : null;
  if (!responseTypes || responseTypes.length === 0) {
    responseTypes = ['code'];
  }
  if (!responseTypes.includes('code')) {
    return res.status(400).json({
      error: 'invalid_client_metadata',
      error_description: 'response_types must include "code" for this registration endpoint',
    });
  }

  let tokenAuthMethod = body.token_endpoint_auth_method;
  if (!tokenAuthMethod) {
    tokenAuthMethod = 'none';
  }
  if (!ALLOWED_AUTH_METHODS.has(tokenAuthMethod)) {
    return res.status(400).json({
      error: 'invalid_client_metadata',
      error_description: `Unsupported token_endpoint_auth_method: ${tokenAuthMethod}`,
    });
  }
  if (tokenAuthMethod === 'none' && grantTypes.includes('client_credentials')) {
    return res.status(400).json({
      error: 'invalid_client_metadata',
      error_description: 'client_credentials cannot be used with token_endpoint_auth_method none',
    });
  }

  const clientNameRaw = body.client_name || 'Agent client';
  const clientName =
    typeof clientNameRaw === 'string' && clientNameRaw.trim().length > 0
      ? clientNameRaw.trim().slice(0, 256)
      : 'Agent client';

  const logtoType = tokenAuthMethod === 'none' ? 'SPA' : 'Traditional';

  const postLogout = Array.isArray(body.post_logout_redirect_uris)
    ? body.post_logout_redirect_uris.filter((u) => typeof u === 'string' && isValidRedirectUri(u))
    : [];

  const logtoPayload = {
    name: `DCR: ${clientName}`,
    type: logtoType,
    oidcClientMetadata: {
      redirectUris,
      postLogoutRedirectUris: postLogout,
    },
    customData: {
      dcr: true,
      ...(typeof body.software_id === 'string' ? { software_id: body.software_id } : {}),
      ...(typeof body.software_version === 'string'
        ? { software_version: body.software_version }
        : {}),
    },
  };

  try {
    const appDoc = await createApplication(logtoPayload);
    const issuedAt = Math.floor(Date.now() / 1000);

    /** @type {Record<string, unknown>} */
    const reg = {
      client_id: appDoc.id,
      client_id_issued_at: issuedAt,
      redirect_uris: appDoc.oidcClientMetadata?.redirectUris || redirectUris,
      grant_types: grantTypes,
      response_types: responseTypes,
      token_endpoint_auth_method: tokenAuthMethod,
      client_name: clientName,
    };

    if (tokenAuthMethod !== 'none' && appDoc.secret) {
      reg.client_secret = appDoc.secret;
      reg.client_secret_expires_at = 0;
    }

    if (appDoc.secret) {
      reg.registration_access_token = appDoc.secret;
    }

    logger.info('DCR client registered', { clientId: appDoc.id, type: logtoType });
    return res.status(201).json(reg);
  } catch (err) {
    logger.error('DCR Logto createApplication failed', { message: err?.message });
    return res.status(502).json({
      error: 'server_error',
      error_description: 'Upstream identity provider rejected client registration',
    });
  }
});

export default router;
