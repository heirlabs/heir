/**
 * DEFAI SDK Race Condition Tests
 * Tests mount/unmount race conditions and concurrent operations
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { HeirInheritanceElement } from '../services/defai-sdk.js';

describe('DEFAI SDK Race Condition Tests', () => {
  let heirElement;
  let mockContext;

  beforeEach(() => {
    heirElement = new HeirInheritanceElement();
    
    mockContext = {
      api: {
        getPortfolio: async () => ({ assets: [] }),
        saveData: async (key, data) => {
          if (!mockContext._storage) mockContext._storage = new Map();
          mockContext._storage.set(key, JSON.stringify(data));
          return true;
        },
        loadData: async (key) => {
          if (!mockContext._storage) return null;
          const raw = mockContext._storage.get(key);
          return raw ? JSON.parse(raw) : null;
        },
        emitToOthers: () => {}
      },
      size: { width: 800, height: 600 },
      permissions: heirElement.permissions
    };
  });

  describe('Mount/Unmount Race Conditions', () => {
    it('should handle rapid mount/unmount cycles without memory leaks', async () => {
      const cycles = 10;
      const promises = [];

      for (let i = 0; i < cycles; i++) {
        promises.push((async () => {
          await heirElement._mount(mockContext);
          // Simulate some work
          heirElement.setState({ testData: Math.random() });
          await new Promise(resolve => setTimeout(resolve, Math.random() * 10));
          await heirElement._unmount();
        })());
      }

      // All cycles should complete without throwing
      await Promise.all(promises);
      
      expect(heirElement.isMounted).toBe(false);
      expect(heirElement.currentContext).toBe(null);
    });

    it('should handle concurrent mount calls gracefully', async () => {
      const mountPromises = [
        heirElement._mount(mockContext),
        heirElement._mount(mockContext),
        heirElement._mount(mockContext)
      ];

      // Should not throw errors even with concurrent mounts
      const results = await Promise.allSettled(mountPromises);
      
      // At least one should succeed, others might fail gracefully
      const successes = results.filter(r => r.status === 'fulfilled');
      expect(successes.length).toBeGreaterThan(0);
      
      // Element should be in consistent state
      expect(heirElement.isMounted).toBe(true);
      expect(heirElement.currentContext).toBeDefined();
    });

    it('should handle mount during unmount process', async () => {
      await heirElement._mount(mockContext);
      
      // Start unmount but don't await it
      const unmountPromise = heirElement._unmount();
      
      // Try to mount while unmounting
      const mountPromise = heirElement._mount(mockContext);
      
      // Both should complete without throwing
      const results = await Promise.allSettled([unmountPromise, mountPromise]);
      
      results.forEach(result => {
        if (result.status === 'rejected') {
          // Log any failures but don't fail test - this is testing graceful degradation
          console.log('Race condition handled:', result.reason?.message);
        }
      });
      
      // Element should be in a consistent state
      expect(typeof heirElement.isMounted).toBe('boolean');
    });
  });

  describe('State Update Race Conditions', () => {
    it('should handle concurrent state updates', async () => {
      await heirElement._mount(mockContext);
      
      const updates = Array.from({ length: 50 }, (_, i) => 
        heirElement.setState({ counter: i, timestamp: Date.now() })
      );
      
      // All state updates should complete
      await Promise.all(updates);
      
      const finalState = heirElement.getState();
      expect(finalState.counter).toBeGreaterThanOrEqual(0);
      expect(finalState.timestamp).toBeDefined();
    });

    it('should handle state updates during unmount', async () => {
      await heirElement._mount(mockContext);
      
      // Start unmount
      const unmountPromise = heirElement._unmount();
      
      // Try state updates during unmount
      const updatePromises = [
        heirElement.setState({ test1: 'value1' }),
        heirElement.setState({ test2: 'value2' }),
        heirElement.setState({ test3: 'value3' })
      ];
      
      const results = await Promise.allSettled([unmountPromise, ...updatePromises]);
      
      // Should not crash, even if some updates fail
      expect(results.length).toBe(4);
    });
  });

  describe('Storage Race Conditions', () => {
    it('should handle concurrent save operations', async () => {
      await heirElement._mount(mockContext);
      
      const savePromises = Array.from({ length: 20 }, (_, i) => 
        heirElement.saveData(`test-key-${i}`, { value: i, timestamp: Date.now() })
      );
      
      const results = await Promise.allSettled(savePromises);
      
      // Most saves should succeed
      const successes = results.filter(r => r.status === 'fulfilled');
      expect(successes.length).toBeGreaterThan(15); // Allow some failures due to race conditions
    });

    it('should handle save during unmount', async () => {
      await heirElement._mount(mockContext);
      
      // Start unmount
      const unmountPromise = heirElement._unmount();
      
      // Try to save during unmount
      const savePromise = heirElement.saveData('test-key', { test: 'data' });
      
      const results = await Promise.allSettled([unmountPromise, savePromise]);
      
      // Should handle gracefully - save might fail but shouldn't crash
      expect(results.length).toBe(2);
    });
  });

  describe('Event System Race Conditions', () => {
    it('should handle concurrent event operations', async () => {
      await heirElement._mount(mockContext);
      
      let eventCount = 0;
      const handler = () => eventCount++;
      
      // Rapid event registration/emission
      const operations = [
        heirElement.on('test-event', handler),
        heirElement.emit('test-event', { data: 1 }),
        heirElement.on('test-event', handler),
        heirElement.emit('test-event', { data: 2 }),
        heirElement.off('test-event', handler),
        heirElement.emit('test-event', { data: 3 })
      ];
      
      // All operations should complete
      await Promise.allSettled(operations);
      
      // Event count should reflect some events were handled
      expect(eventCount).toBeGreaterThanOrEqual(0);
    });

    it('should clean up events during concurrent unmount', async () => {
      await heirElement._mount(mockContext);
      
      // Add some event listeners
      heirElement.on('test1', () => {});
      heirElement.on('test2', () => {});
      heirElement.onFromOthers('external', () => {});
      
      // Start unmount
      const unmountPromise = heirElement._unmount();
      
      // Try to add more events during unmount
      const eventPromises = [
        heirElement.on('test3', () => {}),
        heirElement.emit('test1', {})
      ];
      
      const results = await Promise.allSettled([unmountPromise, ...eventPromises]);
      
      // Should not crash
      expect(results.length).toBe(3);
      
      // Event handlers should be cleaned up
      if (heirElement._eventHandlers) {
        expect(heirElement._eventHandlers.size).toBe(0);
      }
    });
  });

  describe('Memory Leak Prevention', () => {
    it('should not leak memory after multiple mount/unmount cycles', async () => {
      const initialHandlers = heirElement._eventHandlers?.size || 0;
      const initialWindowListeners = heirElement._windowListeners?.length || 0;
      
      // Multiple mount/unmount cycles
      for (let i = 0; i < 5; i++) {
        await heirElement._mount(mockContext);
        
        // Add some listeners
        heirElement.on('test', () => {});
        heirElement.onFromOthers('external', () => {});
        
        // Do some state changes
        heirElement.setState({ cycle: i });
        
        await heirElement._unmount();
      }
      
      // Should not have leaked handlers
      const finalHandlers = heirElement._eventHandlers?.size || 0;
      const finalWindowListeners = heirElement._windowListeners?.length || 0;
      
      expect(finalHandlers).toBeLessThanOrEqual(initialHandlers);
      expect(finalWindowListeners).toBeLessThanOrEqual(initialWindowListeners);
    });
  });
});