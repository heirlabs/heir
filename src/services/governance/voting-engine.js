import { apiRequest } from './api-client.js';

const VOTING_MECHANISMS = {
  SIMPLE_MAJORITY: 'simple_majority',
  WEIGHTED: 'weighted',
  QUADRATIC: 'quadratic',
};

export class VotingEngine {
  constructor() {
    this.delegationCache = new Map();
    this.powerCache = new Map();
    this.cacheExpiry = 60 * 1000;
  }

  getCached(key) {
    const entry = this.powerCache.get(key) || this.delegationCache.get(key);
    if (entry && Date.now() - entry.timestamp < this.cacheExpiry) return entry.data;
    this.powerCache.delete(key);
    this.delegationCache.delete(key);
    return null;
  }

  setCache(cacheMap, key, data) {
    cacheMap.set(key, { data, timestamp: Date.now() });
  }

  calculateLocalVotingPower(member, dao, mechanism = VOTING_MECHANISMS.SIMPLE_MAJORITY) {
    if (!member || !dao) return 0;

    const members = dao.members || [];
    const totalMembers = members.length;
    if (totalMembers === 0) return 0;

    switch (mechanism) {
      case VOTING_MECHANISMS.SIMPLE_MAJORITY:
        return 100 / totalMembers;

      case VOTING_MECHANISMS.WEIGHTED: {
        const memberData = members.find(
          m => m.address.toLowerCase() === member.address.toLowerCase()
        );
        return memberData?.votingWeight || 0;
      }

      case VOTING_MECHANISMS.QUADRATIC: {
        const memberData = members.find(
          m => m.address.toLowerCase() === member.address.toLowerCase()
        );
        const rawWeight = memberData?.votingWeight || (100 / totalMembers);
        return Math.sqrt(rawWeight) * (100 / members.reduce((sum, m) => {
          const w = m.votingWeight || (100 / totalMembers);
          return sum + Math.sqrt(w);
        }, 0));
      }

      default:
        return 100 / totalMembers;
    }
  }

  async calculateVotingPower(address, daoId, snapshotBlock = null) {
    const cacheKey = `power_${address}_${daoId}_${snapshotBlock || 'latest'}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    const params = new URLSearchParams();
    params.set('address', address);
    params.set('daoId', daoId);
    if (snapshotBlock) params.set('snapshotBlock', snapshotBlock.toString());

    const data = await apiRequest('GET', `/voting/power?${params.toString()}`);
    this.setCache(this.powerCache, cacheKey, data);
    return data;
  }

  async delegate(delegatorAddress, delegateeAddress, daoId) {
    if (delegatorAddress.toLowerCase() === delegateeAddress.toLowerCase()) {
      throw new Error('Cannot delegate to yourself');
    }
    const result = await apiRequest('POST', '/delegate', {
      delegatorAddress,
      delegateeAddress,
      daoId,
    });
    this.delegationCache.clear();
    this.powerCache.clear();
    return result;
  }

  async undelegate(delegatorAddress, daoId) {
    const result = await apiRequest('POST', '/delegate/remove', {
      delegatorAddress,
      daoId,
    });
    this.delegationCache.clear();
    this.powerCache.clear();
    return result;
  }

  async getDelegations(address, daoId) {
    const cacheKey = `delegations_${address}_${daoId}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    const data = await apiRequest('GET', `/voting/delegations?address=${address}&daoId=${daoId}`);
    this.setCache(this.delegationCache, cacheKey, data);
    return data;
  }

  checkQuorum(proposal) {
    const totalVotes = (proposal.votesFor || 0) + (proposal.votesAgainst || 0) + (proposal.votesAbstain || 0);
    const totalPower = proposal.totalVotingPower || 1;
    const quorumPercent = (totalVotes / totalPower) * 100;
    return {
      reached: quorumPercent >= proposal.quorumPercent,
      current: quorumPercent,
      required: proposal.quorumPercent,
      remaining: Math.max(0, proposal.quorumPercent - quorumPercent),
    };
  }

  tallyVotes(proposal) {
    const votesFor = proposal.votesFor || 0;
    const votesAgainst = proposal.votesAgainst || 0;
    const votesAbstain = proposal.votesAbstain || 0;
    const totalVotes = votesFor + votesAgainst + votesAbstain;
    const totalCast = votesFor + votesAgainst;

    const forPercent = totalCast > 0 ? (votesFor / totalCast) * 100 : 0;
    const againstPercent = totalCast > 0 ? (votesAgainst / totalCast) * 100 : 0;
    const abstainPercent = totalVotes > 0 ? (votesAbstain / totalVotes) * 100 : 0;

    const quorum = this.checkQuorum(proposal);
    const passed = quorum.reached && forPercent >= (proposal.approvalThreshold || 50);

    return {
      votesFor,
      votesAgainst,
      votesAbstain,
      totalVotes,
      forPercent,
      againstPercent,
      abstainPercent,
      quorum,
      passed,
      margin: forPercent - againstPercent,
    };
  }

  async getVotingHistory(address, daoId) {
    const data = await apiRequest('GET', `/voting/history?address=${address}&daoId=${daoId}`);
    return data;
  }

  calculateParticipationRate(history) {
    if (!history || !history.proposals || history.proposals.length === 0) return 0;
    const voted = history.proposals.filter(p => p.hasVoted).length;
    return (voted / history.proposals.length) * 100;
  }

  calculateQuadraticWeight(rawWeight) {
    return Math.sqrt(rawWeight);
  }

  clearCache() {
    this.delegationCache.clear();
    this.powerCache.clear();
  }
}

export const votingEngine = new VotingEngine();
export { VOTING_MECHANISMS };
