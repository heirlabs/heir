module.exports = {
  ci: {
    collect: {
      url: [
        'http://localhost:3000',
        'http://localhost:3000/product',
        'http://localhost:3000/pricing',
      ],
      numberOfRuns: 3,
      startServerCommand: 'npm run start',
      startServerReadyPattern: 'ready on',
      startServerReadyTimeout: 30000,
    },
    assert: {
      assertions: {
        // Core Web Vitals thresholds
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
        'first-input-delay': ['error', { maxNumericValue: 100 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
        'first-contentful-paint': ['error', { maxNumericValue: 1800 }],
        
        // Performance metrics
        'speed-index': ['error', { maxNumericValue: 3000 }],
        'time-to-interactive': ['error', { maxNumericValue: 4000 }],
        'total-blocking-time': ['error', { maxNumericValue: 200 }],
        
        // Accessibility
        'color-contrast': 'error',
        'heading-order': 'error',
        'html-has-lang': 'error',
        'image-alt': 'error',
        'label': 'error',
        'link-name': 'error',
        
        // Best Practices
        'uses-https': 'error',
        'no-vulnerable-libraries': 'error',
        'charset': 'error',
        'doctype': 'error',
        'external-anchors-use-rel-noopener': 'error',
        
        // SEO
        'document-title': 'error',
        'meta-description': 'error',
        'http-status-code': 'error',
        'link-text': 'error',
        'is-crawlable': 'error',
        'robots-txt': 'error',
        'image-alt': 'error',
        
        // PWA
        'service-worker': 'warn',
        'installable-manifest': 'warn',
        'splash-screen': 'warn',
        'themed-omnibox': 'warn',
        'content-width': 'error',
        'viewport': 'error',
        
        // Performance budget
        'resource-summary:document:size': ['error', { maxNumericValue: 50000 }],
        'resource-summary:script:size': ['error', { maxNumericValue: 500000 }],
        'resource-summary:stylesheet:size': ['error', { maxNumericValue: 100000 }],
        'resource-summary:image:size': ['error', { maxNumericValue: 2000000 }],
        'resource-summary:total:count': ['error', { maxNumericValue: 100 }],
        
        // Modern web features
        'uses-webp-images': 'warn',
        'uses-optimized-images': 'warn',
        'modern-image-formats': 'warn',
        'uses-text-compression': 'error',
        'unused-css-rules': 'warn',
        'unused-javascript': 'warn',
        'legacy-javascript': 'warn',
        
        // Caching
        'uses-long-cache-ttl': 'warn',
        'efficient-animated-content': 'warn',
        
        // Network
        'render-blocking-resources': 'warn',
        'unminified-css': 'error',
        'unminified-javascript': 'error',
        'redirects': 'warn',
        
        // Overall scores
        'categories:performance': ['error', { minScore: 0.95 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': ['error', { minScore: 0.95 }],
        'categories:seo': ['error', { minScore: 0.95 }],
        'categories:pwa': ['warn', { minScore: 0.8 }],
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
  
  // Custom audit configuration
  extends: 'lighthouse:default',
  settings: {
    onlyAudits: [
      // Performance audits
      'first-contentful-paint',
      'largest-contentful-paint',
      'first-input-delay',
      'cumulative-layout-shift',
      'speed-index',
      'time-to-interactive',
      'total-blocking-time',
      'server-response-time',
      
      // Opportunity audits
      'render-blocking-resources',
      'unused-css-rules',
      'unused-javascript',
      'uses-optimized-images',
      'uses-webp-images',
      'uses-text-compression',
      'uses-responsive-images',
      'efficient-animated-content',
      
      // Diagnostics
      'mainthread-work-breakdown',
      'bootup-time',
      'uses-rel-preload',
      'uses-rel-preconnect',
      'font-display',
      'critical-request-chains',
      'user-timings',
      
      // PWA audits
      'service-worker',
      'installable-manifest',
      'splash-screen',
      'themed-omnibox',
      'content-width',
      'viewport',
      'apple-touch-icon',
      'maskable-icon',
      
      // SEO audits
      'document-title',
      'meta-description',
      'http-status-code',
      'link-text',
      'is-crawlable',
      'robots-txt',
      'image-alt',
      'hreflang',
      'canonical',
      
      // Accessibility audits
      'color-contrast',
      'heading-order',
      'html-has-lang',
      'image-alt',
      'label',
      'link-name',
      'list',
      'listitem',
      'meta-viewport',
      
      // Best practices
      'uses-https',
      'no-vulnerable-libraries',
      'charset',
      'doctype',
      'external-anchors-use-rel-noopener',
      'geolocation-on-start',
      'notification-on-start',
      'password-inputs-can-be-pasted-into',
      'uses-http2',
      'uses-passive-event-listeners',
    ],
    
    // Throttling settings for consistent results
    throttlingMethod: 'simulate',
    throttling: {
      rttMs: 40,
      throughputKbps: 10240,
      cpuSlowdownMultiplier: 1,
      requestLatencyMs: 0,
      downloadThroughputKbps: 0,
      uploadThroughputKbps: 0,
    },
    
    // Screen emulation
    screenEmulation: {
      mobile: true,
      width: 360,
      height: 640,
      deviceScaleFactor: 2,
      disabled: false,
    },
    
    // User agent
    emulatedUserAgent: 'Mozilla/5.0 (Linux; Android 7.0; Moto G (4)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/98.0.4695.0 Mobile Safari/537.36 Chrome-Lighthouse',
    
    // Runtime settings
    maxWaitForFcp: 15000,
    maxWaitForLoad: 45000,
    pauseAfterFcpMs: 1000,
    pauseAfterLoadMs: 1000,
    networkQuietThresholdMs: 1000,
    cpuQuietThresholdMs: 1000,
  },
};