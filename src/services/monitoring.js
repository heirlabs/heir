/**
 * Production Monitoring Service
 * Provides error tracking, performance monitoring, and health checks
 */

class MonitoringService {
  constructor() {
    this.errorQueue = [];
    this.performanceMetrics = [];
    this.isInitialized = false;
    this.config = {
      maxQueueSize: 100,
      flushInterval: 30000, // 30 seconds
      endpoint: import.meta.env.VITE_MONITORING_ENDPOINT,
      apiKey: import.meta.env.VITE_MONITORING_API_KEY,
      environment: import.meta.env.VITE_ENV || 'development',
      sampleRate: import.meta.env.VITE_MONITORING_SAMPLE_RATE || 1.0
    };
    
    this.flushTimer = null;
  }

  /**
   * Initialize monitoring service
   */
  initialize() {
    if (this.isInitialized) return;
    
    this.isInitialized = true;
    
    // Set up global error handler
    window.addEventListener('error', (event) => {
      this.captureError(event.error || new Error(event.message), {
        source: 'window.onerror',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
    });

    // Set up unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
      this.captureError(
        new Error(`Unhandled Promise Rejection: ${event.reason}`),
        { source: 'unhandledrejection' }
      );
    });

    // Set up performance observer
    if ('PerformanceObserver' in window) {
      this.setupPerformanceObserver();
    }

    // Start periodic flush
    this.startPeriodicFlush();

    // Flush on page unload
    window.addEventListener('beforeunload', () => {
      this.flush();
    });

    console.log(`[Monitoring] Initialized in ${this.config.environment} mode`);
  }

  /**
   * Capture an error with context
   */
  captureError(error, context = {}) {
    // Skip if sampling says no
    if (Math.random() > this.config.sampleRate) return;

    const errorData = {
      timestamp: Date.now(),
      message: error.message || String(error),
      stack: error.stack,
      type: error.name || 'Error',
      context: {
        ...context,
        url: window.location.href,
        userAgent: navigator.userAgent,
        environment: this.config.environment
      },
      sessionId: this.getSessionId()
    };

    this.errorQueue.push(errorData);
    
    // Log to console in development
    if (this.config.environment === 'development') {
      console.error('[Monitoring] Error captured:', errorData);
    }

    // Trim queue if too large
    if (this.errorQueue.length > this.config.maxQueueSize) {
      this.errorQueue = this.errorQueue.slice(-this.config.maxQueueSize);
    }

    // Flush immediately for critical errors
    if (this.isCriticalError(error)) {
      this.flush();
    }
  }

  /**
   * Track a custom event
   */
  trackEvent(eventName, data = {}) {
    // Skip if sampling says no
    if (Math.random() > this.config.sampleRate) return;

    const event = {
      timestamp: Date.now(),
      name: eventName,
      data,
      sessionId: this.getSessionId(),
      environment: this.config.environment
    };

    // Send to monitoring endpoint if available
    if (this.config.endpoint && this.config.apiKey) {
      this.sendToEndpoint('/events', [event]);
    }

    // Log in development
    if (this.config.environment === 'development') {
      console.log('[Monitoring] Event tracked:', eventName, data);
    }
  }

  /**
   * Track performance metrics
   */
  trackPerformance(metricName, value, unit = 'ms') {
    const metric = {
      timestamp: Date.now(),
      name: metricName,
      value,
      unit,
      sessionId: this.getSessionId()
    };

    this.performanceMetrics.push(metric);

    // Trim queue if too large
    if (this.performanceMetrics.length > this.config.maxQueueSize) {
      this.performanceMetrics = this.performanceMetrics.slice(-this.config.maxQueueSize);
    }
  }

  /**
   * Set up performance observer for web vitals
   */
  setupPerformanceObserver() {
    try {
      // Observe Largest Contentful Paint
      const lcpObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        const lastEntry = entries[entries.length - 1];
        this.trackPerformance('lcp', lastEntry.renderTime || lastEntry.loadTime);
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });

      // Observe First Input Delay
      const fidObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        entries.forEach((entry) => {
          this.trackPerformance('fid', entry.processingStart - entry.startTime);
        });
      });
      fidObserver.observe({ type: 'first-input', buffered: true });

      // Observe Cumulative Layout Shift
      const clsObserver = new PerformanceObserver((entryList) => {
        let clsValue = 0;
        entryList.getEntries().forEach((entry) => {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        });
        this.trackPerformance('cls', clsValue, 'score');
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });
    } catch (error) {
      console.warn('[Monitoring] Failed to set up performance observers:', error);
    }
  }

  /**
   * Check if an error is critical
   */
  isCriticalError(error) {
    const criticalPatterns = [
      /security/i,
      /authentication/i,
      /payment/i,
      /contract/i,
      /wallet/i,
      /critical/i,
      /fatal/i
    ];

    const errorString = `${error.message} ${error.stack || ''}`;
    return criticalPatterns.some(pattern => pattern.test(errorString));
  }

  /**
   * Get or create session ID
   */
  getSessionId() {
    let sessionId = sessionStorage.getItem('monitoring_session_id');
    if (!sessionId) {
      sessionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('monitoring_session_id', sessionId);
    }
    return sessionId;
  }

  /**
   * Start periodic flush of queued data
   */
  startPeriodicFlush() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }

    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.config.flushInterval);
  }

  /**
   * Flush all queued data to monitoring endpoint
   */
  async flush() {
    // Skip if no endpoint configured
    if (!this.config.endpoint || !this.config.apiKey) {
      if (this.config.environment === 'production') {
        console.warn('[Monitoring] No endpoint configured - data not sent');
      }
      return;
    }

    // Send errors - only clear queue on successful delivery
    if (this.errorQueue.length > 0) {
      const errors = [...this.errorQueue];
      const sent = await this.sendToEndpoint('/errors', errors);
      if (sent) {
        this.errorQueue = [];
      }
    }

    // Send performance metrics - only clear queue on successful delivery
    if (this.performanceMetrics.length > 0) {
      const metrics = [...this.performanceMetrics];
      const sent = await this.sendToEndpoint('/metrics', metrics);
      if (sent) {
        this.performanceMetrics = [];
      }
    }
  }

  /**
   * Send data to monitoring endpoint
   * @returns {boolean} true if data was sent successfully
   */
  async sendToEndpoint(path, data) {
    try {
      const response = await fetch(`${this.config.endpoint}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.config.apiKey
        },
        body: JSON.stringify({
          environment: this.config.environment,
          timestamp: Date.now(),
          data
        })
      });

      if (!response.ok) {
        console.error('[Monitoring] Failed to send data:', response.statusText);
        return false;
      }
      return true;
    } catch (error) {
      // Don't throw - monitoring failures shouldn't break the app
      if (this.config.environment === 'development') {
        console.error('[Monitoring] Failed to send data:', error);
      }
      return false;
    }
  }

  /**
   * Manual error reporting
   */
  reportError(message, context = {}) {
    this.captureError(new Error(message), context);
  }

  /**
   * Health check endpoint data
   */
  getHealthStatus() {
    return {
      status: 'healthy',
      timestamp: Date.now(),
      environment: this.config.environment,
      errorQueueSize: this.errorQueue.length,
      metricsQueueSize: this.performanceMetrics.length,
      sessionId: this.getSessionId(),
      uptime: performance.now()
    };
  }
}

// Create singleton instance
const monitoring = new MonitoringService();

// Auto-initialize if in browser
if (typeof window !== 'undefined') {
  // Wait for DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      monitoring.initialize();
    });
  } else {
    monitoring.initialize();
  }
}

export default monitoring;