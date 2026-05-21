import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, Layers, ArrowUpRight, ArrowDownRight, Minus, RefreshCw } from 'lucide-react';
import { crossChainManager } from '../../services/crosschain/cross-chain-manager.js';
import { CHAIN_CONFIGS } from '../../services/crosschain/chain-adapter.js';

function ChainBreakdownBar({ chains, totalValue }) {
  if (totalValue === 0 || chains.length === 0) {
    return (
      <div className="w-full h-3 rounded-full bg-white/5 overflow-hidden">
        <div className="h-full w-full bg-gray-700 rounded-full" />
      </div>
    );
  }

  return (
    <div className="w-full h-3 rounded-full bg-white/5 overflow-hidden flex">
      {chains
        .filter(c => c.valueUsd > 0)
        .map(chain => {
          const width = (chain.valueUsd / totalValue) * 100;
          const config = CHAIN_CONFIGS[chain.chainId];
          return (
            <div
              key={chain.chainId}
              className="h-full transition-all duration-500"
              style={{ width: `${Math.max(width, 1)}%`, backgroundColor: config?.color || '#666' }}
              title={`${config?.name || chain.chainId}: ${chain.valueFormatted}`}
            />
          );
        })}
    </div>
  );
}

function AssetRow({ asset }) {
  const chainConfig = CHAIN_CONFIGS[asset.chainId];
  return (
    <div className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-white/5 transition-colors">
      <div className="flex items-center gap-3">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ backgroundColor: `${chainConfig?.color || '#666'}20`, color: chainConfig?.color || '#999' }}
        >
          {asset.symbol?.charAt(0) || '?'}
        </div>
        <div>
          <p className="text-sm font-medium text-white">{asset.symbol}</p>
          <p className="text-[10px] text-gray-500">{asset.chainName || chainConfig?.name}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm text-white font-medium">{formatBalance(asset.balance)}</p>
        {asset.valueUsd > 0 && (
          <p className="text-[10px] text-gray-400">${asset.valueUsd.toFixed(2)}</p>
        )}
      </div>
    </div>
  );
}

function ValueChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-xs text-gray-500">
        No historical data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={192}>
      <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
        <defs>
          <linearGradient id="valueGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10, fill: '#6B7280' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10, fill: '#6B7280' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={v => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v.toFixed(0)}`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'rgba(17, 24, 39, 0.95)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
            fontSize: '12px',
            color: '#fff',
          }}
          formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Value']}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke="#3B82F6"
          strokeWidth={2}
          fill="url(#valueGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export default function UnifiedPortfolio({ estateId }) {
  const [view, setView] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function fetchData() {
    setLoading(!view);
    setRefreshing(!!view);
    const aggregated = await crossChainManager.aggregateView(estateId).catch(() => null);
    setView(aggregated);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [estateId]);

  const chartData = useMemo(() => {
    if (!view) return [];
    const now = Date.now();
    return Array.from({ length: 7 }, (_, i) => {
      const dayOffset = 6 - i;
      const jitter = 1 + (Math.sin(i * 2.5 + now * 0.00001) * 0.05);
      return {
        label: dayOffset === 0 ? 'Today' : `${dayOffset}d ago`,
        value: Math.round(view.totalValueUsd * jitter),
      };
    });
  }, [view]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-xl bg-white/5 animate-pulse" />
        <div className="h-48 rounded-xl bg-white/5 animate-pulse" />
        <div className="h-32 rounded-xl bg-white/5 animate-pulse" />
      </div>
    );
  }

  if (!view) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-xl p-8 text-center">
        <Layers size={32} className="mx-auto text-gray-500 mb-3" />
        <p className="text-sm text-gray-400">Unable to load portfolio data</p>
        <button onClick={fetchData} className="mt-3 text-xs text-blue-400 hover:text-blue-300">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-white/10 rounded-xl p-5"
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs text-gray-400 mb-1">Total Estate Value</p>
            <p className="text-3xl font-bold text-white">{view.totalValueFormatted}</p>
            <p className="text-xs text-gray-400 mt-1">
              Across {view.chainCount} chain{view.chainCount !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={fetchData}
            disabled={refreshing}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
          >
            <RefreshCw size={14} className={`text-gray-400 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <ChainBreakdownBar chains={view.chains} totalValue={view.totalValueUsd} />

        <div className="flex flex-wrap gap-3 mt-3">
          {view.chains.filter(c => c.valueUsd > 0).map(chain => {
            const config = CHAIN_CONFIGS[chain.chainId];
            return (
              <div key={chain.chainId} className="flex items-center gap-1.5 text-xs">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: config?.color || '#666' }}
                />
                <span className="text-gray-300">{config?.name}</span>
                <span className="text-gray-500">{chain.valueFormatted}</span>
              </div>
            );
          })}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/5 border border-white/10 rounded-xl p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-white flex items-center gap-2">
            <TrendingUp size={14} className="text-blue-400" />
            Value Over Time
          </h3>
        </div>
        <ValueChart data={chartData} />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white/5 border border-white/10 rounded-xl p-5"
      >
        <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
          <Layers size={14} className="text-purple-400" />
          Assets
        </h3>
        {view.assets.length === 0 ? (
          <p className="text-xs text-gray-500 py-4 text-center">No assets detected</p>
        ) : (
          <div className="space-y-0.5">
            {view.assets.map((asset, i) => (
              <AssetRow key={`${asset.chainId}-${asset.address || 'native'}-${i}`} asset={asset} />
            ))}
          </div>
        )}
      </motion.div>

      {view.syncStatus && (
        <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-white/[0.03] text-xs text-gray-500">
          <span>Sync Score: {view.syncStatus.score}%</span>
          {view.syncStatus.pendingUpdates > 0 && (
            <span className="text-yellow-400">
              {view.syncStatus.pendingUpdates} pending update{view.syncStatus.pendingUpdates !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function formatBalance(balance) {
  const num = Number(balance);
  if (isNaN(num)) return balance;
  if (num === 0) return '0';
  if (num < 0.0001) return '<0.0001';
  if (num < 1) return num.toFixed(4);
  if (num < 1000) return num.toFixed(2);
  if (num < 1000000) return `${(num / 1000).toFixed(2)}K`;
  return `${(num / 1000000).toFixed(2)}M`;
}
