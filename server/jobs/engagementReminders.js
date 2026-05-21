/**
 * Engagement Reminders Job
 * 
 * Scheduled job to send referral program reminders to inactive users.
 * Runs daily to check for users who haven't logged in for a few days
 * and reminds them about the referral program.
 */

import cron from 'node-cron';
import { createLogger } from '../utils/logger.js';
import { sendReferralReminder } from '../services/brevo.js';
import WaitlistEntry from '../models/WaitlistEntry.js';

const logger = createLogger('EngagementReminders');

// Configuration
const CONFIG = {
  // Days of inactivity before sending first reminder
  INACTIVE_DAYS_THRESHOLD: 3,
  // Minimum days between reminders to the same user
  REMINDER_COOLDOWN_DAYS: 7,
  // Maximum reminders per user (prevent spam)
  MAX_REMINDERS_PER_USER: 4,
  // Batch size for sending emails
  BATCH_SIZE: 50,
  // Delay between batches (ms) to respect rate limits
  BATCH_DELAY: 2000
};

class EngagementReminderJob {
  constructor() {
    this.isRunning = false;
    this.lastRun = null;
    this.stats = {
      totalChecked: 0,
      remindersSent: 0,
      errors: 0
    };
  }

  /**
   * Start the scheduled job
   */
  start() {
    // Run daily at 10 AM (after people have started their day)
    cron.schedule('0 10 * * *', async () => {
      await this.runDailyReminders();
    }, {
      timezone: 'America/New_York'
    });

    logger.info('Engagement reminder jobs scheduled');
  }

  /**
   * Run daily engagement reminders
   */
  async runDailyReminders() {
    if (this.isRunning) {
      logger.warn('Engagement reminder job already running, skipping');
      return;
    }

    this.isRunning = true;
    this.stats = { totalChecked: 0, remindersSent: 0, errors: 0 };
    logger.info('Starting daily engagement reminder check');

    try {
      const inactiveUsers = await this.findInactiveUsers();
      
      if (inactiveUsers.length === 0) {
        logger.info('No inactive users to remind today');
        return;
      }

      logger.info(`Found ${inactiveUsers.length} inactive users to potentially remind`);

      // Process in batches
      for (let i = 0; i < inactiveUsers.length; i += CONFIG.BATCH_SIZE) {
        const batch = inactiveUsers.slice(i, i + CONFIG.BATCH_SIZE);
        await this.processBatch(batch);
        
        // Delay between batches
        if (i + CONFIG.BATCH_SIZE < inactiveUsers.length) {
          await new Promise(resolve => setTimeout(resolve, CONFIG.BATCH_DELAY));
        }
      }

      logger.info('Daily engagement reminders completed', this.stats);

    } catch (error) {
      logger.error('Error in daily engagement reminder job', { error: error.message });
    } finally {
      this.isRunning = false;
      this.lastRun = new Date();
    }
  }

  /**
   * Find users who haven't logged in recently and are eligible for reminders
   */
  async findInactiveUsers() {
    const now = new Date();
    const inactiveThreshold = new Date(now.getTime() - CONFIG.INACTIVE_DAYS_THRESHOLD * 24 * 60 * 60 * 1000);
    const reminderCooldown = new Date(now.getTime() - CONFIG.REMINDER_COOLDOWN_DAYS * 24 * 60 * 60 * 1000);

    try {
      // Find users who:
      // 1. Have an email
      // 2. Have a referralCode (are fully registered)
      // 3. Haven't logged in within threshold days
      // 4. Haven't been sent a reminder within cooldown period
      // 5. Are not banned
      const users = await WaitlistEntry.find({
        email: { $exists: true, $nin: [null, ''] },
        referralCode: { $exists: true, $ne: null },
        isBanned: { $ne: true },
        $and: [
          {
            $or: [
              { lastLoginAt: { $lt: inactiveThreshold } },
              { lastLoginAt: { $exists: false } }
            ]
          },
          {
            $or: [
              { lastReferralReminderAt: { $lt: reminderCooldown } },
              { lastReferralReminderAt: { $exists: false } }
            ]
          }
        ]
      })
        .select('email username referralCode points lastLoginAt lastReferralReminderAt createdAt')
        .limit(500) // Safety limit
        .lean();

      this.stats.totalChecked = users.length;
      return users;

    } catch (error) {
      logger.error('Error finding inactive users', { error: error.message });
      return [];
    }
  }

  /**
   * Process a batch of users
   */
  async processBatch(users) {
    const results = await Promise.allSettled(
      users.map(user => this.sendReminderToUser(user))
    );

    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value.success) {
        this.stats.remindersSent++;
      } else {
        this.stats.errors++;
        if (result.status === 'rejected') {
          logger.error('Failed to send reminder', { 
            email: users[index].email,
            error: result.reason?.message 
          });
        }
      }
    });
  }

  /**
   * Send reminder to a single user
   */
  async sendReminderToUser(user) {
    try {
      const daysInactive = this.calculateDaysInactive(user);

      const result = await sendReferralReminder({
        toEmail: user.email,
        toName: user.username,
        username: user.username,
        referralCode: user.referralCode,
        currentPoints: user.points || 0,
        daysInactive
      });

      if (result.success) {
        // Update the user's last reminder timestamp
        await WaitlistEntry.findByIdAndUpdate(user._id, {
          lastReferralReminderAt: new Date()
        });
      }

      return result;

    } catch (error) {
      logger.error('Error sending reminder to user', { 
        email: user.email, 
        error: error.message 
      });
      return { success: false, error: error.message };
    }
  }

  /**
   * Calculate days since last login
   */
  calculateDaysInactive(user) {
    const lastActive = user.lastLoginAt || user.createdAt;
    const now = new Date();
    const diffTime = now.getTime() - new Date(lastActive).getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Manually trigger reminders (for testing)
   */
  async triggerManually() {
    logger.info('Manually triggering engagement reminders');
    return this.runDailyReminders();
  }

  /**
   * Get job status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastRun: this.lastRun,
      stats: this.stats,
      config: CONFIG
    };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig) {
    Object.assign(CONFIG, newConfig);
    logger.info('Engagement reminder config updated', CONFIG);
  }
}

// Create singleton instance
const engagementReminderJob = new EngagementReminderJob();

export default engagementReminderJob;
