import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RefreshCw, CheckCircle, AlertTriangle, XCircle, Clock,
  Activity, ArrowRight, Loader2, Shield,
} from 'lucide-react';
import { stateSyncService, SYNC_STATUS } from '../../services/crosschain/state-sync.js';
import { CHAIN_CONFIGS } from '../../services/crosschain/chain-adapter.js';

const SYNC_STATUS_STYLES = {
  [SYNC_STATUS.SYNCED]: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/10', label: 'Synced' },
  [SYNC_STATUS.PENDING]: { icon: Clock, color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Pending' },
  [SYNC_STATUS.SYNCING]: { icon: Loader2, color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'Syncing', animate: true },
  [SYNC_STATUS.CONFLICT]: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/10', label: 'Conflict' },
  [SYNC_STATUS.FAILED]: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Failed' },
  [SYNC_STATUS.STALE]: { icon: Clock, color: 'text-orange-400', bg: 'bg-orange-500/10', label: 'Stale' },
};

function ConsistencyBar({ score }) {
  const color = score >= 90 ? 'bg-green-500' : score >= 70 ? 'bg-yellow-500' : 'bg-red-500';
  const label = score >= 90 ? 'Consistent' : score >= 70 ? 'Partially Synced' : 'Inconsistent';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-400">Consistency Score</span>
        <span className={score >= 90 ? 'text-green-400' : score >= 70 ? 'text-yellow-400' : 'text-red-400'}>
          {score}% — {label}
        </span>
      </div>
      <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

function ChainSyncCard({ chain }) {
  const config = CHAIN_CONFIGS[chain.chainId];
  const style = SYNC_STATUS_STYLES[chain.status] || SYNC_STATUS_STYLES[SYNC_STATUS.PENDING];
  const StatusIcon = style.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-3 rounded-xl border border-white/10 ${style.bg}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span
            className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold"
            style={{ backgroundColor: `${config?.color || '#666'}20`, color: config?.color || '#999' }}
          >
            {(config?.name || '?').charAt(0)}
          </span>
          <span className="text-sm font-medium text-white">{chain.chainName}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusIcon size={14} className={`${style.color} ${style.animate ? 'animate-spin' : ''}`} />
          <span className={`text-xs ${style.color}`}>{style.label}</span>
        </div>
      </div>
      <div className="flex items-center justify-between text-[10px] text-gray-500">
        <span>Last sync: {chain.ageFormatted}</span>
        {chain.stateHash && (
          <span className="font-mono">
            {chain.stateHash.slice(0, 10)}...
          </span>
        )}
      </div>
    </motion.div>
  );
}

function PendingUpdatesList({ estateId }) {
  const log = stateSyncService.getSyncLog(estateId, 10);
  const pendingEntries = log.filter(entry =>
    entry.action === 'broadcast' || entry.action === 'update_received',
  );

  if (pendingEntries.length === 0) {
    return (
      <p className="text-xs text-gray-500 text-center py-3">No recent sync activity</p>
    );
  }

  return (
    <div className="space-y-1.5">
      {pendingEntries.slice(0, 5).map((entry, i) => (
        <div key={i} className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/[0.02] text-xs">
          <Activity size={10} className="text-blue-400 flex-shrink-0" />
          <span className="text-gray-300 flex-1 truncate">
            {entry.action.replace(/_/g, ' ')}
          </span>
          <span className="text-gray-500 flex-shrink-0">
            {new Date(entry.timestamp).toLocaleTimeString()}
          </span>
        </div>
      ))}
    </div>
  );
}

function ConflictResolution({ estateId }) {
  const [resolving, setResolving] = useState(false);

  async function handleResolve() {
    setResolving(true);
    const consistency = await stateSyncService.verifyConsistency(estateId);
    if (consistency.inconsistentChains.length > 0) {
      await stateSyncService.syncEstate(estateId, consistency.inconsistentChains.map(c => {
        const numId = Number(c);
        return isNaN(numId) ? c : numId;
      }));
    }
    setResolving(false);
  }

  return (
    <div className="p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20">
      <div className="flex items-start gap-2 mb-2">
        <AlertTriangle size={14} className="text-yellow-400 mt-0.5" />
        <div>
          <p className="text-xs text-yellow-300 font-medium">State Conflict Detected</p>
          <p className="text-[10px] text-gray-400 mt-0.5">
            Some chains have different estate state. Resolve by syncing to the latest version.
          </p>
        </div>
      </div>
      <button
        onClick={handleResolve}
        disabled={resolving}
        className="w-full mt-2 py-1.5 rounded-lg bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-300 text-xs font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
      >
        {resolving ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
        {resolving ? 'Resolving...' : 'Resolve Conflicts'}
      </button>
    </div>
  );
}

export default function SyncStatus({ estateId }) {
  const [status, setStatus] = useState(null);
  const [consistency, setConsistency] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);

  async function fetchStatus() {
    setLoading(!status);
    const syncStatus = stateSyncService.getSyncStatus(estateId);
    setStatus(syncStatus);

    const consistencyResult = await stateSyncService.verifyConsistency(estateId).catch(() => null);
    setConsistency(consistencyResult);
    setLoading(false);
  }

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 15000);
    return () => clearInterval(interval);
  }, [estateId]);

  async function handleManualSync() {
    if (!status) return;
    setSyncing(true);
    const chainIds = status.chains.map(c => c.chainId);
    await stateSyncService.syncEstate(estateId, chainIds).catch(() => {});
    await fetchStatus();
    setSyncing(false);
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-12 rounded-xl bg-white/5 animate-pulse" />
        <div className="h-24 rounded-xl bg-white/5 animate-pulse" />
        <div className="h-24 rounded-xl bg-white/5 animate-pulse" />
      </div>
    );
  }

  if (!status || status.chains.length === 0) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-xl p-6 text-center">
        <Shield size={24} className="mx-auto text-gray-500 mb-2" />
        <p className="text-sm text-gray-400">No chains synced for this estate</p>
        <p className="text-xs text-gray-500 mt-1">Deploy to multiple chains to enable sync</p>
      </div>
    );
  }

  const hasConflicts = consistency && !consistency.consistent;
  const score = consistency?.score || 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-white flex items-center gap-2">
          <Activity size={14} className="text-blue-400" />
          Cross-Chain Sync
        </h3>
        <button
          onClick={handleManualSync}
          disabled={syncing}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-gray-300 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Syncing...' : 'Sync Now'}
        </button>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
        <ConsistencyBar score={score} />
      </div>

      {hasConflicts && <ConflictResolution estateId={estateId} />}

      <div className="space-y-2">
        <h4 className="text-xs text-gray-400 font-medium">Chain Status</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {status.chains.map(chain => (
            <ChainSyncCard key={chain.chainId} chain={chain} />
          ))}
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-xl p-4">
        <h4 className="text-xs text-gray-400 font-medium mb-2">Recent Activity</h4>
        <PendingUpdatesList estateId={estateId} />
      </div>

      <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/[0.02] text-[10px] text-gray-600">
        <span>Pending updates: {status.pendingUpdates}</span>
        <span>Conflicts resolved: {status.totalConflictsResolved}</span>
        {status.lastGlobalUpdate && (
          <span>Last update: {new Date(status.lastGlobalUpdate).toLocaleTimeString()}</span>
        )}
      </div>
    </div>
  );
}
