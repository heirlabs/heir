import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('Staking');

const STAKING_TIERS = {
  bronze: {
    id: 'bronze',
    name: 'Bronze',
    minStake: 1000,
    maxStake: 9999,
    apyBps: 300,
    apyPercent: 3,
    lockupDays: 30,
    earlyUnstakePenaltyBps: 500,
    color: '#CD7F32',
  },
  silver: {
    id: 'silver',
    name: 'Silver',
    minStake: 10000,
    maxStake: 99999,
    apyBps: 500,
    apyPercent: 5,
    lockupDays: 60,
    earlyUnstakePenaltyBps: 300,
    color: '#C0C0C0',
  },
  gold: {
    id: 'gold',
    name: 'Gold',
    minStake: 100000,
    maxStake: null,
    apyBps: 800,
    apyPercent: 8,
    lockupDays: 90,
    earlyUnstakePenaltyBps: 200,
    color: '#FFD700',
  },
};

const SECONDS_PER_YEAR = 31_536_000;
const BASIS_POINTS = 10_000;

const stakingPositions = new Map();
const vestingSchedules = new Map();
const distributionSchedules = new Map();

function determineTier(amount) {
  if (amount >= STAKING_TIERS.gold.minStake) return STAKING_TIERS.gold;
  if (amount >= STAKING_TIERS.silver.minStake) return STAKING_TIERS.silver;
  if (amount >= STAKING_TIERS.bronze.minStake) return STAKING_TIERS.bronze;
  return null;
}

function calculatePendingRewards(position) {
  const now = Math.floor(Date.now() / 1000);
  const elapsed = now - position.lastRewardTime;
  if (elapsed <= 0) return 0;
  return (position.amount * position.apyBps * elapsed) / (BASIS_POINTS * SECONDS_PER_YEAR);
}

// ============================
// STAKING ROUTES
// ============================

router.post('/stake', verifyAuth, (req, res) => {
  const { address, amount, tier, chain, estateId } = req.body;

  if (!address) return res.status(400).json({ error: 'Wallet address is required' });
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Stake amount must be positive' });
  if (!tier || !STAKING_TIERS[tier]) return res.status(400).json({ error: `Invalid tier. Must be one of: ${Object.keys(STAKING_TIERS).join(', ')}` });

  const tierConfig = STAKING_TIERS[tier];

  if (amount < tierConfig.minStake) {
    return res.status(400).json({ error: `Minimum stake for ${tierConfig.name} tier is ${tierConfig.minStake}` });
  }
  if (tierConfig.maxStake && amount > tierConfig.maxStake) {
    return res.status(400).json({ error: `Maximum stake for ${tierConfig.name} tier is ${tierConfig.maxStake}` });
  }

  const now = Math.floor(Date.now() / 1000);
  const positionId = `stake-${address}-${now}`;

  const position = {
    id: positionId,
    address,
    amount,
    tier,
    chain: chain || 'evm',
    estateId: estateId || null,
    apyBps: tierConfig.apyBps,
    apyPercent: tierConfig.apyPercent,
    stakeTime: now,
    lockupEnd: now + tierConfig.lockupDays * 86400,
    lastRewardTime: now,
    totalRewardsClaimed: 0,
    status: 'active',
    createdAt: new Date().toISOString(),
  };

  stakingPositions.set(positionId, position);

  const addressPositions = [];
  for (const [, pos] of stakingPositions) {
    if (pos.address === address) addressPositions.push(pos.id);
  }

  logger.info('Stake created', { positionId, address, amount, tier });

  res.status(201).json({
    success: true,
    position,
    totalPositions: addressPositions.length,
  });
});

router.post('/unstake', verifyAuth, (req, res) => {
  const { positionId, address } = req.body;

  if (!positionId) return res.status(400).json({ error: 'Position ID is required' });

  const position = stakingPositions.get(positionId);
  if (!position) return res.status(404).json({ error: 'Staking position not found' });
  if (position.address !== address) return res.status(403).json({ error: 'Unauthorized: wallet does not own this position' });
  if (position.status !== 'active') return res.status(400).json({ error: `Position is not active (status: ${position.status})` });

  const now = Math.floor(Date.now() / 1000);
  const tierConfig = STAKING_TIERS[position.tier];
  const isEarlyUnstake = now < position.lockupEnd;
  const penaltyBps = isEarlyUnstake ? tierConfig.earlyUnstakePenaltyBps : 0;
  const penaltyAmount = (position.amount * penaltyBps) / BASIS_POINTS;
  const netAmount = position.amount - penaltyAmount;
  const pendingRewards = calculatePendingRewards(position);

  position.status = 'unstaked';
  position.unstakeTime = now;
  position.penaltyAmount = penaltyAmount;
  position.netAmount = netAmount;
  position.finalRewards = pendingRewards;
  stakingPositions.set(positionId, position);

  logger.info('Unstake completed', { positionId, netAmount, penalty: penaltyAmount });

  res.json({
    success: true,
    positionId,
    amount: position.amount,
    penaltyAmount,
    netAmount,
    pendingRewards,
    earlyUnstake: isEarlyUnstake,
  });
});

router.post('/claim', verifyAuth, (req, res) => {
  const { address, positionId } = req.body;

  if (!address) return res.status(400).json({ error: 'Wallet address is required' });

  const positionsToClaimFrom = [];

  if (positionId) {
    const position = stakingPositions.get(positionId);
    if (!position) return res.status(404).json({ error: 'Position not found' });
    if (position.address !== address) return res.status(403).json({ error: 'Unauthorized' });
    if (position.status !== 'active') return res.status(400).json({ error: 'Position is not active' });
    positionsToClaimFrom.push(position);
  } else {
    for (const [, pos] of stakingPositions) {
      if (pos.address === address && pos.status === 'active') {
        positionsToClaimFrom.push(pos);
      }
    }
  }

  if (positionsToClaimFrom.length === 0) {
    return res.status(400).json({ error: 'No active staking positions found' });
  }

  const now = Math.floor(Date.now() / 1000);
  let totalClaimed = 0;
  const claims = [];

  for (const pos of positionsToClaimFrom) {
    const rewards = calculatePendingRewards(pos);
    if (rewards <= 0) continue;

    pos.lastRewardTime = now;
    pos.totalRewardsClaimed += rewards;
    stakingPositions.set(pos.id, pos);

    totalClaimed += rewards;
    claims.push({ positionId: pos.id, amount: rewards, tier: pos.tier });
  }

  if (totalClaimed <= 0) {
    return res.status(400).json({ error: 'No rewards available to claim' });
  }

  logger.info('Rewards claimed', { address, totalClaimed, positions: claims.length });

  res.json({ success: true, totalClaimed, claims, claimedAt: now });
});

router.get('/positions/:address', verifyAuth, (req, res) => {
  const { address } = req.params;
  const { status } = req.query;

  const positions = [];
  let totalStaked = 0;
  let totalRewards = 0;

  for (const [, pos] of stakingPositions) {
    if (pos.address !== address) continue;
    if (status && pos.status !== status) continue;

    const pendingRewards = pos.status === 'active' ? calculatePendingRewards(pos) : 0;

    positions.push({
      ...pos,
      pendingRewards,
    });

    if (pos.status === 'active') {
      totalStaked += pos.amount;
      totalRewards += pendingRewards;
    }
  }

  positions.sort((a, b) => b.stakeTime - a.stakeTime);

  res.json({
    address,
    positions,
    summary: {
      totalStaked,
      totalPendingRewards: totalRewards,
      totalClaimed: positions.reduce((sum, p) => sum + p.totalRewardsClaimed, 0),
      activePositions: positions.filter(p => p.status === 'active').length,
    },
  });
});

router.get('/tiers', (req, res) => {
  const tiers = Object.entries(STAKING_TIERS).map(([id, tier]) => ({
    ...tier,
    earlyUnstakePenaltyPercent: tier.earlyUnstakePenaltyBps / 100,
  }));

  res.json({ tiers });
});

router.get('/apy', (req, res) => {
  const apyRates = Object.entries(STAKING_TIERS).map(([id, tier]) => ({
    tier: id,
    name: tier.name,
    apyBps: tier.apyBps,
    apyPercent: tier.apyPercent,
    minStake: tier.minStake,
    maxStake: tier.maxStake,
  }));

  res.json({ apyRates, updatedAt: new Date().toISOString() });
});

// ============================
// VESTING ROUTES
// ============================

router.post('/vesting/create', verifyAuth, (req, res) => {
  const { beneficiary, totalAmount, type, estateId, durationSeconds, cliffSeconds, intervals, milestones } = req.body;

  if (!beneficiary || !beneficiary.address) return res.status(400).json({ error: 'Beneficiary address is required' });
  if (!totalAmount || totalAmount <= 0) return res.status(400).json({ error: 'Total amount must be positive' });
  if (!['linear', 'cliff', 'graded', 'milestone'].includes(type)) {
    return res.status(400).json({ error: 'Type must be one of: linear, cliff, graded, milestone' });
  }

  const now = Math.floor(Date.now() / 1000);
  const scheduleId = `vs-${now}-${Math.random().toString(36).slice(2, 8)}`;
  const duration = durationSeconds || 90 * 86400;

  const schedule = {
    id: scheduleId,
    beneficiary: beneficiary.address,
    beneficiaryName: beneficiary.name || 'Unknown',
    type,
    totalAmount,
    claimedAmount: 0,
    startTime: now,
    endTime: now + duration,
    durationSeconds: duration,
    estateId: estateId || null,
    status: 'active',
    createdAt: new Date().toISOString(),
  };

  if (type === 'cliff') {
    schedule.cliffEnd = now + (cliffSeconds || 2 * 86400);
  }

  if (type === 'graded') {
    schedule.intervals = intervals || 12;
    schedule.amountPerInterval = totalAmount / (intervals || 12);
  }

  if (type === 'milestone') {
    if (!milestones || !Array.isArray(milestones) || milestones.length === 0) {
      return res.status(400).json({ error: 'Milestone vesting requires at least one milestone' });
    }
    const totalPercent = milestones.reduce((sum, m) => sum + m.percentUnlock, 0);
    if (Math.abs(totalPercent - 100) > 0.01) {
      return res.status(400).json({ error: `Milestone percentages must sum to 100%. Got: ${totalPercent}%` });
    }
    schedule.milestones = milestones.map((m, i) => ({
      index: i,
      name: m.name,
      percentUnlock: m.percentUnlock,
      completedAt: null,
    }));
  }

  vestingSchedules.set(scheduleId, schedule);

  logger.info('Vesting schedule created', { scheduleId, type, beneficiary: beneficiary.address });

  res.status(201).json({ success: true, schedule });
});

router.get('/vesting/schedule/:beneficiary', verifyAuth, (req, res) => {
  const { beneficiary } = req.params;
  const now = Math.floor(Date.now() / 1000);
  const schedules = [];

  for (const [, schedule] of vestingSchedules) {
    if (schedule.beneficiary !== beneficiary) continue;

    let vestedAmount = 0;

    switch (schedule.type) {
      case 'linear': {
        if (now >= schedule.endTime) {
          vestedAmount = schedule.totalAmount;
        } else if (now > schedule.startTime) {
          const elapsed = now - schedule.startTime;
          const duration = schedule.endTime - schedule.startTime;
          vestedAmount = (schedule.totalAmount * elapsed) / duration;
        }
        break;
      }
      case 'cliff': {
        if (now < schedule.cliffEnd) {
          vestedAmount = 0;
        } else if (now >= schedule.endTime) {
          vestedAmount = schedule.totalAmount;
        } else {
          const elapsed = now - schedule.cliffEnd;
          const vestingAfterCliff = schedule.endTime - schedule.cliffEnd;
          vestedAmount = (schedule.totalAmount * elapsed) / vestingAfterCliff;
        }
        break;
      }
      case 'graded': {
        if (now >= schedule.endTime) {
          vestedAmount = schedule.totalAmount;
        } else if (now > schedule.startTime) {
          const elapsed = now - schedule.startTime;
          const intervalDuration = schedule.durationSeconds / schedule.intervals;
          const completedIntervals = Math.floor(elapsed / intervalDuration);
          vestedAmount = schedule.amountPerInterval * completedIntervals;
        }
        break;
      }
      case 'milestone': {
        if (schedule.milestones) {
          for (const ms of schedule.milestones) {
            if (ms.completedAt) {
              vestedAmount += (schedule.totalAmount * ms.percentUnlock) / 100;
            }
          }
        }
        break;
      }
    }

    const claimable = Math.max(0, vestedAmount - schedule.claimedAmount);
    const progress = schedule.totalAmount > 0 ? (vestedAmount / schedule.totalAmount) * 100 : 0;

    schedules.push({
      ...schedule,
      vestedAmount,
      claimable,
      progress: Math.min(100, progress),
    });
  }

  res.json({ beneficiary, schedules });
});

router.post('/vesting/claim', verifyAuth, (req, res) => {
  const { scheduleId, beneficiary } = req.body;

  if (!scheduleId) return res.status(400).json({ error: 'Schedule ID is required' });

  const schedule = vestingSchedules.get(scheduleId);
  if (!schedule) return res.status(404).json({ error: 'Vesting schedule not found' });
  if (schedule.beneficiary !== beneficiary) return res.status(403).json({ error: 'Unauthorized' });
  if (schedule.status !== 'active') return res.status(400).json({ error: 'Schedule is not active' });

  const now = Math.floor(Date.now() / 1000);
  let vestedAmount = 0;

  switch (schedule.type) {
    case 'linear': {
      if (now >= schedule.endTime) vestedAmount = schedule.totalAmount;
      else if (now > schedule.startTime) {
        vestedAmount = (schedule.totalAmount * (now - schedule.startTime)) / (schedule.endTime - schedule.startTime);
      }
      break;
    }
    case 'cliff': {
      if (now < schedule.cliffEnd) vestedAmount = 0;
      else if (now >= schedule.endTime) vestedAmount = schedule.totalAmount;
      else vestedAmount = (schedule.totalAmount * (now - schedule.cliffEnd)) / (schedule.endTime - schedule.cliffEnd);
      break;
    }
    case 'graded': {
      if (now >= schedule.endTime) vestedAmount = schedule.totalAmount;
      else if (now > schedule.startTime) {
        const intervalDuration = schedule.durationSeconds / schedule.intervals;
        const completedIntervals = Math.floor((now - schedule.startTime) / intervalDuration);
        vestedAmount = schedule.amountPerInterval * completedIntervals;
      }
      break;
    }
    case 'milestone': {
      if (schedule.milestones) {
        for (const ms of schedule.milestones) {
          if (ms.completedAt) vestedAmount += (schedule.totalAmount * ms.percentUnlock) / 100;
        }
      }
      break;
    }
  }

  const claimable = Math.max(0, vestedAmount - schedule.claimedAmount);
  if (claimable <= 0) return res.status(400).json({ error: 'No tokens available for claiming' });

  schedule.claimedAmount += claimable;
  if (schedule.claimedAmount >= schedule.totalAmount) {
    schedule.status = 'completed';
  }
  vestingSchedules.set(scheduleId, schedule);

  logger.info('Vesting claimed', { scheduleId, claimable, beneficiary });

  res.json({
    success: true,
    scheduleId,
    claimedAmount: claimable,
    totalClaimed: schedule.claimedAmount,
    remaining: schedule.totalAmount - schedule.claimedAmount,
  });
});

// ============================
// DISTRIBUTION ROUTES
// ============================

router.get('/distribution/schedule/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;
  const now = Math.floor(Date.now() / 1000);

  const distributions = [];
  let totalPending = 0;
  let totalExecuted = 0;

  for (const [, dist] of distributionSchedules) {
    if (dist.estateId !== estateId) continue;

    distributions.push({
      ...dist,
      isExecutable: dist.status === 'pending' && (!dist.unlockTime || now >= dist.unlockTime),
    });

    if (dist.status === 'pending') totalPending += dist.amount;
    if (dist.status === 'executed') totalExecuted += dist.amount;
  }

  distributions.sort((a, b) => b.createdAt - a.createdAt);

  res.json({
    estateId,
    distributions,
    summary: {
      total: distributions.length,
      pending: distributions.filter(d => d.status === 'pending').length,
      executed: distributions.filter(d => d.status === 'executed').length,
      totalPendingAmount: totalPending,
      totalExecutedAmount: totalExecuted,
    },
  });
});

export default router;
