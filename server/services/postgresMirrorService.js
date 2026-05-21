import crypto from 'crypto';
import { readFile } from 'fs/promises';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import postgresService from './postgresService.js';
import { buildModelInventory } from './postgresMirrorRegistry.js';
import { createLogger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mirrorSchemaPath = path.resolve(__dirname, '../db/postgresMirrorSchema.sql');
const logger = createLogger('PostgresMirror');

class PostgresMirrorService {
  constructor() {
    this.changeStream = null;
    this.isReplicating = false;
    this.restartTimer = null;
    this.manualStop = false;
    this.schemaSql = null;
  }

  isEnabled() {
    return process.env.POSTGRES_MIRROR_ENABLED !== 'false' && postgresService.isConfigured();
  }

  async initialize() {
    if (!this.isEnabled()) {
      logger.info('Postgres mirror is disabled or not configured');
      return false;
    }

    await postgresService.connect();
    await this.ensureSchema();
    return true;
  }

  async ensureSchema() {
    if (!this.schemaSql) {
      this.schemaSql = await readFile(mirrorSchemaPath, 'utf8');
    }

    await postgresService.query(this.schemaSql);
  }

  async mirrorDocument(collectionName, document) {
    if (!this.isEnabled() || !document) {
      return false;
    }

    const normalized = this.normalizeDocument(document);
    const mongoId = normalized._id?.toString();

    if (!mongoId) {
      throw new Error(`Cannot mirror ${collectionName} document without _id`);
    }

    const sourceHash = this.hashDocument(normalized);
    const mongoUpdatedAt = normalized.updatedAt || normalized.createdAt || null;

    await postgresService.query(
      `
        INSERT INTO postgres_mirror_documents (
          collection_name,
          mongo_id,
          document,
          mongo_updated_at,
          mirrored_at,
          source_hash,
          deleted_at
        )
        VALUES ($1, $2, $3::jsonb, $4, now(), $5, NULL)
        ON CONFLICT (collection_name, mongo_id)
        DO UPDATE SET
          document = EXCLUDED.document,
          mongo_updated_at = EXCLUDED.mongo_updated_at,
          mirrored_at = now(),
          source_hash = EXCLUDED.source_hash,
          deleted_at = NULL
      `,
      [collectionName, mongoId, JSON.stringify(normalized), mongoUpdatedAt, sourceHash]
    );

    return true;
  }

  async markDeleted(collectionName, mongoId) {
    if (!this.isEnabled() || !mongoId) {
      return false;
    }

    await postgresService.query(
      `
        UPDATE postgres_mirror_documents
        SET deleted_at = now(), mirrored_at = now()
        WHERE collection_name = $1 AND mongo_id = $2
      `,
      [collectionName, mongoId.toString()]
    );

    return true;
  }

  async getMirroredDocument(collectionName, mongoId) {
    if (!this.isEnabled()) {
      return null;
    }

    const result = await postgresService.query(
      `
        SELECT document
        FROM postgres_mirror_documents
        WHERE collection_name = $1
          AND mongo_id = $2
          AND deleted_at IS NULL
        LIMIT 1
      `,
      [collectionName, mongoId.toString()]
    );

    return result.rows[0]?.document || null;
  }

  async findMirroredDocumentsByField(collectionName, fieldPath, value, options = {}) {
    if (!this.isEnabled()) {
      return [];
    }

    const limit = Math.min(Number(options.limit || 100), 500);
    const result = await postgresService.query(
      `
        SELECT document
        FROM postgres_mirror_documents
        WHERE collection_name = $1
          AND document #>> $2::text[] = $3
          AND deleted_at IS NULL
        ORDER BY COALESCE(document ->> 'createdAt', '') DESC
        LIMIT $4
      `,
      [collectionName, fieldPath.split('.'), value, limit]
    );

    return result.rows.map(row => row.document);
  }

  async findDeployedContractsByUserAddress(address) {
    return this.findMirroredDocumentsByField('deployedcontracts', 'userAddress', address);
  }

  async findDeployedContractByAddress(address) {
    const contracts = await this.findMirroredDocumentsByField(
      'deployedcontracts',
      'contractAddress',
      address.toLowerCase(),
      { limit: 1 }
    );

    return contracts[0] || null;
  }

  async setState(key, value) {
    await postgresService.query(
      `
        INSERT INTO postgres_mirror_state (checkpoint_key, checkpoint_value, updated_at)
        VALUES ($1, $2::jsonb, now())
        ON CONFLICT (checkpoint_key)
        DO UPDATE SET checkpoint_value = EXCLUDED.checkpoint_value, updated_at = now()
      `,
      [key, JSON.stringify(value)]
    );
  }

  async getState(key) {
    const result = await postgresService.query(
      'SELECT checkpoint_value FROM postgres_mirror_state WHERE checkpoint_key = $1',
      [key]
    );

    return result.rows[0]?.checkpoint_value || null;
  }

  getModelInventory() {
    return buildModelInventory(mongoose.modelNames().map(name => mongoose.model(name)));
  }

  async verifyModel(model, sampleSize = 20) {
    const collectionName = model.collection.name;
    const mongoCount = await model.countDocuments({});
    const postgresCountResult = await postgresService.query(
      `
        SELECT count(*)::int AS count
        FROM postgres_mirror_documents
        WHERE collection_name = $1 AND deleted_at IS NULL
      `,
      [collectionName]
    );

    const sampleDocs = await model.find({}).sort({ _id: -1 }).limit(sampleSize).lean();
    let mismatches = 0;

    for (const doc of sampleDocs) {
      const mirrored = await this.getMirroredDocument(collectionName, doc._id);
      if (!mirrored || this.hashDocument(doc) !== this.hashDocument(mirrored)) {
        mismatches++;
      }
    }

    return {
      modelName: model.modelName,
      collectionName,
      mongoCount,
      postgresCount: postgresCountResult.rows[0]?.count || 0,
      sampleSize: sampleDocs.length,
      mismatches,
      inSync: mongoCount === (postgresCountResult.rows[0]?.count || 0) && mismatches === 0
    };
  }

  async startChangeStreamReplication() {
    if (!this.isEnabled() || this.isReplicating) {
      return false;
    }

    this.manualStop = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.changeStream) {
      await this.changeStream.close().catch(() => {});
      this.changeStream = null;
    }
    await this.initialize();

    try {
      const resumeState = await this.getState('mongo_change_stream_resume_token');
      const watchOptions = { fullDocument: 'updateLookup' };

      if (resumeState) {
        watchOptions.resumeAfter = resumeState;
      }

      this.changeStream = mongoose.connection.db.watch([], watchOptions);
      this.isReplicating = true;

      this.changeStream.on('change', change => {
        this.applyChangeStreamEvent(change).catch(error => {
          logger.error('Failed to apply Mongo change stream event', {
            error: error.message,
            operationType: change.operationType,
            collectionName: change.ns?.coll
          });
        });
      });

      this.changeStream.on('error', error => {
        this.isReplicating = false;
        logger.error('Mongo change stream replication stopped', { error: error.message });
        this.scheduleReplicationRestart();
      });

      this.changeStream.on('close', () => {
        this.isReplicating = false;
        logger.warn('Mongo change stream replication closed');
        this.scheduleReplicationRestart();
      });

      logger.info('Postgres mirror change stream replication started');
      return true;
    } catch (error) {
      this.isReplicating = false;
      logger.warn('Postgres mirror change streams unavailable', { error: error.message });
      return false;
    }
  }

  async applyChangeStreamEvent(change) {
    const collectionName = change.ns?.coll;

    if (!collectionName || collectionName.startsWith('system.')) {
      return;
    }

    if (['insert', 'replace', 'update'].includes(change.operationType)) {
      await this.mirrorDocument(collectionName, change.fullDocument);
    } else if (change.operationType === 'delete') {
      await this.markDeleted(collectionName, change.documentKey?._id);
    }

    if (change._id) {
      await this.setState('mongo_change_stream_resume_token', change._id);
    }
  }

  async stopChangeStreamReplication() {
    this.manualStop = true;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.changeStream) {
      await this.changeStream.close();
      this.changeStream = null;
    }

    this.isReplicating = false;
  }

  scheduleReplicationRestart(delayMs = 5000) {
    if (this.manualStop || this.restartTimer || !this.isEnabled()) {
      return;
    }

    this.restartTimer = setTimeout(async () => {
      this.restartTimer = null;
      if (this.manualStop) {
        return;
      }

      try {
        logger.info('Attempting to restart Postgres mirror change stream replication');
        await this.startChangeStreamReplication();
      } catch (error) {
        logger.error('Failed to restart Postgres mirror change stream replication', {
          error: error.message
        });
        this.scheduleReplicationRestart(Math.min(delayMs * 2, 60000));
      }
    }, delayMs);
  }

  normalizeDocument(value) {
    if (value?.toObject) {
      return this.normalizeDocument(value.toObject({
        depopulate: true,
        flattenMaps: true,
        getters: false,
        virtuals: false
      }));
    }

    if (value instanceof Date) {
      return value.toISOString();
    }

    if (Buffer.isBuffer(value)) {
      return value.toString('base64');
    }

    if (value?._bsontype === 'ObjectId' || value?._bsontype === 'ObjectID') {
      return value.toString();
    }

    if (value instanceof Map) {
      return this.normalizeDocument(Object.fromEntries(value));
    }

    if (Array.isArray(value)) {
      return value.map(item => this.normalizeDocument(item));
    }

    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value).map(([key, nestedValue]) => [key, this.normalizeDocument(nestedValue)])
      );
    }

    return value;
  }

  hashDocument(document) {
    const normalized = this.normalizeDocument(document);
    return crypto
      .createHash('sha256')
      .update(this.stableStringify(normalized))
      .digest('hex');
  }

  stableStringify(value) {
    if (value === null || typeof value !== 'object') {
      return JSON.stringify(value);
    }

    if (Array.isArray(value)) {
      return `[${value.map(item => this.stableStringify(item)).join(',')}]`;
    }

    return `{${Object.keys(value).sort().map(key => (
      `${JSON.stringify(key)}:${this.stableStringify(value[key])}`
    )).join(',')}}`;
  }
}

const postgresMirrorService = new PostgresMirrorService();

export default postgresMirrorService;
