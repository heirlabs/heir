import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe, DollarSign, ArrowRightLeft, Activity, RefreshCw,
  Layers, Zap, ChevronRight, Plus, Clock, Shield,
} from 'lucide-react';
import { useAccount } from 'wagmi';
import { crossChainManager } from '../../services/crosschain/cross-chain-manager.js';
import { bridgeService } from '../../services/crosschain/bridge-service.js';
import { chainAdapter, CHAIN_CONFIGS } from '../../services/crosschain/chain-adapter.js';
import UnifiedPortfolio from './UnifiedPortfolio.jsx';
import BridgeInterface from './BridgeInterface.jsx';
import SyncStatus from './SyncStatus.jsx';
import ChainSelector from './ChainSelector.jsx';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Globe },
  { id: 'portfolio', label: 'Portfolio', icon: Layers },
  { id: 'bridge', label: 'Bridge', icon: ArrowRightLeft },
  { id: 'sync', label: 'Sync', icon: Activity },
  { id: 'deploy', label: 'Deploy', icon: Plus },
];

function StatCard({ icon: Icon, label, value, color, subtext }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 border border-white/10 rounded-xl p-4"
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon size={16} />
        </div>
        <div>
          <p className="text-xs text-gray-400">{label}</p>
          <p className="text-lg font-semibold text-white">{value}</p>
          {subtext && <p className="text-[10px] text-gray-500">{subtext}</p>}
        </div>
      </div>
    </motion.div>
  );
}

function ActivityFeed({ estateId }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      const result = await crossChainManager.getChainActivity(estateId).catch(() => ({ activities: [] }));
      setActivities(result.activities || []);
      setLoading(false);
    }
    fetch();
    const interval = setInterval(fetch, 30000);
    return () => clearInterval(interval);
  }, [estateId]);

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-12 rounded-lg bg-white/5 animate-pulse" />
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-6">
        <Activity size={20} className="mx-auto text-gray-600 mb-2" />
        <p className="text-xs text-gray-500">No activity yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 max-h-64 overflow-y-auto">
      {activities.slice(0, 15).map((act, i) => {
        const chainConfig = CHAIN_CONFIGS[act.chainId];
        return (
          <div key={i} className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white/[0.03] transition-colors">
            <div
              className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: `${chainConfig?.color || '#666'}15` }}
            >
              {act.type === 'bridge' ? (
                <ArrowRightLeft size={10} style={{ color: chainConfig?.color || '#999' }} />
              ) : (
                <Activity size={10} style={{ color: chainConfig?.color || '#999' }} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-300 truncate">
                {act.type === 'bridge' ? act.action : act.action.replace(/_/g, ' ')}
              </p>
            </div>
            <span className="text-[10px] text-gray-500 flex-shrink-0">
              {formatTimestamp(act.timestamp)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function QuickActions({ estateId, onTabChange }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {[
        { label: 'Bridge', icon: ArrowRightLeft, color: 'text-blue-400', tab: 'bridge' },
        { label: 'Sync', icon: RefreshCw, color: 'text-green-400', tab: 'sync' },
        { label: 'Deploy', icon: Plus, color: 'text-purple-400', tab: 'deploy' },
      ].map(action => (
        <button
          key={action.label}
          onClick={() => onTabChange(action.tab)}
          className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/8 transition-colors"
        >
          <action.icon size={16} className={action.color} />
          <span className="text-xs text-gray-300">{action.label}</span>
        </button>
      ))}
    </div>
  );
}

function AssetTable({ assets }) {
  if (assets.length === 0) {
    return <p className="text-xs text-gray-500 text-center py-4">No assets</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-gray-500 border-b border-white/5">
            <th className="text-left py-2 px-2 font-medium">Asset</th>
            <th className="text-left py-2 px-2 font-medium">Chain</th>
            <th className="text-right py-2 px-2 font-medium">Balance</th>
            <th className="text-right py-2 px-2 font-medium">Value</th>
          </tr>
        </thead>
        <tbody>
          {assets.map((asset, i) => {
            const chainConfig = CHAIN_CONFIGS[asset.chainId];
            return (
              <tr key={i} className="border-b border-white/[0.03] hover:bg-white/[0.02]">
                <td className="py-2 px-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold"
                      style={{ backgroundColor: `${chainConfig?.color || '#666'}20`, color: chainConfig?.color }}
                    >
                      {asset.symbol?.charAt(0)}
                    </span>
                    <span className="text-white">{asset.symbol}</span>
                  </div>
                </td>
                <td className="py-2 px-2 text-gray-400">{asset.chainName || chainConfig?.name}</td>
                <td className="py-2 px-2 text-right text-white">{formatNum(asset.balance)}</td>
                <td className="py-2 px-2 text-right text-gray-400">
                  {asset.valueUsd > 0 ? `$${asset.valueUsd.toFixed(2)}` : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DeployPanel({ onDeployed }) {
  const [selectedChains, setSelectedChains] = useState([]);
  const [name, setName] = useState('');
  const [deploying, setDeploying] = useState(false);
  const [result, setResult] = useState(null);
  const { address } = useAccount();

  async function handleDeploy() {
    if (selectedChains.length === 0 || !address) return;
    setDeploying(true);
    const deployResult = await crossChainManager.deployEstate(
      {
        owner: address,
        name: name || `My Estate`,
        beneficiaries: [],
        deadMansSwitch: { type: 'timeout', lockupPeriod: 365, gracePeriod: 30 },
      },
      selectedChains,
    ).catch(err => ({ error: err.message }));

    setResult(deployResult);
    setDeploying(false);
    if (deployResult.estateId && onDeployed) {
      onDeployed(deployResult.estateId);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs text-gray-400 mb-1.5 block">Estate Name</label>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="My Cross-Chain Estate"
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50"
        />
      </div>

      <ChainSelector
        selected={selectedChains}
        onChange={setSelectedChains}
        multiSelect={true}
        label="Deployment Chains"
      />

      <button
        onClick={handleDeploy}
        disabled={deploying || selectedChains.length === 0 || !address}
        className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {deploying ? (
          <><RefreshCw size={14} className="animate-spin" /> Deploying...</>
        ) : (
          <><Zap size={14} /> Deploy to {selectedChains.length} chain{selectedChains.length !== 1 ? 's' : ''}</>
        )}
      </button>

      {result && !result.error && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-xs text-green-400"
        >
          Deployed to {result.successfulDeployments}/{result.totalChains} chains.
          Estate ID: {result.estateId}
        </motion.div>
      )}

      {result?.error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400">
          {result.error}
        </div>
      )}
    </div>
  );
}

export default function CrossChainDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [estateId, setEstateId] = useState(null);
  const [view, setView] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeBridges, setActiveBridges] = useState([]);
  const { address } = useAccount();

  const fetchOverview = useCallback(async () => {
    if (!estateId) {
      const estates = crossChainManager.getEstateList();
      if (estates.length > 0) {
        setEstateId(estates[0].estateId);
      } else {
        setLoading(false);
        return;
      }
    }

    if (!estateId) { setLoading(false); return; }

    const aggregated = await crossChainManager.aggregateView(estateId).catch(() => null);
    setView(aggregated);
    setActiveBridges(bridgeService.getActiveBridges());
    setLoading(false);
  }, [estateId]);

  useEffect(() => {
    fetchOverview();
    const interval = setInterval(fetchOverview, 30000);
    return () => clearInterval(interval);
  }, [fetchOverview]);

  function handleDeployed(newEstateId) {
    setEstateId(newEstateId);
    setActiveTab('overview');
    fetchOverview();
  }

  const noEstate = !estateId && !loading;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <Globe size={20} className="text-blue-400" />
          Cross-Chain
        </h2>
      </div>

      <div className="flex gap-1 p-1 bg-white/5 rounded-xl overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white/10 text-white'
                : 'text-gray-400 hover:text-gray-300 hover:bg-white/5'
            }`}
          >
            <tab.icon size={13} />
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-5"
          >
            {noEstate ? (
              <EmptyState onGoToDeploy={() => setActiveTab('deploy')} />
            ) : loading ? (
              <OverviewSkeleton />
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <StatCard
                    icon={Globe}
                    label="Active Chains"
                    value={view?.chainCount || 0}
                    color="bg-blue-500/10 text-blue-400"
                  />
                  <StatCard
                    icon={DollarSign}
                    label="Total Value"
                    value={view?.totalValueFormatted || '$0'}
                    color="bg-green-500/10 text-green-400"
                  />
                  <StatCard
                    icon={ArrowRightLeft}
                    label="Active Bridges"
                    value={activeBridges.length}
                    color="bg-purple-500/10 text-purple-400"
                  />
                  <StatCard
                    icon={Shield}
                    label="Sync Score"
                    value={`${view?.syncStatus?.score || 0}%`}
                    color="bg-yellow-500/10 text-yellow-400"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                      <Activity size={14} className="text-blue-400" />
                      Activity
                    </h3>
                    <ActivityFeed estateId={estateId} />
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                    <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                      <Zap size={14} className="text-yellow-400" />
                      Quick Actions
                    </h3>
                    <QuickActions estateId={estateId} onTabChange={setActiveTab} />
                    <div className="mt-4">
                      <h4 className="text-xs text-gray-400 font-medium mb-2">Assets Summary</h4>
                      <AssetTable assets={(view?.assets || []).slice(0, 5)} />
                    </div>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}

        {activeTab === 'portfolio' && estateId && (
          <motion.div
            key="portfolio"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <UnifiedPortfolio estateId={estateId} />
          </motion.div>
        )}

        {activeTab === 'bridge' && (
          <motion.div
            key="bridge"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <BridgeInterface estateId={estateId} ownerAddress={address} />
          </motion.div>
        )}

        {activeTab === 'sync' && estateId && (
          <motion.div
            key="sync"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <SyncStatus estateId={estateId} />
          </motion.div>
        )}

        {activeTab === 'deploy' && (
          <motion.div
            key="deploy"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <DeployPanel onDeployed={handleDeployed} />
          </motion.div>
        )}

        {(activeTab === 'portfolio' || activeTab === 'sync') && !estateId && !loading && (
          <motion.div
            key="no-estate"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <EmptyState onGoToDeploy={() => setActiveTab('deploy')} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EmptyState({ onGoToDeploy }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-10 text-center">
      <Globe size={40} className="mx-auto text-gray-600 mb-4" />
      <h3 className="text-base font-medium text-white mb-1">No Cross-Chain Estate</h3>
      <p className="text-sm text-gray-400 mb-5">Deploy your estate across multiple chains to get started.</p>
      <button
        onClick={onGoToDeploy}
        className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors inline-flex items-center gap-2"
      >
        <Plus size={14} />
        Deploy Estate
      </button>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 rounded-xl bg-white/5 animate-pulse" />
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <div className="h-64 rounded-xl bg-white/5 animate-pulse" />
        <div className="h-64 rounded-xl bg-white/5 animate-pulse" />
      </div>
    </div>
  );
}

function formatTimestamp(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.round(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.round(diff / 3600000)}h ago`;
  return new Date(ts).toLocaleDateString();
}

function formatNum(n) {
  const num = Number(n);
  if (isNaN(num)) return n;
  if (num < 0.0001 && num > 0) return '<0.0001';
  if (num < 1) return num.toFixed(4);
  if (num < 1000) return num.toFixed(2);
  return `${(num / 1000).toFixed(2)}K`;
}
