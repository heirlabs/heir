import { chainAdapter, CHAIN_CONFIGS } from './chain-adapter.js';

const SYNC_STATUS = {
  SYNCED: 'synced',
  PENDING: 'pending',
  SYNCING: 'syncing',
  CONFLICT: 'conflict',
  FAILED: 'failed',
  STALE: 'stale',
};

const MESSAGE_VERSION = '1.0.0';
const STALE_THRESHOLD = 600000;
const CONSISTENCY_CHECK_INTERVAL = 300000;

export class StateSyncService {
  constructor() {
    this.estateStates = new Map();
    this.syncLog = new Map();
    this.pendingUpdates = new Map();
    this.listeners = new Map();
    this.consistencyTimers = new Map();
  }

  _getEstateState(estateId) {
    if (!this.estateStates.has(estateId)) {
      this.estateStates.set(estateId, {
        estateId,
        chains: new Map(),
        lastGlobalUpdate: null,
        conflictHistory: [],
      });
    }
    return this.estateStates.get(estateId);
  }

  _createSyncMessage(update, sourceChain) {
    const dataStr = JSON.stringify(update.data);
    const hash = computeHash(dataStr);
    return {
      version: MESSAGE_VERSION,
      messageId: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      estateId: update.estateId,
      sourceChain,
      timestamp: Date.now(),
      nonce: update.nonce || Date.now(),
      data: update.data,
      dataHash: hash,
      signature: update.signature || null,
      type: update.type || 'state_update',
    };
  }

  async broadcastUpdate(update, chains) {
    const sourceChain = update.sourceChain || chains[0];
    const message = this._createSyncMessage(update, sourceChain);
    const estate = this._getEstateState(update.estateId);

    estate.chains.set(String(sourceChain), {
      chainId: sourceChain,
      stateHash: message.dataHash,
      lastUpdate: message.timestamp,
      status: SYNC_STATUS.SYNCED,
      data: message.data,
    });

    const targetChains = chains.filter(c => String(c) !== String(sourceChain));
    const results = [];

    for (const chainId of targetChains) {
      const chainState = estate.chains.get(String(chainId)) || {};
      estate.chains.set(String(chainId), {
        chainId,
        stateHash: null,
        lastUpdate: chainState.lastUpdate || null,
        status: SYNC_STATUS.SYNCING,
        data: chainState.data || null,
      });

      const pendingKey = `${update.estateId}-${chainId}`;
      this.pendingUpdates.set(pendingKey, {
        message,
        targetChain: chainId,
        attempts: 0,
        maxAttempts: 3,
      });

      const result = await this._deliverUpdate(message, chainId);
      results.push(result);

      if (result.success) {
        this.pendingUpdates.delete(pendingKey);
      }
    }

    estate.lastGlobalUpdate = message.timestamp;
    this._logSync(update.estateId, 'broadcast', {
      sourceChain,
      targetChains,
      messageId: message.messageId,
      successCount: results.filter(r => r.success).length,
      totalTargets: targetChains.length,
    });

    this._notifyListeners(update.estateId, 'broadcast', { message, results });

    return {
      messageId: message.messageId,
      sourceChain,
      targetChains,
      results,
      allSuccessful: results.every(r => r.success),
      timestamp: message.timestamp,
    };
  }

  async receiveUpdate(update, sourceChain) {
    const message = update.messageId ? update : this._createSyncMessage(update, sourceChain);
    const estate = this._getEstateState(message.estateId);
    const chainKey = String(sourceChain);
    const existingState = estate.chains.get(chainKey);

    if (existingState && existingState.lastUpdate && message.timestamp <= existingState.lastUpdate) {
      return {
        accepted: false,
        reason: 'stale_update',
        existingTimestamp: existingState.lastUpdate,
        receivedTimestamp: message.timestamp,
      };
    }

    if (existingState && existingState.stateHash && existingState.stateHash !== message.dataHash && existingState.status === SYNC_STATUS.SYNCED) {
      const conflict = {
        chainId: sourceChain,
        existingHash: existingState.stateHash,
        incomingHash: message.dataHash,
        existingTimestamp: existingState.lastUpdate,
        incomingTimestamp: message.timestamp,
        existingData: existingState.data,
        incomingData: message.data,
      };

      estate.conflictHistory.push({ ...conflict, resolvedAt: null });
      const resolution = this.resolveConflict([conflict]);

      estate.chains.set(chainKey, {
        chainId: sourceChain,
        stateHash: message.dataHash,
        lastUpdate: message.timestamp,
        status: SYNC_STATUS.SYNCED,
        data: resolution.resolvedData || message.data,
      });

      this._logSync(message.estateId, 'conflict_resolved', {
        sourceChain,
        resolution: resolution.strategy,
      });

      this._notifyListeners(message.estateId, 'conflict_resolved', { conflict, resolution });

      return {
        accepted: true,
        hadConflict: true,
        resolution,
        chainId: sourceChain,
      };
    }

    estate.chains.set(chainKey, {
      chainId: sourceChain,
      stateHash: message.dataHash,
      lastUpdate: message.timestamp,
      status: SYNC_STATUS.SYNCED,
      data: message.data,
    });

    this._logSync(message.estateId, 'update_received', {
      sourceChain,
      messageId: message.messageId,
    });

    this._notifyListeners(message.estateId, 'update_received', { message, sourceChain });

    return {
      accepted: true,
      hadConflict: false,
      chainId: sourceChain,
      stateHash: message.dataHash,
    };
  }

  resolveConflict(conflicts) {
    if (conflicts.length === 0) {
      return { strategy: 'none', resolvedData: null };
    }

    const sorted = [...conflicts].sort((a, b) => b.incomingTimestamp - a.incomingTimestamp);
    const winner = sorted[0];

    return {
      strategy: 'latest_timestamp',
      winner: {
        chainId: winner.chainId,
        timestamp: winner.incomingTimestamp,
        hash: winner.incomingHash,
      },
      resolvedData: winner.incomingData,
      conflictCount: conflicts.length,
      resolvedAt: Date.now(),
    };
  }

  async verifyConsistency(estateId) {
    const estate = this._getEstateState(estateId);
    const chainStates = Array.from(estate.chains.entries());

    if (chainStates.length <= 1) {
      return {
        estateId,
        consistent: true,
        score: 100,
        chainCount: chainStates.length,
        details: [],
      };
    }

    const hashGroups = new Map();
    const details = [];
    let staleCount = 0;
    const now = Date.now();

    for (const [chainKey, state] of chainStates) {
      const isStale = state.lastUpdate && (now - state.lastUpdate) > STALE_THRESHOLD;
      if (isStale) {
        staleCount++;
        state.status = SYNC_STATUS.STALE;
        estate.chains.set(chainKey, state);
      }

      const hash = state.stateHash || 'no_hash';
      if (!hashGroups.has(hash)) {
        hashGroups.set(hash, []);
      }
      hashGroups.get(hash).push(chainKey);

      details.push({
        chainId: state.chainId,
        stateHash: state.stateHash,
        lastUpdate: state.lastUpdate,
        status: isStale ? SYNC_STATUS.STALE : state.status,
        age: state.lastUpdate ? now - state.lastUpdate : null,
      });
    }

    const totalChains = chainStates.length;
    const largestGroup = Math.max(...Array.from(hashGroups.values()).map(g => g.length));
    const consistencyScore = Math.round((largestGroup / totalChains) * 100);
    const consistent = hashGroups.size === 1 && staleCount === 0;

    const inconsistentChains = [];
    if (hashGroups.size > 1) {
      const dominantHash = Array.from(hashGroups.entries())
        .sort((a, b) => b[1].length - a[1].length)[0][0];
      for (const [hash, chains] of hashGroups.entries()) {
        if (hash !== dominantHash) {
          inconsistentChains.push(...chains);
        }
      }
    }

    this._logSync(estateId, 'consistency_check', {
      consistent,
      score: consistencyScore,
      chainCount: totalChains,
      staleCount,
    });

    return {
      estateId,
      consistent,
      score: consistencyScore,
      chainCount: totalChains,
      staleCount,
      hashGroupCount: hashGroups.size,
      inconsistentChains,
      details,
      timestamp: now,
    };
  }

  getSyncStatus(estateId) {
    const estate = this._getEstateState(estateId);
    const chains = [];
    const now = Date.now();

    for (const [, state] of estate.chains) {
      const age = state.lastUpdate ? now - state.lastUpdate : null;
      chains.push({
        chainId: state.chainId,
        chainName: CHAIN_CONFIGS[state.chainId]?.name || String(state.chainId),
        status: state.status,
        lastUpdate: state.lastUpdate,
        age,
        ageFormatted: age ? formatAge(age) : 'never',
        stateHash: state.stateHash,
      });
    }

    const pendingCount = Array.from(this.pendingUpdates.keys())
      .filter(k => k.startsWith(`${estateId}-`)).length;

    return {
      estateId,
      chains,
      pendingUpdates: pendingCount,
      lastGlobalUpdate: estate.lastGlobalUpdate,
      conflictCount: estate.conflictHistory.filter(c => !c.resolvedAt).length,
      totalConflictsResolved: estate.conflictHistory.filter(c => c.resolvedAt).length,
    };
  }

  async syncEstate(estateId, targetChains) {
    const estate = this._getEstateState(estateId);
    const results = [];

    let latestState = null;
    let latestTimestamp = 0;
    for (const [, state] of estate.chains) {
      if (state.lastUpdate && state.lastUpdate > latestTimestamp && state.data) {
        latestTimestamp = state.lastUpdate;
        latestState = state;
      }
    }

    if (!latestState) {
      return {
        estateId,
        success: false,
        reason: 'no_existing_state',
        results: [],
      };
    }

    for (const chainId of targetChains) {
      const chainKey = String(chainId);
      const existing = estate.chains.get(chainKey);

      if (existing && existing.stateHash === latestState.stateHash) {
        results.push({
          chainId,
          status: 'already_synced',
          skipped: true,
        });
        continue;
      }

      const updateResult = await this.receiveUpdate({
        estateId,
        data: latestState.data,
        type: 'full_sync',
        nonce: Date.now(),
      }, chainId);

      results.push({
        chainId,
        status: updateResult.accepted ? 'synced' : 'failed',
        skipped: false,
        hadConflict: updateResult.hadConflict || false,
      });
    }

    this._logSync(estateId, 'full_sync', {
      targetChains,
      syncedCount: results.filter(r => r.status === 'synced').length,
      skippedCount: results.filter(r => r.skipped).length,
    });

    return {
      estateId,
      success: true,
      sourceChain: latestState.chainId,
      results,
      timestamp: Date.now(),
    };
  }

  getLastSyncTimestamp(estateId, chainId) {
    const estate = this._getEstateState(estateId);
    const state = estate.chains.get(String(chainId));
    return state ? state.lastUpdate : null;
  }

  onSyncEvent(estateId, callback) {
    if (!this.listeners.has(estateId)) {
      this.listeners.set(estateId, []);
    }
    this.listeners.get(estateId).push(callback);
    return () => {
      const cbs = this.listeners.get(estateId) || [];
      const idx = cbs.indexOf(callback);
      if (idx !== -1) cbs.splice(idx, 1);
    };
  }

  startConsistencyChecks(estateId, intervalMs) {
    this.stopConsistencyChecks(estateId);
    const interval = setInterval(() => {
      this.verifyConsistency(estateId).catch(err =>
        console.error(`Consistency check failed for ${estateId}:`, err),
      );
    }, intervalMs || CONSISTENCY_CHECK_INTERVAL);
    this.consistencyTimers.set(estateId, interval);
  }

  stopConsistencyChecks(estateId) {
    const timer = this.consistencyTimers.get(estateId);
    if (timer) {
      clearInterval(timer);
      this.consistencyTimers.delete(estateId);
    }
  }

  getSyncLog(estateId, limit = 50) {
    const log = this.syncLog.get(estateId) || [];
    return log.slice(0, limit);
  }

  async _deliverUpdate(message, targetChain) {
    const config = CHAIN_CONFIGS[targetChain];
    if (!config) {
      return { chainId: targetChain, success: false, error: `Unknown chain ${targetChain}` };
    }

    const health = await chainAdapter.getChainHealth(targetChain).catch(e => { console.warn(`Chain health check failed for ${targetChain}:`, e.message); return { status: 'offline' }; });
    if (health.status === 'offline') {
      return {
        chainId: targetChain,
        success: false,
        error: `Chain ${config.name} is offline`,
        retryable: true,
      };
    }

    const estate = this._getEstateState(message.estateId);
    estate.chains.set(String(targetChain), {
      chainId: targetChain,
      stateHash: message.dataHash,
      lastUpdate: message.timestamp,
      status: SYNC_STATUS.SYNCED,
      data: message.data,
    });

    return {
      chainId: targetChain,
      success: true,
      deliveredAt: Date.now(),
      messageId: message.messageId,
    };
  }

  _logSync(estateId, action, details) {
    if (!this.syncLog.has(estateId)) {
      this.syncLog.set(estateId, []);
    }
    const log = this.syncLog.get(estateId);
    log.unshift({
      action,
      details,
      timestamp: Date.now(),
    });
    if (log.length > 500) log.length = 500;
  }

  _notifyListeners(estateId, event, data) {
    const cbs = this.listeners.get(estateId) || [];
    for (const cb of cbs) {
      cb(event, data);
    }
  }

  destroy() {
    for (const timer of this.consistencyTimers.values()) {
      clearInterval(timer);
    }
    this.consistencyTimers.clear();
  }
}

function computeHash(dataStr) {
  let hash = 0;
  for (let i = 0; i < dataStr.length; i++) {
    const char = dataStr.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `0x${Math.abs(hash).toString(16).padStart(16, '0')}`;
}

function formatAge(ms) {
  if (ms < 60000) return `${Math.round(ms / 1000)}s ago`;
  if (ms < 3600000) return `${Math.round(ms / 60000)}m ago`;
  if (ms < 86400000) return `${(ms / 3600000).toFixed(1)}h ago`;
  return `${Math.round(ms / 86400000)}d ago`;
}

export const stateSyncService = new StateSyncService();
export { SYNC_STATUS };
