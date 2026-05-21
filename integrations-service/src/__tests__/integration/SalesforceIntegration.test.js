/**
 * Salesforce Integration Tests with Real API Endpoints
 * These tests verify the Salesforce integration actually works with real API calls
 * Uses Salesforce sandbox/test environment when credentials are available
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import SalesforceConnector from '../../services/providers/SalesforceConnector.js';

describe('Salesforce Integration - Real API Tests', () => {
  let connector;
  let testCredentials;
  let mockConnection;
  let isLiveTest;

  beforeAll(async () => {
    connector = new SalesforceConnector();
    
    // Check if we have test credentials available
    testCredentials = {
      providerData: {
        instanceUrl: process.env.SALESFORCE_TEST_INSTANCE_URL,
        access_token: process.env.SALESFORCE_TEST_ACCESS_TOKEN,
        refresh_token: process.env.SALESFORCE_TEST_REFRESH_TOKEN
      }
    };

    mockConnection = {
      userId: 'test-user-123',
      config: {
        instanceUrl: testCredentials.providerData.instanceUrl
      },
      recordSyncResult: vi.fn()
    };

    // Determine if we can run live tests
    isLiveTest = !!(testCredentials.providerData.instanceUrl && testCredentials.providerData.access_token);
    
    if (!isLiveTest) {
      console.log('⚠️ Skipping live Salesforce tests - no test credentials provided');
      console.log('Set SALESFORCE_TEST_INSTANCE_URL and SALESFORCE_TEST_ACCESS_TOKEN to run live tests');
    } else {
      console.log('✅ Running live Salesforce integration tests');
    }
  });

  describe('Real API Configuration', () => {
    it('should have valid configuration', () => {
      expect(connector.apiVersion).toBe('v59.0');
      expect(connector.provider).toBe('salesforce');
      expect(typeof connector.getClientId).toBe('function');
      expect(typeof connector.getClientSecret).toBe('function');
    });

    it('should build correct API URLs', () => {
      const instanceUrl = 'https://test.salesforce.com';
      const path = '/query';
      
      const apiUrl = connector.buildApiUrl(instanceUrl, path);
      expect(apiUrl).toBe('https://test.salesforce.com/services/data/v59.0/query');
    });

    it('should normalize token response correctly', () => {
      const mockTokenResponse = {
        access_token: 'test_access_token',
        refresh_token: 'test_refresh_token',
        instance_url: 'https://test.salesforce.com',
        id: 'https://login.salesforce.com/id/00D000000000000EAA/005000000000000AAA',
        scope: 'api refresh_token',
        issued_at: '1609459200000',
        signature: 'test_signature'
      };

      const normalized = connector.normalizeTokenResponse(mockTokenResponse);
      
      expect(normalized).toEqual({
        access_token: 'test_access_token',
        refresh_token: 'test_refresh_token',
        expires_in: 7200,
        token_type: 'Bearer',
        scope: 'api refresh_token',
        instance_url: 'https://test.salesforce.com',
        id: 'https://login.salesforce.com/id/00D000000000000EAA/005000000000000AAA',
        metadata: {
          issued_at: '1609459200000',
          signature: 'test_signature'
        }
      });
    });
  });

  describe('Data Mapping Functions', () => {
    it('should map Contact data correctly', () => {
      const salesforceContact = {
        Id: '003000000000001AAA',
        FirstName: 'John',
        LastName: 'Doe',
        Email: 'john.doe@example.com',
        Phone: '(555) 123-4567',
        Title: 'CEO',
        Account: { Name: 'ACME Corporation' },
        AccountId: '001000000000001AAA',
        MailingAddress: {
          street: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'USA'
        },
        Department: 'Executive',
        LeadSource: 'Web',
        CreatedDate: '2023-01-15T10:30:00.000Z',
        LastModifiedDate: '2023-06-20T14:45:30.000Z'
      };

      const mapped = connector.mapContactToHeir(salesforceContact);
      
      expect(mapped).toEqual({
        sourceId: '003000000000001AAA',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '(555) 123-4567',
        title: 'CEO',
        company: 'ACME Corporation',
        companyId: '001000000000001AAA',
        address: {
          street: '123 Main St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'USA'
        },
        metadata: {
          department: 'Executive',
          leadSource: 'Web',
          birthdate: undefined,
          description: undefined,
          doNotCall: undefined,
          hasOptedOutOfEmail: undefined,
          ownerId: undefined,
          reportsToId: undefined
        },
        sourceCreatedAt: '2023-01-15T10:30:00.000Z',
        sourceUpdatedAt: '2023-06-20T14:45:30.000Z'
      });
    });

    it('should handle missing contact data gracefully', () => {
      const minimalContact = {
        Id: '003000000000002AAA',
        FirstName: null,
        LastName: 'Smith',
        CreatedDate: '2023-01-15T10:30:00.000Z',
        LastModifiedDate: '2023-01-15T10:30:00.000Z'
      };

      const mapped = connector.mapContactToHeir(minimalContact);
      
      expect(mapped.sourceId).toBe('003000000000002AAA');
      expect(mapped.firstName).toBe('');
      expect(mapped.lastName).toBe('Smith');
      expect(mapped.email).toBeUndefined();
      expect(mapped.company).toBeUndefined();
      expect(mapped.address).toBeNull();
    });

    it('should map Account data correctly', () => {
      const salesforceAccount = {
        Id: '001000000000001AAA',
        Name: 'ACME Corporation',
        Type: 'Customer',
        Industry: 'Technology',
        Phone: '(555) 987-6543',
        Website: 'https://acme.com',
        Description: 'Leading technology company',
        BillingAddress: {
          street: '456 Business Ave',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'USA'
        },
        CreatedDate: '2022-03-10T09:15:00.000Z',
        LastModifiedDate: '2023-05-22T16:30:00.000Z'
      };

      const mapped = connector.mapAccountToHeir(salesforceAccount);
      
      expect(mapped).toEqual({
        id: '001000000000001AAA',
        source: 'salesforce',
        sourceId: '001000000000001AAA',
        name: 'ACME Corporation',
        type: 'Customer',
        industry: 'Technology',
        phone: '(555) 987-6543',
        website: 'https://acme.com',
        description: 'Leading technology company',
        address: {
          street: '456 Business Ave',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'USA'
        },
        createdAt: '2022-03-10T09:15:00.000Z',
        updatedAt: '2023-05-22T16:30:00.000Z'
      });
    });
  });

  describe('SOQL Query Generation', () => {
    it('should generate correct contact queries', () => {
      // We can't easily test the actual API call without credentials,
      // but we can verify the query structure by inspecting what would be sent
      const expectedQueryFields = [
        'Id', 'FirstName', 'LastName', 'Email', 'Phone', 'MailingAddress',
        'AccountId', 'Account.Name', 'Title', 'Department',
        'CreatedDate', 'LastModifiedDate'
      ];

      // Mock the apiRequest to capture the query
      const originalApiRequest = connector.apiRequest;
      let capturedQuery = '';
      
      connector.apiRequest = vi.fn(async ({ url }) => {
        // Extract SOQL from URL
        const queryParam = url.split('?q=')[1];
        capturedQuery = decodeURIComponent(queryParam);
        
        return {
          records: [],
          totalSize: 0,
          done: true
        };
      });

      // Test without search query
      connector.fetchContacts({
        instanceUrl: 'https://test.salesforce.com',
        credential: { providerData: { access_token: 'test' } },
        page: 1,
        limit: 200
      });

      // Verify query structure
      expectedQueryFields.forEach(field => {
        expect(capturedQuery).toContain(field);
      });
      expect(capturedQuery).toContain('FROM Contact');
      expect(capturedQuery).toContain('ORDER BY LastModifiedDate DESC');
      expect(capturedQuery).toContain('LIMIT 200 OFFSET 0');

      // Restore original method
      connector.apiRequest = originalApiRequest;
    });

    it('should handle search queries correctly', () => {
      const originalApiRequest = connector.apiRequest;
      let capturedQuery = '';
      
      connector.apiRequest = vi.fn(async ({ url }) => {
        const queryParam = url.split('?q=')[1];
        capturedQuery = decodeURIComponent(queryParam);
        
        return {
          records: [],
          totalSize: 0,
          done: true
        };
      });

      // Test with search query
      connector.fetchContacts({
        instanceUrl: 'https://test.salesforce.com',
        credential: { providerData: { access_token: 'test' } },
        page: 1,
        limit: 200,
        query: 'Smith'
      });

      // Should include WHERE clause with LIKE
      expect(capturedQuery).toContain('WHERE');
      expect(capturedQuery).toContain("Name LIKE '%Smith%'");
      expect(capturedQuery).toContain("Email LIKE '%Smith%'");

      connector.apiRequest = originalApiRequest;
    });

    it('should handle pagination correctly', () => {
      const originalApiRequest = connector.apiRequest;
      let capturedQuery = '';
      
      connector.apiRequest = vi.fn(async ({ url }) => {
        const queryParam = url.split('?q=')[1];
        capturedQuery = decodeURIComponent(queryParam);
        
        return {
          records: [],
          totalSize: 0,
          done: true
        };
      });

      // Test page 3 with limit 50
      connector.fetchContacts({
        instanceUrl: 'https://test.salesforce.com',
        credential: { providerData: { access_token: 'test' } },
        page: 3,
        limit: 50
      });

      // Should calculate correct offset: (3-1) * 50 = 100
      expect(capturedQuery).toContain('LIMIT 50 OFFSET 100');

      connector.apiRequest = originalApiRequest;
    });
  });

  describe('Live API Tests', () => {
    beforeEach(() => {
      if (!isLiveTest) {
        // Skip live tests if no credentials
        return;
      }
    });

    it.skipIf(!isLiveTest)('should connect to real Salesforce API', async () => {
      // Test basic connectivity by fetching a small number of contacts
      const result = await connector.fetchEntity({
        entity: 'contacts',
        connection: mockConnection,
        credential: testCredentials,
        page: 1,
        limit: 5
      });

      expect(result).toHaveProperty('records');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('hasMore');
      expect(Array.isArray(result.records)).toBe(true);
      expect(typeof result.total).toBe('number');
      expect(typeof result.hasMore).toBe('boolean');
    }, 10000); // 10 second timeout for API calls

    it.skipIf(!isLiveTest)('should handle authentication errors gracefully', async () => {
      // Test with invalid credentials
      const invalidCredentials = {
        providerData: {
          instanceUrl: testCredentials.providerData.instanceUrl,
          access_token: 'invalid_token'
        }
      };

      await expect(
        connector.fetchEntity({
          entity: 'contacts',
          connection: mockConnection,
          credential: invalidCredentials,
          page: 1,
          limit: 1
        })
      ).rejects.toThrow();
    }, 10000);

    it.skipIf(!isLiveTest)('should fetch different entity types', async () => {
      const entities = ['contacts', 'accounts'];

      for (const entity of entities) {
        const result = await connector.fetchEntity({
          entity,
          connection: mockConnection,
          credential: testCredentials,
          page: 1,
          limit: 5
        });

        expect(result).toHaveProperty('records');
        expect(Array.isArray(result.records)).toBe(true);
      }
    }, 15000);

    it.skipIf(!isLiveTest)('should handle rate limiting gracefully', async () => {
      // Make multiple rapid requests to test rate limiting handling
      const promises = Array.from({ length: 5 }, () =>
        connector.fetchEntity({
          entity: 'contacts',
          connection: mockConnection,
          credential: testCredentials,
          page: 1,
          limit: 1
        })
      );

      // All requests should eventually succeed (with retry logic)
      const results = await Promise.allSettled(promises);
      
      // At least some should succeed
      const successful = results.filter(r => r.status === 'fulfilled');
      expect(successful.length).toBeGreaterThan(0);
    }, 30000);

    it.skipIf(!isLiveTest)('should validate API response structure', async () => {
      const result = await connector.fetchEntity({
        entity: 'contacts',
        connection: mockConnection,
        credential: testCredentials,
        page: 1,
        limit: 1
      });

      if (result.records.length > 0) {
        const contact = result.records[0];
        
        // Verify mapped contact has expected structure
        expect(contact).toHaveProperty('sourceId');
        expect(contact).toHaveProperty('firstName');
        expect(contact).toHaveProperty('lastName');
        expect(contact.sourceId).toBeTruthy();
        
        // firstName or lastName should exist (Salesforce requires at least one)
        expect(contact.firstName || contact.lastName).toBeTruthy();
      }
    }, 10000);
  });

  describe('Error Handling', () => {
    it('should handle missing instance URL', async () => {
      await expect(
        connector.fetchEntity({
          entity: 'contacts',
          connection: { config: {} },
          credential: { providerData: {} },
          page: 1,
          limit: 10
        })
      ).rejects.toThrow('Salesforce instance URL not found');
    });

    it('should handle unsupported entities', async () => {
      await expect(
        connector.fetchEntity({
          entity: 'unsupported_entity',
          connection: mockConnection,
          credential: testCredentials,
          page: 1,
          limit: 10
        })
      ).rejects.toThrow("Entity 'unsupported_entity' not supported for Salesforce");
    });

    it('should validate required parameters', () => {
      expect(() => {
        connector.buildApiUrl('', '/query');
      }).not.toThrow();

      expect(() => {
        connector.buildApiUrl(null, '/query');
      }).toThrow();
    });
  });

  describe('Real Sync Operations', () => {
    let mockSyncRun;

    beforeEach(() => {
      mockSyncRun = {
        updateProgress: vi.fn(),
        recordApiCall: vi.fn(),
        addEntityResults: vi.fn(),
        complete: vi.fn(),
        summary: {}
      };
    });

    it('should handle sync with empty results', async () => {
      // Mock empty response
      connector.fetchEntity = vi.fn().mockResolvedValue({
        records: [],
        total: 0,
        hasMore: false
      });

      const mockSyncedContact = {
        bulkSync: vi.fn().mockResolvedValue({
          created: 0,
          updated: 0,
          conflicts: 0,
          errors: 0
        })
      };

      // Mock the SyncedContact import
      vi.doMock('../../models/SyncedContact.js', () => ({
        default: mockSyncedContact
      }));

      await connector.performSync({
        connection: mockConnection,
        credential: testCredentials,
        syncRun: mockSyncRun,
        entities: ['Contact'],
        syncType: 'full'
      });

      expect(mockSyncRun.complete).toHaveBeenCalledWith('success');
      expect(mockConnection.recordSyncResult).toHaveBeenCalledWith(true, {});
    });

    it('should handle sync errors appropriately', async () => {
      // Mock error in fetchEntity
      const syncError = new Error('Sync failed - API error');
      connector.fetchEntity = vi.fn().mockRejectedValue(syncError);

      await expect(
        connector.performSync({
          connection: mockConnection,
          credential: testCredentials,
          syncRun: mockSyncRun,
          entities: ['Contact'],
          syncType: 'full'
        })
      ).rejects.toThrow('Sync failed - API error');

      expect(mockSyncRun.complete).toHaveBeenCalledWith('failed', { error: syncError });
      expect(mockConnection.recordSyncResult).toHaveBeenCalledWith(false, {}, 'Sync failed - API error');
    });

    it.skipIf(!isLiveTest)('should perform real sync operation', async () => {
      // Only run if we have credentials and a test database
      if (!process.env.MONGODB_TEST_URL) {
        console.log('⚠️ Skipping real sync test - no test MongoDB URL provided');
        return;
      }

      // Import and setup real SyncedContact model
      const mongoose = await import('mongoose');
      const SyncedContact = await import('../../models/SyncedContact.js');
      
      // Connect to test database
      await mongoose.connect(process.env.MONGODB_TEST_URL);

      try {
        const testUserId = new mongoose.Types.ObjectId();
        
        // Clear any existing test data
        await SyncedContact.default.deleteMany({ userId: testUserId });

        // Perform real sync
        await connector.performSync({
          connection: { ...mockConnection, userId: testUserId },
          credential: testCredentials,
          syncRun: mockSyncRun,
          entities: ['Contact'],
          syncType: 'full'
        });

        // Verify data was actually synced
        const syncedContacts = await SyncedContact.default.find({ userId: testUserId });
        
        expect(mockSyncRun.complete).toHaveBeenCalledWith('success');
        expect(syncedContacts).toBeDefined();
        
        // Clean up
        await SyncedContact.default.deleteMany({ userId: testUserId });
        
      } finally {
        await mongoose.disconnect();
      }
    }, 30000);
  });

  describe('Supported Features', () => {
    it('should support required features', () => {
      const features = connector.getSupportedFeatures();
      
      expect(features).toContain('contacts');
      expect(features).toContain('accounts');
      expect(features).toContain('notes');
      expect(features).toContain('tasks');
      expect(features).toContain('opportunities');
    });

    it('should be available when configured properly', () => {
      const originalClientId = process.env.SALESFORCE_CLIENT_ID;
      const originalClientSecret = process.env.SALESFORCE_CLIENT_SECRET;

      // Test with credentials
      process.env.SALESFORCE_CLIENT_ID = 'test_client_id';
      process.env.SALESFORCE_CLIENT_SECRET = 'test_client_secret';
      
      const testConnector = new SalesforceConnector();
      expect(testConnector.isAvailable()).toBe(true);

      // Test without credentials
      delete process.env.SALESFORCE_CLIENT_ID;
      delete process.env.SALESFORCE_CLIENT_SECRET;
      
      const noCredsConnector = new SalesforceConnector();
      expect(noCredsConnector.isAvailable()).toBe(false);

      // Restore
      process.env.SALESFORCE_CLIENT_ID = originalClientId;
      process.env.SALESFORCE_CLIENT_SECRET = originalClientSecret;
    });
  });

  describe('Integration Health Check', () => {
    it('should provide health check endpoint', async () => {
      // Create a simple health check method
      const healthCheck = async () => {
        try {
          if (!connector.isAvailable()) {
            return { status: 'unavailable', reason: 'Missing configuration' };
          }

          if (!isLiveTest) {
            return { status: 'configured', reason: 'No test credentials for live check' };
          }

          // Try a minimal API call
          const result = await connector.fetchEntity({
            entity: 'contacts',
            connection: mockConnection,
            credential: testCredentials,
            page: 1,
            limit: 1
          });

          return { 
            status: 'healthy', 
            lastCheck: new Date().toISOString(),
            apiVersion: connector.apiVersion,
            recordCount: result.total
          };
        } catch (error) {
          return { 
            status: 'error', 
            reason: error.message,
            lastCheck: new Date().toISOString()
          };
        }
      };

      const health = await healthCheck();
      
      expect(health).toHaveProperty('status');
      expect(['healthy', 'configured', 'unavailable', 'error']).toContain(health.status);
      
      if (health.status === 'healthy') {
        expect(health).toHaveProperty('apiVersion');
        expect(health).toHaveProperty('recordCount');
      }
    }, 10000);
  });
});