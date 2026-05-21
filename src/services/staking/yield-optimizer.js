import { fetchAllYields } from '../yield/index.js';
import { analytics } from '../analytics.js';
import { FeatureFlags } from '../../config/featureFlags.js';

const RISK_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

const PROTOCOL_RISK_SCORES = {
  'Aave V3': { score: 15, level: RISK_LEVELS.LOW, audited: true, tvlTier: 'A' },
  'Kamino Finance': { score: 30, level: RISK_LEVELS.LOW, audited: true, tvlTier: 'B' },
  'STON.fi': { score: 45, level: RISK_LEVELS.MEDIUM, audited: true, tvlTier: 'B' },
};

const CHAIN_RISK_PREMIUM = {
  ethereum: 0,
  base: 5,
  polygon: 5,
  solana: 10,
  ton: 20,
};

function computeRiskAdjustedReturn(apy, riskScore) {
  const riskMultiplier = 1 - riskScore / 100;
  return apy * riskMultiplier;
}

function computeCompoundReturn(principal, apy, months, compoundsPerYear) {
  const rate = apy / 100;
  const n = compoundsPerYear;
  const t = months / 12;
  return principal * Math.pow(1 + rate / n, n * t) - principal;
}

export class YieldOptimizer {
  constructor() {
    this.cachedYields = null;
    this.cacheExpiry = 0;
    this.executedStrategies = new Map();
    this.performanceHistory = new Map();
    this.cacheDurationMs = 5 * 60 * 1000;
  }

  async analyzeStrategies(estate) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Yield optimization is not enabled');
    }

    const yields = await this._fetchYieldsWithCache();
    const totalValue = typeof estate.totalValue === 'string' ? parseFloat(estate.totalValue) : estate.totalValue;
    const riskTolerance = estate.riskTolerance || RISK_LEVELS.LOW;

    const strategies = [];

    for (const [chain, yieldData] of Object.entries(yields)) {
      const protocol = yieldData.protocol;
      const riskInfo = PROTOCOL_RISK_SCORES[protocol] || { score: 50, level: RISK_LEVELS.HIGH, audited: false, tvlTier: 'C' };
      const chainRisk = CHAIN_RISK_PREMIUM[chain] || 15;
      const totalRiskScore = Math.min(100, riskInfo.score + chainRisk);
      const riskLevel = totalRiskScore <= 25 ? RISK_LEVELS.LOW : totalRiskScore <= 50 ? RISK_LEVELS.MEDIUM : RISK_LEVELS.HIGH;

      const projectedYield12m = computeCompoundReturn(totalValue, yieldData.apy, 12, 12);
      const projectedYield6m = computeCompoundReturn(totalValue, yieldData.apy, 6, 12);
      const projectedYield3m = computeCompoundReturn(totalValue, yieldData.apy, 3, 12);

      const riskAdjustedReturn = computeRiskAdjustedReturn(yieldData.apy, totalRiskScore);

      strategies.push({
        id: `strategy-${chain}-${protocol.replace(/\s+/g, '-').toLowerCase()}`,
        chain,
        protocol,
        asset: yieldData.asset || 'USDC',
        apy: yieldData.apy,
        riskScore: totalRiskScore,
        riskLevel,
        riskAdjustedReturn,
        audited: riskInfo.audited,
        tvlTier: riskInfo.tvlTier,
        isFallback: yieldData.isFallback,
        projections: {
          threeMonth: Math.round(projectedYield3m * 100) / 100,
          sixMonth: Math.round(projectedYield6m * 100) / 100,
          twelveMonth: Math.round(projectedYield12m * 100) / 100,
        },
        suitability: this._assessSuitability(riskLevel, riskTolerance),
        recommendation: this._generateRecommendation(yieldData.apy, totalRiskScore, riskTolerance),
      });
    }

    strategies.sort((a, b) => b.riskAdjustedReturn - a.riskAdjustedReturn);

    await analytics.track('yield_strategies_analyzed', {
      estateId: estate.id,
      strategiesCount: strategies.length,
      topStrategy: strategies[0]?.id,
    });

    return {
      estateId: estate.id,
      totalValue,
      riskTolerance,
      strategies,
      analyzedAt: Date.now(),
      recommendation: strategies.find(s => s.suitability === 'recommended') || strategies[0] || null,
    };
  }

  selectOptimalStrategy(constraints) {
    const { strategies, maxRiskLevel, minApy, preferredChains, preferAudited } = constraints;

    if (!strategies || strategies.length === 0) {
      throw new Error('No strategies provided to select from');
    }

    let filtered = [...strategies];

    if (maxRiskLevel) {
      const riskOrder = { low: 1, medium: 2, high: 3 };
      const maxLevel = riskOrder[maxRiskLevel] || 3;
      filtered = filtered.filter(s => (riskOrder[s.riskLevel] || 3) <= maxLevel);
    }

    if (minApy !== undefined) {
      filtered = filtered.filter(s => s.apy >= minApy);
    }

    if (preferredChains && preferredChains.length > 0) {
      const chainFiltered = filtered.filter(s => preferredChains.includes(s.chain));
      if (chainFiltered.length > 0) filtered = chainFiltered;
    }

    if (preferAudited) {
      const auditedFiltered = filtered.filter(s => s.audited);
      if (auditedFiltered.length > 0) filtered = auditedFiltered;
    }

    if (filtered.length === 0) {
      return { selected: null, reason: 'No strategies match the given constraints' };
    }

    filtered.sort((a, b) => b.riskAdjustedReturn - a.riskAdjustedReturn);

    return {
      selected: filtered[0],
      alternatives: filtered.slice(1, 3),
      reason: `Selected ${filtered[0].protocol} on ${filtered[0].chain} with ${filtered[0].apy}% APY (risk-adjusted: ${filtered[0].riskAdjustedReturn.toFixed(2)}%)`,
    };
  }

  async executeStrategy(strategy) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Yield optimization is not enabled');
    }

    if (!strategy || !strategy.id) throw new Error('Invalid strategy');

    const execution = {
      strategyId: strategy.id,
      chain: strategy.chain,
      protocol: strategy.protocol,
      asset: strategy.asset,
      apy: strategy.apy,
      executedAt: Date.now(),
      status: 'active',
      initialValue: strategy.projections?.twelveMonth
        ? strategy.projections.twelveMonth / (strategy.apy / 100)
        : 0,
      snapshots: [],
    };

    this.executedStrategies.set(strategy.id, execution);

    const snapshot = {
      timestamp: Date.now(),
      apy: strategy.apy,
      accruedYield: 0,
      cumulativeYield: 0,
    };
    execution.snapshots.push(snapshot);

    await analytics.track('yield_strategy_executed', {
      strategyId: strategy.id,
      chain: strategy.chain,
      protocol: strategy.protocol,
      apy: strategy.apy,
    });

    return { success: true, execution };
  }

  async getPerformanceReport(estate) {
    const estateId = estate.id || estate;
    const yields = await this._fetchYieldsWithCache();
    const activeStrategies = [];

    for (const [id, execution] of this.executedStrategies) {
      if (execution.status === 'active') {
        const elapsed = (Date.now() - execution.executedAt) / 1000;
        const elapsedDays = elapsed / 86400;
        const currentYield = yields[execution.chain];

        const accruedYield = computeCompoundReturn(
          execution.initialValue,
          execution.apy,
          elapsedDays / 30,
          12
        );

        const currentApy = currentYield?.apy || execution.apy;
        const apyDrift = currentApy - execution.apy;

        activeStrategies.push({
          strategyId: id,
          chain: execution.chain,
          protocol: execution.protocol,
          asset: execution.asset,
          executionApy: execution.apy,
          currentApy,
          apyDrift,
          accruedYield: Math.round(accruedYield * 100) / 100,
          elapsedDays: Math.round(elapsedDays * 10) / 10,
          status: execution.status,
          executedAt: execution.executedAt,
        });
      }
    }

    const totalAccrued = activeStrategies.reduce((sum, s) => sum + s.accruedYield, 0);
    const weightedApy = activeStrategies.length > 0
      ? activeStrategies.reduce((sum, s) => sum + s.currentApy, 0) / activeStrategies.length
      : 0;

    const report = {
      estateId,
      activeStrategies,
      summary: {
        totalAccruedYield: Math.round(totalAccrued * 100) / 100,
        weightedAverageApy: Math.round(weightedApy * 100) / 100,
        activeCount: activeStrategies.length,
      },
      generatedAt: Date.now(),
    };

    const history = this.performanceHistory.get(estateId) || [];
    history.push({ timestamp: Date.now(), totalAccrued, weightedApy });
    if (history.length > 100) history.shift();
    this.performanceHistory.set(estateId, history);

    return report;
  }

  async rebalanceYield(estate) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Yield optimization is not enabled');
    }

    const analysis = await this.analyzeStrategies(estate);
    const activeExecutions = [];

    for (const [id, execution] of this.executedStrategies) {
      if (execution.status === 'active') {
        activeExecutions.push({ id, ...execution });
      }
    }

    if (activeExecutions.length === 0) {
      return { rebalanced: false, reason: 'No active strategies to rebalance' };
    }

    const rebalanceActions = [];

    for (const execution of activeExecutions) {
      const currentStrategy = analysis.strategies.find(s => s.chain === execution.chain);
      if (!currentStrategy) continue;

      const apyDrift = currentStrategy.apy - execution.apy;
      const driftThreshold = 0.5;

      if (Math.abs(apyDrift) >= driftThreshold) {
        const better = analysis.strategies.find(
          s => s.chain !== execution.chain &&
            s.riskAdjustedReturn > currentStrategy.riskAdjustedReturn &&
            s.suitability !== 'unsuitable'
        );

        if (better && better.riskAdjustedReturn - currentStrategy.riskAdjustedReturn > 0.5) {
          execution.status = 'rebalanced';
          this.executedStrategies.set(execution.id, execution);

          await this.executeStrategy(better);

          rebalanceActions.push({
            from: { chain: execution.chain, protocol: execution.protocol, apy: execution.apy },
            to: { chain: better.chain, protocol: better.protocol, apy: better.apy },
            reason: `APY improvement: ${execution.apy}% -> ${better.apy}% (risk-adjusted: ${better.riskAdjustedReturn.toFixed(2)}%)`,
          });
        } else {
          rebalanceActions.push({
            from: { chain: execution.chain, protocol: execution.protocol, apy: execution.apy },
            to: null,
            reason: `APY drifted by ${apyDrift.toFixed(2)}% but no better alternative found`,
          });
        }
      }
    }

    await analytics.track('yield_rebalanced', {
      estateId: estate.id,
      actionsCount: rebalanceActions.length,
    });

    return {
      rebalanced: rebalanceActions.length > 0,
      actions: rebalanceActions,
      analysis: analysis.recommendation,
      rebalancedAt: Date.now(),
    };
  }

  async _fetchYieldsWithCache() {
    const now = Date.now();
    if (this.cachedYields && now < this.cacheExpiry) {
      return this.cachedYields;
    }

    this.cachedYields = await fetchAllYields();
    this.cacheExpiry = now + this.cacheDurationMs;
    return this.cachedYields;
  }

  _assessSuitability(strategyRisk, toleranceLevel) {
    const riskOrder = { low: 1, medium: 2, high: 3 };
    const strategyLevel = riskOrder[strategyRisk] || 3;
    const toleranceInt = riskOrder[toleranceLevel] || 1;

    if (strategyLevel <= toleranceInt) return 'recommended';
    if (strategyLevel === toleranceInt + 1) return 'acceptable';
    return 'unsuitable';
  }

  _generateRecommendation(apy, riskScore, tolerance) {
    if (riskScore <= 25 && apy >= 3) return 'Strong recommendation for estate preservation';
    if (riskScore <= 50 && apy >= 5) return 'Good balance of yield and safety';
    if (riskScore > 50) return 'Higher risk - consider for growth-oriented estates only';
    return 'Moderate option for steady yield generation';
  }
}

export function createYieldOptimizer() {
  return new YieldOptimizer();
}
