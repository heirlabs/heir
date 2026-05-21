import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Wallet,
  TrendingUp,
  Download,
  ExternalLink,
  Target,
  Sparkles,
  ArrowUpRight,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { ELYSIUM_CONFIG, calculateProjectedYield } from '../../config/elysium';

const SavingsProgress = ({
  formData,
  vaultAddress,
  vaultBalance = 0,
  chain = 'base',
  onDownloadPDF,
  yieldData = null, // Optional: real-time yield data from useYieldRate hook
  onRefreshYield = null // Optional: callback to refresh yield data
}) => {
  const configYieldInfo = ELYSIUM_CONFIG.yieldSources[chain] || ELYSIUM_CONFIG.yieldSources.base;

  // Use real-time yield data if available, otherwise fall back to config
  const yieldInfo = yieldData ? {
    ...configYieldInfo,
    estimatedAPY: yieldData.apy,
    isFallback: yieldData.isFallback,
    source: yieldData.source,
    lastUpdated: yieldData.lastUpdated
  } : {
    ...configYieldInfo,
    isFallback: true,
    source: 'config'
  };

  const progressPercent = useMemo(() => {
    if (!formData.savingsGoal || formData.savingsGoal === 0) return 0;
    return Math.min(100, (vaultBalance / formData.savingsGoal) * 100);
  }, [vaultBalance, formData.savingsGoal]);

  const projectedYield = useMemo(() =>
    calculateProjectedYield(vaultBalance, yieldInfo.estimatedAPY, 12),
    [vaultBalance, yieldInfo.estimatedAPY]
  );

  const remainingAmount = Math.max(0, (formData.savingsGoal || 0) - vaultBalance);

  const formatAddress = (addr) => {
    if (!addr) return 'Not connected';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const getExplorerUrl = (address, chainName) => {
    const explorers = {
      base: `https://basescan.org/address/${address}`,
      solana: `https://solscan.io/account/${address}`,
      ton: `https://tonscan.org/address/${address}`
    };
    return explorers[chainName] || explorers.base;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-serif mb-2" style={{ color: 'var(--color-text)' }}>Funeral Savings Progress</h2>
        <p className="text-zinc-400">Track your progress toward your funeral funding goal</p>
      </div>

      {/* Vault Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-6"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Wallet className="text-emerald-400" size={20} />
            <h3 className="text-lg font-medium" style={{ color: 'var(--color-text)' }}>Your Estate Vault</h3>
          </div>
          <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-sm rounded-full capitalize">
            {chain}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <code className="text-zinc-400 text-sm">{formatAddress(vaultAddress)}</code>
          {vaultAddress && (
            <a
              href={getExplorerUrl(vaultAddress, chain)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 text-sm"
            >
              View on Explorer
              <ExternalLink size={14} />
            </a>
          )}
        </div>
      </motion.div>

      {/* Progress Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl p-6"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center gap-2 mb-6">
          <Target className="text-emerald-400" size={20} />
          <h3 className="text-lg font-medium" style={{ color: 'var(--color-text)' }}>Savings Progress</h3>
        </div>

        {/* Balance Display */}
        <div className="text-center mb-6">
          <p className="text-zinc-400 text-sm mb-1">Current Balance</p>
          <p className="text-4xl font-bold" style={{ color: 'var(--color-text)' }}>
            ${vaultBalance.toLocaleString()}
          </p>
          <p className="text-zinc-500 text-sm mt-1">
            {yieldInfo.asset} in vault
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-zinc-400">Progress</span>
            <span className="text-emerald-400">{progressPercent.toFixed(1)}%</span>
          </div>
          <div className="h-4 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
            />
          </div>
          <div className="flex justify-between text-xs mt-2">
            <span className="text-zinc-500">$0</span>
            <span className="text-zinc-500">Goal: ${(formData.savingsGoal || 0).toLocaleString()}</span>
          </div>
        </div>

        {/* Remaining Amount */}
        {remainingAmount > 0 && (
          <div className="text-center py-3 rounded-xl" style={{ background: 'var(--color-surface)' }}>
            <p className="text-zinc-400 text-sm">
              <span className="text-amber-400 font-medium">${remainingAmount.toLocaleString()}</span>
              {' '}remaining to reach your goal
            </p>
          </div>
        )}

        {progressPercent >= 100 && (
          <div className="text-center py-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
            <div className="flex items-center justify-center gap-2 text-emerald-400">
              <Sparkles size={18} />
              <span className="font-medium">Goal reached! Your funeral is fully funded.</span>
            </div>
          </div>
        )}
      </motion.div>

      {/* Yield Projection Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-2xl p-6"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="text-emerald-400" size={20} />
            <h3 className="text-lg font-medium" style={{ color: 'var(--color-text)' }}>Yield Projection</h3>
          </div>
          {onRefreshYield && (
            <button
              onClick={onRefreshYield}
              className="p-2 text-zinc-400 hover:text-emerald-400 hover:bg-zinc-700/50 rounded-lg transition-colors"
              title="Refresh yield data"
            >
              <RefreshCw size={16} />
            </button>
          )}
        </div>

        {/* Fallback Warning */}
        {yieldInfo.isFallback && (
          <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-2">
            <AlertCircle size={16} className="text-amber-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <p className="text-amber-400 font-medium">Using Estimated APY</p>
              <p className="text-amber-300/70 text-xs mt-0.5">
                Live rate unavailable. Showing conservative estimate based on historical data.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl p-4" style={{ background: 'var(--color-surface)' }}>
            <div className="flex items-center gap-2">
              <p className="text-zinc-400 text-sm">Current APY</p>
              {yieldInfo.isFallback && (
                <span className="px-1.5 py-0.5 text-[10px] bg-amber-500/20 text-amber-400 rounded">
                  EST
                </span>
              )}
            </div>
            <p className="text-2xl font-bold text-emerald-400">
              {yieldInfo.estimatedAPY}%
            </p>
            <p className="text-zinc-500 text-xs mt-1">via {yieldInfo.protocol}</p>
          </div>

          <div className="rounded-xl p-4" style={{ background: 'var(--color-surface)' }}>
            <p className="text-zinc-400 text-sm">Est. Yield (12 mo)</p>
            <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
              +${projectedYield.toLocaleString()}
            </p>
            <p className="text-zinc-500 text-xs mt-1">at current balance</p>
          </div>
        </div>

        {/* Data source and timestamp */}
        {yieldInfo.lastUpdated && !yieldInfo.isFallback && (
          <p className="mt-3 text-zinc-500 text-xs text-center">
            Last updated: {new Date(yieldInfo.lastUpdated).toLocaleString()}
          </p>
        )}

        <a
          href={yieldInfo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center justify-center gap-2 text-emerald-400 hover:text-emerald-300 text-sm"
        >
          View {yieldInfo.protocol}
          <ArrowUpRight size={14} />
        </a>
      </motion.div>

      {/* Action Buttons */}
      <div className="flex gap-4 pt-4">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onDownloadPDF}
          className="flex-1 py-4 rounded-xl font-medium text-lg transition-colors flex items-center justify-center gap-2" style={{ border: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          <Download size={20} />
          Download Plan PDF
        </motion.button>

        {vaultAddress && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => window.open(getExplorerUrl(vaultAddress, chain), '_blank')}
            className="flex-1 py-4 rounded-xl font-medium text-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2"
          >
            <Wallet size={20} />
            Deposit More
          </motion.button>
        )}
      </div>

      {/* Funeral Plan Summary */}
      {formData.serviceType && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-2xl p-6" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        >
          <h4 className="font-medium mb-4" style={{ color: 'var(--color-text)' }}>Your Funeral Plan</h4>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-zinc-500">Service Type</p>
              <p className="text-zinc-300 capitalize">{formData.serviceType}</p>
            </div>
            <div>
              <p className="text-zinc-500">Ceremony Style</p>
              <p className="text-zinc-300 capitalize">{formData.ceremonyStyle}</p>
            </div>
            <div>
              <p className="text-zinc-500">Budget Tier</p>
              <p className="text-zinc-300 capitalize">{formData.budgetTier}</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default SavingsProgress;
