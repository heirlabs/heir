import ComputeSavingsPlan from '../models/ComputeSavingsPlan.js';
import computeSavingsService from './computeSavingsService.js';
import shroudComputeService from './shroudComputeService.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('ComputeSavingsReconciler');
const ONE_HOUR_MS = 60 * 60 * 1000;

class ComputeSavingsReconciler {
  constructor() {
    this.intervalId = null;
    this.lastRunAt = null;
    this.lastSummary = null;
  }

  isEnabled() {
    return process.env.ENABLE_COMPUTE_SAVINGS_RECONCILER !== 'false';
  }

  async runOnce() {
    const startedAt = new Date();
    const summary = {
      startedAt: startedAt.toISOString(),
      plansChecked: 0,
      plansWithDrift: 0,
      vaultErrors: 0,
      shroudSnapshotFetched: false
    };

    const plans = await ComputeSavingsPlan.find({
      status: { $in: ['active', 'paused', 'matured'] },
      'vault.vaultAddress': { $ne: null }
    }).limit(500);

    for (const plan of plans) {
      summary.plansChecked += 1;
      try {
        const result = await computeSavingsService.reconcilePlan({ plan });
        if (result?.recordedDrift) {
          summary.plansWithDrift += 1;
          logger.warn('Compute savings plan drift recorded', {
            planId: plan._id.toString(),
            drift: result.drift,
            driftUsd: result.driftUsd
          });
        }
      } catch (error) {
        summary.vaultErrors += 1;
        logger.warn('Reconciler vault read failed', {
          planId: plan._id.toString(),
          error: error.message
        });
      }
    }

    if (shroudComputeService.isAvailable()) {
      try {
        const snapshot = await shroudComputeService.fetchUsageSnapshot();
        if (snapshot) {
          summary.shroudSnapshotFetched = true;
          summary.shroudSnapshotAt = snapshot.fetchedAt;
        }
      } catch (error) {
        logger.warn('Shroud usage snapshot failed', { error: error.message });
      }
    }

    summary.completedAt = new Date().toISOString();
    summary.durationMs = Date.now() - startedAt.getTime();
    this.lastRunAt = new Date();
    this.lastSummary = summary;

    // Escalate severity when widespread failure occurs so a single grep finds it.
    // Threshold: any failure when there's only one plan, or >=50% failure when there
    // are multiple. This is the signal ops should alert on.
    const failureRate =
      summary.plansChecked > 0 ? summary.vaultErrors / summary.plansChecked : 0;
    if (summary.plansChecked > 0 && failureRate >= 0.5) {
      logger.error('Compute savings reconciler: widespread failure', summary);
    } else if (summary.vaultErrors > 0) {
      logger.warn('Compute savings reconciler completed with partial failure', summary);
    } else {
      logger.info('Compute savings reconciler completed', summary);
    }
    return summary;
  }

  /**
   * Schedule the reconciler. Disabled via `ENABLE_COMPUTE_SAVINGS_RECONCILER=false`.
   */
  start({ intervalMs = ONE_HOUR_MS, initialDelayMs = 30_000 } = {}) {
    if (this.intervalId) return;
    if (!this.isEnabled()) {
      logger.info('Compute savings reconciler disabled');
      return;
    }
    const safeRun = () => {
      this.runOnce().catch((error) => {
        logger.error('Reconciler run failed', { error: error.message });
      });
    };
    setTimeout(safeRun, initialDelayMs);
    this.intervalId = setInterval(safeRun, intervalMs);
    logger.info('Compute savings reconciler started', { intervalMs, initialDelayMs });
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

const computeSavingsReconciler = new ComputeSavingsReconciler();
export default computeSavingsReconciler;
