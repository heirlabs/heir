import { dataCollector } from './data-collector.js';
import { metricProcessor } from './metric-processor.js';
import { insightEngine } from './insight-engine.js';

const REPORT_TEMPLATES = {
  executive_summary: {
    id: 'executive_summary',
    name: 'Executive Summary',
    description: 'High-level overview of platform performance and key metrics',
    sections: ['summary', 'metrics_table', 'insights', 'recommendations'],
    defaultDateRange: '30d',
  },
  detailed_analytics: {
    id: 'detailed_analytics',
    name: 'Detailed Analytics',
    description: 'Comprehensive analytics with full metric breakdowns and trend analysis',
    sections: ['summary', 'metrics_table', 'chart_data', 'insights', 'recommendations', 'timeline'],
    defaultDateRange: '30d',
  },
  compliance_report: {
    id: 'compliance_report',
    name: 'Compliance Report',
    description: 'Regulatory compliance status and audit trail',
    sections: ['summary', 'metrics_table', 'timeline'],
    defaultDateRange: '90d',
  },
  tax_report: {
    id: 'tax_report',
    name: 'Tax Report',
    description: 'Tax-relevant transaction data and estate valuations',
    sections: ['summary', 'metrics_table', 'timeline'],
    defaultDateRange: '1yr',
  },
  performance_report: {
    id: 'performance_report',
    name: 'Performance Report',
    description: 'Technical performance metrics, error rates, and system health',
    sections: ['summary', 'metrics_table', 'chart_data', 'insights'],
    defaultDateRange: '7d',
  },
  custom: {
    id: 'custom',
    name: 'Custom Report',
    description: 'Build a custom report with selected sections',
    sections: [],
    defaultDateRange: '30d',
  },
};

let reportIdCounter = 1;

class ReportGenerator {
  constructor() {
    this.generatedReports = [];
    this.scheduledReports = new Map();
    this.scheduleTimers = new Map();
  }

  async generateReport(config) {
    const template = REPORT_TEMPLATES[config.template] || REPORT_TEMPLATES.custom;
    const sections = config.sections || template.sections;
    const dateRange = config.dateRange || template.defaultDateRange;
    const reportId = `rpt_${Date.now()}_${reportIdCounter++}`;

    const allMetrics = dataCollector.getMetrics(config.category);
    const reportSections = [];

    for (const sectionType of sections) {
      const section = await this._buildSection(sectionType, allMetrics, dateRange, config);
      reportSections.push(section);
    }

    const report = {
      id: reportId,
      template: template.id,
      title: config.title || template.name,
      description: config.description || template.description,
      dateRange,
      generatedAt: new Date().toISOString(),
      sections: reportSections,
      metadata: {
        metricCount: Object.keys(allMetrics).length,
        sectionCount: reportSections.length,
        generationTimeMs: 0,
      },
    };

    const startTime = performance.now();
    report.metadata.generationTimeMs = Math.round(performance.now() - startTime);

    this.generatedReports.push(report);
    if (this.generatedReports.length > 100) {
      this.generatedReports = this.generatedReports.slice(-100);
    }

    return report;
  }

  async _buildSection(sectionType, allMetrics, dateRange, config) {
    switch (sectionType) {
      case 'summary':
        return this._buildSummarySection(allMetrics, dateRange);
      case 'metrics_table':
        return this._buildMetricsTableSection(allMetrics, config);
      case 'chart_data':
        return this._buildChartDataSection(allMetrics, dateRange);
      case 'insights':
        return this._buildInsightsSection(allMetrics);
      case 'recommendations':
        return this._buildRecommendationsSection(allMetrics);
      case 'timeline':
        return this._buildTimelineSection(allMetrics, dateRange);
      default:
        return { type: sectionType, title: sectionType, data: {} };
    }
  }

  _buildSummarySection(allMetrics, dateRange) {
    const metricNames = Object.keys(allMetrics);
    const insightSummary = insightEngine.generateInsightSummary(
      Object.fromEntries(metricNames.map(n => {
        const history = dataCollector.getCollectionHistory(n, dateRange);
        return [n, history.length > 0 ? history : [allMetrics[n]]];
      }))
    );

    const categories = {};
    for (const m of Object.values(allMetrics)) {
      const cat = m.category || 'general';
      categories[cat] = (categories[cat] || 0) + 1;
    }

    return {
      type: 'summary',
      title: 'Summary',
      data: {
        totalMetrics: metricNames.length,
        categories,
        dateRange,
        insightSummary: insightSummary.summary,
        risingMetrics: insightSummary.risingCount,
        fallingMetrics: insightSummary.fallingCount,
        anomalies: insightSummary.anomalyCount,
      },
    };
  }

  _buildMetricsTableSection(allMetrics, config) {
    const rows = [];
    for (const [name, metric] of Object.entries(allMetrics)) {
      if (config.category && metric.category !== config.category) continue;

      const history = dataCollector.getCollectionHistory(name, config.dateRange || '30d');
      const values = history.map(h => h.value);
      const stats = values.length > 1 ? metricProcessor.getStatistics(values) : null;
      const growth = values.length > 1 ? metricProcessor.calculateGrowthRate(values) : null;

      rows.push({
        name,
        currentValue: metric.value,
        type: metric.type,
        category: metric.category,
        unit: metric.unit,
        timestamp: metric.timestamp,
        stats: stats ? { mean: stats.mean, median: stats.median, min: stats.min, max: stats.max, stddev: stats.stddev } : null,
        growth: growth ? { periodOverPeriod: growth.periodOverPeriod, totalGrowth: growth.totalGrowth } : null,
      });
    }

    return {
      type: 'metrics_table',
      title: 'Metrics Overview',
      data: { rows, count: rows.length },
    };
  }

  _buildChartDataSection(allMetrics, dateRange) {
    const charts = {};
    for (const [name, metric] of Object.entries(allMetrics)) {
      const history = dataCollector.getCollectionHistory(name, dateRange);
      if (history.length < 2) continue;

      const movingAvg = metricProcessor.calculateMovingAverage(history, Math.max(3, Math.floor(history.length / 5)));
      charts[name] = {
        raw: history,
        movingAverage: movingAvg.map(m => ({ timestamp: m.timestamp, value: m.value })),
        unit: metric.unit,
        category: metric.category,
      };
    }

    return {
      type: 'chart_data',
      title: 'Trend Charts',
      data: charts,
    };
  }

  _buildInsightsSection(allMetrics) {
    const metricsData = {};
    for (const [name] of Object.entries(allMetrics)) {
      const history = dataCollector.getCollectionHistory(name, '30d');
      if (history.length > 0) {
        metricsData[name] = history;
      }
    }

    const trends = insightEngine.analyzeTrends(metricsData);
    const allValues = Object.values(metricsData).flat();
    const anomalies = allValues.length > 5 ? insightEngine.detectAnomalies(allValues) : [];
    const summary = insightEngine.generateInsightSummary(metricsData);

    return {
      type: 'insights',
      title: 'AI Insights',
      data: { trends, anomalyCount: anomalies.length, summary: summary.summary },
    };
  }

  _buildRecommendationsSection(allMetrics) {
    const metricsData = {};
    for (const [name] of Object.entries(allMetrics)) {
      const history = dataCollector.getCollectionHistory(name, '30d');
      if (history.length > 0) metricsData[name] = history;
    }

    const trends = insightEngine.analyzeTrends(metricsData);
    const benchmarks = metricProcessor.generateBenchmarks(metricsData);
    const recommendations = insightEngine.generateRecommendations({
      trends,
      performance: benchmarks,
    });

    return {
      type: 'recommendations',
      title: 'Recommendations',
      data: { recommendations, count: recommendations.length },
    };
  }

  _buildTimelineSection(allMetrics, dateRange) {
    const events = [];
    for (const [name, metric] of Object.entries(allMetrics)) {
      const history = dataCollector.getCollectionHistory(name, dateRange);
      const anomalies = history.length > 5 ? insightEngine.detectAnomalies(history) : [];

      for (const anomaly of anomalies) {
        events.push({
          timestamp: anomaly.timestamp || history[anomaly.index]?.timestamp,
          metric: name,
          type: 'anomaly',
          severity: anomaly.severity,
          value: anomaly.value,
          direction: anomaly.direction,
        });
      }
    }

    events.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

    return {
      type: 'timeline',
      title: 'Event Timeline',
      data: { events, count: events.length },
    };
  }

  getReportTemplates() {
    return Object.values(REPORT_TEMPLATES);
  }

  scheduleReport(config, schedule) {
    const scheduleId = `sched_${Date.now()}_${reportIdCounter++}`;
    const intervalMs = {
      daily: 86400000,
      weekly: 7 * 86400000,
      monthly: 30 * 86400000,
    }[schedule.frequency] || 86400000;

    const scheduledConfig = {
      id: scheduleId,
      reportConfig: config,
      frequency: schedule.frequency,
      intervalMs,
      nextRun: Date.now() + intervalMs,
      createdAt: new Date().toISOString(),
      lastRun: null,
      active: true,
    };

    this.scheduledReports.set(scheduleId, scheduledConfig);

    const timer = setInterval(async () => {
      const sched = this.scheduledReports.get(scheduleId);
      if (!sched || !sched.active) {
        clearInterval(timer);
        return;
      }
      await this.generateReport(config);
      sched.lastRun = new Date().toISOString();
      sched.nextRun = Date.now() + intervalMs;
    }, intervalMs);

    this.scheduleTimers.set(scheduleId, timer);
    return scheduledConfig;
  }

  exportReport(report, format = 'json') {
    if (format === 'csv') {
      const rows = ['Section,Type,Data'];
      for (const section of report.sections) {
        if (section.type === 'metrics_table' && section.data.rows) {
          rows.push('');
          rows.push('Metric,Value,Category,Unit,Growth %');
          for (const row of section.data.rows) {
            const growth = row.growth ? row.growth.totalGrowth.toFixed(2) : 'N/A';
            rows.push(`${row.name},${row.currentValue},${row.category},${row.unit},${growth}`);
          }
        } else if (section.type === 'timeline' && section.data.events) {
          rows.push('');
          rows.push('Timestamp,Metric,Type,Severity,Value');
          for (const evt of section.data.events) {
            rows.push(`${new Date(evt.timestamp).toISOString()},${evt.metric},${evt.type},${evt.severity},${evt.value}`);
          }
        }
      }
      return rows.join('\n');
    }

    if (format === 'text') {
      const lines = [];
      lines.push(`=== ${report.title} ===`);
      lines.push(`Generated: ${report.generatedAt}`);
      lines.push(`Date Range: ${report.dateRange}`);
      lines.push('');

      for (const section of report.sections) {
        lines.push(`--- ${section.title} ---`);
        if (section.type === 'summary') {
          lines.push(`Total Metrics: ${section.data.totalMetrics}`);
          lines.push(`Rising: ${section.data.risingMetrics}, Falling: ${section.data.fallingMetrics}`);
          lines.push(`Anomalies: ${section.data.anomalies}`);
          lines.push(section.data.insightSummary);
        } else if (section.type === 'recommendations' && section.data.recommendations) {
          for (const rec of section.data.recommendations) {
            lines.push(`[${rec.impact.toUpperCase()}] ${rec.title}`);
            lines.push(`  ${rec.description}`);
            lines.push(`  Action: ${rec.action}`);
          }
        }
        lines.push('');
      }
      return lines.join('\n');
    }

    return JSON.stringify(report, null, 2);
  }

  getReportHistory() {
    return this.generatedReports.map(r => ({
      id: r.id,
      title: r.title,
      template: r.template,
      dateRange: r.dateRange,
      generatedAt: r.generatedAt,
      sectionCount: r.sections.length,
    }));
  }

  getReport(reportId) {
    return this.generatedReports.find(r => r.id === reportId) || null;
  }

  getScheduledReports() {
    return Array.from(this.scheduledReports.values());
  }

  cancelScheduledReport(reportId) {
    const timer = this.scheduleTimers.get(reportId);
    if (timer) {
      clearInterval(timer);
      this.scheduleTimers.delete(reportId);
    }
    const sched = this.scheduledReports.get(reportId);
    if (sched) {
      sched.active = false;
      return true;
    }
    return false;
  }

  destroy() {
    for (const timer of this.scheduleTimers.values()) {
      clearInterval(timer);
    }
    this.scheduleTimers.clear();
    this.scheduledReports.clear();
    this.generatedReports = [];
  }
}

export const reportGenerator = new ReportGenerator();
export default ReportGenerator;
