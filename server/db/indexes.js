/**
 * Database Indexes for Swarm Builder
 * Critical for production performance with large datasets
 */
import SwarmConfiguration from '../models/SwarmConfiguration.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('DatabaseIndexes');

/**
 * Create all necessary indexes for swarm builder functionality
 */
export async function createSwarmBuilderIndexes() {
  try {
    logger.info('Creating swarm builder database indexes...');

    // Core query indexes
    await SwarmConfiguration.collection.createIndex(
      { userId: 1, status: 1 },
      { 
        name: 'user_status_idx',
        background: true 
      }
    );

    await SwarmConfiguration.collection.createIndex(
      { id: 1, status: 1 },
      { 
        name: 'id_status_idx',
        unique: false,
        background: true 
      }
    );

    // Embedding and public access indexes
    await SwarmConfiguration.collection.createIndex(
      { 'embedConfig.allowedDomains.domain': 1 },
      { 
        name: 'allowed_domains_idx',
        background: true,
        sparse: true // Only index documents that have this field
      }
    );

    // Performance indexes for analytics
    await SwarmConfiguration.collection.createIndex(
      { 'stats.totalSessions': -1, 'stats.lastUsed': -1 },
      { 
        name: 'analytics_idx',
        background: true 
      }
    );

    // Category and public template indexes
    await SwarmConfiguration.collection.createIndex(
      { category: 1, isPublic: 1, status: 1 },
      { 
        name: 'public_templates_idx',
        background: true 
      }
    );

    // Time-based queries
    await SwarmConfiguration.collection.createIndex(
      { createdAt: -1 },
      { 
        name: 'created_at_idx',
        background: true 
      }
    );

    await SwarmConfiguration.collection.createIndex(
      { updatedAt: -1 },
      { 
        name: 'updated_at_idx',
        background: true 
      }
    );

    // Text search index for names and descriptions
    await SwarmConfiguration.collection.createIndex(
      { 
        name: 'text', 
        description: 'text',
        'branding.firmName': 'text'
      },
      { 
        name: 'text_search_idx',
        background: true,
        weights: {
          name: 10,
          'branding.firmName': 5,
          description: 1
        }
      }
    );

    // Compound index for user's active swarms
    await SwarmConfiguration.collection.createIndex(
      { userId: 1, status: 1, updatedAt: -1 },
      { 
        name: 'user_active_swarms_idx',
        background: true 
      }
    );

    logger.info('Successfully created all swarm builder database indexes');
    return true;

  } catch (error) {
    logger.error('Failed to create swarm builder indexes', { error: error.message });
    throw error;
  }
}

/**
 * Drop all swarm builder indexes (for development/testing)
 */
export async function dropSwarmBuilderIndexes() {
  try {
    logger.info('Dropping swarm builder database indexes...');

    const indexNames = [
      'user_status_idx',
      'id_status_idx', 
      'allowed_domains_idx',
      'analytics_idx',
      'public_templates_idx',
      'created_at_idx',
      'updated_at_idx',
      'text_search_idx',
      'user_active_swarms_idx'
    ];

    for (const indexName of indexNames) {
      try {
        await SwarmConfiguration.collection.dropIndex(indexName);
        logger.info(`Dropped index: ${indexName}`);
      } catch (error) {
        if (error.code !== 27) { // Index doesn't exist
          logger.warn(`Failed to drop index ${indexName}:`, error.message);
        }
      }
    }

    logger.info('Finished dropping swarm builder indexes');
    return true;

  } catch (error) {
    logger.error('Failed to drop swarm builder indexes', { error: error.message });
    throw error;
  }
}

/**
 * Analyze index usage and performance
 */
export async function analyzeSwarmBuilderIndexes() {
  try {
    logger.info('Analyzing swarm builder index usage...');

    // Get index statistics
    const stats = await SwarmConfiguration.collection.stats({ indexDetails: true });
    const indexes = await SwarmConfiguration.collection.indexes();

    const analysis = {
      totalDocuments: stats.count,
      totalIndexes: indexes.length,
      indexSizes: stats.indexSizes,
      indexes: indexes.map(idx => ({
        name: idx.name,
        keys: idx.key,
        size: stats.indexSizes[idx.name],
        unique: idx.unique || false,
        sparse: idx.sparse || false,
        background: idx.background || false
      }))
    };

    logger.info('Index analysis completed', analysis);
    return analysis;

  } catch (error) {
    logger.error('Failed to analyze swarm builder indexes', { error: error.message });
    throw error;
  }
}