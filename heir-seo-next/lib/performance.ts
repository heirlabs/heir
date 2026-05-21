/**
 * Performance monitoring and optimization utilities
 * Implements Core Web Vitals tracking and optimization strategies
 */

// Core Web Vitals thresholds
export const CORE_WEB_VITALS_THRESHOLDS = {
  LCP: 2500, // Largest Contentful Paint
  FID: 100,  // First Input Delay
  CLS: 0.1,  // Cumulative Layout Shift
  INP: 200,  // Interaction to Next Paint
  TTFB: 800, // Time to First Byte
} as const;

// Performance observer for Core Web Vitals
export function observeWebVitals() {
  if (typeof window === 'undefined') return;

  // LCP - Largest Contentful Paint
  const observeLCP = () => {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1] as PerformanceEventTiming;
        
        console.log('[Performance] LCP:', lastEntry.startTime);
        
        // Report to analytics
        if (typeof gtag !== 'undefined') {
          gtag('event', 'web_vital', {
            name: 'LCP',
            value: Math.round(lastEntry.startTime),
            event_category: 'Web Vitals',
          });
        }
      });

      observer.observe({ type: 'largest-contentful-paint', buffered: true });
    }
  };

  // FID - First Input Delay
  const observeFID = () => {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: PerformanceEventTiming) => {
          console.log('[Performance] FID:', entry.processingStart - entry.startTime);
          
          // Report to analytics
          if (typeof gtag !== 'undefined') {
            gtag('event', 'web_vital', {
              name: 'FID',
              value: Math.round(entry.processingStart - entry.startTime),
              event_category: 'Web Vitals',
            });
          }
        });
      });

      observer.observe({ type: 'first-input', buffered: true });
    }
  };

  // CLS - Cumulative Layout Shift
  const observeCLS = () => {
    if ('PerformanceObserver' in window) {
      let clsScore = 0;
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry: any) => {
          if (!entry.hadRecentInput) {
            clsScore += entry.value;
          }
        });
        
        console.log('[Performance] CLS:', clsScore);
        
        // Report to analytics
        if (typeof gtag !== 'undefined') {
          gtag('event', 'web_vital', {
            name: 'CLS',
            value: Math.round(clsScore * 1000),
            event_category: 'Web Vitals',
          });
        }
      });

      observer.observe({ type: 'layout-shift', buffered: true });
    }
  };

  // TTFB - Time to First Byte
  const observeTTFB = () => {
    if ('performance' in window && 'getEntriesByType' in performance) {
      const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      if (navEntries.length > 0) {
        const ttfb = navEntries[0].responseStart - navEntries[0].requestStart;
        console.log('[Performance] TTFB:', ttfb);
        
        // Report to analytics
        if (typeof gtag !== 'undefined') {
          gtag('event', 'web_vital', {
            name: 'TTFB',
            value: Math.round(ttfb),
            event_category: 'Web Vitals',
          });
        }
      }
    }
  };

  // Initialize observers
  observeLCP();
  observeFID();
  observeCLS();
  observeTTFB();
}

// Resource hints manager
export function addResourceHints() {
  if (typeof document === 'undefined') return;

  const head = document.head;

  // Preconnect to external domains
  const preconnectDomains = [
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com',
    'https://www.google-analytics.com',
    'https://www.googletagmanager.com',
  ];

  preconnectDomains.forEach((domain) => {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = domain;
    link.crossOrigin = 'anonymous';
    head.appendChild(link);
  });

  // DNS prefetch for other domains
  const dnsPrefetchDomains = [
    'https://vercel.app',
    'https://vercel.com',
  ];

  dnsPrefetchDomains.forEach((domain) => {
    const link = document.createElement('link');
    link.rel = 'dns-prefetch';
    link.href = domain;
    head.appendChild(link);
  });
}

// Critical CSS inlining utility
export function inlineCriticalCSS(css: string) {
  if (typeof document === 'undefined') return;

  const style = document.createElement('style');
  style.textContent = css;
  style.setAttribute('data-critical', 'true');
  document.head.insertBefore(style, document.head.firstChild);
}

// Image lazy loading with intersection observer
export function createLazyImageObserver() {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
    return null;
  }

  const imageObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const img = entry.target as HTMLImageElement;
        const src = img.dataset.src;
        const srcset = img.dataset.srcset;

        if (src) {
          img.src = src;
          img.removeAttribute('data-src');
        }

        if (srcset) {
          img.srcset = srcset;
          img.removeAttribute('data-srcset');
        }

        img.classList.remove('lazy');
        observer.unobserve(img);
      }
    });
  }, {
    rootMargin: '50px 0px',
    threshold: 0.01,
  });

  return imageObserver;
}

// Bundle size monitoring
export function logBundleSize() {
  if (typeof window === 'undefined' || !('performance' in window)) return;

  window.addEventListener('load', () => {
    setTimeout(() => {
      const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      let totalSize = 0;
      let jsSize = 0;
      let cssSize = 0;

      entries.forEach((entry) => {
        if (entry.transferSize) {
          totalSize += entry.transferSize;

          if (entry.name.includes('.js')) {
            jsSize += entry.transferSize;
          } else if (entry.name.includes('.css')) {
            cssSize += entry.transferSize;
          }
        }
      });

      console.log(`[Performance] Bundle sizes:`, {
        total: `${(totalSize / 1024).toFixed(2)}KB`,
        js: `${(jsSize / 1024).toFixed(2)}KB`,
        css: `${(cssSize / 1024).toFixed(2)}KB`,
      });

      // Report large bundles
      if (jsSize > 500 * 1024) { // 500KB threshold
        console.warn('[Performance] JavaScript bundle size exceeds 500KB');
      }
    }, 3000);
  });
}

// Performance budget checker
export function checkPerformanceBudget() {
  if (typeof window === 'undefined' || !('performance' in window)) return;

  const budget = {
    maxLCP: CORE_WEB_VITALS_THRESHOLDS.LCP,
    maxFID: CORE_WEB_VITALS_THRESHOLDS.FID,
    maxCLS: CORE_WEB_VITALS_THRESHOLDS.CLS,
    maxTTFB: CORE_WEB_VITALS_THRESHOLDS.TTFB,
    maxBundleSize: 500 * 1024, // 500KB
  };

  // Check after page load
  window.addEventListener('load', () => {
    setTimeout(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      if (navigation) {
        const ttfb = navigation.responseStart - navigation.requestStart;
        
        if (ttfb > budget.maxTTFB) {
          console.warn(`[Performance Budget] TTFB exceeded: ${ttfb}ms > ${budget.maxTTFB}ms`);
        }
      }
    }, 1000);
  });
}

// Service Worker registration with error handling
export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js')
      .then((registration) => {
        console.log('[SW] Service Worker registered:', registration);
        
        // Update available
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('[SW] New content available, please refresh.');
                // You can show a toast notification here
              }
            });
          }
        });
      })
      .catch((error) => {
        console.error('[SW] Service Worker registration failed:', error);
      });
  });
}

// Initialize all performance optimizations
export function initializePerformanceOptimizations() {
  // Start Core Web Vitals monitoring
  observeWebVitals();
  
  // Add resource hints
  addResourceHints();
  
  // Monitor bundle sizes
  logBundleSize();
  
  // Check performance budget
  checkPerformanceBudget();
  
  // Register service worker
  registerServiceWorker();
}

// Preload critical resources
export function preloadCriticalResources() {
  if (typeof document === 'undefined') return;

  const criticalResources = [
    { href: '/fonts/inter-var.woff2', as: 'font', type: 'font/woff2' },
  ];

  criticalResources.forEach((resource) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = resource.href;
    link.as = resource.as;
    if (resource.type) link.type = resource.type;
    if (resource.as === 'font') link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  });
}

// Export for use in _app.tsx
export default {
  initializePerformanceOptimizations,
  observeWebVitals,
  addResourceHints,
  preloadCriticalResources,
  createLazyImageObserver,
  inlineCriticalCSS,
  CORE_WEB_VITALS_THRESHOLDS,
};