import { analytics } from '../analytics.js';
import { FeatureFlags } from '../../config/featureFlags.js';

const DISTRIBUTION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  EXECUTED: 'executed',
  CANCELLED: 'cancelled',
  FAILED: 'failed',
};

const CONDITION_TYPES = {
  TIME_LOCKED: 'time_locked',
  MILESTONE: 'milestone',
  AGE_BASED: 'age_based',
  MULTI_SIG: 'multi_sig',
};

function generateDistributionId() {
  return `dist-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export class DistributionController {
  constructor() {
    this.distributions = new Map();
    this.estateIndex = new Map();
    this.guardians = new Map();
  }

  createDistribution(params) {
    if (!params.estateId) throw new Error('Estate ID is required');
    if (!params.beneficiary || !params.beneficiary.address) throw new Error('Beneficiary address is required');
    if (!params.amount || params.amount <= 0) throw new Error('Distribution amount must be positive');

    const id = generateDistributionId();
    const now = Math.floor(Date.now() / 1000);

    const conditions = this._buildConditions(params);
    const approvals = this._buildApprovalRequirements(params);

    const distribution = {
      id,
      estateId: params.estateId,
      beneficiary: {
        address: params.beneficiary.address,
        name: params.beneficiary.name || 'Unknown',
        relationship: params.beneficiary.relationship || 'beneficiary',
      },
      amount: params.amount,
      asset: params.asset || 'HEIR',
      chain: params.chain || 'evm',
      conditions,
      approvals,
      unlockSchedule: this._buildUnlockSchedule(params),
      status: DISTRIBUTION_STATUS.PENDING,
      createdAt: now,
      createdBy: params.createdBy || null,
      executedAt: null,
      cancelledAt: null,
      notes: params.notes || '',
    };

    this.distributions.set(id, distribution);

    const estateDistributions = this.estateIndex.get(params.estateId) || [];
    estateDistributions.push(id);
    this.estateIndex.set(params.estateId, estateDistributions);

    return distribution;
  }

  async executeDistribution(id) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Distributions are not enabled');
    }

    const distribution = this.distributions.get(id);
    if (!distribution) throw new Error(`Distribution ${id} not found`);
    if (distribution.status === DISTRIBUTION_STATUS.EXECUTED) throw new Error('Distribution already executed');
    if (distribution.status === DISTRIBUTION_STATUS.CANCELLED) throw new Error('Distribution was cancelled');

    const now = Math.floor(Date.now() / 1000);

    const conditionCheck = this._evaluateConditions(distribution, now);
    if (!conditionCheck.allMet) {
      throw new Error(`Cannot execute: ${conditionCheck.unmetConditions.map(c => c.reason).join('; ')}`);
    }

    const approvalCheck = this._evaluateApprovals(distribution);
    if (!approvalCheck.approved) {
      throw new Error(`Insufficient approvals: ${approvalCheck.current}/${approvalCheck.required} signatures`);
    }

    distribution.status = DISTRIBUTION_STATUS.EXECUTED;
    distribution.executedAt = now;
    this.distributions.set(id, distribution);

    await analytics.track('distribution_executed', {
      distributionId: id,
      estateId: distribution.estateId,
      beneficiary: distribution.beneficiary.address,
      amount: distribution.amount,
      chain: distribution.chain,
    });

    return {
      success: true,
      distributionId: id,
      beneficiary: distribution.beneficiary,
      amount: distribution.amount,
      executedAt: now,
    };
  }

  getDistributionSchedule(estateId) {
    const distIds = this.estateIndex.get(estateId) || [];
    const now = Math.floor(Date.now() / 1000);

    const schedule = {
      estateId,
      distributions: [],
      summary: {
        total: 0,
        pending: 0,
        approved: 0,
        executed: 0,
        cancelled: 0,
        totalPendingAmount: 0,
        totalExecutedAmount: 0,
      },
      upcoming: [],
    };

    for (const distId of distIds) {
      const dist = this.distributions.get(distId);
      if (!dist) continue;

      const conditionCheck = this._evaluateConditions(dist, now);
      const approvalCheck = this._evaluateApprovals(dist);

      const entry = {
        ...dist,
        conditionsMet: conditionCheck.allMet,
        unmetConditions: conditionCheck.unmetConditions,
        approvalStatus: approvalCheck,
        isExecutable: conditionCheck.allMet && approvalCheck.approved && dist.status === DISTRIBUTION_STATUS.PENDING,
      };

      schedule.distributions.push(entry);
      schedule.summary.total++;
      schedule.summary[dist.status]++;

      if (dist.status === DISTRIBUTION_STATUS.PENDING) {
        schedule.summary.totalPendingAmount += dist.amount;
      }
      if (dist.status === DISTRIBUTION_STATUS.EXECUTED) {
        schedule.summary.totalExecutedAmount += dist.amount;
      }

      if (dist.status === DISTRIBUTION_STATUS.PENDING && dist.unlockSchedule) {
        const nextUnlock = dist.unlockSchedule.find(u => u.unlockTime > now && !u.executed);
        if (nextUnlock) {
          schedule.upcoming.push({
            distributionId: dist.id,
            beneficiary: dist.beneficiary,
            amount: nextUnlock.amount,
            unlockTime: nextUnlock.unlockTime,
            unlockDate: new Date(nextUnlock.unlockTime * 1000).toISOString(),
          });
        }
      }
    }

    schedule.upcoming.sort((a, b) => a.unlockTime - b.unlockTime);
    schedule.distributions.sort((a, b) => b.createdAt - a.createdAt);

    return schedule;
  }

  cancelDistribution(id) {
    const distribution = this.distributions.get(id);
    if (!distribution) throw new Error(`Distribution ${id} not found`);
    if (distribution.status === DISTRIBUTION_STATUS.EXECUTED) {
      throw new Error('Cannot cancel an executed distribution');
    }
    if (distribution.status === DISTRIBUTION_STATUS.CANCELLED) {
      throw new Error('Distribution is already cancelled');
    }

    distribution.status = DISTRIBUTION_STATUS.CANCELLED;
    distribution.cancelledAt = Math.floor(Date.now() / 1000);
    this.distributions.set(id, distribution);

    return {
      distributionId: id,
      status: DISTRIBUTION_STATUS.CANCELLED,
      cancelledAt: distribution.cancelledAt,
    };
  }

  getDistributionHistory(estateId) {
    const distIds = this.estateIndex.get(estateId) || [];
    const history = [];

    for (const distId of distIds) {
      const dist = this.distributions.get(distId);
      if (!dist) continue;
      if (dist.status === DISTRIBUTION_STATUS.EXECUTED || dist.status === DISTRIBUTION_STATUS.CANCELLED) {
        history.push({
          id: dist.id,
          beneficiary: dist.beneficiary,
          amount: dist.amount,
          asset: dist.asset,
          status: dist.status,
          createdAt: dist.createdAt,
          executedAt: dist.executedAt,
          cancelledAt: dist.cancelledAt,
        });
      }
    }

    history.sort((a, b) => (b.executedAt || b.cancelledAt) - (a.executedAt || a.cancelledAt));
    return { estateId, history, totalExecuted: history.filter(h => h.status === 'executed').length };
  }

  approveDistribution(distributionId, approverAddress) {
    const distribution = this.distributions.get(distributionId);
    if (!distribution) throw new Error(`Distribution ${distributionId} not found`);
    if (distribution.status !== DISTRIBUTION_STATUS.PENDING) {
      throw new Error(`Cannot approve distribution with status: ${distribution.status}`);
    }

    if (!distribution.approvals) {
      distribution.approvals = { required: 1, signers: [], signatures: [] };
    }

    if (distribution.approvals.signatures.find(s => s.signer === approverAddress)) {
      throw new Error(`${approverAddress} has already approved this distribution`);
    }

    distribution.approvals.signatures.push({
      signer: approverAddress,
      timestamp: Math.floor(Date.now() / 1000),
    });

    if (distribution.approvals.signatures.length >= distribution.approvals.required) {
      distribution.status = DISTRIBUTION_STATUS.APPROVED;
    }

    this.distributions.set(distributionId, distribution);

    return {
      distributionId,
      approved: distribution.status === DISTRIBUTION_STATUS.APPROVED,
      currentApprovals: distribution.approvals.signatures.length,
      requiredApprovals: distribution.approvals.required,
    };
  }

  emergencyUnlock(distributionId, guardianAddress) {
    const distribution = this.distributions.get(distributionId);
    if (!distribution) throw new Error(`Distribution ${distributionId} not found`);
    if (distribution.status !== DISTRIBUTION_STATUS.PENDING) {
      throw new Error(`Cannot emergency unlock distribution with status: ${distribution.status}`);
    }

    const estateGuardians = this.guardians.get(distribution.estateId) || [];
    if (!estateGuardians.includes(guardianAddress)) {
      throw new Error(`${guardianAddress} is not a registered guardian for estate ${distribution.estateId}`);
    }

    for (const condition of distribution.conditions) {
      condition.overridden = true;
      condition.overriddenBy = guardianAddress;
      condition.overriddenAt = Math.floor(Date.now() / 1000);
    }

    distribution.status = DISTRIBUTION_STATUS.APPROVED;
    distribution.emergencyUnlock = {
      guardian: guardianAddress,
      timestamp: Math.floor(Date.now() / 1000),
    };

    this.distributions.set(distributionId, distribution);

    return {
      distributionId,
      emergencyUnlocked: true,
      guardian: guardianAddress,
      status: DISTRIBUTION_STATUS.APPROVED,
    };
  }

  registerGuardian(estateId, guardianAddress) {
    const guardians = this.guardians.get(estateId) || [];
    if (guardians.includes(guardianAddress)) {
      throw new Error(`${guardianAddress} is already a guardian for estate ${estateId}`);
    }
    guardians.push(guardianAddress);
    this.guardians.set(estateId, guardians);
    return { estateId, guardians };
  }

  removeGuardian(estateId, guardianAddress) {
    const guardians = this.guardians.get(estateId) || [];
    const index = guardians.indexOf(guardianAddress);
    if (index === -1) {
      throw new Error(`${guardianAddress} is not a guardian for estate ${estateId}`);
    }
    guardians.splice(index, 1);
    this.guardians.set(estateId, guardians);
    return { estateId, guardians };
  }

  _buildConditions(params) {
    const conditions = [];

    if (params.unlockTime) {
      conditions.push({
        type: CONDITION_TYPES.TIME_LOCKED,
        unlockTime: params.unlockTime,
        description: `Unlocks at ${new Date(params.unlockTime * 1000).toISOString()}`,
        met: false,
        overridden: false,
      });
    }

    if (params.milestones && params.milestones.length > 0) {
      for (const milestone of params.milestones) {
        conditions.push({
          type: CONDITION_TYPES.MILESTONE,
          name: milestone.name,
          description: milestone.description || milestone.name,
          completed: false,
          completedAt: null,
          completedBy: null,
          met: false,
          overridden: false,
        });
      }
    }

    if (params.beneficiary.birthDate && params.minAge) {
      const birthTimestamp = Math.floor(new Date(params.beneficiary.birthDate).getTime() / 1000);
      const ageUnlockTime = birthTimestamp + params.minAge * 365.25 * 86400;
      conditions.push({
        type: CONDITION_TYPES.AGE_BASED,
        birthDate: params.beneficiary.birthDate,
        minAge: params.minAge,
        ageUnlockTime: Math.floor(ageUnlockTime),
        description: `Beneficiary must be at least ${params.minAge} years old`,
        met: false,
        overridden: false,
      });
    }

    if (params.requiredSignatures && params.requiredSignatures > 1) {
      conditions.push({
        type: CONDITION_TYPES.MULTI_SIG,
        required: params.requiredSignatures,
        description: `Requires ${params.requiredSignatures} approval signatures`,
        met: false,
        overridden: false,
      });
    }

    if (conditions.length === 0) {
      conditions.push({
        type: CONDITION_TYPES.TIME_LOCKED,
        unlockTime: Math.floor(Date.now() / 1000),
        description: 'Immediately available',
        met: true,
        overridden: false,
      });
    }

    return conditions;
  }

  _buildApprovalRequirements(params) {
    return {
      required: params.requiredSignatures || 1,
      signers: params.approvers || [],
      signatures: [],
    };
  }

  _buildUnlockSchedule(params) {
    if (!params.unlockSchedule || !Array.isArray(params.unlockSchedule)) return null;

    return params.unlockSchedule.map((entry, i) => ({
      index: i,
      amount: entry.amount,
      unlockTime: entry.unlockTime,
      percentage: entry.percentage || null,
      executed: false,
      executedAt: null,
    }));
  }

  _evaluateConditions(distribution, currentTime) {
    const unmet = [];

    for (const condition of distribution.conditions) {
      if (condition.overridden) {
        condition.met = true;
        continue;
      }

      switch (condition.type) {
        case CONDITION_TYPES.TIME_LOCKED:
          condition.met = currentTime >= condition.unlockTime;
          if (!condition.met) {
            const remaining = condition.unlockTime - currentTime;
            unmet.push({
              type: condition.type,
              reason: `Time lock: ${Math.ceil(remaining / 86400)} days remaining`,
            });
          }
          break;

        case CONDITION_TYPES.MILESTONE:
          condition.met = !!condition.completed;
          if (!condition.met) {
            unmet.push({
              type: condition.type,
              reason: `Milestone "${condition.name}" not completed`,
            });
          }
          break;

        case CONDITION_TYPES.AGE_BASED:
          condition.met = currentTime >= condition.ageUnlockTime;
          if (!condition.met) {
            const yearsRemaining = (condition.ageUnlockTime - currentTime) / (365.25 * 86400);
            unmet.push({
              type: condition.type,
              reason: `Beneficiary must wait ${yearsRemaining.toFixed(1)} more years`,
            });
          }
          break;

        case CONDITION_TYPES.MULTI_SIG: {
          const sigs = distribution.approvals?.signatures?.length || 0;
          condition.met = sigs >= condition.required;
          if (!condition.met) {
            unmet.push({
              type: condition.type,
              reason: `${sigs}/${condition.required} signatures collected`,
            });
          }
          break;
        }
      }
    }

    return {
      allMet: unmet.length === 0,
      unmetConditions: unmet,
      totalConditions: distribution.conditions.length,
      metConditions: distribution.conditions.length - unmet.length,
    };
  }

  _evaluateApprovals(distribution) {
    if (!distribution.approvals) return { approved: true, required: 0, current: 0 };

    const current = distribution.approvals.signatures.length;
    const required = distribution.approvals.required;

    return {
      approved: current >= required,
      required,
      current,
      remaining: Math.max(0, required - current),
      signers: distribution.approvals.signatures.map(s => s.signer),
    };
  }

  completeMilestone(distributionId, milestoneName, completedBy) {
    const distribution = this.distributions.get(distributionId);
    if (!distribution) throw new Error(`Distribution ${distributionId} not found`);

    const milestone = distribution.conditions.find(
      c => c.type === CONDITION_TYPES.MILESTONE && c.name === milestoneName
    );
    if (!milestone) throw new Error(`Milestone "${milestoneName}" not found`);
    if (milestone.completed) throw new Error(`Milestone "${milestoneName}" is already completed`);

    milestone.completed = true;
    milestone.completedAt = Math.floor(Date.now() / 1000);
    milestone.completedBy = completedBy;
    milestone.met = true;

    this.distributions.set(distributionId, distribution);

    return {
      distributionId,
      milestone: milestoneName,
      completedAt: milestone.completedAt,
      allConditionsMet: distribution.conditions.every(c => c.met),
    };
  }
}

export { DISTRIBUTION_STATUS, CONDITION_TYPES };

export function createDistributionController() {
  return new DistributionController();
}
