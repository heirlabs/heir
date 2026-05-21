import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('Analytics');

const metricsStore = new Map();
const historyStore = new Map();
const reportStore = [];
const scheduledReports = new Map();
let reportIdCounter = 1;

function mean(arr) {
  return arr.length === 0 ? 0 : arr.reduce((s, v) => s + v, 0) / arr.length;
}

function stddev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1));
}

function percentile(arr, p) {
  const sorted = [...arr].sort((a, b) => a - b);
  const rank = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(rank);
  const frac = rank - lower;
  if (lower + 1 >= sorted.length) return sorted[lower];
  return sorted[lower] + frac * (sorted[lower + 1] - sorted[lower]);
}

function linearRegression(values) {
  const n = values.length;
  if (n < 2) return { slope: 0, intercept: values[0] || 0, r2: 0 };
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i; sumY += values[i]; sumXY += i * values[i]; sumX2 += i * i;
  }
  const denom = n * sumX2 - sumX * sumX;
  if (denom === 0) return { slope: 0, intercept: mean(values), r2: 0 };
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  const ssTot = values.reduce((s, y) => s + (y - mean(values)) ** 2, 0);
  const ssRes = values.reduce((s, y, i) => s + (y - (intercept + slope * i)) ** 2, 0);
  return { slope, intercept, r2: ssTot === 0 ? 1 : Math.max(0, 1 - ssRes / ssTot) };
}

function pearsonCorrelation(a, b) {
  const n = Math.min(a.length, b.length);
  if (n < 3) return 0;
  let sA = 0, sB = 0, sAB = 0, sA2 = 0, sB2 = 0;
  for (let i = 0; i < n; i++) {
    sA += a[i]; sB += b[i]; sAB += a[i] * b[i]; sA2 += a[i] ** 2; sB2 += b[i] ** 2;
  }
  const den = Math.sqrt((n * sA2 - sA ** 2) * (n * sB2 - sB ** 2));
  return den === 0 ? 0 : (n * sAB - sA * sB) / den;
}

function addMetric(name, value, metadata = {}) {
  const now = Date.now();
  metricsStore.set(name, { name, value, ...metadata, timestamp: now });

  if (!historyStore.has(name)) historyStore.set(name, []);
  const hist = historyStore.get(name);
  hist.push({ timestamp: now, value });

  const maxAge = 365 * 86400000;
  while (hist.length > 0 && now - hist[0].timestamp > maxAge) hist.shift();
  if (hist.length > 10000) hist.splice(0, hist.length - 10000);
}

function getHistory(name, range) {
  const hist = historyStore.get(name);
  if (!hist) return [];
  const now = Date.now();
  const ranges = { '1h': 3600000, '24h': 86400000, '7d': 604800000, '30d': 2592000000, '90d': 7776000000, '1yr': 31536000000 };
  const cutoff = now - (ranges[range] || ranges['30d']);
  return hist.filter(e => e.timestamp >= cutoff);
}

router.get('/metrics', (req, res) => {
  const { category } = req.query;
  const result = {};
  for (const [name, metric] of metricsStore) {
    if (!category || metric.category === category) {
      result[name] = metric;
    }
  }
  res.json({ metrics: result, count: Object.keys(result).length, timestamp: new Date().toISOString() });
});

router.get('/metrics/:name', (req, res) => {
  const metric = metricsStore.get(req.params.name);
  if (!metric) {
    return res.status(404).json({ error: 'Metric not found' });
  }
  const history = getHistory(req.params.name, req.query.range || '30d');
  const values = history.map(h => h.value);
  const stats = values.length > 1 ? {
    mean: mean(values),
    stddev: stddev(values),
    min: Math.min(...values),
    max: Math.max(...values),
    p50: percentile(values, 50),
    p95: percentile(values, 95),
    p99: percentile(values, 99),
  } : null;

  res.json({ metric, history, stats });
});

router.get('/metrics/:name/history', (req, res) => {
  const history = getHistory(req.params.name, req.query.range || '30d');
  res.json({ name: req.params.name, history, count: history.length });
});

router.post('/collect', verifyAuth, async (req, res) => {
  const { metrics: incomingMetrics } = req.body;
  if (!incomingMetrics || typeof incomingMetrics !== 'object') {
    return res.status(400).json({ error: 'metrics object required' });
  }

  let collected = 0;
  for (const [name, data] of Object.entries(incomingMetrics)) {
    const value = typeof data === 'number' ? data : data.value;
    if (value == null || isNaN(value)) continue;
    addMetric(name, value, {
      type: data.type || 'gauge',
      category: data.category || 'general',
      unit: data.unit || 'count',
    });
    collected++;
  }

  logger.info(`Collected ${collected} metrics`);
  res.json({ collected, timestamp: new Date().toISOString() });
});

router.get('/insights', (req, res) => {
  const insights = [];

  for (const [name, metric] of metricsStore) {
    const hist = getHistory(name, '30d');
    if (hist.length < 5) continue;

    const values = hist.map(h => h.value);
    const reg = linearRegression(values);
    const m = mean(values);
    const s = stddev(values);
    const normalizedSlope = m === 0 ? reg.slope : reg.slope / Math.abs(m);

    if (normalizedSlope < -0.01 && reg.r2 > 0.3) {
      insights.push({
        type: name.includes('error') ? 'critical' : 'warning',
        title: `Declining ${name.replace(/[._]/g, ' ')}`,
        description: `${name} shows a downward trend with ${(reg.r2 * 100).toFixed(0)}% confidence.`,
        metric: name,
        impact: reg.r2 > 0.7 ? 'high' : 'medium',
        action: `Investigate recent changes affecting ${name}.`,
      });
    }

    if (normalizedSlope > 0.01 && reg.r2 > 0.3 && name.includes('error')) {
      insights.push({
        type: 'warning',
        title: `Rising error rate: ${name}`,
        description: `Error metric ${name} is trending upward.`,
        metric: name,
        impact: 'high',
        action: 'Review error logs and recent deployments.',
      });
    }

    if (normalizedSlope > 0.01 && reg.r2 > 0.3 && (name.includes('revenue') || name.includes('tvl') || name.includes('estate'))) {
      insights.push({
        type: 'achievement',
        title: `Growth in ${name.replace(/[._]/g, ' ')}`,
        description: `${name} showing sustained growth.`,
        metric: name,
        impact: 'low',
      });
    }

    const latest = values[values.length - 1];
    const z = s === 0 ? 0 : (latest - m) / s;
    if (Math.abs(z) > 2.5) {
      insights.push({
        type: 'warning',
        title: `Anomaly in ${name.replace(/[._]/g, ' ')}`,
        description: `Latest value (${latest.toFixed(2)}) is ${Math.abs(z).toFixed(1)} standard deviations ${z > 0 ? 'above' : 'below'} the mean.`,
        metric: name,
        impact: Math.abs(z) > 3.5 ? 'high' : 'medium',
      });
    }
  }

  insights.sort((a, b) => {
    const impactOrder = { high: 0, medium: 1, low: 2 };
    return (impactOrder[a.impact] || 2) - (impactOrder[b.impact] || 2);
  });

  res.json({ insights, count: insights.length, generatedAt: new Date().toISOString() });
});

router.get('/trends', (req, res) => {
  const trends = {};

  for (const [name] of metricsStore) {
    const hist = getHistory(name, req.query.range || '30d');
    if (hist.length < 3) continue;

    const values = hist.map(h => h.value);
    const reg = linearRegression(values);
    const m = mean(values);
    const s = stddev(values);
    const cv = m === 0 ? 0 : (s / Math.abs(m)) * 100;
    const normalizedSlope = m === 0 ? reg.slope : reg.slope / Math.abs(m);

    let trend;
    if (cv > 50) trend = 'volatile';
    else if (normalizedSlope > 0.01 && reg.r2 > 0.3) trend = 'rising';
    else if (normalizedSlope < -0.01 && reg.r2 > 0.3) trend = 'falling';
    else trend = 'stable';

    const first = values[0];
    const last = values[values.length - 1];
    const totalGrowth = first === 0 ? 0 : ((last - first) / Math.abs(first)) * 100;

    trends[name] = { trend, slope: reg.slope, r2: reg.r2, mean: m, stddev: s, totalGrowth, dataPoints: values.length };
  }

  res.json({ trends, count: Object.keys(trends).length });
});

router.post('/report/generate', verifyAuth, async (req, res) => {
  const { template, sections, dateRange: range, title, category } = req.body;
  const reportId = `rpt_${Date.now()}_${reportIdCounter++}`;

  const reportSections = [];
  const sectionList = sections || ['summary', 'metrics_table'];

  for (const sectionType of sectionList) {
    switch (sectionType) {
      case 'summary': {
        const metricCount = metricsStore.size;
        const categories = {};
        for (const m of metricsStore.values()) {
          categories[m.category || 'general'] = (categories[m.category || 'general'] || 0) + 1;
        }
        reportSections.push({ type: 'summary', title: 'Summary', data: { totalMetrics: metricCount, categories, dateRange: range } });
        break;
      }
      case 'metrics_table': {
        const rows = [];
        for (const [name, metric] of metricsStore) {
          if (category && metric.category !== category) continue;
          const hist = getHistory(name, range || '30d');
          const values = hist.map(h => h.value);
          const growth = values.length > 1 ? ((values[values.length - 1] - values[0]) / Math.abs(values[0] || 1)) * 100 : 0;
          rows.push({
            name, currentValue: metric.value, type: metric.type, category: metric.category, unit: metric.unit,
            stats: values.length > 1 ? { mean: mean(values), min: Math.min(...values), max: Math.max(...values) } : null,
            growth: { totalGrowth: growth },
          });
        }
        reportSections.push({ type: 'metrics_table', title: 'Metrics', data: { rows, count: rows.length } });
        break;
      }
      case 'chart_data': {
        const charts = {};
        for (const [name, metric] of metricsStore) {
          const hist = getHistory(name, range || '30d');
          if (hist.length > 1) charts[name] = { data: hist, unit: metric.unit };
        }
        reportSections.push({ type: 'chart_data', title: 'Charts', data: charts });
        break;
      }
      case 'insights': {
        reportSections.push({ type: 'insights', title: 'Insights', data: { summary: 'See /api/analytics/insights for detailed analysis.' } });
        break;
      }
      case 'recommendations': {
        reportSections.push({ type: 'recommendations', title: 'Recommendations', data: { recommendations: [] } });
        break;
      }
      case 'timeline': {
        reportSections.push({ type: 'timeline', title: 'Timeline', data: { events: [] } });
        break;
      }
    }
  }

  const report = {
    id: reportId,
    template: template || 'custom',
    title: title || 'Analytics Report',
    dateRange: range || '30d',
    generatedAt: new Date().toISOString(),
    sections: reportSections,
  };

  reportStore.push(report);
  if (reportStore.length > 100) reportStore.splice(0, reportStore.length - 100);

  logger.info(`Report generated: ${reportId}`);
  res.json(report);
});

router.get('/report/templates', (req, res) => {
  res.json({
    templates: [
      { id: 'executive_summary', name: 'Executive Summary', sections: ['summary', 'metrics_table', 'insights', 'recommendations'] },
      { id: 'detailed_analytics', name: 'Detailed Analytics', sections: ['summary', 'metrics_table', 'chart_data', 'insights', 'recommendations', 'timeline'] },
      { id: 'compliance_report', name: 'Compliance Report', sections: ['summary', 'metrics_table', 'timeline'] },
      { id: 'tax_report', name: 'Tax Report', sections: ['summary', 'metrics_table', 'timeline'] },
      { id: 'performance_report', name: 'Performance Report', sections: ['summary', 'metrics_table', 'chart_data', 'insights'] },
      { id: 'custom', name: 'Custom Report', sections: [] },
    ],
  });
});

router.get('/report/:reportId', (req, res) => {
  const report = reportStore.find(r => r.id === req.params.reportId);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  res.json(report);
});

router.post('/report/schedule', verifyAuth, (req, res) => {
  const { config, frequency } = req.body;
  if (!config || !frequency) {
    return res.status(400).json({ error: 'config and frequency required' });
  }

  const scheduleId = `sched_${Date.now()}_${reportIdCounter++}`;
  const intervals = { daily: 86400000, weekly: 604800000, monthly: 2592000000 };

  const scheduled = {
    id: scheduleId,
    config,
    frequency,
    nextRun: Date.now() + (intervals[frequency] || intervals.daily),
    createdAt: new Date().toISOString(),
    active: true,
  };

  scheduledReports.set(scheduleId, scheduled);
  logger.info(`Report scheduled: ${scheduleId}, frequency: ${frequency}`);
  res.json(scheduled);
});

router.get('/benchmarks', (req, res) => {
  const benchmarks = {};

  for (const [name] of metricsStore) {
    const hist = getHistory(name, req.query.range || '30d');
    if (hist.length < 2) continue;
    const values = hist.map(h => h.value);
    benchmarks[name] = {
      p50: percentile(values, 50),
      p75: percentile(values, 75),
      p90: percentile(values, 90),
      p95: percentile(values, 95),
      p99: percentile(values, 99),
      mean: mean(values),
      min: Math.min(...values),
      max: Math.max(...values),
      stddev: stddev(values),
    };
  }

  res.json({ benchmarks, count: Object.keys(benchmarks).length });
});

router.get('/correlations', (req, res) => {
  const metricNames = Array.from(metricsStore.keys());
  const results = [];

  for (let i = 0; i < Math.min(metricNames.length, 20); i++) {
    for (let j = i + 1; j < Math.min(metricNames.length, 20); j++) {
      const histA = getHistory(metricNames[i], '30d').map(h => h.value);
      const histB = getHistory(metricNames[j], '30d').map(h => h.value);
      const n = Math.min(histA.length, histB.length);
      if (n < 5) continue;

      const r = pearsonCorrelation(histA.slice(0, n), histB.slice(0, n));
      if (Math.abs(r) > 0.4) {
        const absR = Math.abs(r);
        let strength;
        if (absR > 0.8) strength = 'very_strong';
        else if (absR > 0.6) strength = 'strong';
        else strength = 'moderate';

        results.push({
          metricA: metricNames[i],
          metricB: metricNames[j],
          correlation: r,
          strength,
          direction: r > 0 ? 'positive' : 'negative',
          sampleSize: n,
        });
      }
    }
  }

  results.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
  res.json({ correlations: results.slice(0, 20), count: results.length });
});

router.post('/export', verifyAuth, (req, res) => {
  const { format, category, range } = req.body;
  const metricsToExport = {};

  for (const [name, metric] of metricsStore) {
    if (category && metric.category !== category) continue;
    metricsToExport[name] = { ...metric, history: getHistory(name, range || '30d') };
  }

  if (format === 'csv') {
    const rows = ['metric,value,type,category,unit,timestamp'];
    for (const [name, m] of Object.entries(metricsToExport)) {
      rows.push(`${name},${m.value},${m.type || ''},${m.category || ''},${m.unit || ''},${m.timestamp || ''}`);
    }
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=analytics-export.csv');
    return res.send(rows.join('\n'));
  }

  res.json({ metrics: metricsToExport, exportedAt: new Date().toISOString(), count: Object.keys(metricsToExport).length });
});

export default router;
