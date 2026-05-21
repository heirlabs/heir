import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRightLeft, Clock, Shield, DollarSign, ChevronDown,
  Loader2, CheckCircle, XCircle, ArrowRight, History, Zap,
} from 'lucide-react';
import { bridgeService, BRIDGE_PROVIDERS, BRIDGE_STATUS } from '../../services/crosschain/bridge-service.js';
import { CHAIN_CONFIGS } from '../../services/crosschain/chain-adapter.js';

const STATUS_COLORS = {
  [BRIDGE_STATUS.PENDING]: 'text-gray-400',
  [BRIDGE_STATUS.INITIATED]: 'text-blue-400',
  [BRIDGE_STATUS.SOURCE_CONFIRMED]: 'text-blue-300',
  [BRIDGE_STATUS.IN_TRANSIT]: 'text-yellow-400',
  [BRIDGE_STATUS.DESTINATION_PENDING]: 'text-purple-400',
  [BRIDGE_STATUS.COMPLETED]: 'text-green-400',
  [BRIDGE_STATUS.FAILED]: 'text-red-400',
  [BRIDGE_STATUS.REFUNDED]: 'text-orange-400',
};

function ChainDropdown({ value, onChange, label, excludeChain }) {
  const [open, setOpen] = useState(false);
  const chains = Object.values(CHAIN_CONFIGS).filter(c => c.chainId !== excludeChain);
  const selected = CHAIN_CONFIGS[value];

  return (
    <div className="relative">
      <label className="text-[10px] text-gray-500 uppercase tracking-wider mb-1 block">{label}</label>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg hover:bg-white/8 transition-colors"
      >
        <div className="flex items-center gap-2">
          {selected ? (
            <>
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                style={{ backgroundColor: `${selected.color}30`, color: selected.color }}
              >
                {selected.name.charAt(0)}
              </span>
              <span className="text-sm text-white">{selected.name}</span>
            </>
          ) : (
            <span className="text-sm text-gray-400">Select chain</span>
          )}
        </div>
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute z-20 top-full mt-1 w-full bg-gray-900 border border-white/10 rounded-lg overflow-hidden shadow-xl"
          >
            {chains.map(chain => (
              <button
                key={chain.chainId}
                onClick={() => { onChange(chain.chainId); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-white/5 transition-colors ${
                  chain.chainId === value ? 'bg-blue-500/10' : ''
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                  style={{ backgroundColor: `${chain.color}30`, color: chain.color }}
                >
                  {chain.name.charAt(0)}
                </span>
                <span className="text-sm text-white">{chain.name}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RouteComparison({ estimates, selectedProvider, onSelect }) {
  if (!estimates || estimates.length === 0) return null;

  return (
    <div className="space-y-2">
      <h4 className="text-xs text-gray-400 font-medium">Available Routes</h4>
      {estimates.map(est => (
        <motion.button
          key={est.provider}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => onSelect(est.provider)}
          className={`w-full text-left p-3 rounded-lg border transition-all ${
            selectedProvider === est.provider
              ? 'border-blue-500 bg-blue-500/10'
              : 'border-white/10 bg-white/[0.03] hover:bg-white/5'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-white">{est.providerName}</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Clock size={10} />
                {est.estimatedTimeFormatted}
              </span>
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Shield size={10} />
                {Math.round(est.reliability * 100)}%
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-400">
              Fee: <span className="text-white">{est.totalFee}</span> ({est.feePercent}%)
            </span>
            <span className="text-gray-400">
              Receive: <span className="text-green-400">{Number(est.amountReceived).toFixed(4)}</span>
            </span>
          </div>
        </motion.button>
      ))}
    </div>
  );
}

function BridgeProgress({ bridge }) {
  const [tracked, setTracked] = useState(bridge);

  useEffect(() => {
    if (!bridge) return;
    const interval = setInterval(async () => {
      const updated = await bridgeService.trackBridge(bridge.id).catch(() => null);
      if (updated) setTracked(updated);
      if (updated?.status === BRIDGE_STATUS.COMPLETED || updated?.status === BRIDGE_STATUS.FAILED) {
        clearInterval(interval);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [bridge?.id]);

  if (!tracked) return null;

  const progress = tracked.progress || 0;
  const isComplete = tracked.status === BRIDGE_STATUS.COMPLETED;
  const isFailed = tracked.status === BRIDGE_STATUS.FAILED;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-4 rounded-xl border ${
        isComplete ? 'border-green-500/30 bg-green-500/5' :
        isFailed ? 'border-red-500/30 bg-red-500/5' :
        'border-white/10 bg-white/5'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {isComplete ? <CheckCircle size={16} className="text-green-400" /> :
           isFailed ? <XCircle size={16} className="text-red-400" /> :
           <Loader2 size={16} className="text-blue-400 animate-spin" />}
          <span className={`text-sm font-medium ${STATUS_COLORS[tracked.status] || 'text-gray-400'}`}>
            {tracked.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
          </span>
        </div>
        {tracked.remainingSeconds > 0 && (
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <Clock size={10} />
            ~{formatSeconds(tracked.remainingSeconds)} remaining
          </span>
        )}
      </div>

      <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden mb-3">
        <motion.div
          className={`h-full rounded-full ${
            isComplete ? 'bg-green-500' : isFailed ? 'bg-red-500' : 'bg-blue-500'
          }`}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>{CHAIN_CONFIGS[tracked.fromChain]?.name || tracked.fromChain}</span>
        <ArrowRight size={12} />
        <span>{CHAIN_CONFIGS[tracked.toChain]?.name || tracked.toChain}</span>
      </div>

      <div className="mt-3 space-y-1">
        {tracked.statusHistory?.slice(-3).map((entry, i) => (
          <div key={i} className="flex items-center gap-2 text-[10px] text-gray-500">
            <span className="w-1 h-1 rounded-full bg-gray-600" />
            <span>{entry.detail}</span>
            <span className="ml-auto">{new Date(entry.timestamp).toLocaleTimeString()}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function BridgeHistoryList({ address }) {
  const history = bridgeService.getBridgeHistory(address);

  if (history.length === 0) {
    return (
      <div className="text-center py-6">
        <History size={24} className="mx-auto text-gray-600 mb-2" />
        <p className="text-xs text-gray-500">No bridge history yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {history.slice(0, 10).map(tx => (
        <div key={tx.id} className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.03]">
          <div className="flex items-center gap-2">
            <ArrowRightLeft size={12} className="text-gray-500" />
            <div>
              <p className="text-xs text-white">
                {CHAIN_CONFIGS[tx.fromChain]?.name} → {CHAIN_CONFIGS[tx.toChain]?.name}
              </p>
              <p className="text-[10px] text-gray-500">{tx.provider}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-white">{Number(tx.amount).toFixed(4)}</p>
            <p className={`text-[10px] ${STATUS_COLORS[tx.status] || 'text-gray-500'}`}>
              {tx.status}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function BridgeInterface({ estateId, ownerAddress }) {
  const [fromChain, setFromChain] = useState(null);
  const [toChain, setToChain] = useState(null);
  const [amount, setAmount] = useState('');
  const [asset, setAsset] = useState('ETH');
  const [estimates, setEstimates] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [activeBridge, setActiveBridge] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [initiating, setInitiating] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState(null);

  const canEstimate = fromChain && toChain && amount && Number(amount) > 0;

  const handleEstimate = useCallback(async () => {
    if (!canEstimate) return;
    setEstimating(true);
    setError(null);
    setEstimates(null);

    const result = await bridgeService.estimateBridgeCost(
      { symbol: asset, amount },
      fromChain,
      toChain,
    ).catch(err => { setError(err.message); return null; });

    if (result) {
      setEstimates(result);
      setSelectedProvider(result.cheapest);
    }
    setEstimating(false);
  }, [fromChain, toChain, amount, asset, canEstimate]);

  useEffect(() => {
    if (canEstimate) {
      const timer = setTimeout(handleEstimate, 600);
      return () => clearTimeout(timer);
    }
    setEstimates(null);
  }, [fromChain, toChain, amount]);

  async function handleInitiateBridge() {
    if (!selectedProvider || !estimates) return;
    setInitiating(true);
    setError(null);

    const bridge = await bridgeService.initiateBridge({
      asset,
      fromChain,
      toChain,
      amount,
      recipientAddress: ownerAddress,
      provider: selectedProvider,
    }).catch(err => { setError(err.message); return null; });

    if (bridge) {
      setActiveBridge(bridge);
    }
    setInitiating(false);
  }

  function swapChains() {
    const tmp = fromChain;
    setFromChain(toChain);
    setToChain(tmp);
    setEstimates(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-white flex items-center gap-2">
          <ArrowRightLeft size={14} className="text-blue-400" />
          Bridge Assets
        </h3>
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="text-xs text-gray-400 hover:text-gray-300 flex items-center gap-1"
        >
          <History size={12} />
          {showHistory ? 'Bridge' : 'History'}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {showHistory ? (
          <motion.div
            key="history"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white/5 border border-white/10 rounded-xl p-4"
          >
            <BridgeHistoryList address={ownerAddress} />
          </motion.div>
        ) : (
          <motion.div
            key="bridge"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-4">
              <div className="grid grid-cols-[1fr,auto,1fr] items-end gap-3">
                <ChainDropdown
                  value={fromChain}
                  onChange={setFromChain}
                  label="From"
                  excludeChain={toChain}
                />
                <button
                  onClick={swapChains}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors mb-0.5"
                >
                  <ArrowRightLeft size={14} className="text-gray-400" />
                </button>
                <ChainDropdown
                  value={toChain}
                  onChange={setToChain}
                  label="To"
                  excludeChain={fromChain}
                />
              </div>

              <div>
                <label className="text-[10px] text-gray-500 uppercase tracking-wider mb-1 block">Amount</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    placeholder="0.00"
                    min="0"
                    step="any"
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50"
                  />
                  <select
                    value={asset}
                    onChange={e => setAsset(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  >
                    <option value="ETH">ETH</option>
                    <option value="USDC">USDC</option>
                    <option value="USDT">USDT</option>
                    <option value="MATIC">MATIC</option>
                    <option value="SOL">SOL</option>
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-400">
                {error}
              </div>
            )}

            {estimating && (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-gray-400">
                <Loader2 size={14} className="animate-spin" />
                Estimating routes...
              </div>
            )}

            {estimates && !estimating && (
              <RouteComparison
                estimates={estimates.estimates}
                selectedProvider={selectedProvider}
                onSelect={setSelectedProvider}
              />
            )}

            {estimates && selectedProvider && !activeBridge && (
              <motion.button
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={handleInitiateBridge}
                disabled={initiating}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {initiating ? (
                  <><Loader2 size={14} className="animate-spin" /> Initiating Bridge...</>
                ) : (
                  <><Zap size={14} /> Bridge {amount} {asset}</>
                )}
              </motion.button>
            )}

            {activeBridge && <BridgeProgress bridge={activeBridge} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function formatSeconds(s) {
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  return `${(s / 3600).toFixed(1)}h`;
}
