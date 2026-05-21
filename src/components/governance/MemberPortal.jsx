import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Users, Shield, ArrowRight, Award, BarChart3,
  RefreshCw, Check, X, Clock,
} from 'lucide-react';
import { useAccount } from 'wagmi';
import { votingEngine } from '../../services/governance/voting-engine';

function ParticipationBadge({ rate }) {
  let color, label;
  if (rate >= 80) { color = 'bg-green-500/20 text-green-400'; label = 'Highly Active'; }
  else if (rate >= 50) { color = 'bg-blue-500/20 text-blue-400'; label = 'Active'; }
  else if (rate >= 20) { color = 'bg-yellow-500/20 text-yellow-400'; label = 'Moderate'; }
  else { color = 'bg-red-500/20 text-red-400'; label = 'Low Activity'; }

  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${color}`}>{label}</span>
  );
}

function MemberCard({ member, isCurrentUser, daoId }) {
  const [expanded, setExpanded] = useState(false);
  const [history, setHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadHistory = async () => {
    if (history) { setExpanded(!expanded); return; }
    setLoadingHistory(true);
    setExpanded(true);
    try {
      const data = await votingEngine.getVotingHistory(member.address, daoId);
      setHistory(data);
    } catch {
      setHistory({ proposals: [] });
    } finally {
      setLoadingHistory(false);
    }
  };

  const participationRate = history
    ? votingEngine.calculateParticipationRate(history)
    : null;

  return (
    <motion.div
      layout
      className={`border rounded-xl overflow-hidden transition-colors ${
        isCurrentUser ? 'border-[#cfb53b]/30 bg-[#cfb53b]/5' : 'border-white/10 bg-white/5'
      }`}
    >
      <div
        className="p-4 flex items-center justify-between cursor-pointer"
        onClick={loadHistory}
      >
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
            isCurrentUser
              ? 'bg-gradient-to-br from-[#cfb53b] to-[#8a7a26] text-black'
              : 'bg-gradient-to-br from-gray-600 to-gray-700 text-white'
          }`}>
            {(member.name || member.address.slice(2, 4)).slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-white">
                {member.name || 'Member'}
              </p>
              {isCurrentUser && (
                <span className="text-xs px-1.5 py-0.5 rounded bg-[#cfb53b]/20 text-[#cfb53b]">You</span>
              )}
              {member.role === 'admin' && (
                <Shield size={12} className="text-[#cfb53b]" />
              )}
            </div>
            <p className="text-xs text-gray-400 font-mono">
              {member.address.slice(0, 6)}...{member.address.slice(-4)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-semibold text-white">{member.votingWeight?.toFixed(1)}%</p>
            <p className="text-xs text-gray-500">voting power</p>
          </div>
          {participationRate !== null && <ParticipationBadge rate={participationRate} />}
        </div>
      </div>

      {expanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="border-t border-white/5"
        >
          {loadingHistory ? (
            <div className="p-4 flex items-center justify-center">
              <RefreshCw size={16} className="text-gray-400 animate-spin" />
            </div>
          ) : (
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center">
                  <p className="text-lg font-bold text-white">{history?.proposals?.length || 0}</p>
                  <p className="text-xs text-gray-400">Eligible Votes</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-green-400">
                    {history?.proposals?.filter(p => p.hasVoted).length || 0}
                  </p>
                  <p className="text-xs text-gray-400">Voted</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-[#cfb53b]">
                    {participationRate !== null ? `${participationRate.toFixed(0)}%` : '—'}
                  </p>
                  <p className="text-xs text-gray-400">Participation</p>
                </div>
              </div>

              {history?.proposals && history.proposals.length > 0 && (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  <p className="text-xs font-semibold text-gray-500 uppercase">Recent Activity</p>
                  {history.proposals.slice(0, 10).map((p, i) => (
                    <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {p.hasVoted ? (
                          <Check size={12} className="text-green-400 flex-shrink-0" />
                        ) : (
                          <X size={12} className="text-gray-500 flex-shrink-0" />
                        )}
                        <span className="text-gray-300 truncate">{p.title || 'Proposal'}</span>
                      </div>
                      {p.hasVoted && (
                        <span className={`ml-2 capitalize ${
                          p.vote === 'for' ? 'text-green-400' : p.vote === 'against' ? 'text-red-400' : 'text-gray-400'
                        }`}>
                          {p.vote}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {member.joinedAt && (
                <p className="text-xs text-gray-500">
                  Member since {new Date(member.joinedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}

export default function MemberPortal({ daoId, dao }) {
  const { address } = useAccount();
  const [delegations, setDelegations] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDelegations = useCallback(async () => {
    if (!address || !daoId) { setLoading(false); return; }
    try {
      const data = await votingEngine.getDelegations(address, daoId);
      setDelegations(data);
    } catch {
      // Non-critical
    } finally {
      setLoading(false);
    }
  }, [address, daoId]);

  useEffect(() => { loadDelegations(); }, [loadDelegations]);

  const members = dao?.members || [];
  const currentMember = members.find(
    m => m.address.toLowerCase() === address?.toLowerCase()
  );

  const sortedMembers = [...members].sort((a, b) => {
    if (a.address.toLowerCase() === address?.toLowerCase()) return -1;
    if (b.address.toLowerCase() === address?.toLowerCase()) return 1;
    return (b.votingWeight || 0) - (a.votingWeight || 0);
  });

  return (
    <div className="space-y-6">
      {currentMember && (
        <div className="bg-gradient-to-r from-[#cfb53b]/10 to-transparent border border-[#cfb53b]/20 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#cfb53b] to-[#8a7a26] flex items-center justify-center text-lg font-bold text-black">
                {(currentMember.name || address.slice(2, 4)).slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-lg font-semibold text-white">{currentMember.name || 'Your Profile'}</p>
                <p className="text-xs text-gray-400 font-mono">
                  {address?.slice(0, 8)}...{address?.slice(-6)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-[#cfb53b]">{currentMember.votingWeight?.toFixed(1)}%</p>
              <p className="text-xs text-gray-400">Voting Power</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white/5 rounded-lg p-3 text-center">
              <Shield size={16} className="text-blue-400 mx-auto mb-1" />
              <p className="text-sm font-semibold text-white capitalize">{currentMember.role || 'member'}</p>
              <p className="text-xs text-gray-500">Role</p>
            </div>
            <div className="bg-white/5 rounded-lg p-3 text-center">
              <BarChart3 size={16} className="text-green-400 mx-auto mb-1" />
              <p className="text-sm font-semibold text-white">{currentMember.votingWeight?.toFixed(1)}%</p>
              <p className="text-xs text-gray-500">Vote Weight</p>
            </div>
            <div className="bg-white/5 rounded-lg p-3 text-center">
              <Award size={16} className="text-purple-400 mx-auto mb-1" />
              <p className="text-sm font-semibold text-white">
                {delegations?.delegatedFrom?.length || 0}
              </p>
              <p className="text-xs text-gray-500">Delegations</p>
            </div>
            <div className="bg-white/5 rounded-lg p-3 text-center">
              <Clock size={16} className="text-[#cfb53b] mx-auto mb-1" />
              <p className="text-sm font-semibold text-white">
                {currentMember.joinedAt
                  ? new Date(currentMember.joinedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
                  : '—'}
              </p>
              <p className="text-xs text-gray-500">Joined</p>
            </div>
          </div>

          {delegations?.delegatedTo && (
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-3 flex items-center gap-2">
              <ArrowRight size={14} className="text-purple-400" />
              <span className="text-sm text-purple-300">
                You delegated your vote to{' '}
                <span className="font-mono">
                  {delegations.delegatedTo.slice(0, 6)}...{delegations.delegatedTo.slice(-4)}
                </span>
              </span>
            </div>
          )}

          {delegations?.delegatedFrom?.length > 0 && (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
              <div className="flex items-center gap-2 text-sm text-blue-300 mb-2">
                <Users size={14} />
                <span>Votes delegated to you:</span>
              </div>
              <div className="space-y-1">
                {delegations.delegatedFrom.map((addr, i) => (
                  <span key={i} className="text-xs text-gray-400 font-mono block">
                    {addr.slice(0, 6)}...{addr.slice(-4)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
            <Users size={16} />
            All Members ({members.length})
          </h3>
        </div>
        <div className="space-y-2">
          {sortedMembers.map(member => (
            <MemberCard
              key={member.address}
              member={member}
              isCurrentUser={member.address.toLowerCase() === address?.toLowerCase()}
              daoId={daoId}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
