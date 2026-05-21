const ASSET_CLASS_DEFAULTS = {
  crypto: { annualReturn: 0.15, annualVolatility: 0.65, minReturn: -0.80, maxReturn: 5.0 },
  stock: { annualReturn: 0.10, annualVolatility: 0.20, minReturn: -0.50, maxReturn: 1.0 },
  real_estate: { annualReturn: 0.07, annualVolatility: 0.12, minReturn: -0.30, maxReturn: 0.50 },
  fixed_income: { annualReturn: 0.04, annualVolatility: 0.05, minReturn: -0.05, maxReturn: 0.15 },
  token: { annualReturn: 0.12, annualVolatility: 0.55, minReturn: -0.90, maxReturn: 10.0 },
  nft: { annualReturn: 0.05, annualVolatility: 0.80, minReturn: -0.95, maxReturn: 20.0 },
  native: { annualReturn: 0.12, annualVolatility: 0.50, minReturn: -0.70, maxReturn: 5.0 },
};

const DEFAULT_CORRELATION_MATRIX = {
  crypto_crypto: 0.75,
  crypto_stock: 0.35,
  crypto_real_estate: 0.10,
  crypto_fixed_income: -0.05,
  stock_stock: 0.60,
  stock_real_estate: 0.25,
  stock_fixed_income: 0.15,
  real_estate_real_estate: 0.50,
  real_estate_fixed_income: 0.20,
  fixed_income_fixed_income: 0.80,
  token_crypto: 0.80,
  token_stock: 0.30,
  token_token: 0.70,
  nft_crypto: 0.60,
  nft_nft: 0.40,
  native_crypto: 0.85,
  native_native: 0.70,
};

function normalRandom() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function choleskyDecomposition(matrix) {
  const n = matrix.length;
  const L = Array.from({ length: n }, () => new Float64Array(n));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) {
        sum += L[i][k] * L[j][k];
      }
      if (i === j) {
        const val = matrix[i][i] - sum;
        L[i][j] = val > 0 ? Math.sqrt(val) : 0;
      } else {
        L[i][j] = L[j][j] !== 0 ? (matrix[i][j] - sum) / L[j][j] : 0;
      }
    }
  }
  return L;
}

export class AssetPredictor {
  constructor(config = {}) {
    this.numSimulations = config.numSimulations || 1000;
    this.confidenceLevels = config.confidenceLevels || [0.05, 0.25, 0.50, 0.75, 0.95];
  }

  forecastReturns(assets, horizonMonths = 12) {
    if (!assets || assets.length === 0) return { forecasts: [], portfolio: null };

    const forecasts = assets.map(asset => {
      const params = this._getAssetParams(asset);
      const value = parseFloat(asset.value || asset.amount || 0);
      const monthlyReturn = params.annualReturn / 12;
      const monthlyVol = params.annualVolatility / Math.sqrt(12);

      const emaForecast = this._exponentialMovingAverage(value, monthlyReturn, horizonMonths);
      const scenarios = this._monteCarloAsset(value, monthlyReturn, monthlyVol, horizonMonths, params.minReturn / 12, params.maxReturn / 12);

      const percentiles = this._calculatePercentiles(scenarios.map(s => s[s.length - 1]));

      return {
        asset: { symbol: asset.symbol || 'Unknown', type: asset.type || 'unknown', currentValue: value },
        horizon: horizonMonths,
        emaForecast: Math.round(emaForecast),
        expectedValue: Math.round(percentiles.p50),
        percentiles: {
          p5: Math.round(percentiles.p5),
          p25: Math.round(percentiles.p25),
          p50: Math.round(percentiles.p50),
          p75: Math.round(percentiles.p75),
          p95: Math.round(percentiles.p95),
        },
        expectedReturn: value > 0 ? (percentiles.p50 - value) / value : 0,
        annualizedReturn: params.annualReturn,
        annualizedVolatility: params.annualVolatility,
        pathData: this._summarizePaths(scenarios, horizonMonths),
      };
    });

    const totalCurrentValue = forecasts.reduce((s, f) => s + f.asset.currentValue, 0);
    const totalExpected = forecasts.reduce((s, f) => s + f.expectedValue, 0);

    const portfolioScenarios = this._monteCarloPortfolio(assets, horizonMonths);
    const portfolioPercentiles = this._calculatePercentiles(portfolioScenarios.map(s => s[s.length - 1]));

    return {
      forecasts,
      portfolio: {
        currentValue: Math.round(totalCurrentValue),
        expectedValue: Math.round(totalExpected),
        percentiles: {
          p5: Math.round(portfolioPercentiles.p5),
          p25: Math.round(portfolioPercentiles.p25),
          p50: Math.round(portfolioPercentiles.p50),
          p75: Math.round(portfolioPercentiles.p75),
          p95: Math.round(portfolioPercentiles.p95),
        },
        expectedReturn: totalCurrentValue > 0 ? (totalExpected - totalCurrentValue) / totalCurrentValue : 0,
        pathData: this._summarizePaths(portfolioScenarios, horizonMonths),
      },
    };
  }

  predictVolatility(asset) {
    const params = this._getAssetParams(asset);
    const historicalPrices = asset.historicalPrices || [];

    let historicalVol = params.annualVolatility;
    if (historicalPrices.length >= 10) {
      const returns = [];
      for (let i = 1; i < historicalPrices.length; i++) {
        if (historicalPrices[i - 1] > 0) {
          returns.push(Math.log(historicalPrices[i] / historicalPrices[i - 1]));
        }
      }
      const mean = returns.reduce((s, r) => s + r, 0) / returns.length;
      const divisor = returns.length > 1 ? returns.length - 1 : 1;
      const variance = returns.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / divisor;
      historicalVol = Math.sqrt(variance * 252);
    }

    const impliedVol = params.annualVolatility;
    const blendedVol = historicalPrices.length >= 10
      ? historicalVol * 0.6 + impliedVol * 0.4
      : impliedVol;

    let regime;
    if (blendedVol < params.annualVolatility * 0.7) regime = 'low';
    else if (blendedVol > params.annualVolatility * 1.3) regime = 'high';
    else regime = 'normal';

    return {
      asset: { symbol: asset.symbol, type: asset.type },
      historicalVolatility: Math.round(historicalVol * 10000) / 10000,
      impliedVolatility: Math.round(impliedVol * 10000) / 10000,
      blendedVolatility: Math.round(blendedVol * 10000) / 10000,
      dailyVolatility: Math.round((blendedVol / Math.sqrt(252)) * 10000) / 10000,
      monthlyVolatility: Math.round((blendedVol / Math.sqrt(12)) * 10000) / 10000,
      regime,
      riskLevel: blendedVol < 0.15 ? 'low' : blendedVol < 0.35 ? 'moderate' : blendedVol < 0.60 ? 'high' : 'very_high',
    };
  }

  optimizePortfolio(assets, constraints = {}) {
    if (!assets || assets.length === 0) return { allocations: [], metrics: {} };

    const n = assets.length;
    const targetReturn = constraints.targetReturn || null;
    const maxAllocation = constraints.maxAllocation || 0.5;
    const minAllocation = constraints.minAllocation || 0.02;
    const riskTolerance = constraints.riskTolerance || 0.5;

    const returns = assets.map(a => this._getAssetParams(a).annualReturn);
    const vols = assets.map(a => this._getAssetParams(a).annualVolatility);
    const corrMatrix = this._buildCorrelationMatrix(assets);

    const covMatrix = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => corrMatrix[i][j] * vols[i] * vols[j])
    );

    let weights = new Array(n).fill(1 / n);
    const learningRate = 0.01;
    const iterations = 2000;

    for (let iter = 0; iter < iterations; iter++) {
      const portReturn = weights.reduce((s, w, i) => s + w * returns[i], 0);
      const portVar = this._portfolioVariance(weights, covMatrix);
      const portVol = Math.sqrt(portVar);

      const gradient = new Array(n);
      for (let i = 0; i < n; i++) {
        let covSum = 0;
        for (let j = 0; j < n; j++) {
          covSum += weights[j] * covMatrix[i][j];
        }
        const dVol = portVol > 0 ? covSum / portVol : 0;
        const dReturn = returns[i];

        if (targetReturn !== null) {
          gradient[i] = dVol - (riskTolerance * dReturn);
        } else {
          const sharpe = portVol > 0 ? portReturn / portVol : 0;
          gradient[i] = -(dReturn * portVol - portReturn * dVol) / (portVol * portVol + 1e-10);
        }
      }

      for (let i = 0; i < n; i++) {
        weights[i] -= learningRate * gradient[i];
      }

      weights = this._projectToSimplex(weights, minAllocation, maxAllocation);
    }

    const portReturn = weights.reduce((s, w, i) => s + w * returns[i], 0);
    const portVol = Math.sqrt(this._portfolioVariance(weights, covMatrix));
    const sharpe = portVol > 0 ? (portReturn - 0.04) / portVol : 0;

    const allocations = assets.map((asset, i) => ({
      asset: { symbol: asset.symbol || `Asset ${i + 1}`, type: asset.type },
      currentWeight: this._getCurrentWeight(asset, assets),
      optimizedWeight: Math.round(weights[i] * 10000) / 10000,
      expectedReturn: returns[i],
      volatility: vols[i],
      contribution: Math.round(weights[i] * returns[i] * 10000) / 10000,
    }));

    return {
      allocations,
      metrics: {
        expectedReturn: Math.round(portReturn * 10000) / 10000,
        volatility: Math.round(portVol * 10000) / 10000,
        sharpeRatio: Math.round(sharpe * 100) / 100,
        diversificationRatio: this._diversificationRatio(weights, vols, portVol),
      },
      constraints: { maxAllocation, minAllocation, riskTolerance, targetReturn },
    };
  }

  assessRisk(portfolio) {
    if (!portfolio || !portfolio.assets || portfolio.assets.length === 0) {
      return { var95: 0, cvar95: 0, sharpe: 0, sortino: 0, maxDrawdown: 0 };
    }

    const scenarios = this._monteCarloPortfolio(portfolio.assets, 12);
    const finalValues = scenarios.map(s => s[s.length - 1]);
    const totalValue = portfolio.assets.reduce((s, a) => s + parseFloat(a.value || a.amount || 0), 0);

    const returns = finalValues.map(v => (v - totalValue) / totalValue);
    returns.sort((a, b) => a - b);

    const var95Index = Math.floor(returns.length * 0.05);
    const var95 = -returns[var95Index];

    const cvar95Values = returns.slice(0, var95Index + 1);
    const cvar95 = cvar95Values.length > 0 ? -(cvar95Values.reduce((s, r) => s + r, 0) / cvar95Values.length) : var95;

    const meanReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
    const riskDivisor = returns.length > 1 ? returns.length - 1 : 1;
    const stdDev = Math.sqrt(returns.reduce((s, r) => s + Math.pow(r - meanReturn, 2), 0) / riskDivisor);
    const sharpe = stdDev > 0 ? (meanReturn - 0.04) / stdDev : 0;

    const downsideReturns = returns.filter(r => r < 0);
    const downsideDev = downsideReturns.length > 0
      ? Math.sqrt(downsideReturns.reduce((s, r) => s + r * r, 0) / downsideReturns.length)
      : 0.01;
    const sortino = downsideDev > 0 ? (meanReturn - 0.04) / downsideDev : 0;

    let maxDrawdown = 0;
    for (const path of scenarios) {
      let peak = path[0];
      for (let i = 1; i < path.length; i++) {
        if (path[i] > peak) peak = path[i];
        const drawdown = (peak - path[i]) / peak;
        if (drawdown > maxDrawdown) maxDrawdown = drawdown;
      }
    }

    const weights = portfolio.assets.map(a => {
      const v = parseFloat(a.value || a.amount || 0);
      return totalValue > 0 ? v / totalValue : 0;
    });
    const hhi = weights.reduce((s, w) => s + w * w, 0);
    const concentration = Math.round(hhi * 10000) / 10000;

    let riskLevel;
    if (var95 < 0.05) riskLevel = 'low';
    else if (var95 < 0.15) riskLevel = 'moderate';
    else if (var95 < 0.30) riskLevel = 'high';
    else riskLevel = 'very_high';

    return {
      var95: Math.round(var95 * 10000) / 10000,
      var95Dollar: Math.round(var95 * totalValue),
      cvar95: Math.round(cvar95 * 10000) / 10000,
      cvar95Dollar: Math.round(cvar95 * totalValue),
      sharpe: Math.round(sharpe * 100) / 100,
      sortino: Math.round(sortino * 100) / 100,
      maxDrawdown: Math.round(maxDrawdown * 10000) / 10000,
      maxDrawdownDollar: Math.round(maxDrawdown * totalValue),
      concentration,
      riskLevel,
      meanReturn: Math.round(meanReturn * 10000) / 10000,
      volatility: Math.round(stdDev * 10000) / 10000,
      portfolioValue: Math.round(totalValue),
    };
  }

  getCorrelationMatrix(assets) {
    if (!assets || assets.length === 0) return { matrix: [], labels: [] };

    const labels = assets.map(a => a.symbol || a.type || 'Unknown');
    const matrix = this._buildCorrelationMatrix(assets);

    const formattedMatrix = matrix.map(row =>
      row.map(val => Math.round(val * 100) / 100)
    );

    return { matrix: formattedMatrix, labels };
  }

  generateScenarios(portfolio, numScenarios = 5) {
    if (!portfolio || !portfolio.assets || portfolio.assets.length === 0) return { scenarios: [] };

    const totalValue = portfolio.assets.reduce((s, a) => s + parseFloat(a.value || a.amount || 0), 0);
    const horizonMonths = portfolio.horizonMonths || 12;

    const scenarioDefs = [
      { name: 'Bull Market', returnMultiplier: 2.0, volMultiplier: 0.8 },
      { name: 'Base Case', returnMultiplier: 1.0, volMultiplier: 1.0 },
      { name: 'Bear Market', returnMultiplier: -0.5, volMultiplier: 1.5 },
      { name: 'High Volatility', returnMultiplier: 0.8, volMultiplier: 2.0 },
      { name: 'Crypto Winter', returnMultiplier: -1.0, volMultiplier: 2.5 },
    ];

    const scenarios = scenarioDefs.slice(0, numScenarios).map(scenarioDef => {
      const adjustedAssets = portfolio.assets.map(asset => {
        const params = this._getAssetParams(asset);
        return {
          ...asset,
          _adjustedReturn: params.annualReturn * scenarioDef.returnMultiplier,
          _adjustedVol: params.annualVolatility * scenarioDef.volMultiplier,
        };
      });

      const paths = [];
      const simCount = 200;
      for (let sim = 0; sim < simCount; sim++) {
        const path = [totalValue];
        let current = totalValue;
        for (let m = 0; m < horizonMonths; m++) {
          let monthReturn = 0;
          for (const asset of adjustedAssets) {
            const weight = parseFloat(asset.value || asset.amount || 0) / totalValue;
            const mr = asset._adjustedReturn / 12;
            const mv = asset._adjustedVol / Math.sqrt(12);
            monthReturn += weight * (mr + mv * normalRandom());
          }
          current *= (1 + monthReturn);
          current = Math.max(current, 0);
          path.push(Math.round(current));
        }
        paths.push(path);
      }

      const finalValues = paths.map(p => p[p.length - 1]);
      finalValues.sort((a, b) => a - b);

      return {
        name: scenarioDef.name,
        finalValue: {
          p5: finalValues[Math.floor(finalValues.length * 0.05)],
          p25: finalValues[Math.floor(finalValues.length * 0.25)],
          median: finalValues[Math.floor(finalValues.length * 0.50)],
          p75: finalValues[Math.floor(finalValues.length * 0.75)],
          p95: finalValues[Math.floor(finalValues.length * 0.95)],
        },
        expectedReturn: totalValue > 0 ? (finalValues[Math.floor(finalValues.length * 0.5)] - totalValue) / totalValue : 0,
        worstCase: finalValues[0],
        bestCase: finalValues[finalValues.length - 1],
        probabilityOfLoss: finalValues.filter(v => v < totalValue).length / finalValues.length,
      };
    });

    return {
      scenarios,
      portfolioValue: Math.round(totalValue),
      horizonMonths,
    };
  }

  _getAssetParams(asset) {
    const assetType = (asset.type || 'crypto').toLowerCase();
    return ASSET_CLASS_DEFAULTS[assetType] || ASSET_CLASS_DEFAULTS.crypto;
  }

  _exponentialMovingAverage(currentValue, monthlyReturn, months) {
    const alpha = 2 / (months + 1);
    let ema = currentValue;
    for (let m = 0; m < months; m++) {
      const projected = ema * (1 + monthlyReturn);
      ema = alpha * projected + (1 - alpha) * ema;
    }
    return ema;
  }

  _monteCarloAsset(value, monthlyReturn, monthlyVol, months, minMonthly, maxMonthly) {
    const scenarios = [];
    for (let sim = 0; sim < this.numSimulations; sim++) {
      const path = [value];
      let current = value;
      for (let m = 0; m < months; m++) {
        let r = monthlyReturn + monthlyVol * normalRandom();
        r = Math.max(minMonthly, Math.min(maxMonthly, r));
        current *= (1 + r);
        current = Math.max(current, 0);
        path.push(current);
      }
      scenarios.push(path);
    }
    return scenarios;
  }

  _monteCarloPortfolio(assets, horizonMonths) {
    const totalValue = assets.reduce((s, a) => s + parseFloat(a.value || a.amount || 0), 0);
    if (totalValue === 0) return [[0]];

    const weights = assets.map(a => parseFloat(a.value || a.amount || 0) / totalValue);
    const params = assets.map(a => this._getAssetParams(a));
    const corrMatrix = this._buildCorrelationMatrix(assets);
    const L = choleskyDecomposition(corrMatrix);
    const n = assets.length;

    const scenarios = [];
    for (let sim = 0; sim < this.numSimulations; sim++) {
      const path = [totalValue];
      let current = totalValue;
      for (let m = 0; m < horizonMonths; m++) {
        const z = Array.from({ length: n }, () => normalRandom());
        const correlated = new Array(n).fill(0);
        for (let i = 0; i < n; i++) {
          for (let j = 0; j <= i; j++) {
            correlated[i] += L[i][j] * z[j];
          }
        }

        let portfolioReturn = 0;
        for (let i = 0; i < n; i++) {
          const mr = params[i].annualReturn / 12;
          const mv = params[i].annualVolatility / Math.sqrt(12);
          const assetReturn = mr + mv * correlated[i];
          portfolioReturn += weights[i] * assetReturn;
        }

        current *= (1 + portfolioReturn);
        current = Math.max(current, 0);
        path.push(current);
      }
      scenarios.push(path);
    }
    return scenarios;
  }

  _buildCorrelationMatrix(assets) {
    const n = assets.length;
    const matrix = Array.from({ length: n }, () => new Array(n).fill(0));

    for (let i = 0; i < n; i++) {
      matrix[i][i] = 1.0;
      for (let j = i + 1; j < n; j++) {
        const typeA = this._normalizeType(assets[i].type);
        const typeB = this._normalizeType(assets[j].type);
        const key1 = `${typeA}_${typeB}`;
        const key2 = `${typeB}_${typeA}`;
        const corr = DEFAULT_CORRELATION_MATRIX[key1] || DEFAULT_CORRELATION_MATRIX[key2] || 0.30;
        matrix[i][j] = corr;
        matrix[j][i] = corr;
      }
    }
    return matrix;
  }

  _normalizeType(type) {
    const t = (type || 'crypto').toLowerCase();
    if (t === 'native' || t === 'token' || t === 'nft') return t;
    if (t === 'equity' || t === 'stock') return 'stock';
    if (t === 'bond' || t === 'fixed_income') return 'fixed_income';
    if (t === 'property' || t === 'real_estate') return 'real_estate';
    return 'crypto';
  }

  _portfolioVariance(weights, covMatrix) {
    let variance = 0;
    for (let i = 0; i < weights.length; i++) {
      for (let j = 0; j < weights.length; j++) {
        variance += weights[i] * weights[j] * covMatrix[i][j];
      }
    }
    return variance;
  }

  _projectToSimplex(weights, minW, maxW) {
    const n = weights.length;
    let projected = weights.map(w => Math.max(minW, Math.min(maxW, w)));
    const sum = projected.reduce((s, w) => s + w, 0);
    if (sum > 0) {
      projected = projected.map(w => w / sum);
    } else {
      projected = new Array(n).fill(1 / n);
    }
    return projected.map(w => Math.max(minW, Math.min(maxW, w)));
  }

  _getCurrentWeight(asset, allAssets) {
    const totalValue = allAssets.reduce((s, a) => s + parseFloat(a.value || a.amount || 0), 0);
    const assetValue = parseFloat(asset.value || asset.amount || 0);
    return totalValue > 0 ? Math.round((assetValue / totalValue) * 10000) / 10000 : 0;
  }

  _calculatePercentiles(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const n = sorted.length;
    return {
      p5: sorted[Math.floor(n * 0.05)],
      p25: sorted[Math.floor(n * 0.25)],
      p50: sorted[Math.floor(n * 0.50)],
      p75: sorted[Math.floor(n * 0.75)],
      p95: sorted[Math.floor(n * 0.95)],
    };
  }

  _summarizePaths(scenarios, horizonMonths) {
    const monthlyData = [];
    for (let m = 0; m <= horizonMonths; m++) {
      const values = scenarios.map(s => s[m]).filter(v => v !== undefined);
      values.sort((a, b) => a - b);
      const n = values.length;
      monthlyData.push({
        month: m,
        p5: Math.round(values[Math.floor(n * 0.05)]),
        p25: Math.round(values[Math.floor(n * 0.25)]),
        median: Math.round(values[Math.floor(n * 0.50)]),
        p75: Math.round(values[Math.floor(n * 0.75)]),
        p95: Math.round(values[Math.floor(n * 0.95)]),
      });
    }
    return monthlyData;
  }

  _diversificationRatio(weights, vols, portVol) {
    const weightedAvgVol = weights.reduce((s, w, i) => s + w * vols[i], 0);
    return portVol > 0 ? Math.round((weightedAvgVol / portVol) * 100) / 100 : 1;
  }
}

export default AssetPredictor;
