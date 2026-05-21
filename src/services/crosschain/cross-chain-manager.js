import { chainAdapter, CHAIN_CONFIGS } from './chain-adapter.js';
import { bridgeService, BRIDGE_STATUS } from './bridge-service.js';
import { stateSyncService, SYNC_STATUS } from './state-sync.js';
import { API } from '../../config.js';

const COINGECKO_IDS = {
  ETH: 'ethereum',
  MATIC: 'matic-network',
  AVAX: 'avalanche-2',
  BNB: 'binancecoin',
  SOL: 'solana',
};

export class CrossChainManager {
  constructor() {
    this.estates = new Map();
    this.priceCache = new Map();
    this.priceCacheTTL = 60000;
  }

  async deployEstate(config, chains) {
    const estateId = config.estateId || `estate_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const deployments = [];
    const errors = [];

    for (const chainId of chains) {
      const chainConfig = CHAIN_CONFIGS[chainId];
      if (!chainConfig) {
        errors.push({ chainId, error: `Unsupported chain: ${chainId}` });
        continue;
      }

      const health = await chainAdapter.getChainHealth(chainId).catch(e => { console.warn(`Chain health check failed for ${chainId}:`, e.message); return { status: 'offline' }; });
      if (health.status === 'offline') {
        errors.push({ chainId, chainName: chainConfig.name, error: 'Chain is offline' });
        continue;
      }

      const deployResult = await this.deployToChain(config, chainId, chainConfig);
      if (deployResult.error) {
        errors.push({ chainId, chainName: chainConfig.name, error: deployResult.error });
        continue;
      }

      const deployment = {
        chainId,
        chainName: chainConfig.name,
        status: 'deployed',
        deployedAt: Date.now(),
        contractAddress: deployResult.address,
        txHash: deployResult.txHash,
        blockNumber: deployResult.blockNumber || health.blockNumber,
      };
      deployments.push(deployment);
    }

    const estateRecord = {
      estateId,
      owner: config.owner,
      name: config.name || `Estate ${estateId.slice(-6)}`,
      chains: deployments.map(d => d.chainId),
      deployments,
      deadMansSwitch: config.deadMansSwitch || null,
      beneficiaries: config.beneficiaries || [],
      createdAt: Date.now(),
      lastActivity: Date.now(),
      status: deployments.length > 0 ? 'active' : 'failed',
    };

    this.estates.set(estateId, estateRecord);

    if (deployments.length > 0) {
      await stateSyncService.broadcastUpdate({
        estateId,
        sourceChain: deployments[0].chainId,
        data: {
          type: 'estate_deployed',
          owner: config.owner,
          beneficiaries: config.beneficiaries || [],
          deadMansSwitch: config.deadMansSwitch || null,
          deployments: deployments.map(d => ({ chainId: d.chainId, contractAddress: d.contractAddress })),
        },
      }, deployments.map(d => d.chainId));

      stateSyncService.startConsistencyChecks(estateId);
    }

    return {
      estateId,
      deployments,
      errors,
      totalChains: chains.length,
      successfulDeployments: deployments.length,
      status: estateRecord.status,
    };
  }

  async aggregateView(estateId) {
    const estate = this.estates.get(estateId);
    if (!estate) {
      throw new Error(`Estate ${estateId} not found`);
    }

    const chainViews = [];
    let totalValueUsd = 0;
    const allAssets = [];

    const assetResults = await Promise.allSettled(
      estate.chains.map(chainId => this._getChainView(estate, chainId)),
    );

    for (let i = 0; i < assetResults.length; i++) {
      if (assetResults[i].status === 'fulfilled') {
        const view = assetResults[i].value;
        chainViews.push(view);
        totalValueUsd += view.valueUsd;
        allAssets.push(...view.assets);
      } else {
        chainViews.push({
          chainId: estate.chains[i],
          chainName: CHAIN_CONFIGS[estate.chains[i]]?.name || 'Unknown',
          valueUsd: 0,
          assets: [],
          error: assetResults[i].reason?.message || 'Failed to fetch chain data',
        });
      }
    }

    const syncStatus = stateSyncService.getSyncStatus(estateId);

    return {
      estateId,
      name: estate.name,
      owner: estate.owner,
      totalValueUsd,
      totalValueFormatted: formatUsd(totalValueUsd),
      chainCount: estate.chains.length,
      chains: chainViews,
      assets: allAssets,
      beneficiaries: estate.beneficiaries,
      deadMansSwitch: estate.deadMansSwitch,
      syncStatus: {
        score: syncStatus.chains.length > 0
          ? Math.round(syncStatus.chains.filter(c => c.status === SYNC_STATUS.SYNCED).length / syncStatus.chains.length * 100)
          : 100,
        pendingUpdates: syncStatus.pendingUpdates,
        lastGlobalUpdate: syncStatus.lastGlobalUpdate,
      },
      lastActivity: estate.lastActivity,
      createdAt: estate.createdAt,
    };
  }

  async bridgeAsset(estateId, asset, fromChain, toChain) {
    const estate = this.estates.get(estateId);
    if (!estate) {
      throw new Error(`Estate ${estateId} not found`);
    }

    if (!estate.chains.includes(fromChain) && !estate.chains.includes(Number(fromChain))) {
      throw new Error(`Estate is not deployed on chain ${fromChain}`);
    }

    const bestRoute = await bridgeService.getBestRoute(
      { symbol: asset.symbol, amount: asset.amount },
      fromChain,
      toChain,
      'cheapest',
    );

    const bridge = await bridgeService.initiateBridge({
      asset: asset.symbol,
      fromChain,
      toChain,
      amount: asset.amount,
      recipientAddress: asset.recipientAddress || estate.owner,
      provider: bestRoute.recommended.provider,
    });

    estate.lastActivity = Date.now();
    this.estates.set(estateId, estate);

    await stateSyncService.broadcastUpdate({
      estateId,
      sourceChain: fromChain,
      data: {
        type: 'bridge_initiated',
        bridgeId: bridge.id,
        asset: asset.symbol,
        amount: asset.amount,
        fromChain,
        toChain,
        provider: bridge.providerName,
      },
    }, estate.chains);

    return {
      estateId,
      bridge,
      route: bestRoute.recommended,
      estimatedCompletion: bridge.estimatedCompletion,
    };
  }

  async syncDeadMansSwitch(estateId, chains) {
    const estate = this.estates.get(estateId);
    if (!estate) {
      throw new Error(`Estate ${estateId} not found`);
    }

    if (!estate.deadMansSwitch) {
      throw new Error(`Estate ${estateId} has no dead man's switch configured`);
    }

    const targetChains = chains || estate.chains;
    const dmsState = {
      type: estate.deadMansSwitch.type,
      lockupPeriod: estate.deadMansSwitch.lockupPeriod,
      gracePeriod: estate.deadMansSwitch.gracePeriod,
      lastCheckIn: estate.deadMansSwitch.lastCheckIn || Date.now(),
      status: estate.deadMansSwitch.status || 'active',
    };

    const result = await stateSyncService.broadcastUpdate({
      estateId,
      sourceChain: targetChains[0],
      data: {
        type: 'dms_sync',
        deadMansSwitch: dmsState,
      },
    }, targetChains);

    estate.deadMansSwitch.lastSynced = Date.now();
    estate.deadMansSwitch.syncedChains = targetChains;
    this.estates.set(estateId, estate);

    return {
      estateId,
      deadMansSwitch: dmsState,
      syncResult: result,
      syncedChains: targetChains,
    };
  }

  async getChainActivity(estateId) {
    const estate = this.estates.get(estateId);
    if (!estate) {
      throw new Error(`Estate ${estateId} not found`);
    }

    const activities = [];
    const syncLog = stateSyncService.getSyncLog(estateId, 100);
    const bridgeHistory = bridgeService.getBridgeHistory(estate.owner);

    for (const entry of syncLog) {
      activities.push({
        type: 'sync',
        action: entry.action,
        details: entry.details,
        timestamp: entry.timestamp,
        chainId: entry.details.sourceChain || entry.details.targetChains?.[0] || null,
      });
    }

    for (const bridge of bridgeHistory) {
      activities.push({
        type: 'bridge',
        action: `Bridge ${bridge.asset} from ${getChainName(bridge.fromChain)} to ${getChainName(bridge.toChain)}`,
        details: bridge,
        timestamp: bridge.createdAt,
        chainId: bridge.fromChain,
      });
    }

    activities.sort((a, b) => b.timestamp - a.timestamp);

    return {
      estateId,
      activities: activities.slice(0, 50),
      totalActivities: activities.length,
      activeChains: estate.chains.length,
    };
  }

  async calculateTotalValue(estateId) {
    const estate = this.estates.get(estateId);
    if (!estate) {
      throw new Error(`Estate ${estateId} not found`);
    }

    let totalUsd = 0;
    const chainValues = [];

    for (const chainId of estate.chains) {
      const view = await this._getChainView(estate, chainId).catch(e => {
        console.warn(`Failed to get chain view for ${chainId}:`, e.message);
        return {
          chainId,
          chainName: CHAIN_CONFIGS[chainId]?.name || 'Unknown',
          valueUsd: 0,
          assets: [],
        };
      });
      totalUsd += view.valueUsd;
      chainValues.push({
        chainId,
        chainName: view.chainName,
        valueUsd: view.valueUsd,
        valueFormatted: formatUsd(view.valueUsd),
        percentage: 0,
      });
    }

    for (const cv of chainValues) {
      cv.percentage = totalUsd > 0 ? Math.round((cv.valueUsd / totalUsd) * 10000) / 100 : 0;
    }

    return {
      estateId,
      totalValueUsd: totalUsd,
      totalValueFormatted: formatUsd(totalUsd),
      chainBreakdown: chainValues,
      timestamp: Date.now(),
    };
  }

  async rebalanceAcrossChains(estateId, targetDistribution) {
    const estate = this.estates.get(estateId);
    if (!estate) {
      throw new Error(`Estate ${estateId} not found`);
    }

    const currentValue = await this.calculateTotalValue(estateId);
    const totalPercentage = Object.values(targetDistribution).reduce((sum, p) => sum + p, 0);
    if (Math.abs(totalPercentage - 100) > 0.01) {
      throw new Error(`Target distribution must sum to 100%, got ${totalPercentage}%`);
    }

    const transfers = [];

    for (const [chainId, currentData] of Object.entries(
      Object.fromEntries(currentValue.chainBreakdown.map(c => [c.chainId, c])),
    )) {
      const targetPercent = targetDistribution[chainId] || 0;
      const diff = targetPercent - currentData.percentage;

      if (Math.abs(diff) < 1) continue;

      if (diff < 0) {
        const surplusChains = Object.entries(targetDistribution)
          .filter(([tid]) => {
            const target = targetDistribution[tid];
            const current = currentValue.chainBreakdown.find(c => String(c.chainId) === String(tid));
            return target > (current?.percentage || 0);
          })
          .sort((a, b) => b[1] - a[1]);

        if (surplusChains.length > 0) {
          const amountUsd = currentValue.totalValueUsd * Math.abs(diff) / 100;
          transfers.push({
            fromChain: Number(chainId) || chainId,
            toChain: Number(surplusChains[0][0]) || surplusChains[0][0],
            amountUsd,
            amountFormatted: formatUsd(amountUsd),
            reason: `Rebalance: ${getChainName(chainId)} is ${Math.abs(diff).toFixed(1)}% over target`,
          });
        }
      }
    }

    estate.lastActivity = Date.now();
    this.estates.set(estateId, estate);

    return {
      estateId,
      currentDistribution: Object.fromEntries(
        currentValue.chainBreakdown.map(c => [c.chainId, c.percentage]),
      ),
      targetDistribution,
      requiredTransfers: transfers,
      estimatedCost: transfers.reduce((sum, t) => sum + t.amountUsd * 0.001, 0),
      status: transfers.length === 0 ? 'already_balanced' : 'transfers_planned',
    };
  }

  getEstateList() {
    return Array.from(this.estates.values()).map(e => ({
      estateId: e.estateId,
      name: e.name,
      chains: e.chains,
      status: e.status,
      createdAt: e.createdAt,
      lastActivity: e.lastActivity,
    }));
  }

  async _getChainView(estate, chainId) {
    const config = CHAIN_CONFIGS[chainId];
    if (!config) {
      return { chainId, chainName: 'Unknown', valueUsd: 0, assets: [] };
    }

    const deployment = estate.deployments?.find(d => d.chainId === chainId);
    const contractAddress = deployment?.contractAddress;

    const addressToQuery = contractAddress || estate.owner;
    if (!addressToQuery) {
      return { chainId, chainName: config.name, valueUsd: 0, assets: [] };
    }

    const assets = await chainAdapter.getAssets(addressToQuery, chainId).catch(() => []);
    const price = await this._getPrice(config.nativeCurrency.symbol);
    let valueUsd = 0;

    for (const asset of assets) {
      if (asset.type === 'native') {
        asset.priceUsd = price;
        asset.valueUsd = Number(asset.balance) * price;
        valueUsd += asset.valueUsd;
      }
    }

    return {
      chainId,
      chainName: config.name,
      color: config.color,
      icon: config.icon,
      valueUsd,
      valueFormatted: formatUsd(valueUsd),
      assets,
      contractAddress,
    };
  }

  async _getPrice(symbol) {
    const cached = this.priceCache.get(symbol);
    if (cached && Date.now() - cached.timestamp < this.priceCacheTTL) {
      return cached.price;
    }

    const coingeckoId = COINGECKO_IDS[symbol];
    if (!coingeckoId) return 0;

    const fallbackPrices = { ETH: 3500, MATIC: 0.85, AVAX: 35, BNB: 600, SOL: 180 };

    let price = fallbackPrices[symbol] || 0;
    try {
      const response = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${coingeckoId}&vs_currencies=usd`,
      );
      if (response.ok) {
        const data = await response.json();
        price = data[coingeckoId]?.usd || price;
      }
    } catch {
      // use fallback
    }

    this.priceCache.set(symbol, { price, timestamp: Date.now() });
    return price;
  }

  async deployToChain(config, chainId, chainConfig) {
    const response = await fetch(`${API.URL}/api/contracts/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        blockchain: chainConfig.type,
        network: chainConfig.name.toLowerCase(),
        ownerAddress: config.owner,
        assets: config.assets || [],
        beneficiaries: config.beneficiaries || [],
        deadMansSwitch: config.deadMansSwitch || { type: 'timeout', lockupPeriod: 365, gracePeriod: 30 },
        inheritanceTemplate: config.inheritanceTemplate || { type: 'perCapita' },
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => 'Unknown error');
      return { error: `Contract generation failed (${response.status}): ${errorBody}` };
    }

    const { contractCode, analysis } = await response.json();

    if (chainConfig.type === 'solana') {
      return {
        address: analysis?.programId || null,
        txHash: analysis?.deployTx || null,
        blockNumber: null,
        code: contractCode,
      };
    }

    return {
      address: analysis?.contractAddress || null,
      txHash: analysis?.deployTx || null,
      blockNumber: analysis?.blockNumber || null,
      code: contractCode,
    };
  }

  destroy() {
    stateSyncService.destroy();
    bridgeService.destroy();
  }
}

function getChainName(chainId) {
  return CHAIN_CONFIGS[chainId]?.name || String(chainId);
}

function formatUsd(value) {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
  return `$${value.toFixed(2)}`;
}

export const crossChainManager = new CrossChainManager();
