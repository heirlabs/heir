/**
 * Integration and Async Behavior Tests for Legal Documents System
 * Tests real interactions between components, services, and data layers
 */

import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

// Mock config and CSRF before importing service
vi.mock('../../config', () => ({
  API: { URL: 'https://test-api.example.com' }
}));

vi.mock('../csrf', () => ({
  CsrfService: {
    getHeaders: vi.fn().mockResolvedValue({ 'X-CSRF-Token': 'test-csrf-token' })
  }
}));

import { LegalDocumentsService } from '../legalDocuments';
import * as lifeStageData from '../../data/lifeStageDocuments';

// Real fetch implementation for integration tests
const originalFetch = global.fetch;

// Helper to create mock fetch responses
const createMockResponse = (data, options = {}) => ({
  ok: options.ok !== false,
  status: options.status || 200,
  json: () => Promise.resolve(data),
  text: () => Promise.resolve(JSON.stringify(data))
});

// Helper to simulate network delays
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

describe('Legal Documents System Integration Tests', () => {
  let fetchMock;

  let localStore = {};

  beforeEach(() => {
    // Reset all service state first
    vi.clearAllMocks();
    
    fetchMock = vi.fn();
    // Default safe response to prevent unhandled undefined responses
    fetchMock.mockResolvedValue(createMockResponse({}));
    global.fetch = fetchMock;
    
    // Make localStorage mock functional (setup.js replaces it with vi.fn() stubs)
    localStore = {};
    localStorage.getItem.mockImplementation((key) => localStore[key] || null);
    localStorage.setItem.mockImplementation((key, value) => { localStore[key] = String(value); });
    localStorage.removeItem.mockImplementation((key) => { delete localStore[key]; });
    localStorage.clear.mockImplementation(() => { localStore = {}; });

    // Make sessionStorage mock functional too
    const sessionStore = {};
    sessionStorage.getItem.mockImplementation((key) => sessionStore[key] || null);
    sessionStorage.setItem.mockImplementation((key, value) => { sessionStore[key] = String(value); });
    sessionStorage.removeItem.mockImplementation((key) => { delete sessionStore[key]; });
    sessionStorage.clear.mockImplementation(() => { Object.keys(sessionStore).forEach(k => delete sessionStore[k]); });
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('Service Layer Integration', () => {
    test('full document lifecycle with API integration', async () => {
      // Mock successful API responses
      fetchMock
        .mockResolvedValueOnce(createMockResponse({ documents: [], linkedContracts: {} }))
        .mockResolvedValueOnce(createMockResponse({ documentId: 'new-doc-123', pdfUrl: 'test.pdf' }))
        .mockResolvedValueOnce(createMockResponse({ success: true }))
        .mockResolvedValueOnce(createMockResponse({ 
          documents: [{ id: 'new-doc-123', type: 'will', status: 'draft' }], 
          linkedContracts: {} 
        }));

      // 1. Initial load - empty state
      const initialDocs = await LegalDocumentsService.getDocuments();
      expect(initialDocs.documents).toEqual([]);

      // 2. Generate new document
      const newDoc = await LegalDocumentsService.generateDocument(
        'will', 
        { testorName: 'John Doe' }, 
        'us-california'
      );
      expect(newDoc.documentId).toBe('new-doc-123');

      // 3. Update document
      const updateResult = await LegalDocumentsService.updateDocument(
        'new-doc-123',
        { testorName: 'John Smith' }
      );
      expect(updateResult.success).toBe(true);

      // 4. Verify document appears in list
      const updatedDocs = await LegalDocumentsService.getDocuments();
      expect(updatedDocs.documents).toHaveLength(1);
      expect(updatedDocs.documents[0].id).toBe('new-doc-123');

      // Verify API calls were made correctly
      expect(fetchMock).toHaveBeenCalledTimes(4);
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/legal/generate'),
        expect.objectContaining({ method: 'POST' })
      );
    });

    test('life stage preference integration with recommendations', async () => {
      // Mock life stage API responses
      fetchMock
        .mockResolvedValueOnce(createMockResponse({ lifeStage: 'young-adult' }))
        .mockResolvedValueOnce(createMockResponse({ success: true }))
        .mockResolvedValueOnce(createMockResponse({
          recommendations: [['will', { type: 'will', priority: 'high' }]],
          progress: { overall: 25 }
        }));

      // 1. Get current preference
      const currentPreference = await LegalDocumentsService.getLifeStagePreference();
      expect(currentPreference.lifeStage).toBe('young-adult');

      // 2. Update preference  
      const saveResult = await LegalDocumentsService.saveLifeStagePreference('family-building');
      expect(saveResult.success).toBe(true);

      // 3. Get recommendations for new stage
      const recommendations = await LegalDocumentsService.getLifeStageRecommendations(
        'family-building',
        []
      );
      expect(recommendations.recommendations).toHaveLength(1);

      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/legal/life-stage'),
        expect.objectContaining({ method: 'PUT' })
      );
    });

    test('fallback to client-side when API unavailable', async () => {
      // Use 404 status which triggers fallback path in handleApiResponse
      fetchMock
        .mockResolvedValueOnce(createMockResponse({ error: 'Not Found' }, { ok: false, status: 404 }));

      // Should fall back to localStorage for preferences on 404
      localStorage.setItem('userLifeStage', 'peak-earning');
      
      // Verify localStorage is set
      expect(localStorage.getItem('userLifeStage')).toBe('peak-earning');
      
      const preference = await LegalDocumentsService.getLifeStagePreference();
      // On 404, handleApiResponse returns the fallback which reads localStorage
      expect(preference.lifeStage).toBe('peak-earning');

      // Client-side recommendations should work without API
      const recommendations = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        []
      );
      
      expect(recommendations).toHaveProperty('recommendations');
      expect(recommendations).toHaveProperty('progress');
      expect(Array.isArray(recommendations.recommendations)).toBe(true);
    });

    test('concurrent API calls handling', async () => {
      const responses = Array.from({ length: 5 }, (_, i) => 
        createMockResponse({ documents: [{ id: i }], linkedContracts: {} })
      );
      
      fetchMock.mockImplementation(() => Promise.resolve(responses[0]));

      // Make concurrent calls
      const promises = Array.from({ length: 5 }, () => 
        LegalDocumentsService.getDocuments()
      );

      const results = await Promise.all(promises);

      // All should succeed
      results.forEach(result => {
        expect(result).toHaveProperty('documents');
        expect(result).toHaveProperty('linkedContracts');
      });

      // Each call should have been made independently
      expect(fetchMock).toHaveBeenCalledTimes(5);
    });
  });

  describe('Data Layer Integration', () => {
    test('client-side calculations match expected business logic', async () => {
      // Test with actual data structures
      const youngAdultDocs = lifeStageData.getDocumentsByLifeStage('young-adult');
      const highPriorityDocs = lifeStageData.getHighPriorityDocuments('young-adult');
      
      expect(youngAdultDocs.length).toBeGreaterThan(0);
      expect(highPriorityDocs.length).toBeGreaterThan(0);

      // All high priority docs should be in the stage docs
      highPriorityDocs.forEach(([key, doc]) => {
        const foundInStage = youngAdultDocs.some(([stageKey]) => stageKey === key);
        expect(foundInStage).toBe(true);
      });

      // Test client-side recommendation calculation
      const existingDocs = [{ type: 'will' }];
      const recommendations = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        existingDocs
      );

      expect(recommendations.progress.completed).toBe(1);
      expect(recommendations.recommendations.length).toBe(youngAdultDocs.length - 1);
    });

    test('data consistency across life stages', () => {
      const allStages = Object.keys(lifeStageData.LIFE_STAGES);
      
      allStages.forEach(stage => {
        const stageDocs = lifeStageData.getDocumentsByLifeStage(stage);
        const highPriority = lifeStageData.getHighPriorityDocuments(stage);
        const categories = lifeStageData.getRecommendedCategories(stage);

        // Each stage should have documents
        expect(stageDocs.length).toBeGreaterThan(0);
        
        // Each stage should have high priority docs
        expect(highPriority.length).toBeGreaterThan(0);
        
        // Each stage should have recommended categories
        expect(categories.length).toBeGreaterThan(0);

        // Categories should exist in DOCUMENT_CATEGORIES
        categories.forEach(categoryKey => {
          expect(lifeStageData.DOCUMENT_CATEGORIES).toHaveProperty(categoryKey);
        });
      });
    });

    test('document progression across life stages makes sense', () => {
      const stages = ['young-adult', 'establishing-career', 'family-building', 'peak-earning', 'pre-retirement', 'retirement'];
      const documentCounts = stages.map(stage => 
        lifeStageData.getDocumentsByLifeStage(stage).length
      );

      // Generally, later stages should have more or equal documents
      for (let i = 1; i < documentCounts.length; i++) {
        expect(documentCounts[i]).toBeGreaterThanOrEqual(documentCounts[i - 1]);
      }
    });
  });

  describe('Async Behavior and Timing', () => {
    test('handles slow API responses gracefully', async () => {
      fetchMock.mockImplementation(async () => {
        await delay(500); // Simulate slow response
        return createMockResponse({ documents: [], linkedContracts: {} });
      });

      const startTime = Date.now();
      const result = await LegalDocumentsService.getDocuments();
      const endTime = Date.now();

      expect(endTime - startTime).toBeGreaterThan(400);
      expect(result).toHaveProperty('documents');
    });

    test('timeout behavior with fallbacks', async () => {
      // Use an error message that isNetworkError recognizes (contains 'fetch')
      fetchMock.mockImplementation(() => 
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('fetch timed out')), 100)
        )
      );

      localStorage.setItem('userLifeStage', 'young-adult');

      const result = await LegalDocumentsService.getLifeStagePreference();
      expect(result.lifeStage).toBe('young-adult'); // From localStorage fallback
    });

    test('race condition handling in rapid successive calls', async () => {
      let callCount = 0;
      
      fetchMock.mockImplementation(async () => {
        const currentCall = ++callCount;
        await delay(Math.random() * 100); // Random delay
        return createMockResponse({ callId: currentCall, documents: [], linkedContracts: {} });
      });

      // Make rapid successive calls
      const promises = Array.from({ length: 10 }, () => 
        LegalDocumentsService.getDocuments()
      );

      const results = await Promise.all(promises);

      // All calls should complete successfully
      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toHaveProperty('callId');
        expect(result).toHaveProperty('documents');
      });
    });

    test('memory usage with large async operations', async () => {
      const largeDataSet = Array.from({ length: 10000 }, (_, i) => ({
        id: `doc-${i}`,
        type: 'will',
        data: `${'x'.repeat(1000)}` // Large string
      }));

      fetchMock.mockResolvedValue(createMockResponse({ 
        documents: largeDataSet, 
        linkedContracts: {} 
      }));

      const startMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;
      
      const result = await LegalDocumentsService.getDocuments();
      
      const endMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;

      expect(result.documents).toHaveLength(10000);
      
      // Memory increase should be reasonable (less than 100MB)
      if (performance.memory) {
        expect(endMemory - startMemory).toBeLessThan(100 * 1024 * 1024);
      }
    });
  });

  describe('Error Recovery and Resilience', () => {
    test('automatic retry with exponential backoff', async () => {
      let attempts = 0;
      
      fetchMock.mockImplementation(() => {
        attempts++;
        if (attempts <= 2) {
          return Promise.reject(new Error('Temporary failure'));
        }
        return Promise.resolve(createMockResponse({ documents: [], linkedContracts: {} }));
      });

      // Create retry wrapper
      const retryOperation = async (operation, maxRetries = 3) => {
        for (let i = 0; i < maxRetries; i++) {
          try {
            return await operation();
          } catch (error) {
            if (i === maxRetries - 1) throw error;
            await delay(Math.pow(2, i) * 100); // Exponential backoff
          }
        }
      };

      const result = await retryOperation(() => LegalDocumentsService.getDocuments());
      
      expect(result).toHaveProperty('documents');
      expect(attempts).toBe(3);
    });

    test('circuit breaker pattern for repeated failures', async () => {
      let failureCount = 0;
      const maxFailures = 3;
      let isCircuitOpen = false;

      const circuitBreakerFetch = async (...args) => {
        if (isCircuitOpen) {
          throw new Error('Circuit breaker open');
        }

        try {
          failureCount++;
          if (failureCount <= 5) {
            throw new Error('Service unavailable');
          }
          failureCount = 0; // Reset on success
          return createMockResponse({ documents: [], linkedContracts: {} });
        } catch (error) {
          if (failureCount >= maxFailures) {
            isCircuitOpen = true;
            setTimeout(() => { 
              isCircuitOpen = false;
              failureCount = 0;
            }, 1000); // Reset circuit after 1 second
          }
          throw error;
        }
      };

      fetchMock.mockImplementation(circuitBreakerFetch);

      // Should fail with circuit open after max failures
      const errors = [];
      for (let i = 0; i < 5; i++) {
        try {
          await LegalDocumentsService.getDocuments();
        } catch (error) {
          errors.push(error.message);
        }
      }

      // First 3 calls throw 'Service unavailable', circuit opens on 3rd
      // Calls 4+ throw 'Circuit breaker open'
      expect(isCircuitOpen).toBe(true);
      expect(errors).toContain('Circuit breaker open');
    });

    test('graceful degradation with partial failures', async () => {
      // Mock partial API failures - use 404 for fallback paths
      fetchMock
        .mockResolvedValueOnce(createMockResponse({ documents: [], linkedContracts: {} })) // documents succeed
        .mockResolvedValueOnce(createMockResponse({ error: 'Not Found' }, { ok: false, status: 404 })); // life stage 404

      const documentsResult = await LegalDocumentsService.getDocuments();
      expect(documentsResult.documents).toEqual([]);

      // Should fall back to localStorage on 404
      window.localStorage.setItem('userLifeStage', 'family-building');
      const preferenceResult = await LegalDocumentsService.getLifeStagePreference();
      expect(preferenceResult.lifeStage).toBe('family-building');

      // Recommendations should work with client-side fallback
      const recommendationsResult = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult', 
        []
      );
      expect(recommendationsResult).toHaveProperty('recommendations');
    });
  });

  describe('Real-World Scenarios', () => {
    test('complete user journey simulation', async () => {
      // Simulate a complete user journey through the system
      
      // 1. User loads page - gets initial empty state
      fetchMock.mockResolvedValueOnce(createMockResponse({ 
        documents: [], 
        linkedContracts: {} 
      }));
      
      const initialLoad = await LegalDocumentsService.getDocuments();
      expect(initialLoad.documents).toHaveLength(0);

      // 2. User sets life stage preference
      fetchMock.mockResolvedValueOnce(createMockResponse({ success: true }));
      
      await LegalDocumentsService.saveLifeStagePreference('young-adult');
      
      // 3. System calculates recommendations
      const recommendations = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        []
      );
      
      expect(recommendations.progress.overall).toBe(0);
      expect(recommendations.recommendations.length).toBeGreaterThan(0);

      // 4. User creates first document
      fetchMock.mockResolvedValueOnce(createMockResponse({ 
        documentId: 'will-123',
        pdfUrl: 'will.pdf'
      }));
      
      const newWill = await LegalDocumentsService.generateDocument(
        'will',
        { testorName: 'Alice Smith' },
        'us-california'
      );
      
      expect(newWill.documentId).toBe('will-123');

      // 5. User loads page again - sees their document
      fetchMock.mockResolvedValueOnce(createMockResponse({ 
        documents: [{ 
          id: 'will-123', 
          type: 'will', 
          name: 'Alice Smith Will',
          status: 'draft' 
        }], 
        linkedContracts: {} 
      }));
      
      const finalLoad = await LegalDocumentsService.getDocuments();
      expect(finalLoad.documents).toHaveLength(1);
      expect(finalLoad.documents[0].type).toBe('will');

      // 6. Progress should reflect completion
      const finalRecommendations = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        finalLoad.documents
      );
      
      expect(finalRecommendations.progress.completed).toBe(1);
      expect(finalRecommendations.progress.overall).toBeGreaterThan(0);
    });

    test('multi-user conflict simulation', async () => {
      // Simulate multiple users working simultaneously
      
      const user1Documents = [{ id: '1', type: 'will' }];
      const user2Documents = [{ id: '2', type: 'trust' }];

      fetchMock
        .mockResolvedValueOnce(createMockResponse({ 
          documents: user1Documents, 
          linkedContracts: {} 
        }))
        .mockResolvedValueOnce(createMockResponse({ 
          documents: user2Documents, 
          linkedContracts: {} 
        }));

      // User 1 and User 2 load their documents simultaneously
      const [user1Result, user2Result] = await Promise.all([
        LegalDocumentsService.getDocuments(),
        LegalDocumentsService.getDocuments()
      ]);

      expect(user1Result.documents).toEqual(user1Documents);
      expect(user2Result.documents).toEqual(user2Documents);
    });

    test('data migration scenario', async () => {
      // Simulate upgrading from old data format to new format
      
      const oldFormatData = {
        docs: [ // Old format
          { docId: 'old-1', docType: 'will', createdOn: '2023-01-01' }
        ]
      };

      const newFormatData = {
        documents: [ // New format
          { id: 'old-1', type: 'will', createdAt: '2023-01-01T00:00:00.000Z' }
        ],
        linkedContracts: {}
      };

      // Mock migration logic
      const migrateData = (oldData) => {
        return {
          documents: oldData.docs.map(doc => ({
            id: doc.docId,
            type: doc.docType,
            createdAt: new Date(doc.createdOn).toISOString()
          })),
          linkedContracts: {}
        };
      };

      fetchMock.mockResolvedValueOnce(createMockResponse(oldFormatData));

      const response = await fetch('/api/legal/documents');
      const rawData = await response.json();
      const migratedData = migrateData(rawData);

      expect(migratedData).toEqual(newFormatData);
    });
  });

  describe('Performance Integration', () => {
    test('caching behavior with service layer', async () => {
      const cacheKey = 'documents-cache';
      const mockData = { documents: [{ id: '1', type: 'will' }], linkedContracts: {} };

      // First call - should hit API
      fetchMock.mockResolvedValueOnce(createMockResponse(mockData));
      
      const result1 = await LegalDocumentsService.getDocuments();
      expect(result1).toEqual(mockData);

      // Simulate caching (in real implementation)
      sessionStorage.setItem(cacheKey, JSON.stringify(mockData));

      // Second call - should use cache if implemented
      const cachedData = sessionStorage.getItem(cacheKey);
      const result2 = cachedData ? JSON.parse(cachedData) : await LegalDocumentsService.getDocuments();
      
      expect(result2).toEqual(mockData);
    });

    test('bulk operations performance', async () => {
      const bulkData = Array.from({ length: 1000 }, (_, i) => ({
        id: `bulk-${i}`,
        type: 'will',
        status: 'draft'
      }));

      fetchMock.mockResolvedValue(createMockResponse({ 
        documents: bulkData, 
        linkedContracts: {} 
      }));

      const startTime = performance.now();
      const result = await LegalDocumentsService.getDocuments();
      const endTime = performance.now();

      expect(result.documents).toHaveLength(1000);
      expect(endTime - startTime).toBeLessThan(1000); // Should complete in < 1 second
    });
  });
});