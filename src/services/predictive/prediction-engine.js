import { TaxOptimizer } from './tax-optimizer.js';
import { AssetPredictor } from './asset-predictor.js';
import { BeneficiaryAnalyzer } from './beneficiary-analyzer.js';

const RECOMMENDATION_WEIGHTS = {
  taxImpact: 0.40,
  growthPotential: 0.30,
  beneficiaryFit: 0.30,
};

export class PredictionEngine {
  constructor(config = {}) {
    this.taxOptimizer = new TaxOptimizer(config.taxYear || 2024);
    this.assetPredictor = new AssetPredictor({ numSimulations: config.numSimulations || 1000 });
    this.beneficiaryAnalyzer = new BeneficiaryAnalyzer({ inflationRate: config.inflationRate || 0.03 });
  }

  predict(estateData) {
    const taxAnalysis = this.taxOptimizer.calculateOptimalStructure(estateData);
    const taxLiability = this.taxOptimizer.predictTaxLiability(estateData, { years: [1, 5, 10, 20] });
    const assetForecast = this.assetPredictor.forecastReturns(estateData.assets || [], 60);
    const riskAssessment = this.assetPredictor.assessRisk({ assets: estateData.assets || [] });
    const beneficiaryNeeds = (estateData.beneficiaries || []).map(b => this.beneficiaryAnalyzer.assessNeeds(b));
    const optimalAllocation = this.beneficiaryAnalyzer.calculateOptimalAllocation(estateData.beneficiaries || []);

    const totalEstateValue = taxAnalysis.currentEstateValue;
    const totalBeneficiaryNeed = beneficiaryNeeds.reduce((s, n) => s + n.summary.totalLifetime, 0);
    const fundingRatio = totalBeneficiaryNeed > 0 ? totalEstateValue / totalBeneficiaryNeed : Infinity;

    const estateHealthScore = this._calculateEstateHealthScore(taxAnalysis, riskAssessment, fundingRatio);

    return {
      estateValue: totalEstateValue,
      tax: {
        currentLiability: taxAnalysis.currentTaxLiability,
        optimizedLiability: taxAnalysis.optimizedTaxLiability,
        savingsOpportunity: taxAnalysis.totalSavings,
        projections: taxLiability.projections,
        strategies: taxAnalysis.strategies.slice(0, 5),
        sunsetWarning: taxLiability.sunsetWarning,
      },
      assets: {
        forecast: assetForecast,
        risk: riskAssessment,
        portfolioExpectedValue: assetForecast.portfolio?.expectedValue || 0,
      },
      beneficiaries: {
        needs: beneficiaryNeeds,
        optimalAllocation: optimalAllocation.allocations,
        totalNeed: Math.round(totalBeneficiaryNeed),
        fundingRatio: Math.round(fundingRatio * 100) / 100,
        fundingStatus: fundingRatio >= 1.5 ? 'well_funded' : fundingRatio >= 1.0 ? 'adequately_funded' : fundingRatio >= 0.5 ? 'underfunded' : 'critically_underfunded',
      },
      health: estateHealthScore,
      timestamp: new Date().toISOString(),
    };
  }

  optimize(estate, constraints = {}) {
    const taxOptimal = this.taxOptimizer.suggestTaxStrategies(estate, constraints.goals);
    const portfolioOptimal = this.assetPredictor.optimizePortfolio(estate.assets || [], {
      riskTolerance: constraints.riskTolerance || 0.5,
      maxAllocation: constraints.maxAllocation || 0.5,
      minAllocation: constraints.minAllocation || 0.02,
    });
    const beneficiaryOptimal = this.beneficiaryAnalyzer.calculateOptimalAllocation(estate.beneficiaries || []);
    const giftingSchedule = this.taxOptimizer.optimizeGiftingSchedule(estate);

    const combinedScore = this._combineOptimizationScores(taxOptimal, portfolioOptimal, beneficiaryOptimal);

    return {
      taxStrategies: taxOptimal.strategies.slice(0, 5),
      portfolioAllocation: portfolioOptimal.allocations,
      portfolioMetrics: portfolioOptimal.metrics,
      beneficiaryAllocation: beneficiaryOptimal.allocations,
      giftingSchedule: giftingSchedule.schedule.slice(0, 5),
      giftingRecommendations: giftingSchedule.recommendations,
      combinedScore,
      actionPlan: this._generateActionPlan(taxOptimal, portfolioOptimal, beneficiaryOptimal, giftingSchedule),
    };
  }

  simulate(estate, scenarios = []) {
    if (scenarios.length === 0) {
      scenarios = [
        { name: 'Current Plan', adjustments: {} },
        { name: 'Aggressive Gifting', adjustments: { giftingRate: 2.0 } },
        { name: 'Conservative Growth', adjustments: { returnMultiplier: 0.5, riskTolerance: 0.2 } },
        { name: 'Tax-Optimized', adjustments: { applyTopStrategies: true } },
      ];
    }

    const results = scenarios.map(scenario => {
      const adjustedEstate = this._applyScenarioAdjustments(estate, scenario.adjustments);
      const prediction = this.predict(adjustedEstate);

      return {
        name: scenario.name,
        description: scenario.description || '',
        adjustments: scenario.adjustments,
        estateValue: prediction.estateValue,
        taxLiability: prediction.tax.currentLiability.total,
        optimizedTax: prediction.tax.optimizedLiability.total,
        netToHeirs: prediction.estateValue - prediction.tax.optimizedLiability.total,
        fundingRatio: prediction.beneficiaries.fundingRatio,
        riskLevel: prediction.assets.risk.riskLevel,
        healthScore: prediction.health.score,
        projectedGrowth: prediction.assets.forecast.portfolio?.expectedReturn || 0,
      };
    });

    if (results.length === 0) return { scenarios: [], bestScenario: null, comparison: [] };

    const bestScenario = results.reduce((best, r) => r.netToHeirs > best.netToHeirs ? r : best, results[0]);

    return {
      scenarios: results,
      bestScenario: bestScenario.name,
      comparison: this._buildComparisonTable(results),
    };
  }

  recommend(estate, context = {}) {
    const prediction = this.predict(estate);
    const recommendations = [];

    // Tax recommendations
    if (prediction.tax.savingsOpportunity > 0) {
      const topStrategy = prediction.tax.strategies[0];
      recommendations.push({
        category: 'tax',
        priority: prediction.tax.savingsOpportunity > prediction.estateValue * 0.1 ? 'high' : 'medium',
        title: topStrategy?.name || 'Tax Optimization Available',
        description: topStrategy?.description || `Potential savings of $${prediction.tax.savingsOpportunity.toLocaleString()}`,
        impact: prediction.tax.savingsOpportunity,
        impactType: 'savings',
        actionItems: topStrategy?.implementationSteps || [],
        score: this._scoreRecommendation('tax', prediction),
      });
    }

    if (prediction.tax.sunsetWarning) {
      recommendations.push({
        category: 'tax',
        priority: 'critical',
        title: 'TCJA Sunset Alert',
        description: prediction.tax.sunsetWarning.message,
        impact: prediction.tax.sunsetWarning.additionalExposure,
        impactType: 'risk',
        actionItems: ['Accelerate gifting before 2026', 'Review trust structures', 'Consult estate attorney about TCJA planning'],
        score: 0.95,
      });
    }

    // Asset risk recommendations
    if (prediction.assets.risk.riskLevel === 'very_high' || prediction.assets.risk.riskLevel === 'high') {
      recommendations.push({
        category: 'risk',
        priority: 'high',
        title: 'Portfolio Risk Mitigation',
        description: `Portfolio VaR is ${(prediction.assets.risk.var95 * 100).toFixed(1)}%. Consider diversifying to reduce concentration risk.`,
        impact: prediction.assets.risk.var95Dollar,
        impactType: 'risk_reduction',
        actionItems: ['Rebalance to reduce volatile asset concentration', 'Add fixed-income or real estate holdings', 'Consider hedging strategies'],
        score: this._scoreRecommendation('risk', prediction),
      });
    }

    // Funding gap recommendations
    if (prediction.beneficiaries.fundingStatus === 'underfunded' || prediction.beneficiaries.fundingStatus === 'critically_underfunded') {
      recommendations.push({
        category: 'beneficiary',
        priority: prediction.beneficiaries.fundingStatus === 'critically_underfunded' ? 'critical' : 'high',
        title: 'Beneficiary Funding Gap',
        description: `Estate covers ${(prediction.beneficiaries.fundingRatio * 100).toFixed(0)}% of beneficiary needs. Gap: $${(prediction.beneficiaries.totalNeed - prediction.estateValue).toLocaleString()}.`,
        impact: prediction.beneficiaries.totalNeed - prediction.estateValue,
        impactType: 'funding_gap',
        actionItems: ['Increase life insurance coverage', 'Review beneficiary needs assessment', 'Consider income-generating asset strategies'],
        score: this._scoreRecommendation('beneficiary', prediction),
      });
    }

    // Allocation rebalance
    const allocationDeviations = prediction.beneficiaries.optimalAllocation.filter(a =>
      a.recommendedPercentage !== undefined
    );
    const significantDeviations = allocationDeviations.filter(a => {
      const currentPct = estate.beneficiaries?.find(b => b.name === a.beneficiary.name)?.percentage;
      return currentPct !== undefined && Math.abs(a.recommendedPercentage - currentPct) > 10;
    });

    if (significantDeviations.length > 0) {
      recommendations.push({
        category: 'allocation',
        priority: 'medium',
        title: 'Allocation Rebalancing Recommended',
        description: `${significantDeviations.length} beneficiaries have allocations that differ significantly from needs-based recommendations.`,
        impact: 0,
        impactType: 'optimization',
        actionItems: significantDeviations.map(d =>
          `Adjust ${d.beneficiary.name}: ${estate.beneficiaries?.find(b => b.name === d.beneficiary.name)?.percentage}% → ${d.recommendedPercentage}%`
        ),
        score: this._scoreRecommendation('allocation', prediction),
      });
    }

    recommendations.sort((a, b) => b.score - a.score);

    return {
      recommendations,
      summary: {
        totalImpact: recommendations.reduce((s, r) => s + (r.impact || 0), 0),
        highPriorityCount: recommendations.filter(r => r.priority === 'critical' || r.priority === 'high').length,
        categories: [...new Set(recommendations.map(r => r.category))],
      },
      estateHealth: prediction.health,
    };
  }

  getConfidenceIntervals(predictions) {
    const intervals = {};

    if (predictions.tax?.projections) {
      intervals.tax = predictions.tax.projections.map(p => ({
        year: p.year,
        central: p.totalTax,
        low: Math.round(p.totalTax * 0.85),
        high: Math.round(p.totalTax * 1.25),
        confidence: 0.90,
      }));
    }

    if (predictions.assets?.forecast?.portfolio?.pathData) {
      intervals.portfolio = predictions.assets.forecast.portfolio.pathData.map(d => ({
        month: d.month,
        central: d.median,
        low: d.p5,
        high: d.p95,
        confidence: 0.90,
      }));
    }

    if (predictions.beneficiaries?.needs) {
      intervals.beneficiaryNeeds = predictions.beneficiaries.needs.map(n => ({
        name: n.beneficiary.name,
        central: n.summary.totalLifetime,
        low: Math.round(n.summary.totalLifetime * 0.75),
        high: Math.round(n.summary.totalLifetime * 1.40),
        confidence: 0.80,
      }));
    }

    return intervals;
  }

  compareStrategies(estate, strategies) {
    if (!strategies || strategies.length === 0) {
      strategies = [
        { name: 'Do Nothing', adjustments: {} },
        { name: 'Tax-Optimized', adjustments: { applyTopStrategies: true } },
        { name: 'Growth-Focused', adjustments: { returnMultiplier: 1.5 } },
      ];
    }

    const results = strategies.map(strategy => {
      const adjusted = this._applyScenarioAdjustments(estate, strategy.adjustments);
      const prediction = this.predict(adjusted);

      return {
        name: strategy.name,
        metrics: {
          estateValue: prediction.estateValue,
          taxBurden: prediction.tax.currentLiability.total,
          netToHeirs: prediction.estateValue - prediction.tax.optimizedLiability.total,
          riskScore: prediction.assets.risk.var95,
          fundingRatio: prediction.beneficiaries.fundingRatio,
          healthScore: prediction.health.score,
        },
        radarData: {
          taxEfficiency: 1 - (prediction.tax.currentLiability.total / Math.max(prediction.estateValue, 1)),
          growthPotential: Math.min((prediction.assets.forecast.portfolio?.expectedReturn || 0) + 1, 1),
          riskManagement: 1 - Math.min(prediction.assets.risk.var95, 1),
          beneficiaryFit: Math.min(prediction.beneficiaries.fundingRatio, 2) / 2,
          diversification: 1 - prediction.assets.risk.concentration,
        },
      };
    });

    if (results.length === 0) {
      return { strategies: [], bestOverall: null, bestForTax: null, bestForGrowth: null };
    }

    return {
      strategies: results,
      bestOverall: results.reduce((best, r) => r.metrics.healthScore > best.metrics.healthScore ? r : best, results[0]).name,
      bestForTax: results.reduce((best, r) => r.metrics.taxBurden < best.metrics.taxBurden ? r : best, results[0]).name,
      bestForGrowth: results.reduce((best, r) => r.metrics.netToHeirs > best.metrics.netToHeirs ? r : best, results[0]).name,
    };
  }

  generateReport(estate) {
    const prediction = this.predict(estate);
    const optimization = this.optimize(estate);
    const recommendations = this.recommend(estate);
    const confidenceIntervals = this.getConfidenceIntervals(prediction);
    const strategies = this.compareStrategies(estate, [
      { name: 'Current Plan', adjustments: {} },
      { name: 'Optimized', adjustments: { applyTopStrategies: true } },
    ]);

    return {
      title: 'Predictive Estate Planning Report',
      generatedAt: new Date().toISOString(),
      estateOverview: {
        totalValue: prediction.estateValue,
        assetCount: (estate.assets || []).length,
        beneficiaryCount: (estate.beneficiaries || []).length,
        jurisdiction: estate.jurisdiction || 'US',
        healthScore: prediction.health,
      },
      taxAnalysis: {
        currentLiability: prediction.tax.currentLiability,
        optimizedLiability: prediction.tax.optimizedLiability,
        savings: prediction.tax.savingsOpportunity,
        projections: prediction.tax.projections,
        topStrategies: prediction.tax.strategies,
        sunsetWarning: prediction.tax.sunsetWarning,
      },
      assetAnalysis: {
        forecast: prediction.assets.forecast,
        risk: prediction.assets.risk,
        portfolioExpectedValue: prediction.assets.portfolioExpectedValue,
      },
      beneficiaryAnalysis: {
        needs: prediction.beneficiaries.needs,
        allocation: prediction.beneficiaries.optimalAllocation,
        fundingRatio: prediction.beneficiaries.fundingRatio,
        fundingStatus: prediction.beneficiaries.fundingStatus,
      },
      recommendations: recommendations.recommendations,
      optimization: optimization.actionPlan,
      confidenceIntervals,
      strategyComparison: strategies,
    };
  }

  _calculateEstateHealthScore(taxAnalysis, riskAssessment, fundingRatio) {
    const taxScore = taxAnalysis.totalSavings > 0
      ? Math.max(0, 1 - (taxAnalysis.currentTaxLiability.effectiveRate || 0))
      : 1;

    const riskScore = riskAssessment.riskLevel === 'low' ? 1.0
      : riskAssessment.riskLevel === 'moderate' ? 0.75
      : riskAssessment.riskLevel === 'high' ? 0.50
      : 0.25;

    const fundingScore = Math.min(fundingRatio, 2) / 2;

    const diversificationScore = 1 - (riskAssessment.concentration || 0.5);

    const composite = (taxScore * 0.30) + (riskScore * 0.25) + (fundingScore * 0.25) + (diversificationScore * 0.20);

    let grade;
    if (composite >= 0.85) grade = 'A';
    else if (composite >= 0.70) grade = 'B';
    else if (composite >= 0.55) grade = 'C';
    else if (composite >= 0.40) grade = 'D';
    else grade = 'F';

    return {
      score: Math.round(composite * 100),
      grade,
      components: {
        taxEfficiency: Math.round(taxScore * 100),
        riskManagement: Math.round(riskScore * 100),
        beneficiaryFunding: Math.round(fundingScore * 100),
        diversification: Math.round(diversificationScore * 100),
      },
    };
  }

  _combineOptimizationScores(taxOptimal, portfolioOptimal, beneficiaryOptimal) {
    const taxScore = taxOptimal.totalPotentialSavings > 0 ? 0.8 : 0.5;
    const portfolioScore = (portfolioOptimal.metrics?.sharpeRatio || 0) > 0.5 ? 0.8 : 0.5;
    const beneficiaryScore = beneficiaryOptimal.allocations?.length > 0 ? 0.7 : 0.5;

    return {
      overall: Math.round((taxScore * RECOMMENDATION_WEIGHTS.taxImpact +
        portfolioScore * RECOMMENDATION_WEIGHTS.growthPotential +
        beneficiaryScore * RECOMMENDATION_WEIGHTS.beneficiaryFit) * 100),
      tax: Math.round(taxScore * 100),
      portfolio: Math.round(portfolioScore * 100),
      beneficiary: Math.round(beneficiaryScore * 100),
    };
  }

  _generateActionPlan(taxOptimal, portfolioOptimal, beneficiaryOptimal, giftingSchedule) {
    const actions = [];
    let priority = 1;

    if (taxOptimal.topRecommendation) {
      actions.push({
        priority: priority++,
        category: 'tax',
        action: taxOptimal.topRecommendation.name,
        impact: `Save $${taxOptimal.topRecommendation.estimatedSavings.toLocaleString()}`,
        timeframe: taxOptimal.topRecommendation.timeframe,
        steps: taxOptimal.topRecommendation.implementationSteps,
      });
    }

    if (portfolioOptimal.allocations?.some(a => Math.abs(a.currentWeight - a.optimizedWeight) > 0.05)) {
      actions.push({
        priority: priority++,
        category: 'portfolio',
        action: 'Rebalance Portfolio',
        impact: `Target Sharpe ratio: ${portfolioOptimal.metrics?.sharpeRatio}`,
        timeframe: '1-2 weeks',
        steps: portfolioOptimal.allocations
          .filter(a => Math.abs(a.currentWeight - a.optimizedWeight) > 0.05)
          .map(a => `${a.asset.symbol}: ${(a.currentWeight * 100).toFixed(1)}% → ${(a.optimizedWeight * 100).toFixed(1)}%`),
      });
    }

    if (giftingSchedule.totalTaxSaved > 0) {
      actions.push({
        priority: priority++,
        category: 'gifting',
        action: 'Initiate Annual Gifting Program',
        impact: `Save $${giftingSchedule.totalTaxSaved.toLocaleString()} over 10 years`,
        timeframe: 'Ongoing',
        steps: giftingSchedule.recommendations,
      });
    }

    return actions;
  }

  _scoreRecommendation(category, prediction) {
    switch (category) {
      case 'tax':
        return prediction.tax.savingsOpportunity > prediction.estateValue * 0.05 ? 0.9 : 0.6;
      case 'risk':
        return prediction.assets.risk.var95 > 0.20 ? 0.85 : 0.5;
      case 'beneficiary':
        return prediction.beneficiaries.fundingRatio < 1.0 ? 0.8 : 0.4;
      case 'allocation':
        return 0.6;
      default:
        return 0.5;
    }
  }

  _applyScenarioAdjustments(estate, adjustments) {
    const adjusted = JSON.parse(JSON.stringify(estate));

    if (adjustments.returnMultiplier && adjusted.assets) {
      adjusted.appreciationRate = (estate.appreciationRate || 0.06) * adjustments.returnMultiplier;
    }

    if (adjustments.giftingRate) {
      const annualExclusion = 18000;
      const numBeneficiaries = (adjusted.beneficiaries || []).length || 1;
      const totalGifted = annualExclusion * numBeneficiaries * adjustments.giftingRate * 5;
      if (adjusted.assets && adjusted.assets.length > 0) {
        const totalValue = adjusted.assets.reduce((s, a) => s + parseFloat(a.value || a.amount || 0), 0);
        const reductionRatio = Math.max(0, 1 - totalGifted / totalValue);
        adjusted.assets = adjusted.assets.map(a => ({
          ...a,
          value: parseFloat(a.value || a.amount || 0) * reductionRatio,
          amount: parseFloat(a.value || a.amount || 0) * reductionRatio,
        }));
      }
    }

    if (adjustments.applyTopStrategies) {
      const strategies = this.taxOptimizer.suggestTaxStrategies(estate);
      const topSavings = strategies.strategies.slice(0, 2).reduce((s, st) => s + st.estimatedSavings, 0);
      if (adjusted.assets && adjusted.assets.length > 0) {
        const totalValue = adjusted.assets.reduce((s, a) => s + parseFloat(a.value || a.amount || 0), 0);
        const reductionRatio = Math.max(0, 1 - (topSavings / 0.40) / totalValue);
        adjusted.assets = adjusted.assets.map(a => ({
          ...a,
          value: parseFloat(a.value || a.amount || 0) * reductionRatio,
          amount: parseFloat(a.value || a.amount || 0) * reductionRatio,
        }));
      }
    }

    return adjusted;
  }

  _buildComparisonTable(results) {
    const metrics = ['estateValue', 'taxLiability', 'netToHeirs', 'fundingRatio', 'healthScore'];
    const table = {};

    for (const metric of metrics) {
      table[metric] = {};
      for (const result of results) {
        table[metric][result.name] = result[metric];
      }
      const values = results.map(r => r[metric]);
      table[metric]._best = metric === 'taxLiability'
        ? results[values.indexOf(Math.min(...values))].name
        : results[values.indexOf(Math.max(...values))].name;
    }

    return table;
  }
}

export default PredictionEngine;
