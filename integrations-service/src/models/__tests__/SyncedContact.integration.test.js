/**
 * REAL MongoDB Integration Tests for SyncedContact
 * These tests require a real MongoDB instance and verify actual functionality
 */

import mongoose from 'mongoose';
import SyncedContact from '../SyncedContact.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

describe('SyncedContact Model - Real MongoDB Integration', () => {
  let mongoServer;
  let mongoUri;

  beforeAll(async () => {
    // Start in-memory MongoDB instance
    mongoServer = await MongoMemoryServer.create();
    mongoUri = mongoServer.getUri();
    
    // Connect to the in-memory database
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    // Clean up
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Clear all data before each test
    await SyncedContact.deleteMany({});
  });

  describe('Schema Validation', () => {
    it('should create contact with valid data', async () => {
      const validContact = {
        source: 'salesforce',
        sourceId: 'sf_001',
        userId: new mongoose.Types.ObjectId(),
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        phone: '555-0123',
        company: 'ACME Corp'
      };

      const contact = await SyncedContact.create(validContact);
      
      expect(contact._id).toBeDefined();
      expect(contact.firstName).toBe('John');
      expect(contact.lastName).toBe('Doe');
      expect(contact.source).toBe('salesforce');
      expect(contact.syncStatus).toBe('synced'); // Default value
      expect(contact.lastSyncedAt).toBeInstanceOf(Date);
    });

    it('should reject contact with invalid source', async () => {
      const invalidContact = {
        source: 'invalid_source',
        sourceId: 'sf_001',
        userId: new mongoose.Types.ObjectId(),
        firstName: 'John',
        lastName: 'Doe'
      };

      await expect(SyncedContact.create(invalidContact)).rejects.toThrow();
    });

    it('should reject contact without required fields', async () => {
      const incompleteContact = {
        source: 'salesforce',
        // Missing sourceId, userId, firstName, lastName
        email: 'john@example.com'
      };

      await expect(SyncedContact.create(incompleteContact)).rejects.toThrow();
    });

    it('should enforce unique compound index', async () => {
      const userId = new mongoose.Types.ObjectId();
      const baseContact = {
        source: 'salesforce',
        sourceId: 'sf_001',
        userId,
        firstName: 'John',
        lastName: 'Doe'
      };

      // First contact should succeed
      await SyncedContact.create(baseContact);

      // Duplicate should fail
      await expect(SyncedContact.create(baseContact)).rejects.toThrow();
    });
  });

  describe('Instance Methods', () => {
    let contact;

    beforeEach(async () => {
      contact = await SyncedContact.create({
        source: 'salesforce',
        sourceId: 'sf_001',
        userId: new mongoose.Types.ObjectId(),
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com'
      });
    });

    it('should get full name correctly', () => {
      expect(contact.getFullName()).toBe('John Doe');
    });

    it('should handle empty names gracefully', async () => {
      const emptyContact = await SyncedContact.create({
        source: 'salesforce',
        sourceId: 'sf_002',
        userId: new mongoose.Types.ObjectId(),
        firstName: '',
        lastName: ''
      });

      expect(emptyContact.getFullName()).toBe('');
    });

    it('should track local modifications correctly', () => {
      expect(contact.hasLocalModifications()).toBe(false);

      contact.markAsModified('email', 'newemail@example.com');

      expect(contact.hasLocalModifications()).toBe(true);
      expect(contact.syncStatus).toBe('modified');
      expect(contact.localModifications.get('email')).toBe('newemail@example.com');
    });

    it('should resolve conflicts with remote strategy', async () => {
      // Mark as modified locally
      contact.markAsModified('email', 'local@example.com');
      await contact.save();

      // Resolve with remote data
      const remoteData = {
        email: 'remote@example.com',
        phone: '555-9999'
      };

      await contact.resolveConflicts('remote', remoteData);

      expect(contact.email).toBe('remote@example.com');
      expect(contact.phone).toBe('555-9999');
      expect(contact.syncStatus).toBe('synced');
      expect(contact.conflictResolution).toBe('remote');
      expect(contact.hasLocalModifications()).toBe(false);
    });

    it('should resolve conflicts with merge strategy', async () => {
      // Mark as modified locally
      contact.markAsModified('phone', '555-LOCAL');
      await contact.save();

      // Resolve with merge (local phone should win, remote email should be applied)
      const remoteData = {
        email: 'remote@example.com',
        phone: '555-REMOTE'
      };

      await contact.resolveConflicts('merge', remoteData);

      expect(contact.email).toBe('remote@example.com');
      expect(contact.phone).toBe('555-LOCAL'); // Local modification preserved
      expect(contact.syncStatus).toBe('synced');
      expect(contact.conflictResolution).toBe('merged');
    });
  });

  describe('Static Methods - findOrCreateFromExternal', () => {
    const userId = new mongoose.Types.ObjectId();

    it('should create new contact when none exists', async () => {
      const externalData = {
        sourceId: 'sf_new_001',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@example.com',
        sourceCreatedAt: new Date('2023-01-01'),
        sourceUpdatedAt: new Date('2023-01-01')
      };

      const result = await SyncedContact.findOrCreateFromExternal(
        externalData,
        userId,
        'salesforce'
      );

      expect(result.action).toBe('created');
      expect(result.contact.firstName).toBe('Jane');
      expect(result.contact.source).toBe('salesforce');
      expect(result.contact.userId.toString()).toBe(userId.toString());

      // Verify it was actually saved to database
      const saved = await SyncedContact.findById(result.contact._id);
      expect(saved).toBeTruthy();
      expect(saved.firstName).toBe('Jane');
    });

    it('should update existing contact when remote data is newer', async () => {
      // Create initial contact
      const initial = await SyncedContact.create({
        source: 'salesforce',
        sourceId: 'sf_update_001',
        userId,
        firstName: 'John',
        lastName: 'Doe',
        email: 'old@example.com',
        sourceUpdatedAt: new Date('2023-01-01')
      });

      // Update with newer remote data
      const externalData = {
        sourceId: 'sf_update_001',
        firstName: 'John',
        lastName: 'Doe',
        email: 'new@example.com',
        sourceUpdatedAt: new Date('2023-02-01') // Newer
      };

      const result = await SyncedContact.findOrCreateFromExternal(
        externalData,
        userId,
        'salesforce'
      );

      expect(result.action).toBe('updated');
      expect(result.contact.email).toBe('new@example.com');
      expect(result.contact._id.toString()).toBe(initial._id.toString());

      // Verify database was actually updated
      const updated = await SyncedContact.findById(initial._id);
      expect(updated.email).toBe('new@example.com');
    });

    it('should detect conflicts when local modifications exist', async () => {
      // Create contact with local modifications
      const existing = await SyncedContact.create({
        source: 'salesforce',
        sourceId: 'sf_conflict_001',
        userId,
        firstName: 'John',
        lastName: 'Doe',
        email: 'original@example.com',
        sourceUpdatedAt: new Date('2023-01-01')
      });

      existing.markAsModified('email', 'local@example.com');
      await existing.save();

      // Try to update with newer remote data
      const externalData = {
        sourceId: 'sf_conflict_001',
        firstName: 'John',
        lastName: 'Doe',
        email: 'remote@example.com',
        sourceUpdatedAt: new Date('2023-02-01') // Newer
      };

      const result = await SyncedContact.findOrCreateFromExternal(
        externalData,
        userId,
        'salesforce'
      );

      expect(result.action).toBe('conflict');
      expect(result.contact.syncStatus).toBe('conflict');
      expect(result.contact.syncError).toContain('Remote data has changed');

      // Verify conflict was saved to database
      const conflicted = await SyncedContact.findById(existing._id);
      expect(conflicted.syncStatus).toBe('conflict');
    });

    it('should return unchanged when no updates needed', async () => {
      // Create contact
      const existing = await SyncedContact.create({
        source: 'salesforce',
        sourceId: 'sf_unchanged_001',
        userId,
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        sourceUpdatedAt: new Date('2023-01-01')
      });

      // Try to update with same data
      const externalData = {
        sourceId: 'sf_unchanged_001',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        sourceUpdatedAt: new Date('2023-01-01') // Same date
      };

      const result = await SyncedContact.findOrCreateFromExternal(
        externalData,
        userId,
        'salesforce'
      );

      expect(result.action).toBe('unchanged');
      expect(result.contact._id.toString()).toBe(existing._id.toString());
    });
  });

  describe('Static Methods - bulkSync', () => {
    const userId = new mongoose.Types.ObjectId();

    it('should perform bulk operations correctly', async () => {
      // Create existing contact that will be updated
      await SyncedContact.create({
        source: 'salesforce',
        sourceId: 'bulk_existing',
        userId,
        firstName: 'Existing',
        lastName: 'User',
        email: 'old@example.com',
        sourceUpdatedAt: new Date('2023-01-01')
      });

      // Bulk sync data
      const externalContacts = [
        {
          sourceId: 'bulk_existing',
          firstName: 'Existing',
          lastName: 'User',
          email: 'updated@example.com', // Updated
          sourceUpdatedAt: new Date('2023-02-01')
        },
        {
          sourceId: 'bulk_new_1',
          firstName: 'New',
          lastName: 'User1',
          email: 'new1@example.com',
          sourceUpdatedAt: new Date('2023-01-01')
        },
        {
          sourceId: 'bulk_new_2',
          firstName: 'New',
          lastName: 'User2',
          email: 'new2@example.com',
          sourceUpdatedAt: new Date('2023-01-01')
        }
      ];

      const results = await SyncedContact.bulkSync(externalContacts, userId, 'salesforce');

      expect(results.created).toBe(2);
      expect(results.updated).toBe(1);
      expect(results.unchanged).toBe(0);
      expect(results.conflicts).toBe(0);
      expect(results.errors).toBe(0);

      // Verify database state
      const totalContacts = await SyncedContact.countDocuments({ userId });
      expect(totalContacts).toBe(3);

      const updatedContact = await SyncedContact.findOne({ sourceId: 'bulk_existing' });
      expect(updatedContact.email).toBe('updated@example.com');
    });

    it('should handle conflicts in bulk operations', async () => {
      // Create contact with local modifications
      const conflictContact = await SyncedContact.create({
        source: 'salesforce',
        sourceId: 'bulk_conflict',
        userId,
        firstName: 'Conflict',
        lastName: 'User',
        email: 'original@example.com',
        sourceUpdatedAt: new Date('2023-01-01')
      });

      conflictContact.markAsModified('email', 'local@example.com');
      await conflictContact.save();

      // Bulk sync with conflicting data
      const externalContacts = [
        {
          sourceId: 'bulk_conflict',
          firstName: 'Conflict',
          lastName: 'User',
          email: 'remote@example.com',
          sourceUpdatedAt: new Date('2023-02-01') // Newer
        }
      ];

      const results = await SyncedContact.bulkSync(externalContacts, userId, 'salesforce');

      expect(results.created).toBe(0);
      expect(results.updated).toBe(0);
      expect(results.unchanged).toBe(0);
      expect(results.conflicts).toBe(1);

      // Verify conflict state
      const conflicted = await SyncedContact.findOne({ sourceId: 'bulk_conflict' });
      expect(conflicted.syncStatus).toBe('conflict');
    });
  });

  describe('Search and Query Methods', () => {
    const userId = new mongoose.Types.ObjectId();

    beforeEach(async () => {
      // Create test data
      await SyncedContact.create([
        {
          source: 'salesforce',
          sourceId: 'search_1',
          userId,
          firstName: 'John',
          lastName: 'Developer',
          email: 'john.dev@tech.com',
          company: 'Tech Corp',
          category: 'client',
          tags: ['developer', 'tech']
        },
        {
          source: 'salesforce',
          sourceId: 'search_2',
          userId,
          firstName: 'Jane',
          lastName: 'Manager',
          email: 'jane.mgr@business.com',
          company: 'Business Inc',
          category: 'prospect',
          tags: ['manager', 'business']
        },
        {
          source: 'salesforce',
          sourceId: 'search_3',
          userId,
          firstName: 'Bob',
          lastName: 'Smith',
          email: 'bob@tech.com',
          company: 'Tech Corp',
          category: 'client',
          tags: ['developer']
        }
      ]);

      // Wait for text index to be built
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should search contacts by text', async () => {
      const results = await SyncedContact.searchContacts(userId, 'Developer');
      
      expect(results).toHaveLength(2);
      expect(results.map(c => c.lastName)).toEqual(
        expect.arrayContaining(['Developer', 'Smith'])
      );
    });

    it('should filter search by category', async () => {
      const results = await SyncedContact.searchContacts(userId, 'Tech', { category: 'client' });
      
      expect(results).toHaveLength(2);
      expect(results.every(c => c.category === 'client')).toBe(true);
    });

    it('should filter search by tags', async () => {
      const results = await SyncedContact.searchContacts(userId, '', { tags: ['manager'] });
      
      expect(results).toHaveLength(1);
      expect(results[0].firstName).toBe('Jane');
    });

    it('should get conflicted contacts', async () => {
      // Mark one contact as conflicted
      await SyncedContact.findOneAndUpdate(
        { sourceId: 'search_1' },
        { syncStatus: 'conflict' }
      );

      const conflicted = await SyncedContact.getConflictedContacts(userId);
      
      expect(conflicted).toHaveLength(1);
      expect(conflicted[0].firstName).toBe('John');
    });
  });

  describe('Data Types and Edge Cases', () => {
    const userId = new mongoose.Types.ObjectId();

    it('should handle metadata Map correctly', async () => {
      const contact = await SyncedContact.create({
        source: 'salesforce',
        sourceId: 'metadata_test',
        userId,
        firstName: 'Meta',
        lastName: 'Test',
        metadata: new Map([
          ['customField1', 'value1'],
          ['customField2', { nested: 'object' }],
          ['customField3', 123]
        ])
      });

      // Retrieve and verify
      const saved = await SyncedContact.findById(contact._id);
      expect(saved.metadata.get('customField1')).toBe('value1');
      expect(saved.metadata.get('customField2')).toEqual({ nested: 'object' });
      expect(saved.metadata.get('customField3')).toBe(123);
    });

    it('should handle notes array correctly', async () => {
      const contact = await SyncedContact.create({
        source: 'salesforce',
        sourceId: 'notes_test',
        userId,
        firstName: 'Notes',
        lastName: 'Test',
        notes: [
          { content: 'First note', createdAt: new Date(), author: 'System' },
          { content: 'Second note', createdAt: new Date(), author: 'User' }
        ]
      });

      const saved = await SyncedContact.findById(contact._id);
      expect(saved.notes).toHaveLength(2);
      expect(saved.notes[0].content).toBe('First note');
      expect(saved.notes[1].author).toBe('User');
    });

    it('should handle beneficiary relationships correctly', async () => {
      const contact = await SyncedContact.create({
        source: 'manual',
        sourceId: 'beneficiary_test',
        userId,
        firstName: 'Beneficiary',
        lastName: 'Test',
        isBeneficiary: true,
        beneficiaryOf: [
          { contractId: 'contract_1', percentage: 50, relationship: 'spouse' },
          { contractId: 'contract_2', percentage: 25, relationship: 'child' }
        ]
      });

      const saved = await SyncedContact.findById(contact._id);
      expect(saved.isBeneficiary).toBe(true);
      expect(saved.beneficiaryOf).toHaveLength(2);
      expect(saved.beneficiaryOf[0].percentage).toBe(50);
      expect(saved.beneficiaryOf[1].relationship).toBe('child');
    });

    it('should handle estate planning data correctly', async () => {
      const contact = await SyncedContact.create({
        source: 'manual',
        sourceId: 'estate_test',
        userId,
        firstName: 'Estate',
        lastName: 'Test',
        estatePlanning: {
          hasWill: true,
          hasTrust: false,
          hasLifeInsurance: true,
          lastReviewed: new Date('2023-01-01'),
          nextReview: new Date('2024-01-01')
        }
      });

      const saved = await SyncedContact.findById(contact._id);
      expect(saved.estatePlanning.hasWill).toBe(true);
      expect(saved.estatePlanning.hasTrust).toBe(false);
      expect(saved.estatePlanning.lastReviewed).toEqual(new Date('2023-01-01'));
    });
  });

  describe('Performance and Scalability', () => {
    const userId = new mongoose.Types.ObjectId();

    it('should handle large bulk operations efficiently', async () => {
      // Create 1000 contacts for bulk sync
      const contacts = Array.from({ length: 1000 }, (_, i) => ({
        sourceId: `bulk_perf_${i}`,
        firstName: `First${i}`,
        lastName: `Last${i}`,
        email: `user${i}@example.com`,
        sourceUpdatedAt: new Date()
      }));

      const startTime = Date.now();
      const results = await SyncedContact.bulkSync(contacts, userId, 'salesforce');
      const duration = Date.now() - startTime;

      expect(results.created).toBe(1000);
      expect(duration).toBeLessThan(5000); // Should complete in under 5 seconds

      // Verify all were created
      const count = await SyncedContact.countDocuments({ userId });
      expect(count).toBe(1000);
    });

    it('should query large datasets efficiently', async () => {
      // Create test data (smaller set for CI)
      const contacts = Array.from({ length: 100 }, (_, i) => ({
        source: 'salesforce',
        sourceId: `query_perf_${i}`,
        userId,
        firstName: i % 2 === 0 ? 'John' : 'Jane',
        lastName: `User${i}`,
        email: `user${i}@example.com`,
        company: i % 3 === 0 ? 'Tech Corp' : 'Business Inc'
      }));

      await SyncedContact.create(contacts);

      const startTime = Date.now();
      const results = await SyncedContact.find({ userId, firstName: 'John' }).limit(10);
      const duration = Date.now() - startTime;

      expect(results.length).toBeGreaterThan(0);
      expect(duration).toBeLessThan(100); // Should be very fast due to indexing
    });
  });
});