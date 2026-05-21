import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft, ThumbsUp, ThumbsDown, MinusCircle, Clock,
  CheckCircle, XCircle, AlertTriangle, User, Shield,
} from 'lucide-react';
import { useAccount } from 'wagmi';
import {
  proposalSystem,
  PROPOSAL_STATES,
  VOTE_OPTIONS,
  PROPOSAL_TYPE_CONFIGS,
} from '../../services/governance/proposal-system';
import { votingEngine } from '../../services/governance/voting-engine';
import VotingInterface from './VotingInterface';

const STATE_CONFIGS = {
  [PROPOSAL_STATES.PENDING]: { icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-500/10', label: 'Pending' },
  [PROPOSAL_STATES.ACTIVE]: { icon: Shield, color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'Active' },
  [PROPOSAL_STATES.SUCCEEDED]: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/10', label: 'Succeeded' },
  [PROPOSAL_STATES.DEFEATED]: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Defeated' },
  [PROPOSAL_STATES.QUEUED]: { icon: Clock, color: 'text-purple-400', bg: 'bg-purple-500/10', label: 'Queued' },
  [PROPOSAL_STATES.EXECUTED]: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', label: 'Executed' },
  [PROPOSAL_STATES.CANCELLED]: { icon: XCircle, color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Cancelled' },
  [PROPOSAL_STATES.EXPIRED]: { icon: Clock, color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Expired' },
};

function formatDuration(seconds) {
  if (seconds <= 0) return '0s';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function VoteProgressBar({ votesFor, votesAgainst, votesAbstain, totalVotingPower }) {
  const total = votesFor + votesAgainst + votesAbstain;
  const forPct = total > 0 ? (votesFor / total) * 100 : 0;
  const againstPct = total > 0 ? (votesAgainst / total) * 100 : 0;
  const abstainPct = total > 0 ? (votesAbstain / total) * 100 : 0;
  const participationPct = totalVotingPower > 0 ? (total / totalVotingPower) * 100 : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>Participation: {participationPct.toFixed(1)}%</span>
        <span>{total} / {totalVotingPower} votes</span>
      </div>
      <div className="h-4 rounded-full bg-white/5 overflow-hidden flex">
        {forPct > 0 && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${forPct}%` }}
            transition={{ duration: 0.6 }}
            className="bg-green-500 h-full"
          />
        )}
        {abstainPct > 0 && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${abstainPct}%` }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="bg-gray-500 h-full"
          />
        )}
        {againstPct > 0 && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${againstPct}%` }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-red-500 h-full"
          />
        )}
      </div>
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
          <span className="text-green-400">For {forPct.toFixed(1)}%</span>
          <span className="text-gray-500">({votesFor})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-gray-500" />
          <span className="text-gray-400">Abstain {abstainPct.toFixed(1)}%</span>
          <span className="text-gray-500">({votesAbstain})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
          <span className="text-red-400">Against {againstPct.toFixed(1)}%</span>
          <span className="text-gray-500">({votesAgainst})</span>
        </div>
      </div>
    </div>
  );
}

export default function ProposalDetail({ proposal, daoId, onBack, onVoteCast }) {
  const { address } = useAccount();
  const [votes, setVotes] = useState([]);
  const [votingPower, setVotingPower] = useState(null);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState(null);

  const state = proposalSystem.getProposalState(proposal);
  const stateConfig = STATE_CONFIGS[state] || STATE_CONFIGS[PROPOSAL_STATES.PENDING];
  const StateIcon = stateConfig.icon;
  const timeRemaining = proposalSystem.getTimeRemaining(proposal);
  const tally = votingEngine.tallyVotes(proposal);
  const typeConfig = PROPOSAL_TYPE_CONFIGS[proposal.type];

  const hasVoted = votes.some(
    v => v.voterAddress?.toLowerCase() === address?.toLowerCase()
  );
  const canVote = state === PROPOSAL_STATES.ACTIVE && address && !hasVoted;
  const canExecute = state === PROPOSAL_STATES.SUCCEEDED || (state === PROPOSAL_STATES.QUEUED && proposal.queuedAt);

  const loadVotes = useCallback(async () => {
    setLoading(true);
    try {
      const [voteData, powerData] = await Promise.all([
        proposalSystem.getVotes(proposal.id),
        address ? votingEngine.calculateVotingPower(address, daoId, proposal.snapshotBlock) : null,
      ]);
      setVotes(voteData.votes || []);
      if (powerData) setVotingPower(powerData);
    } catch (err) {
      console.error('Failed to load votes:', err.message);
    } finally {
      setLoading(false);
    }
  }, [proposal.id, address, daoId]);

  useEffect(() => { loadVotes(); }, [loadVotes]);

  const handleVoteCast = async () => {
    proposalSystem.clearCache();
    await loadVotes();
    onVoteCast();
  };

  const handleExecute = async () => {
    setExecuting(true);
    setError(null);
    try {
      if (state === PROPOSAL_STATES.SUCCEEDED) {
        await proposalSystem.queueProposal(proposal.id);
      } else {
        await proposalSystem.executeProposal(proposal.id);
      }
      onVoteCast();
    } catch (err) {
      setError(err.message);
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-gray-400 hover:text-white transition-colors"
      >
        <ChevronLeft size={16} />
        Back to proposals
      </button>

      <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full ${stateConfig.bg} ${stateConfig.color}`}>
                <StateIcon size={12} />
                {stateConfig.label}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-gray-300 capitalize">
                {proposal.type}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-gray-300 capitalize">
                {proposal.category?.replace('_', ' ')}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white">{proposal.title}</h2>
          </div>
          {timeRemaining.seconds > 0 && (
            <div className="text-right">
              <p className="text-xs text-gray-400">{timeRemaining.label}</p>
              <p className="text-lg font-mono text-white">{formatDuration(timeRemaining.seconds)}</p>
            </div>
          )}
        </div>

        <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
          {proposal.description}
        </p>

        <div className="flex items-center gap-2 text-xs text-gray-400">
          <User size={12} />
          <span>Proposed by</span>
          <span className="font-mono text-gray-300">
            {proposal.proposerAddress?.slice(0, 6)}...{proposal.proposerAddress?.slice(-4)}
          </span>
          {proposal.createdAt && (
            <>
              <span className="text-gray-600">|</span>
              <span>{new Date(proposal.createdAt * 1000).toLocaleDateString()}</span>
            </>
          )}
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-gray-300">Voting Results</h3>
        <VoteProgressBar
          votesFor={proposal.votesFor || 0}
          votesAgainst={proposal.votesAgainst || 0}
          votesAbstain={proposal.votesAbstain || 0}
          totalVotingPower={proposal.totalVotingPower || 1}
        />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-white/10">
          <div>
            <p className="text-xs text-gray-400">Quorum</p>
            <p className={`text-sm font-medium ${tally.quorum.reached ? 'text-green-400' : 'text-yellow-400'}`}>
              {tally.quorum.current.toFixed(1)}% / {tally.quorum.required}%
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Approval</p>
            <p className="text-sm font-medium text-white">{tally.forPercent.toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Threshold</p>
            <p className="text-sm text-white">{proposal.approvalThreshold || typeConfig?.approvalThreshold || 50}%</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Result</p>
            <p className={`text-sm font-medium ${tally.passed ? 'text-green-400' : 'text-red-400'}`}>
              {tally.passed ? 'Passing' : 'Failing'}
            </p>
          </div>
        </div>
      </div>

      {canVote && (
        <VotingInterface
          proposalId={proposal.id}
          daoId={daoId}
          votingPower={votingPower}
          onVoteCast={handleVoteCast}
        />
      )}

      {hasVoted && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 flex items-center gap-3">
          <CheckCircle size={18} className="text-green-400" />
          <p className="text-sm text-green-300">You have already voted on this proposal.</p>
        </div>
      )}

      {canExecute && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          {error && (
            <div className="mb-3 text-sm text-red-300">
              <AlertTriangle size={14} className="inline mr-1" />
              {error}
            </div>
          )}
          <button
            onClick={handleExecute}
            disabled={executing}
            className="w-full px-4 py-3 bg-[#cfb53b] text-black rounded-lg font-medium hover:bg-[#d4be5a] transition-colors disabled:opacity-50"
          >
            {executing
              ? 'Processing...'
              : state === PROPOSAL_STATES.SUCCEEDED
                ? 'Queue for Execution'
                : 'Execute Proposal'}
          </button>
        </div>
      )}

      {proposal.actions && proposal.actions.length > 0 && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-gray-300">Actions ({proposal.actions.length})</h3>
          {proposal.actions.map((action, i) => (
            <div key={action.id || i} className="flex items-start gap-3 p-3 bg-white/5 rounded-lg">
              <span className="text-xs font-mono text-gray-500 mt-0.5">#{i + 1}</span>
              <div>
                <p className="text-sm text-white">{action.description}</p>
                {action.target && (
                  <p className="text-xs text-gray-400 font-mono mt-0.5">
                    Target: {action.target}
                  </p>
                )}
                {action.value && (
                  <p className="text-xs text-gray-400 mt-0.5">Value: {action.value}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {votes.length > 0 && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-gray-300">Votes ({votes.length})</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {votes.map((vote, i) => {
              const voteIcon = vote.vote === VOTE_OPTIONS.FOR
                ? <ThumbsUp size={14} className="text-green-400" />
                : vote.vote === VOTE_OPTIONS.AGAINST
                  ? <ThumbsDown size={14} className="text-red-400" />
                  : <MinusCircle size={14} className="text-gray-400" />;

              return (
                <div key={i} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                  <div className="flex items-center gap-2">
                    {voteIcon}
                    <span className="text-sm text-gray-300 font-mono">
                      {vote.voterAddress?.slice(0, 6)}...{vote.voterAddress?.slice(-4)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {vote.reason && (
                      <span className="text-xs text-gray-500 max-w-[200px] truncate">
                        {vote.reason}
                      </span>
                    )}
                    <span className="text-xs text-gray-400">
                      {vote.weight?.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white/5 border border-white/10 rounded-xl p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Timeline</h3>
        <div className="space-y-3">
          {[
            { label: 'Created', time: proposal.createdAt, done: true },
            { label: 'Voting Started', time: proposal.createdAt + (proposal.votingDelay || 0), done: state !== PROPOSAL_STATES.PENDING },
            { label: 'Voting Ends', time: proposal.createdAt + (proposal.votingDelay || 0) + proposal.votingPeriod, done: ![PROPOSAL_STATES.PENDING, PROPOSAL_STATES.ACTIVE].includes(state) },
            proposal.queuedAt && { label: 'Queued', time: proposal.queuedAt, done: true },
            proposal.executedAt && { label: 'Executed', time: proposal.executedAt, done: true },
          ].filter(Boolean).map((event, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full ${event.done ? 'bg-[#cfb53b]' : 'bg-gray-600'}`} />
              <span className="text-sm text-gray-300 w-32">{event.label}</span>
              <span className="text-xs text-gray-500">
                {event.time ? new Date(event.time * 1000).toLocaleString() : '—'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
