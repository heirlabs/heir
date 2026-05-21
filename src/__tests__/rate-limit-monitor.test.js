/**
 * Unit tests for RateLimitMonitor
 * Tests monitoring functionality, alerts, performance tracking
 */

import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import RateLimitMonitor from '../utils/rate-limit-monitor.js';

describe('RateLimitMonitor', () => {
  let monitor;

  beforeEach(() => {
    vi.useFakeTimers();
    // Create monitor with test config
    monitor = new RateLimitMonitor({
      enableConsoleLogging: false,
      enableWebhookAlerts: false,
      metricsBufferSize: 100,
      alertThresholds: {
        hitRateBelow: 80,
        memoryUsageAbove: 1000,
        avgResponseTimeAbove: 50,
        blockedRequestsAbove: 10
      }
    });
  });

  afterEach(() => {
    monitor.destroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('Basic Metrics Recording', () => {
    test('should record successful checks', () => {
      monitor.recordCheck('api/test', true, 10, 5, 10);
      
      expect(monitor.metrics.requests).toHaveLength(1);
      expect(monitor.metrics.requests[0]).toMatchObject({
        key: 'api/test',
        allowed: true,
        responseTime: 10,
        currentRequests: 5,
        maxRequests: 10
      });
      
      expect(monitor.performanceCounters.totalRequests).toBe(1);
      expect(monitor.performanceCounters.totalBlocks).toBe(0);
    });

    test('should record blocked requests', () => {
      monitor.recordCheck('api/test', false, 15, 10, 10);
      
      expect(monitor.metrics.requests).toHaveLength(1);
      expect(monitor.metrics.blocks).toHaveLength(1);
      expect(monitor.performanceCounters.totalBlocks).toBe(1);
      
      expect(monitor.metrics.blocks[0]).toMatchObject({
        key: 'api/test',
        currentRequests: 10,
        maxRequests: 10
      });
    });

    test('should track response times', () => {
      monitor.recordCheck('api/test1', true, 10);
      monitor.recordCheck('api/test2', true, 20);
      monitor.recordCheck('api/test3', true, 30);
      
      expect(monitor.performanceCounters.minResponseTime).toBe(10);
      expect(monitor.performanceCounters.maxResponseTime).toBe(30);
      expect(monitor.performanceCounters.totalResponseTime).toBe(60);
    });

    test('should record memory usage', () => {
      monitor.recordMemoryUsage(500, 2000);
      
      expect(monitor.metrics.memoryUsage).toHaveLength(1);
      expect(monitor.metrics.memoryUsage[0]).toMatchObject({
        keyCount: 500,
        totalTimestamps: 2000
      });
      expect(monitor.metrics.memoryUsage[0].estimatedMemoryMB).toBeGreaterThan(0);
    });

    test('should record errors', () => {
      const error = new Error('Test error');
      monitor.recordError(error, 'api/test');
      
      expect(monitor.metrics.errors).toHaveLength(1);
      expect(monitor.metrics.errors[0]).toMatchObject({
        error: 'Error: Test error',
        key: 'api/test'
      });
      expect(monitor.performanceCounters.totalErrors).toBe(1);
    });
  });

  describe('Metrics Buffer Management', () => {
    test('should limit buffer size', () => {
      // Create monitor with small buffer
      const smallMonitor = new RateLimitMonitor({
        metricsBufferSize: 3,
        enableConsoleLogging: false
      });
      
      // Add more metrics than buffer size
      for (let i = 0; i < 5; i++) {
        smallMonitor.recordCheck(`api/test${i}`, true, 10);
      }
      
      expect(smallMonitor.metrics.requests).toHaveLength(3);
      expect(smallMonitor.metrics.requests[0].key).toBe('api/test2'); // First 2 should be removed
      
      smallMonitor.destroy();
    });

    test('should clean up old metrics', () => {
      const now = Date.now();
      
      // Add old metrics
      monitor.addMetric('requests', { timestamp: now - 2 * 60 * 60 * 1000, key: 'old' }); // 2 hours ago
      monitor.addMetric('requests', { timestamp: now - 30 * 60 * 1000, key: 'recent' }); // 30 min ago
      
      expect(monitor.metrics.requests).toHaveLength(2);
      
      // Trigger cleanup
      monitor.cleanupOldMetrics();
      
      expect(monitor.metrics.requests).toHaveLength(1);
      expect(monitor.metrics.requests[0].key).toBe('recent');
    });
  });

  describe('Alert System', () => {
    beforeEach(() => {
      // Mock console methods
      vi.spyOn(console, 'info').mockImplementation(() => {});
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    test('should trigger low hit rate alert', () => {
      // Add requests with low hit rate
      for (let i = 0; i < 20; i++) {
        monitor.recordCheck('api/test', i < 10, 5); // 50% hit rate
      }
      
      monitor.checkHitRateAlert();
      
      expect(monitor.metrics.alerts).toHaveLength(1);
      expect(monitor.metrics.alerts[0].type).toBe('low_hit_rate');
      expect(monitor.metrics.alerts[0].data.hitRate).toBe(50);
    });

    test('should trigger memory usage alert', () => {
      monitor.recordMemoryUsage(1500, 5000); // Above threshold of 1000
      
      monitor.checkMemoryUsageAlert();
      
      expect(monitor.metrics.alerts).toHaveLength(1);
      expect(monitor.metrics.alerts[0].type).toBe('high_memory_usage');
    });

    test('should trigger slow response time alert', () => {
      // Add requests with slow response times
      for (let i = 0; i < 10; i++) {
        monitor.recordCheck('api/test', true, 100); // 100ms, above threshold of 50ms
      }
      
      monitor.checkResponseTimeAlert();
      
      expect(monitor.metrics.alerts).toHaveLength(1);
      expect(monitor.metrics.alerts[0].type).toBe('slow_response_time');
      expect(monitor.metrics.alerts[0].data.avgResponseTime).toBe(100);
    });

    test('should trigger high block rate alert', () => {
      // Add many blocked requests
      for (let i = 0; i < 15; i++) {
        monitor.recordCheck('api/test', false, 5); // Above threshold of 10
      }
      
      monitor.checkBlockedRequestsAlert();
      
      expect(monitor.metrics.alerts).toHaveLength(1);
      expect(monitor.metrics.alerts[0].type).toBe('high_block_rate');
      expect(monitor.metrics.alerts[0].data.blockedCount).toBe(15);
    });

    test('should trigger error rate alert', () => {
      // Add many errors
      for (let i = 0; i < 6; i++) {
        monitor.recordError(new Error(`Error ${i}`), 'api/test');
      }
      
      monitor.checkErrorRateAlert();
      
      expect(monitor.metrics.alerts).toHaveLength(1);
      expect(monitor.metrics.alerts[0].type).toBe('high_error_rate');
    });

    test('should respect alert cooldowns', () => {
      // Trigger same alert twice
      monitor.recordMemoryUsage(1500, 5000);
      monitor.checkMemoryUsageAlert();
      
      expect(monitor.metrics.alerts).toHaveLength(1);
      
      // Trigger again immediately
      monitor.recordMemoryUsage(1600, 5500);
      monitor.checkMemoryUsageAlert();
      
      // Should still be only 1 alert due to cooldown
      expect(monitor.metrics.alerts).toHaveLength(1);
      
      // Advance time past cooldown (15 minutes)
      vi.advanceTimersByTime(16 * 60 * 1000);
      
      monitor.recordMemoryUsage(1700, 6000);
      monitor.checkMemoryUsageAlert();
      
      // Now should have 2 alerts
      expect(monitor.metrics.alerts).toHaveLength(2);
    });
  });

  describe('Performance Reporting', () => {
    test('should generate comprehensive performance report', () => {
      // Add some test data
      monitor.recordCheck('api/test1', true, 10, 5, 10);
      monitor.recordCheck('api/test2', false, 15, 10, 10);
      monitor.recordCheck('api/test3', true, 20, 3, 10);
      monitor.recordMemoryUsage(100, 500);
      monitor.recordError(new Error('Test error'), 'api/test');
      
      const report = monitor.getPerformanceReport();
      
      expect(report).toHaveProperty('uptime');
      expect(report).toHaveProperty('overall');
      expect(report).toHaveProperty('lastHour');
      expect(report).toHaveProperty('performance');
      expect(report).toHaveProperty('memory');
      expect(report).toHaveProperty('alerts');
      
      expect(report.overall.totalRequests).toBe(3);
      expect(report.overall.totalBlocks).toBe(1);
      expect(report.overall.totalErrors).toBe(1);
      expect(report.overall.overallHitRate).toBe('66.67');
      
      expect(report.performance.avgResponseTime).toBe('15.00');
      expect(report.performance.minResponseTime).toBe(10);
      expect(report.performance.maxResponseTime).toBe(20);
      
      expect(report.memory.keyCount).toBe(100);
      expect(report.memory.totalTimestamps).toBe(500);
    });

    test('should format uptime correctly', () => {
      const uptimeTests = [
        { ms: 1000, expected: '1s' },
        { ms: 65000, expected: '1m 5s' },
        { ms: 3665000, expected: '1h 1m 5s' },
        { ms: 90065000, expected: '1d 1h 1m' }
      ];
      
      uptimeTests.forEach(({ ms, expected }) => {
        expect(monitor.formatUptime(ms)).toBe(expected);
      });
    });

    test('should get top blocked keys', () => {
      const blocks = [
        { key: 'api/test1' },
        { key: 'api/test2' },
        { key: 'api/test1' },
        { key: 'api/test3' },
        { key: 'api/test1' }
      ];
      
      const topKeys = monitor.getTopBlockedKeys(blocks);
      
      expect(topKeys).toHaveLength(3);
      expect(topKeys[0]).toEqual({ key: 'api/test1', count: 3 });
      expect(topKeys[1]).toEqual({ key: 'api/test2', count: 1 });
      expect(topKeys[2]).toEqual({ key: 'api/test3', count: 1 });
    });
  });

  describe('Webhook Alerts', () => {
    test('should send webhook alert when enabled', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200
      });
      
      global.fetch = mockFetch;
      
      const webhookMonitor = new RateLimitMonitor({
        enableWebhookAlerts: true,
        webhookUrl: 'https://example.com/webhook',
        enableConsoleLogging: false
      });
      
      await webhookMonitor.sendWebhookAlert({
        timestamp: Date.now(),
        type: 'test_alert',
        severity: 'warning',
        message: 'Test alert message',
        data: { test: true }
      });
      
      expect(mockFetch).toHaveBeenCalledWith(
        'https://example.com/webhook',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining('"alert_type":"test_alert"')
        })
      );
      
      webhookMonitor.destroy();
      global.fetch = undefined;
    });

    test('should handle webhook failures gracefully', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500
      });
      
      global.fetch = mockFetch;
      
      const webhookMonitor = new RateLimitMonitor({
        enableWebhookAlerts: true,
        webhookUrl: 'https://example.com/webhook',
        enableConsoleLogging: false
      });
      
      await expect(webhookMonitor.sendWebhookAlert({
        timestamp: Date.now(),
        type: 'test_alert',
        severity: 'error',
        message: 'Test message',
        data: {}
      })).rejects.toThrow('Webhook failed with status 500');
      
      webhookMonitor.destroy();
      global.fetch = undefined;
    });
  });

  describe('Timer Management', () => {
    test('should start cleanup timer on initialization', () => {
      expect(monitor.cleanupTimer).toBeDefined();
      expect(monitor.alertTimer).toBeDefined();
    });

    test('should clean up timers on destroy', () => {
      const cleanupTimer = monitor.cleanupTimer;
      const alertTimer = monitor.alertTimer;
      
      monitor.destroy();
      
      expect(monitor.cleanupTimer).toBeNull();
      expect(monitor.alertTimer).toBeNull();
    });

    test('should run periodic checks', () => {
      vi.spyOn(monitor, 'cleanupOldMetrics');
      vi.spyOn(monitor, 'checkAlerts');
      
      // Advance 5 minutes for cleanup
      vi.advanceTimersByTime(5 * 60 * 1000);
      expect(monitor.cleanupOldMetrics).toHaveBeenCalled();
      
      // Advance 1 minute for alerts
      vi.advanceTimersByTime(60 * 1000);
      expect(monitor.checkAlerts).toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty metrics gracefully', () => {
      const report = monitor.getPerformanceReport();
      
      expect(report.overall.overallHitRate).toBe('0.00');
      expect(report.performance.avgResponseTime).toBe('0.00');
      expect(report.memory).toBeNull();
    });

    test('should handle alert checking with insufficient data', () => {
      // Try to check alerts with no data
      expect(() => monitor.checkAlerts()).not.toThrow();
      expect(monitor.metrics.alerts).toHaveLength(0);
    });

    test('should handle malformed data gracefully', () => {
      // Add metric with missing timestamp
      monitor.metrics.requests.push({ key: 'test' });
      
      expect(() => monitor.cleanupOldMetrics()).not.toThrow();
    });

    test('should limit response time tracking correctly', () => {
      monitor.recordCheck('api/test', true, Infinity);
      
      expect(monitor.performanceCounters.maxResponseTime).toBe(Infinity);
      expect(monitor.performanceCounters.totalResponseTime).toBe(Infinity);
    });

    test('should handle zero window metrics', () => {
      const emptyRequests = monitor.getRecentRequests(1000);
      expect(emptyRequests).toHaveLength(0);
      
      monitor.checkHitRateAlert(); // Should not throw with empty data
      expect(monitor.metrics.alerts).toHaveLength(0);
    });
  });
});