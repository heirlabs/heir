import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('SDK');

const SDK_VERSION = '1.0.0';
const startTime = Date.now();

const metricsStore = {
  contractGenerations: 0,
  deployments: 0,
  gasEstimations: 0,
  verifications: 0,
  errors: 0,
  lastGeneration: null,
  lastDeployment: null,
  lastEstimation: null,
  networkUsage: {},
  templateUsage: {},
};

router.get('/status', (req, res) => {
  const uptimeMs = Date.now() - startTime;
  const uptimeHours = (uptimeMs / 3600000).toFixed(2);

  res.json({
    status: 'operational',
    version: SDK_VERSION,
    uptime: {
      ms: uptimeMs,
      hours: parseFloat(uptimeHours),
    },
    timestamp: new Date().toISOString(),
    capabilities: {
      contractGeneration: true,
      deployment: true,
      verification: true,
      gasEstimation: true,
      cli: true,
    },
    supportedNetworks: {
      evm: ['ethereum', 'polygon', 'base', 'avalanche', 'arbitrum', 'optimism'],
      solana: ['solana', 'solana-devnet', 'solana-testnet'],
    },
    supportedTemplates: [
      'common-law',
      'civil-law',
      'islamic-mirth',
      'islamic-wasiyyah',
      'islamic-waqf',
      'jewish',
      'christian',
      'hindu',
      'chinese',
      'japanese',
      'african',
      'indigenous',
    ],
  });
});

router.get('/metrics', (req, res) => {
  const uptimeMs = Date.now() - startTime;

  res.json({
    uptime: {
      ms: uptimeMs,
      hours: parseFloat((uptimeMs / 3600000).toFixed(2)),
    },
    timestamp: new Date().toISOString(),
    operations: {
      contractGenerations: metricsStore.contractGenerations,
      deployments: metricsStore.deployments,
      gasEstimations: metricsStore.gasEstimations,
      verifications: metricsStore.verifications,
      errors: metricsStore.errors,
      total: metricsStore.contractGenerations + metricsStore.deployments
        + metricsStore.gasEstimations + metricsStore.verifications,
    },
    lastActivity: {
      generation: metricsStore.lastGeneration,
      deployment: metricsStore.lastDeployment,
      estimation: metricsStore.lastEstimation,
    },
    networkUsage: metricsStore.networkUsage,
    templateUsage: metricsStore.templateUsage,
  });
});

router.post('/metrics/record', verifyAuth, (req, res) => {
  const { operation, network, template, error } = req.body;

  if (!operation) {
    return res.status(400).json({ error: 'operation field is required' });
  }

  const now = new Date().toISOString();

  switch (operation) {
    case 'generate':
      metricsStore.contractGenerations++;
      metricsStore.lastGeneration = now;
      if (template) {
        metricsStore.templateUsage[template] = (metricsStore.templateUsage[template] || 0) + 1;
      }
      break;
    case 'deploy':
      metricsStore.deployments++;
      metricsStore.lastDeployment = now;
      break;
    case 'estimate':
      metricsStore.gasEstimations++;
      metricsStore.lastEstimation = now;
      break;
    case 'verify':
      metricsStore.verifications++;
      break;
    default:
      return res.status(400).json({ error: `Unknown operation: ${operation}` });
  }

  if (network) {
    metricsStore.networkUsage[network] = (metricsStore.networkUsage[network] || 0) + 1;
  }

  if (error) {
    metricsStore.errors++;
  }

  logger.info(`SDK metric recorded: ${operation}`, { network, template });

  res.json({ success: true, recorded: { operation, network, template, timestamp: now } });
});

export default router;
