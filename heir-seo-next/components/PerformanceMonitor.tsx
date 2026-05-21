'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { CORE_WEB_VITALS_THRESHOLDS } from '@/lib/performance';

interface PerformanceMetric {
  name: string;
  value: number;
  threshold: number;
  unit: string;
  status: 'good' | 'needs-improvement' | 'poor';
  description: string;
}

interface PerformanceData {
  lcp: number | null;
  fid: number | null;
  cls: number | null;
  ttfb: number | null;
  fcp: number | null;
  inp: number | null;
}

const PerformanceMonitor: React.FC<{ 
  showInProduction?: boolean;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}> = ({ 
  showInProduction = false,
  position = 'bottom-right'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [performanceData, setPerformanceData] = useState<PerformanceData>({
    lcp: null,
    fid: null,
    cls: null,
    ttfb: null,
    fcp: null,
    inp: null,
  });
  const [isVisible, setIsVisible] = useState(false);

  // Determine if the monitor should be visible
  useEffect(() => {
    const isDevelopment = process.env.NODE_ENV === 'development';
    const shouldShow = isDevelopment || showInProduction;
    setIsVisible(shouldShow);
  }, [showInProduction]);

  // Web Vitals measurement
  const measureWebVitals = useCallback(() => {
    if (typeof window === 'undefined' || !('performance' in window)) return;

    // Measure TTFB
    const measureTTFB = () => {
      const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      if (navEntries.length > 0) {
        const ttfb = navEntries[0].responseStart - navEntries[0].requestStart;
        setPerformanceData(prev => ({ ...prev, ttfb }));
      }
    };

    // Measure FCP
    const measureFCP = () => {
      if ('PerformanceObserver' in window) {
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          if (entries.length > 0) {
            const fcp = entries[0].startTime;
            setPerformanceData(prev => ({ ...prev, fcp }));
          }
        });
        observer.observe({ type: 'paint', buffered: true });
      }
    };

    // Measure LCP
    const measureLCP = () => {
      if ('PerformanceObserver' in window) {
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1] as PerformanceEventTiming;
          if (lastEntry) {
            setPerformanceData(prev => ({ ...prev, lcp: lastEntry.startTime }));
          }
        });
        observer.observe({ type: 'largest-contentful-paint', buffered: true });
      }
    };

    // Measure FID
    const measureFID = () => {
      if ('PerformanceObserver' in window) {
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach((entry: PerformanceEventTiming) => {
            const fid = entry.processingStart - entry.startTime;
            setPerformanceData(prev => ({ ...prev, fid }));
          });
        });
        observer.observe({ type: 'first-input', buffered: true });
      }
    };

    // Measure CLS
    const measureCLS = () => {
      if ('PerformanceObserver' in window) {
        let clsScore = 0;
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach((entry: any) => {
            if (!entry.hadRecentInput) {
              clsScore += entry.value;
            }
          });
          setPerformanceData(prev => ({ ...prev, cls: clsScore }));
        });
        observer.observe({ type: 'layout-shift', buffered: true });
      }
    };

    // Initialize measurements
    measureTTFB();
    measureFCP();
    measureLCP();
    measureFID();
    measureCLS();
  }, []);

  useEffect(() => {
    if (isVisible) {
      // Delay measurement to ensure page is fully loaded
      const timer = setTimeout(measureWebVitals, 1000);
      return () => clearTimeout(timer);
    }
  }, [isVisible, measureWebVitals]);

  const getMetrics = (): PerformanceMetric[] => {
    return [
      {
        name: 'LCP',
        value: performanceData.lcp || 0,
        threshold: CORE_WEB_VITALS_THRESHOLDS.LCP,
        unit: 'ms',
        status: getStatus(performanceData.lcp || 0, CORE_WEB_VITALS_THRESHOLDS.LCP, 4000),
        description: 'Largest Contentful Paint - measures loading performance'
      },
      {
        name: 'FID',
        value: performanceData.fid || 0,
        threshold: CORE_WEB_VITALS_THRESHOLDS.FID,
        unit: 'ms',
        status: getStatus(performanceData.fid || 0, CORE_WEB_VITALS_THRESHOLDS.FID, 300),
        description: 'First Input Delay - measures interactivity'
      },
      {
        name: 'CLS',
        value: performanceData.cls || 0,
        threshold: CORE_WEB_VITALS_THRESHOLDS.CLS,
        unit: '',
        status: getStatus(performanceData.cls || 0, CORE_WEB_VITALS_THRESHOLDS.CLS, 0.25),
        description: 'Cumulative Layout Shift - measures visual stability'
      },
      {
        name: 'TTFB',
        value: performanceData.ttfb || 0,
        threshold: CORE_WEB_VITALS_THRESHOLDS.TTFB,
        unit: 'ms',
        status: getStatus(performanceData.ttfb || 0, CORE_WEB_VITALS_THRESHOLDS.TTFB, 1800),
        description: 'Time to First Byte - measures server response time'
      },
      {
        name: 'FCP',
        value: performanceData.fcp || 0,
        threshold: 1800,
        unit: 'ms',
        status: getStatus(performanceData.fcp || 0, 1800, 3000),
        description: 'First Contentful Paint - measures perceived loading speed'
      },
    ];
  };

  const getStatus = (value: number, goodThreshold: number, poorThreshold: number): 'good' | 'needs-improvement' | 'poor' => {
    if (value === 0) return 'good'; // Not measured yet
    if (value <= goodThreshold) return 'good';
    if (value <= poorThreshold) return 'needs-improvement';
    return 'poor';
  };

  const getStatusColor = (status: 'good' | 'needs-improvement' | 'poor') => {
    switch (status) {
      case 'good': return 'text-green-500';
      case 'needs-improvement': return 'text-yellow-500';
      case 'poor': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getPositionClasses = () => {
    switch (position) {
      case 'top-left': return 'top-4 left-4';
      case 'top-right': return 'top-4 right-4';
      case 'bottom-left': return 'bottom-4 left-4';
      case 'bottom-right': return 'bottom-4 right-4';
      default: return 'bottom-4 right-4';
    }
  };

  if (!isVisible) return null;

  return (
    <div className={`fixed ${getPositionClasses()} z-50 font-mono text-sm`}>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-gray-900 text-white px-3 py-2 rounded-lg shadow-lg border border-gray-700 hover:bg-gray-800 transition-colors mb-2"
        title="Performance Monitor"
      >
        📊 Performance
      </button>

      {/* Performance Panel */}
      {isOpen && (
        <div className="bg-gray-900 text-white rounded-lg shadow-xl border border-gray-700 p-4 w-80 max-h-96 overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-lg">Web Vitals</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3">
            {getMetrics().map((metric) => (
              <div key={metric.name} className="border-b border-gray-700 pb-3 last:border-b-0">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold">{metric.name}</span>
                  <span className={`font-bold ${getStatusColor(metric.status)}`}>
                    {metric.value === 0 
                      ? 'Measuring...' 
                      : metric.name === 'CLS' 
                        ? metric.value.toFixed(3)
                        : `${Math.round(metric.value)}${metric.unit}`
                    }
                  </span>
                </div>
                <div className="text-xs text-gray-400 mb-2">
                  {metric.description}
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      metric.status === 'good' ? 'bg-green-500' :
                      metric.status === 'needs-improvement' ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{
                      width: metric.value === 0 
                        ? '0%' 
                        : `${Math.min(100, (metric.value / (metric.threshold * 2)) * 100)}%`
                    }}
                  />
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  Threshold: {metric.name === 'CLS' ? metric.threshold.toFixed(1) : metric.threshold}{metric.unit}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-gray-700">
            <button
              onClick={measureWebVitals}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded transition-colors"
            >
              Refresh Measurements
            </button>
          </div>

          <div className="mt-3 text-xs text-gray-500 text-center">
            Development Mode Only
          </div>
        </div>
      )}
    </div>
  );
};

export default PerformanceMonitor;