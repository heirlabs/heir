import { analytics } from '../analytics.js';

const MAX_SHIFT_PER_PERIOD = 0.10;
const URGENCY_MULTIPLIERS = { low: 0.5, medium: 1.0, high: 1.5, critical: 2.0 };

const AGE_RISK_PROFILES = [
  { maxAge: 25, riskBand: 'aggressive', equityWeight: 0.80 },
  { maxAge: 40, riskBand: 'growth', equityWeight: 0.65 },
  { maxAge: 55, riskBand: 'balanced', equityWeight: 0.50 },
  { maxAge: 70, riskBand: 'conservative', equityWeight: 0.35 },
  { maxAge: Infinity, riskBand: 'preservation', equityWeight: 0.20 },
];

export class DynamicAllocator {
  constructor() {
    this.adjustmentHistory = new Map();
    this.allocationConstraints = new Map();
    this.forecastCache = new Map();
  }

  assessBeneficiaryNeeds(beneficiary, marketData) {
    const age = beneficiary.age || 30;
    const riskProfile = AGE_RISK_PROFILES.find(p => age <= p.maxAge);

    const timeHorizonYears = beneficiary.timeHorizon || Math.max(1, 65 - age);
    const timeHorizonFactor = Math.min(1, timeHorizonYears / 30);

    const urgency = beneficiary.urgency || 'medium';
    const urgencyMultiplier = URGENCY_MULTIPLIERS[urgency];

    let marketAdjustment = 0;
    if (marketData) {
      const { volatility, trend } = marketData;
      if (volatility > 0.05) {
        marketAdjustment -= 0.05 * (volatility / 0.05);
      }
      if (trend === 'bearish') {
        marketAdjustment -= 0.03;
      } else if (trend === 'bullish') {
        marketAdjustment += 0.02;
      }
    }

    const needsScore = (
      (riskProfile.equityWeight * 0.3) +
      (timeHorizonFactor * 0.25) +
      (urgencyMultiplier * 0.15 / 2) +
      (marketAdjustment * 0.15) +
      ((beneficiary.dependents || 0) * 0.02) +
      ((beneficiary.riskTolerance === 'high' ? 0.15 : beneficiary.riskTolerance === 'low' ? -0.05 : 0.05))
    );

    return {
      beneficiaryId: beneficiary.id,
      name: beneficiary.name,
      age,
      riskBand: riskProfile.riskBand,
      suggestedEquityWeight: Math.max(0.1, Math.min(0.9, riskProfile.equityWeight + marketAdjustment)),
      timeHorizonYears,
      urgency,
      needsScore: Math.max(0, Math.min(1, needsScore)),
      factors: {
        ageRisk: riskProfile.equityWeight,
        timeHorizon: timeHorizonFactor,
        urgencyMultiplier,
        marketAdjustment,
        dependents: beneficiary.dependents || 0,
      },
    };
  }

  calculateOptimalAllocation(beneficiaries, estate, market) {
    const assessments = beneficiaries.map(b => this.assessBeneficiaryNeeds(b, market));
    const totalNeedsScore = assessments.reduce((sum, a) => sum + a.needsScore, 0);
    const constraints = this.allocationConstraints.get(estate.id) || {};
    const totalEstateValue = estate.totalValue || 0;

    const rawAllocations = assessments.map(assessment => {
      const proportionalShare = totalNeedsScore > 0
        ? assessment.needsScore / totalNeedsScore
        : 1 / assessments.length;

      return {
        beneficiaryId: assessment.beneficiaryId,
        name: assessment.name,
        rawPercentage: proportionalShare,
        assessment,
      };
    });

    const adjustedAllocations = rawAllocations.map(alloc => {
      const id = alloc.beneficiaryId;
      const min = constraints[id]?.min || 0;
      const max = constraints[id]?.max || 1;

      let adjusted = Math.max(min, Math.min(max, alloc.rawPercentage));

      return {
        ...alloc,
        constrainedPercentage: adjusted,
        minConstraint: min,
        maxConstraint: max,
        wasConstrained: adjusted !== alloc.rawPercentage,
      };
    });

    const constrainedSum = adjustedAllocations.reduce((s, a) => s + a.constrainedPercentage, 0);
    if (constrainedSum > 0 && Math.abs(constrainedSum - 1) > 0.001) {
      const unconstrained = adjustedAllocations.filter(a => !a.wasConstrained);
      const constrained = adjustedAllocations.filter(a => a.wasConstrained);
      const constrainedTotal = constrained.reduce((s, a) => s + a.constrainedPercentage, 0);
      const remaining = 1 - constrainedTotal;
      const unconstrainedSum = unconstrained.reduce((s, a) => s + a.constrainedPercentage, 0);

      if (unconstrainedSum > 0) {
        for (const alloc of unconstrained) {
          alloc.constrainedPercentage = (alloc.constrainedPercentage / unconstrainedSum) * remaining;
        }
      }
    }

    const previousAllocations = this._getPreviousAllocations(estate.id);
    const finalAllocations = adjustedAllocations.map(alloc => {
      const prevPct = previousAllocations[alloc.beneficiaryId];
      let finalPct = alloc.constrainedPercentage;

      if (prevPct !== undefined) {
        const shift = finalPct - prevPct;
        if (Math.abs(shift) > MAX_SHIFT_PER_PERIOD) {
          finalPct = prevPct + Math.sign(shift) * MAX_SHIFT_PER_PERIOD;
        }
      }

      return {
        beneficiaryId: alloc.beneficiaryId,
        name: alloc.name,
        percentage: finalPct,
        value: totalEstateValue * finalPct,
        assessment: alloc.assessment,
        previousPercentage: prevPct,
        change: prevPct !== undefined ? finalPct - prevPct : null,
        wasGraduallyAdjusted: prevPct !== undefined && Math.abs(alloc.constrainedPercentage - prevPct) > MAX_SHIFT_PER_PERIOD,
      };
    });

    return {
      estateId: estate.id,
      allocations: finalAllocations,
      totalValue: totalEstateValue,
      timestamp: Date.now(),
      marketContext: market ? { volatility: market.volatility, trend: market.trend } : null,
    };
  }

  adjustForMarketConditions(allocation, conditions) {
    const { volatility, trend, priceChange } = conditions;
    const adjusted = { ...allocation, allocations: [...allocation.allocations] };

    let stablecoinBoost = 0;
    if (volatility > 0.06) {
      stablecoinBoost = Math.min(0.1, (volatility - 0.06) * 2);
    }
    if (trend === 'bearish' && priceChange < -0.05) {
      stablecoinBoost += 0.05;
    }

    if (stablecoinBoost > 0) {
      adjusted.allocations = adjusted.allocations.map(alloc => {
        const assessment = alloc.assessment;
        const ageFactor = assessment ? (assessment.age > 55 ? 1.5 : 1.0) : 1.0;
        const individualBoost = stablecoinBoost * ageFactor;
        const adjustment = Math.min(individualBoost, MAX_SHIFT_PER_PERIOD);

        return {
          ...alloc,
          percentage: alloc.percentage,
          stablecoinOverride: adjustment,
          marketAdjusted: true,
        };
      });
    }

    adjusted.marketAdjustment = {
      stablecoinBoost,
      volatility,
      trend,
      applied: stablecoinBoost > 0,
    };

    return adjusted;
  }

  implementChanges(changes, estate) {
    const estateId = estate.id;
    const timestamp = Date.now();

    const implementation = {
      id: `alloc_change_${timestamp}`,
      estateId,
      changes: changes.allocations.map(alloc => ({
        beneficiaryId: alloc.beneficiaryId,
        name: alloc.name,
        newPercentage: alloc.percentage,
        previousPercentage: alloc.previousPercentage,
        newValue: alloc.value,
        change: alloc.change,
      })),
      totalValue: changes.totalValue,
      timestamp,
      status: 'implemented',
    };

    const history = this.adjustmentHistory.get(estateId) || [];
    history.push(implementation);
    if (history.length > 200) history.shift();
    this.adjustmentHistory.set(estateId, history);

    analytics.track('allocation_changes_implemented', {
      estateId,
      changeId: implementation.id,
      beneficiaryCount: changes.allocations.length,
      totalValue: changes.totalValue,
    });

    return implementation;
  }

  getAdjustmentHistory(estateId) {
    return this.adjustmentHistory.get(estateId) || [];
  }

  forecastAllocation(estate, months) {
    const currentAllocations = estate.allocations || [];
    const monthlyGrowthRates = {
      stablecoins: 0.003,
      blueChip: 0.008,
      yield: 0.012,
    };

    const forecasts = [];
    let projectedValue = estate.totalValue || 0;

    for (let m = 1; m <= months; m++) {
      const monthForecast = {
        month: m,
        date: new Date(Date.now() + m * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        allocations: [],
        totalValue: 0,
      };

      for (const alloc of currentAllocations) {
        const category = alloc.category || 'blueChip';
        const growthRate = monthlyGrowthRates[category] || 0.005;
        const compoundedValue = alloc.value * Math.pow(1 + growthRate, m);

        monthForecast.allocations.push({
          beneficiaryId: alloc.beneficiaryId,
          name: alloc.name,
          projectedValue: compoundedValue,
          percentage: alloc.percentage,
          growthRate,
        });

        monthForecast.totalValue += compoundedValue;
      }

      if (monthForecast.totalValue > 0) {
        for (const a of monthForecast.allocations) {
          a.projectedPercentage = a.projectedValue / monthForecast.totalValue;
        }
      }

      forecasts.push(monthForecast);
    }

    const result = {
      estateId: estate.id,
      currentValue: estate.totalValue,
      forecastMonths: months,
      projectedFinalValue: forecasts.length > 0 ? forecasts[forecasts.length - 1].totalValue : estate.totalValue,
      forecasts,
      assumptions: monthlyGrowthRates,
      generatedAt: Date.now(),
    };

    this.forecastCache.set(estate.id, result);

    return result;
  }

  setAllocationConstraints(estateId, constraints) {
    const validated = {};

    for (const [beneficiaryId, bounds] of Object.entries(constraints)) {
      const min = Math.max(0, Math.min(1, bounds.min || 0));
      const max = Math.max(min, Math.min(1, bounds.max || 1));

      validated[beneficiaryId] = { min, max };
    }

    const totalMin = Object.values(validated).reduce((s, b) => s + b.min, 0);
    if (totalMin > 1) {
      const scale = 1 / totalMin;
      for (const key of Object.keys(validated)) {
        validated[key].min *= scale;
      }
    }

    this.allocationConstraints.set(estateId, validated);

    analytics.track('allocation_constraints_set', {
      estateId,
      beneficiaryCount: Object.keys(validated).length,
    });

    return validated;
  }

  getAllocationConstraints(estateId) {
    return this.allocationConstraints.get(estateId) || {};
  }

  _getPreviousAllocations(estateId) {
    const history = this.adjustmentHistory.get(estateId) || [];
    if (history.length === 0) return {};

    const last = history[history.length - 1];
    const map = {};
    for (const change of last.changes) {
      map[change.beneficiaryId] = change.newPercentage;
    }
    return map;
  }

}

export const dynamicAllocator = new DynamicAllocator();
