import { metricProcessor } from './metric-processor.js';

const INSIGHT_TYPES = { OPPORTUNITY: 'opportunity', WARNING: 'warning', ACHIEVEMENT: 'achievement', RECOMMENDATION: 'recommendation' };
const SEVERITY = { HIGH: 'high', MEDIUM: 'medium', LOW: 'low' };

function zScore(value, mean, stddev) {
  if (stddev === 0) return 0;
  return (value - mean) / stddev;
}

function pearsonCorrelation(arrA, arrB) {
  const n = Math.min(arrA.length, arrB.length);
  if (n < 3) return 0;

  let sumA = 0, sumB = 0, sumAB = 0, sumA2 = 0, sumB2 = 0;
  for (let i = 0; i < n; i++) {
    sumA += arrA[i];
    sumB += arrB[i];
    sumAB += arrA[i] * arrB[i];
    sumA2 += arrA[i] * arrA[i];
    sumB2 += arrB[i] * arrB[i];
  }

  const num = n * sumAB - sumA * sumB;
  const den = Math.sqrt((n * sumA2 - sumA * sumA) * (n * sumB2 - sumB * sumB));
  if (den === 0) return 0;
  return num / den;
}

function autocorrelation(data, lag) {
  const n = data.length;
  if (n < lag + 2) return 0;
  const m = data.reduce((s, v) => s + v, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    den += (data[i] - m) ** 2;
    if (i >= lag) {
      num += (data[i] - m) * (data[i - lag] - m);
    }
  }
  if (den === 0) return 0;
  return num / den;
}

class InsightEngine {
  detectAnomalies(data) {
    if (!Array.isArray(data) || data.length < 5) return [];

    const values = data.map(d => (typeof d === 'number' ? d : d.value ?? 0));
    const stats = metricProcessor.getStatistics(values);
    const anomalies = [];

    for (let i = 0; i < values.length; i++) {
      const z = zScore(values[i], stats.mean, stats.stddev);
      if (Math.abs(z) > 2.5) {
        anomalies.push({
          index: i,
          value: values[i],
          timestamp: typeof data[i] === 'object' ? data[i].timestamp : undefined,
          zScore: z,
          method: 'z-score',
          severity: Math.abs(z) > 3.5 ? SEVERITY.HIGH : Math.abs(z) > 3 ? SEVERITY.MEDIUM : SEVERITY.LOW,
          direction: z > 0 ? 'above' : 'below',
        });
      }
    }

    const sorted = [...values].sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length * 0.25)];
    const q3 = sorted[Math.floor(sorted.length * 0.75)];
    const iqr = q3 - q1;
    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;

    for (let i = 0; i < values.length; i++) {
      if (values[i] < lowerFence || values[i] > upperFence) {
        const alreadyFound = anomalies.find(a => a.index === i);
        if (!alreadyFound) {
          anomalies.push({
            index: i,
            value: values[i],
            timestamp: typeof data[i] === 'object' ? data[i].timestamp : undefined,
            method: 'iqr',
            severity: values[i] < q1 - 3 * iqr || values[i] > q3 + 3 * iqr ? SEVERITY.HIGH : SEVERITY.MEDIUM,
            direction: values[i] > upperFence ? 'above' : 'below',
            bounds: { lower: lowerFence, upper: upperFence },
          });
        } else {
          alreadyFound.confirmedByIQR = true;
        }
      }
    }

    return anomalies.sort((a, b) => {
      const sevOrder = { high: 0, medium: 1, low: 2 };
      return sevOrder[a.severity] - sevOrder[b.severity];
    });
  }

  analyzeTrends(metrics) {
    const results = {};
    for (const [name, data] of Object.entries(metrics)) {
      const values = Array.isArray(data) ? data : [data];
      const trendResult = metricProcessor.detectTrends(values);
      const growth = metricProcessor.calculateGrowthRate(values);

      results[name] = {
        ...trendResult,
        growth,
        dataPoints: values.length,
        latestValue: values.length > 0 ? (typeof values[values.length - 1] === 'number' ? values[values.length - 1] : values[values.length - 1].value) : null,
      };
    }
    return results;
  }

  recognizePatterns(history) {
    if (!Array.isArray(history) || history.length < 10) {
      return { seasonality: null, cycles: [], breakouts: [] };
    }

    const values = history.map(d => (typeof d === 'number' ? d : d.value ?? 0));

    const seasonality = this._detectSeasonality(values);
    const cycles = this._detectCycles(values);
    const breakouts = this._detectBreakouts(values);

    return { seasonality, cycles, breakouts };
  }

  _detectSeasonality(values) {
    const candidateLags = [7, 14, 24, 30, 60, 90, 365];
    let bestLag = 0;
    let bestCorr = 0;

    for (const lag of candidateLags) {
      if (values.length <= lag + 2) continue;
      const ac = autocorrelation(values, lag);
      if (ac > bestCorr && ac > 0.3) {
        bestCorr = ac;
        bestLag = lag;
      }
    }

    if (bestCorr < 0.3) return null;

    const labels = { 7: 'weekly', 14: 'biweekly', 24: 'daily', 30: 'monthly', 60: 'bimonthly', 90: 'quarterly', 365: 'yearly' };
    return { period: bestLag, label: labels[bestLag] || `${bestLag}-point`, strength: bestCorr };
  }

  _detectCycles(values) {
    const cycles = [];
    const windowSize = Math.max(3, Math.floor(values.length / 10));
    const smoothed = [];
    for (let i = 0; i < values.length; i++) {
      const start = Math.max(0, i - Math.floor(windowSize / 2));
      const end = Math.min(values.length, i + Math.ceil(windowSize / 2));
      const slice = values.slice(start, end);
      smoothed.push(slice.reduce((s, v) => s + v, 0) / slice.length);
    }

    const peaks = [];
    const valleys = [];
    for (let i = 1; i < smoothed.length - 1; i++) {
      if (smoothed[i] > smoothed[i - 1] && smoothed[i] > smoothed[i + 1]) {
        peaks.push({ index: i, value: smoothed[i] });
      }
      if (smoothed[i] < smoothed[i - 1] && smoothed[i] < smoothed[i + 1]) {
        valleys.push({ index: i, value: smoothed[i] });
      }
    }

    if (peaks.length >= 2) {
      const peakGaps = [];
      for (let i = 1; i < peaks.length; i++) {
        peakGaps.push(peaks[i].index - peaks[i - 1].index);
      }
      const avgGap = peakGaps.reduce((s, v) => s + v, 0) / peakGaps.length;
      const gapStddev = Math.sqrt(peakGaps.reduce((s, v) => s + (v - avgGap) ** 2, 0) / peakGaps.length);
      const regularity = avgGap === 0 ? 0 : 1 - (gapStddev / avgGap);

      cycles.push({
        type: 'peak_cycle',
        averagePeriod: avgGap,
        regularity: Math.max(0, regularity),
        peakCount: peaks.length,
        valleyCount: valleys.length,
      });
    }

    return cycles;
  }

  _detectBreakouts(values) {
    const breakouts = [];
    const windowSize = Math.min(20, Math.floor(values.length / 3));
    if (windowSize < 3) return breakouts;

    for (let i = windowSize; i < values.length; i++) {
      const window = values.slice(i - windowSize, i);
      const windowMean = window.reduce((s, v) => s + v, 0) / window.length;
      const windowStddev = Math.sqrt(window.reduce((s, v) => s + (v - windowMean) ** 2, 0) / window.length);

      const current = values[i];
      if (windowStddev > 0 && Math.abs(current - windowMean) > 2.5 * windowStddev) {
        breakouts.push({
          index: i,
          value: current,
          expectedRange: { low: windowMean - 2 * windowStddev, high: windowMean + 2 * windowStddev },
          direction: current > windowMean ? 'up' : 'down',
          magnitude: Math.abs(current - windowMean) / windowStddev,
        });
      }
    }

    return breakouts;
  }

  generateRecommendations(context) {
    const recommendations = [];

    if (context.trends) {
      for (const [name, trend] of Object.entries(context.trends)) {
        if (trend.trend === 'falling' && trend.confidence > 0.5) {
          recommendations.push({
            type: INSIGHT_TYPES.WARNING,
            metric: name,
            title: `Declining ${name.replace(/[._]/g, ' ')}`,
            description: `${name.replace(/[._]/g, ' ')} has been declining with ${(trend.confidence * 100).toFixed(0)}% confidence. Current slope: ${trend.slope.toFixed(4)} per period.`,
            impact: trend.confidence > 0.7 ? SEVERITY.HIGH : SEVERITY.MEDIUM,
            action: `Review recent changes affecting ${name.replace(/[._]/g, ' ')} and identify root causes.`,
          });
        }
        if (trend.trend === 'rising' && name.includes('error')) {
          recommendations.push({
            type: INSIGHT_TYPES.WARNING,
            metric: name,
            title: `Increasing error rate`,
            description: `Error-related metric "${name}" is trending upward.`,
            impact: SEVERITY.HIGH,
            action: `Investigate error logs and recent deployments for regression.`,
          });
        }
        if (trend.trend === 'rising' && (name.includes('revenue') || name.includes('tvl') || name.includes('estate'))) {
          recommendations.push({
            type: INSIGHT_TYPES.ACHIEVEMENT,
            metric: name,
            title: `Growth in ${name.replace(/[._]/g, ' ')}`,
            description: `${name.replace(/[._]/g, ' ')} shows sustained growth with ${(trend.growth.totalGrowth).toFixed(1)}% total increase.`,
            impact: SEVERITY.LOW,
            action: `Continue current strategy. Consider scaling infrastructure proactively.`,
          });
        }
      }
    }

    if (context.anomalies) {
      const highSeverity = context.anomalies.filter(a => a.severity === SEVERITY.HIGH);
      if (highSeverity.length > 0) {
        recommendations.push({
          type: INSIGHT_TYPES.WARNING,
          title: `${highSeverity.length} high-severity anomalies detected`,
          description: `Detected ${highSeverity.length} anomalous data points requiring attention.`,
          impact: SEVERITY.HIGH,
          action: `Investigate each anomaly for potential system issues or unusual user behavior.`,
          data: highSeverity,
        });
      }
    }

    if (context.performance) {
      const perfEntries = Object.entries(context.performance);
      for (const [name, stats] of perfEntries) {
        if (name.includes('api') && stats.p95 > 2000) {
          recommendations.push({
            type: INSIGHT_TYPES.RECOMMENDATION,
            metric: name,
            title: `Slow API response times`,
            description: `P95 for ${name} is ${stats.p95.toFixed(0)}ms, exceeding the 2000ms threshold.`,
            impact: SEVERITY.HIGH,
            action: `Profile slow endpoints, consider caching, query optimization, or CDN usage.`,
          });
        }
        if (name.includes('memory') && stats.mean > 80) {
          recommendations.push({
            type: INSIGHT_TYPES.WARNING,
            metric: name,
            title: `High memory usage`,
            description: `Average memory usage at ${stats.mean.toFixed(1)}%.`,
            impact: SEVERITY.MEDIUM,
            action: `Check for memory leaks, optimize data structures, increase heap limits if needed.`,
          });
        }
      }
    }

    return this.rankInsights(recommendations);
  }

  predictNextValue(series, steps = 1) {
    if (!Array.isArray(series) || series.length < 3) return [];

    const values = series.map(d => (typeof d === 'number' ? d : d.value ?? 0));
    const alpha = 0.3;
    const beta = 0.1;
    const gamma = 0.2;

    let level = values[0];
    let trend = values.length > 1 ? values[1] - values[0] : 0;

    const seasonLength = Math.min(7, Math.floor(values.length / 2));
    const seasonals = new Array(seasonLength).fill(0);
    if (values.length >= seasonLength * 2) {
      for (let i = 0; i < seasonLength; i++) {
        let sum = 0;
        let count = 0;
        for (let j = i; j < values.length; j += seasonLength) {
          sum += values[j];
          count++;
        }
        seasonals[i] = count > 0 ? sum / count : 0;
      }
      const seasonMean = seasonals.reduce((s, v) => s + v, 0) / seasonLength;
      for (let i = 0; i < seasonLength; i++) {
        seasonals[i] = seasonMean === 0 ? 0 : seasonals[i] - seasonMean;
      }
    }

    for (let i = 1; i < values.length; i++) {
      const seasonal = seasonals[i % seasonLength];
      const prevLevel = level;
      level = alpha * (values[i] - seasonal) + (1 - alpha) * (prevLevel + trend);
      trend = beta * (level - prevLevel) + (1 - beta) * trend;
      seasonals[i % seasonLength] = gamma * (values[i] - level) + (1 - gamma) * seasonal;
    }

    const predictions = [];
    for (let i = 1; i <= steps; i++) {
      const seasonal = seasonals[(values.length + i - 1) % seasonLength];
      const predicted = level + trend * i + seasonal;
      predictions.push({
        step: i,
        value: predicted,
        confidence: Math.max(0.1, 1 - (i * 0.1)),
        lower: predicted - 1.96 * Math.sqrt(i) * (metricProcessor.getStatistics(values)?.stddev || 0),
        upper: predicted + 1.96 * Math.sqrt(i) * (metricProcessor.getStatistics(values)?.stddev || 0),
      });
    }

    return predictions;
  }

  correlateMetrics(metricA, metricB) {
    const valuesA = (Array.isArray(metricA) ? metricA : []).map(d => (typeof d === 'number' ? d : d.value ?? 0));
    const valuesB = (Array.isArray(metricB) ? metricB : []).map(d => (typeof d === 'number' ? d : d.value ?? 0));

    const n = Math.min(valuesA.length, valuesB.length);
    if (n < 3) return { correlation: 0, strength: 'insufficient_data', significant: false };

    const r = pearsonCorrelation(valuesA.slice(0, n), valuesB.slice(0, n));
    const absR = Math.abs(r);

    let strength;
    if (absR > 0.8) strength = 'very_strong';
    else if (absR > 0.6) strength = 'strong';
    else if (absR > 0.4) strength = 'moderate';
    else if (absR > 0.2) strength = 'weak';
    else strength = 'negligible';

    const tStat = r * Math.sqrt((n - 2) / (1 - r * r));
    const significant = Math.abs(tStat) > 2.0;

    return {
      correlation: r,
      strength,
      direction: r > 0 ? 'positive' : r < 0 ? 'negative' : 'none',
      significant,
      tStatistic: tStat,
      sampleSize: n,
    };
  }

  generateInsightSummary(metrics) {
    const summaryParts = [];
    const trends = this.analyzeTrends(metrics);

    const risingMetrics = Object.entries(trends).filter(([, t]) => t.trend === 'rising');
    const fallingMetrics = Object.entries(trends).filter(([, t]) => t.trend === 'falling');
    const volatileMetrics = Object.entries(trends).filter(([, t]) => t.trend === 'volatile');

    if (risingMetrics.length > 0) {
      const names = risingMetrics.map(([n]) => n.replace(/[._]/g, ' ')).join(', ');
      summaryParts.push(`Positive trends detected in: ${names}.`);
    }

    if (fallingMetrics.length > 0) {
      const names = fallingMetrics.map(([n]) => n.replace(/[._]/g, ' ')).join(', ');
      summaryParts.push(`Declining trends noted in: ${names}. Review recommended.`);
    }

    if (volatileMetrics.length > 0) {
      const names = volatileMetrics.map(([n]) => n.replace(/[._]/g, ' ')).join(', ');
      summaryParts.push(`Volatility observed in: ${names}. Monitoring closely.`);
    }

    const allValues = Object.values(metrics).flatMap(d => Array.isArray(d) ? d.map(v => v.value ?? v) : [d.value ?? d]);
    const anomalies = this.detectAnomalies(allValues);
    if (anomalies.length > 0) {
      summaryParts.push(`${anomalies.length} anomal${anomalies.length === 1 ? 'y' : 'ies'} detected across all metrics.`);
    }

    if (summaryParts.length === 0) {
      summaryParts.push('All metrics are within normal ranges. No significant patterns detected.');
    }

    return {
      summary: summaryParts.join(' '),
      risingCount: risingMetrics.length,
      fallingCount: fallingMetrics.length,
      volatileCount: volatileMetrics.length,
      anomalyCount: anomalies.length,
      generatedAt: new Date().toISOString(),
    };
  }

  rankInsights(insights) {
    const impactScore = { high: 30, medium: 20, low: 10 };
    const typeScore = { warning: 15, opportunity: 12, recommendation: 8, achievement: 5 };

    return [...insights].sort((a, b) => {
      const scoreA = (impactScore[a.impact] || 0) + (typeScore[a.type] || 0);
      const scoreB = (impactScore[b.impact] || 0) + (typeScore[b.type] || 0);
      return scoreB - scoreA;
    }).map((insight, idx) => ({ ...insight, rank: idx + 1 }));
  }
}

export const insightEngine = new InsightEngine();
export { INSIGHT_TYPES, SEVERITY };
export default InsightEngine;
