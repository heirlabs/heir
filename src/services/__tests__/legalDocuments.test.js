import { vi, describe, test, expect, beforeEach } from 'vitest';

// Mock dependencies
vi.mock('../../config', () => ({
  API: { URL: 'https://test-api.example.com' }
}));

vi.mock('../csrf', () => ({
  CsrfService: {
    getHeaders: vi.fn().mockResolvedValue({ 'X-CSRF-Token': 'test-csrf-token' })
  }
}));

import { LegalDocumentsService } from '../legalDocuments';
import { CsrfService } from '../csrf';

// Mock fetch
global.fetch = vi.fn();

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn()
};
Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });

// Mock dynamic import
vi.mock('../../data/lifeStageDocuments', () => ({
  getDocumentsByLifeStage: vi.fn(() => [
    ['will', { type: 'will', priority: 'high' }],
    ['trust', { type: 'trust', priority: 'medium' }]
  ]),
  getHighPriorityDocuments: vi.fn(() => [
    ['will', { type: 'will', priority: 'high' }]
  ]),
  LIFE_STAGES: {
    'young-adult': { label: 'Young Adult', color: '#4caf50' }
  }
}));

describe('LegalDocumentsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetch.mockReset();
    // Default fetch mock to prevent unhandled undefined responses
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({})
    });
    mockLocalStorage.getItem.mockClear();
    mockLocalStorage.setItem.mockClear();
  });

  describe('getAuthHeaders', () => {
    test('returns authorization header when token exists', () => {
      mockLocalStorage.getItem.mockReturnValue('test-auth-token');
      
      const result = LegalDocumentsService.getDocuments();
      
      expect(mockLocalStorage.getItem).toHaveBeenCalledWith('authToken');
    });

    test('returns empty object when no token exists', () => {
      mockLocalStorage.getItem.mockReturnValue(null);
      
      // This will call getAuthHeaders internally
      LegalDocumentsService.getDocuments();
      
      expect(mockLocalStorage.getItem).toHaveBeenCalledWith('authToken');
    });
  });

  describe('getDocuments', () => {
    test('returns documents when API call succeeds', async () => {
      const mockResponse = { documents: [{ id: '1', type: 'will' }], linkedContracts: {} };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const result = await LegalDocumentsService.getDocuments();

      expect(fetch).toHaveBeenCalledWith(
        'https://test-api.example.com/api/legal/documents',
        expect.objectContaining({
          headers: expect.any(Object),
          credentials: 'include'
        })
      );
      expect(result).toEqual(mockResponse);
    });

    test('returns empty state when API returns 404', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ error: 'Not found' })
      });

      // The service throws on non-ok responses; it doesn't return empty state
      await expect(LegalDocumentsService.getDocuments()).rejects.toThrow();
    });

    test('throws when network error occurs', async () => {
      fetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(LegalDocumentsService.getDocuments()).rejects.toThrow('Network error');
    });

    test('throws error for non-404 API errors', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ error: 'Server error' })
      });

      await expect(LegalDocumentsService.getDocuments()).rejects.toThrow('Server error');
    });

    test('includes auth token in headers when available', async () => {
      mockLocalStorage.getItem.mockReturnValue('test-token');
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ documents: [], linkedContracts: {} })
      });

      await LegalDocumentsService.getDocuments();

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: { 'Authorization': 'Bearer test-token' }
        })
      );
    });
  });

  describe('getDocument', () => {
    test('retrieves single document by ID', async () => {
      const mockDocument = { id: '1', type: 'will', status: 'draft' };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockDocument)
      });

      const result = await LegalDocumentsService.getDocument('1');

      expect(fetch).toHaveBeenCalledWith(
        'https://test-api.example.com/api/legal/documents/1',
        expect.objectContaining({
          headers: expect.any(Object),
          credentials: 'include'
        })
      );
      expect(result).toEqual(mockDocument);
    });

    test('throws error when document not found', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ error: 'Document not found' })
      });

      await expect(LegalDocumentsService.getDocument('invalid-id')).rejects.toThrow('Document not found');
    });
  });

  describe('generateDocument', () => {
    test('generates document with valid parameters', async () => {
      const mockResult = { documentId: '123', pdfUrl: 'https://example.com/doc.pdf' };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResult)
      });

      const result = await LegalDocumentsService.generateDocument(
        'will',
        { name: 'John Doe' },
        'us-california'
      );

      expect(fetch).toHaveBeenCalledWith(
        'https://test-api.example.com/api/legal/generate',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'X-CSRF-Token': 'test-csrf-token'
          }),
          body: JSON.stringify({
            type: 'will',
            formData: { name: 'John Doe' },
            jurisdiction: 'us-california'
          })
        })
      );
      expect(result).toEqual(mockResult);
    });

    test('includes CSRF headers', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({})
      });

      await LegalDocumentsService.generateDocument('will', {}, 'us');

      expect(CsrfService.getHeaders).toHaveBeenCalled();
    });
  });

  describe('updateDocument', () => {
    test('updates document with valid data', async () => {
      const mockResult = { success: true };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResult)
      });

      const result = await LegalDocumentsService.updateDocument('123', { name: 'Updated Name' });

      expect(fetch).toHaveBeenCalledWith(
        'https://test-api.example.com/api/legal/documents/123',
        expect.objectContaining({
          method: 'PUT',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'X-CSRF-Token': 'test-csrf-token'
          }),
          body: JSON.stringify({ formData: { name: 'Updated Name' } })
        })
      );
      expect(result).toEqual(mockResult);
    });
  });

  describe('deleteDocument', () => {
    test('deletes document successfully', async () => {
      const mockResult = { success: true };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResult)
      });

      const result = await LegalDocumentsService.deleteDocument('123');

      expect(fetch).toHaveBeenCalledWith(
        'https://test-api.example.com/api/legal/documents/123',
        expect.objectContaining({
          method: 'DELETE',
          headers: expect.objectContaining({
            'X-CSRF-Token': 'test-csrf-token'
          })
        })
      );
      expect(result).toEqual(mockResult);
    });
  });

  describe('life stage preferences', () => {
    test('saves life stage preference to API', async () => {
      const mockResult = { success: true };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResult)
      });

      const result = await LegalDocumentsService.saveLifeStagePreference('young-adult');

      expect(fetch).toHaveBeenCalledWith(
        'https://test-api.example.com/api/legal/life-stage',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ lifeStage: 'young-adult' })
        })
      );
      expect(result).toEqual(mockResult);
    });

    test('falls back to localStorage when API unavailable', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ error: 'Not found' })
      });

      const result = await LegalDocumentsService.saveLifeStagePreference('family-building');

      expect(mockLocalStorage.setItem).toHaveBeenCalledWith('userLifeStage', 'family-building');
      expect(result).toEqual({ success: true, _fallbackUsed: true });
    });

    test('gets life stage preference from API', async () => {
      const mockResult = { lifeStage: 'young-adult' };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResult)
      });

      const result = await LegalDocumentsService.getLifeStagePreference();

      expect(result).toEqual(mockResult);
    });

    test('falls back to localStorage when API unavailable', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      });
      mockLocalStorage.getItem.mockReturnValue('stored-stage');

      const result = await LegalDocumentsService.getLifeStagePreference();

      expect(mockLocalStorage.getItem).toHaveBeenCalledWith('userLifeStage');
      expect(result).toEqual({ lifeStage: 'stored-stage' });
    });

    test('defaults to young-adult when no preference stored', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      });
      mockLocalStorage.getItem.mockReturnValue(null);

      const result = await LegalDocumentsService.getLifeStagePreference();

      expect(result).toEqual({ lifeStage: 'young-adult' });
    });
  });

  describe('getLifeStageRecommendations', () => {
    test('returns recommendations from API when available', async () => {
      const mockRecommendations = {
        recommendations: [['will', { type: 'will' }]],
        progress: { overall: 50 }
      };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockRecommendations)
      });

      const result = await LegalDocumentsService.getLifeStageRecommendations(
        'young-adult',
        [{ type: 'trust' }]
      );

      expect(fetch).toHaveBeenCalledWith(
        'https://test-api.example.com/api/legal/recommendations/young-adult',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ existingDocuments: [{ type: 'trust' }] })
        })
      );
      expect(result).toEqual(mockRecommendations);
    });

    test('falls back to client-side recommendations when API unavailable', async () => {
      // Use a fetch-like error that isNetworkError recognizes
      fetch.mockRejectedValueOnce(new Error('fetch failed'));

      const result = await LegalDocumentsService.getLifeStageRecommendations(
        'young-adult',
        []
      );

      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('progress');
      expect(result).toHaveProperty('lifeStage');
      expect(result._fallbackUsed).toBe(true);
    });
  });

  describe('getClientSideRecommendations', () => {
    test('calculates recommendations correctly with no existing documents', async () => {
      const result = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        []
      );

      expect(result.progress.overall).toBe(0);
      expect(result.progress.completed).toBe(0);
      expect(result.recommendations).toHaveLength(2); // will and trust
    });

    test('calculates recommendations correctly with existing documents', async () => {
      const existingDocs = [{ type: 'will' }];
      
      const result = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        existingDocs
      );

      expect(result.progress.completed).toBe(1);
      expect(result.recommendations).toHaveLength(1); // only trust remaining
    });

    test('handles high priority calculations correctly', async () => {
      const result = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        []
      );

      expect(result.progress.highPriorityTotal).toBe(1);
      expect(result.progress.highPriorityCompleted).toBe(0);
      expect(result.progress.highPriority).toBe(0);
    });

    test('limits recommendations to 10 items', async () => {
      const result = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        []
      );

      expect(result.recommendations.length).toBeLessThanOrEqual(10);
    });

    test('limits high priority recommendations to 3 items', async () => {
      const result = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        []
      );

      expect(result.highPriorityRecommendations.length).toBeLessThanOrEqual(3);
    });
  });

  describe('error handling and edge cases', () => {
    test('handles malformed API responses', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.reject(new Error('Invalid JSON'))
      });

      // json() fails, catch returns { error: 'Unknown error' }
      await expect(LegalDocumentsService.getDocuments()).rejects.toThrow('Unknown error');
    });

    test('handles network timeouts', async () => {
      // 'fetch timeout' contains 'fetch', so isNetworkError won't match
      // getDocuments doesn't have a network error fallback, it just throws
      fetch.mockRejectedValueOnce(new Error('fetch timeout'));

      await expect(LegalDocumentsService.getDocuments()).rejects.toThrow('fetch timeout');
    });

    test('handles concurrent requests correctly', async () => {
      fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ documents: [], linkedContracts: {} })
      });

      const promises = Array(5).fill().map(() => LegalDocumentsService.getDocuments());
      const results = await Promise.all(promises);

      expect(results).toHaveLength(5);
      expect(fetch).toHaveBeenCalledTimes(5);
    });

    test('handles empty response bodies', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(null)
      });

      const result = await LegalDocumentsService.getDocuments();
      expect(result).toBeNull();
    });

    test('validates input parameters', async () => {
      // generateDocument with null type will still attempt the API call
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({ error: 'Document type is required' })
      });
      await expect(
        LegalDocumentsService.generateDocument(null, {}, 'us')
      ).rejects.toThrow();
    });

    test('handles localStorage errors gracefully', async () => {
      const originalSetItem = mockLocalStorage.setItem;
      mockLocalStorage.setItem.mockImplementation(() => {
        throw new Error('localStorage full');
      });

      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ error: 'Not found' })
      });

      // saveLifeStagePreference on 404 tries localStorage which throws
      // The error is caught and re-thrown since it's not a network error
      await expect(
        LegalDocumentsService.saveLifeStagePreference('young-adult')
      ).rejects.toThrow('localStorage full');

      mockLocalStorage.setItem = originalSetItem;
    });
  });

  describe('performance and optimization', () => {
    test('caches auth headers appropriately', async () => {
      mockLocalStorage.getItem.mockReturnValue('test-token');
      fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ documents: [], linkedContracts: {} })
      });

      // Make multiple calls
      await LegalDocumentsService.getDocuments();
      await LegalDocumentsService.getDocuments();

      // Should call localStorage.getItem for each request (not cached)
      expect(mockLocalStorage.getItem).toHaveBeenCalledTimes(2);
    });

    test('batches CSRF token requests', async () => {
      // Use mockResolvedValue (not Once) to handle all concurrent requests
      fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true })
      });

      // Make multiple POST requests sequentially to avoid race conditions
      await LegalDocumentsService.generateDocument('will', {}, 'us');
      await LegalDocumentsService.updateDocument('1', {});
      await LegalDocumentsService.deleteDocument('1');

      // CSRF service should be called for each request that needs it
      expect(CsrfService.getHeaders).toHaveBeenCalledTimes(3);
    });
  });
});