// Load environment variables FIRST before any other imports
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { doubleCsrfProtection, csrfToken, csrfErrorHandler } from './middleware/csrf.js';
import { validateEnv } from './config/env.js';
import { initializeSecrets } from './config/secrets.js';
import { initializePaymentService } from './services/paymentService.js';
import { initializeKYCService } from './services/kycService.js';
import kycRoutes from './routes/kyc.js';
import twoFactorRoutes from './routes/twoFactor.js';
import { globalErrorHandler, setupGracefulShutdown } from './middleware/errorHandler.js';
import healthRoutes from './routes/health.js';
import oauthRegisterRoutes from './routes/oauthRegister.js';
import { authLimiter, magicLinkLimiter, pinLimiter, chatLimiter } from './middleware/rateLimiter.js';
import oracleRoutes from './oracle/service.js';
import oracleEmailRoutes from './routes/oracle.js'; // Email-based inheritance oracle
import chatRoutes from './routes/chat.js';
import elysiumRoutes from './routes/elysium.js';
import notificationRoutes from './routes/notifications.js';
import authenticatorRoutes from './routes/authenticator.js';
import multiVerificationRoutes from './routes/multiVerification.js';
import userRoutes from './routes/user.js';
import authRoutes from './routes/auth.js';
import contractsRoutes from './routes/contracts.js';
import paymentRoutes from './routes/payments.js';
import dataroomRoutes from './routes/dataroom.js';
import mediaRoutes from './routes/media.js';
import relayerRoutes from './routes/relayer.js';
import telegramRoutes from './routes/telegram.js';
import tonContractsRoutes from './routes/tonContracts.js';
import solanaContractsRoutes from './routes/solanaContracts.js';
import errorsRoutes from './routes/errors.js';
import jurisdictionsRoutes from './routes/jurisdictions.js';
import legalRoutes from './routes/legal.js';
import webhooksRoutes from './routes/webhooks.js';
import founderTrustsRoutes from './routes/founderTrusts.js';
import govRoutes from './routes/gov.js';
import midnightRoutes from './routes/midnight.js';
import socialRoutes from './routes/social.js';
import messagesRoutes from './routes/messages.js';
import forumsRoutes from './routes/forums.js';
import advisorsRoutes from './routes/advisors.js';
import actuarialRoutes from './routes/actuarial.js';
import vipRoutes from './routes/vip.js';
import professionalRoutes from './routes/professional.js';
import fileUploadRoutes from './routes/fileUpload.js';
import apiKeysRoutes from './routes/apiKeys.js';
import spaceIdRoutes from './routes/spaceId.js';
import billingRoutes from './routes/billing.js';
import usageRoutes from './routes/usage.js';
import filingsRoutes from './routes/filings.js';
import memoirRoutes from './routes/memoir.js';
import memoirCreditsRoutes from './routes/memoir-credits.js';
import swarmCreditsRoutes from './routes/swarm-credits.js';
import swarmRoutes from './routes/swarm.js';
import swarmInboundRoutes from './routes/swarm-inbound.js';
import familyTreeRoutes from './routes/familyTree.js';
import recipeRoutes from './routes/recipes.js';
import invitationRoutes from './routes/invitations.js';
import timeCapsuleRoutes from './routes/timeCapsule.js';
import waitlistRoutes from './routes/waitlist.js';
import rewardsRoutes from './routes/rewards.js';
import squadSubscriptionRoutes from './routes/squadSubscription.js';
import vipWaitlistRoutes from './routes/vipWaitlist.js';
import earlyAdminRoutes from './routes/earlyAdmin.js';
import stripeSetupRoutes from './routes/stripe-setup.js';
import stripeFilingsRoutes from './routes/stripe-filings.js';
import mcpRoutes from './routes/mcp.js';
import defaiBridgeRoutes from './routes/defai-bridge.js';
import stakingRoutes from './routes/staking.js';
import defaiMigrationRoutes from './routes/defaiMigration.js';
import recoveryRoutes from './routes/recovery.js';
import auditRoutes from './routes/audit.js';
import agentsRoutes from './routes/agents.js';
import identityRoutes from './routes/identity.js';
import morbiRoutes from './routes/morbi.js';
import memoirBookRoutes from './routes/memoir-book.js';
import sdkRoutes from './routes/sdk.js';
import governanceRoutes from './routes/governance.js';
import complianceRoutes from './routes/compliance.js';
import autonomousRoutes from './routes/autonomous.js';
import crosschainRoutes from './routes/crosschain.js';
import predictiveRoutes from './routes/predictive.js';
import analyticsRoutes from './routes/analytics.js';
import wellKnownAgentRoutes, { setAgentDiscoveryLinkHeaders } from './routes/wellKnownAgent.js';
import computeSavingsRoutes from './routes/compute-savings.js';
// Plugin marketplace and integrations moved to separate microservice
// See: integrations-service/
import { trackUsage, checkSubscriptionLimits } from './middleware/usageTracker.js';
import databaseService from './services/databaseService.js';
import postgresMirrorService from './services/postgresMirrorService.js';
import { createLogger } from './utils/logger.js';

// ES module __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { createServer } from 'http';
import vaultStatusWS from './routes/websocket.js';
import swarmActivityWs from './routes/swarm-websocket.js';
import { apiKeyAuth, hybridAuth } from './middleware/apiKeyAuth.js';
import { responseFormatter, requestIdMiddleware, errorHandler, notFoundHandler } from './middleware/responseFormatter.js';
import { setupOpenApiDocs } from './docs/openapi.js';
import developerPortalRoutes from './routes/developer/index.js';
import embedRoutes from './routes/embed.js';
import swarmBuilderRoutes from './routes/swarm-builder.js';
import weeklyScheduler from './services/weeklyScheduler.js';
import timeCapsuleScheduler from './services/timeCapsuleScheduler.js';
import engagementReminderJob from './jobs/engagementReminders.js';
import notificationScheduler from './services/notificationScheduler.js';
import memoirBookReminderService from './services/memoirBookReminderService.js';
import { processSequences } from './services/automatedSequences.js';
import squadDailyItemDropService from './jobs/squadDailyItemDrop.js';
import computeSavingsReconciler from './services/computeSavingsReconciler.js';
import healthMonitor from './services/healthMonitor.js';

const logger = createLogger('Server');

// Initialize secure secret management
initializeSecrets();

// Initialize payment service
initializePaymentService();

// Initialize KYC service
initializeKYCService();

// Validate environment variables before starting
validateEnv();

const app = express();
const isTestEnv = process.env.NODE_ENV === 'test' || !!process.env.JEST_WORKER_ID;
app.set('trust proxy', 1); // Trust first proxy (Railway load balancer)
const PORT = process.env.PORT || 3001;

// REMOVED: Server-side redirect logic disabled since Vercel handles domain redirects
// This prevents conflicts between DNS-level redirects and server-level redirects
// that were causing infinite redirect loops between www.heir.es <-> heir.es

// Security headers via helmet
app.use(helmet({
  contentSecurityPolicy: false, // Disable CSP as it can interfere with inline scripts
  crossOriginEmbedderPolicy: false, // Allow embedding
  crossOriginResourcePolicy: { policy: 'cross-origin' } // Allow cross-origin resources
}));

// Connect to MongoDB — do not exit on failure, allow server to start
// and serve 503s while auto-reconnection attempts recovery
if (!isTestEnv) {
  try {
    await databaseService.connect();
    logger.info('Database service initialized successfully');
    try {
      await postgresMirrorService.initialize();
      await postgresMirrorService.startChangeStreamReplication();
    } catch (mirrorError) {
      logger.warn('Postgres mirror initialized in degraded mode', {
        error: mirrorError.message
      });
    }
  } catch (error) {
    logger.error('Failed to initialize database service — server will start without DB and retry', {
      error: error.message
    });
    // Start background reconnection attempts instead of crashing
    databaseService.startHealthChecks();
  }
}

// CORS Middleware - Handle ALL CORS logic here
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'https://heir.es',
    'https://www.heir.es',
    'https://h3ir.com',
    'https://www.h3ir.com',
    'https://heir-protocol.vercel.app',
    'https://api.heir.es'
  ];

  // Always set CORS headers for allowed origins
  if (!origin || allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin || 'https://www.heir.es');
    logger.debug(`CORS: Origin allowed`, { origin, method: req.method, path: req.path });
  } else {
    // Log at debug level - CORS blocks are expected for bots/scanners, not warnings
    logger.debug(`CORS: Origin blocked`, { origin, method: req.method, path: req.path });
  }

  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization,Accept,Origin,X-Requested-With,X-CSRF-Token,x-gov-dev-bypass,x-dev-bypass,x-admin-key,sentry-trace,baggage');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Max-Age', '86400'); // 24 hours

  // Handle preflight OPTIONS requests
  if (req.method === 'OPTIONS') {
    logger.debug('CORS: Handling OPTIONS preflight', { path: req.path });
    return res.status(200).end();
  }

  next();
});

// Stripe webhook endpoint needs raw body for signature verification
app.use('/api/squad/webhooks/stripe', express.raw({ type: 'application/json' }));
// Shroud webhook needs raw body for HMAC signature verification
app.use('/api/compute-savings/webhooks/shroud', express.raw({ type: '*/*' }));

app.use(express.json({
  verify: (req, _res, buf) => {
    if (req.originalUrl?.startsWith('/api/memoir-book/webhook/lulu')) {
      req.rawBody = buf.toString('utf8');
    }
  }
}));
app.use(express.urlencoded({ extended: true })); // For Twilio Webhooks
app.use(cookieParser()); // Parse cookies for auth

// Request ID middleware for tracking
app.use(requestIdMiddleware);

// Agent discovery: /.well-known/* (RFC 9727, OAuth metadata, MCP card, skills index)
app.use(wellKnownAgentRoutes);

// Health check endpoints (no auth required)
app.use('/api', healthRoutes);

// RFC 7591 Dynamic Client Registration (Logto proxy) — no CSRF; rate-limited; CORS * in route
app.use('/oauth', oauthRegisterRoutes);

// CSRF Token endpoint (must be before protection middleware)
app.get('/api/csrf-token', csrfToken);

// CSRF Protection Strategy:
// Only apply CSRF to routes that:
// 1. Change sensitive state AND
// 2. Don't have alternative security (PIN, signature verification, rate limiting)
//
// Routes WITHOUT CSRF (safe due to alternative protections):
// - /api/auth/* - Magic link tokens, logout is harmless
// - /api/user/vault/* - PIN verification (load-all, load, create, save, delete)
// - /api/user/link-wallet - Cryptographic signature verification
// - /api/user/update-pin - Old PIN verification required
// - /api/contracts - Rate limited, only generates code (no persistence)
// - /api/notifications - Rate limited SMS verification
// - /api/chat - Conversational AI, no state changes
//
// Routes WITH CSRF (requires sameSite: 'none' so CSRF is needed):
// Only apply CSRF to state-changing requests (POST, PUT, DELETE), not GETs
app.use('/api/payments', (req, res, next) => {
  if (req.method === 'GET') {
    return next();
  }
  doubleCsrfProtection(req, res, next);
});

// VIP routes - CSRF for state-changing operations
app.use('/api/vip', (req, res, next) => {
  const csrfPaths = [
    '/training/complete',  // Changes certification state
    '/exam/submit',        // Changes certification state
    '/terms/accept',       // Changes certification state
    '/copilot/chat',       // Creates audit logs, interacts with AI
    '/copilot/draft',      // Creates audit logs, generates content
    '/issue',              // Admin: issues certification
    '/revoke'              // Admin: revokes certification
  ];
  
  const requireCSRF = csrfPaths.some(path => req.path.includes(path));
  
  if (requireCSRF && req.method !== 'GET') {
    doubleCsrfProtection(req, res, next);
  } else {
    next();
  }
});

// Apply rate limiting to auth endpoints
app.use('/api/auth/magic-link', magicLinkLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/user/verify-pin', pinLimiter);
app.use('/api/user/update-pin', pinLimiter);

// User routes - selective CSRF (only for routes without alternative security)
app.use('/api/user', (req, res, next) => {
  // CSRF is a browser/cookie problem. If a client provides an explicit Authorization
  // header (mobile app / token auth), skip CSRF to avoid breaking non-browser clients.
  if (req.headers.authorization) {
    return next();
  }

  const noCSRFPaths = [
    '/load-all',    // PIN verification
    '/load/',       // PIN verification
    '/create',      // PIN verification
    '/save/',       // PIN verification
    '/delete/',     // PIN verification
    '/link-wallet', // Cryptographic signature
    '/update-pin',  // Old PIN verification
    '/has-pin',     // GET-style check (no state change)
    '/vault-status', // GET-style check (no state change)
    '/profile',     // JWT auth is sufficient - profile only affects own user data
    '/consent'      // JWT auth is sufficient - consent only affects own user data
  ];
  
  const skipCSRF = noCSRFPaths.some(path => req.path.includes(path));
  
  if (skipCSRF) {
    next();
  } else {
    // CSRF for link-email (changes account linkage)
    doubleCsrfProtection(req, res, next);
  }
});

// Memoir routes - require CSRF for state-changing operations
// Skip CSRF for mobile apps that provide Authorization header (token auth)
app.use('/api/memoir', (req, res, next) => {
  if (req.method === 'GET') {
    return next();
  }
  // CSRF is a browser/cookie problem. If a client provides an explicit Authorization
  // header (mobile app / token auth), skip CSRF to avoid breaking non-browser clients.
  if (req.headers.authorization) {
    return next();
  }
  return doubleCsrfProtection(req, res, next);
});

// Compute Savings Plan routes - state-changing endpoints require CSRF unless
// the caller already provides an Authorization header (mobile/server-to-server),
// the route is public config, or it's the Shroud webhook ingress.
app.use('/api/compute-savings', (req, res, next) => {
  if (req.method === 'GET') {
    return next();
  }
  if (req.path.startsWith('/webhooks/')) {
    return next();
  }
  if (req.path === '/config') {
    return next();
  }
  if (req.headers.authorization) {
    return next();
  }
  return doubleCsrfProtection(req, res, next);
});

// Serve static files from the frontend build
const frontendPath = path.join(__dirname, '..', 'dist');
app.use(express.static(frontendPath));

// Root route handler for status domain
app.get('/', (req, res) => {
  setAgentDiscoveryLinkHeaders(res);
  const host = req.get('host');
  if (host && host.includes('status.')) {
    // Redirect to main site status page
    res.redirect('https://heir.es/status');
  } else {
    // Always serve the frontend index.html for the root route
    const indexPath = path.join(frontendPath, 'index.html');
    res.sendFile(indexPath);
  }
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/rewards', rewardsRoutes);
app.use('/api/squad', squadSubscriptionRoutes);
app.use('/api/vip-waitlist', vipWaitlistRoutes);
app.use('/api/early-admin', earlyAdminRoutes);
app.use('/api/oracle', oracleRoutes); // Legacy oracle signing service
app.use('/api/oracle/email', oracleEmailRoutes); // Email-based inheritance verification
app.use('/api/chat', chatRoutes);
app.use('/api/elysium', elysiumRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/authenticator', authenticatorRoutes);
app.use('/api/verification', multiVerificationRoutes);
app.use('/api/user', userRoutes);
app.use('/api/contracts', contractsRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/stripe-setup', stripeSetupRoutes);
app.use('/api/stripe-filings', stripeFilingsRoutes);
app.use('/mcp', mcpRoutes);
app.use('/api/dataroom', dataroomRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/relayer', relayerRoutes);
app.use('/api/telegram', telegramRoutes);
app.use('/api/ton', tonContractsRoutes);
app.use('/api/solana', solanaContractsRoutes);
app.use('/api/errors', errorsRoutes);
app.use('/api/jurisdictions', jurisdictionsRoutes);
app.use('/api/legal', legalRoutes);
app.use('/api/webhooks', webhooksRoutes);
app.use('/api/gov', doubleCsrfProtection, govRoutes);
app.use('/api/midnight', midnightRoutes); // Midnight privacy layer routes
app.use('/api/social', socialRoutes); // Social profiles and connections
app.use('/api/messages', messagesRoutes); // Direct messaging
app.use('/api/forums', forumsRoutes); // Community forums
app.use('/api/advisors', advisorsRoutes); // Professional advisor network
app.use('/api/actuarial', actuarialRoutes); // MORBID Actuarial AI integration
app.use('/api/vip', vipRoutes); // VIP Professional certification and copilot
app.use('/api/professional', professionalRoutes); // Professional dashboard and services
app.use('/api/files', fileUploadRoutes); // File upload and management
app.use('/api/spaceid', spaceIdRoutes); // SPACE ID domain integration
app.use('/api', spaceIdRoutes); // Trust namespace routes (/api/trusts/:address/namespace)
app.use('/api/filings', filingsRoutes); // Government filing system (LegalZoom-grade)
app.use('/api/memoir', memoirRoutes);
app.use('/api/memoir/credits', memoirCreditsRoutes);
app.use('/api/memoir-book', memoirBookRoutes);
app.use('/api/memoir/family-tree', familyTreeRoutes);
app.use('/api/memoir/recipes', recipeRoutes);
app.use('/api/memoir/invitations', invitationRoutes);
app.use('/api/memoir/time-capsules', timeCapsuleRoutes);
app.use('/api/swarm/credits', swarmCreditsRoutes); // Wealth Advisor Swarm credit system
app.use('/api/morbi', chatLimiter, morbiRoutes);
app.use('/api/swarm/inbound', swarmInboundRoutes); // Inbound email/lead processing for swarm sales
app.use('/api/swarm/builder', swarmBuilderRoutes); // Swarm Builder for custom configurations
app.use('/api/swarm', swarmRoutes); // Wealth Advisor Swarm agents and sessions
app.use('/api/defai', defaiBridgeRoutes); // DeFAI Platform integration (Solana + Base)
app.use('/api/staking', stakingRoutes); // Staking, vesting, and distribution management
app.use('/api/defai-migration', defaiMigrationRoutes); // DEFAI Points Migration from check.defai.gg
app.use('/api/sdk', sdkRoutes); // Element SDK status and metrics
app.use('/api/recovery', recoveryRoutes); // Asset Recovery Center
app.use('/api', agentsRoutes); // AI Agent Management
app.use('/api/identity', identityRoutes); // Decentralized Identity (SBT, ZK, cross-chain)
app.use('/api/governance', governanceRoutes); // DAO Governance for Estates
app.use('/api/compliance', complianceRoutes); // AI-Powered Legal Compliance
app.use('/api/autonomous', autonomousRoutes); // Autonomous Estate Management
app.use('/api/crosschain', crosschainRoutes); // Cross-Chain Interoperability
app.use('/api/predictive', predictiveRoutes); // Predictive Estate Planning
app.use('/api/analytics', analyticsRoutes); // Advanced Analytics Dashboard
app.use('/api/compute-savings', computeSavingsRoutes); // Compute Savings Plans (Sovereign AI compute reserves)

// BYOA Routes - Bring Your Own Agent via MCP
import byoaRoutes from './routes/byoa.js';
app.use('/api/byoa', byoaRoutes); // Custom agent management routes
app.use('/api/kyc', kycRoutes); // KYC verification routes
app.use('/api/2fa', twoFactorRoutes); // Two-factor authentication routes

// Plugin marketplace and integrations moved to separate microservice (integrations-service/)
app.use('/', founderTrustsRoutes); // Founder Trust Routes

// ============================================
// API v1 Routes (Headless API with API Key Auth)
// ============================================

// API Key Management (requires user auth, not API key)
app.use('/api/v1/api-keys', apiKeysRoutes);
app.use('/api/v1/usage', usageRoutes);

// Deprecation warning middleware for legacy /api/* routes
const deprecationWarning = (req, res, next) => {
  res.set('X-API-Deprecation', 'The /api/* endpoints are deprecated. Please migrate to /api/v1/* with API key authentication.');
  res.set('X-API-Sunset', '2026-07-01'); // 6-month deprecation window
  next();
};

// Apply deprecation warning to legacy routes (except v1)
app.use('/api', (req, res, next) => {
  if (!req.path.startsWith('/v1')) {
    deprecationWarning(req, res, next);
  } else {
    next();
  }
});

// Create v1 router with API key authentication
const v1Router = express.Router();

// V1 routes with API key authentication (optional for most, required for sensitive ops)
// These mirror the legacy routes but with API key support

// Public tier endpoints (read-only)
v1Router.use('/contracts', hybridAuth({ scopes: ['contracts', 'contracts:read'] }), contractsRoutes);
v1Router.use('/jurisdictions', hybridAuth({ requireAuth: false }), jurisdictionsRoutes);
v1Router.use('/legal', hybridAuth({ scopes: ['legal', 'legal:read'] }), legalRoutes);

// Partner tier endpoints  
v1Router.use('/auth', authRoutes); // Auth doesn't need API key (bootstrap)
v1Router.use('/user', hybridAuth({ scopes: ['users', 'users:read'] }), userRoutes);
v1Router.use('/vaults', hybridAuth({ scopes: ['vaults', 'vaults:read'] }), userRoutes); // Alias for vault operations
v1Router.use('/payments', hybridAuth({ scopes: ['payments', 'payments:read'] }), paymentRoutes);
v1Router.use('/notifications', hybridAuth({ scopes: ['users'] }), notificationRoutes);
v1Router.use('/verification', hybridAuth({ scopes: ['users'] }), multiVerificationRoutes);
v1Router.use('/advisors', hybridAuth({ scopes: ['advisors', 'advisors:read'] }), advisorsRoutes);
v1Router.use('/chat', hybridAuth({ scopes: ['chat'] }), chatRoutes);

// Internal tier endpoints
v1Router.use('/oracle', apiKeyAuth({ scopes: ['all'] }), oracleRoutes);
v1Router.use('/relayer', apiKeyAuth({ scopes: ['all'] }), relayerRoutes);
v1Router.use('/gov', apiKeyAuth({ scopes: ['all'] }), govRoutes);
v1Router.use('/actuarial', hybridAuth({ scopes: ['all'] }), actuarialRoutes);
v1Router.use('/vip', hybridAuth({ scopes: ['advisors', 'vip'] }), vipRoutes);

// Blockchain-specific routes
v1Router.use('/ton', hybridAuth({ scopes: ['contracts'] }), tonContractsRoutes);
v1Router.use('/solana', hybridAuth({ scopes: ['contracts'] }), solanaContractsRoutes);
v1Router.use('/midnight', hybridAuth({ scopes: ['contracts'] }), midnightRoutes);

// Social/community features
v1Router.use('/social', hybridAuth({ scopes: ['users'] }), socialRoutes);
v1Router.use('/messages', hybridAuth({ scopes: ['users'] }), messagesRoutes);
v1Router.use('/forums', hybridAuth({ scopes: ['users:read'] }), forumsRoutes);

// Utility routes
v1Router.use('/elysium', hybridAuth({ requireAuth: false }), elysiumRoutes);
v1Router.use('/dataroom', hybridAuth({ scopes: ['vaults'] }), dataroomRoutes);
v1Router.use('/spaceid', hybridAuth({ scopes: ['contracts'] }), spaceIdRoutes); // SPACE ID integration
v1Router.use('/media', hybridAuth({ scopes: ['users'] }), mediaRoutes);
v1Router.use('/telegram', telegramRoutes); // Webhook routes, separate auth
v1Router.use('/webhooks', webhooksRoutes); // External webhook handlers
v1Router.use('/errors', errorsRoutes);

// Plugin marketplace and integrations moved to separate microservice (integrations-service/)

// Developer Portal API routes (billing, usage analytics)
v1Router.use('/billing', hybridAuth({ scopes: ['users'] }), billingRoutes);
v1Router.use('/usage', hybridAuth({ scopes: ['users'] }), usageRoutes);

// Mount audit routes
v1Router.use('/audit-logs', hybridAuth({ scopes: ['users:read'] }), auditRoutes);

// Mount v1 router
app.use('/api/v1', v1Router);

// Setup OpenAPI documentation
setupOpenApiDocs(app);

// Developer Portal (API key management, usage analytics)
app.use('/api/developers', developerPortalRoutes);

// Embeddable Wizard (for partner/internal tier customers)
app.use('/api/embed', embedRoutes);

// Health check
app.get('/health', async (req, res) => {
  const health = { 
    status: 'ok',
    timestamp: new Date().toISOString(),
    node: process.version
  };
  
  // Check Solana build tools if detailed check requested
  if (req.query.detailed === 'true') {
    try {
      const { exec } = await import('child_process');
      const { promisify } = await import('util');
      const execAsync = promisify(exec);
      
      const [rust, solana, anchor] = await Promise.allSettled([
        execAsync('rustc --version'),
        execAsync('solana --version'),
        execAsync('anchor --version')
      ]);
      
      health.buildTools = {
        rust: rust.status === 'fulfilled' ? rust.value.stdout.trim() : null,
        solana: solana.status === 'fulfilled' ? solana.value.stdout.trim() : null,
        anchor: anchor.status === 'fulfilled' ? anchor.value.stdout.trim() : null
      };
    } catch (err) {
      health.buildTools = { error: err.message };
    }
  }
  
  res.json(health);
});

// Catch-all handler for client-side routing (must be after all API routes)
app.get('*', (req, res) => {
  // Only serve frontend for non-API requests
  if (!req.path.startsWith('/api/')) {
    res.sendFile(path.join(frontendPath, 'index.html'));
  } else {
    // Let the 404 handler deal with unknown API routes
    res.status(404).json({ error: 'API endpoint not found' });
  }
});

// CSRF error handler
app.use(csrfErrorHandler);

// Catch-all route for React Router - MUST be before error handler
app.get('*', (req, res) => {
  // Don't catch API routes
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Route ${req.method} ${req.path} not found`
      },
      meta: {
        requestId: req.id || 'unknown',
        timestamp: new Date().toISOString()
      }
    });
  }
  
  // Serve the React app for all other routes
  const indexPath = path.join(frontendPath, 'index.html');
  res.sendFile(indexPath);
});

// Global error handler - ensures all errors return JSON, not HTML
// This is CRITICAL for iOS Safari which shows "Load failed" when receiving HTML error pages
app.use(globalErrorHandler);

// 404 handler for undefined routes
app.use(notFoundHandler);

let server = null;

function initializeRuntimeServer() {
  if (server || isTestEnv) {
    return server;
  }

  server = createServer(app);
  setupGracefulShutdown(server);
  vaultStatusWS.setupWebSocketServer(server);
  swarmActivityWs.setupWebSocketServer(server);

  return server;
}

// Async server initialization
async function startServer() {
  if (isTestEnv) {
    return null;
  }

  const runtimeServer = initializeRuntimeServer();
  const shouldStartHealthMonitor =
    process.env.ENABLE_HEALTH_MONITOR === 'true' ||
    (process.env.NODE_ENV === 'production' && process.env.ENABLE_HEALTH_MONITOR !== 'false');

  // Start weekly billing scheduler
  weeklyScheduler.start();
  // Start time capsule scheduler
  timeCapsuleScheduler.start();
  // Start engagement reminder job (referral program reminders for inactive users)
  engagementReminderJob.start();
  // Start notification scheduler for check-in reminders
  notificationScheduler.start();
  // Start memoir book draft reminder scheduler
  memoirBookReminderService.start();
  // Start squad daily item drop service
  squadDailyItemDropService.start();
  // Start compute savings plan reconciler (chain & Shroud usage drift)
  computeSavingsReconciler.start();
  
  // Start automated sales sequence processor (runs every 15 minutes)
  if (process.env.SALES_AUTOMATION_ENABLED === 'true') {
    setInterval(async () => {
      try {
        const result = await processSequences();
        if (result.processed > 0) {
          logger.info('Processed sales sequences', { processed: result.processed });
        }
      } catch (err) {
        logger.error('Sales sequence processor error', { error: err.message });
      }
    }, 15 * 60 * 1000); // Every 15 minutes
    logger.startup('Sales automation sequence processor enabled');
  }

  // Bind to 0.0.0.0 explicitly so the listener is reachable over IPv4 on every
  // base image. Without this, Node 17+ defaults to the IPv6 wildcard (`::`),
  // which on slim Debian images (`net.ipv6.bindv6only=1`) only accepts IPv6
  // traffic and silently drops the IPv4 traffic Railway's proxy routes in.
  // Per Railway docs: https://docs.railway.app/guides/fixing-common-errors
  runtimeServer.listen(PORT, '0.0.0.0', () => {
    logger.startup(`Server running on 0.0.0.0:${PORT}`);
    logger.startup(`WebSocket server enabled for real-time updates`);
    logger.startup(`Health check: http://localhost:${PORT}/api/health`);
    logger.startup(`Readiness probe: http://localhost:${PORT}/api/health/ready`);

    if (shouldStartHealthMonitor) {
      healthMonitor.init()
        .then(() => {
          logger.startup('Health monitor enabled');
        })
        .catch((error) => {
          logger.error('Failed to initialize health monitor', {
            error: error.message
          });
        });
    }
  });

  return runtimeServer;
}

// Start the server
if (!isTestEnv) {
  startServer().catch((error) => {
    logger.error('Failed to start server', error);
    process.exit(1);
  });
}

export default app;

