/**
 * Vault Migration Service
 * 
 * Handles migration of existing MongoDB-stored encrypted vaults
 * to Midnight Network's shielded storage.
 * 
 * @author HEIR Protocol
 */

import { createLogger } from '../utils/logger.js';
import { getMidnightBouncer, isMidnightEnabled } from './midnightBouncer.js';
import User from '../models/User.js';
import crypto from 'crypto';

const logger = createLogger('VaultMigration');

/**
 * Migration status enum
 */
export const MigrationStatus = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  FAILED: 'failed',
  PARTIAL: 'partial',
  SKIPPED: 'skipped'
};

/**
 * Migration result structure
 */
class MigrationResult {
  constructor() {
    this.status = MigrationStatus.PENDING;
    this.migratedVaults = [];
    this.failedVaults = [];
    this.skippedVaults = [];
    this.startTime = null;
    this.endTime = null;
    this.errors = [];
  }
  
  toJSON() {
    return {
      status: this.status,
      migratedCount: this.migratedVaults.length,
      failedCount: this.failedVaults.length,
      skippedCount: this.skippedVaults.length,
      migratedVaults: this.migratedVaults,
      failedVaults: this.failedVaults,
      skippedVaults: this.skippedVaults,
      startTime: this.startTime,
      endTime: this.endTime,
      durationMs: this.endTime && this.startTime ? 
        this.endTime.getTime() - this.startTime.getTime() : null,
      errors: this.errors
    };
  }
}

/**
 * VaultMigrationService
 * 
 * Orchestrates the migration of vaults from MongoDB to Midnight.
 */
class VaultMigrationService {
  constructor() {
    this.isRunning = false;
    this.currentMigration = null;
  }
  
  /**
   * Check if Midnight is ready for migration
   */
  isReady() {
    return isMidnightEnabled();
  }
  
  /**
   * Get migration status
   */
  getStatus() {
    return {
      ready: this.isReady(),
      running: this.isRunning,
      currentMigration: this.currentMigration?.toJSON() || null
    };
  }
  
  /**
   * Migrate a single vault to Midnight
   * 
   * @param {string} userStableId - User's stable identifier
   * @param {Object} vault - Vault data from MongoDB
   * @returns {Object} Migration result for this vault
   */
  async migrateVault(userStableId, vault) {
    const bouncer = getMidnightBouncer();
    if (!bouncer) {
      throw new Error('Midnight bouncer not available');
    }
    
    const vaultId = vault.id;
    logger.info(`Migrating vault ${vaultId} for user ${userStableId.substring(0, 8)}...`);
    
    try {
      // Check if vault already exists in Midnight
      const exists = await bouncer.vaultExists(userStableId, vaultId);
      if (exists) {
        logger.info(`Vault ${vaultId} already exists in Midnight, skipping`);
        return {
          status: 'skipped',
          reason: 'already_exists',
          vaultId
        };
      }
      
      // Parse the encrypted vault data
      // Note: We're storing the encrypted blob, not decrypting it
      // The client-side encryption is preserved
      const vaultData = {
        encryptedData: vault.data,
        iv: vault.iv,
        salt: vault.salt,
        metadata: vault.metadata || {},
        name: vault.name,
        lastUpdated: vault.lastUpdated
      };
      
      // Store in Midnight shielded state
      const result = await bouncer.storeVault(userStableId, vaultId, vaultData);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to store vault in Midnight');
      }
      
      logger.info(`Vault ${vaultId} migrated successfully, commitment: ${result.commitment.substring(0, 16)}...`);
      
      return {
        status: 'migrated',
        vaultId,
        commitment: result.commitment,
        timestamp: result.timestamp
      };
      
    } catch (error) {
      logger.error(`Failed to migrate vault ${vaultId}: ${error.message}`);
      return {
        status: 'failed',
        vaultId,
        error: error.message
      };
    }
  }
  
  /**
   * Migrate all vaults for a single user
   * 
   * @param {string} userId - MongoDB user ID
   * @returns {Object} Migration result for this user
   */
  async migrateUserVaults(userId) {
    const bouncer = getMidnightBouncer();
    if (!bouncer) {
      throw new Error('Midnight bouncer not available');
    }
    
    try {
      // Find user
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      if (!user.vaults || user.vaults.length === 0) {
        return {
          userId,
          status: 'skipped',
          reason: 'no_vaults',
          vaultCount: 0
        };
      }
      
      const results = {
        userId,
        userStableId: user.stableId,
        status: 'completed',
        vaults: [],
        migrated: 0,
        failed: 0,
        skipped: 0
      };
      
      // Migrate each vault
      for (const vault of user.vaults) {
        const vaultResult = await this.migrateVault(user.stableId, vault);
        results.vaults.push(vaultResult);
        
        if (vaultResult.status === 'migrated') {
          results.migrated++;
        } else if (vaultResult.status === 'failed') {
          results.failed++;
        } else {
          results.skipped++;
        }
      }
      
      // Update overall status
      if (results.failed > 0 && results.migrated === 0) {
        results.status = 'failed';
      } else if (results.failed > 0) {
        results.status = 'partial';
      } else if (results.migrated === 0) {
        results.status = 'skipped';
      }
      
      return results;
      
    } catch (error) {
      logger.error(`Failed to migrate vaults for user ${userId}: ${error.message}`);
      return {
        userId,
        status: 'failed',
        error: error.message
      };
    }
  }
  
  /**
   * Migrate all vaults in the system
   * 
   * @param {Object} options - Migration options
   * @param {number} options.batchSize - Number of users to process per batch
   * @param {boolean} options.dryRun - If true, don't actually migrate
   * @returns {Object} Full migration result
   */
  async migrateAllVaults(options = {}) {
    const { batchSize = 10, dryRun = false } = options;
    
    if (this.isRunning) {
      throw new Error('Migration already in progress');
    }
    
    if (!this.isReady()) {
      throw new Error('Midnight not enabled');
    }
    
    this.isRunning = true;
    this.currentMigration = new MigrationResult();
    this.currentMigration.status = MigrationStatus.IN_PROGRESS;
    this.currentMigration.startTime = new Date();
    
    logger.info(`Starting full vault migration (batchSize=${batchSize}, dryRun=${dryRun})`);
    
    try {
      // Count total users with vaults
      const totalUsers = await User.countDocuments({ 'vaults.0': { $exists: true } });
      logger.info(`Found ${totalUsers} users with vaults to migrate`);
      
      let processed = 0;
      let skip = 0;
      
      while (skip < totalUsers) {
        // Fetch batch of users
        const users = await User.find({ 'vaults.0': { $exists: true } })
          .skip(skip)
          .limit(batchSize)
          .select('_id stableId vaults');
        
        if (users.length === 0) break;
        
        // Process each user in the batch
        for (const user of users) {
          try {
            if (dryRun) {
              logger.info(`[DRY RUN] Would migrate ${user.vaults.length} vaults for user ${user.stableId.substring(0, 8)}...`);
              this.currentMigration.skippedVaults.push({
                userId: user._id.toString(),
                vaultCount: user.vaults.length,
                reason: 'dry_run'
              });
            } else {
              const result = await this.migrateUserVaults(user._id.toString());
              
              if (result.status === 'completed' || result.status === 'partial') {
                this.currentMigration.migratedVaults.push({
                  userId: user._id.toString(),
                  migrated: result.migrated,
                  failed: result.failed
                });
              } else if (result.status === 'failed') {
                this.currentMigration.failedVaults.push({
                  userId: user._id.toString(),
                  error: result.error
                });
              } else {
                this.currentMigration.skippedVaults.push({
                  userId: user._id.toString(),
                  reason: result.reason
                });
              }
            }
          } catch (error) {
            logger.error(`Error processing user ${user._id}: ${error.message}`);
            this.currentMigration.errors.push({
              userId: user._id.toString(),
              error: error.message
            });
          }
          
          processed++;
        }
        
        skip += batchSize;
        logger.info(`Migration progress: ${processed}/${totalUsers} users processed`);
      }
      
      // Set final status
      this.currentMigration.status = this.currentMigration.failedVaults.length > 0 ?
        MigrationStatus.PARTIAL : MigrationStatus.COMPLETED;
      
    } catch (error) {
      logger.error(`Migration failed: ${error.message}`);
      this.currentMigration.status = MigrationStatus.FAILED;
      this.currentMigration.errors.push({
        global: true,
        error: error.message
      });
    } finally {
      this.currentMigration.endTime = new Date();
      this.isRunning = false;
      
      logger.info(`Migration completed: ${JSON.stringify(this.currentMigration.toJSON())}`);
    }
    
    return this.currentMigration.toJSON();
  }
  
  /**
   * Verify a vault migration was successful
   * 
   * @param {string} userStableId - User's stable identifier
   * @param {string} vaultId - Vault identifier
   * @returns {Object} Verification result
   */
  async verifyMigration(userStableId, vaultId) {
    const bouncer = getMidnightBouncer();
    if (!bouncer) {
      return { verified: false, error: 'Midnight not available' };
    }
    
    try {
      // Check Midnight
      const exists = await bouncer.vaultExists(userStableId, vaultId);
      
      return {
        verified: exists,
        location: exists ? 'midnight' : 'not_found',
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      return {
        verified: false,
        error: error.message
      };
    }
  }
  
  /**
   * Generate migration report
   * 
   * @returns {Object} Current migration statistics
   */
  async generateReport() {
    try {
      // Count vaults in MongoDB
      const mongoStats = await User.aggregate([
        { $unwind: '$vaults' },
        { $group: { _id: null, totalVaults: { $sum: 1 }, uniqueUsers: { $addToSet: '$_id' } } },
        { $project: { totalVaults: 1, userCount: { $size: '$uniqueUsers' } } }
      ]);
      
      const report = {
        mongodb: {
          totalVaults: mongoStats[0]?.totalVaults || 0,
          usersWithVaults: mongoStats[0]?.userCount || 0
        },
        midnight: {
          enabled: isMidnightEnabled(),
          // Additional stats would come from Midnight when available
        },
        migration: this.currentMigration?.toJSON() || null,
        generatedAt: new Date().toISOString()
      };
      
      return report;
      
    } catch (error) {
      logger.error(`Failed to generate migration report: ${error.message}`);
      return {
        error: error.message,
        generatedAt: new Date().toISOString()
      };
    }
  }
}

// Singleton instance
export const vaultMigrationService = new VaultMigrationService();

// Export convenience functions
export const migrateVault = (userStableId, vault) => 
  vaultMigrationService.migrateVault(userStableId, vault);

export const migrateUserVaults = (userId) => 
  vaultMigrationService.migrateUserVaults(userId);

export const migrateAllVaults = (options) => 
  vaultMigrationService.migrateAllVaults(options);

export const getMigrationStatus = () => 
  vaultMigrationService.getStatus();

export const verifyMigration = (userStableId, vaultId) => 
  vaultMigrationService.verifyMigration(userStableId, vaultId);

export const generateMigrationReport = () => 
  vaultMigrationService.generateReport();

export default vaultMigrationService;

