import User from '../models/User.js';
import UserVerification from '../models/UserVerification.js';
import creditService from './creditService.js';
import otpService from '../utils/otpService.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('WeeklyScheduler');
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const addDays = (date, days) => new Date(date.getTime() + days * 24 * 60 * 60 * 1000);

const getPrimaryMethod = (verification) => {
  if (!verification) return null;
  const methods = verification.getMethodsByPriority();
  return methods.length > 0 ? methods[0] : null;
};

class WeeklyScheduler {
  constructor() {
    this.intervalId = null;
  }

  async runBillingCycle() {
    const now = new Date();
    const dueUsers = await User.find({
      'subscription.status': 'active',
      $or: [
        { 'subscription.nextBillingDate': { $lte: now } },
        { 'subscription.nextBillingDate': { $exists: false } },
        { 'subscription.nextBillingDate': null }
      ]
    });

    if (!dueUsers.length) {
      return;
    }

    logger.info('Weekly billing cycle start', { dueUsers: dueUsers.length });

    for (const user of dueUsers) {
      try {
        creditService.ensureBillingDefaults(user);

        const billingResult = await creditService.deductWeeklyFee(user);
        if (!billingResult.success) {
          const reloadResult = await creditService.processAutoReload(user);
          if (reloadResult.success) {
            const retryResult = await creditService.deductWeeklyFee(user);
            if (!retryResult.success) {
              user.subscription.status = 'past_due';
              await user.save();
              continue;
            }
          } else {
            user.subscription.status = 'past_due';
            await user.save();
            continue;
          }
        }

        user.subscription.status = 'active';
        user.subscription.nextBillingDate = addDays(now, 7);
        await user.save();

        await this.sendWeeklyReport(user);
      } catch (error) {
        logger.error('Weekly billing cycle error', { userId: user._id, error: error.message });
      }
    }
  }

  async sendWeeklyReport(user) {
    const streak = user.subscription?.streakWeeks || 0;
    const nextBillingDate = user.subscription?.nextBillingDate;
    const reportMessage = otpService.buildWeeklyReportMessage({
      weekNumber: streak + 1,
      streakWeeks: streak,
      nextBillingDate
    });

    const ownerAddress = user.wallets?.[0]?.address;
    let method = null;

    if (ownerAddress) {
      const verification = await UserVerification.findByOwner(ownerAddress);
      method = getPrimaryMethod(verification);
    }

    if (!method && user.notifications?.phoneNumber) {
      method = {
        type: 'sms',
        identifier: user.notifications.phoneNumber
      };
    }

    if (!method && user.notifications?.email) {
      method = {
        type: 'email',
        identifier: user.notifications.email
      };
    }

    if (!method) {
      logger.warn('No notification method for weekly report', { userId: user._id });
      return;
    }

    await otpService.sendProofOfLifeAlert(user, method, reportMessage);
  }

  start({ intervalMs = ONE_DAY_MS } = {}) {
    if (this.intervalId) {
      return;
    }

    const shouldRun = process.env.ENABLE_WEEKLY_SCHEDULER !== 'false';
    if (!shouldRun) {
      logger.info('Weekly scheduler disabled');
      return;
    }

    this.runBillingCycle().catch((error) => {
      logger.error('Initial weekly billing cycle failed', { error: error.message });
    });

    this.intervalId = setInterval(() => {
      this.runBillingCycle().catch((error) => {
        logger.error('Weekly billing cycle failed', { error: error.message });
      });
    }, intervalMs);

    logger.info('Weekly scheduler started', { intervalMs });
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

export default new WeeklyScheduler();
