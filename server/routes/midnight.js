/**
 * Midnight API Routes
 * 
 * API endpoints for Midnight Network operations via the bouncer service.
 * All routes require authentication - users don't interact with Midnight directly.
 */

import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { 
  getMidnightBouncer, 
  getMidnightHealth, 
  isMidnightEnabled 
} from '../services/midnightBouncer.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('MidnightRoutes');
const router = express.Router();

/**
 * Middleware to check if Midnight is enabled
 */
function requireMidnight(req, res, next) {
  if (!isMidnightEnabled()) {
    return res.status(503).json({ 
      success: false, 
      error: 'Midnight integration is not enabled',
      code: 'MIDNIGHT_DISABLED'
    });
  }
  
  const bouncer = getMidnightBouncer();
  if (!bouncer) {
    return res.status(503).json({ 
      success: false, 
      error: 'Midnight bouncer service unavailable',
      code: 'BOUNCER_UNAVAILABLE'
    });
  }
  
  req.midnightBouncer = bouncer;
  next();
}

// ============================================
// HEALTH & STATUS
// ============================================

/**
 * GET /api/midnight/health
 * Get Midnight integration health status (no auth required)
 */
router.get('/health', async (req, res) => {
  try {
    const health = await getMidnightHealth();
    res.json({
      success: true,
      midnight: health,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Health check failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Health check failed',
      details: error.message 
    });
  }
});

/**
 * GET /api/midnight/status
 * Get detailed Midnight status (requires auth)
 */
router.get('/status', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const bouncer = req.midnightBouncer;
    await bouncer.ensureInitialized();
    
    const health = await bouncer.getHealth();
    
    res.json({
      success: true,
      status: 'operational',
      health,
      features: {
        vaultStorage: true,
        zkProofs: true,
        proofOfLife: true,
        selectiveDisclosure: true
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Status check failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Status check failed',
      details: error.message 
    });
  }
});

// ============================================
// VAULT OPERATIONS
// ============================================

/**
 * POST /api/midnight/vault/store
 * Store vault data in Midnight shielded state
 * 
 * Body: { vaultId, vaultData }
 */
router.post('/vault/store', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { vaultId, vaultData } = req.body;
    const userStableId = req.user.stableId;

    if (!vaultId || !vaultData) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: vaultId, vaultData' 
      });
    }

    if (!userStableId) {
      return res.status(400).json({ 
        success: false, 
        error: 'User stableId not found' 
      });
    }

    const bouncer = req.midnightBouncer;
    const result = await bouncer.storeVault(userStableId, vaultId, vaultData);

    res.json({
      success: true,
      ...result,
      message: 'Vault stored in Midnight shielded state'
    });

  } catch (error) {
    logger.error('Store vault failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Failed to store vault in Midnight',
      details: error.message 
    });
  }
});

/**
 * POST /api/midnight/vault/retrieve
 * Retrieve vault data from Midnight shielded state
 * 
 * Body: { vaultId }
 */
router.post('/vault/retrieve', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { vaultId } = req.body;
    const userStableId = req.user.stableId;

    if (!vaultId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: vaultId' 
      });
    }

    const bouncer = req.midnightBouncer;
    const result = await bouncer.retrieveVault(userStableId, vaultId);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    logger.error('Retrieve vault failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Failed to retrieve vault from Midnight',
      details: error.message 
    });
  }
});

/**
 * POST /api/midnight/vault/exists
 * Check if vault exists in Midnight
 * 
 * Body: { vaultId }
 */
router.post('/vault/exists', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { vaultId } = req.body;
    const userStableId = req.user.stableId;

    if (!vaultId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: vaultId' 
      });
    }

    const bouncer = req.midnightBouncer;
    const exists = await bouncer.vaultExists(userStableId, vaultId);

    res.json({
      success: true,
      exists,
      vaultId
    });

  } catch (error) {
    logger.error('Vault exists check failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Failed to check vault existence',
      details: error.message 
    });
  }
});

// ============================================
// ZK PROOF GENERATION
// ============================================

/**
 * POST /api/midnight/proof/beneficiary
 * Generate ZK proof that address is a beneficiary
 * 
 * Body: { vaultId, claimantAddress }
 */
router.post('/proof/beneficiary', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { vaultId, claimantAddress } = req.body;

    if (!vaultId || !claimantAddress) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: vaultId, claimantAddress' 
      });
    }

    const bouncer = req.midnightBouncer;
    const proof = await bouncer.generateBeneficiaryProof(vaultId, claimantAddress);

    res.json({
      success: true,
      ...proof,
      message: 'Beneficiary proof generated'
    });

  } catch (error) {
    logger.error('Beneficiary proof generation failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate beneficiary proof',
      details: error.message 
    });
  }
});

/**
 * POST /api/midnight/proof/share-range
 * Generate ZK proof that beneficiary share is within a range
 * 
 * Body: { vaultId, claimantAddress, minShare, maxShare }
 */
router.post('/proof/share-range', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { vaultId, claimantAddress, minShare, maxShare } = req.body;

    if (!vaultId || !claimantAddress || minShare === undefined || maxShare === undefined) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: vaultId, claimantAddress, minShare, maxShare' 
      });
    }

    if (minShare < 0 || maxShare > 10000 || minShare > maxShare) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid share range. Must be 0-10000 basis points with min <= max' 
      });
    }

    const bouncer = req.midnightBouncer;
    const proof = await bouncer.generateShareRangeProof(vaultId, claimantAddress, minShare, maxShare);

    res.json({
      success: true,
      ...proof,
      message: 'Share range proof generated'
    });

  } catch (error) {
    logger.error('Share range proof generation failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate share range proof',
      details: error.message 
    });
  }
});

// ============================================
// PROOF OF LIFE
// ============================================

/**
 * POST /api/midnight/pol/record
 * Record proof-of-life in Midnight shielded state
 * 
 * Body: { vaultId }
 */
router.post('/pol/record', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { vaultId } = req.body;
    const userStableId = req.user.stableId;

    if (!vaultId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: vaultId' 
      });
    }

    const bouncer = req.midnightBouncer;
    const result = await bouncer.recordProofOfLife(vaultId, userStableId);

    res.json({
      success: true,
      ...result,
      message: 'Proof-of-life recorded in Midnight'
    });

  } catch (error) {
    logger.error('Record proof-of-life failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Failed to record proof-of-life',
      details: error.message 
    });
  }
});

/**
 * POST /api/midnight/pol/check
 * Check if proof-of-life has expired
 * 
 * Body: { vaultId, lockupPeriod }
 */
router.post('/pol/check', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { vaultId, lockupPeriod } = req.body;

    if (!vaultId || !lockupPeriod) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: vaultId, lockupPeriod' 
      });
    }

    const bouncer = req.midnightBouncer;
    const result = await bouncer.checkProofOfLifeExpired(vaultId, lockupPeriod);

    res.json({
      success: true,
      ...result,
      vaultId,
      lockupPeriod
    });

  } catch (error) {
    logger.error('Check proof-of-life expiration failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Failed to check proof-of-life expiration',
      details: error.message 
    });
  }
});

// ============================================
// SELECTIVE DISCLOSURE (KYC)
// ============================================

/**
 * POST /api/midnight/kyc/prove
 * Generate selective disclosure proof for KYC
 * 
 * Body: { claim } - e.g., 'age_over_18', 'jurisdiction_us', 'accredited_investor'
 */
router.post('/kyc/prove', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { claim } = req.body;
    const userStableId = req.user.stableId;

    if (!claim) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: claim' 
      });
    }

    // Validate claim type
    const validClaims = [
      'age_over_18',
      'age_over_21',
      'jurisdiction_us',
      'jurisdiction_eu',
      'accredited_investor',
      'kyc_verified',
      'identity_verified'
    ];

    if (!validClaims.includes(claim)) {
      return res.status(400).json({ 
        success: false, 
        error: `Invalid claim. Must be one of: ${validClaims.join(', ')}` 
      });
    }

    const bouncer = req.midnightBouncer;
    const proof = await bouncer.generateSelectiveDisclosureProof(userStableId, claim);

    res.json({
      success: true,
      ...proof,
      message: `Selective disclosure proof generated for claim: ${claim}`
    });

  } catch (error) {
    logger.error('Selective disclosure proof generation failed', { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Failed to generate selective disclosure proof',
      details: error.message 
    });
  }
});

// ============================================
// MIGRATION ENDPOINTS (Admin only)
// ============================================

import { 
  getMigrationStatus, 
  migrateUserVaults, 
  migrateAllVaults,
  verifyMigration as verifyVaultMigration,
  generateMigrationReport 
} from '../services/vaultMigration.js';

/**
 * GET /api/midnight/migration/status
 * Get current migration status
 */
router.get('/migration/status', verifyAuth, (req, res) => {
  try {
    const status = getMigrationStatus();
    res.json({ success: true, ...status });
  } catch (error) {
    logger.error('Failed to get migration status', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/midnight/migration/report
 * Generate migration report
 */
router.get('/migration/report', verifyAuth, async (req, res) => {
  try {
    const report = await generateMigrationReport();
    res.json({ success: true, report });
  } catch (error) {
    logger.error('Failed to generate migration report', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/midnight/migration/user
 * Migrate vaults for a specific user
 */
router.post('/migration/user', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: userId' 
      });
    }

    const result = await migrateUserVaults(userId);
    res.json({ success: true, ...result });

  } catch (error) {
    logger.error('User vault migration failed', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/midnight/migration/all
 * Migrate all vaults (admin operation)
 * NOTE: This is a long-running operation, should be called with caution
 */
router.post('/migration/all', verifyAuth, requireMidnight, async (req, res) => {
  try {
    const { batchSize = 10, dryRun = false } = req.body;
    
    // Start migration
    const result = await migrateAllVaults({ batchSize, dryRun });
    res.json({ success: true, ...result });

  } catch (error) {
    logger.error('Full vault migration failed', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/midnight/migration/verify
 * Verify a specific vault migration
 */
router.post('/migration/verify', verifyAuth, async (req, res) => {
  try {
    const userStableId = req.user.stableId;
    const { vaultId } = req.body;
    
    if (!vaultId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: vaultId' 
      });
    }

    const result = await verifyVaultMigration(userStableId, vaultId);
    res.json({ success: true, ...result });

  } catch (error) {
    logger.error('Migration verification failed', { error: error.message });
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;

