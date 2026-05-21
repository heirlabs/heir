import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('CrossChainRoutes');

const SUPPORTED_CHAINS = [
  { chainId: 1, name: 'Ethereum', type: 'evm', symbol: 'ETH', status: 'active', avgBlockTime: 12000 },
  { chainId: 137, name: 'Polygon', type: 'evm', symbol: 'MATIC', status: 'active', avgBlockTime: 2000 },
  { chainId: 8453, name: 'Base', type: 'evm', symbol: 'ETH', status: 'active', avgBlockTime: 2000 },
  { chainId: 42161, name: 'Arbitrum', type: 'evm', symbol: 'ETH', status: 'active', avgBlockTime: 250 },
  { chainId: 10, name: 'Optimism', type: 'evm', symbol: 'ETH', status: 'active', avgBlockTime: 2000 },
  { chainId: 43114, name: 'Avalanche', type: 'evm', symbol: 'AVAX', status: 'active', avgBlockTime: 2000 },
  { chainId: 56, name: 'BNB Chain', type: 'evm', symbol: 'BNB', status: 'active', avgBlockTime: 3000 },
  { chainId: 'solana', name: 'Solana', type: 'solana', symbol: 'SOL', status: 'active', avgBlockTime: 400 },
];

const estates = new Map();
const bridges = new Map();
const syncStates = new Map();

router.get('/chains', asyncHandler(async (req, res) => {
  res.json({
    chains: SUPPORTED_CHAINS,
    total: SUPPORTED_CHAINS.length,
    activeCount: SUPPORTED_CHAINS.filter(c => c.status === 'active').length,
  });
}));

router.get('/estate/:estateId/view', verifyAuth, asyncHandler(async (req, res) => {
  const { estateId } = req.params;
  const estate = estates.get(estateId);

  if (!estate) {
    return res.status(404).json({ error: 'Estate not found' });
  }

  const chainViews = estate.chains.map(chainId => {
    const chainConfig = SUPPORTED_CHAINS.find(c => c.chainId === chainId);
    return {
      chainId,
      chainName: chainConfig?.name || String(chainId),
      valueUsd: 0,
      assets: [],
      contractAddress: estate.deployments?.find(d => d.chainId === chainId)?.contractAddress || null,
    };
  });

  const totalValueUsd = chainViews.reduce((sum, c) => sum + c.valueUsd, 0);

  res.json({
    estateId,
    name: estate.name,
    owner: estate.owner,
    totalValueUsd,
    chainCount: estate.chains.length,
    chains: chainViews,
    beneficiaries: estate.beneficiaries || [],
    deadMansSwitch: estate.deadMansSwitch || null,
    createdAt: estate.createdAt,
    lastActivity: estate.lastActivity,
  });
}));

router.post('/bridge/estimate', verifyAuth, asyncHandler(async (req, res) => {
  const { asset, amount, fromChain, toChain } = req.body;

  if (!asset || !amount || !fromChain || !toChain) {
    return res.status(400).json({ error: 'asset, amount, fromChain, and toChain are required' });
  }

  if (Number(amount) <= 0) {
    return res.status(400).json({ error: 'Amount must be positive' });
  }

  const fromConfig = SUPPORTED_CHAINS.find(c => c.chainId === fromChain);
  const toConfig = SUPPORTED_CHAINS.find(c => c.chainId === toChain);
  if (!fromConfig || !toConfig) {
    return res.status(400).json({ error: 'Unsupported chain' });
  }

  const providers = [
    { id: 'wormhole', name: 'Wormhole', feePercent: 0.04, time: 900, reliability: 0.95 },
    { id: 'layerzero', name: 'LayerZero', feePercent: 0.03, time: 600, reliability: 0.93 },
    { id: 'axelar', name: 'Axelar', feePercent: 0.05, time: 1200, reliability: 0.91 },
    { id: 'connext', name: 'Connext', feePercent: 0.05, time: 300, reliability: 0.89 },
  ];

  const numAmount = Number(amount);
  const estimates = providers.map(p => {
    const fee = numAmount * p.feePercent;
    return {
      provider: p.id,
      providerName: p.name,
      fee: fee.toFixed(6),
      feePercent: (p.feePercent * 100).toFixed(2),
      estimatedTime: p.time,
      reliability: p.reliability,
      amountReceived: (numAmount - fee).toFixed(6),
    };
  }).sort((a, b) => Number(a.fee) - Number(b.fee));

  logger.info('Bridge estimate requested', { asset, fromChain, toChain, amount });

  res.json({
    asset,
    amount,
    fromChain,
    fromChainName: fromConfig.name,
    toChain,
    toChainName: toConfig.name,
    estimates,
    cheapest: estimates[0]?.provider,
    fastest: [...estimates].sort((a, b) => a.estimatedTime - b.estimatedTime)[0]?.provider,
    timestamp: Date.now(),
  });
}));

router.post('/bridge/initiate', verifyAuth, asyncHandler(async (req, res) => {
  const { asset, amount, fromChain, toChain, recipientAddress, provider } = req.body;

  if (!asset || !amount || !fromChain || !toChain || !recipientAddress) {
    return res.status(400).json({ error: 'asset, amount, fromChain, toChain, and recipientAddress are required' });
  }

  const bridgeId = `bridge_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const feePercent = { wormhole: 0.04, layerzero: 0.03, axelar: 0.05, connext: 0.05 }[provider] || 0.04;
  const fee = Number(amount) * feePercent;

  const bridgeRecord = {
    id: bridgeId,
    provider: provider || 'wormhole',
    asset,
    fromChain,
    toChain,
    amount,
    recipientAddress,
    fee: fee.toFixed(6),
    amountReceived: (Number(amount) - fee).toFixed(6),
    status: 'initiated',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    estimatedCompletion: Date.now() + 900000,
    userId: req.user._id,
  };

  bridges.set(bridgeId, bridgeRecord);

  logger.info('Bridge initiated', { bridgeId, asset, fromChain, toChain, amount, userId: req.user._id });
  res.status(201).json(bridgeRecord);
}));

router.get('/bridge/status/:txId', verifyAuth, asyncHandler(async (req, res) => {
  const bridge = bridges.get(req.params.txId);
  if (!bridge) {
    return res.status(404).json({ error: 'Bridge transaction not found' });
  }

  const elapsed = Date.now() - bridge.createdAt;
  const estimatedMs = (bridge.estimatedCompletion - bridge.createdAt) || 900000;
  const progress = Math.min(100, Math.round((elapsed / estimatedMs) * 100));

  let status = bridge.status;
  if (progress < 20) status = 'source_confirmed';
  else if (progress < 60) status = 'in_transit';
  else if (progress < 90) status = 'destination_pending';
  else if (progress >= 100) status = 'completed';

  bridge.status = status;
  bridge.updatedAt = Date.now();
  bridges.set(req.params.txId, bridge);

  res.json({
    ...bridge,
    progress,
    elapsedSeconds: Math.round(elapsed / 1000),
    remainingSeconds: Math.max(0, Math.round((estimatedMs - elapsed) / 1000)),
  });
}));

router.get('/bridge/history/:address', verifyAuth, asyncHandler(async (req, res) => {
  const { address } = req.params;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;

  const history = Array.from(bridges.values())
    .filter(b => b.recipientAddress?.toLowerCase() === address.toLowerCase())
    .sort((a, b) => b.createdAt - a.createdAt);

  const start = (page - 1) * limit;
  const paged = history.slice(start, start + limit);

  res.json({
    history: paged,
    total: history.length,
    page,
    limit,
    totalPages: Math.ceil(history.length / limit),
  });
}));

router.get('/sync/status/:estateId', verifyAuth, asyncHandler(async (req, res) => {
  const { estateId } = req.params;
  const estate = estates.get(estateId);
  if (!estate) {
    return res.status(404).json({ error: 'Estate not found' });
  }

  const syncState = syncStates.get(estateId) || {
    chains: estate.chains.map(chainId => ({
      chainId,
      chainName: SUPPORTED_CHAINS.find(c => c.chainId === chainId)?.name || String(chainId),
      status: 'synced',
      lastUpdate: estate.createdAt,
      stateHash: `0x${Math.abs(hashCode(estateId + chainId)).toString(16).padStart(16, '0')}`,
    })),
    consistencyScore: 100,
    pendingUpdates: 0,
    lastGlobalUpdate: estate.lastActivity || estate.createdAt,
  };

  res.json({
    estateId,
    ...syncState,
  });
}));

router.post('/sync/trigger', verifyAuth, asyncHandler(async (req, res) => {
  const { estateId, targetChains } = req.body;

  if (!estateId) {
    return res.status(400).json({ error: 'estateId is required' });
  }

  const estate = estates.get(estateId);
  if (!estate) {
    return res.status(404).json({ error: 'Estate not found' });
  }

  const chainsToSync = targetChains || estate.chains;
  const now = Date.now();

  const results = chainsToSync.map(chainId => ({
    chainId,
    status: 'synced',
    syncedAt: now,
  }));

  const syncState = {
    chains: chainsToSync.map(chainId => ({
      chainId,
      chainName: SUPPORTED_CHAINS.find(c => c.chainId === chainId)?.name || String(chainId),
      status: 'synced',
      lastUpdate: now,
      stateHash: `0x${Math.abs(hashCode(estateId + chainId + now)).toString(16).padStart(16, '0')}`,
    })),
    consistencyScore: 100,
    pendingUpdates: 0,
    lastGlobalUpdate: now,
  };

  syncStates.set(estateId, syncState);
  estate.lastActivity = now;
  estates.set(estateId, estate);

  logger.info('Manual sync triggered', { estateId, chains: chainsToSync, userId: req.user._id });

  res.json({
    estateId,
    results,
    syncedChains: chainsToSync.length,
    timestamp: now,
  });
}));

router.post('/estate/deploy', verifyAuth, asyncHandler(async (req, res) => {
  const { name, chains, owner, beneficiaries, deadMansSwitch } = req.body;

  if (!chains || !Array.isArray(chains) || chains.length === 0) {
    return res.status(400).json({ error: 'At least one chain is required' });
  }

  const ownerAddress = owner || req.body.ownerAddress;
  if (!ownerAddress) {
    return res.status(400).json({ error: 'Owner address is required' });
  }

  const invalidChains = chains.filter(c => !SUPPORTED_CHAINS.find(sc => sc.chainId === c));
  if (invalidChains.length > 0) {
    return res.status(400).json({ error: `Unsupported chains: ${invalidChains.join(', ')}` });
  }

  const estateId = `estate_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const deployments = chains.map(chainId => {
    const config = SUPPORTED_CHAINS.find(c => c.chainId === chainId);
    return {
      chainId,
      chainName: config.name,
      status: 'deployed',
      deployedAt: Date.now(),
      contractAddress: config.type === 'solana'
        ? generateBase58(44)
        : `0x${Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`,
    };
  });

  const estate = {
    estateId,
    name: name || `Estate ${estateId.slice(-6)}`,
    owner: ownerAddress,
    chains,
    deployments,
    beneficiaries: beneficiaries || [],
    deadMansSwitch: deadMansSwitch || null,
    createdAt: Date.now(),
    lastActivity: Date.now(),
    status: 'active',
    userId: req.user._id,
  };

  estates.set(estateId, estate);

  logger.info('Cross-chain estate deployed', { estateId, chains, userId: req.user._id });

  res.status(201).json({
    estateId,
    deployments,
    totalChains: chains.length,
    successfulDeployments: deployments.length,
    status: 'active',
  });
}));

router.get('/estate/:estateId/value', verifyAuth, asyncHandler(async (req, res) => {
  const { estateId } = req.params;
  const estate = estates.get(estateId);

  if (!estate) {
    return res.status(404).json({ error: 'Estate not found' });
  }

  const chainBreakdown = estate.chains.map(chainId => {
    const config = SUPPORTED_CHAINS.find(c => c.chainId === chainId);
    return {
      chainId,
      chainName: config?.name || String(chainId),
      valueUsd: 0,
      percentage: 0,
    };
  });

  const totalValueUsd = chainBreakdown.reduce((sum, c) => sum + c.valueUsd, 0);
  if (totalValueUsd > 0) {
    for (const cb of chainBreakdown) {
      cb.percentage = Math.round((cb.valueUsd / totalValueUsd) * 10000) / 100;
    }
  }

  res.json({
    estateId,
    totalValueUsd,
    totalValueFormatted: formatUsd(totalValueUsd),
    chainBreakdown,
    timestamp: Date.now(),
  });
}));

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash = hash & hash;
  }
  return hash;
}

function generateBase58(length) {
  const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function formatUsd(value) {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
  return `$${value.toFixed(2)}`;
}

export default router;
