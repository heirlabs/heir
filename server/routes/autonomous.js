import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('AutonomousRoutes');

const estateStrategies = new Map();
const estateRebalances = new Map();
const estateAllocations = new Map();
const estateHealth = new Map();
const estateAlerts = new Map();
const circuitBreakers = new Map();

const STRATEGY_TYPES = {
  conservative: {
    id: 'conservative', name: 'Conservative',
    allocations: { stablecoins: 0.60, blueChip: 0.30, yield: 0.10 },
    maxDrawdown: 0.05, rebalanceThreshold: 0.03,
  },
  balanced: {
    id: 'balanced', name: 'Balanced',
    allocations: { stablecoins: 0.40, blueChip: 0.40, yield: 0.20 },
    maxDrawdown: 0.15, rebalanceThreshold: 0.05,
  },
  growth: {
    id: 'growth', name: 'Growth',
    allocations: { stablecoins: 0.20, blueChip: 0.50, yield: 0.30 },
    maxDrawdown: 0.25, rebalanceThreshold: 0.07,
  },
  defensive: {
    id: 'defensive', name: 'Defensive',
    allocations: { stablecoins: 0.80, blueChip: 0.15, yield: 0.05 },
    maxDrawdown: 0.03, rebalanceThreshold: 0.02,
  },
};

router.get('/status/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;

  const strategy = estateStrategies.get(estateId);
  const breaker = circuitBreakers.get(estateId);
  const rebalanceHistory = estateRebalances.get(estateId) || [];
  const alerts = (estateAlerts.get(estateId) || []).filter(a => !a.acknowledged);

  res.json({
    estateId,
    automationActive: strategy?.status === 'active',
    strategy: strategy || null,
    circuitBreaker: breaker || { active: false },
    rebalanceCount: rebalanceHistory.length,
    activeAlerts: alerts.length,
    timestamp: Date.now(),
  });
});

router.post('/strategy/select', verifyAuth, (req, res) => {
  const { estateId, strategyId, customAllocations, riskProfile } = req.body;

  if (!estateId) {
    return res.status(400).json({ error: 'estateId is required' });
  }

  let strategy;
  if (strategyId === 'custom' && customAllocations) {
    const total = Object.values(customAllocations).reduce((a, b) => a + b, 0);
    if (Math.abs(total - 1) > 0.01) {
      return res.status(400).json({ error: 'Custom allocations must sum to 100%' });
    }
    strategy = {
      id: 'custom', name: 'Custom', allocations: customAllocations,
      maxDrawdown: riskProfile?.maxDrawdown || 0.15,
      rebalanceThreshold: riskProfile?.rebalanceThreshold || 0.05,
    };
  } else {
    strategy = STRATEGY_TYPES[strategyId];
    if (!strategy) {
      return res.status(400).json({ error: `Unknown strategy: ${strategyId}` });
    }
  }

  const entry = {
    strategy,
    status: 'active',
    activatedAt: Date.now(),
    riskProfile: riskProfile || { riskTolerance: strategyId },
  };

  estateStrategies.set(estateId, entry);

  logger.info('Strategy selected', { estateId, strategyId: strategy.id });

  res.json({
    success: true,
    estateId,
    strategy: entry,
  });
});

router.post('/strategy/pause', verifyAuth, (req, res) => {
  const { estateId } = req.body;

  if (!estateId) {
    return res.status(400).json({ error: 'estateId is required' });
  }

  const current = estateStrategies.get(estateId);
  if (!current) {
    return res.status(404).json({ error: 'No active strategy for this estate' });
  }

  current.status = 'paused';
  current.pausedAt = Date.now();
  estateStrategies.set(estateId, current);

  logger.info('Strategy paused', { estateId });

  res.json({ success: true, estateId, strategy: current });
});

router.post('/strategy/resume', verifyAuth, (req, res) => {
  const { estateId } = req.body;

  if (!estateId) {
    return res.status(400).json({ error: 'estateId is required' });
  }

  const current = estateStrategies.get(estateId);
  if (!current) {
    return res.status(404).json({ error: 'No strategy for this estate' });
  }
  if (current.status !== 'paused') {
    return res.status(400).json({ error: 'Strategy is not paused' });
  }

  const breaker = circuitBreakers.get(estateId);
  if (breaker?.active) {
    return res.status(400).json({ error: 'Cannot resume while circuit breaker is active' });
  }

  current.status = 'active';
  current.resumedAt = Date.now();
  estateStrategies.set(estateId, current);

  logger.info('Strategy resumed', { estateId });

  res.json({ success: true, estateId, strategy: current });
});

router.get('/strategy/performance/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;

  const strategy = estateStrategies.get(estateId);
  if (!strategy) {
    return res.json({ estateId, performance: null, message: 'No active strategy' });
  }

  const activeDurationMs = Date.now() - (strategy.activatedAt || Date.now());
  const activeDays = activeDurationMs / (24 * 60 * 60 * 1000);

  const performance = {
    strategyId: strategy.strategy.id,
    strategyName: strategy.strategy.name,
    activeDays: Math.floor(activeDays),
    status: strategy.status,
    allocations: strategy.strategy.allocations,
    maxDrawdown: strategy.strategy.maxDrawdown,
    timestamp: Date.now(),
  };

  res.json({ estateId, performance });
});

router.post('/rebalance/check', verifyAuth, (req, res) => {
  const { estateId, portfolio, thresholds } = req.body;

  if (!estateId || !portfolio) {
    return res.status(400).json({ error: 'estateId and portfolio are required' });
  }

  const driftThreshold = thresholds?.driftPercentage || 0.05;
  const targetAllocations = portfolio.targetAllocations || {};
  const assets = portfolio.assets || [];
  const totalValue = portfolio.totalValue || 0;

  const triggers = [];
  const categoryValues = {};
  for (const asset of assets) {
    const cat = asset.category || 'blueChip';
    categoryValues[cat] = (categoryValues[cat] || 0) + asset.value;
  }

  for (const [cat, targetWeight] of Object.entries(targetAllocations)) {
    const currentWeight = totalValue > 0 ? (categoryValues[cat] || 0) / totalValue : 0;
    const drift = Math.abs(currentWeight - targetWeight);

    if (drift > driftThreshold) {
      triggers.push({
        type: 'threshold',
        asset: cat,
        currentWeight,
        targetWeight,
        drift,
        severity: drift > driftThreshold * 2 ? 'high' : 'medium',
      });
    }
  }

  const rebalanceHistory = estateRebalances.get(estateId) || [];
  const lastRebalance = rebalanceHistory.length > 0
    ? rebalanceHistory[rebalanceHistory.length - 1].executedAt
    : 0;
  const timePeriod = thresholds?.timePeriodMs || 7 * 24 * 60 * 60 * 1000;

  if (lastRebalance > 0 && (Date.now() - lastRebalance) > timePeriod) {
    triggers.push({
      type: 'time_based',
      timeSinceLastMs: Date.now() - lastRebalance,
      periodMs: timePeriod,
      severity: 'low',
    });
  }

  res.json({
    estateId,
    needsRebalance: triggers.length > 0,
    triggers,
    timestamp: Date.now(),
  });
});

router.post('/rebalance/execute', verifyAuth, (req, res) => {
  const { estateId, portfolio, targetWeights } = req.body;

  if (!estateId || !portfolio || !targetWeights) {
    return res.status(400).json({ error: 'estateId, portfolio, and targetWeights are required' });
  }

  const breaker = circuitBreakers.get(estateId);
  if (breaker?.active) {
    return res.status(403).json({ error: 'Circuit breaker active - rebalancing disabled' });
  }

  const totalValue = portfolio.totalValue || 0;
  const categoryValues = {};
  for (const asset of (portfolio.assets || [])) {
    const cat = asset.category || 'blueChip';
    categoryValues[cat] = (categoryValues[cat] || 0) + asset.value;
  }

  const trades = [];
  for (const [cat, targetWeight] of Object.entries(targetWeights)) {
    const currentValue = categoryValues[cat] || 0;
    const targetValue = totalValue * targetWeight;
    const diff = targetValue - currentValue;

    if (Math.abs(diff) < 10) continue;

    trades.push({
      category: cat,
      direction: diff > 0 ? 'buy' : 'sell',
      amount: Math.abs(diff),
      currentWeight: totalValue > 0 ? currentValue / totalValue : 0,
      targetWeight,
    });
  }

  const result = {
    id: `rebalance_${Date.now()}`,
    estateId,
    trades,
    totalTradeVolume: trades.reduce((s, t) => s + t.amount, 0),
    status: 'executed',
    executedAt: Date.now(),
    previousAllocations: Object.fromEntries(
      Object.keys(targetWeights).map(k => [k, totalValue > 0 ? (categoryValues[k] || 0) / totalValue : 0]),
    ),
    newAllocations: targetWeights,
  };

  const history = estateRebalances.get(estateId) || [];
  history.push(result);
  estateRebalances.set(estateId, history);

  logger.info('Rebalance executed', { estateId, tradeCount: trades.length });

  res.json({ success: true, result });
});

router.get('/rebalance/history/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;
  const history = estateRebalances.get(estateId) || [];
  const limit = parseInt(req.query.limit) || 50;

  res.json({
    estateId,
    history: history.slice(-limit),
    total: history.length,
  });
});

router.get('/allocation/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;
  const allocation = estateAllocations.get(estateId);

  res.json({
    estateId,
    allocation: allocation || null,
    timestamp: Date.now(),
  });
});

router.post('/allocation/adjust', verifyAuth, (req, res) => {
  const { estateId, beneficiaries, estate, marketData, constraints } = req.body;

  if (!estateId || !beneficiaries || !estate) {
    return res.status(400).json({ error: 'estateId, beneficiaries, and estate are required' });
  }

  const breaker = circuitBreakers.get(estateId);
  if (breaker?.active) {
    return res.status(403).json({ error: 'Circuit breaker active - allocation adjustments disabled' });
  }

  const totalValue = estate.totalValue || 0;
  const assessments = beneficiaries.map(b => {
    const age = b.age || 30;
    const timeHorizon = b.timeHorizon || Math.max(1, 65 - age);
    const needsScore = Math.max(0, Math.min(1,
      (age < 40 ? 0.6 : age < 60 ? 0.4 : 0.3) * 0.4 +
      (Math.min(1, timeHorizon / 30)) * 0.3 +
      (b.urgency === 'high' ? 0.3 : b.urgency === 'low' ? 0.1 : 0.2),
    ));

    return { beneficiaryId: b.id, name: b.name, age, needsScore, timeHorizon };
  });

  const totalScore = assessments.reduce((s, a) => s + a.needsScore, 0);
  const allocations = assessments.map(a => {
    let pct = totalScore > 0 ? a.needsScore / totalScore : 1 / assessments.length;

    if (constraints?.[a.beneficiaryId]) {
      const { min, max } = constraints[a.beneficiaryId];
      pct = Math.max(min || 0, Math.min(max || 1, pct));
    }

    return {
      beneficiaryId: a.beneficiaryId,
      name: a.name,
      percentage: pct,
      value: totalValue * pct,
      assessment: a,
    };
  });

  const allocationResult = {
    estateId,
    allocations,
    totalValue,
    timestamp: Date.now(),
  };

  estateAllocations.set(estateId, allocationResult);

  logger.info('Allocation adjusted', { estateId, beneficiaryCount: allocations.length });

  res.json({ success: true, allocation: allocationResult });
});

router.get('/health/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;

  const strategy = estateStrategies.get(estateId);
  const breaker = circuitBreakers.get(estateId);
  const alerts = (estateAlerts.get(estateId) || []).filter(a => !a.acknowledged);

  const checks = {
    portfolio: { status: 'healthy', issues: [] },
    contracts: { status: 'healthy', issues: [] },
    strategies: strategy ? { status: 'healthy', issues: [] } : { status: 'warning', issues: [{ message: 'No active strategy' }] },
    gas: { status: 'healthy', issues: [] },
  };

  const overallStatus = breaker?.active
    ? 'emergency'
    : Object.values(checks).some(c => c.status === 'critical')
      ? 'critical'
      : Object.values(checks).some(c => c.status === 'warning')
        ? 'warning'
        : 'healthy';

  res.json({
    estateId,
    status: overallStatus,
    checks,
    circuitBreaker: breaker || { active: false },
    activeAlertCount: alerts.length,
    timestamp: Date.now(),
  });
});

router.get('/alerts/:estateId', verifyAuth, (req, res) => {
  const { estateId } = req.params;
  const all = estateAlerts.get(estateId) || [];
  const activeOnly = req.query.active === 'true';
  const filtered = activeOnly ? all.filter(a => !a.acknowledged) : all;
  const limit = parseInt(req.query.limit) || 50;

  res.json({
    estateId,
    alerts: filtered.slice(-limit),
    total: all.length,
    activeCount: all.filter(a => !a.acknowledged).length,
  });
});

router.post('/circuit-breaker/trigger', verifyAuth, (req, res) => {
  const { estateId, reason } = req.body;

  if (!estateId || !reason) {
    return res.status(400).json({ error: 'estateId and reason are required' });
  }

  const breaker = {
    active: true,
    reason,
    triggeredAt: Date.now(),
    estateId,
  };

  circuitBreakers.set(estateId, breaker);

  const current = estateStrategies.get(estateId);
  if (current && current.status === 'active') {
    current.status = 'paused';
    current.pausedAt = Date.now();
    current.pausedByCircuitBreaker = true;
    estateStrategies.set(estateId, current);
  }

  const alert = {
    id: `alert_cb_${Date.now()}`,
    level: 'emergency',
    title: 'Circuit Breaker Triggered',
    message: `All automation paused: ${reason}`,
    source: 'circuit_breaker',
    acknowledged: false,
    createdAt: Date.now(),
  };

  const alerts = estateAlerts.get(estateId) || [];
  alerts.push(alert);
  estateAlerts.set(estateId, alerts);

  logger.warn('Circuit breaker triggered', { estateId, reason });

  res.json({ success: true, circuitBreaker: breaker });
});

router.post('/circuit-breaker/reset', verifyAuth, (req, res) => {
  const { estateId } = req.body;

  if (!estateId) {
    return res.status(400).json({ error: 'estateId is required' });
  }

  const breaker = circuitBreakers.get(estateId);
  if (!breaker || !breaker.active) {
    return res.status(400).json({ error: 'No active circuit breaker for this estate' });
  }

  breaker.active = false;
  breaker.resolvedAt = Date.now();
  breaker.durationMs = Date.now() - breaker.triggeredAt;
  circuitBreakers.set(estateId, breaker);

  const current = estateStrategies.get(estateId);
  if (current?.pausedByCircuitBreaker) {
    current.status = 'active';
    current.resumedAt = Date.now();
    delete current.pausedByCircuitBreaker;
    estateStrategies.set(estateId, current);
  }

  logger.info('Circuit breaker reset', { estateId, durationMs: breaker.durationMs });

  res.json({ success: true, circuitBreaker: breaker });
});

export default router;
