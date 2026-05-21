import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import SalesforceConnector from '../SalesforceConnector.js';
import SyncedContact from '../../../models/SyncedContact.js';

// Mock dependencies
vi.mock('../../../models/SyncedContact.js', () => ({
  default: {
    bulkSync: vi.fn(),
    updateMany: vi.fn(),
    findOneAndUpdate: vi.fn()
  }
}));

vi.mock('../../BaseConnector.js', () => ({
  default: class BaseConnector {
    constructor(provider) {
      this.provider = provider;
      this.logger = {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn()
      };
    }
    
    async apiRequest({ method, url, credential }) {
      // Mock implementation
      return { records: [], totalSize: 0, done: true };
    }
  }
}));

describe('SalesforceConnector', () => {
  let connector;
  let mockCredential;
  let mockConnection;
  let mockSyncRun;

  beforeEach(() => {
    // Mock environment variables
    process.env.SALESFORCE_CLIENT_ID = 'test_client_id';
    process.env.SALESFORCE_CLIENT_SECRET = 'test_client_secret';

    connector = new SalesforceConnector();
    
    mockCredential = {
      providerData: {
        instanceUrl: 'https://test.salesforce.com',
        access_token: 'test_token',
        refresh_token: 'test_refresh_token'
      }
    };
    
    mockConnection = {
      userId: 'user123',
      config: {
        instanceUrl: 'https://test.salesforce.com'
      },
      recordSyncResult: vi.fn()
    };
    
    mockSyncRun = {
      updateProgress: vi.fn(),
      recordApiCall: vi.fn(),
      addEntityResults: vi.fn(),
      complete: vi.fn(),
      summary: {}
    };

    // Clear all mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Configuration', () => {
    it('should initialize with correct provider name and API version', () => {
      expect(connector.provider).toBe('salesforce');
      expect(connector.apiVersion).toBe('v59.0');
    });

    it('should check availability based on environment variables', () => {
      expect(connector.isAvailable()).toBe(true);
      
      delete process.env.SALESFORCE_CLIENT_ID;
      expect(connector.isAvailable()).toBe(false);
      
      process.env.SALESFORCE_CLIENT_ID = 'test_client_id';
      delete process.env.SALESFORCE_CLIENT_SECRET;
      expect(connector.isAvailable()).toBe(false);
    });

    it('should return supported features', () => {
      const features = connector.getSupportedFeatures();
      expect(features).toEqual(['contacts', 'accounts', 'notes', 'tasks', 'opportunities']);
    });

    it('should get client credentials', () => {
      expect(connector.getClientId()).toBe('test_client_id');
      expect(connector.getClientSecret()).toBe('test_client_secret');
    });
  });

  describe('Token Normalization', () => {
    it('should normalize Salesforce token response', () => {
      const tokenResponse = {
        access_token: 'abc123',
        refresh_token: 'refresh123',
        instance_url: 'https://test.salesforce.com',
        id: 'https://login.salesforce.com/id/00D000000000000EAA/005000000000000AAA',
        scope: 'api refresh_token',
        issued_at: '1609459200000',
        signature: 'signature123'
      };

      const normalized = connector.normalizeTokenResponse(tokenResponse);

      expect(normalized).toEqual({
        access_token: 'abc123',
        refresh_token: 'refresh123',
        expires_in: 7200,
        token_type: 'Bearer',
        scope: 'api refresh_token',
        instance_url: 'https://test.salesforce.com',
        id: 'https://login.salesforce.com/id/00D000000000000EAA/005000000000000AAA',
        metadata: {
          issued_at: '1609459200000',
          signature: 'signature123'
        }
      });
    });

    it('should handle minimal token response', () => {
      const tokenResponse = {
        access_token: 'abc123'
      };

      const normalized = connector.normalizeTokenResponse(tokenResponse);

      expect(normalized).toEqual({
        access_token: 'abc123',
        refresh_token: undefined,
        expires_in: 7200,
        token_type: 'Bearer',
        scope: undefined,
        instance_url: undefined,
        id: undefined,
        metadata: {
          issued_at: undefined,
          signature: undefined
        }
      });
    });
  });

  describe('API URL Building', () => {
    it('should build correct API URLs', () => {
      const instanceUrl = 'https://test.salesforce.com';
      const path = '/query';
      
      const url = connector.buildApiUrl(instanceUrl, path);
      expect(url).toBe('https://test.salesforce.com/services/data/v59.0/query');
    });

    it('should handle paths with leading slash', () => {
      const url = connector.buildApiUrl('https://test.salesforce.com', '/sobjects/Contact');
      expect(url).toBe('https://test.salesforce.com/services/data/v59.0/sobjects/Contact');
    });
  });

  describe('Entity Fetching', () => {
    beforeEach(() => {
      // Mock apiRequest to return sample data
      connector.apiRequest = vi.fn().mockResolvedValue({
        records: [
          {
            Id: 'contact123',
            FirstName: 'John',
            LastName: 'Doe',
            Email: 'john@example.com',
            Phone: '555-0123',
            Account: { Name: 'ACME Corp' },
            CreatedDate: '2023-01-01T00:00:00Z',
            LastModifiedDate: '2023-01-01T00:00:00Z'
          }
        ],
        totalSize: 1,
        done: true
      });
    });

    it('should fetch contacts with correct SOQL query', async () => {
      const result = await connector.fetchEntity({
        entity: 'contacts',
        connection: mockConnection,
        credential: mockCredential,
        page: 1,
        limit: 200
      });

      expect(connector.apiRequest).toHaveBeenCalledWith({
        method: 'GET',
        url: expect.stringContaining('query?q='),
        credential: mockCredential
      });

      expect(result.records).toHaveLength(1);
      expect(result.records[0].firstName).toBe('John');
      expect(result.records[0].lastName).toBe('Doe');
      expect(result.total).toBe(1);
      expect(result.hasMore).toBe(false);
    });

    it('should handle search query in contacts', async () => {
      await connector.fetchEntity({
        entity: 'contacts',
        connection: mockConnection,
        credential: mockCredential,
        page: 1,
        limit: 200,
        query: 'John'
      });

      const callArgs = connector.apiRequest.mock.calls[0][0];
      expect(callArgs.url).toContain('WHERE');
      expect(decodeURIComponent(callArgs.url)).toContain("Name LIKE '%John%'");
    });

    it('should fetch accounts', async () => {
      const result = await connector.fetchAccounts({
        instanceUrl: 'https://test.salesforce.com',
        credential: mockCredential,
        page: 1,
        limit: 200
      });

      expect(connector.apiRequest).toHaveBeenCalled();
      expect(result.records).toBeDefined();
      expect(result.total).toBe(1);
    });

    it('should fetch notes', async () => {
      const result = await connector.fetchNotes({
        instanceUrl: 'https://test.salesforce.com',
        credential: mockCredential,
        page: 1,
        limit: 200
      });

      expect(connector.apiRequest).toHaveBeenCalled();
      expect(result.records).toBeDefined();
    });

    it('should fetch tasks', async () => {
      const result = await connector.fetchTasks({
        instanceUrl: 'https://test.salesforce.com',
        credential: mockCredential,
        page: 1,
        limit: 200
      });

      expect(connector.apiRequest).toHaveBeenCalled();
      expect(result.records).toBeDefined();
    });

    it('should fetch opportunities', async () => {
      const result = await connector.fetchOpportunities({
        instanceUrl: 'https://test.salesforce.com',
        credential: mockCredential,
        page: 1,
        limit: 200
      });

      expect(connector.apiRequest).toHaveBeenCalled();
      expect(result.records).toBeDefined();
    });

    it('should throw error for unsupported entity', async () => {
      await expect(connector.fetchEntity({
        entity: 'unsupported',
        connection: mockConnection,
        credential: mockCredential,
        page: 1,
        limit: 200
      })).rejects.toThrow("Entity 'unsupported' not supported for Salesforce");
    });

    it('should throw error when instance URL is missing', async () => {
      const invalidCredential = { providerData: {} };
      const invalidConnection = { config: {} };

      await expect(connector.fetchEntity({
        entity: 'contacts',
        connection: invalidConnection,
        credential: invalidCredential,
        page: 1,
        limit: 200
      })).rejects.toThrow('Salesforce instance URL not found');
    });
  });

  describe('Data Mapping', () => {
    it('should map contact data correctly', () => {
      const salesforceContact = {
        Id: 'contact123',
        FirstName: 'John',
        LastName: 'Doe',
        Email: 'john@example.com',
        Phone: '555-0123',
        Title: 'Manager',
        Account: { Name: 'ACME Corp' },
        AccountId: 'account123',
        MailingAddress: {
          street: '123 Main St',
          city: 'Anytown',
          state: 'NY',
          postalCode: '12345',
          country: 'USA'
        },
        Department: 'Sales',
        CreatedDate: '2023-01-01T00:00:00Z',
        LastModifiedDate: '2023-01-02T00:00:00Z'
      };

      const mapped = connector.mapContactToHeir(salesforceContact);

      expect(mapped).toEqual({
        sourceId: 'contact123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        phone: '555-0123',
        title: 'Manager',
        company: 'ACME Corp',
        companyId: 'account123',
        address: {
          street: '123 Main St',
          city: 'Anytown',
          state: 'NY',
          postalCode: '12345',
          country: 'USA'
        },
        metadata: {
          department: 'Sales',
          leadSource: undefined,
          birthdate: undefined,
          description: undefined,
          doNotCall: undefined,
          hasOptedOutOfEmail: undefined,
          ownerId: undefined,
          reportsToId: undefined
        },
        sourceCreatedAt: '2023-01-01T00:00:00Z',
        sourceUpdatedAt: '2023-01-02T00:00:00Z'
      });
    });

    it('should map account data correctly', () => {
      const salesforceAccount = {
        Id: 'account123',
        Name: 'ACME Corp',
        Type: 'Customer',
        Industry: 'Technology',
        Phone: '555-0100',
        Website: 'https://acme.com',
        Description: 'Leading tech company',
        BillingAddress: {
          street: '456 Business Ave',
          city: 'Business City',
          state: 'CA',
          postalCode: '90210',
          country: 'USA'
        },
        CreatedDate: '2023-01-01T00:00:00Z',
        LastModifiedDate: '2023-01-02T00:00:00Z'
      };

      const mapped = connector.mapAccountToHeir(salesforceAccount);

      expect(mapped).toEqual({
        id: 'account123',
        source: 'salesforce',
        sourceId: 'account123',
        name: 'ACME Corp',
        type: 'Customer',
        industry: 'Technology',
        phone: '555-0100',
        website: 'https://acme.com',
        description: 'Leading tech company',
        address: {
          street: '456 Business Ave',
          city: 'Business City',
          state: 'CA',
          postalCode: '90210',
          country: 'USA'
        },
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-02T00:00:00Z'
      });
    });

    it('should handle missing address data', () => {
      const contactWithoutAddress = {
        Id: 'contact123',
        FirstName: 'John',
        LastName: 'Doe',
        Email: 'john@example.com',
        CreatedDate: '2023-01-01T00:00:00Z',
        LastModifiedDate: '2023-01-01T00:00:00Z'
      };

      const mapped = connector.mapContactToHeir(contactWithoutAddress);
      expect(mapped.address).toBeNull();
      expect(mapped.firstName).toBe('John');
    });

    it('should handle empty names', () => {
      const contactWithEmptyName = {
        Id: 'contact123',
        FirstName: null,
        LastName: null,
        Email: 'test@example.com',
        CreatedDate: '2023-01-01T00:00:00Z',
        LastModifiedDate: '2023-01-01T00:00:00Z'
      };

      const mapped = connector.mapContactToHeir(contactWithEmptyName);
      expect(mapped.firstName).toBe('');
      expect(mapped.lastName).toBe('');
    });
  });

  describe('Sync Operations', () => {
    beforeEach(() => {
      connector.fetchEntity = vi.fn().mockResolvedValue({
        records: [
          {
            sourceId: 'contact123',
            firstName: 'John',
            lastName: 'Doe',
            email: 'john@example.com'
          }
        ],
        total: 1,
        hasMore: false
      });

      SyncedContact.bulkSync.mockResolvedValue({
        created: 1,
        updated: 0,
        conflicts: 0,
        errors: 0
      });
    });

    it('should perform successful sync for contacts', async () => {
      await connector.performSync({
        connection: mockConnection,
        credential: mockCredential,
        syncRun: mockSyncRun,
        entities: ['Contact'],
        syncType: 'full'
      });

      expect(connector.fetchEntity).toHaveBeenCalledWith({
        entity: 'Contact',
        connection: mockConnection,
        credential: mockCredential,
        page: 1,
        limit: 200
      });

      expect(SyncedContact.bulkSync).toHaveBeenCalledWith(
        expect.any(Array),
        'user123',
        'salesforce'
      );

      expect(mockSyncRun.complete).toHaveBeenCalledWith('success');
      expect(mockConnection.recordSyncResult).toHaveBeenCalledWith(true, {});
    });

    it('should handle sync errors gracefully', async () => {
      const syncError = new Error('API Error');
      connector.fetchEntity = vi.fn().mockRejectedValue(syncError);

      await expect(connector.performSync({
        connection: mockConnection,
        credential: mockCredential,
        syncRun: mockSyncRun,
        entities: ['Contact'],
        syncType: 'full'
      })).rejects.toThrow('API Error');

      expect(mockSyncRun.complete).toHaveBeenCalledWith('failed', { error: syncError });
      expect(mockConnection.recordSyncResult).toHaveBeenCalledWith(false, {}, 'API Error');
    });

    it('should sync multiple entities', async () => {
      await connector.performSync({
        connection: mockConnection,
        credential: mockCredential,
        syncRun: mockSyncRun,
        entities: ['Contact', 'Account'],
        syncType: 'full'
      });

      expect(connector.fetchEntity).toHaveBeenCalledTimes(2);
      expect(mockSyncRun.addEntityResults).toHaveBeenCalledTimes(2);
    });

    it('should handle accounts sync by updating existing contacts', async () => {
      connector.fetchEntity = vi.fn().mockResolvedValue({
        records: [
          {
            sourceId: 'account123',
            name: 'ACME Corp',
            type: 'Customer',
            industry: 'Technology',
            website: 'https://acme.com'
          }
        ],
        total: 1,
        hasMore: false
      });

      await connector.performSync({
        connection: mockConnection,
        credential: mockCredential,
        syncRun: mockSyncRun,
        entities: ['Account'],
        syncType: 'full'
      });

      expect(SyncedContact.updateMany).toHaveBeenCalledWith(
        {
          userId: 'user123',
          companyId: 'account123',
          source: 'salesforce'
        },
        {
          $set: {
            company: 'ACME Corp',
            'metadata.accountType': 'Customer',
            'metadata.accountIndustry': 'Technology',
            'metadata.accountWebsite': 'https://acme.com'
          }
        }
      );
    });

    it('should handle notes and tasks by adding to contacts', async () => {
      connector.fetchEntity = vi.fn().mockResolvedValue({
        records: [
          {
            parentId: 'contact123',
            content: 'Important note',
            createdAt: '2023-01-01T00:00:00Z'
          }
        ],
        total: 1,
        hasMore: false
      });

      await connector.performSync({
        connection: mockConnection,
        credential: mockCredential,
        syncRun: mockSyncRun,
        entities: ['Note'],
        syncType: 'full'
      });

      expect(SyncedContact.findOneAndUpdate).toHaveBeenCalledWith(
        {
          userId: 'user123',
          sourceId: 'contact123',
          source: 'salesforce'
        },
        {
          $push: {
            notes: {
              content: 'Important note',
              createdAt: '2023-01-01T00:00:00Z',
              author: 'Salesforce Sync'
            }
          }
        }
      );
    });

    it('should handle pagination correctly', async () => {
      connector.fetchEntity = vi.fn()
        .mockResolvedValueOnce({
          records: [{ sourceId: 'contact1' }],
          total: 2,
          hasMore: true
        })
        .mockResolvedValueOnce({
          records: [{ sourceId: 'contact2' }],
          total: 2,
          hasMore: false
        });

      await connector.performSync({
        connection: mockConnection,
        credential: mockCredential,
        syncRun: mockSyncRun,
        entities: ['Contact'],
        syncType: 'full'
      });

      expect(connector.fetchEntity).toHaveBeenCalledTimes(2);
      expect(connector.fetchEntity).toHaveBeenNthCalledWith(1, expect.objectContaining({ page: 1 }));
      expect(connector.fetchEntity).toHaveBeenNthCalledWith(2, expect.objectContaining({ page: 2 }));
    });
  });

  describe('Error Handling', () => {
    it('should handle API request failures', async () => {
      connector.apiRequest = vi.fn().mockRejectedValue(new Error('API Error'));

      await expect(connector.fetchContacts({
        instanceUrl: 'https://test.salesforce.com',
        credential: mockCredential,
        page: 1,
        limit: 200
      })).rejects.toThrow('API Error');
    });

    it('should handle missing instance URL in sync', async () => {
      const invalidConnection = { config: {}, userId: 'user123' };
      const invalidCredential = { providerData: {} };

      await expect(connector.performSync({
        connection: invalidConnection,
        credential: invalidCredential,
        syncRun: mockSyncRun,
        entities: ['Contact'],
        syncType: 'full'
      })).rejects.toThrow();
    });
  });

  describe('SOQL Query Generation', () => {
    it('should generate correct SOQL for contacts', async () => {
      connector.apiRequest = vi.fn().mockResolvedValue({ records: [], totalSize: 0, done: true });

      await connector.fetchContacts({
        instanceUrl: 'https://test.salesforce.com',
        credential: mockCredential,
        page: 1,
        limit: 200
      });

      const callArgs = connector.apiRequest.mock.calls[0][0];
      const decodedQuery = decodeURIComponent(callArgs.url);
      
      expect(decodedQuery).toContain('SELECT Id, FirstName, LastName, Email');
      expect(decodedQuery).toContain('FROM Contact');
      expect(decodedQuery).toContain('ORDER BY LastModifiedDate DESC');
      expect(decodedQuery).toContain('LIMIT 200 OFFSET 0');
    });

    it('should handle pagination in SOQL queries', async () => {
      connector.apiRequest = vi.fn().mockResolvedValue({ records: [], totalSize: 0, done: true });

      await connector.fetchContacts({
        instanceUrl: 'https://test.salesforce.com',
        credential: mockCredential,
        page: 3,
        limit: 50
      });

      const callArgs = connector.apiRequest.mock.calls[0][0];
      const decodedQuery = decodeURIComponent(callArgs.url);
      
      expect(decodedQuery).toContain('LIMIT 50 OFFSET 100');
    });

    it('should escape search queries in SOQL', async () => {
      connector.apiRequest = vi.fn().mockResolvedValue({ records: [], totalSize: 0, done: true });

      await connector.fetchContacts({
        instanceUrl: 'https://test.salesforce.com',
        credential: mockCredential,
        page: 1,
        limit: 200,
        query: "O'Reilly"
      });

      const callArgs = connector.apiRequest.mock.calls[0][0];
      const decodedQuery = decodeURIComponent(callArgs.url);
      
      expect(decodedQuery).toContain("LIKE '%O'Reilly%'");
    });
  });
});