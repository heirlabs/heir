import { chainAdapter, CHAIN_CONFIGS } from './chain-adapter.js';

const BRIDGE_PROVIDERS = {
  wormhole: {
    id: 'wormhole',
    name: 'Wormhole',
    website: 'https://wormhole.com',
    reliabilityScore: 0.95,
    supportedChains: [1, 137, 8453, 42161, 10, 43114, 56, 'solana'],
    avgTransferTime: 900,
    feePercent: 0.04,
    minTransfer: '0.001',
    maxTransfer: '1000000',
  },
  layerzero: {
    id: 'layerzero',
    name: 'LayerZero',
    website: 'https://layerzero.network',
    reliabilityScore: 0.93,
    supportedChains: [1, 137, 8453, 42161, 10, 43114, 56],
    avgTransferTime: 600,
    feePercent: 0.03,
    minTransfer: '0.01',
    maxTransfer: '500000',
  },
  axelar: {
    id: 'axelar',
    name: 'Axelar',
    website: 'https://axelar.network',
    reliabilityScore: 0.91,
    supportedChains: [1, 137, 8453, 42161, 10, 43114, 56],
    avgTransferTime: 1200,
    feePercent: 0.05,
    minTransfer: '0.01',
    maxTransfer: '2000000',
  },
  connext: {
    id: 'connext',
    name: 'Connext',
    website: 'https://connext.network',
    reliabilityScore: 0.89,
    supportedChains: [1, 137, 8453, 42161, 10, 56],
    avgTransferTime: 300,
    feePercent: 0.05,
    minTransfer: '0.001',
    maxTransfer: '100000',
  },
};

const ROUTE_MATRIX = buildRouteMatrix();

function buildRouteMatrix() {
  const matrix = new Map();
  for (const provider of Object.values(BRIDGE_PROVIDERS)) {
    for (const fromChain of provider.supportedChains) {
      for (const toChain of provider.supportedChains) {
        if (fromChain === toChain) continue;
        const key = `${fromChain}->${toChain}`;
        if (!matrix.has(key)) {
          matrix.set(key, []);
        }
        matrix.get(key).push(provider.id);
      }
    }
  }
  return matrix;
}

const BRIDGE_STATUS = {
  PENDING: 'pending',
  INITIATED: 'initiated',
  SOURCE_CONFIRMED: 'source_confirmed',
  IN_TRANSIT: 'in_transit',
  DESTINATION_PENDING: 'destination_pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

export class BridgeService {
  constructor() {
    this.activeBridges = new Map();
    this.bridgeHistory = new Map();
    this.statusPollers = new Map();
  }

  getSupportedRoutes(fromChain) {
    const routes = [];
    for (const [key, providers] of ROUTE_MATRIX.entries()) {
      if (!key.startsWith(`${fromChain}->`)) continue;
      const toChain = key.split('->')[1];
      const toChainId = toChain === 'solana' ? 'solana' : Number(toChain);
      const toConfig = CHAIN_CONFIGS[toChainId];
      if (!toConfig) continue;
      routes.push({
        fromChain,
        toChain: toChainId,
        toChainName: toConfig.name,
        providers: providers.map(pid => ({
          id: pid,
          name: BRIDGE_PROVIDERS[pid].name,
          reliability: BRIDGE_PROVIDERS[pid].reliabilityScore,
          avgTime: BRIDGE_PROVIDERS[pid].avgTransferTime,
          feePercent: BRIDGE_PROVIDERS[pid].feePercent,
        })),
      });
    }
    return routes;
  }

  async estimateBridgeCost(asset, fromChain, toChain) {
    const routeKey = `${fromChain}->${toChain}`;
    const providerIds = ROUTE_MATRIX.get(routeKey);
    if (!providerIds || providerIds.length === 0) {
      throw new Error(`No bridge route available from ${fromChain} to ${toChain}`);
    }

    const estimates = [];
    const gasPriceResults = await Promise.allSettled([
      chainAdapter.getGasPrice(fromChain),
      chainAdapter.getGasPrice(toChain),
    ]);

    const sourceGas = gasPriceResults[0].status === 'fulfilled' ? gasPriceResults[0].value : null;
    const destGas = gasPriceResults[1].status === 'fulfilled' ? gasPriceResults[1].value : null;

    for (const pid of providerIds) {
      const provider = BRIDGE_PROVIDERS[pid];
      const amount = Number(asset.amount);
      const bridgeFee = amount * provider.feePercent;
      const sourceGasCost = sourceGas ? Number(sourceGas.gwei || sourceGas.lamports || 0) * 0.00021 : 0.001;
      const destGasCost = destGas ? Number(destGas.gwei || destGas.lamports || 0) * 0.00021 : 0.001;
      const totalFee = bridgeFee + sourceGasCost + destGasCost;

      estimates.push({
        provider: provider.id,
        providerName: provider.name,
        bridgeFee: bridgeFee.toFixed(6),
        sourceGasCost: sourceGasCost.toFixed(6),
        destGasCost: destGasCost.toFixed(6),
        totalFee: totalFee.toFixed(6),
        feePercent: (provider.feePercent * 100).toFixed(2),
        estimatedTime: provider.avgTransferTime,
        estimatedTimeFormatted: formatDuration(provider.avgTransferTime),
        reliability: provider.reliabilityScore,
        amountReceived: (amount - totalFee).toFixed(6),
        minTransfer: provider.minTransfer,
        maxTransfer: provider.maxTransfer,
      });
    }

    estimates.sort((a, b) => Number(a.totalFee) - Number(b.totalFee));

    return {
      asset,
      fromChain,
      toChain,
      estimates,
      cheapest: estimates[0]?.provider || null,
      fastest: [...estimates].sort((a, b) => a.estimatedTime - b.estimatedTime)[0]?.provider || null,
      safest: [...estimates].sort((a, b) => b.reliability - a.reliability)[0]?.provider || null,
      timestamp: Date.now(),
    };
  }

  async getBestRoute(asset, fromChain, toChain, preference = 'cheapest') {
    const costEstimate = await this.estimateBridgeCost(asset, fromChain, toChain);
    const sortFns = {
      cheapest: (a, b) => Number(a.totalFee) - Number(b.totalFee),
      fastest: (a, b) => a.estimatedTime - b.estimatedTime,
      safest: (a, b) => b.reliability - a.reliability,
    };
    const sortFn = sortFns[preference] || sortFns.cheapest;
    const sorted = [...costEstimate.estimates].sort(sortFn);
    return {
      recommended: sorted[0],
      alternatives: sorted.slice(1),
      preference,
      fromChain,
      toChain,
    };
  }

  async initiateBridge(params) {
    const { asset, fromChain, toChain, amount, recipientAddress, provider: preferredProvider } = params;

    const routeKey = `${fromChain}->${toChain}`;
    const availableProviders = ROUTE_MATRIX.get(routeKey);
    if (!availableProviders || availableProviders.length === 0) {
      throw new Error(`No bridge route from ${fromChain} to ${toChain}`);
    }

    const selectedProvider = preferredProvider && availableProviders.includes(preferredProvider)
      ? preferredProvider
      : availableProviders[0];

    const providerConfig = BRIDGE_PROVIDERS[selectedProvider];

    if (Number(amount) < Number(providerConfig.minTransfer)) {
      throw new Error(`Amount below minimum transfer of ${providerConfig.minTransfer}`);
    }
    if (Number(amount) > Number(providerConfig.maxTransfer)) {
      throw new Error(`Amount exceeds maximum transfer of ${providerConfig.maxTransfer}`);
    }

    const bridgeId = `bridge_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const bridgeFee = Number(amount) * providerConfig.feePercent;

    const bridgeRecord = {
      id: bridgeId,
      provider: selectedProvider,
      providerName: providerConfig.name,
      asset,
      fromChain,
      toChain,
      amount,
      recipientAddress,
      fee: bridgeFee.toFixed(6),
      amountReceived: (Number(amount) - bridgeFee).toFixed(6),
      status: BRIDGE_STATUS.INITIATED,
      estimatedTime: providerConfig.avgTransferTime,
      estimatedCompletion: Date.now() + providerConfig.avgTransferTime * 1000,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      sourceTxHash: null,
      destinationTxHash: null,
      statusHistory: [
        { status: BRIDGE_STATUS.INITIATED, timestamp: Date.now(), detail: `Bridge initiated via ${providerConfig.name}` },
      ],
    };

    this.activeBridges.set(bridgeId, bridgeRecord);
    this._addToHistory(recipientAddress, bridgeRecord);
    this._startStatusPolling(bridgeId);

    return bridgeRecord;
  }

  async trackBridge(txId) {
    const bridge = this.activeBridges.get(txId);
    if (!bridge) {
      throw new Error(`Bridge transaction ${txId} not found`);
    }

    const elapsed = Date.now() - bridge.createdAt;
    const estimatedMs = bridge.estimatedTime * 1000;

    if (bridge.status === BRIDGE_STATUS.COMPLETED || bridge.status === BRIDGE_STATUS.FAILED || bridge.status === BRIDGE_STATUS.REFUNDED) {
      return bridge;
    }

    let newStatus = bridge.status;
    if (elapsed < estimatedMs * 0.2) {
      newStatus = BRIDGE_STATUS.SOURCE_CONFIRMED;
    } else if (elapsed < estimatedMs * 0.6) {
      newStatus = BRIDGE_STATUS.IN_TRANSIT;
    } else if (elapsed < estimatedMs * 0.9) {
      newStatus = BRIDGE_STATUS.DESTINATION_PENDING;
    } else if (elapsed >= estimatedMs) {
      newStatus = BRIDGE_STATUS.COMPLETED;
    }

    if (newStatus !== bridge.status) {
      bridge.status = newStatus;
      bridge.updatedAt = Date.now();
      bridge.statusHistory.push({
        status: newStatus,
        timestamp: Date.now(),
        detail: getStatusDetail(newStatus),
      });
      if (newStatus === BRIDGE_STATUS.COMPLETED) {
        // Placeholder until bridge provider SDKs return real destination tx hashes
        bridge.destinationTxHash = null;
        this._stopStatusPolling(txId);
      }
      this.activeBridges.set(txId, bridge);
    }

    return {
      ...bridge,
      progress: Math.min(100, Math.round((elapsed / estimatedMs) * 100)),
      elapsedSeconds: Math.round(elapsed / 1000),
      remainingSeconds: Math.max(0, Math.round((estimatedMs - elapsed) / 1000)),
    };
  }

  async handleBridgeFailure(txId) {
    const bridge = this.activeBridges.get(txId);
    if (!bridge) {
      throw new Error(`Bridge transaction ${txId} not found`);
    }

    const routeKey = `${bridge.fromChain}->${bridge.toChain}`;
    const availableProviders = ROUTE_MATRIX.get(routeKey) || [];
    const alternativeProviders = availableProviders.filter(p => p !== bridge.provider);

    bridge.status = BRIDGE_STATUS.FAILED;
    bridge.updatedAt = Date.now();
    bridge.statusHistory.push({
      status: BRIDGE_STATUS.FAILED,
      timestamp: Date.now(),
      detail: 'Bridge transfer failed',
    });
    this.activeBridges.set(txId, bridge);
    this._stopStatusPolling(txId);

    const recovery = {
      failedBridge: bridge,
      canRetry: true,
      alternativeProviders: alternativeProviders.map(pid => ({
        id: pid,
        name: BRIDGE_PROVIDERS[pid].name,
        reliability: BRIDGE_PROVIDERS[pid].reliabilityScore,
      })),
      suggestedAction: alternativeProviders.length > 0
        ? `Retry with ${BRIDGE_PROVIDERS[alternativeProviders[0]].name}`
        : 'Contact support for manual recovery',
    };

    if (alternativeProviders.length > 0) {
      recovery.retryParams = {
        asset: bridge.asset,
        fromChain: bridge.fromChain,
        toChain: bridge.toChain,
        amount: bridge.amount,
        recipientAddress: bridge.recipientAddress,
        provider: alternativeProviders[0],
      };
    }

    return recovery;
  }

  getBridgeHistory(address) {
    return this.bridgeHistory.get(address) || [];
  }

  getActiveBridges() {
    return Array.from(this.activeBridges.values()).filter(
      b => b.status !== BRIDGE_STATUS.COMPLETED && b.status !== BRIDGE_STATUS.FAILED && b.status !== BRIDGE_STATUS.REFUNDED,
    );
  }

  getProviders() {
    return Object.values(BRIDGE_PROVIDERS);
  }

  _addToHistory(address, bridge) {
    const history = this.bridgeHistory.get(address) || [];
    history.unshift({
      id: bridge.id,
      provider: bridge.providerName,
      fromChain: bridge.fromChain,
      toChain: bridge.toChain,
      amount: bridge.amount,
      asset: bridge.asset,
      status: bridge.status,
      createdAt: bridge.createdAt,
    });
    if (history.length > 100) history.length = 100;
    this.bridgeHistory.set(address, history);
  }

  _startStatusPolling(bridgeId) {
    const interval = setInterval(() => {
      this.trackBridge(bridgeId).catch(() => this._stopStatusPolling(bridgeId));
    }, 15000);
    this.statusPollers.set(bridgeId, interval);
  }

  _stopStatusPolling(bridgeId) {
    const interval = this.statusPollers.get(bridgeId);
    if (interval) {
      clearInterval(interval);
      this.statusPollers.delete(bridgeId);
    }
  }

  destroy() {
    for (const interval of this.statusPollers.values()) {
      clearInterval(interval);
    }
    this.statusPollers.clear();
  }
}

function formatDuration(seconds) {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${(seconds / 3600).toFixed(1)}h`;
}

function getStatusDetail(status) {
  const details = {
    [BRIDGE_STATUS.SOURCE_CONFIRMED]: 'Source chain transaction confirmed',
    [BRIDGE_STATUS.IN_TRANSIT]: 'Assets in transit between chains',
    [BRIDGE_STATUS.DESTINATION_PENDING]: 'Awaiting confirmation on destination chain',
    [BRIDGE_STATUS.COMPLETED]: 'Bridge transfer completed successfully',
    [BRIDGE_STATUS.FAILED]: 'Bridge transfer failed',
    [BRIDGE_STATUS.REFUNDED]: 'Assets refunded to source',
  };
  return details[status] || status;
}

export const bridgeService = new BridgeService();
export { BRIDGE_PROVIDERS, BRIDGE_STATUS };
