/**
 * SyncedContact Model
 * Stores contacts synchronized from external systems
 */

import mongoose from 'mongoose';

const syncedContactSchema = new mongoose.Schema({
  // External system reference
  source: {
    type: String,
    required: true,
    enum: ['salesforce', 'wealthbox', 'redtail', 'plaid', 'manual'],
    index: true
  },
  sourceId: {
    type: String,
    required: true,
    index: true
  },
  
  // Owner reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Contact information
  firstName: {
    type: String,
    required: true
  },
  lastName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    lowercase: true,
    index: true
  },
  phone: String,
  title: String,
  company: String,
  companyId: String,
  
  // Address
  address: {
    street: String,
    city: String,
    state: String,
    postalCode: String,
    country: String
  },
  
  // Financial information
  netWorth: Number,
  income: Number,
  
  // Estate planning status
  estatePlanning: {
    hasWill: Boolean,
    hasTrust: Boolean,
    hasLifeInsurance: Boolean,
    lastReviewed: Date,
    nextReview: Date
  },
  
  // Beneficiary information
  isBeneficiary: {
    type: Boolean,
    default: false
  },
  beneficiaryOf: [{
    contractId: String,
    percentage: Number,
    relationship: String
  }],
  
  // Metadata from source system
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  
  // Sync information
  lastSyncedAt: {
    type: Date,
    default: Date.now
  },
  syncStatus: {
    type: String,
    enum: ['synced', 'modified', 'conflict', 'error'],
    default: 'synced'
  },
  syncError: String,
  
  // Conflict resolution
  localModifications: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  conflictResolution: {
    type: String,
    enum: ['local', 'remote', 'merged', 'pending'],
    default: 'remote'
  },
  
  // Tags and categories
  tags: [String],
  category: {
    type: String,
    enum: ['client', 'prospect', 'family', 'professional', 'other']
  },
  
  // Notes
  notes: [{
    content: String,
    createdAt: Date,
    author: String
  }],
  
  // External dates
  sourceCreatedAt: Date,
  sourceUpdatedAt: Date
}, {
  timestamps: true
});

// Compound unique index to prevent duplicates
syncedContactSchema.index({ source: 1, sourceId: 1, userId: 1 }, { unique: true });

// Full text search index
syncedContactSchema.index({ 
  firstName: 'text', 
  lastName: 'text', 
  email: 'text', 
  company: 'text' 
});

// Methods
syncedContactSchema.methods = {
  /**
   * Get full name
   */
  getFullName() {
    return `${this.firstName} ${this.lastName}`.trim();
  },
  
  /**
   * Check if contact has been locally modified
   */
  hasLocalModifications() {
    return this.localModifications && this.localModifications.size > 0;
  },
  
  /**
   * Mark as locally modified
   */
  markAsModified(field, value) {
    if (!this.localModifications) {
      this.localModifications = new Map();
    }
    this.localModifications.set(field, value);
    this.syncStatus = 'modified';
  },
  
  /**
   * Resolve conflicts
   */
  async resolveConflicts(strategy = 'remote', remoteData = null) {
    if (strategy === 'local') {
      // Keep local modifications
      this.conflictResolution = 'local';
      this.syncStatus = 'synced';
    } else if (strategy === 'remote' && remoteData) {
      // Overwrite with remote data
      Object.assign(this, remoteData);
      this.localModifications = new Map();
      this.conflictResolution = 'remote';
      this.syncStatus = 'synced';
    } else if (strategy === 'merge' && remoteData) {
      // Merge remote and local
      const merged = { ...remoteData };
      if (this.localModifications) {
        for (const [field, value] of this.localModifications) {
          merged[field] = value;
        }
      }
      Object.assign(this, merged);
      this.conflictResolution = 'merged';
      this.syncStatus = 'synced';
    }
    
    this.lastSyncedAt = new Date();
    await this.save();
  }
};

// Statics
syncedContactSchema.statics = {
  /**
   * Find or create from external data
   */
  async findOrCreateFromExternal(externalData, userId, source) {
    const existing = await this.findOne({
      source,
      sourceId: externalData.sourceId,
      userId
    });
    
    if (existing) {
      // Check for conflicts
      const hasChanges = existing.sourceUpdatedAt && 
                        new Date(externalData.sourceUpdatedAt) > existing.sourceUpdatedAt;
      
      if (hasChanges) {
        if (existing.hasLocalModifications()) {
          // Conflict detected
          existing.syncStatus = 'conflict';
          existing.syncError = 'Remote data has changed while local modifications exist';
          await existing.save();
          return { contact: existing, action: 'conflict' };
        } else {
          // Update with remote data
          Object.assign(existing, externalData);
          existing.lastSyncedAt = new Date();
          existing.syncStatus = 'synced';
          await existing.save();
          return { contact: existing, action: 'updated' };
        }
      }
      
      return { contact: existing, action: 'unchanged' };
    }
    
    // Create new contact
    const newContact = await this.create({
      ...externalData,
      userId,
      source,
      lastSyncedAt: new Date(),
      syncStatus: 'synced'
    });
    
    return { contact: newContact, action: 'created' };
  },
  
  /**
   * Bulk sync from external data
   */
  async bulkSync(externalContacts, userId, source) {
    const results = {
      created: 0,
      updated: 0,
      unchanged: 0,
      conflicts: 0,
      errors: 0
    };
    
    const operations = [];
    
    for (const externalData of externalContacts) {
      const filter = {
        source,
        sourceId: externalData.sourceId,
        userId
      };
      
      const existing = await this.findOne(filter);
      
      if (existing) {
        const hasChanges = existing.sourceUpdatedAt && 
                          new Date(externalData.sourceUpdatedAt) > existing.sourceUpdatedAt;
        
        if (hasChanges) {
          if (existing.hasLocalModifications()) {
            // Mark as conflict
            operations.push({
              updateOne: {
                filter,
                update: {
                  syncStatus: 'conflict',
                  syncError: 'Remote data has changed while local modifications exist'
                }
              }
            });
            results.conflicts++;
          } else {
            // Update with remote data
            operations.push({
              updateOne: {
                filter,
                update: {
                  ...externalData,
                  lastSyncedAt: new Date(),
                  syncStatus: 'synced'
                }
              }
            });
            results.updated++;
          }
        } else {
          results.unchanged++;
        }
      } else {
        // Create new
        operations.push({
          insertOne: {
            document: {
              ...externalData,
              userId,
              source,
              lastSyncedAt: new Date(),
              syncStatus: 'synced'
            }
          }
        });
        results.created++;
      }
    }
    
    if (operations.length > 0) {
      await this.bulkWrite(operations, { ordered: false });
    }
    
    return results;
  },
  
  /**
   * Get contacts with conflicts
   */
  async getConflictedContacts(userId) {
    return this.find({
      userId,
      syncStatus: 'conflict'
    }).sort({ lastSyncedAt: -1 });
  },
  
  /**
   * Search contacts
   */
  async searchContacts(userId, query, filters = {}) {
    const searchCriteria = {
      userId,
      $text: { $search: query }
    };
    
    if (filters.source) {
      searchCriteria.source = filters.source;
    }
    
    if (filters.category) {
      searchCriteria.category = filters.category;
    }
    
    if (filters.tags && filters.tags.length > 0) {
      searchCriteria.tags = { $in: filters.tags };
    }
    
    return this.find(searchCriteria)
      .sort({ score: { $meta: 'textScore' } })
      .limit(filters.limit || 50);
  }
};

const SyncedContact = mongoose.model('SyncedContact', syncedContactSchema);

export default SyncedContact;