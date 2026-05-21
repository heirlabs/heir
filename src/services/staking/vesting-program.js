import { BeneficiaryVestingService, VESTING_DURATION, CLIFF_DURATION } from '../beneficiary-vesting.js';
import { analytics } from '../analytics.js';
import { FeatureFlags } from '../../config/featureFlags.js';
import { BN } from '@coral-xyz/anchor';

const SCHEDULE_TYPES = {
  LINEAR: 'linear',
  CLIFF: 'cliff',
  GRADED: 'graded',
  MILESTONE: 'milestone',
};

function generateScheduleId() {
  return `vs-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function computeLinearVested(totalAmount, startTime, endTime, currentTime) {
  if (currentTime <= startTime) return 0;
  if (currentTime >= endTime) return totalAmount;
  const elapsed = currentTime - startTime;
  const duration = endTime - startTime;
  return (totalAmount * elapsed) / duration;
}

function computeCliffVested(totalAmount, startTime, cliffEnd, endTime, currentTime) {
  if (currentTime < cliffEnd) return 0;
  if (currentTime >= endTime) return totalAmount;
  const elapsed = currentTime - cliffEnd;
  const vestingAfterCliff = endTime - cliffEnd;
  return (totalAmount * elapsed) / vestingAfterCliff;
}

function computeGradedVested(totalAmount, startTime, endTime, intervals, currentTime) {
  if (currentTime <= startTime) return 0;
  if (currentTime >= endTime) return totalAmount;

  const duration = endTime - startTime;
  const intervalDuration = duration / intervals;
  const elapsed = currentTime - startTime;
  const completedIntervals = Math.floor(elapsed / intervalDuration);
  const amountPerInterval = totalAmount / intervals;

  return amountPerInterval * completedIntervals;
}

function computeMilestoneVested(totalAmount, milestones, currentTime) {
  let vested = 0;
  for (const milestone of milestones) {
    if (milestone.completedAt && milestone.completedAt <= currentTime) {
      vested += (totalAmount * milestone.percentUnlock) / 100;
    }
  }
  return Math.min(vested, totalAmount);
}

export class VestingProgram {
  constructor({ solanaConnection, solanaWallet, solanaProvider } = {}) {
    this.schedules = new Map();
    this.beneficiaryIndex = new Map();

    if (solanaConnection && solanaWallet && solanaProvider) {
      this.vestingService = new BeneficiaryVestingService(solanaConnection, solanaWallet, solanaProvider);
      this.solanaEnabled = true;
    } else {
      this.solanaEnabled = false;
    }
  }

  async createSchedule(beneficiary, params) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Vesting is not enabled');
    }

    if (!beneficiary.address) throw new Error('Beneficiary address is required');
    if (!params.totalAmount || params.totalAmount <= 0) throw new Error('Total amount must be positive');
    if (!Object.values(SCHEDULE_TYPES).includes(params.type)) {
      throw new Error(`Invalid schedule type: ${params.type}. Must be one of: ${Object.values(SCHEDULE_TYPES).join(', ')}`);
    }

    const now = Math.floor(Date.now() / 1000);
    const startTime = params.startTime || now;
    const scheduleId = generateScheduleId();

    let schedule;

    switch (params.type) {
      case SCHEDULE_TYPES.LINEAR: {
        const duration = params.durationSeconds || VESTING_DURATION;
        schedule = {
          id: scheduleId,
          beneficiary: beneficiary.address,
          beneficiaryName: beneficiary.name || 'Unknown',
          type: SCHEDULE_TYPES.LINEAR,
          totalAmount: params.totalAmount,
          claimedAmount: 0,
          startTime,
          endTime: startTime + duration,
          durationSeconds: duration,
          estateId: params.estateId,
          status: 'active',
          createdAt: now,
          chain: params.chain || 'evm',
        };
        break;
      }

      case SCHEDULE_TYPES.CLIFF: {
        const cliffDuration = params.cliffSeconds || CLIFF_DURATION;
        const totalDuration = params.durationSeconds || VESTING_DURATION;

        if (cliffDuration >= totalDuration) {
          throw new Error('Cliff duration must be shorter than total vesting duration');
        }

        schedule = {
          id: scheduleId,
          beneficiary: beneficiary.address,
          beneficiaryName: beneficiary.name || 'Unknown',
          type: SCHEDULE_TYPES.CLIFF,
          totalAmount: params.totalAmount,
          claimedAmount: 0,
          startTime,
          cliffEnd: startTime + cliffDuration,
          endTime: startTime + totalDuration,
          cliffSeconds: cliffDuration,
          durationSeconds: totalDuration,
          estateId: params.estateId,
          status: 'active',
          createdAt: now,
          chain: params.chain || 'evm',
        };
        break;
      }

      case SCHEDULE_TYPES.GRADED: {
        const duration = params.durationSeconds || VESTING_DURATION;
        const intervals = params.intervals || 12;

        if (intervals < 2) throw new Error('Graded vesting requires at least 2 intervals');

        schedule = {
          id: scheduleId,
          beneficiary: beneficiary.address,
          beneficiaryName: beneficiary.name || 'Unknown',
          type: SCHEDULE_TYPES.GRADED,
          totalAmount: params.totalAmount,
          claimedAmount: 0,
          startTime,
          endTime: startTime + duration,
          durationSeconds: duration,
          intervals,
          intervalDuration: duration / intervals,
          amountPerInterval: params.totalAmount / intervals,
          estateId: params.estateId,
          status: 'active',
          createdAt: now,
          chain: params.chain || 'evm',
        };
        break;
      }

      case SCHEDULE_TYPES.MILESTONE: {
        if (!params.milestones || !Array.isArray(params.milestones) || params.milestones.length === 0) {
          throw new Error('Milestone vesting requires at least one milestone');
        }

        const totalPercent = params.milestones.reduce((sum, m) => sum + m.percentUnlock, 0);
        if (Math.abs(totalPercent - 100) > 0.01) {
          throw new Error(`Milestone percentages must sum to 100%. Got: ${totalPercent}%`);
        }

        const milestones = params.milestones.map((m, i) => ({
          index: i,
          name: m.name,
          description: m.description || '',
          percentUnlock: m.percentUnlock,
          targetDate: m.targetDate || null,
          completedAt: null,
          completedBy: null,
        }));

        schedule = {
          id: scheduleId,
          beneficiary: beneficiary.address,
          beneficiaryName: beneficiary.name || 'Unknown',
          type: SCHEDULE_TYPES.MILESTONE,
          totalAmount: params.totalAmount,
          claimedAmount: 0,
          startTime,
          milestones,
          estateId: params.estateId,
          status: 'active',
          createdAt: now,
          chain: params.chain || 'evm',
        };
        break;
      }
    }

    if (this.solanaEnabled && schedule.chain === 'solana') {
      const totalBN = new BN(Math.floor(schedule.totalAmount * 1e6).toString());
      const result = await this.vestingService.createVestingSchedule({
        beneficiaries: [{ address: beneficiary.address, percentage: 100, name: beneficiary.name }],
        totalAmount: totalBN,
        estateId: params.estateId,
        vestingDuration: schedule.durationSeconds || VESTING_DURATION,
        cliffDuration: schedule.cliffSeconds || 0,
      });
      schedule.onChainTx = result.transaction;
    }

    this.schedules.set(scheduleId, schedule);

    const existing = this.beneficiaryIndex.get(beneficiary.address) || [];
    existing.push(scheduleId);
    this.beneficiaryIndex.set(beneficiary.address, existing);

    await analytics.track('vesting_schedule_created', {
      scheduleId,
      type: params.type,
      beneficiary: beneficiary.address,
      totalAmount: params.totalAmount,
      estateId: params.estateId,
    });

    return schedule;
  }

  async claimVested(beneficiary) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Vesting is not enabled');
    }

    const scheduleIds = this.beneficiaryIndex.get(beneficiary.address);
    if (!scheduleIds || scheduleIds.length === 0) {
      throw new Error(`No vesting schedules found for ${beneficiary.address}`);
    }

    const now = Math.floor(Date.now() / 1000);
    const claims = [];

    for (const sid of scheduleIds) {
      const schedule = this.schedules.get(sid);
      if (!schedule || schedule.status !== 'active') continue;

      const vested = this._computeVestedAmount(schedule, now);
      const claimable = vested - schedule.claimedAmount;
      if (claimable <= 0) continue;

      if (this.solanaEnabled && schedule.chain === 'solana') {
        const totalBN = new BN(Math.floor(schedule.totalAmount * 1e6).toString());
        await this.vestingService.claimVestedTokens({
          estateId: schedule.estateId,
          beneficiaryAddress: beneficiary.address,
          totalAllocation: totalBN,
          merkleProof: beneficiary.merkleProof || [],
        });
      }

      schedule.claimedAmount += claimable;
      if (schedule.claimedAmount >= schedule.totalAmount) {
        schedule.status = 'completed';
      }
      this.schedules.set(sid, schedule);

      claims.push({
        scheduleId: sid,
        type: schedule.type,
        claimedAmount: claimable,
        totalClaimed: schedule.claimedAmount,
        totalAmount: schedule.totalAmount,
        remainingAmount: schedule.totalAmount - schedule.claimedAmount,
      });
    }

    if (claims.length === 0) {
      throw new Error('No claimable tokens at this time');
    }

    await analytics.track('vesting_claimed', {
      beneficiary: beneficiary.address,
      claimsCount: claims.length,
      totalClaimed: claims.reduce((s, c) => s + c.claimedAmount, 0),
    });

    return { beneficiary: beneficiary.address, claims, claimedAt: now };
  }

  getVestedAmount(beneficiary) {
    const scheduleIds = this.beneficiaryIndex.get(beneficiary.address);
    if (!scheduleIds || scheduleIds.length === 0) {
      return { beneficiary: beneficiary.address, totalVested: 0, totalClaimed: 0, totalClaimable: 0, schedules: [] };
    }

    const now = Math.floor(Date.now() / 1000);
    let totalVested = 0;
    let totalClaimed = 0;
    const scheduleDetails = [];

    for (const sid of scheduleIds) {
      const schedule = this.schedules.get(sid);
      if (!schedule) continue;

      const vested = this._computeVestedAmount(schedule, now);
      const claimable = Math.max(0, vested - schedule.claimedAmount);
      totalVested += vested;
      totalClaimed += schedule.claimedAmount;

      scheduleDetails.push({
        scheduleId: sid,
        type: schedule.type,
        totalAmount: schedule.totalAmount,
        vestedAmount: vested,
        claimedAmount: schedule.claimedAmount,
        claimable,
        progress: schedule.totalAmount > 0 ? (vested / schedule.totalAmount) * 100 : 0,
        status: schedule.status,
      });
    }

    return {
      beneficiary: beneficiary.address,
      totalVested,
      totalClaimed,
      totalClaimable: totalVested - totalClaimed,
      schedules: scheduleDetails,
    };
  }

  getVestingSchedule(beneficiary) {
    const scheduleIds = this.beneficiaryIndex.get(beneficiary.address);
    if (!scheduleIds || scheduleIds.length === 0) return [];
    return scheduleIds.map(sid => this.schedules.get(sid)).filter(Boolean);
  }

  async revokeSchedule(scheduleId) {
    const schedule = this.schedules.get(scheduleId);
    if (!schedule) throw new Error(`Schedule ${scheduleId} not found`);
    if (schedule.status !== 'active') throw new Error(`Schedule ${scheduleId} is not active (current: ${schedule.status})`);

    const now = Math.floor(Date.now() / 1000);
    const vested = this._computeVestedAmount(schedule, now);
    const unvested = schedule.totalAmount - vested;
    const unclaimed = vested - schedule.claimedAmount;

    schedule.status = 'revoked';
    schedule.revokedAt = now;
    schedule.revokedUnvested = unvested;
    this.schedules.set(scheduleId, schedule);

    if (this.solanaEnabled && schedule.chain === 'solana') {
      await this.vestingService.pauseVesting(schedule.estateId);
    }

    await analytics.track('vesting_schedule_revoked', {
      scheduleId,
      beneficiary: schedule.beneficiary,
      unvestedReturned: unvested,
      unclaimedAvailable: unclaimed,
    });

    return {
      scheduleId,
      status: 'revoked',
      vestedAtRevocation: vested,
      unvestedReturned: unvested,
      unclaimedAvailable: unclaimed,
      revokedAt: now,
    };
  }

  async modifySchedule(scheduleId, changes) {
    const schedule = this.schedules.get(scheduleId);
    if (!schedule) throw new Error(`Schedule ${scheduleId} not found`);
    if (schedule.status !== 'active') throw new Error(`Cannot modify schedule with status: ${schedule.status}`);

    const now = Math.floor(Date.now() / 1000);
    const currentVested = this._computeVestedAmount(schedule, now);

    if (changes.totalAmount !== undefined) {
      if (changes.totalAmount < currentVested) {
        throw new Error(`New total amount (${changes.totalAmount}) cannot be less than already vested amount (${currentVested})`);
      }
      schedule.totalAmount = changes.totalAmount;

      if (schedule.type === SCHEDULE_TYPES.GRADED && schedule.intervals) {
        schedule.amountPerInterval = schedule.totalAmount / schedule.intervals;
      }
    }

    if (changes.endTime !== undefined) {
      if (changes.endTime <= now) {
        throw new Error('New end time must be in the future');
      }
      schedule.endTime = changes.endTime;
      schedule.durationSeconds = changes.endTime - schedule.startTime;

      if (schedule.type === SCHEDULE_TYPES.GRADED && schedule.intervals) {
        schedule.intervalDuration = schedule.durationSeconds / schedule.intervals;
      }
    }

    if (changes.milestones !== undefined && schedule.type === SCHEDULE_TYPES.MILESTONE) {
      const totalPercent = changes.milestones.reduce((sum, m) => sum + m.percentUnlock, 0);
      if (Math.abs(totalPercent - 100) > 0.01) {
        throw new Error(`Milestone percentages must sum to 100%. Got: ${totalPercent}%`);
      }

      const existingCompleted = schedule.milestones.filter(m => m.completedAt);
      schedule.milestones = changes.milestones.map((m, i) => {
        const existing = existingCompleted.find(e => e.name === m.name);
        return {
          index: i,
          name: m.name,
          description: m.description || '',
          percentUnlock: m.percentUnlock,
          targetDate: m.targetDate || null,
          completedAt: existing?.completedAt || null,
          completedBy: existing?.completedBy || null,
        };
      });
    }

    schedule.modifiedAt = now;
    this.schedules.set(scheduleId, schedule);

    await analytics.track('vesting_schedule_modified', {
      scheduleId,
      changes: Object.keys(changes),
      beneficiary: schedule.beneficiary,
    });

    return schedule;
  }

  completeMilestone(scheduleId, milestoneIndex, completedBy) {
    const schedule = this.schedules.get(scheduleId);
    if (!schedule) throw new Error(`Schedule ${scheduleId} not found`);
    if (schedule.type !== SCHEDULE_TYPES.MILESTONE) throw new Error('Schedule is not milestone-based');
    if (schedule.status !== 'active') throw new Error(`Schedule is not active (status: ${schedule.status})`);

    const milestone = schedule.milestones[milestoneIndex];
    if (!milestone) throw new Error(`Milestone index ${milestoneIndex} not found`);
    if (milestone.completedAt) throw new Error(`Milestone "${milestone.name}" is already completed`);

    milestone.completedAt = Math.floor(Date.now() / 1000);
    milestone.completedBy = completedBy;
    schedule.milestones[milestoneIndex] = milestone;
    this.schedules.set(scheduleId, schedule);

    const allCompleted = schedule.milestones.every(m => m.completedAt);
    if (allCompleted && schedule.claimedAmount >= schedule.totalAmount) {
      schedule.status = 'completed';
      this.schedules.set(scheduleId, schedule);
    }

    return { scheduleId, milestone, allMilestonesCompleted: allCompleted };
  }

  getSchedulesByEstate(estateId) {
    const results = [];
    for (const [, schedule] of this.schedules) {
      if (schedule.estateId === estateId) {
        const now = Math.floor(Date.now() / 1000);
        const vested = this._computeVestedAmount(schedule, now);
        results.push({
          ...schedule,
          currentVested: vested,
          currentClaimable: Math.max(0, vested - schedule.claimedAmount),
          progress: schedule.totalAmount > 0 ? (vested / schedule.totalAmount) * 100 : 0,
        });
      }
    }
    return results;
  }

  _computeVestedAmount(schedule, currentTime) {
    switch (schedule.type) {
      case SCHEDULE_TYPES.LINEAR:
        return computeLinearVested(schedule.totalAmount, schedule.startTime, schedule.endTime, currentTime);
      case SCHEDULE_TYPES.CLIFF:
        return computeCliffVested(schedule.totalAmount, schedule.startTime, schedule.cliffEnd, schedule.endTime, currentTime);
      case SCHEDULE_TYPES.GRADED:
        return computeGradedVested(schedule.totalAmount, schedule.startTime, schedule.endTime, schedule.intervals, currentTime);
      case SCHEDULE_TYPES.MILESTONE:
        return computeMilestoneVested(schedule.totalAmount, schedule.milestones, currentTime);
      default:
        return 0;
    }
  }
}

export { SCHEDULE_TYPES };

export function createVestingProgram(config) {
  return new VestingProgram(config);
}
