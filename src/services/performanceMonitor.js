/**
 * Production Performance Monitoring Service
 * Tracks application performance metrics, user experience, and system health
 */
import { logger } from '../utils/logger.js';

class PerformanceMonitor {
  constructor(options = {}) {
    this.options = {
      enableResourceTiming: options.enableResourceTiming !== false,
      enableUserTiming: options.enableUserTiming !== false,
      enableNavigationTiming: options.enableNavigationTiming !== false,
      enableMemoryMonitoring: options.enableMemoryMonitoring !== false,
      enableErrorTracking: options.enableErrorTracking !== false,
      sampleRate: options.sampleRate || 1.0, // 100% sampling by default
      reportInterval: options.reportInterval || 60000, // 1 minute
      maxMetrics: options.maxMetrics || 1000,
      ...options
    };

    // Performance metrics storage
    this.metrics = new Map();
    this.timingData = new Map();
    this.resourceMetrics = [];
    this.userInteractions = [];
    this.errorMetrics = [];

    // Web Vitals tracking
    this.webVitals = {
      FCP: null, // First Contentful Paint
      LCP: null, // Largest Contentful Paint
      FID: null, // First Input Delay
      CLS: null, // Cumulative Layout Shift
      TTFB: null // Time to First Byte
    };

    // Initialize monitoring
    this.initialize();
  }

  /**
   * Initialize performance monitoring
   */
  initialize() {
    if (typeof window === 'undefined') return; // Server-side guard

    // Start periodic reporting
    this.startPeriodicReporting();

    // Initialize Web Vitals
    this.initializeWebVitals();

    // Monitor resources
    if (this.options.enableResourceTiming) {
      this.initializeResourceTiming();
    }

    // Monitor navigation
    if (this.options.enableNavigationTiming) {
      this.initializeNavigationTiming();
    }

    // Monitor memory usage
    if (this.options.enableMemoryMonitoring) {
      this.initializeMemoryMonitoring();
    }

    // Monitor errors
    if (this.options.enableErrorTracking) {
      this.initializeErrorTracking();
    }

    // Monitor user interactions
    this.initializeUserInteractionTracking();

    logger.info('Performance monitoring initialized', {
      options: this.options,
      capabilities: this.getCapabilities()
    });
  }

  /**
   * Get browser capabilities
   */
  getCapabilities() {
    return {
      performanceAPI: 'performance' in window,
      navigationTiming: 'navigation' in performance,
      resourceTiming: 'getEntriesByType' in performance,
      userTiming: 'mark' in performance,
      memory: 'memory' in performance,
      observer: 'PerformanceObserver' in window
    };
  }

  /**
   * Initialize Web Vitals monitoring
   */
  initializeWebVitals() {
    // First Contentful Paint
    this.observePerformanceEntry('paint', (entry) => {
      if (entry.name === 'first-contentful-paint') {
        this.webVitals.FCP = entry.startTime;
        this.recordMetric('web_vitals.fcp', entry.startTime, 'ms');
      }
    });

    // Largest Contentful Paint
    this.observePerformanceEntry('largest-contentful-paint', (entry) => {
      this.webVitals.LCP = entry.startTime;
      this.recordMetric('web_vitals.lcp', entry.startTime, 'ms');
    });

    // First Input Delay
    this.observePerformanceEntry('first-input', (entry) => {
      this.webVitals.FID = entry.processingStart - entry.startTime;
      this.recordMetric('web_vitals.fid', this.webVitals.FID, 'ms');
    });

    // Cumulative Layout Shift
    let clsValue = 0;
    this.observePerformanceEntry('layout-shift', (entry) => {
      if (!entry.hadRecentInput) {
        clsValue += entry.value;
        this.webVitals.CLS = clsValue;
        this.recordMetric('web_vitals.cls', clsValue, 'score');
      }
    });

    // Time to First Byte (from Navigation Timing)
    if (performance.timing) {
      const ttfb = performance.timing.responseStart - performance.timing.navigationStart;
      this.webVitals.TTFB = ttfb;
      this.recordMetric('web_vitals.ttfb', ttfb, 'ms');
    }
  }

  /**
   * Observe performance entries
   */
  observePerformanceEntry(type, callback) {
    if ('PerformanceObserver' in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach(callback);
        });
        observer.observe({ type, buffered: true });
      } catch (error) {
        logger.warn('Failed to observe performance entry', error, { type });
      }
    }
  }

  /**
   * Initialize resource timing monitoring
   */
  initializeResourceTiming() {
    this.observePerformanceEntry('resource', (entry) => {
      const resourceData = {
        name: entry.name,
        type: entry.initiatorType,
        duration: entry.duration,
        transferSize: entry.transferSize || 0,
        encodedBodySize: entry.encodedBodySize || 0,
        decodedBodySize: entry.decodedBodySize || 0,
        timestamp: entry.startTime
      };

      this.resourceMetrics.push(resourceData);

      // Trim old entries
      if (this.resourceMetrics.length > this.options.maxMetrics) {
        this.resourceMetrics = this.resourceMetrics.slice(-this.options.maxMetrics);
      }

      // Log slow resources
      if (entry.duration > 1000) { // Slower than 1 second
        logger.warn('Slow resource detected', {
          resource: entry.name,
          duration: entry.duration,
          type: entry.initiatorType
        });
      }
    });
  }

  /**
   * Initialize navigation timing monitoring
   */
  initializeNavigationTiming() {
    if (!performance.timing) return;

    const timing = performance.timing;
    const navigationMetrics = {
      dns_lookup: timing.domainLookupEnd - timing.domainLookupStart,
      tcp_connect: timing.connectEnd - timing.connectStart,
      ssl_handshake: timing.connectEnd - timing.secureConnectionStart,
      ttfb: timing.responseStart - timing.navigationStart,
      content_download: timing.responseEnd - timing.responseStart,
      dom_processing: timing.domContentLoadedEventStart - timing.responseEnd,
      load_complete: timing.loadEventEnd - timing.navigationStart
    };

    Object.entries(navigationMetrics).forEach(([metric, value]) => {
      if (value > 0) {
        this.recordMetric(`navigation.${metric}`, value, 'ms');
      }
    });

    logger.info('Navigation timing captured', navigationMetrics);
  }

  /**
   * Initialize memory monitoring
   */
  initializeMemoryMonitoring() {
    if (!performance.memory) return;

    const recordMemoryStats = () => {
      const memory = performance.memory;
      this.recordMetric('memory.used_heap', memory.usedJSHeapSize, 'bytes');
      this.recordMetric('memory.total_heap', memory.totalJSHeapSize, 'bytes');
      this.recordMetric('memory.heap_limit', memory.jsHeapSizeLimit, 'bytes');

      // Alert on high memory usage
      const usagePercent = (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100;
      if (usagePercent > 80) {
        logger.warn('High memory usage detected', {
          usagePercent: usagePercent.toFixed(2),
          usedHeap: memory.usedJSHeapSize,
          totalHeap: memory.totalJSHeapSize,
          heapLimit: memory.jsHeapSizeLimit
        });
      }
    };

    // Initial recording
    recordMemoryStats();

    // Periodic recording
    this.memoryTimer = setInterval(recordMemoryStats, 30000); // Every 30 seconds
  }

  /**
   * Initialize error tracking
   */
  initializeErrorTracking() {
    // Capture JavaScript errors
    window.addEventListener('error', (event) => {
      this.recordError({
        type: 'javascript_error',
        message: event.message,
        filename: event.filename,
        line: event.lineno,
        column: event.colno,
        stack: event.error?.stack,
        timestamp: Date.now()
      });
    });

    // Capture unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.recordError({
        type: 'unhandled_rejection',
        reason: event.reason?.toString() || 'Unknown rejection',
        stack: event.reason?.stack,
        timestamp: Date.now()
      });
    });

    // Capture resource loading errors
    window.addEventListener('error', (event) => {
      if (event.target !== window && event.target.tagName) {
        this.recordError({
          type: 'resource_error',
          element: event.target.tagName.toLowerCase(),
          source: event.target.src || event.target.href,
          timestamp: Date.now()
        });
      }
    }, true);
  }

  /**
   * Initialize user interaction tracking
   */
  initializeUserInteractionTracking() {
    // Track clicks with timing
    document.addEventListener('click', (event) => {
      const startTime = performance.now();
      
      // Record interaction delay
      requestAnimationFrame(() => {
        const interactionDelay = performance.now() - startTime;
        this.recordUserInteraction({
          type: 'click',
          target: event.target.tagName?.toLowerCase() || 'unknown',
          delay: interactionDelay,
          timestamp: Date.now()
        });
        
        if (interactionDelay > 100) { // Slow interaction
          logger.warn('Slow user interaction detected', {
            type: 'click',
            delay: interactionDelay,
            target: event.target.tagName
          });
        }
      });
    });

    // Track form submissions
    document.addEventListener('submit', (event) => {
      this.recordUserInteraction({
        type: 'form_submit',
        form: event.target.action || 'unknown',
        timestamp: Date.now()
      });
    });

    // Track page visibility changes
    document.addEventListener('visibilitychange', () => {
      this.recordUserInteraction({
        type: 'visibility_change',
        visible: !document.hidden,
        timestamp: Date.now()
      });
    });
  }

  /**
   * Record a performance metric
   */
  recordMetric(name, value, unit = 'ms') {
    if (Math.random() > this.options.sampleRate) return; // Sampling

    const metric = {
      name,
      value,
      unit,
      timestamp: Date.now()
    };

    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    const metricArray = this.metrics.get(name);
    metricArray.push(metric);

    // Keep only recent metrics
    if (metricArray.length > 100) {
      metricArray.splice(0, metricArray.length - 100);
    }

    // Log significant metrics
    if (this.isSignificantMetric(name, value)) {
      logger.logPerformance(name, value, unit);
    }
  }

  /**
   * Record user interaction
   */
  recordUserInteraction(interaction) {
    this.userInteractions.push(interaction);

    // Trim old interactions
    if (this.userInteractions.length > this.options.maxMetrics) {
      this.userInteractions = this.userInteractions.slice(-this.options.maxMetrics);
    }
  }

  /**
   * Record error
   */
  recordError(error) {
    this.errorMetrics.push(error);
    
    // Trim old errors
    if (this.errorMetrics.length > 100) {
      this.errorMetrics = this.errorMetrics.slice(-100);
    }

    logger.error('Performance monitor captured error', null, error);
  }

  /**
   * Check if metric is significant enough to log
   */
  isSignificantMetric(name, value) {
    const thresholds = {
      'web_vitals.fcp': 1800, // > 1.8s is poor
      'web_vitals.lcp': 2500, // > 2.5s is poor
      'web_vitals.fid': 100,  // > 100ms is poor
      'web_vitals.cls': 0.1,  // > 0.1 is poor
      'navigation.load_complete': 3000, // > 3s is slow
      'api_call_duration': 2000 // > 2s is slow
    };

    return value > (thresholds[name] || Infinity);
  }

  /**
   * Start timing operation
   */
  startTiming(operation) {
    const startTime = performance.now();
    this.timingData.set(operation, startTime);
    
    if (this.options.enableUserTiming) {
      performance.mark(`${operation}_start`);
    }

    return startTime;
  }

  /**
   * End timing operation
   */
  endTiming(operation) {
    const startTime = this.timingData.get(operation);
    if (!startTime) {
      logger.warn('Attempted to end timing for unknown operation', { operation });
      return 0;
    }

    const duration = performance.now() - startTime;
    this.timingData.delete(operation);

    if (this.options.enableUserTiming) {
      performance.mark(`${operation}_end`);
      performance.measure(operation, `${operation}_start`, `${operation}_end`);
    }

    this.recordMetric(operation, duration, 'ms');
    return duration;
  }

  /**
   * Measure function execution time
   */
  measureFunction(name, fn) {
    return (...args) => {
      const startTime = this.startTiming(name);
      
      try {
        const result = fn(...args);
        
        // Handle async functions
        if (result && typeof result.then === 'function') {
          return result.finally(() => {
            this.endTiming(name);
          });
        } else {
          this.endTiming(name);
          return result;
        }
      } catch (error) {
        this.endTiming(name);
        this.recordError({
          type: 'function_error',
          function: name,
          message: error.message,
          stack: error.stack,
          timestamp: Date.now()
        });
        throw error;
      }
    };
  }

  /**
   * Get comprehensive performance report
   */
  getPerformanceReport() {
    const now = Date.now();
    const lastHour = now - 60 * 60 * 1000;

    return {
      timestamp: new Date().toISOString(),
      webVitals: { ...this.webVitals },
      metrics: Object.fromEntries(
        Array.from(this.metrics.entries()).map(([name, values]) => [
          name,
          {
            count: values.length,
            latest: values[values.length - 1]?.value,
            average: values.reduce((sum, m) => sum + m.value, 0) / values.length,
            max: Math.max(...values.map(m => m.value)),
            min: Math.min(...values.map(m => m.value))
          }
        ])
      ),
      resourceMetrics: {
        total: this.resourceMetrics.length,
        slowResources: this.resourceMetrics.filter(r => r.duration > 1000).length,
        totalTransferSize: this.resourceMetrics.reduce((sum, r) => sum + r.transferSize, 0),
        averageDuration: this.resourceMetrics.length > 0 
          ? this.resourceMetrics.reduce((sum, r) => sum + r.duration, 0) / this.resourceMetrics.length
          : 0
      },
      userInteractions: {
        total: this.userInteractions.length,
        recentHour: this.userInteractions.filter(i => i.timestamp > lastHour).length,
        types: this.getUserInteractionSummary()
      },
      errors: {
        total: this.errorMetrics.length,
        recentHour: this.errorMetrics.filter(e => e.timestamp > lastHour).length,
        types: this.getErrorSummary()
      },
      memory: this.getMemorySummary()
    };
  }

  /**
   * Get user interaction summary
   */
  getUserInteractionSummary() {
    const summary = {};
    this.userInteractions.forEach(interaction => {
      summary[interaction.type] = (summary[interaction.type] || 0) + 1;
    });
    return summary;
  }

  /**
   * Get error summary
   */
  getErrorSummary() {
    const summary = {};
    this.errorMetrics.forEach(error => {
      summary[error.type] = (summary[error.type] || 0) + 1;
    });
    return summary;
  }

  /**
   * Get memory summary
   */
  getMemorySummary() {
    if (!performance.memory) return null;

    const memory = performance.memory;
    return {
      usedHeap: memory.usedJSHeapSize,
      totalHeap: memory.totalJSHeapSize,
      heapLimit: memory.jsHeapSizeLimit,
      usagePercent: ((memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100).toFixed(2)
    };
  }

  /**
   * Start periodic reporting
   */
  startPeriodicReporting() {
    this.reportTimer = setInterval(() => {
      const report = this.getPerformanceReport();
      
      logger.info('Performance report', report);

      // Check for performance issues
      this.checkPerformanceAlerts(report);

      // Cleanup old data
      this.cleanup();
    }, this.options.reportInterval);
  }

  /**
   * Check for performance alert conditions
   */
  checkPerformanceAlerts(report) {
    // Check Web Vitals
    if (report.webVitals.LCP > 4000) { // Very poor LCP
      logger.error('Poor Largest Contentful Paint detected', {
        lcp: report.webVitals.LCP,
        threshold: 4000
      });
    }

    if (report.webVitals.FID > 300) { // Very poor FID
      logger.error('Poor First Input Delay detected', {
        fid: report.webVitals.FID,
        threshold: 300
      });
    }

    if (report.webVitals.CLS > 0.25) { // Very poor CLS
      logger.error('Poor Cumulative Layout Shift detected', {
        cls: report.webVitals.CLS,
        threshold: 0.25
      });
    }

    // Check error rates
    if (report.errors.total > 10) {
      logger.error('High error count detected', {
        errorCount: report.errors.total,
        threshold: 10
      });
    }

    // Check memory usage
    if (report.memory && parseFloat(report.memory.usagePercent) > 85) {
      logger.error('High memory usage detected', {
        usagePercent: report.memory.usagePercent,
        threshold: '85%'
      });
    }
  }

  /**
   * Cleanup old data
   */
  cleanup() {
    const cutoffTime = Date.now() - 24 * 60 * 60 * 1000; // 24 hours ago

    // Clean metrics
    for (const [name, values] of this.metrics.entries()) {
      const filtered = values.filter(metric => metric.timestamp > cutoffTime);
      if (filtered.length === 0) {
        this.metrics.delete(name);
      } else {
        this.metrics.set(name, filtered);
      }
    }

    // Clean resource metrics
    this.resourceMetrics = this.resourceMetrics.filter(r => r.timestamp > cutoffTime);

    // Clean user interactions
    this.userInteractions = this.userInteractions.filter(i => i.timestamp > cutoffTime);

    // Clean error metrics
    this.errorMetrics = this.errorMetrics.filter(e => e.timestamp > cutoffTime);
  }

  /**
   * Destroy performance monitor
   */
  destroy() {
    if (this.reportTimer) {
      clearInterval(this.reportTimer);
      this.reportTimer = null;
    }

    if (this.memoryTimer) {
      clearInterval(this.memoryTimer);
      this.memoryTimer = null;
    }

    // Clear all data
    this.metrics.clear();
    this.timingData.clear();
    this.resourceMetrics = [];
    this.userInteractions = [];
    this.errorMetrics = [];

    logger.info('Performance monitor destroyed');
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor({
  enableResourceTiming: true,
  enableUserTiming: true,
  enableNavigationTiming: true,
  enableMemoryMonitoring: true,
  enableErrorTracking: true,
  sampleRate: 1.0,
  reportInterval: 60000 // 1 minute
});

// Performance measurement decorators
export const measurePerformance = (name) => {
  return (target, propertyKey, descriptor) => {
    const originalMethod = descriptor.value;
    descriptor.value = performanceMonitor.measureFunction(name || `${target.constructor.name}.${propertyKey}`, originalMethod);
    return descriptor;
  };
};

// Helper functions
export const startTiming = (operation) => performanceMonitor.startTiming(operation);
export const endTiming = (operation) => performanceMonitor.endTiming(operation);
export const recordMetric = (name, value, unit) => performanceMonitor.recordMetric(name, value, unit);
export const getPerformanceReport = () => performanceMonitor.getPerformanceReport();

export default PerformanceMonitor;