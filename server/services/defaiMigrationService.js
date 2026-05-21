import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { createHash, randomBytes } from 'crypto';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import WaitlistEntry from '../models/WaitlistEntry.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// IPFS Configuration for DEFAI snapshots
const IPFS_CONFIG = {
  may20SnapshotHash: 'bafkreiffmttvxhwy5wkqnmhmcihssz4wjs7xgrqekjqtbexcyu5jef66ci',
  march31SnapshotHash: 'bafkreia3chs6qfhqaw3q2quzlior6gdk7qgn4wj4miqnedylpnhyyekfne',
  metadataHash: 'bafkreifghwsydm5xp3rnjuuyrrssv3wyy5mhdia72ot3ibs5yfyk2o35zi',
  gatewayUrl: 'https://gateway.pinata.cloud/ipfs/',
  uploadedAt: '2026-02-05T16:15:18.043Z'
};

// State management
const state = {
  march31Holders: new Map(),
  may20Holders: new Map(),
  dataLoaded: false,
  nonceStore: new Map() // In production, use Redis
};

// Configuration
const CONFIG = {
  MAX_WALLETS_PER_USER: 5,
  NONCE_EXPIRY_MS: 10 * 60 * 1000, // 10 minutes
  POINTS_MULTIPLIER: 1, // 1:1 ratio (quantity = points)
  MIN_SOLANA_ADDRESS_LENGTH: 32,
  MAX_SOLANA_ADDRESS_LENGTH: 44,
  // Claiming Config
  MIGRATION_START_DATE: '2026-02-01T00:00:00Z',
  POINTS_TO_TOKEN_RATE: 0.01,
  VESTING: {
    IMMEDIATE_UNLOCK: 0.25,
    CLIFF_MONTHS: 3,
    VESTING_MONTHS: 12
  },
  MIGRATION_TIERS: {
    BRONZE: { min: 0, max: 999, multiplier: 1.0 },
    SILVER: { min: 1000, max: 4999, multiplier: 1.1 },
    GOLD: { min: 5000, max: 9999, multiplier: 1.25 },
    PLATINUM: { min: 10000, max: 24999, multiplier: 1.5 },
    DIAMOND: { min: 25000, max: 49999, multiplier: 1.75 },
    MASTER: { min: 50000, max: 99999, multiplier: 2.0 },
    GRANDMASTER: { min: 100000, max: 499999, multiplier: 2.5 },
    LEGEND: { min: 500000, max: Infinity, multiplier: 3.0 },
  }
};

/**
 * Calculate user tier based on points
 */
function getUserTier(points) {
  for (const [tierName, tierConfig] of Object.entries(CONFIG.MIGRATION_TIERS)) {
    if (points >= tierConfig.min && points <= tierConfig.max) {
      return { name: tierName, ...tierConfig };
    }
  }
  return { name: 'BRONZE', ...CONFIG.MIGRATION_TIERS.BRONZE };
}

/**
 * Calculate token allocation
 */
function calculateTokenAllocation(points) {
  const baseTokens = points * CONFIG.POINTS_TO_TOKEN_RATE;
  const tier = getUserTier(points);
  return baseTokens * tier.multiplier;
}

/**
 * Calculate vested amount
 */
function calculateVestedAmount(totalAllocation) {
  const now = Date.now();
  const start = new Date(CONFIG.MIGRATION_START_DATE).getTime();
  const elapsedMonths = (now - start) / (1000 * 60 * 60 * 24 * 30);
  
  // Immediate unlock
  const immediateAmount = totalAllocation * CONFIG.VESTING.IMMEDIATE_UNLOCK;
  
  // Still in cliff period? (Cliff affects the *rest*, immediate is immediate)
  // Actually usually immediate is immediate, then cliff for the rest.
  // The frontend logic:
  // if (elapsedMonths < CLIFF) return immediateAmount;
  // else return immediate + vested_schedule
  
  if (elapsedMonths < CONFIG.VESTING.CLIFF_MONTHS) {
    return immediateAmount;
  }
  
  // Calculate vested amount after cliff
  const vestingProgress = Math.min(
    (elapsedMonths - CONFIG.VESTING.CLIFF_MONTHS) / CONFIG.VESTING.VESTING_MONTHS,
    1
  );
  
  const vestedFromSchedule = (totalAllocation - immediateAmount) * vestingProgress;
  
  return immediateAmount + vestedFromSchedule;
}

/**
 * Load holder snapshots from JSON files into memory
 */
const loadSnapshot = (filename, targetMap) => {
  try {
    const data = JSON.parse(readFileSync(join(__dirname, '../data/defai', filename), 'utf-8'));
    if (!Array.isArray(data)) {
      console.warn(`[DEFAI Migration] ${filename} is not an array, skipping`);
      return 0;
    }
    data
      .filter(holder => holder.account && !holder._comment)
      .forEach(holder => targetMap.set(holder.account, {
        quantity: Number(holder.quantity) || 0,
        tokenAccount: holder.tokenAccount || null
      }));
    return targetMap.size;
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.warn(`[DEFAI Migration] ${filename} not found, skipping`);
      return 0;
    }
    throw error;
  }
};

export function loadSnapshots() {
  if (state.dataLoaded) return;
  
  const [march31Count, may20Count] = [
    loadSnapshot('march31-holders.json', state.march31Holders),
    loadSnapshot('may20-holders.json', state.may20Holders)
  ];
  
  state.dataLoaded = true;
  console.log(`[DEFAI Migration] Loaded ${march31Count} March 31 holders and ${may20Count} May 20 holders`);
  
  if (march31Count === 0 && may20Count === 0) {
    console.warn('[DEFAI Migration] No holder data loaded - migration will not work until data files are populated');
  }
}

/**
 * Validate Solana wallet address format
 */
export const isValidSolanaAddress = (address) => {
  if (!address || typeof address !== 'string' || 
      address.length < CONFIG.MIN_SOLANA_ADDRESS_LENGTH || 
      address.length > CONFIG.MAX_SOLANA_ADDRESS_LENGTH) {
    return false;
  }
  
  try {
    return bs58.decode(address).length === 32;
  } catch {
    return false;
  }
};

/**
 * Check if a wallet is in the holder snapshots
 * Returns holder data from both snapshots if found
 * NOTE: Solana addresses are base58 and case-sensitive, so we preserve original case
 */
export function checkEligibility(walletAddress) {
  if (!state.dataLoaded) loadSnapshots();
  
  const address = walletAddress.trim();
  const march31Data = state.march31Holders.get(address) || null;
  const may20Data = state.may20Holders.get(address) || null;
  
  const eligible = !!(march31Data || may20Data);
  const potentialPoints = eligible ? calculatePoints(march31Data, may20Data) : 0;
  
  return { eligible, march31Data, may20Data, potentialPoints };
}

export const calculatePoints = (march31Data, may20Data) => 
  Math.floor((march31Data?.quantity || 0) + (may20Data?.quantity || 0)) * CONFIG.POINTS_MULTIPLIER;

/**
 * Generate a nonce and message for wallet signing
 * Stores nonce server-side to prevent replay attacks
 */
export function generateSigningMessage(walletAddress, userId) {
  const nonce = randomBytes(16).toString('hex');
  const timestamp = Date.now();
  const message = `Sign this message to link your Solana wallet to heir.es

Wallet: ${walletAddress}
Account: ${userId}
Timestamp: ${timestamp}
Nonce: ${nonce}

This signature proves you own this wallet and authorizes linking it to your heir.es account for DEFAI points migration.`;
  
  state.nonceStore.set(`${userId}:${walletAddress.toLowerCase()}`, { nonce, timestamp, message });
  cleanupExpiredNonces();
  
  return { message, nonce, timestamp };
}

/**
 * Validate that a nonce was generated by us and hasn't been used
 */
export function validateNonce(userId, walletAddress, message, timestamp) {
  const nonceKey = `${userId}:${walletAddress.toLowerCase()}`;
  const stored = state.nonceStore.get(nonceKey);
  
  if (!stored) return { valid: false, error: 'Invalid or expired signing message. Please generate a new one.' };
  if (stored.message !== message) return { valid: false, error: 'Message has been tampered with. Please generate a new one.' };
  if (stored.timestamp !== timestamp) return { valid: false, error: 'Invalid timestamp. Please generate a new signing message.' };
  
  if (Date.now() - stored.timestamp > CONFIG.NONCE_EXPIRY_MS) {
    state.nonceStore.delete(nonceKey);
    return { valid: false, error: 'Signing message has expired. Please generate a new one.' };
  }
  
  return { valid: true };
}

/**
 * Consume a nonce after successful use (prevents replay)
 */
export const consumeNonce = (userId, walletAddress) => 
  state.nonceStore.delete(`${userId}:${walletAddress.toLowerCase()}`);

/**
 * Clean up expired nonces from memory
 */
const cleanupExpiredNonces = () => {
  const now = Date.now();
  for (const [key, value] of state.nonceStore.entries()) {
    if (now - value.timestamp > CONFIG.NONCE_EXPIRY_MS) {
      state.nonceStore.delete(key);
    }
  }
};

/**
 * Verify a Solana Ed25519 signature
 */
export function verifySignature(message, signatureBase58, publicKeyBase58) {
  try {
    return nacl.sign.detached.verify(
      new TextEncoder().encode(message),
      bs58.decode(signatureBase58),
      bs58.decode(publicKeyBase58)
    );
  } catch (error) {
    console.error('[DEFAI Migration] Signature verification error:', error.message);
    return false;
  }
}

/**
 * Check if a wallet has already been claimed by any account
 */
export async function isWalletClaimed(walletAddress) {
  const existing = await WaitlistEntry.findOne({
    'defaiMigration.linkedWallets.address': walletAddress.toLowerCase()
  });
  return !!existing;
}

/**
 * Check if user has reached wallet limit
 */
export async function getUserWalletCount(userId) {
  const entry = await WaitlistEntry.findById(userId);
  if (!entry || !entry.defaiMigration?.linkedWallets) return 0;
  return entry.defaiMigration.linkedWallets.length;
}

/**
 * Link a wallet to a user account after signature verification
 */
export async function linkWallet(userId, walletAddress, signature, message, timestamp) {
  // Validate inputs
  if (!userId) {
    throw new Error('User ID is required');
  }
  if (!walletAddress || typeof walletAddress !== 'string') {
    throw new Error('Wallet address is required');
  }
  if (!signature || typeof signature !== 'string') {
    throw new Error('Signature is required');
  }
  if (!message || typeof message !== 'string') {
    throw new Error('Message is required');
  }
  if (typeof timestamp !== 'number' || timestamp <= 0) {
    throw new Error('Valid timestamp is required');
  }

  // Check wallet format
  if (!isValidSolanaAddress(walletAddress)) {
    throw new Error('Invalid Solana wallet address');
  }

  // Validate nonce was generated by us and hasn't expired
  const nonceValidation = validateNonce(userId, walletAddress, message, timestamp);
  if (!nonceValidation.valid) {
    throw new Error(nonceValidation.error);
  }

  // Check user wallet limit
  const currentCount = await getUserWalletCount(userId);
  if (currentCount >= CONFIG.MAX_WALLETS_PER_USER) {
    throw new Error(`Maximum of ${CONFIG.MAX_WALLETS_PER_USER} wallets can be linked per account`);
  }

  // Verify signature
  if (!verifySignature(message, signature, walletAddress)) {
    throw new Error('Invalid signature. Please try signing again.');
  }

  // Get holder data
  const eligibility = checkEligibility(walletAddress);
  if (!eligibility.eligible) {
    throw new Error('This wallet is not eligible for DEFAI migration');
  }

  // Create signature hash for audit
  const signatureHash = createHash('sha256').update(signature).digest('hex');

  // Prepare the wallet document to add
  const walletDoc = {
    address: walletAddress.toLowerCase(),
    linkedAt: new Date(),
    signatureHash,
    march31Data: eligibility.march31Data,
    may20Data: eligibility.may20Data,
    pointsAwarded: eligibility.potentialPoints
  };

  // Use findOneAndUpdate with $push for atomicity
  // The unique index on linkedWallets.address prevents duplicates even in race conditions
  try {
    const result = await WaitlistEntry.findOneAndUpdate(
      {
        _id: userId,
        'defaiMigration.linkedWallets.address': { $ne: walletAddress.toLowerCase() }
      },
      {
        $push: { 'defaiMigration.linkedWallets': walletDoc },
        $inc: { 'defaiMigration.totalMigrationPoints': eligibility.potentialPoints }
      },
      { new: true }
    );

    if (!result) {
      // Either user not found or wallet already linked to this user
      const entry = await WaitlistEntry.findById(userId);
      if (!entry) {
        throw new Error('User account not found');
      }
      // Check if this wallet is already linked
      const existingWallet = entry.defaiMigration?.linkedWallets?.find(
        w => w.address === walletAddress.toLowerCase()
      );
      if (existingWallet) {
        throw new Error('This wallet is already linked to your account');
      }
      throw new Error('This wallet has already been linked to another account');
    }

    const entry = result;

    // Consume the nonce to prevent replay attacks
    consumeNonce(userId, walletAddress);

    return {
      success: true,
      pointsAwarded: eligibility.potentialPoints,
      totalMigrationPoints: entry.defaiMigration.totalMigrationPoints,
      linkedWallet: {
        address: walletAddress.toLowerCase(),
        march31Data: eligibility.march31Data,
        may20Data: eligibility.may20Data,
        pointsAwarded: eligibility.potentialPoints
      }
    };
  } catch (err) {
    // Handle MongoDB duplicate key error (unique index on wallet address)
    if (err.code === 11000 || err.message?.includes('duplicate')) {
      throw new Error('This wallet has already been linked to another account');
    }
    throw err;
  }
}

/**
 * Get user's DEFAI migration status
 */
export async function getMigrationStatus(userId) {
  const entry = await WaitlistEntry.findById(userId);
  if (!entry) {
    return { linkedWallets: [], totalMigrationPoints: 0 };
  }

  return {
    linkedWallets: entry.defaiMigration?.linkedWallets || [],
    totalMigrationPoints: entry.defaiMigration?.totalMigrationPoints || 0,
    maxWallets: CONFIG.MAX_WALLETS_PER_USER,
    canLinkMore: (entry.defaiMigration?.linkedWallets?.length || 0) < CONFIG.MAX_WALLETS_PER_USER
  };
}

/**
 * Get DEFAI migration leaderboard
 * Uses aggregation to efficiently compute wallet count without fetching full arrays
 */
export async function getMigrationLeaderboard(limit = 50) {
  const leaders = await WaitlistEntry.aggregate([
    { $match: { 'defaiMigration.totalMigrationPoints': { $gt: 0 } } },
    { $project: {
      username: 1,
      totalMigrationPoints: '$defaiMigration.totalMigrationPoints',
      walletCount: { $size: { $ifNull: ['$defaiMigration.linkedWallets', []] } }
    }},
    { $sort: { totalMigrationPoints: -1 } },
    { $limit: limit }
  ]);

  return leaders.map((entry, index) => ({
    rank: index + 1,
    username: entry.username || 'Anonymous',
    totalMigrationPoints: entry.totalMigrationPoints || 0,
    walletCount: entry.walletCount || 0
  }));
}

/**
 * Process a claim request
 */
export async function processClaim(userId) {
  const entry = await WaitlistEntry.findById(userId);
  if (!entry) {
    throw new Error('User not found');
  }

  // Calculate total points (HEIR + Migration)
  const heirPoints = entry.points || 0;
  const migrationPoints = entry.defaiMigration?.totalMigrationPoints || 0;
  const totalPoints = heirPoints + migrationPoints;

  if (totalPoints <= 0) {
    throw new Error('No points available to claim');
  }

  // Calculate allocation
  const totalAllocation = calculateTokenAllocation(totalPoints);
  const vestedAmount = calculateVestedAmount(totalAllocation);
  
  // Check what's already claimed
  const alreadyClaimed = entry.defaiMigration?.claimedAmount || 0;
  const claimableNow = vestedAmount - alreadyClaimed;

  if (claimableNow <= 0) {
    throw new Error('No new tokens available to claim at this time (vesting in progress)');
  }

  // Record claim
  // In a real system, this would interact with a smart contract or queue a transaction.
  // Since we are simulating the "Claim" action on the backend for now (contracts not live/connected in this context),
  // we update the DB record.
  
  const txHash = '0x' + randomBytes(32).toString('hex'); // Simulated TX Hash

  const claimRecord = {
    amount: claimableNow,
    claimedAt: new Date(),
    txHash: txHash,
    status: 'completed'
  };

  await WaitlistEntry.findByIdAndUpdate(userId, {
    $inc: { 'defaiMigration.claimedAmount': claimableNow },
    $push: { 'defaiMigration.claims': claimRecord }
  });

  return {
    success: true,
    claimedAmount: claimableNow,
    totalClaimed: alreadyClaimed + claimableNow,
    txHash: txHash,
    remainingAllocation: totalAllocation - (alreadyClaimed + claimableNow)
  };
}

// Export config for external use
export { CONFIG, IPFS_CONFIG };
