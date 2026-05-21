import { apiRequest } from './api-client.js';

const VOTING_POWER_TYPES = {
  EQUAL: 'equal',
  WEIGHTED: 'weighted',
  TIMELOCKED: 'timelocked',
};

const DEFAULT_GOVERNANCE_PARAMS = {
  votingPeriod: 7 * 24 * 60 * 60,
  votingDelay: 1 * 24 * 60 * 60,
  proposalThreshold: 1,
  quorum: 51,
};

export class DAOFactory {
  constructor() {
    this.cache = new Map();
    this.cacheExpiry = 60 * 1000;
  }

  getCached(key) {
    const entry = this.cache.get(key);
    if (entry && Date.now() - entry.timestamp < this.cacheExpiry) {
      return entry.data;
    }
    this.cache.delete(key);
    return null;
  }

  setCache(key, data) {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  validateDAOConfig(config) {
    const errors = [];
    if (!config.name || config.name.trim().length < 2) {
      errors.push('DAO name must be at least 2 characters');
    }
    if (!config.members || config.members.length < 1) {
      errors.push('DAO must have at least one member');
    }
    if (config.members) {
      const addresses = config.members.map(m => m.address.toLowerCase());
      const unique = new Set(addresses);
      if (unique.size !== addresses.length) {
        errors.push('Duplicate member addresses found');
      }
      for (const member of config.members) {
        if (!member.address || !/^0x[a-fA-F0-9]{40}$/.test(member.address)) {
          errors.push(`Invalid address: ${member.address}`);
        }
        if (config.votingPowerType === VOTING_POWER_TYPES.WEIGHTED) {
          if (typeof member.votingWeight !== 'number' || member.votingWeight <= 0) {
            errors.push(`Invalid voting weight for ${member.address}`);
          }
        }
      }
      if (config.votingPowerType === VOTING_POWER_TYPES.WEIGHTED) {
        const totalWeight = config.members.reduce((sum, m) => sum + (m.votingWeight || 0), 0);
        if (Math.abs(totalWeight - 100) > 0.01) {
          errors.push(`Voting weights must sum to 100, got ${totalWeight}`);
        }
      }
    }
    const params = config.governanceParams || {};
    if (params.votingPeriod !== undefined && params.votingPeriod < 3600) {
      errors.push('Voting period must be at least 1 hour');
    }
    if (params.quorum !== undefined && (params.quorum < 1 || params.quorum > 100)) {
      errors.push('Quorum must be between 1 and 100');
    }
    return errors;
  }

  async createDAO(config) {
    const validationErrors = this.validateDAOConfig(config);
    if (validationErrors.length > 0) {
      throw new Error(`DAO validation failed: ${validationErrors.join('; ')}`);
    }

    const votingPowerType = config.votingPowerType || VOTING_POWER_TYPES.EQUAL;

    const members = config.members.map(member => {
      let votingWeight;
      if (votingPowerType === VOTING_POWER_TYPES.EQUAL) {
        votingWeight = 100 / config.members.length;
      } else if (votingPowerType === VOTING_POWER_TYPES.WEIGHTED) {
        votingWeight = member.votingWeight;
      } else if (votingPowerType === VOTING_POWER_TYPES.TIMELOCKED) {
        votingWeight = member.votingWeight || (100 / config.members.length);
      }
      return {
        address: member.address,
        name: member.name || '',
        role: member.role || 'member',
        votingWeight,
        joinedAt: Date.now(),
      };
    });

    const governanceParams = {
      ...DEFAULT_GOVERNANCE_PARAMS,
      ...config.governanceParams,
    };

    const daoPayload = {
      name: config.name.trim(),
      description: config.description || '',
      votingPowerType,
      members,
      governanceParams,
      estateId: config.estateId || null,
      creatorAddress: config.creatorAddress,
    };

    const result = await apiRequest('POST', '/dao/create', daoPayload);
    this.cache.delete(`daos_${config.creatorAddress}`);
    return result;
  }

  async getDAO(daoId) {
    const cached = this.getCached(`dao_${daoId}`);
    if (cached) return cached;

    const data = await apiRequest('GET', `/dao/${daoId}`);
    this.setCache(`dao_${daoId}`, data);
    return data;
  }

  async listDAOs(ownerAddress) {
    const cached = this.getCached(`daos_${ownerAddress}`);
    if (cached) return cached;

    const data = await apiRequest('GET', `/dao/list/${ownerAddress}`);
    this.setCache(`daos_${ownerAddress}`, data);
    return data;
  }

  async updateDAOConfig(daoId, config) {
    const result = await apiRequest('POST', `/dao/${daoId}/update`, config);
    this.cache.delete(`dao_${daoId}`);
    return result;
  }

  async dissolveDAO(daoId) {
    const result = await apiRequest('POST', `/dao/${daoId}/dissolve`);
    this.cache.delete(`dao_${daoId}`);
    return result;
  }

  async getDAOStats(daoId) {
    const data = await apiRequest('GET', `/dao/${daoId}/stats`);
    return data;
  }

  async addMember(daoId, member) {
    if (!member.address || !/^0x[a-fA-F0-9]{40}$/.test(member.address)) {
      throw new Error('Invalid member address');
    }
    const result = await apiRequest('POST', `/dao/${daoId}/members/add`, member);
    this.cache.delete(`dao_${daoId}`);
    return result;
  }

  async removeMember(daoId, memberAddress) {
    const result = await apiRequest('POST', `/dao/${daoId}/members/remove`, { address: memberAddress });
    this.cache.delete(`dao_${daoId}`);
    return result;
  }

  clearCache() {
    this.cache.clear();
  }
}

export const daoFactory = new DAOFactory();
export { VOTING_POWER_TYPES, DEFAULT_GOVERNANCE_PARAMS };
