import { analytics } from '../analytics.js';

const TRIGGER_TYPES = {
  THRESHOLD: 'threshold',
  TIME_BASED: 'time_based',
  EVENT_BASED: 'event_based',
};

const DEFAULT_THRESHOLDS = {
  driftPercentage: 0.05,
  timePeriodMs: 7 * 24 * 60 * 60 * 1000, // weekly
  volatilitySpike: 0.08,
  maxSlippage: 0.005,
  minTradeSize: 10,
};

export class AutoRebalancer {
  constructor() {
    this.rebalanceHistory = new Map();
    this.pendingRebalances = new Map();
    this.thresholdConfigs = new Map();
  }

  checkRebalanceTriggers(portfolio, thresholds = {}) {
    const config = { ...DEFAULT_THRESHOLDS, ...thresholds };
    const triggers = [];

    const currentAllocations = this._computeAllocations(portfolio);
    const targetAllocations = portfolio.targetAllocations || {};

    for (const [asset, targetWeight] of Object.entries(targetAllocations)) {
      const currentWeight = currentAllocations[asset] || 0;
      const drift = Math.abs(currentWeight - targetWeight);

      if (drift > config.driftPercentage) {
        triggers.push({
          type: TRIGGER_TYPES.THRESHOLD,
          asset,
          currentWeight,
          targetWeight,
          drift,
          threshold: config.driftPercentage,
          severity: drift > config.driftPercentage * 2 ? 'high' : 'medium',
        });
      }
    }

    const lastRebalance = this._getLastRebalanceTime(portfolio.estateId);
    const timeSinceRebalance = Date.now() - lastRebalance;
    if (lastRebalance > 0 && timeSinceRebalance > config.timePeriodMs) {
      triggers.push({
        type: TRIGGER_TYPES.TIME_BASED,
        timeSinceLastMs: timeSinceRebalance,
        periodMs: config.timePeriodMs,
        severity: timeSinceRebalance > config.timePeriodMs * 2 ? 'high' : 'low',
      });
    }

    if (portfolio.marketMetrics) {
      const { volatility, priceChange24h } = portfolio.marketMetrics;

      if (volatility > config.volatilitySpike) {
        triggers.push({
          type: TRIGGER_TYPES.EVENT_BASED,
          event: 'volatility_spike',
          value: volatility,
          threshold: config.volatilitySpike,
          severity: 'high',
        });
      }

      if (Math.abs(priceChange24h) > 0.1) {
        triggers.push({
          type: TRIGGER_TYPES.EVENT_BASED,
          event: 'major_price_move',
          value: priceChange24h,
          threshold: 0.1,
          severity: 'critical',
        });
      }
    }

    const needsRebalance = triggers.length > 0;
    const maxSeverity = triggers.reduce((max, t) => {
      const order = { low: 0, medium: 1, high: 2, critical: 3 };
      return order[t.severity] > order[max] ? t.severity : max;
    }, 'low');

    return {
      needsRebalance,
      triggers,
      severity: maxSeverity,
      timestamp: Date.now(),
    };
  }

  calculateOptimalWeights(portfolio, strategy) {
    const targetAllocations = strategy.allocations;
    const assets = portfolio.assets || [];
    const totalValue = portfolio.totalValue || 0;

    if (totalValue === 0) {
      return { weights: targetAllocations, adjustments: [] };
    }

    const categoryValues = {};
    for (const asset of assets) {
      const category = asset.category || 'blueChip';
      categoryValues[category] = (categoryValues[category] || 0) + asset.value;
    }

    const adjustedWeights = { ...targetAllocations };

    for (const [category, targetWeight] of Object.entries(adjustedWeights)) {
      const currentValue = categoryValues[category] || 0;
      const currentWeight = currentValue / totalValue;
      const diff = targetWeight - currentWeight;

      if (Math.abs(diff) > 0.10) {
        adjustedWeights[category] = currentWeight + (diff * 0.7);
      }
    }

    const weightSum = Object.values(adjustedWeights).reduce((a, b) => a + b, 0);
    if (weightSum > 0 && Math.abs(weightSum - 1) > 0.001) {
      for (const key of Object.keys(adjustedWeights)) {
        adjustedWeights[key] /= weightSum;
      }
    }

    const adjustments = [];
    for (const [category, weight] of Object.entries(adjustedWeights)) {
      const currentWeight = (categoryValues[category] || 0) / totalValue;
      if (Math.abs(weight - currentWeight) > 0.005) {
        adjustments.push({
          category,
          fromWeight: currentWeight,
          toWeight: weight,
          change: weight - currentWeight,
        });
      }
    }

    return {
      weights: adjustedWeights,
      adjustments: adjustments.sort((a, b) => Math.abs(b.change) - Math.abs(a.change)),
    };
  }

  executeRebalance(portfolio, targetWeights) {
    const totalValue = portfolio.totalValue || 0;
    const assets = portfolio.assets || [];
    const estateId = portfolio.estateId;

    const categoryValues = {};
    for (const asset of assets) {
      const category = asset.category || 'blueChip';
      categoryValues[category] = (categoryValues[category] || 0) + asset.value;
    }

    const trades = [];
    for (const [category, targetWeight] of Object.entries(targetWeights)) {
      const currentValue = categoryValues[category] || 0;
      const targetValue = totalValue * targetWeight;
      const diff = targetValue - currentValue;

      if (Math.abs(diff) < DEFAULT_THRESHOLDS.minTradeSize) continue;

      trades.push({
        id: `trade_${Date.now()}_${category}`,
        category,
        direction: diff > 0 ? 'buy' : 'sell',
        amount: Math.abs(diff),
        currentValue,
        targetValue,
        priority: Math.abs(diff) / totalValue,
      });
    }

    const optimizedTrades = this._optimizeTradeOrder(trades);
    const batchedTrades = this._batchTransactions(optimizedTrades);
    const slippageEstimates = optimizedTrades.map(t => ({
      ...t,
      estimatedSlippage: this._estimateTradeSlippage(t),
    }));

    const gasEstimate = this._estimateGasCosts(batchedTrades);

    const result = {
      id: `rebalance_${Date.now()}`,
      estateId,
      trades: slippageEstimates,
      batches: batchedTrades,
      gasEstimate,
      totalTradeVolume: trades.reduce((sum, t) => sum + t.amount, 0),
      estimatedTotalSlippage: slippageEstimates.reduce((sum, t) => sum + t.estimatedSlippage * t.amount, 0),
      status: 'executed',
      executedAt: Date.now(),
      previousAllocations: Object.fromEntries(
        Object.keys(targetWeights).map(k => [k, (categoryValues[k] || 0) / totalValue]),
      ),
      newAllocations: targetWeights,
    };

    const history = this.rebalanceHistory.get(estateId) || [];
    history.push(result);
    if (history.length > 100) history.shift();
    this.rebalanceHistory.set(estateId, history);

    analytics.track('rebalance_executed', {
      estateId,
      rebalanceId: result.id,
      tradeCount: trades.length,
      totalVolume: result.totalTradeVolume,
      totalSlippage: result.estimatedTotalSlippage,
      gasEstimate: gasEstimate.totalCostUSD,
    });

    return result;
  }

  minimizeSlippage(trades, liquidity) {
    const optimized = [];

    for (const trade of trades) {
      const assetLiquidity = liquidity[trade.category] || { depth: 1000000, spread: 0.001 };
      const tradeImpact = trade.amount / assetLiquidity.depth;

      if (tradeImpact > 0.05) {
        const numSplits = Math.ceil(tradeImpact / 0.03);
        const splitAmount = trade.amount / numSplits;
        const intervalMs = 60000;

        for (let i = 0; i < numSplits; i++) {
          optimized.push({
            ...trade,
            id: `${trade.id}_split_${i}`,
            amount: splitAmount,
            originalAmount: trade.amount,
            splitIndex: i,
            totalSplits: numSplits,
            scheduledDelay: i * intervalMs,
            estimatedSlippage: this._estimateSlippageForSize(splitAmount, assetLiquidity),
          });
        }
      } else {
        optimized.push({
          ...trade,
          estimatedSlippage: this._estimateSlippageForSize(trade.amount, assetLiquidity),
        });
      }
    }

    const sells = optimized.filter(t => t.direction === 'sell');
    const buys = optimized.filter(t => t.direction === 'buy');

    return [...sells, ...buys];
  }

  estimateRebalanceCost(portfolio, targetWeights) {
    const totalValue = portfolio.totalValue || 0;
    const assets = portfolio.assets || [];

    const categoryValues = {};
    for (const asset of assets) {
      const cat = asset.category || 'blueChip';
      categoryValues[cat] = (categoryValues[cat] || 0) + asset.value;
    }

    let totalTradeVolume = 0;
    let totalSlippageCost = 0;
    let tradeCount = 0;

    for (const [category, targetWeight] of Object.entries(targetWeights)) {
      const currentValue = categoryValues[category] || 0;
      const targetValue = totalValue * targetWeight;
      const diff = Math.abs(targetValue - currentValue);

      if (diff < DEFAULT_THRESHOLDS.minTradeSize) continue;

      totalTradeVolume += diff;
      totalSlippageCost += diff * 0.003;
      tradeCount++;
    }

    const estimatedGasPerTrade = 0.002 * totalValue * 0.001;
    const totalGasCost = tradeCount * estimatedGasPerTrade;

    return {
      totalTradeVolume,
      estimatedSlippage: totalSlippageCost,
      estimatedGasCost: totalGasCost,
      totalEstimatedCost: totalSlippageCost + totalGasCost,
      costAsPercentage: totalValue > 0 ? (totalSlippageCost + totalGasCost) / totalValue : 0,
      tradeCount,
      worthRebalancing: totalTradeVolume > (totalSlippageCost + totalGasCost) * 5,
    };
  }

  getRebalanceHistory(estateId) {
    return this.rebalanceHistory.get(estateId) || [];
  }

  setThresholds(estateId, thresholds) {
    const config = { ...DEFAULT_THRESHOLDS, ...thresholds };
    this.thresholdConfigs.set(estateId, config);

    analytics.track('rebalance_thresholds_updated', {
      estateId,
      driftPercentage: config.driftPercentage,
      timePeriodMs: config.timePeriodMs,
    });

    return config;
  }

  getThresholds(estateId) {
    return this.thresholdConfigs.get(estateId) || { ...DEFAULT_THRESHOLDS };
  }

  _computeAllocations(portfolio) {
    const total = portfolio.totalValue || 1;
    const allocations = {};

    for (const asset of (portfolio.assets || [])) {
      const category = asset.category || 'blueChip';
      allocations[category] = (allocations[category] || 0) + (asset.value / total);
    }

    return allocations;
  }

  _getLastRebalanceTime(estateId) {
    const history = this.rebalanceHistory.get(estateId) || [];
    if (history.length === 0) return 0;
    return history[history.length - 1].executedAt;
  }

  _optimizeTradeOrder(trades) {
    const sells = trades.filter(t => t.direction === 'sell').sort((a, b) => b.amount - a.amount);
    const buys = trades.filter(t => t.direction === 'buy').sort((a, b) => b.priority - a.priority);
    return [...sells, ...buys];
  }

  _batchTransactions(trades) {
    const maxBatchSize = 4;
    const batches = [];
    let current = [];

    for (const trade of trades) {
      current.push(trade);
      if (current.length >= maxBatchSize) {
        batches.push({
          id: `batch_${Date.now()}_${batches.length}`,
          trades: [...current],
          totalAmount: current.reduce((s, t) => s + t.amount, 0),
        });
        current = [];
      }
    }

    if (current.length > 0) {
      batches.push({
        id: `batch_${Date.now()}_${batches.length}`,
        trades: [...current],
        totalAmount: current.reduce((s, t) => s + t.amount, 0),
      });
    }

    return batches;
  }

  _estimateTradeSlippage(trade) {
    const baseSlippage = 0.001;
    const sizeMultiplier = Math.min(trade.amount / 100000, 1);
    return baseSlippage + (sizeMultiplier * 0.004);
  }

  _estimateSlippageForSize(amount, liquidity) {
    const impact = amount / liquidity.depth;
    return liquidity.spread + (impact * 0.5);
  }

  _estimateGasCosts(batches) {
    const baseCostPerBatch = 0.005;
    const perTradeCost = 0.002;

    let totalGas = 0;
    for (const batch of batches) {
      totalGas += baseCostPerBatch + (batch.trades.length * perTradeCost);
    }

    return {
      totalCostETH: totalGas,
      totalCostUSD: totalGas * 3000,
      batchCount: batches.length,
      gasPriceTier: totalGas < 0.01 ? 'low' : totalGas < 0.05 ? 'medium' : 'high',
    };
  }
}

export const autoRebalancer = new AutoRebalancer();
export { TRIGGER_TYPES, DEFAULT_THRESHOLDS };
