import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, FileText, Wallet, Activity, Plus, RefreshCw,
  ChevronRight, Clock, CheckCircle, AlertTriangle, Shield,
} from 'lucide-react';
import { useAccount } from 'wagmi';
import { daoFactory } from '../../services/governance/dao-factory';
import { proposalSystem, PROPOSAL_STATES } from '../../services/governance/proposal-system';
import ProposalDetail from './ProposalDetail';
import TreasuryOverview from './TreasuryOverview';
import MemberPortal from './MemberPortal';
import ProposalCreator from './ProposalCreator';
import DAOCreationWizard from './DAOCreationWizard';

const STATE_BADGE_STYLES = {
  [PROPOSAL_STATES.PENDING]: 'bg-yellow-500/20 text-yellow-300',
  [PROPOSAL_STATES.ACTIVE]: 'bg-blue-500/20 text-blue-300',
  [PROPOSAL_STATES.SUCCEEDED]: 'bg-green-500/20 text-green-300',
  [PROPOSAL_STATES.DEFEATED]: 'bg-red-500/20 text-red-300',
  [PROPOSAL_STATES.QUEUED]: 'bg-purple-500/20 text-purple-300',
  [PROPOSAL_STATES.EXECUTED]: 'bg-emerald-500/20 text-emerald-300',
  [PROPOSAL_STATES.CANCELLED]: 'bg-gray-500/20 text-gray-400',
  [PROPOSAL_STATES.EXPIRED]: 'bg-gray-500/20 text-gray-400',
};

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon size={18} />
        </div>
        <div>
          <p className="text-xs text-gray-400">{label}</p>
          <p className="text-lg font-semibold text-white">{value}</p>
        </div>
      </div>
    </div>
  );
}

function ProposalRow({ proposal, onClick }) {
  const state = proposalSystem.getProposalState(proposal);
  const timeRemaining = proposalSystem.getTimeRemaining(proposal);

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/8 cursor-pointer transition-colors"
      onClick={() => onClick(proposal)}
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{proposal.title}</p>
        <p className="text-xs text-gray-400 mt-0.5">
          by {proposal.proposerAddress?.slice(0, 6)}...{proposal.proposerAddress?.slice(-4)}
        </p>
      </div>
      <div className="flex items-center gap-3 ml-3">
        {timeRemaining.seconds > 0 && (
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <Clock size={12} />
            {formatDuration(timeRemaining.seconds)}
          </span>
        )}
        <span className={`text-xs px-2 py-0.5 rounded-full ${STATE_BADGE_STYLES[state] || 'bg-gray-500/20 text-gray-400'}`}>
          {state}
        </span>
        <ChevronRight size={14} className="text-gray-500" />
      </div>
    </motion.div>
  );
}

function formatDuration(seconds) {
  if (seconds <= 0) return 'ended';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  if (days > 0) return `${days}d ${hours}h`;
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function DAODashboard({ daoId: initialDaoId }) {
  const { address } = useAccount();
  const [daos, setDaos] = useState([]);
  const [selectedDAO, setSelectedDAO] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState('overview');
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [showCreateProposal, setShowCreateProposal] = useState(false);
  const [showCreateDAO, setShowCreateDAO] = useState(false);
  const [error, setError] = useState(null);

  const loadDAOs = useCallback(async () => {
    if (!address) return;
    setLoading(true);
    setError(null);
    try {
      const result = await daoFactory.listDAOs(address);
      const daoList = result.daos || [];
      setDaos(daoList);
      if (initialDaoId) {
        const target = daoList.find(d => d.id === initialDaoId);
        if (target) setSelectedDAO(target);
        else if (daoList.length > 0) setSelectedDAO(daoList[0]);
      } else if (daoList.length > 0 && !selectedDAO) {
        setSelectedDAO(daoList[0]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [address, initialDaoId]);

  const loadDAOData = useCallback(async () => {
    if (!selectedDAO) return;
    try {
      const [proposalData, statsData] = await Promise.all([
        proposalSystem.listProposals(selectedDAO.id, { limit: 10 }),
        daoFactory.getDAOStats(selectedDAO.id),
      ]);
      setProposals(proposalData.proposals || []);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to load DAO data:', err.message);
    }
  }, [selectedDAO]);

  useEffect(() => { loadDAOs(); }, [loadDAOs]);
  useEffect(() => { if (selectedDAO) loadDAOData(); }, [selectedDAO, loadDAOData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    daoFactory.clearCache();
    proposalSystem.clearCache();
    await loadDAOs();
    if (selectedDAO) await loadDAOData();
    setRefreshing(false);
  };

  const handleDAOCreated = async (newDAO) => {
    setShowCreateDAO(false);
    await loadDAOs();
    if (newDAO?.id) {
      const refreshed = await daoFactory.getDAO(newDAO.id);
      setSelectedDAO(refreshed);
    }
  };

  const handleProposalCreated = async () => {
    setShowCreateProposal(false);
    proposalSystem.clearCache();
    await loadDAOData();
  };

  if (showCreateDAO) {
    return (
      <DAOCreationWizard
        onCreated={handleDAOCreated}
        onCancel={() => setShowCreateDAO(false)}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw size={24} className="text-[#cfb53b] animate-spin" />
      </div>
    );
  }

  if (daos.length === 0) {
    return (
      <div className="text-center py-16">
        <Shield size={48} className="text-gray-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-white mb-2">No DAOs Found</h2>
        <p className="text-gray-400 mb-6 max-w-md mx-auto">
          Create a Family DAO to enable decentralized governance for your estate.
          Members can vote on asset allocation, beneficiary changes, and more.
        </p>
        <button
          onClick={() => setShowCreateDAO(true)}
          className="px-6 py-3 bg-[#cfb53b] text-black rounded-xl font-medium hover:bg-[#d4be5a] transition-colors"
        >
          <Plus size={16} className="inline mr-2" />
          Create Family DAO
        </button>
      </div>
    );
  }

  const activeProposals = proposals.filter(
    p => proposalSystem.getProposalState(p) === PROPOSAL_STATES.ACTIVE
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {daos.length > 1 && (
            <select
              value={selectedDAO?.id || ''}
              onChange={e => {
                const dao = daos.find(d => d.id === e.target.value);
                setSelectedDAO(dao);
                setView('overview');
              }}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
            >
              {daos.map(dao => (
                <option key={dao.id} value={dao.id}>{dao.name}</option>
              ))}
            </select>
          )}
          <h2 className="text-xl font-bold text-white">{selectedDAO?.name}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => setShowCreateProposal(true)}
            className="px-4 py-2 bg-[#cfb53b] text-black rounded-lg text-sm font-medium hover:bg-[#d4be5a] transition-colors"
          >
            <Plus size={14} className="inline mr-1" />
            New Proposal
          </button>
          <button
            onClick={() => setShowCreateDAO(true)}
            className="px-4 py-2 bg-white/5 text-white border border-white/10 rounded-lg text-sm hover:bg-white/10 transition-colors"
          >
            <Plus size={14} className="inline mr-1" />
            New DAO
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-300">
          <AlertTriangle size={14} className="inline mr-2" />
          {error}
        </div>
      )}

      <div className="flex gap-1 bg-white/5 rounded-lg p-1">
        {['overview', 'proposals', 'treasury', 'members'].map(tab => (
          <button
            key={tab}
            onClick={() => { setView(tab); setSelectedProposal(null); }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors capitalize ${
              view === tab ? 'bg-[#cfb53b] text-black' : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {view === 'overview' && !selectedProposal && !showCreateProposal && (
          <motion.div
            key="overview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                icon={Users}
                label="Members"
                value={stats?.memberCount || selectedDAO?.members?.length || 0}
                color="bg-blue-500/20 text-blue-400"
              />
              <StatCard
                icon={FileText}
                label="Proposals"
                value={stats?.proposalCount || proposals.length}
                color="bg-purple-500/20 text-purple-400"
              />
              <StatCard
                icon={Activity}
                label="Active Votes"
                value={activeProposals.length}
                color="bg-green-500/20 text-green-400"
              />
              <StatCard
                icon={Wallet}
                label="Treasury"
                value={stats?.treasuryValue || '$0'}
                color="bg-[#cfb53b]/20 text-[#cfb53b]"
              />
            </div>

            {activeProposals.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-300 mb-3">Active Proposals</h3>
                <div className="space-y-2">
                  {activeProposals.map(proposal => (
                    <ProposalRow
                      key={proposal.id}
                      proposal={proposal}
                      onClick={setSelectedProposal}
                    />
                  ))}
                </div>
              </div>
            )}

            {proposals.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-300 mb-3">Recent Proposals</h3>
                <div className="space-y-2">
                  {proposals.slice(0, 5).map(proposal => (
                    <ProposalRow
                      key={proposal.id}
                      proposal={proposal}
                      onClick={setSelectedProposal}
                    />
                  ))}
                </div>
                {proposals.length > 5 && (
                  <button
                    onClick={() => setView('proposals')}
                    className="text-sm text-[#cfb53b] hover:underline mt-2"
                  >
                    View all proposals
                  </button>
                )}
              </div>
            )}

            {selectedDAO?.members && (
              <div>
                <h3 className="text-sm font-semibold text-gray-300 mb-3">Members</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {selectedDAO.members.slice(0, 6).map(member => (
                    <div
                      key={member.address}
                      className="flex items-center justify-between p-3 bg-white/5 rounded-lg"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#cfb53b] to-[#8a7a26] flex items-center justify-center text-xs font-bold text-black">
                          {(member.name || member.address.slice(2, 4)).slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm text-white">{member.name || 'Member'}</p>
                          <p className="text-xs text-gray-400 font-mono">
                            {member.address.slice(0, 6)}...{member.address.slice(-4)}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-gray-400">
                        {member.votingWeight?.toFixed(1)}% power
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {(view === 'proposals' || selectedProposal) && !showCreateProposal && (
          <motion.div
            key="proposals"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {selectedProposal ? (
              <ProposalDetail
                proposal={selectedProposal}
                daoId={selectedDAO.id}
                onBack={() => setSelectedProposal(null)}
                onVoteCast={() => loadDAOData()}
              />
            ) : (
              <div className="space-y-2">
                {proposals.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText size={32} className="text-gray-500 mx-auto mb-3" />
                    <p className="text-gray-400">No proposals yet</p>
                    <button
                      onClick={() => setShowCreateProposal(true)}
                      className="mt-3 px-4 py-2 bg-[#cfb53b] text-black rounded-lg text-sm font-medium hover:bg-[#d4be5a]"
                    >
                      Create First Proposal
                    </button>
                  </div>
                ) : (
                  proposals.map(proposal => (
                    <ProposalRow
                      key={proposal.id}
                      proposal={proposal}
                      onClick={setSelectedProposal}
                    />
                  ))
                )}
              </div>
            )}
          </motion.div>
        )}

        {view === 'treasury' && (
          <motion.div
            key="treasury"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <TreasuryOverview daoId={selectedDAO.id} />
          </motion.div>
        )}

        {view === 'members' && (
          <motion.div
            key="members"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <MemberPortal daoId={selectedDAO.id} dao={selectedDAO} />
          </motion.div>
        )}

        {showCreateProposal && (
          <motion.div
            key="create-proposal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ProposalCreator
              daoId={selectedDAO.id}
              onCreated={handleProposalCreated}
              onCancel={() => setShowCreateProposal(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
