import { formatEther, parseEther } from 'viem';
import { apiRequest } from './api-client.js';

const ASSET_TYPES = {
  NATIVE: 'native',
  ERC20: 'erc20',
  NFT: 'nft',
};

const BUDGET_CATEGORIES = {
  OPERATIONS: 'operations',
  DEVELOPMENT: 'development',
  LEGAL: 'legal',
  DISTRIBUTION: 'distribution',
  EMERGENCY: 'emergency',
  GENERAL: 'general',
};

const TRANSACTION_TYPES = {
  DEPOSIT: 'deposit',
  WITHDRAWAL: 'withdrawal',
  BUDGET_SET: 'budget_set',
  ALLOCATION: 'allocation',
};

export class TreasuryManager {
  constructor() {
    this.cache = new Map();
    this.cacheExpiry = 30 * 1000;
    this.priceCache = new Map();
    this.priceCacheExpiry = 5 * 60 * 1000;
  }

  getCached(key) {
    const entry = this.cache.get(key);
    if (entry && Date.now() - entry.timestamp < (entry.expiry || this.cacheExpiry)) return entry.data;
    this.cache.delete(key);
    return null;
  }

  setCache(key, data, expiry = this.cacheExpiry) {
    this.cache.set(key, { data, timestamp: Date.now(), expiry });
  }

  async deposit(daoId, asset, amount) {
    if (!daoId) throw new Error('DAO ID is required');
    if (!asset) throw new Error('Asset information is required');
    if (!amount || parseFloat(amount) <= 0) throw new Error('Amount must be positive');

    const result = await apiRequest('POST', '/treasury/deposit', {
      daoId,
      asset: {
        type: asset.type || ASSET_TYPES.NATIVE,
        address: asset.address || null,
        symbol: asset.symbol || 'ETH',
        decimals: asset.decimals || 18,
        tokenId: asset.tokenId || null,
      },
      amount: amount.toString(),
      depositorAddress: asset.depositorAddress,
    });
    this.invalidateTreasuryCache(daoId);
    return result;
  }

  async withdraw(daoId, asset, amount, recipient, proposalId) {
    if (!proposalId) throw new Error('Withdrawal requires an approved proposal');
    if (!recipient || !/^0x[a-fA-F0-9]{40}$/.test(recipient)) {
      throw new Error('Invalid recipient address');
    }

    const result = await apiRequest('POST', '/treasury/withdraw', {
      daoId,
      asset: {
        type: asset.type || ASSET_TYPES.NATIVE,
        address: asset.address || null,
        symbol: asset.symbol || 'ETH',
        decimals: asset.decimals || 18,
      },
      amount: amount.toString(),
      recipient,
      proposalId,
    });
    this.invalidateTreasuryCache(daoId);
    return result;
  }

  async getBalance(daoId, asset) {
    const cacheKey = `balance_${daoId}_${asset?.address || 'native'}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    const params = new URLSearchParams();
    if (asset?.address) params.set('assetAddress', asset.address);
    if (asset?.type) params.set('assetType', asset.type);

    const data = await apiRequest('GET', `/treasury/${daoId}/balance?${params.toString()}`);
    this.setCache(cacheKey, data);
    return data;
  }

  async getTotalValue(daoId) {
    const cacheKey = `total_value_${daoId}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    const data = await apiRequest('GET', `/treasury/${daoId}`);
    this.setCache(cacheKey, data);
    return data;
  }

  async setBudget(daoId, category, limit, proposalId) {
    if (!Object.values(BUDGET_CATEGORIES).includes(category)) {
      throw new Error(`Invalid budget category: ${category}`);
    }
    if (!proposalId) throw new Error('Budget changes require an approved proposal');

    const result = await apiRequest('POST', `/treasury/${daoId}/budget`, {
      category,
      limit: limit.toString(),
      proposalId,
    });
    this.invalidateTreasuryCache(daoId);
    return result;
  }

  async getSpending(daoId, period = 'month') {
    const cacheKey = `spending_${daoId}_${period}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    const data = await apiRequest('GET', `/treasury/${daoId}/spending?period=${period}`);
    this.setCache(cacheKey, data);
    return data;
  }

  async getTransactionHistory(daoId, filters = {}) {
    const params = new URLSearchParams();
    if (filters.type) params.set('type', filters.type);
    if (filters.asset) params.set('asset', filters.asset);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    if (filters.page) params.set('page', filters.page.toString());
    if (filters.limit) params.set('limit', filters.limit.toString());

    const queryString = params.toString();
    const data = await apiRequest(
      'GET',
      `/treasury/${daoId}/transactions${queryString ? `?${queryString}` : ''}`
    );
    return data;
  }

  async getBudgets(daoId) {
    const cacheKey = `budgets_${daoId}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    const data = await apiRequest('GET', `/treasury/${daoId}/budgets`);
    this.setCache(cacheKey, data);
    return data;
  }

  formatAmount(amount, decimals = 18, symbol = 'ETH') {
    if (!amount) return `0 ${symbol}`;
    const value = typeof amount === 'bigint' ? formatEther(amount) : amount.toString();
    const num = parseFloat(value);
    if (num === 0) return `0 ${symbol}`;
    if (num < 0.0001) return `<0.0001 ${symbol}`;
    return `${num.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${symbol}`;
  }

  parseAmount(amount) {
    if (!amount) return BigInt(0);
    return parseEther(amount.toString());
  }

  calculateBudgetUtilization(budget, spending) {
    if (!budget || !budget.limit || parseFloat(budget.limit) === 0) {
      return { percent: 0, status: 'unset' };
    }
    const limit = parseFloat(budget.limit);
    const spent = parseFloat(spending || 0);
    const percent = (spent / limit) * 100;

    let status = 'healthy';
    if (percent >= 100) status = 'exceeded';
    else if (percent >= 90) status = 'critical';
    else if (percent >= 75) status = 'warning';

    return {
      percent: Math.round(percent * 100) / 100,
      spent,
      limit,
      remaining: Math.max(0, limit - spent),
      status,
    };
  }

  invalidateTreasuryCache(daoId) {
    const keysToDelete = [];
    for (const key of this.cache.keys()) {
      if (key.includes(daoId)) keysToDelete.push(key);
    }
    keysToDelete.forEach(k => this.cache.delete(k));
  }

  clearCache() {
    this.cache.clear();
    this.priceCache.clear();
  }
}

export const treasuryManager = new TreasuryManager();
export { ASSET_TYPES, BUDGET_CATEGORIES, TRANSACTION_TYPES };
