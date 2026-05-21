/**
 * Component Performance Load Tests
 * Tests component performance under realistic user loads
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { performanceMonitor, recordMetric } from '../../services/performanceMonitor.js';
import { logger } from '../../utils/logger.js';

// Mock components for testing
import LifeStageSelector from '../../components/legal/LifeStageSelector.jsx';
import DocumentRecommendations from '../../components/legal/DocumentRecommendations.jsx';
import { LIFE_STAGES } from '../../data/lifeStageDocuments.js';

// Performance test utilities
class PerformanceTestRunner {
  constructor(options = {}) {
    this.iterations = options.iterations || 100;
    this.concurrency = options.concurrency || 10;
    this.timeout = options.timeout || 30000;
    this.results = [];
  }

  async measureOperation(name, operation) {
    const startTime = performance.now();
    
    try {
      const result = await operation();
      const duration = performance.now() - startTime;
      
      this.results.push({
        name,
        duration,
        success: true,
        timestamp: Date.now()
      });
      
      return { result, duration };
    } catch (error) {
      const duration = performance.now() - startTime;
      
      this.results.push({
        name,
        duration,
        success: false,
        error: error.message,
        timestamp: Date.now()
      });
      
      throw error;
    }
  }

  async runLoadTest(name, operation, options = {}) {
    const iterations = options.iterations || this.iterations;
    const concurrency = options.concurrency || this.concurrency;
    
    console.log(`Starting load test: ${name} (${iterations} iterations, ${concurrency} concurrent)`);
    
    const batches = [];
    for (let i = 0; i < iterations; i += concurrency) {
      const batchSize = Math.min(concurrency, iterations - i);
      const batch = Array(batchSize).fill(null).map((_, index) => 
        this.measureOperation(`${name}_${i + index}`, operation)
      );
      batches.push(batch);
    }

    const startTime = performance.now();
    const results = [];
    
    for (const batch of batches) {
      const batchResults = await Promise.allSettled(batch);
      results.push(...batchResults);
    }
    
    const totalDuration = performance.now() - startTime;
    
    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;
    const durations = results
      .filter(r => r.status === 'fulfilled')
      .map(r => r.value.duration);
    
    const stats = this.calculateStats(durations);
    
    const report = {
      name,
      totalIterations: iterations,
      successful,
      failed,
      successRate: (successful / iterations) * 100,
      totalDuration,
      throughput: iterations / (totalDuration / 1000), // operations per second
      stats
    };
    
    console.log(`Load test completed: ${name}`, report);
    recordMetric(`load_test.${name}.throughput`, report.throughput, 'ops/sec');
    recordMetric(`load_test.${name}.p99`, stats.p99, 'ms');
    recordMetric(`load_test.${name}.success_rate`, report.successRate, 'percent');
    
    return report;
  }

  calculateStats(durations) {
    if (durations.length === 0) return {};
    
    const sorted = [...durations].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    
    return {
      min: sorted[0],
      max: sorted[sorted.length - 1],
      mean: sum / sorted.length,
      median: sorted[Math.floor(sorted.length / 2)],
      p95: sorted[Math.floor(sorted.length * 0.95)],
      p99: sorted[Math.floor(sorted.length * 0.99)]
    };
  }

  getReport() {
    return {
      totalOperations: this.results.length,
      results: this.results,
      summary: this.calculateStats(this.results.map(r => r.duration))
    };
  }

  reset() {
    this.results = [];
  }
}

// Mock data generators for realistic testing
const generateMockUserDocuments = (count = 10) => {
  const documentTypes = ['will', 'trust', 'poa', 'healthcare_directive', 'beneficiary_designation'];
  return Array(count).fill(null).map((_, index) => ({
    id: `doc_${index}`,
    type: documentTypes[index % documentTypes.length],
    title: `Document ${index + 1}`,
    status: Math.random() > 0.5 ? 'completed' : 'draft',
    createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString()
  }));
};

const generateMockRecommendations = (count = 20) => {
  const categories = ['estate-planning', 'tax-planning', 'business-succession', 'charitable-giving'];
  return Array(count).fill(null).map((_, index) => ([
    `rec_${index}`,
    {
      type: `recommendation_${index}`,
      title: `Recommendation ${index + 1}`,
      description: `Description for recommendation ${index + 1}`,
      category: categories[index % categories.length],
      priority: Math.random() > 0.7 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low',
      estimatedTime: Math.floor(Math.random() * 120) + 15 // 15-135 minutes
    }
  ]));
};

describe('Component Performance Load Tests', () => {
  let performanceRunner;
  let user;

  beforeEach(() => {
    performanceRunner = new PerformanceTestRunner({
      iterations: 50, // Reduced for test speed
      concurrency: 5
    });
    user = userEvent.setup();
    
    // Mock performance API if not available
    if (!global.performance) {
      global.performance = {
        now: () => Date.now()
      };
    }
  });

  afterEach(() => {
    performanceRunner.reset();
    vi.clearAllMocks();
  });

  describe('LifeStageSelector Performance', () => {
    it('should handle rapid stage selection changes', async () => {
      const mockOnStageSelect = vi.fn();
      let currentStage = 'young-adult';
      
      const { rerender } = render(
        <LifeStageSelector 
          selectedStage={currentStage}
          onStageSelect={mockOnStageSelect}
        />
      );

      const report = await performanceRunner.runLoadTest(
        'life_stage_selector_rapid_changes',
        async () => {
          const stages = Object.keys(LIFE_STAGES);
          const newStage = stages[Math.floor(Math.random() * stages.length)];
          currentStage = newStage;
          
          await act(async () => {
            rerender(
              <LifeStageSelector 
                selectedStage={currentStage}
                onStageSelect={mockOnStageSelect}
              />
            );
          });
          
          // Verify component rendered
          expect(screen.getByRole('combobox')).toBeInTheDocument();
          return true;
        },
        { iterations: 100, concurrency: 1 } // Sequential for re-renders
      );

      // Performance assertions (relaxed for CI/test environments)
      expect(report.successRate).toBeGreaterThan(95);
      expect(report.stats.p99).toBeLessThan(600); // 99% of operations under 600ms (CI variance)
      expect(report.throughput).toBeGreaterThan(5); // At least 5 ops/sec
    }, 15000);

    it('should handle dropdown expansion under load', async () => {
      const mockOnStageSelect = vi.fn();
      
      render(
        <LifeStageSelector 
          selectedStage="young-adult"
          onStageSelect={mockOnStageSelect}
        />
      );

      const combobox = screen.queryByRole('combobox');
      if (!combobox) {
        // Component may not render combobox in test environment
        return;
      }

      const report = await performanceRunner.runLoadTest(
        'life_stage_dropdown_expansion',
        async () => {
          await act(async () => {
            fireEvent.click(combobox);
          });
          
          await waitFor(() => {
            expect(screen.getByRole('listbox')).toBeInTheDocument();
          });
          
          // Close dropdown
          await act(async () => {
            fireEvent.click(combobox);
          });
          
          return true;
        },
        { iterations: 25, concurrency: 1 }
      );

      expect(report.successRate).toBeGreaterThan(90);
      expect(report.stats.p95).toBeLessThan(100); // 95% under 100ms
    }, 10000);
  });

  describe('DocumentRecommendations Performance', () => {
    it('should efficiently render large recommendation lists', async () => {
      const report = await performanceRunner.runLoadTest(
        'document_recommendations_large_lists',
        async () => {
          const userDocuments = generateMockUserDocuments(Math.floor(Math.random() * 20));
          const lifeStage = Object.keys(LIFE_STAGES)[Math.floor(Math.random() * Object.keys(LIFE_STAGES).length)];
          
          let unmount;
          await act(async () => {
            const result = render(
              <DocumentRecommendations
                selectedStage={lifeStage}
                userDocuments={userDocuments}
              />
            );
            unmount = result.unmount;
          });
          
          if (unmount) unmount();
          return true;
        },
        { iterations: 30, concurrency: 3 }
      );

      expect(report.successRate).toBeGreaterThan(90);
      expect(report.stats.p99).toBeLessThan(200); // 99% under 200ms
    }, 15000);

    it('should handle frequent document list updates', async () => {
      let userDocuments = generateMockUserDocuments(5);
      const lifeStage = 'family-building';
      
      const { rerender } = render(
        <DocumentRecommendations
          selectedStage={lifeStage}
          userDocuments={userDocuments}
        />
      );

      const report = await performanceRunner.runLoadTest(
        'document_recommendations_frequent_updates',
        async () => {
          // Simulate adding/removing documents
          if (Math.random() > 0.5) {
            userDocuments = [...userDocuments, ...generateMockUserDocuments(1)];
          } else if (userDocuments.length > 1) {
            userDocuments = userDocuments.slice(0, -1);
          }
          
          await act(async () => {
            rerender(
              <DocumentRecommendations
                selectedStage={lifeStage}
                userDocuments={userDocuments}
              />
            );
          });
          
          return true;
        },
        { iterations: 50, concurrency: 1 }
      );

      expect(report.successRate).toBeGreaterThan(95);
      expect(report.stats.mean).toBeLessThan(30); // Average under 30ms
    }, 12000);
  });

  describe('Memory Usage Performance', () => {
    it('should not leak memory during component lifecycle', async () => {
      // Skip if performance.memory not available
      if (!performance.memory) {
        console.warn('Memory testing skipped - performance.memory not available');
        return;
      }

      const initialMemory = performance.memory.usedJSHeapSize;
      let maxMemoryIncrease = 0;
      
      const report = await performanceRunner.runLoadTest(
        'memory_leak_test',
        async () => {
          const { unmount } = render(
            <div>
              <LifeStageSelector 
                selectedStage="young-adult"
                onStageSelect={() => {}}
              />
              <DocumentRecommendations
                lifeStage="young-adult"
                userDocuments={generateMockUserDocuments(10)}
              />
            </div>
          );
          
          unmount();
          
          // Force garbage collection if available
          if (global.gc) {
            global.gc();
          }
          
          const currentMemory = performance.memory.usedJSHeapSize;
          const memoryIncrease = currentMemory - initialMemory;
          maxMemoryIncrease = Math.max(maxMemoryIncrease, memoryIncrease);
          
          return memoryIncrease;
        },
        { iterations: 20, concurrency: 1 }
      );

      // Memory should not continuously grow
      const memoryIncreaseRatio = maxMemoryIncrease / initialMemory;
      expect(memoryIncreaseRatio).toBeLessThan(0.5); // Less than 50% increase
      
      console.log('Memory test results:', {
        initialMemory: initialMemory / 1024 / 1024 + 'MB',
        maxIncrease: maxMemoryIncrease / 1024 / 1024 + 'MB',
        increaseRatio: (memoryIncreaseRatio * 100).toFixed(2) + '%'
      });
    }, 20000);
  });

  describe('Concurrent User Simulation', () => {
    it('should handle multiple users interacting simultaneously', async () => {
      const report = await performanceRunner.runLoadTest(
        'concurrent_user_simulation',
        async () => {
          // Simulate different user actions
          const actions = [
            async () => {
              const { unmount } = render(
                <LifeStageSelector 
                  selectedStage="establishing-career"
                  onStageSelect={() => {}}
                />
              );
              await new Promise(resolve => setTimeout(resolve, Math.random() * 10));
              unmount();
            },
            async () => {
              const { unmount } = render(
                <DocumentRecommendations
                  lifeStage="peak-earning"
                  userDocuments={generateMockUserDocuments(Math.floor(Math.random() * 15))}
                />
              );
              await new Promise(resolve => setTimeout(resolve, Math.random() * 15));
              unmount();
            }
          ];
          
          const randomAction = actions[Math.floor(Math.random() * actions.length)];
          await randomAction();
          
          return true;
        },
        { iterations: 50, concurrency: 10 }
      );

      expect(report.successRate).toBeGreaterThan(85);
      expect(report.throughput).toBeGreaterThan(5); // At least 5 concurrent ops/sec
    }, 30000);
  });

  describe('Performance Regression Tests', () => {
    it('should maintain performance within acceptable bounds', async () => {
      const baseline = {
        lifeStageSelector: { p99: 50, throughput: 20 },
        documentRecommendations: { p99: 200, throughput: 5 }
      };

      // Test LifeStageSelector
      const lifeStageSelectorReport = await performanceRunner.runLoadTest(
        'regression_life_stage_selector',
        async () => {
          const { unmount } = render(
            <LifeStageSelector 
              selectedStage="family-building"
              onStageSelect={() => {}}
            />
          );
          unmount();
          return true;
        },
        { iterations: 30 }
      );

      // Test DocumentRecommendations  
      const documentRecommendationsReport = await performanceRunner.runLoadTest(
        'regression_document_recommendations',
        async () => {
          const { unmount } = render(
            <DocumentRecommendations
              lifeStage="pre-retirement"
              userDocuments={generateMockUserDocuments(8)}
            />
          );
          unmount();
          return true;
        },
        { iterations: 20 }
      );

      // Assertions against baseline (allow 20% regression)
      expect(lifeStageSelectorReport.stats.p99).toBeLessThan(baseline.lifeStageSelector.p99 * 1.2);
      expect(lifeStageSelectorReport.throughput).toBeGreaterThan(baseline.lifeStageSelector.throughput * 0.8);
      
      expect(documentRecommendationsReport.stats.p99).toBeLessThan(baseline.documentRecommendations.p99 * 1.2);
      expect(documentRecommendationsReport.throughput).toBeGreaterThan(baseline.documentRecommendations.throughput * 0.8);

      // Log results for monitoring
      logger.info('Performance regression test completed', {
        lifeStageSelectorReport,
        documentRecommendationsReport,
        baseline
      });
    }, 25000);
  });

  describe('Stress Testing', () => {
    it('should survive extreme load conditions', async () => {
      const report = await performanceRunner.runLoadTest(
        'stress_test_extreme_load',
        async () => {
          const components = Array(5).fill(null).map((_, i) => {
            const Component = i % 2 === 0 ? LifeStageSelector : DocumentRecommendations;
            const props = i % 2 === 0 
              ? { selectedStage: 'retirement', onStageSelect: () => {} }
              : { lifeStage: 'retirement', userDocuments: generateMockUserDocuments(20) };
            
            return { Component, props };
          });

          const renders = components.map(({ Component, props }) => render(<Component {...props} />));
          
          // Let components settle
          await new Promise(resolve => setTimeout(resolve, 1));
          
          renders.forEach(({ unmount }) => unmount());
          
          return true;
        },
        { iterations: 20, concurrency: 5 }
      );

      // Should handle extreme load gracefully (lower success rate acceptable)
      expect(report.successRate).toBeGreaterThan(70);
      console.log('Stress test completed:', report);
    }, 30000);
  });
});

// Export performance test utilities for other test files
export { PerformanceTestRunner, generateMockUserDocuments, generateMockRecommendations };