import { ethers } from 'ethers';
import { createLogger } from '../utils/logger.js';
import { NotificationPreference } from '../models/NotificationPreference.js';
import { NotificationLog } from '../models/NotificationLog.js';
import { DeployedContract } from '../models/DeployedContract.js';
import User from '../models/User.js';
import { sendCheckInReminder, retryFailedNotifications } from './notificationDispatcher.js';

const logger = createLogger('NotificationScheduler');
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// Supported networks - only these networks can be processed
const SUPPORTED_NETWORKS = ['ethereum', 'sepolia', 'polygon', 'base', 'avalanche'];

// RPC endpoints for reading contract state
// NOTE: These MUST be configured via environment variables for production use.
// Public fallbacks are rate-limited and may fail under load.
const RPC_ENDPOINTS = {
  ethereum: process.env.ETHEREUM_RPC_URL,
  sepolia: process.env.SEPOLIA_RPC_URL,
  polygon: process.env.POLYGON_RPC_URL,
  base: process.env.BASE_RPC_URL,
  avalanche: process.env.AVALANCHE_RPC_URL
};

/**
 * Check if a network is supported for notifications
 */
function isSupportedNetwork(network) {
  return SUPPORTED_NETWORKS.includes(network?.toLowerCase());
}

// Log warnings for missing RPC configs on startup
const missingRpcs = Object.entries(RPC_ENDPOINTS)
  .filter(([, url]) => !url)
  .map(([network]) => network);
if (missingRpcs.length > 0) {
  logger.warn('Missing RPC URLs for networks - notification scheduler will skip these', {
    missingNetworks: missingRpcs,
    hint: 'Set ETHEREUM_RPC_URL, SEPOLIA_RPC_URL, etc. in your environment'
  });
}

// Minimal ABI for reading contract state
const INHERITANCE_CONTRACT_ABI = [
  'function owner() view returns (address)',
  'function isActive() view returns (bool)',
  'function isTerminated() view returns (bool)',
  'function lastOwnerActivity() view returns (uint256)',
  'function defaultLockupPeriod() view returns (uint256)',
  'function timeUntilClaimable() view returns (uint256)'
];

class NotificationScheduler {
  constructor() {
    this.intervalId = null;
    this.isRunning = false;
  }

  /**
   * Get provider for a network
   */
  getProvider(network) {
    const rpcUrl = RPC_ENDPOINTS[network.toLowerCase()];
    if (!rpcUrl) {
      logger.warn('No RPC URL for network', { network });
      return null;
    }
    return new ethers.JsonRpcProvider(rpcUrl);
  }

  /**
   * Fetch contract state from blockchain
   */
  async fetchContractState(contractAddress, network, abi) {
    try {
      const provider = this.getProvider(network);
      if (!provider) return null;

      const contract = new ethers.Contract(contractAddress, abi || INHERITANCE_CONTRACT_ABI, provider);

      const [isActive, isTerminated, lastActivity, lockupPeriod, timeUntilClaimable] = await Promise.all([
        contract.isActive().catch(() => true),
        contract.isTerminated().catch(() => false),
        contract.lastOwnerActivity().catch(() => BigInt(0)),
        contract.defaultLockupPeriod().catch(() => BigInt(0)),
        contract.timeUntilClaimable().catch(() => BigInt(0))
      ]);

      const lastActivityDate = new Date(Number(lastActivity) * 1000);
      const lockupSeconds = Number(lockupPeriod);
      const claimableAt = new Date(lastActivityDate.getTime() + lockupSeconds * 1000);
      const daysRemaining = Math.ceil(Number(timeUntilClaimable) / 86400);

      return {
        isActive,
        isTerminated,
        lastOwnerActivity: lastActivityDate,
        lockupPeriodDays: Math.ceil(lockupSeconds / 86400),
        claimableAt,
        daysRemaining,
        timeUntilClaimable: Number(timeUntilClaimable)
      };
    } catch (error) {
      logger.error('Failed to fetch contract state', {
        contractAddress,
        network,
        error: error.message
      });
      return null;
    }
  }

  /**
   * Check if a reminder should be sent for given days remaining
   */
  shouldSendReminder(preference, daysRemaining) {
    if (!preference.checkInReminders.enabled) return false;

    const schedule = (preference.checkInReminders.schedule || [30, 14, 7, 3, 1])
      .sort((a, b) => a - b); // Sort ascending to find tightest threshold
    const sentReminders = preference.checkInReminders.sentReminders || [];

    // Check if this threshold is in the schedule
    const matchingThreshold = schedule.find(threshold => daysRemaining <= threshold);
    if (!matchingThreshold) return false;

    // Check if we already sent a reminder for this threshold in current cycle
    const alreadySent = sentReminders.some(sent =>
      sent.daysBeforeExpiry === matchingThreshold &&
      sent.sentAt > (preference.checkInReminders.lastCheckInAt || new Date(0))
    );

    return !alreadySent;
  }

  /**
   * Process a single contract for reminders
   */
  async processContract(contract) {
    try {
      // Validate network is supported
      if (!isSupportedNetwork(contract.network)) {
        logger.debug('Unsupported network for contract', {
          contractAddress: contract.contractAddress,
          network: contract.network,
          supportedNetworks: SUPPORTED_NETWORKS
        });
        return { skipped: true, reason: 'unsupported_network' };
      }

      // Get notification preferences
      let preference = await NotificationPreference.findByContract(contract.contractAddress);

      // If no preferences exist, create default ones
      if (!preference) {
        // Find user by wallet address only - don't fall back to any user with email
        const user = await User.findOne({
          'wallets.address': contract.userAddress.toLowerCase()
        });

        if (!user) {
          logger.debug('No user found for contract owner', { contractAddress: contract.contractAddress, userAddress: contract.userAddress });
          return { skipped: true, reason: 'no_user' };
        }

        if (!user.email && !user.notifications?.email) {
          logger.debug('No email found for contract owner', { contractAddress: contract.contractAddress });
          return { skipped: true, reason: 'no_email' };
        }

        preference = new NotificationPreference({
          userId: user?._id,
          userAddress: contract.userAddress,
          contractAddress: contract.contractAddress,
          network: contract.network,
          channels: {
            email: {
              enabled: true,
              address: user?.email || user?.notifications?.email
            }
          },
          checkInReminders: {
            enabled: true,
            schedule: [30, 14, 7, 3, 1]
          }
        });
      }

      // Fetch current contract state
      const state = await this.fetchContractState(
        contract.contractAddress,
        contract.network,
        contract.abi
      );

      if (!state) {
        logger.warn('Could not fetch contract state', { contractAddress: contract.contractAddress });
        return { skipped: true, reason: 'state_fetch_failed' };
      }

      // Update cached state
      preference.contractState = {
        lockupPeriodDays: state.lockupPeriodDays,
        lastOwnerActivity: state.lastOwnerActivity,
        claimableAt: state.claimableAt,
        isActive: state.isActive && !state.isTerminated
      };

      // Skip if contract is not active or already terminated
      if (!state.isActive || state.isTerminated) {
        preference.contractState.isActive = false;
        await preference.save();
        return { skipped: true, reason: 'contract_inactive' };
      }

      // Check if we should send a reminder
      if (!this.shouldSendReminder(preference, state.daysRemaining)) {
        await preference.save();
        return { skipped: true, reason: 'no_reminder_due' };
      }

      // Get user email
      const emailAddress = preference.channels?.email?.address;
      if (!emailAddress || !preference.channels?.email?.enabled) {
        await preference.save();
        return { skipped: true, reason: 'email_not_enabled' };
      }

      // Get user name for personalization
      const user = await User.findById(preference.userId);
      const userName = user?.profile?.firstName || user?.firstName;

      // Send reminder
      const result = await sendCheckInReminder({
        userId: preference.userId,
        userAddress: preference.userAddress,
        toEmail: emailAddress,
        toName: userName,
        contractAddress: contract.contractAddress,
        network: contract.network,
        daysRemaining: state.daysRemaining,
        checkInUrl: `https://heir.es/estate?contract=${contract.contractAddress}`
      });

      if (result.success) {
        // Record that we sent this reminder
        const matchingThreshold = preference.checkInReminders.schedule.find(
          t => state.daysRemaining <= t
        );

        const newReminder = {
          daysBeforeExpiry: matchingThreshold,
          sentAt: new Date()
        };

        // Add new reminder and cap array size to prevent unbounded growth
        // Keep only entries from current cycle (since last check-in) + limit to schedule length
        const maxReminders = (preference.checkInReminders.schedule || []).length;
        const existingReminders = preference.checkInReminders.sentReminders || [];
        preference.checkInReminders.sentReminders = [
          ...existingReminders.slice(-maxReminders + 1),
          newReminder
        ];
      }

      await preference.save();

      return {
        sent: result.success,
        daysRemaining: state.daysRemaining,
        contractAddress: contract.contractAddress
      };
    } catch (error) {
      logger.error('Error processing contract for reminders', {
        contractAddress: contract.contractAddress,
        error: error.message
      });
      return { error: error.message };
    }
  }

  /**
   * Run the reminder check cycle
   */
  async runReminderCycle() {
    if (this.isRunning) {
      logger.warn('Reminder cycle already running, skipping');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      // Get all active deployed contracts
      const contracts = await DeployedContract.find({ status: 'active' });

      if (!contracts.length) {
        logger.debug('No active contracts to process');
        return { processed: 0 };
      }

      logger.info('Starting notification reminder cycle', { contractCount: contracts.length });

      const results = {
        processed: 0,
        sent: 0,
        skipped: 0,
        errors: 0
      };

      // Process contracts in batches to avoid overwhelming RPC
      const BATCH_SIZE = 10;
      for (let i = 0; i < contracts.length; i += BATCH_SIZE) {
        const batch = contracts.slice(i, i + BATCH_SIZE);

        const batchResults = await Promise.all(
          batch.map(contract => this.processContract(contract))
        );

        for (const result of batchResults) {
          results.processed++;
          if (result.sent) results.sent++;
          else if (result.skipped) results.skipped++;
          else if (result.error) results.errors++;
        }

        // Small delay between batches
        if (i + BATCH_SIZE < contracts.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      const duration = Date.now() - startTime;
      logger.info('Notification reminder cycle complete', { ...results, durationMs: duration });

      return results;
    } catch (error) {
      logger.error('Reminder cycle failed', { error: error.message });
      throw error;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Reset sent reminders when owner checks in
   */
  async handleOwnerCheckIn(contractAddress, userAddress) {
    try {
      const preference = await NotificationPreference.findByContract(contractAddress);
      if (!preference) return;

      preference.checkInReminders.lastCheckInAt = new Date();
      preference.checkInReminders.sentReminders = [];
      await preference.save();

      logger.info('Reset reminder state after check-in', { contractAddress });
    } catch (error) {
      logger.error('Failed to reset reminder state', { contractAddress, error: error.message });
    }
  }

  /**
   * Start the scheduler
   */
  start({ intervalMs = ONE_DAY_MS } = {}) {
    if (this.intervalId) {
      logger.warn('Scheduler already running');
      return;
    }

    const shouldRun = process.env.ENABLE_NOTIFICATION_SCHEDULER !== 'false';
    if (!shouldRun) {
      logger.info('Notification scheduler disabled');
      return;
    }

    // Run initial cycle after a short delay
    setTimeout(() => {
      this.runReminderCycle().catch(error => {
        logger.error('Initial reminder cycle failed', { error: error.message });
      });

      // Also retry any failed notifications
      retryFailedNotifications().catch(error => {
        logger.error('Failed notification retry failed', { error: error.message });
      });
    }, 10000); // 10 second delay on startup

    // Schedule regular runs
    this.intervalId = setInterval(() => {
      this.runReminderCycle().catch(error => {
        logger.error('Scheduled reminder cycle failed', { error: error.message });
      });

      // Retry failed notifications
      retryFailedNotifications().catch(error => {
        logger.error('Failed notification retry failed', { error: error.message });
      });
    }, intervalMs);

    logger.startup(`Notification scheduler started (interval: ${intervalMs}ms)`);
  }

  /**
   * Stop the scheduler
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      logger.info('Notification scheduler stopped');
    }
  }

  /**
   * Manually trigger a cycle (for testing/admin)
   */
  async triggerCycle() {
    return this.runReminderCycle();
  }
}

export default new NotificationScheduler();
