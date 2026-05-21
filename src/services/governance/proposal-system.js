import { apiRequest } from './api-client.js';

const PROPOSAL_TYPES = {
  STANDARD: 'standard',
  EMERGENCY: 'emergency',
  CONSTITUTIONAL: 'constitutional',
};

const PROPOSAL_STATES = {
  PENDING: 'pending',
  ACTIVE: 'active',
  SUCCEEDED: 'succeeded',
  DEFEATED: 'defeated',
  QUEUED: 'queued',
  EXECUTED: 'executed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
};

const VOTE_OPTIONS = {
  FOR: 'for',
  AGAINST: 'against',
  ABSTAIN: 'abstain',
};

const PROPOSAL_CATEGORIES = {
  BENEFICIARY_CHANGE: 'beneficiary_change',
  ASSET_ALLOCATION: 'asset_allocation',
  EMERGENCY: 'emergency',
  PARAMETER_CHANGE: 'parameter_change',
  TREASURY: 'treasury',
  MEMBERSHIP: 'membership',
};

const PROPOSAL_TYPE_CONFIGS = {
  [PROPOSAL_TYPES.STANDARD]: {
    votingPeriod: 7 * 24 * 60 * 60,
    timelockDelay: 2 * 24 * 60 * 60,
    quorumPercent: 51,
    approvalThreshold: 50,
    label: 'Standard',
  },
  [PROPOSAL_TYPES.EMERGENCY]: {
    votingPeriod: 24 * 60 * 60,
    timelockDelay: 0,
    quorumPercent: 75,
    approvalThreshold: 66,
    label: 'Emergency',
  },
  [PROPOSAL_TYPES.CONSTITUTIONAL]: {
    votingPeriod: 14 * 24 * 60 * 60,
    timelockDelay: 5 * 24 * 60 * 60,
    quorumPercent: 66,
    approvalThreshold: 66,
    label: 'Constitutional',
  },
};

export class ProposalSystem {
  constructor() {
    this.cache = new Map();
    this.cacheExpiry = 30 * 1000;
  }

  getCached(key) {
    const entry = this.cache.get(key);
    if (entry && Date.now() - entry.timestamp < this.cacheExpiry) return entry.data;
    this.cache.delete(key);
    return null;
  }

  setCache(key, data) {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  validateProposal(proposal) {
    const errors = [];
    if (!proposal.title || proposal.title.trim().length < 5) {
      errors.push('Title must be at least 5 characters');
    }
    if (!proposal.description || proposal.description.trim().length < 20) {
      errors.push('Description must be at least 20 characters');
    }
    if (!proposal.daoId) errors.push('DAO ID is required');
    if (!proposal.proposerAddress) errors.push('Proposer address is required');
    if (!proposal.type || !PROPOSAL_TYPE_CONFIGS[proposal.type]) {
      errors.push('Invalid proposal type');
    }
    if (!proposal.category || !Object.values(PROPOSAL_CATEGORIES).includes(proposal.category)) {
      errors.push('Invalid proposal category');
    }
    if (proposal.actions && Array.isArray(proposal.actions)) {
      for (const action of proposal.actions) {
        if (!action.type) errors.push('Each action must have a type');
      }
    }
    return errors;
  }

  async createProposal(daoId, proposal) {
    const fullProposal = { ...proposal, daoId };
    const validationErrors = this.validateProposal(fullProposal);
    if (validationErrors.length > 0) {
      throw new Error(`Proposal validation failed: ${validationErrors.join('; ')}`);
    }

    const typeConfig = PROPOSAL_TYPE_CONFIGS[proposal.type] || PROPOSAL_TYPE_CONFIGS.standard;

    const payload = {
      daoId,
      title: proposal.title.trim(),
      description: proposal.description.trim(),
      type: proposal.type,
      category: proposal.category,
      proposerAddress: proposal.proposerAddress,
      actions: proposal.actions || [],
      votingPeriod: proposal.votingPeriod || typeConfig.votingPeriod,
      timelockDelay: proposal.timelockDelay || typeConfig.timelockDelay,
      quorumPercent: proposal.quorumPercent || typeConfig.quorumPercent,
      approvalThreshold: proposal.approvalThreshold || typeConfig.approvalThreshold,
      snapshotBlock: proposal.snapshotBlock || null,
    };

    const result = await apiRequest('POST', '/proposal/create', payload);
    this.cache.delete(`proposals_${daoId}`);
    return result;
  }

  async getProposal(proposalId) {
    const cached = this.getCached(`proposal_${proposalId}`);
    if (cached) return cached;

    const data = await apiRequest('GET', `/proposal/${proposalId}`);
    this.setCache(`proposal_${proposalId}`, data);
    return data;
  }

  async listProposals(daoId, filters = {}) {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.type) params.set('type', filters.type);
    if (filters.category) params.set('category', filters.category);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    if (filters.page) params.set('page', filters.page.toString());
    if (filters.limit) params.set('limit', filters.limit.toString());

    const queryString = params.toString();
    const path = `/proposals/${daoId}${queryString ? `?${queryString}` : ''}`;

    const cached = this.getCached(`proposals_${daoId}_${queryString}`);
    if (cached) return cached;

    const data = await apiRequest('GET', path);
    this.setCache(`proposals_${daoId}_${queryString}`, data);
    return data;
  }

  async castVote(proposalId, voterAddress, vote, reason = '') {
    if (!Object.values(VOTE_OPTIONS).includes(vote)) {
      throw new Error(`Invalid vote option: ${vote}. Must be: ${Object.values(VOTE_OPTIONS).join(', ')}`);
    }
    const result = await apiRequest('POST', '/vote', {
      proposalId,
      voterAddress,
      vote,
      reason,
    });
    this.cache.delete(`proposal_${proposalId}`);
    this.cache.delete(`votes_${proposalId}`);
    return result;
  }

  async getVotes(proposalId) {
    const cached = this.getCached(`votes_${proposalId}`);
    if (cached) return cached;

    const data = await apiRequest('GET', `/proposal/${proposalId}/votes`);
    this.setCache(`votes_${proposalId}`, data);
    return data;
  }

  async queueProposal(proposalId) {
    const result = await apiRequest('POST', `/proposal/${proposalId}/queue`);
    this.cache.delete(`proposal_${proposalId}`);
    return result;
  }

  async executeProposal(proposalId) {
    const result = await apiRequest('POST', '/proposal/execute', { proposalId });
    this.cache.delete(`proposal_${proposalId}`);
    return result;
  }

  async cancelProposal(proposalId, callerAddress) {
    const result = await apiRequest('POST', `/proposal/${proposalId}/cancel`, {
      callerAddress,
    });
    this.cache.delete(`proposal_${proposalId}`);
    return result;
  }

  getProposalState(proposal) {
    const now = Math.floor(Date.now() / 1000);

    if (proposal.cancelled) return PROPOSAL_STATES.CANCELLED;
    if (proposal.executed) return PROPOSAL_STATES.EXECUTED;

    const votingStart = proposal.createdAt + (proposal.votingDelay || 0);
    const votingEnd = votingStart + proposal.votingPeriod;

    if (now < votingStart) return PROPOSAL_STATES.PENDING;
    if (now <= votingEnd) return PROPOSAL_STATES.ACTIVE;

    const totalVotes = (proposal.votesFor || 0) + (proposal.votesAgainst || 0) + (proposal.votesAbstain || 0);
    const totalMembers = proposal.totalVotingPower || 1;
    const quorumReached = (totalVotes / totalMembers) * 100 >= proposal.quorumPercent;

    if (!quorumReached) return PROPOSAL_STATES.DEFEATED;

    const totalCast = (proposal.votesFor || 0) + (proposal.votesAgainst || 0);
    const approvalPercent = totalCast > 0 ? ((proposal.votesFor || 0) / totalCast) * 100 : 0;
    const passed = approvalPercent >= proposal.approvalThreshold;

    if (!passed) return PROPOSAL_STATES.DEFEATED;

    if (proposal.queuedAt) {
      const executeAfter = proposal.queuedAt + (proposal.timelockDelay || 0);
      if (now < executeAfter) return PROPOSAL_STATES.QUEUED;
      const executeExpiry = executeAfter + 14 * 24 * 60 * 60;
      if (now > executeExpiry) return PROPOSAL_STATES.EXPIRED;
      return PROPOSAL_STATES.QUEUED;
    }

    return PROPOSAL_STATES.SUCCEEDED;
  }

  getTimeRemaining(proposal) {
    const now = Math.floor(Date.now() / 1000);
    const state = this.getProposalState(proposal);

    if (state === PROPOSAL_STATES.PENDING) {
      const votingStart = proposal.createdAt + (proposal.votingDelay || 0);
      return { seconds: votingStart - now, label: 'until voting starts' };
    }

    if (state === PROPOSAL_STATES.ACTIVE) {
      const votingEnd = proposal.createdAt + (proposal.votingDelay || 0) + proposal.votingPeriod;
      return { seconds: votingEnd - now, label: 'until voting ends' };
    }

    if (state === PROPOSAL_STATES.QUEUED && proposal.queuedAt) {
      const executeAfter = proposal.queuedAt + (proposal.timelockDelay || 0);
      if (now < executeAfter) {
        return { seconds: executeAfter - now, label: 'until executable' };
      }
    }

    return { seconds: 0, label: '' };
  }

  clearCache() {
    this.cache.clear();
  }
}

export const proposalSystem = new ProposalSystem();
export {
  PROPOSAL_TYPES,
  PROPOSAL_STATES,
  VOTE_OPTIONS,
  PROPOSAL_CATEGORIES,
  PROPOSAL_TYPE_CONFIGS,
};
