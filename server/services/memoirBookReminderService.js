import MemoirBookSession from '../models/MemoirBookSession.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('MemoirBookReminder');

const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;

// Tiered re-engagement cadence. Drafts inactive longer than X days get a reminder of tier Y.
// Each tier sends once; we advance through tiers, then stop.
const REMINDER_TIERS = [
  { id: 'day3', minIdleMs: 3 * ONE_DAY_MS, nextIdleMs: 7 * ONE_DAY_MS, subject: 'Your memoir draft is waiting' },
  { id: 'day7', minIdleMs: 7 * ONE_DAY_MS, nextIdleMs: 14 * ONE_DAY_MS, subject: 'A gentle nudge — your memoir is still saved' },
  { id: 'day14', minIdleMs: 14 * ONE_DAY_MS, nextIdleMs: 30 * ONE_DAY_MS, subject: 'Pick up where you left off' },
  { id: 'day30', minIdleMs: 30 * ONE_DAY_MS, nextIdleMs: null, subject: 'Last reminder for your memoir draft' }
];

function tierIndex(tierId) {
  return REMINDER_TIERS.findIndex(t => t.id === tierId);
}

function nextTierAfter(tierId) {
  const idx = tierIndex(tierId);
  if (idx === -1) return REMINDER_TIERS[0];
  return REMINDER_TIERS[idx + 1] || null;
}

function buildResumeUrl(sessionId) {
  const base = process.env.FRONTEND_URL
    || process.env.VITE_API_URL?.replace(':3001', ':5173')
    || 'https://heir.es';
  return `${base.replace(/\/+$/, '')}/book?resume=${encodeURIComponent(sessionId)}`;
}

function renderEmail({ session, tier, resumeUrl }) {
  const greetingName = session.personalInfo?.fullName?.split(' ')[0] || 'there';
  const completedSteps = (session.completedSteps || []).length;
  return {
    subject: tier.subject,
    html: `
      <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #2c2c2c;">
        <h2 style="color: #b29345; margin: 0 0 12px;">Your memoir is still saved</h2>
        <p>Hi ${greetingName},</p>
        <p>We're holding your memoir draft safely. You've completed ${completedSteps} ${completedSteps === 1 ? 'section' : 'sections'} so far — you can pick up exactly where you left off.</p>
        <p style="text-align: center; margin: 24px 0;">
          <a href="${resumeUrl}" style="display: inline-block; background: #cfb53b; color: #fff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600;">Continue my memoir</a>
        </p>
        <p style="font-size: 0.9em; color: #555;">No pressure — many people work on this a little at a time. We'll only send a few of these reminders, and you can turn them off any time at the bottom of this email.</p>
        <p style="font-size: 0.8em; color: #999; margin-top: 24px;">
          <a href="${resumeUrl}&reminders=off" style="color: #999;">Stop sending these reminders</a>
        </p>
      </div>
    `,
    text: `Hi ${greetingName}, your memoir draft is still saved. You've completed ${completedSteps} ${completedSteps === 1 ? 'section' : 'sections'} so far. Resume here: ${resumeUrl}`
  };
}

class MemoirBookReminderService {
  constructor() {
    this.intervalId = null;
    this.isRunning = false;
    this.intervalMs = ONE_HOUR_MS;
  }

  async loadEmailService() {
    if (this._cachedSender) return this._cachedSender;
    try {
      const mod = await import('../utils/email.js');
      if (mod.sendEmail) {
        this._cachedSender = mod.sendEmail;
        return this._cachedSender;
      }
      logger.warn('email module loaded but sendEmail is undefined');
    } catch (err) {
      logger.error('Failed to import email service', { error: err.message });
    }
    return null;
  }

  /**
   * Compute when the next reminder is due for a session, or null if none.
   */
  computeNextReminder(session, now = Date.now()) {
    if (!session?.email) return null;
    if (session.reminders?.optedOut) return null;
    if (session.reminders?.suppressed) return null;
    if (session.completedAt) return null;

    const lastActive = (session.lastActiveAt || session.startedAt || session.createdAt || new Date()).getTime();
    const idleMs = now - lastActive;

    const lastTier = session.reminders?.lastTier || 'none';
    let candidate;
    if (lastTier === 'none') {
      candidate = REMINDER_TIERS[0];
    } else {
      candidate = nextTierAfter(lastTier);
    }
    if (!candidate) return null;
    if (idleMs < candidate.minIdleMs) return null;
    return candidate;
  }

  async runCycle({ now = Date.now(), batchSize = 50 } = {}) {
    if (this.isRunning) {
      logger.debug('Memoir reminder cycle already running, skipping');
      return { skipped: true };
    }
    this.isRunning = true;
    const stats = { scanned: 0, sent: 0, skipped: 0, failed: 0 };

    try {
      const cutoff = new Date(now - REMINDER_TIERS[0].minIdleMs);
      const candidates = await MemoirBookSession.find({
        completedAt: null,
        email: { $ne: null, $exists: true },
        'reminders.optedOut': { $ne: true },
        'reminders.suppressed': { $ne: true },
        lastActiveAt: { $lt: cutoff }
      }).limit(batchSize);

      const sendEmail = await this.loadEmailService();
      if (!sendEmail) {
        logger.error('Cannot run memoir reminder cycle — email service unavailable');
        return { stats, error: 'email-service-unavailable' };
      }

      for (const session of candidates) {
        stats.scanned += 1;
        const tier = this.computeNextReminder(session, now);
        if (!tier) {
          stats.skipped += 1;
          continue;
        }

        const resumeUrl = buildResumeUrl(session.sessionId);
        const message = renderEmail({ session, tier, resumeUrl });

        try {
          await sendEmail({ to: session.email, ...message });
          session.reminders = session.reminders || {};
          session.reminders.lastSentAt = new Date(now);
          session.reminders.sendCount = (session.reminders.sendCount || 0) + 1;
          session.reminders.lastTier = tier.id;
          session.reminders.nextReminderAt = tier.nextIdleMs
            ? new Date(now + tier.nextIdleMs)
            : null;
          await session.save();
          stats.sent += 1;
          logger.info('Memoir reminder sent', {
            sessionId: session.sessionId,
            tier: tier.id,
            sendCount: session.reminders.sendCount
          });
        } catch (err) {
          stats.failed += 1;
          logger.error('Failed to send memoir reminder', {
            sessionId: session.sessionId,
            error: err.message
          });
        }
      }

      return { stats };
    } finally {
      this.isRunning = false;
    }
  }

  start({ intervalMs = ONE_HOUR_MS } = {}) {
    if (this.intervalId) {
      logger.warn('Memoir reminder scheduler already running');
      return;
    }
    if (process.env.ENABLE_MEMOIR_REMINDERS === 'false') {
      logger.info('Memoir reminder scheduler disabled by env');
      return;
    }
    this.intervalMs = intervalMs;
    setTimeout(() => {
      this.runCycle().catch(err => logger.error('Initial memoir reminder cycle failed', { error: err.message }));
    }, 15000);
    this.intervalId = setInterval(() => {
      this.runCycle().catch(err => logger.error('Memoir reminder cycle failed', { error: err.message }));
    }, intervalMs);
    logger.startup(`Memoir book reminder scheduler started (interval: ${intervalMs}ms)`);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      logger.info('Memoir reminder scheduler stopped');
    }
  }

  getStatus() {
    return {
      enabled: process.env.ENABLE_MEMOIR_REMINDERS !== 'false',
      running: Boolean(this.intervalId),
      cycleInFlight: this.isRunning,
      intervalMs: this.intervalMs
    };
  }

  async optOut(sessionId) {
    const session = await MemoirBookSession.findOne({ sessionId });
    if (!session) throw new Error('Session not found');
    session.reminders = session.reminders || {};
    session.reminders.optedOut = true;
    await session.save();
    return { ok: true };
  }
}

export default new MemoirBookReminderService();
