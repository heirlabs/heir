import MyHeirTimeCapsule from '../models/MyHeirTimeCapsule.js';
import { sendBrevoTemplate } from './brevo.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('TimeCapsuleScheduler');
const DEFAULT_INTERVAL_MS = 10 * 60 * 1000;

class TimeCapsuleScheduler {
  constructor() {
    this.intervalId = null;
  }

  async processDueCapsules() {
    const now = new Date();
    const dueCapsules = await MyHeirTimeCapsule.find({
      isDelivered: false,
      deliveryDate: { $lte: now },
    });

    if (!dueCapsules.length) {
      return;
    }

    const templateId = Number(process.env.BREVO_TIMECAPSULE_TEMPLATE_ID || 0);
    for (const capsule of dueCapsules) {
      try {
        if (!capsule.recipientEmail) {
          continue;
        }
        if (!templateId) {
          logger.warn('Brevo template id missing, skipping time capsule', {
            capsuleId: capsule._id,
          });
          continue;
        }
        const sendResult = await sendBrevoTemplate({
          toEmail: capsule.recipientEmail,
          toName: '',
          templateId,
          params: {
            message: capsule.content,
          },
        });
        if (sendResult.success) {
          capsule.isDelivered = true;
          capsule.deliveredVia = 'brevo';
          await capsule.save();
        }
      } catch (error) {
        logger.error('Failed to deliver time capsule', {
          capsuleId: capsule._id,
          error: error.message,
        });
      }
    }
  }

  start({ intervalMs = DEFAULT_INTERVAL_MS } = {}) {
    if (this.intervalId) {
      return;
    }
    const shouldRun = process.env.ENABLE_TIMECAPSULE_SCHEDULER !== 'false';
    if (!shouldRun) {
      logger.info('Time capsule scheduler disabled');
      return;
    }

    this.processDueCapsules().catch((error) => {
      logger.error('Initial time capsule run failed', { error: error.message });
    });

    this.intervalId = setInterval(() => {
      this.processDueCapsules().catch((error) => {
        logger.error('Time capsule processing failed', { error: error.message });
      });
    }, intervalMs);

    logger.info('Time capsule scheduler started', { intervalMs });
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

export default new TimeCapsuleScheduler();
