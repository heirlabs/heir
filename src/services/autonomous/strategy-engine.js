import { analytics } from '../analytics.js';

const STRATEGY_TYPES = {
  CONSERVATIVE: {
    id: 'conservative',
    name: 'Conservative',
    allocations: { stablecoins: 0.60, blueChip: 0.30, yield: 0.10 },
    maxDrawdown: 0.05,
    rebalanceThreshold: 0.03,
    description: 'Capital preservation with modest yield generation',
  },
  BALANCED: {
    id: 'balanced',
    name: 'Balanced',
    allocations: { stablecoins: 0.40, blueChip: 0.40, yield: 0.20 },
    maxDrawdown: 0.15,
    rebalanceThreshold: 0.05,
    description: 'Blend of stability and growth potential',
  },
  GROWTH: {
    id: 'growth',
    name: 'Growth',
    allocations: { stablecoins: 0.20, blueChip: 0.50, yield: 0.30 },
    maxDrawdown: 0.25,
    rebalanceThreshold: 0.07,
    description: 'Aggressive growth with higher volatility tolerance',
  },
  DEFENSIVE: {
    id: 'defensive',
    name: 'Defensive',
    allocations: { stablecoins: 0.80, blueChip: 0.15, yield: 0.05 },
    maxDrawdown: 0.03,
    rebalanceThreshold: 0.02,
    description: 'Emergency capital protection during market downturns',
  },
};

const CONDITION_THRESHOLDS = {
  BULLISH_MOMENTUM: 0.02,
  BEARISH_MOMENTUM: -0.02,
  HIGH_VOLATILITY: 0.04,
  CRASH_THRESHOLD: -0.10,
  RECOVERY_THRESHOLD: 0.05,
};

const SCORING_WEIGHTS = {
  conservative: { safety: 0.6, growth: 0.2, gasEfficiency: 0.2 },
  balanced: { safety: 0.35, growth: 0.4, gasEfficiency: 0.25 },
  growth: { safety: 0.2, growth: 0.55, gasEfficiency: 0.25 },
  defensive: { safety: 0.7, growth: 0.1, gasEfficiency: 0.2 },
};

export class StrategyEngine {
  constructor() {
    this.activeStrategies = new Map();
    this.strategyHistory = new Map();
    this.performanceCache = new Map();
  }

  evaluateConditions(marketData) {
    const { prices, volumes, timestamps } = marketData;

    const sma20 = this._calculateSMA(prices, 20);
    const sma50 = this._calculateSMA(prices, 50);
    const currentPrice = prices[prices.length - 1];
    const previousPrice = prices[prices.length - 2] || currentPrice;
    const priceChange = (currentPrice - previousPrice) / previousPrice;

    const volatility = this._calculateVolatility(prices, 20);
    const momentum = this._calculateMomentum(prices, 14);
    const rsi = this._calculateRSI(prices, 14);
    const volumeChange = volumes.length >= 2
      ? (volumes[volumes.length - 1] - volumes[volumes.length - 2]) / volumes[volumes.length - 2]
      : 0;

    const conditions = [];

    if (sma20 > sma50 && momentum > CONDITION_THRESHOLDS.BULLISH_MOMENTUM) {
      conditions.push('bullish');
    }
    if (sma20 < sma50 && momentum < CONDITION_THRESHOLDS.BEARISH_MOMENTUM) {
      conditions.push('bearish');
    }
    if (volatility > CONDITION_THRESHOLDS.HIGH_VOLATILITY) {
      conditions.push('volatile');
    }
    if (volatility <= CONDITION_THRESHOLDS.HIGH_VOLATILITY && Math.abs(momentum) < 0.01) {
      conditions.push('stable');
    }
    if (priceChange <= CONDITION_THRESHOLDS.CRASH_THRESHOLD) {
      conditions.push('crash');
    }
    if (priceChange >= CONDITION_THRESHOLDS.RECOVERY_THRESHOLD && conditions.includes('bearish') === false) {
      conditions.push('recovery');
    }

    return {
      conditions,
      metrics: {
        sma20,
        sma50,
        volatility,
        momentum,
        rsi,
        volumeChange,
        currentPrice,
        priceChange,
      },
      timestamp: Date.now(),
    };
  }

  selectStrategy(conditions, riskProfile) {
    const { conditions: activeConditions, metrics } = conditions;
    const riskTolerance = riskProfile?.riskTolerance || 'balanced';
    const customAllocations = riskProfile?.customAllocations;

    if (activeConditions.includes('crash')) {
      return {
        strategy: STRATEGY_TYPES.DEFENSIVE,
        reason: 'Market crash detected - activating defensive posture',
        confidence: 0.95,
        suggestedActions: ['rebalance', 'hedge'],
        metrics,
      };
    }

    const candidates = Object.values(STRATEGY_TYPES).filter(s => s.id !== 'defensive');
    if (customAllocations) {
      candidates.push({
        id: 'custom',
        name: 'Custom',
        allocations: customAllocations,
        maxDrawdown: riskProfile.maxDrawdown || 0.15,
        rebalanceThreshold: riskProfile.rebalanceThreshold || 0.05,
        description: 'User-defined allocation strategy',
      });
    }

    const weights = SCORING_WEIGHTS[riskTolerance] || SCORING_WEIGHTS.balanced;
    let bestScore = -Infinity;
    let bestStrategy = null;

    for (const strategy of candidates) {
      const safetyScore = this._scoreSafety(strategy, activeConditions, metrics);
      const growthScore = this._scoreGrowth(strategy, activeConditions, metrics);
      const gasScore = this._scoreGasEfficiency(strategy);

      const totalScore = (safetyScore * weights.safety) +
        (growthScore * weights.growth) +
        (gasScore * weights.gasEfficiency);

      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestStrategy = strategy;
      }
    }

    const suggestedActions = this._determineSuggestedActions(activeConditions, bestStrategy);

    return {
      strategy: bestStrategy,
      reason: this._generateReason(activeConditions, bestStrategy, riskTolerance),
      confidence: Math.min(0.95, 0.5 + bestScore * 0.3),
      score: bestScore,
      suggestedActions,
      metrics,
    };
  }

  executeActions(strategy, portfolio) {
    const { suggestedActions } = strategy;
    const results = [];
    const timestamp = Date.now();

    for (const action of suggestedActions) {
      switch (action) {
        case 'rebalance': {
          const targetAllocations = strategy.strategy.allocations;
          const currentAllocations = this._computeCurrentAllocations(portfolio);
          const trades = this._computeRebalanceTrades(currentAllocations, targetAllocations, portfolio.totalValue);

          results.push({
            action: 'rebalance',
            trades,
            estimatedImpact: trades.reduce((sum, t) => sum + Math.abs(t.amount), 0),
            timestamp,
          });
          break;
        }
        case 'hedge': {
          const hedgeSize = portfolio.totalValue * 0.1;
          const hedgeAssets = this._selectHedgeAssets(portfolio);

          results.push({
            action: 'hedge',
            hedgeSize,
            hedgeAssets,
            timestamp,
          });
          break;
        }
        case 'accumulate': {
          const accumulationTargets = this._identifyAccumulationTargets(
            strategy.strategy.allocations,
            portfolio,
          );

          results.push({
            action: 'accumulate',
            targets: accumulationTargets,
            timestamp,
          });
          break;
        }
        case 'distribute': {
          const distributionPlan = this._createDistributionPlan(portfolio, strategy.strategy);

          results.push({
            action: 'distribute',
            plan: distributionPlan,
            timestamp,
          });
          break;
        }
      }
    }

    return {
      executed: results,
      strategyId: strategy.strategy.id,
      timestamp,
    };
  }

  monitorPerformance(portfolio, benchmarks) {
    const portfolioReturn = portfolio.totalValue > 0 && portfolio.initialValue > 0
      ? (portfolio.totalValue - portfolio.initialValue) / portfolio.initialValue
      : 0;

    const benchmarkReturns = {};
    for (const [name, benchmark] of Object.entries(benchmarks)) {
      benchmarkReturns[name] = benchmark.current > 0 && benchmark.initial > 0
        ? (benchmark.current - benchmark.initial) / benchmark.initial
        : 0;
    }

    const avgBenchmarkReturn = Object.values(benchmarkReturns).length > 0
      ? Object.values(benchmarkReturns).reduce((a, b) => a + b, 0) / Object.values(benchmarkReturns).length
      : 0;
    const alpha = portfolioReturn - avgBenchmarkReturn;

    const returns = portfolio.historicalValues && portfolio.historicalValues.length > 1
      ? portfolio.historicalValues.slice(1).map((v, i) =>
          (v - portfolio.historicalValues[i]) / portfolio.historicalValues[i],
        )
      : [];
    const portfolioVolatility = returns.length > 0
      ? Math.sqrt(returns.reduce((sum, r) => sum + r * r, 0) / returns.length) * Math.sqrt(252)
      : 0;

    const riskFreeRate = 0.04;
    const sharpeRatio = portfolioVolatility > 0
      ? (portfolioReturn - riskFreeRate) / portfolioVolatility
      : 0;

    const maxDrawdown = this._calculateMaxDrawdown(portfolio.historicalValues || [portfolio.totalValue]);

    const report = {
      portfolioReturn,
      benchmarkReturns,
      alpha,
      sharpeRatio,
      maxDrawdown,
      volatility: portfolioVolatility,
      totalValue: portfolio.totalValue,
      timestamp: Date.now(),
    };

    const estateId = portfolio.estateId;
    if (estateId) {
      const history = this.performanceCache.get(estateId) || [];
      history.push(report);
      if (history.length > 365) history.shift();
      this.performanceCache.set(estateId, history);
    }

    analytics.track('strategy_performance_monitored', {
      estateId,
      portfolioReturn,
      alpha,
      sharpeRatio,
      maxDrawdown,
    });

    return report;
  }

  getActiveStrategy(estateId) {
    return this.activeStrategies.get(estateId) || null;
  }

  pauseStrategy(estateId) {
    const active = this.activeStrategies.get(estateId);
    if (!active) {
      return { success: false, reason: 'No active strategy found' };
    }

    active.status = 'paused';
    active.pausedAt = Date.now();
    this.activeStrategies.set(estateId, active);

    const history = this.strategyHistory.get(estateId) || [];
    history.push({ action: 'paused', timestamp: Date.now(), strategyId: active.strategy.id });
    this.strategyHistory.set(estateId, history);

    analytics.track('strategy_paused', { estateId, strategyId: active.strategy.id });

    return { success: true, strategy: active };
  }

  resumeStrategy(estateId) {
    const active = this.activeStrategies.get(estateId);
    if (!active) {
      return { success: false, reason: 'No strategy found to resume' };
    }
    if (active.status !== 'paused') {
      return { success: false, reason: 'Strategy is not paused' };
    }

    active.status = 'active';
    active.resumedAt = Date.now();
    this.activeStrategies.set(estateId, active);

    const history = this.strategyHistory.get(estateId) || [];
    history.push({ action: 'resumed', timestamp: Date.now(), strategyId: active.strategy.id });
    this.strategyHistory.set(estateId, history);

    analytics.track('strategy_resumed', { estateId, strategyId: active.strategy.id });

    return { success: true, strategy: active };
  }

  activateStrategy(estateId, strategySelection) {
    const entry = {
      strategy: strategySelection.strategy,
      reason: strategySelection.reason,
      confidence: strategySelection.confidence,
      status: 'active',
      activatedAt: Date.now(),
    };

    this.activeStrategies.set(estateId, entry);

    const history = this.strategyHistory.get(estateId) || [];
    history.push({
      action: 'activated',
      timestamp: Date.now(),
      strategyId: entry.strategy.id,
      reason: entry.reason,
    });
    this.strategyHistory.set(estateId, history);

    analytics.track('strategy_activated', {
      estateId,
      strategyId: entry.strategy.id,
      confidence: entry.confidence,
    });

    return { success: true, strategy: entry };
  }

  getStrategyHistory(estateId) {
    return this.strategyHistory.get(estateId) || [];
  }

  getPerformanceHistory(estateId) {
    return this.performanceCache.get(estateId) || [];
  }

  getAvailableStrategies() {
    return Object.values(STRATEGY_TYPES);
  }

  _calculateSMA(prices, period) {
    if (prices.length < period) {
      return prices.reduce((a, b) => a + b, 0) / prices.length;
    }
    const window = prices.slice(-period);
    return window.reduce((a, b) => a + b, 0) / period;
  }

  _calculateVolatility(prices, period) {
    const window = prices.slice(-Math.min(period, prices.length));
    if (window.length < 2) return 0;

    const returns = [];
    for (let i = 1; i < window.length; i++) {
      returns.push((window[i] - window[i - 1]) / window[i - 1]);
    }

    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length;
    return Math.sqrt(variance);
  }

  _calculateMomentum(prices, period) {
    if (prices.length < period + 1) return 0;
    const current = prices[prices.length - 1];
    const past = prices[prices.length - 1 - period];
    return (current - past) / past;
  }

  _calculateRSI(prices, period) {
    if (prices.length < period + 1) return 50;

    let gains = 0;
    let losses = 0;
    const lookback = Math.min(period, prices.length - 1);

    for (let i = prices.length - lookback; i < prices.length; i++) {
      const change = prices[i] - prices[i - 1];
      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }

    const avgGain = gains / lookback;
    const avgLoss = losses / lookback;

    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  }

  _calculateMaxDrawdown(values) {
    if (values.length < 2) return 0;

    let peak = values[0];
    let maxDD = 0;

    for (const value of values) {
      if (value > peak) peak = value;
      const drawdown = (peak - value) / peak;
      if (drawdown > maxDD) maxDD = drawdown;
    }

    return maxDD;
  }

  _scoreSafety(strategy, conditions, metrics) {
    let score = strategy.allocations.stablecoins;

    if (conditions.includes('volatile')) {
      score += strategy.allocations.stablecoins * 0.3;
    }
    if (conditions.includes('crash')) {
      score += strategy.allocations.stablecoins * 0.5;
    }
    if (conditions.includes('stable')) {
      score += 0.1;
    }

    score -= strategy.maxDrawdown * 0.5;

    return Math.max(0, Math.min(1, score));
  }

  _scoreGrowth(strategy, conditions, metrics) {
    let score = strategy.allocations.blueChip * 0.5 + strategy.allocations.yield * 0.5;

    if (conditions.includes('bullish')) {
      score += (strategy.allocations.blueChip + strategy.allocations.yield) * 0.3;
    }
    if (conditions.includes('recovery')) {
      score += strategy.allocations.blueChip * 0.2;
    }
    if (conditions.includes('bearish')) {
      score -= strategy.allocations.yield * 0.3;
    }

    if (metrics.rsi > 70) score -= 0.1;
    if (metrics.rsi < 30) score += 0.15;

    return Math.max(0, Math.min(1, score));
  }

  _scoreGasEfficiency(strategy) {
    const numAssetClasses = Object.values(strategy.allocations).filter(v => v > 0).length;
    return 1 - (numAssetClasses * 0.15);
  }

  _determineSuggestedActions(conditions, strategy) {
    const actions = [];

    if (conditions.includes('crash')) {
      actions.push('rebalance', 'hedge');
    } else if (conditions.includes('bullish')) {
      actions.push('accumulate');
    } else if (conditions.includes('bearish')) {
      actions.push('rebalance', 'hedge');
    } else if (conditions.includes('recovery')) {
      actions.push('accumulate', 'rebalance');
    } else {
      actions.push('rebalance');
    }

    return [...new Set(actions)];
  }

  _generateReason(conditions, strategy, riskTolerance) {
    const conditionStr = conditions.join(', ');
    return `Selected ${strategy.name} strategy for ${riskTolerance} risk profile under ${conditionStr || 'neutral'} market conditions`;
  }

  _computeCurrentAllocations(portfolio) {
    const total = portfolio.totalValue || 1;
    const allocations = {};

    for (const asset of (portfolio.assets || [])) {
      const category = asset.category || 'blueChip';
      allocations[category] = (allocations[category] || 0) + (asset.value / total);
    }

    return allocations;
  }

  _computeRebalanceTrades(current, target, totalValue) {
    const trades = [];

    for (const [category, targetWeight] of Object.entries(target)) {
      const currentWeight = current[category] || 0;
      const diff = targetWeight - currentWeight;

      if (Math.abs(diff) > 0.005) {
        trades.push({
          category,
          direction: diff > 0 ? 'buy' : 'sell',
          amount: Math.abs(diff * totalValue),
          fromWeight: currentWeight,
          toWeight: targetWeight,
        });
      }
    }

    return trades;
  }

  _selectHedgeAssets(portfolio) {
    const stablecoins = (portfolio.assets || []).filter(a => a.category === 'stablecoins');
    if (stablecoins.length > 0) {
      return stablecoins.map(a => ({ symbol: a.symbol, weight: 0.5 / stablecoins.length }));
    }
    return [{ symbol: 'USDC', weight: 0.5 }, { symbol: 'USDT', weight: 0.5 }];
  }

  _identifyAccumulationTargets(targetAllocations, portfolio) {
    const current = this._computeCurrentAllocations(portfolio);
    const targets = [];

    for (const [category, targetWeight] of Object.entries(targetAllocations)) {
      const currentWeight = current[category] || 0;
      if (currentWeight < targetWeight * 0.9) {
        targets.push({
          category,
          currentWeight,
          targetWeight,
          deficit: targetWeight - currentWeight,
        });
      }
    }

    return targets.sort((a, b) => b.deficit - a.deficit);
  }

  _createDistributionPlan(portfolio, strategy) {
    const yieldEarnings = portfolio.totalValue * (strategy.allocations.yield * 0.05);
    return {
      totalDistributable: yieldEarnings,
      reinvestRatio: 0.7,
      distributeRatio: 0.3,
      reinvestAmount: yieldEarnings * 0.7,
      distributeAmount: yieldEarnings * 0.3,
    };
  }
}

export const strategyEngine = new StrategyEngine();
export { STRATEGY_TYPES, CONDITION_THRESHOLDS };
