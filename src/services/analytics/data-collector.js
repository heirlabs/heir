import { API } from '../../config';

const METRIC_TYPES = { COUNTER: 'counter', GAUGE: 'gauge', HISTOGRAM: 'histogram', TIMER: 'timer' };

const RETENTION = {
  hourly: 24 * 60 * 60 * 1000,
  daily: 30 * 24 * 60 * 60 * 1000,
  monthly: 365 * 24 * 60 * 60 * 1000,
};

function downsample(entries, bucketMs) {
  if (entries.length === 0) return [];
  const buckets = new Map();
  for (const entry of entries) {
    const key = Math.floor(entry.timestamp / bucketMs) * bucketMs;
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.sum += entry.value;
      bucket.count += 1;
      bucket.min = Math.min(bucket.min, entry.value);
      bucket.max = Math.max(bucket.max, entry.value);
    } else {
      buckets.set(key, { timestamp: key, sum: entry.value, count: 1, min: entry.value, max: entry.value });
    }
  }
  return Array.from(buckets.values()).map(b => ({
    timestamp: b.timestamp,
    value: b.sum / b.count,
    min: b.min,
    max: b.max,
    count: b.count,
  }));
}

class DataCollector {
  constructor() {
    this.sources = new Map();
    this.metrics = new Map();
    this.history = new Map();
    this.collectionTimer = null;
    this.lastCollectionTime = null;

    this._registerBuiltInCollectors();
  }

  _registerBuiltInCollectors() {
    this.registerSource('performance', () => {
      const entries = {};
      if (typeof performance !== 'undefined') {
        entries['performance.page_load'] = { value: performance.now(), type: METRIC_TYPES.TIMER, category: 'performance', unit: 'ms' };

        if (performance.memory) {
          entries['performance.memory_used'] = { value: performance.memory.usedJSHeapSize, type: METRIC_TYPES.GAUGE, category: 'performance', unit: 'bytes' };
          entries['performance.memory_total'] = { value: performance.memory.totalJSHeapSize, type: METRIC_TYPES.GAUGE, category: 'performance', unit: 'bytes' };
          entries['performance.memory_limit'] = { value: performance.memory.jsHeapSizeLimit, type: METRIC_TYPES.GAUGE, category: 'performance', unit: 'bytes' };
        }

        const navEntries = performance.getEntriesByType('navigation');
        if (navEntries.length > 0) {
          const nav = navEntries[0];
          entries['performance.dns_lookup'] = { value: nav.domainLookupEnd - nav.domainLookupStart, type: METRIC_TYPES.TIMER, category: 'performance', unit: 'ms' };
          entries['performance.tcp_connect'] = { value: nav.connectEnd - nav.connectStart, type: METRIC_TYPES.TIMER, category: 'performance', unit: 'ms' };
          entries['performance.ttfb'] = { value: nav.responseStart - nav.requestStart, type: METRIC_TYPES.TIMER, category: 'performance', unit: 'ms' };
          entries['performance.dom_complete'] = { value: nav.domComplete - nav.responseEnd, type: METRIC_TYPES.TIMER, category: 'performance', unit: 'ms' };
        }

        const resourceEntries = performance.getEntriesByType('resource');
        const apiCalls = resourceEntries.filter(r => r.initiatorType === 'fetch' || r.initiatorType === 'xmlhttprequest');
        if (apiCalls.length > 0) {
          const avgDuration = apiCalls.reduce((s, r) => s + r.duration, 0) / apiCalls.length;
          entries['performance.api_avg_response'] = { value: avgDuration, type: METRIC_TYPES.TIMER, category: 'performance', unit: 'ms' };
          entries['performance.api_call_count'] = { value: apiCalls.length, type: METRIC_TYPES.COUNTER, category: 'performance', unit: 'count' };
        }
      }
      return entries;
    });

    this.registerSource('business', async () => {
      const entries = {};
      const stored = sessionStorage.getItem('heir_business_metrics');
      if (stored) {
        const data = JSON.parse(stored);
        for (const [key, val] of Object.entries(data)) {
          entries[`business.${key}`] = { value: val, type: METRIC_TYPES.GAUGE, category: 'business', unit: 'count' };
        }
      }
      return entries;
    });

    this.registerSource('blockchain', async () => {
      const entries = {};
      const stored = sessionStorage.getItem('heir_blockchain_metrics');
      if (stored) {
        const data = JSON.parse(stored);
        for (const [key, val] of Object.entries(data)) {
          entries[`blockchain.${key}`] = { value: val, type: METRIC_TYPES.GAUGE, category: 'blockchain', unit: typeof val === 'number' && key.includes('gas') ? 'gwei' : 'count' };
        }
      }
      return entries;
    });

    this.registerSource('risk', async () => {
      const entries = {};
      const stored = sessionStorage.getItem('heir_risk_metrics');
      if (stored) {
        const data = JSON.parse(stored);
        for (const [key, val] of Object.entries(data)) {
          entries[`risk.${key}`] = { value: val, type: METRIC_TYPES.GAUGE, category: 'risk', unit: 'score' };
        }
      }
      return entries;
    });

    this.registerSource('operational', () => {
      const entries = {};
      entries['operational.uptime'] = { value: performance.now(), type: METRIC_TYPES.GAUGE, category: 'operational', unit: 'ms' };

      if (performance.memory) {
        const usagePct = (performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100;
        entries['operational.memory_usage_pct'] = { value: usagePct, type: METRIC_TYPES.GAUGE, category: 'operational', unit: 'percent' };
      }

      const errorCount = parseInt(sessionStorage.getItem('heir_error_count') || '0', 10);
      entries['operational.error_count'] = { value: errorCount, type: METRIC_TYPES.COUNTER, category: 'operational', unit: 'count' };

      return entries;
    });
  }

  registerSource(name, collector) {
    this.sources.set(name, collector);
  }

  async collectMetrics(sources) {
    const sourceNames = sources || Array.from(this.sources.keys());
    const now = Date.now();
    const results = await Promise.allSettled(
      sourceNames.map(async (name) => {
        const collector = this.sources.get(name);
        if (!collector) return {};
        const data = await collector();
        return data || {};
      })
    );

    for (const result of results) {
      if (result.status !== 'fulfilled') continue;
      const metricsObj = result.value;
      for (const [metricName, metricData] of Object.entries(metricsObj)) {
        this.metrics.set(metricName, {
          ...metricData,
          name: metricName,
          timestamp: now,
        });

        if (!this.history.has(metricName)) {
          this.history.set(metricName, []);
        }
        this.history.get(metricName).push({ timestamp: now, value: metricData.value });
      }
    }

    this._pruneHistory();
    this.lastCollectionTime = now;
    return Object.fromEntries(this.metrics);
  }

  getMetric(name) {
    return this.metrics.get(name) || null;
  }

  getMetrics(category) {
    const result = {};
    for (const [name, metric] of this.metrics) {
      if (!category || metric.category === category) {
        result[name] = metric;
      }
    }
    return result;
  }

  startCollection(intervalMs = 30000) {
    this.stopCollection();
    this.collectMetrics();
    this.collectionTimer = setInterval(() => this.collectMetrics(), intervalMs);
  }

  stopCollection() {
    if (this.collectionTimer) {
      clearInterval(this.collectionTimer);
      this.collectionTimer = null;
    }
  }

  getCollectionHistory(metric, timeRange) {
    const raw = this.history.get(metric);
    if (!raw || raw.length === 0) return [];

    const now = Date.now();
    let cutoff = 0;
    let bucketMs = 3600000;

    if (timeRange === '1h') { cutoff = now - 3600000; bucketMs = 60000; }
    else if (timeRange === '24h') { cutoff = now - 86400000; bucketMs = 3600000; }
    else if (timeRange === '7d') { cutoff = now - 7 * 86400000; bucketMs = 3600000; }
    else if (timeRange === '30d') { cutoff = now - 30 * 86400000; bucketMs = 86400000; }
    else if (timeRange === '90d') { cutoff = now - 90 * 86400000; bucketMs = 86400000; }
    else if (timeRange === '1yr') { cutoff = now - 365 * 86400000; bucketMs = 30 * 86400000; }
    else { cutoff = now - 86400000; bucketMs = 3600000; }

    const filtered = raw.filter(e => e.timestamp >= cutoff);
    return downsample(filtered, bucketMs);
  }

  exportMetrics(format = 'json') {
    const allMetrics = Object.fromEntries(this.metrics);
    const historyData = {};
    for (const [name, entries] of this.history) {
      historyData[name] = entries;
    }

    if (format === 'csv') {
      const rows = ['metric,value,type,category,unit,timestamp'];
      for (const [name, m] of this.metrics) {
        rows.push(`${name},${m.value},${m.type},${m.category},${m.unit},${m.timestamp}`);
      }
      return rows.join('\n');
    }

    return JSON.stringify({ metrics: allMetrics, history: historyData, exportedAt: new Date().toISOString() }, null, 2);
  }

  _pruneHistory() {
    const now = Date.now();
    for (const [name, entries] of this.history) {
      const maxRetention = RETENTION.monthly;
      const pruned = entries.filter(e => now - e.timestamp < maxRetention);

      const hourlyEntries = pruned.filter(e => now - e.timestamp < RETENTION.hourly);
      const dailyEntries = downsample(
        pruned.filter(e => now - e.timestamp >= RETENTION.hourly && now - e.timestamp < RETENTION.daily),
        86400000
      );
      const monthlyEntries = downsample(
        pruned.filter(e => now - e.timestamp >= RETENTION.daily),
        30 * 86400000
      );

      this.history.set(name, [...monthlyEntries, ...dailyEntries, ...hourlyEntries]);
    }
  }

  destroy() {
    this.stopCollection();
    this.metrics.clear();
    this.history.clear();
    this.sources.clear();
  }
}

export const dataCollector = new DataCollector();
export { METRIC_TYPES };
export default DataCollector;
