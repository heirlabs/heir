function mean(data) {
  if (data.length === 0) return 0;
  return data.reduce((s, v) => s + v, 0) / data.length;
}

function median(data) {
  if (data.length === 0) return 0;
  const sorted = [...data].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function mode(data) {
  if (data.length === 0) return 0;
  const freq = new Map();
  let maxFreq = 0;
  let modeVal = data[0];
  for (const v of data) {
    const count = (freq.get(v) || 0) + 1;
    freq.set(v, count);
    if (count > maxFreq) {
      maxFreq = count;
      modeVal = v;
    }
  }
  return modeVal;
}

function variance(data) {
  if (data.length < 2) return 0;
  const m = mean(data);
  return data.reduce((s, v) => s + (v - m) ** 2, 0) / (data.length - 1);
}

function stddev(data) {
  return Math.sqrt(variance(data));
}

function skewness(data) {
  if (data.length < 3) return 0;
  const n = data.length;
  const m = mean(data);
  const s = stddev(data);
  if (s === 0) return 0;
  const sum = data.reduce((acc, v) => acc + ((v - m) / s) ** 3, 0);
  return (n / ((n - 1) * (n - 2))) * sum;
}

function kurtosis(data) {
  if (data.length < 4) return 0;
  const n = data.length;
  const m = mean(data);
  const s = stddev(data);
  if (s === 0) return 0;
  const sum = data.reduce((acc, v) => acc + ((v - m) / s) ** 4, 0);
  const coeff = (n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3));
  const correction = (3 * (n - 1) ** 2) / ((n - 2) * (n - 3));
  return coeff * sum - correction;
}

function linearRegression(data) {
  const n = data.length;
  if (n < 2) return { slope: 0, intercept: data[0] || 0, r2: 0 };

  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += data[i];
    sumXY += i * data[i];
    sumX2 += i * i;
    sumY2 += data[i] * data[i];
  }

  const denom = n * sumX2 - sumX * sumX;
  if (denom === 0) return { slope: 0, intercept: mean(data), r2: 0 };

  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  const ssTot = sumY2 - (sumY * sumY) / n;
  const ssRes = data.reduce((s, y, i) => s + (y - (intercept + slope * i)) ** 2, 0);
  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;

  return { slope, intercept, r2: Math.max(0, r2) };
}

class MetricProcessor {
  processData(rawData) {
    if (!rawData || typeof rawData !== 'object') return {};

    const processed = {};
    for (const [name, metric] of Object.entries(rawData)) {
      const value = typeof metric === 'number' ? metric : (metric.value ?? 0);
      processed[name] = {
        name,
        value,
        type: metric.type || 'gauge',
        category: metric.category || 'general',
        unit: metric.unit || 'count',
        timestamp: metric.timestamp || Date.now(),
        normalized: value,
      };
    }
    return processed;
  }

  aggregate(metrics, period) {
    if (!Array.isArray(metrics) || metrics.length === 0) return [];

    const bucketMs = {
      hourly: 3600000,
      daily: 86400000,
      weekly: 7 * 86400000,
      monthly: 30 * 86400000,
    }[period] || 86400000;

    const buckets = new Map();
    for (const entry of metrics) {
      const ts = entry.timestamp || 0;
      const key = Math.floor(ts / bucketMs) * bucketMs;
      if (!buckets.has(key)) {
        buckets.set(key, []);
      }
      buckets.get(key).push(entry.value ?? entry);
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a - b)
      .map(([timestamp, values]) => ({
        timestamp,
        mean: mean(values),
        median: median(values),
        min: Math.min(...values),
        max: Math.max(...values),
        sum: values.reduce((s, v) => s + v, 0),
        count: values.length,
        stddev: stddev(values),
      }));
  }

  calculateMovingAverage(data, window) {
    if (!Array.isArray(data) || data.length === 0 || window < 1) return [];
    const values = data.map(d => (typeof d === 'number' ? d : d.value ?? 0));
    const result = [];
    for (let i = 0; i < values.length; i++) {
      const start = Math.max(0, i - window + 1);
      const windowSlice = values.slice(start, i + 1);
      result.push({
        index: i,
        timestamp: typeof data[i] === 'object' ? data[i].timestamp : undefined,
        value: mean(windowSlice),
        originalValue: values[i],
      });
    }
    return result;
  }

  calculatePercentile(data, percentile) {
    if (!Array.isArray(data) || data.length === 0) return 0;
    const values = data.map(d => (typeof d === 'number' ? d : d.value ?? 0));
    const sorted = [...values].sort((a, b) => a - b);
    const rank = (percentile / 100) * (sorted.length - 1);
    const lower = Math.floor(rank);
    const upper = Math.ceil(rank);
    if (lower === upper) return sorted[lower];
    const frac = rank - lower;
    return sorted[lower] + frac * (sorted[upper] - sorted[lower]);
  }

  detectTrends(data) {
    if (!Array.isArray(data) || data.length < 3) {
      return { trend: 'insufficient_data', slope: 0, r2: 0, confidence: 0 };
    }

    const values = data.map(d => (typeof d === 'number' ? d : d.value ?? 0));
    const reg = linearRegression(values);
    const s = stddev(values);
    const m = mean(values);
    const cv = m === 0 ? 0 : (s / Math.abs(m)) * 100;

    let trend;
    const normalizedSlope = m === 0 ? reg.slope : reg.slope / Math.abs(m);

    if (cv > 50) {
      trend = 'volatile';
    } else if (normalizedSlope > 0.01 && reg.r2 > 0.3) {
      trend = 'rising';
    } else if (normalizedSlope < -0.01 && reg.r2 > 0.3) {
      trend = 'falling';
    } else {
      trend = 'stable';
    }

    return {
      trend,
      slope: reg.slope,
      r2: reg.r2,
      confidence: reg.r2,
      mean: m,
      stddev: s,
      cv,
      direction: reg.slope > 0 ? 'up' : reg.slope < 0 ? 'down' : 'flat',
    };
  }

  calculateGrowthRate(data) {
    if (!Array.isArray(data) || data.length < 2) {
      return { periodOverPeriod: 0, cagr: 0, totalGrowth: 0 };
    }

    const values = data.map(d => (typeof d === 'number' ? d : d.value ?? 0));
    const first = values[0];
    const last = values[values.length - 1];

    const totalGrowth = first === 0 ? 0 : ((last - first) / Math.abs(first)) * 100;

    const prev = values[values.length - 2];
    const periodOverPeriod = prev === 0 ? 0 : ((last - prev) / Math.abs(prev)) * 100;

    const n = values.length - 1;
    let cagr = 0;
    if (first > 0 && last > 0 && n > 0) {
      cagr = (Math.pow(last / first, 1 / n) - 1) * 100;
    }

    return { periodOverPeriod, cagr, totalGrowth, first, last, periods: n };
  }

  generateBenchmarks(metrics) {
    const benchmarks = {};
    for (const [name, entries] of Object.entries(metrics)) {
      const values = Array.isArray(entries) ? entries.map(e => e.value ?? e) : [entries.value ?? entries];
      if (values.length === 0) continue;

      benchmarks[name] = {
        p50: this.calculatePercentile(values, 50),
        p75: this.calculatePercentile(values, 75),
        p90: this.calculatePercentile(values, 90),
        p95: this.calculatePercentile(values, 95),
        p99: this.calculatePercentile(values, 99),
        mean: mean(values),
        min: Math.min(...values),
        max: Math.max(...values),
        stddev: stddev(values),
      };
    }
    return benchmarks;
  }

  compareToBaseline(current, baseline) {
    const comparison = {};
    for (const [name, currentVal] of Object.entries(current)) {
      const baselineVal = baseline[name];
      if (baselineVal === undefined) {
        comparison[name] = { current: currentVal, baseline: null, delta: null, percentChange: null, status: 'new' };
        continue;
      }

      const cv = typeof currentVal === 'number' ? currentVal : (currentVal.value ?? 0);
      const bv = typeof baselineVal === 'number' ? baselineVal : (baselineVal.value ?? 0);
      const delta = cv - bv;
      const percentChange = bv === 0 ? 0 : (delta / Math.abs(bv)) * 100;

      let status;
      if (Math.abs(percentChange) < 5) status = 'stable';
      else if (percentChange > 20) status = 'significant_increase';
      else if (percentChange > 0) status = 'increase';
      else if (percentChange < -20) status = 'significant_decrease';
      else status = 'decrease';

      comparison[name] = { current: cv, baseline: bv, delta, percentChange, status };
    }
    return comparison;
  }

  getStatistics(data) {
    const values = Array.isArray(data) ? data.map(d => (typeof d === 'number' ? d : d.value ?? 0)) : [];
    if (values.length === 0) return null;
    return {
      mean: mean(values),
      median: median(values),
      mode: mode(values),
      variance: variance(values),
      stddev: stddev(values),
      skewness: skewness(values),
      kurtosis: kurtosis(values),
      min: Math.min(...values),
      max: Math.max(...values),
      range: Math.max(...values) - Math.min(...values),
      count: values.length,
    };
  }
}

export const metricProcessor = new MetricProcessor();
export default MetricProcessor;
