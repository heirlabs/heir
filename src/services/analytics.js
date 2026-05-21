// Analytics and monitoring service for frontend
import { API } from '../config';

class AnalyticsService {
  constructor() {
    this.sessionId = this.generateSessionId();
    this.userId = null;
    this.startTime = Date.now();
    this.events = [];
    this.isProduction = import.meta.env.PROD;
  }

  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  setUserId(userId) {
    this.userId = userId;
    this.track('user_identified', { userId });
  }

  // Track user events
  track(eventName, properties = {}) {
    const event = {
      eventName,
      properties: {
        ...properties,
        sessionId: this.sessionId,
        userId: this.userId,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        }
      }
    };

    this.events.push(event);

    // Log to console in development
    if (!this.isProduction) {
      console.log('📊 Analytics Event:', event);
    }

    // Send to backend
    this.sendEvent(event);
  }

  // Track page views
  pageView(pageName) {
    this.track('page_view', {
      pageName,
      referrer: document.referrer,
      loadTime: performance.now()
    });
  }

  // Track user interactions
  interaction(elementType, elementId, action) {
    this.track('user_interaction', {
      elementType,
      elementId,
      action,
      timestamp: Date.now()
    });
  }

  // Track errors
  error(error, context = {}) {
    const errorData = {
      message: error.message,
      stack: error.stack,
      name: error.name,
      context,
      timestamp: Date.now()
    };

    this.track('error', errorData);

    // Also send to error reporting service
    this.reportError(errorData);
  }

  // Track performance metrics
  performance(metricName, value, context = {}) {
    this.track('performance_metric', {
      metricName,
      value,
      context,
      timestamp: Date.now()
    });
  }

  // Track business metrics
  business(eventName, data = {}) {
    this.track('business_event', {
      businessEventName: eventName,
      data,
      timestamp: Date.now()
    });
  }

  // Send event to backend
  async sendEvent(event) {
    // In development, always send events to allow proper debugging
    // In production, send all events normally
    // Use environment variable to disable analytics entirely if needed
    if (import.meta.env.VITE_DISABLE_ANALYTICS === 'true') {
      console.log('📊 Analytics disabled via VITE_DISABLE_ANALYTICS');
      return;
    }

    try {
      // In development, include additional debug info
      const eventToSend = this.isProduction ? event : {
        ...event,
        isDevelopment: true,
        debugTimestamp: Date.now()
      };

      const response = await fetch(`${API.URL}/api/analytics/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(eventToSend)
      });

      if (!response.ok) {
        throw new Error(`Analytics API responded with ${response.status}: ${response.statusText}`);
      }

      // Only log success in development for debugging
      if (!this.isProduction) {
        console.log('📊 Analytics event sent successfully:', eventToSend.eventName);
      }
    } catch (error) {
      console.warn('Failed to send analytics event:', error.message);
      
      // Store failed events for retry in development
      if (!this.isProduction) {
        const failedEvents = JSON.parse(localStorage.getItem('failed_analytics_events') || '[]');
        failedEvents.push({ event, error: error.message, timestamp: Date.now() });
        localStorage.setItem('failed_analytics_events', JSON.stringify(failedEvents.slice(-10))); // Keep last 10
      }
    }
  }

  // Report errors to monitoring service
  async reportError(errorData) {
    try {
      await fetch(`${API.URL}/api/errors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...errorData,
          sessionId: this.sessionId,
          userId: this.userId
        })
      });
    } catch (error) {
      console.warn('Failed to report error:', error);
    }
  }

  // Get session summary
  getSessionSummary() {
    return {
      sessionId: this.sessionId,
      userId: this.userId,
      duration: Date.now() - this.startTime,
      eventCount: this.events.length,
      events: this.events.map(e => ({
        name: e.eventName,
        timestamp: e.properties.timestamp
      }))
    };
  }

  // Flush events before page unload
  flush() {
    const summary = this.getSessionSummary();
    
    // Use sendBeacon for reliable delivery on page unload
    if ('sendBeacon' in navigator) {
      navigator.sendBeacon(
        `${API.URL}/api/analytics/session-end`,
        JSON.stringify(summary)
      );
    }
  }
}

// Create singleton instance
const analytics = new AnalyticsService();

// Setup automatic tracking
if (typeof window !== 'undefined') {
  // Track page unload
  window.addEventListener('beforeunload', () => {
    analytics.flush();
  });

  // Track performance metrics
  window.addEventListener('load', () => {
    const loadTime = performance.now();
    analytics.performance('page_load_time', loadTime, {
      page: window.location.pathname
    });

    // Track Core Web Vitals
    if ('PerformanceObserver' in window) {
      // Largest Contentful Paint
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        analytics.performance('largest_contentful_paint', lastEntry.startTime);
      }).observe({ entryTypes: ['largest-contentful-paint'] });

      // First Input Delay
      new PerformanceObserver((list) => {
        const firstEntry = list.getEntries()[0];
        analytics.performance('first_input_delay', firstEntry.processingStart - firstEntry.startTime);
      }).observe({ entryTypes: ['first-input'] });

      // Cumulative Layout Shift
      new PerformanceObserver((list) => {
        let clsValue = 0;
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
        analytics.performance('cumulative_layout_shift', clsValue);
      }).observe({ entryTypes: ['layout-shift'] });
    }
  });

  // Track errors globally
  window.addEventListener('error', (event) => {
    analytics.error(event.error, {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno
    });
  });

  // Track unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    analytics.error(new Error(event.reason), {
      type: 'unhandled_promise_rejection'
    });
  });
}

export default analytics;

// Convenience functions
export const trackEvent = (name, props) => analytics.track(name, props);
export const trackPageView = (page) => analytics.pageView(page);
export const trackInteraction = (type, id, action) => analytics.interaction(type, id, action);
export const trackError = (error, context) => analytics.error(error, context);
export const trackPerformance = (metric, value, context) => analytics.performance(metric, value, context);
export const trackBusiness = (event, data) => analytics.business(event, data);
export const setUserId = (userId) => analytics.setUserId(userId);