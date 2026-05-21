import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ThumbsUp, ThumbsDown, MinusCircle, Shield, Users, ArrowRight,
} from 'lucide-react';
import { useAccount } from 'wagmi';
import { proposalSystem, VOTE_OPTIONS } from '../../services/governance/proposal-system';
import { votingEngine } from '../../services/governance/voting-engine';

const VOTE_CONFIGS = [
  {
    value: VOTE_OPTIONS.FOR,
    label: 'For',
    icon: ThumbsUp,
    color: 'border-green-500 bg-green-500/10 text-green-400',
    activeColor: 'border-green-500 bg-green-500/20 text-green-300 ring-2 ring-green-500/30',
  },
  {
    value: VOTE_OPTIONS.AGAINST,
    label: 'Against',
    icon: ThumbsDown,
    color: 'border-red-500/30 bg-red-500/10 text-red-400',
    activeColor: 'border-red-500 bg-red-500/20 text-red-300 ring-2 ring-red-500/30',
  },
  {
    value: VOTE_OPTIONS.ABSTAIN,
    label: 'Abstain',
    icon: MinusCircle,
    color: 'border-gray-500/30 bg-gray-500/10 text-gray-400',
    activeColor: 'border-gray-500 bg-gray-500/20 text-gray-300 ring-2 ring-gray-500/30',
  },
];

export default function VotingInterface({ proposalId, daoId, votingPower, onVoteCast }) {
  const { address } = useAccount();
  const [selectedVote, setSelectedVote] = useState(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [delegations, setDelegations] = useState(null);
  const [showDelegate, setShowDelegate] = useState(false);
  const [delegateAddress, setDelegateAddress] = useState('');
  const [delegating, setDelegating] = useState(false);

  const loadDelegations = useCallback(async () => {
    if (!address || !daoId) return;
    try {
      const data = await votingEngine.getDelegations(address, daoId);
      setDelegations(data);
    } catch {
      // Non-critical
    }
  }, [address, daoId]);

  useEffect(() => { loadDelegations(); }, [loadDelegations]);

  const handleVote = async () => {
    if (!selectedVote || !address) return;
    setSubmitting(true);
    setError(null);
    try {
      await proposalSystem.castVote(proposalId, address, selectedVote, reason);
      setSuccess(true);
      onVoteCast();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelegate = async () => {
    if (!delegateAddress || !address) return;
    if (!/^0x[a-fA-F0-9]{40}$/.test(delegateAddress)) {
      setError('Invalid delegate address');
      return;
    }
    setDelegating(true);
    setError(null);
    try {
      await votingEngine.delegate(address, delegateAddress, daoId);
      setShowDelegate(false);
      setDelegateAddress('');
      await loadDelegations();
    } catch (err) {
      setError(err.message);
    } finally {
      setDelegating(false);
    }
  };

  const handleUndelegate = async () => {
    if (!address) return;
    setDelegating(true);
    setError(null);
    try {
      await votingEngine.undelegate(address, daoId);
      await loadDelegations();
    } catch (err) {
      setError(err.message);
    } finally {
      setDelegating(false);
    }
  };

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-green-500/10 border border-green-500/20 rounded-xl p-6 text-center"
      >
        <ThumbsUp size={32} className="text-green-400 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-white mb-1">Vote Submitted</h3>
        <p className="text-sm text-gray-400">
          You voted <span className="text-green-300 font-medium capitalize">{selectedVote}</span> with{' '}
          {votingPower?.power?.toFixed(1) || '—'}% voting power.
        </p>
      </motion.div>
    );
  }

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
          <Shield size={16} className="text-[#cfb53b]" />
          Cast Your Vote
        </h3>
        {votingPower && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">Your power:</span>
            <span className="text-sm font-semibold text-[#cfb53b]">
              {votingPower.power?.toFixed(1) || 0}%
            </span>
          </div>
        )}
      </div>

      {delegations?.delegatedTo && (
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <ArrowRight size={14} className="text-purple-400" />
            <span className="text-purple-300">
              Delegated to {delegations.delegatedTo.slice(0, 6)}...{delegations.delegatedTo.slice(-4)}
            </span>
          </div>
          <button
            onClick={handleUndelegate}
            disabled={delegating}
            className="text-xs text-purple-400 hover:text-purple-300"
          >
            {delegating ? 'Removing...' : 'Remove'}
          </button>
        </div>
      )}

      {delegations?.delegatedFrom?.length > 0 && (
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
          <div className="flex items-center gap-2 text-sm text-blue-300">
            <Users size={14} />
            <span>
              {delegations.delegatedFrom.length} member{delegations.delegatedFrom.length > 1 ? 's' : ''} delegated to you
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {VOTE_CONFIGS.map(config => {
          const Icon = config.icon;
          const isSelected = selectedVote === config.value;
          return (
            <motion.button
              key={config.value}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedVote(config.value)}
              className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                isSelected ? config.activeColor : config.color
              }`}
            >
              <Icon size={24} />
              <span className="text-sm font-medium">{config.label}</span>
            </motion.button>
          );
        })}
      </div>

      <div>
        <label className="block text-xs text-gray-400 mb-1">Reason (optional)</label>
        <textarea
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="Share your reasoning..."
          rows={2}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-[#cfb53b] resize-none"
          maxLength={500}
        />
      </div>

      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}

      <div className="flex items-center justify-between">
        <button
          onClick={() => setShowDelegate(!showDelegate)}
          className="text-xs text-gray-400 hover:text-white transition-colors"
        >
          {showDelegate ? 'Hide delegation' : 'Delegate vote'}
        </button>
        <button
          onClick={handleVote}
          disabled={!selectedVote || submitting}
          className="px-6 py-2.5 bg-[#cfb53b] text-black rounded-lg font-medium text-sm hover:bg-[#d4be5a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? 'Submitting...' : 'Submit Vote'}
        </button>
      </div>

      {showDelegate && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="border-t border-white/10 pt-4 space-y-3"
        >
          <p className="text-xs text-gray-400">
            Delegate your voting power to another member. They will vote on your behalf.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={delegateAddress}
              onChange={e => setDelegateAddress(e.target.value)}
              placeholder="Delegate address (0x...)"
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-[#cfb53b]"
            />
            <button
              onClick={handleDelegate}
              disabled={delegating || !delegateAddress}
              className="px-4 py-2 bg-purple-500/20 text-purple-300 rounded-lg text-sm hover:bg-purple-500/30 transition-colors disabled:opacity-50"
            >
              {delegating ? 'Delegating...' : 'Delegate'}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
