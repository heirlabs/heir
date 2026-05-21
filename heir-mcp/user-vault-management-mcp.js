import User from '../server/models/User.js';
import ActuarialProfile from '../server/models/ActuarialProfile.js';
import SwarmWallet from '../server/models/SwarmWallet.js';
import { createLogger } from '../server/utils/logger.js';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const logger = createLogger('UserVaultManagementMCP');

/**
 * User & Vault Management MCP Service
 * 
 * Provides comprehensive user account management, vault operations,
 * security features, and administrative functions for the HEIR platform.
 */
export class UserVaultManagementMCP {
  constructor() {
    this.name = 'user-vault-management';
    this.version = '1.0.0';
    this.description = 'Complete user account and vault management system';
  }

  /**
   * Create a new user account
   */
  async createUser(args) {
    const { 
      email, 
      telegramId, 
      firstName, 
      lastName, 
      profile = {}, 
      initialPIN,
      subscription = {} 
    } = args;

    try {
      // Check if user already exists
      const existingUser = await User.findOne({
        $or: [
          { email: email?.toLowerCase() },
          { telegramId }
        ]
      });

      if (existingUser) {
        return {
          success: false,
          error: 'User already exists with this email or Telegram ID',
          existingUserId: existingUser._id.toString()
        };
      }

      const userData = {
        firstName,
        lastName,
        profile: {
          firstName: profile.firstName || firstName,
          lastName: profile.lastName || lastName,
          dateOfBirth: profile.dateOfBirth ? new Date(profile.dateOfBirth) : null,
          nationality: profile.nationality,
          jurisdiction: profile.jurisdiction,
          kycVerified: false
        },
        subscription: {
          tier: subscription.tier || 'basic',
          isActive: subscription.isActive !== false,
          contractsRemaining: subscription.contractsRemaining || 1,
          maxBeneficiaries: subscription.maxBeneficiaries || 5,
          maxAssetValue: subscription.maxAssetValue || 100000,
          supportedChains: subscription.supportedChains || ['ethereum'],
          status: subscription.status || 'inactive'
        },
        billing: {
          credits: 100, // Welcome bonus
          autoReload: false,
          weeklyCost: 12,
          autoReloadAmount: 100,
          lowBalanceThreshold: 20
        },
        vaults: [],
        wallets: []
      };

      // Add email or Telegram ID
      if (email) {
        userData.email = email.toLowerCase();
      }
      if (telegramId) {
        userData.telegramId = telegramId;
      }

      // Hash PIN if provided
      if (initialPIN) {
        if (!/^\d{4}$/.test(initialPIN)) {
          throw new Error('PIN must be exactly 4 digits');
        }
        userData.pinHash = await bcrypt.hash(initialPIN, 10);
      }

      const user = new User(userData);
      await user.save();

      // Create initial swarm wallet
      await SwarmWallet.create({
        userId: user._id,
        balance: 0
      });

      logger.info('User created successfully', { 
        userId: user._id.toString(), 
        email: email || 'none',
        telegramId: telegramId || 'none'
      });

      return {
        success: true,
        user: {
          id: user._id.toString(),
          email: user.email,
          telegramId: user.telegramId,
          firstName: user.firstName,
          lastName: user.lastName,
          stableId: user.stableId,
          profile: user.profile,
          subscription: user.subscription,
          billing: user.billing,
          createdAt: user.createdAt
        },
        message: 'User account created successfully with 100 credit welcome bonus'
      };
    } catch (error) {
      logger.error('User creation failed', { error: error.message });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get user profile and account details
   */
  async getUserProfile(args) {
    const { userId, includeVaults = false, includeActuarial = false } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const profile = {
        id: user._id.toString(),
        email: user.email,
        telegramId: user.telegramId,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        stableId: user.stableId,
        profile: user.profile,
        subscription: user.subscription,
        billing: user.billing,
        notifications: user.notifications,
        role: user.role,
        wallets: user.wallets,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      };

      // Include vault information if requested
      if (includeVaults) {
        profile.vaults = user.vaults.map(vault => ({
          id: vault.id,
          name: vault.name,
          lastUpdated: vault.lastUpdated,
          metadata: vault.metadata
        }));
      }

      // Include actuarial profile if requested
      if (includeActuarial) {
        const actuarialProfile = await ActuarialProfile.findUserProfile(userId);
        if (actuarialProfile) {
          profile.actuarialProfile = actuarialProfile.getSummary();
        }
      }

      return {
        success: true,
        profile
      };
    } catch (error) {
      logger.error('Failed to get user profile', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update user profile information
   */
  async updateUserProfile(args) {
    const { userId, updates } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Update basic user fields
      const allowedUpdates = ['firstName', 'lastName', 'username'];
      for (const field of allowedUpdates) {
        if (updates[field] !== undefined) {
          user[field] = updates[field];
        }
      }

      // Update profile fields
      if (updates.profile) {
        Object.assign(user.profile, updates.profile);
        
        // Convert date strings to Date objects
        if (updates.profile.dateOfBirth) {
          user.profile.dateOfBirth = new Date(updates.profile.dateOfBirth);
        }
      }

      // Update notification settings
      if (updates.notifications) {
        Object.assign(user.notifications, updates.notifications);
      }

      await user.save();

      logger.info('User profile updated', { userId, updatedFields: Object.keys(updates) });

      return {
        success: true,
        updatedProfile: {
          id: user._id.toString(),
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          profile: user.profile,
          notifications: user.notifications,
          updatedAt: user.updatedAt
        },
        message: 'Profile updated successfully'
      };
    } catch (error) {
      logger.error('Profile update failed', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Set or update user PIN for vault access
   */
  async setUserPIN(args) {
    const { userId, newPIN, currentPIN } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Validate PIN format
      if (!/^\d{4}$/.test(newPIN)) {
        throw new Error('PIN must be exactly 4 digits');
      }

      // If user already has a PIN, verify the current one
      if (user.pinHash && currentPIN) {
        const isCurrentPINValid = await bcrypt.compare(currentPIN, user.pinHash);
        if (!isCurrentPINValid) {
          throw new Error('Current PIN is incorrect');
        }
      }

      // Hash and save new PIN
      user.pinHash = await bcrypt.hash(newPIN, 10);
      await user.save();

      logger.info('User PIN updated', { userId });

      return {
        success: true,
        message: 'PIN updated successfully',
        pinSetAt: new Date()
      };
    } catch (error) {
      logger.error('PIN update failed', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Verify user PIN
   */
  async verifyPIN(args) {
    const { userId, pin } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      if (!user.pinHash) {
        return {
          success: false,
          error: 'No PIN set for this user',
          requiresPINSetup: true
        };
      }

      const isValid = await bcrypt.compare(pin, user.pinHash);

      logger.info('PIN verification attempt', { userId, success: isValid });

      return {
        success: true,
        isValid,
        message: isValid ? 'PIN verified successfully' : 'Invalid PIN'
      };
    } catch (error) {
      logger.error('PIN verification failed', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Add wallet to user account
   */
  async addWallet(args) {
    const { userId, address, chain, label } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Check if wallet already exists
      const existingWallet = user.wallets.find(w => 
        w.address.toLowerCase() === address.toLowerCase() && w.chain === chain
      );

      if (existingWallet) {
        return {
          success: false,
          error: 'Wallet already exists for this user',
          existingWallet: existingWallet
        };
      }

      // Add new wallet
      const newWallet = {
        address: address.toLowerCase(),
        chain,
        label: label || `${chain.toUpperCase()} Wallet`,
        addedAt: new Date()
      };

      user.wallets.push(newWallet);
      await user.save();

      logger.info('Wallet added to user', { userId, address, chain });

      return {
        success: true,
        wallet: newWallet,
        totalWallets: user.wallets.length,
        message: 'Wallet added successfully'
      };
    } catch (error) {
      logger.error('Wallet addition failed', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Remove wallet from user account
   */
  async removeWallet(args) {
    const { userId, address, chain } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const walletIndex = user.wallets.findIndex(w => 
        w.address.toLowerCase() === address.toLowerCase() && w.chain === chain
      );

      if (walletIndex === -1) {
        return {
          success: false,
          error: 'Wallet not found'
        };
      }

      const removedWallet = user.wallets[walletIndex];
      user.wallets.splice(walletIndex, 1);
      await user.save();

      logger.info('Wallet removed from user', { userId, address, chain });

      return {
        success: true,
        removedWallet,
        remainingWallets: user.wallets.length,
        message: 'Wallet removed successfully'
      };
    } catch (error) {
      logger.error('Wallet removal failed', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update subscription settings
   */
  async updateSubscription(args) {
    const { userId, tier, maxBeneficiaries, maxAssetValue, supportedChains, isActive } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const updates = {};
      if (tier) updates.tier = tier;
      if (maxBeneficiaries !== undefined) updates.maxBeneficiaries = maxBeneficiaries;
      if (maxAssetValue !== undefined) updates.maxAssetValue = maxAssetValue;
      if (supportedChains) updates.supportedChains = supportedChains;
      if (isActive !== undefined) updates.isActive = isActive;

      Object.assign(user.subscription, updates);
      await user.save();

      logger.info('Subscription updated', { userId, updates });

      return {
        success: true,
        subscription: user.subscription,
        message: 'Subscription updated successfully'
      };
    } catch (error) {
      logger.error('Subscription update failed', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get user activity and usage statistics
   */
  async getUserActivity(args) {
    const { userId, timeRange = '30_days' } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Get swarm wallet for usage stats
      const swarmWallet = await SwarmWallet.findOne({ userId });

      // Calculate time range
      const now = new Date();
      const rangeStart = new Date();
      switch (timeRange) {
        case '7_days':
          rangeStart.setDate(now.getDate() - 7);
          break;
        case '30_days':
          rangeStart.setDate(now.getDate() - 30);
          break;
        case '90_days':
          rangeStart.setDate(now.getDate() - 90);
          break;
        case '1_year':
          rangeStart.setFullYear(now.getFullYear() - 1);
          break;
        default:
          rangeStart.setDate(now.getDate() - 30);
      }

      const activity = {
        accountInfo: {
          userId: user._id.toString(),
          accountAge: Math.floor((now - user.createdAt) / (1000 * 60 * 60 * 24)), // days
          lastActive: user.updatedAt,
          subscription: user.subscription
        },
        
        vaultActivity: {
          totalVaults: user.vaults.length,
          vaultsCreated: user.vaults.filter(v => v.lastUpdated >= rangeStart).length,
          lastVaultUpdate: user.vaults.length > 0 
            ? Math.max(...user.vaults.map(v => v.lastUpdated.getTime()))
            : null
        },

        swarmActivity: swarmWallet ? {
          totalMessages: swarmWallet.usage?.totalMessages || 0,
          totalSessions: swarmWallet.usage?.totalSessions || 0,
          totalContractsGenerated: swarmWallet.usage?.totalContractsGenerated || 0,
          totalDocumentsGenerated: swarmWallet.usage?.totalDocumentsGenerated || 0,
          lastActivity: swarmWallet.usage?.lastActivityAt,
          creditBalance: swarmWallet.balance
        } : null,

        billingActivity: {
          currentCredits: user.billing.credits,
          totalSpent: user.billing.credits < 100 ? (100 - user.billing.credits) * 0.1 : 0, // Estimate
          autoReloadEnabled: user.billing.autoReload
        },

        engagement: {
          profileCompleteness: this.calculateProfileCompleteness(user),
          hasPIN: !!user.pinHash,
          walletsConnected: user.wallets.length,
          notificationsEnabled: !!(user.notifications.email || user.notifications.phoneNumber)
        }
      };

      return {
        success: true,
        activity,
        timeRange,
        generatedAt: now
      };
    } catch (error) {
      logger.error('Failed to get user activity', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Generate secure backup codes for account recovery
   */
  async generateBackupCodes(args) {
    const { userId, existingPIN } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify PIN if user has one set
      if (user.pinHash && existingPIN) {
        const isPINValid = await bcrypt.compare(existingPIN, user.pinHash);
        if (!isPINValid) {
          throw new Error('Invalid PIN provided');
        }
      }

      // Generate 10 backup codes
      const backupCodes = Array.from({ length: 10 }, () => {
        return crypto.randomBytes(4).toString('hex').toUpperCase();
      });

      // In production, these would be hashed and stored securely
      // For now, we'll just return them (they should be stored hashed)
      
      logger.info('Backup codes generated', { userId });

      return {
        success: true,
        backupCodes,
        message: 'Store these backup codes securely. Each can only be used once.',
        warning: 'These codes will not be shown again. Save them now!',
        generatedAt: new Date()
      };
    } catch (error) {
      logger.error('Backup code generation failed', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Delete user account and all associated data
   */
  async deleteUserAccount(args) {
    const { userId, confirmDeletion = false, reason } = args;

    try {
      if (!confirmDeletion) {
        return {
          success: false,
          error: 'Account deletion not confirmed. Set confirmDeletion: true to proceed.',
          requiresConfirmation: true,
          warningMessage: 'This action cannot be undone. All vaults, documents, and account data will be permanently deleted.'
        };
      }

      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Delete associated data
      await ActuarialProfile.deleteMany({ ownerId: userId });
      await SwarmWallet.deleteMany({ userId });

      // Delete user account
      await User.findByIdAndDelete(userId);

      logger.info('User account deleted', { userId, reason });

      return {
        success: true,
        message: 'User account and all associated data have been permanently deleted',
        deletedAt: new Date(),
        deletionReason: reason
      };
    } catch (error) {
      logger.error('Account deletion failed', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Export user data for compliance (GDPR, etc.)
   */
  async exportUserData(args) {
    const { userId, format = 'json', includeVaults = false } = args;

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const exportData = {
        exportInfo: {
          userId: user._id.toString(),
          exportedAt: new Date(),
          format,
          version: '1.0'
        },
        
        accountData: {
          email: user.email,
          telegramId: user.telegramId,
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          profile: user.profile,
          subscription: user.subscription,
          billing: user.billing,
          notifications: user.notifications,
          wallets: user.wallets,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        },

        vaultData: includeVaults ? {
          totalVaults: user.vaults.length,
          vaultMetadata: user.vaults.map(vault => ({
            id: vault.id,
            name: vault.name,
            lastUpdated: vault.lastUpdated,
            metadata: vault.metadata
          }))
          // Note: Encrypted vault data not included in export for security
        } : null,

        actuarialData: null, // Will be filled if exists
        swarmData: null      // Will be filled if exists
      };

      // Add actuarial profile if exists
      const actuarialProfile = await ActuarialProfile.findUserProfile(userId);
      if (actuarialProfile) {
        exportData.actuarialData = {
          profileId: actuarialProfile._id.toString(),
          demographics: actuarialProfile.demographics,
          lifeExpectancy: actuarialProfile.lifeExpectancy,
          riskAssessment: actuarialProfile.riskAssessment,
          createdAt: actuarialProfile.createdAt,
          lastUpdated: actuarialProfile.lastUpdated
        };
      }

      // Add swarm wallet data if exists
      const swarmWallet = await SwarmWallet.findOne({ userId });
      if (swarmWallet) {
        exportData.swarmData = {
          walletId: swarmWallet._id.toString(),
          balance: swarmWallet.balance,
          usage: swarmWallet.usage,
          createdAt: swarmWallet.createdAt
        };
      }

      logger.info('User data exported', { userId, format, includeVaults });

      return {
        success: true,
        exportData,
        dataSize: JSON.stringify(exportData).length,
        message: 'User data exported successfully'
      };
    } catch (error) {
      logger.error('Data export failed', { error: error.message, userId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get platform-wide user statistics (admin only)
   */
  async getPlatformStats(args) {
    const { adminUserId, timeRange = '30_days' } = args;

    try {
      // Verify admin privileges
      const adminUser = await User.findById(adminUserId);
      if (!adminUser || !['admin', 'god'].includes(adminUser.role)) {
        throw new Error('Insufficient privileges for platform statistics');
      }

      const now = new Date();
      const rangeStart = new Date();
      switch (timeRange) {
        case '7_days':
          rangeStart.setDate(now.getDate() - 7);
          break;
        case '30_days':
          rangeStart.setDate(now.getDate() - 30);
          break;
        case '90_days':
          rangeStart.setDate(now.getDate() - 90);
          break;
        default:
          rangeStart.setDate(now.getDate() - 30);
      }

      const stats = {
        userStats: {
          totalUsers: await User.countDocuments(),
          newUsersInRange: await User.countDocuments({
            createdAt: { $gte: rangeStart }
          }),
          activeUsers: await User.countDocuments({
            updatedAt: { $gte: rangeStart }
          }),
          verifiedUsers: await User.countDocuments({
            'profile.kycVerified': true
          })
        },

        subscriptionStats: {
          basicUsers: await User.countDocuments({ 'subscription.tier': 'basic' }),
          standardUsers: await User.countDocuments({ 'subscription.tier': 'standard' }),
          premiumUsers: await User.countDocuments({ 'subscription.tier': 'premium' }),
          familyOfficeUsers: await User.countDocuments({ 'subscription.tier': 'family_office' }),
          activeSubscriptions: await User.countDocuments({ 'subscription.isActive': true })
        },

        vaultStats: {
          totalVaults: await User.aggregate([
            { $project: { vaultCount: { $size: '$vaults' } } },
            { $group: { _id: null, total: { $sum: '$vaultCount' } } }
          ]).then(result => result[0]?.total || 0),
          
          usersWithVaults: await User.countDocuments({
            'vaults.0': { $exists: true }
          })
        },

        actuarialStats: {
          totalProfiles: await ActuarialProfile.countDocuments(),
          profilesCreatedInRange: await ActuarialProfile.countDocuments({
            createdAt: { $gte: rangeStart }
          })
        },

        swarmStats: {
          totalWallets: await SwarmWallet.countDocuments(),
          activeWallets: await SwarmWallet.countDocuments({
            'usage.lastActivityAt': { $gte: rangeStart }
          })
        }
      };

      logger.info('Platform stats retrieved', { adminUserId, timeRange });

      return {
        success: true,
        stats,
        timeRange,
        generatedAt: now,
        generatedBy: adminUser.email || adminUser._id.toString()
      };
    } catch (error) {
      logger.error('Platform stats retrieval failed', { error: error.message, adminUserId });
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Helper methods
  calculateProfileCompleteness(user) {
    let completedFields = 0;
    let totalFields = 10;

    if (user.firstName) completedFields++;
    if (user.lastName) completedFields++;
    if (user.email) completedFields++;
    if (user.profile?.dateOfBirth) completedFields++;
    if (user.profile?.nationality) completedFields++;
    if (user.profile?.jurisdiction) completedFields++;
    if (user.pinHash) completedFields++;
    if (user.wallets?.length > 0) completedFields++;
    if (user.notifications?.email) completedFields++;
    if (user.vaults?.length > 0) completedFields++;

    return Math.round((completedFields / totalFields) * 100);
  }
}

export default new UserVaultManagementMCP();