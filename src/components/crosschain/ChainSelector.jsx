import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Wifi, WifiOff, AlertTriangle, Fuel, Globe } from 'lucide-react';
import { chainAdapter, CHAIN_CONFIGS } from '../../services/crosschain/chain-adapter.js';

const STATUS_STYLES = {
  online: { dot: 'bg-green-400', text: 'text-green-400', label: 'Online' },
  degraded: { dot: 'bg-yellow-400', text: 'text-yellow-400', label: 'Slow' },
  offline: { dot: 'bg-red-400', text: 'text-red-400', label: 'Offline' },
};

function ChainCard({ chain, health, gasPrice, selected, onClick, disabled }) {
  const statusStyle = STATUS_STYLES[health?.status || 'offline'];
  const isOnline = health?.status !== 'offline';

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={!disabled ? { scale: 1.02 } : undefined}
      whileTap={!disabled ? { scale: 0.98 } : undefined}
      onClick={() => !disabled && isOnline && onClick(chain.chainId)}
      disabled={disabled || !isOnline}
      className={`
        relative w-full text-left p-4 rounded-xl border transition-all duration-200
        ${selected
          ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/30'
          : isOnline
            ? 'border-white/10 bg-white/5 hover:bg-white/8 hover:border-white/20'
            : 'border-white/5 bg-white/[0.02] opacity-50 cursor-not-allowed'
        }
      `}
    >
      {selected && (
        <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
          <Check size={12} className="text-white" />
        </div>
      )}

      <div className="flex items-center gap-3 mb-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold"
          style={{ backgroundColor: `${chain.color}20`, color: chain.color }}
        >
          {chain.name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{chain.name}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
            <span className={`text-[10px] ${statusStyle.text}`}>{statusStyle.label}</span>
            {health?.latency > 0 && (
              <span className="text-[10px] text-gray-500 ml-1">{health.latency}ms</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1 text-gray-400">
          <Fuel size={10} />
          <span>
            {gasPrice
              ? chain.type === 'evm'
                ? `${gasPrice.gwei} gwei`
                : `${gasPrice.lamports} lamports`
              : '—'}
          </span>
        </div>
        <span className="text-gray-500 font-mono text-[10px]">
          {chain.type === 'evm' ? `ID: ${chain.chainId}` : chain.type.toUpperCase()}
        </span>
      </div>
    </motion.button>
  );
}

export default function ChainSelector({ selected = [], onChange, multiSelect = false, label, disabled = false }) {
  const [chainHealth, setChainHealth] = useState({});
  const [gasPrices, setGasPrices] = useState({});
  const [loading, setLoading] = useState(true);

  const chains = chainAdapter.getAllChains();

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      const [healthResults, gasPriceResults] = await Promise.allSettled([
        chainAdapter.getAllChainHealth(),
        Promise.allSettled(chains.map(c => chainAdapter.getGasPrice(c.chainId).catch(() => null))),
      ]);

      if (cancelled) return;

      if (healthResults.status === 'fulfilled') {
        const healthMap = {};
        for (const h of healthResults.value) {
          healthMap[h.chainId] = h;
        }
        setChainHealth(healthMap);
      }

      if (gasPriceResults.status === 'fulfilled') {
        const gasMap = {};
        gasPriceResults.value.forEach((result, i) => {
          if (result.status === 'fulfilled' && result.value) {
            gasMap[chains[i].chainId] = result.value;
          }
        });
        setGasPrices(gasMap);
      }

      setLoading(false);
    }

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  function handleSelect(chainId) {
    if (disabled) return;
    if (multiSelect) {
      const selectedSet = new Set(selected);
      if (selectedSet.has(chainId)) {
        selectedSet.delete(chainId);
      } else {
        selectedSet.add(chainId);
      }
      onChange(Array.from(selectedSet));
    } else {
      onChange(chainId === selected[0] ? [] : [chainId]);
    }
  }

  const selectedSet = new Set(selected);
  const onlineCount = Object.values(chainHealth).filter(h => h.status === 'online').length;
  const totalCount = chains.length;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          {label && <h3 className="text-sm font-medium text-white">{label}</h3>}
          <p className="text-xs text-gray-400 mt-0.5">
            {multiSelect ? 'Select one or more chains' : 'Select a chain'}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Globe size={12} />
          <span>{onlineCount}/{totalCount} online</span>
          {selected.length > 0 && multiSelect && (
            <span className="bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full">
              {selected.length} selected
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-[104px] rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <AnimatePresence>
            {chains.map(chain => (
              <ChainCard
                key={chain.chainId}
                chain={chain}
                health={chainHealth[chain.chainId]}
                gasPrice={gasPrices[chain.chainId]}
                selected={selectedSet.has(chain.chainId)}
                onClick={handleSelect}
                disabled={disabled}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
