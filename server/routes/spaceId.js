/**
 * SPACE ID Integration Routes
 * Handles domain resolution proxy, fee quotes, and trust namespace management
 * 
 * Docs: https://docs.space.id/developer-guide/web3-name-api-and-sdk
 */

import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { DeployedContract } from '../models/DeployedContract.js';
import { createLogger } from '../utils/logger.js';
import { logSpaceIdEvent } from '../middleware/auditLogger.js';

const router = express.Router();
const logger = createLogger('SpaceId');

// SPACE ID Name API base URL
const SPACE_ID_API = 'https://nameapi.space.id';

// Chain configurations
const CHAIN_CONFIG = {
  56: { tld: 'bnb', network: 'BNB Smart Chain', symbol: 'BNB' },
  42161: { tld: 'arb', network: 'Arbitrum One', symbol: 'ETH' },
  1: { tld: 'eth', network: 'Ethereum', symbol: 'ETH' }
};

// Approximate pricing for fee estimates (per year, in native token)
const PRICING = {
  56: { 3: 0.23, 4: 0.045, 5: 0.007, usdRate: 220 },
  42161: { 3: 0.05, 4: 0.01, 5: 0.002, usdRate: 2000 },
  1: { 3: 0.05, 4: 0.01, 5: 0.002, usdRate: 2000 }
};

/**
 * @openapi
 * /api/spaceid/resolve:
 *   get:
 *     summary: Resolve a SPACE ID domain to an address
 *     tags: [SPACE ID]
 *     parameters:
 *       - name: domain
 *         in: query
 *         required: true
 *         schema:
 *           type: string
 *         description: Full domain name (e.g., spaceid.bnb)
 *     responses:
 *       200:
 *         description: Resolution result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 address:
 *                   type: string
 *                 code:
 *                   type: integer
 *                 msg:
 *                   type: string
 */
router.get('/resolve', async (req, res) => {
  try {
    const { domain } = req.query;
    
    if (!domain) {
      return res.status(400).json({ error: 'Domain is required' });
    }

    logger.info('Resolving domain', { domain });

    const response = await fetch(`${SPACE_ID_API}/getAddress?domain=${encodeURIComponent(domain)}`);
    const data = await response.json();

    logger.info('Domain resolved', { domain, code: data.code, hasAddress: !!data.address });

    // Log search event (only for authenticated requests)
    if (req.user) {
      logSpaceIdEvent(req, null, 'namespace_search', {
        domain,
        resolved: data.code === 0,
        hasAddress: !!data.address
      });
    }

    res.json(data);
  } catch (error) {
    logger.error('Domain resolution failed', { error: error.message });
    res.status(500).json({ error: 'Failed to resolve domain', message: error.message });
  }
});

/**
 * @openapi
 * /api/spaceid/reverse:
 *   get:
 *     summary: Reverse lookup - get primary name for an address
 *     tags: [SPACE ID]
 *     parameters:
 *       - name: chainId
 *         in: query
 *         required: true
 *         schema:
 *           type: integer
 *       - name: address
 *         in: query
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Reverse lookup result
 */
router.get('/reverse', async (req, res) => {
  try {
    const { chainId, address } = req.query;
    
    if (!chainId || !address) {
      return res.status(400).json({ error: 'chainId and address are required' });
    }

    logger.info('Reverse lookup', { chainId, address: address.substring(0, 10) });

    const response = await fetch(
      `${SPACE_ID_API}/getName?chainid=${chainId}&address=${encodeURIComponent(address)}`
    );
    const data = await response.json();

    res.json(data);
  } catch (error) {
    logger.error('Reverse lookup failed', { error: error.message });
    res.status(500).json({ error: 'Failed to reverse lookup', message: error.message });
  }
});

/**
 * @openapi
 * /api/spaceid/quote:
 *   post:
 *     summary: Get registration fee quote for a domain
 *     tags: [SPACE ID]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               label:
 *                 type: string
 *               chainId:
 *                 type: integer
 *               durationYears:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Fee quote
 */
router.post('/quote', async (req, res) => {
  try {
    const { label, chainId, durationYears = 1 } = req.body;
    
    if (!label || !chainId) {
      return res.status(400).json({ error: 'label and chainId are required' });
    }

    const pricing = PRICING[chainId] || PRICING[56];
    const config = CHAIN_CONFIG[chainId] || CHAIN_CONFIG[56];
    
    let baseFee;
    if (label.length === 3) {
      baseFee = pricing[3];
    } else if (label.length === 4) {
      baseFee = pricing[4];
    } else {
      baseFee = pricing[5];
    }
    
    const totalFee = baseFee * durationYears;
    const feeUsd = totalFee * pricing.usdRate;

    logger.info('Fee quote generated', { 
      label, 
      chainId, 
      durationYears, 
      fee: totalFee,
      feeUsd 
    });

    // Log quote event
    if (req.user) {
      logSpaceIdEvent(req, null, 'namespace_quote', {
        domain: `${label}.${config.tld}`,
        tld: config.tld,
        chainId,
        network: config.network,
        fee: totalFee,
        feeUsd
      });
    }

    res.json({
      fee: totalFee.toString(),
      feeFormatted: totalFee.toFixed(4),
      symbol: config.symbol,
      feeUsd,
      durationYears,
      estimated: true,
      note: 'Estimated pricing. Actual fee determined by SPACE ID contract.'
    });
  } catch (error) {
    logger.error('Quote generation failed', { error: error.message });
    res.status(500).json({ error: 'Failed to generate quote', message: error.message });
  }
});

/**
 * @openapi
 * /api/spaceid/register:
 *   post:
 *     summary: Register a domain (requires wallet signature from frontend)
 *     tags: [SPACE ID]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               label:
 *                 type: string
 *               chainId:
 *                 type: integer
 *               ownerAddress:
 *                 type: string
 *               setPrimaryName:
 *                 type: boolean
 *               durationYears:
 *                 type: integer
 *               referrer:
 *                 type: string
 *     responses:
 *       200:
 *         description: Registration initiated
 */
router.post('/register', verifyAuth, async (req, res) => {
  try {
    const { label, chainId, ownerAddress, setPrimaryName, durationYears, referrer } = req.body;
    const userId = req.user._id;
    
    if (!label || !chainId || !ownerAddress) {
      return res.status(400).json({ error: 'label, chainId, and ownerAddress are required' });
    }

    // Validate label
    if (!/^[a-z0-9-]+$/.test(label) || label.length < 3) {
      return res.status(400).json({ error: 'Invalid label format' });
    }

    logger.info('Registration request', { 
      userId: userId.toString(),
      label, 
      chainId, 
      ownerAddress: ownerAddress.substring(0, 10),
      setPrimaryName,
      referrer
    });

    // Note: Actual registration requires frontend to submit wallet transaction
    // using @web3-name-sdk/register package
    // This endpoint prepares the registration and returns parameters
    
    const config = CHAIN_CONFIG[chainId] || CHAIN_CONFIG[56];
    const tld = config.tld;
    const fullDomain = `${label}.${tld}`;

    // Return registration parameters for frontend
    res.json({
      success: true,
      message: 'Registration parameters prepared. Submit transaction from frontend.',
      params: {
        label,
        tld,
        fullDomain,
        chainId,
        network: config.network,
        ownerAddress,
        setPrimaryName: setPrimaryName !== false,
        durationYears: durationYears || 1,
        referrer: referrer || null
      },
      // Placeholder - actual txHash comes from frontend after wallet signs
      txHash: null,
      requiresWalletSignature: true
    });
  } catch (error) {
    logger.error('Registration preparation failed', { error: error.message });
    res.status(500).json({ error: 'Failed to prepare registration', message: error.message });
  }
});

/**
 * @openapi
 * /api/trusts/{contractAddress}/namespace:
 *   post:
 *     summary: Attach a SPACE ID domain to a trust contract
 *     tags: [SPACE ID]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: contractAddress
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               domain:
 *                 type: string
 *               tld:
 *                 type: string
 *               chainId:
 *                 type: integer
 *               network:
 *                 type: string
 *               txHash:
 *                 type: string
 *               setPrimaryName:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Domain attached successfully
 */
router.post('/trusts/:contractAddress/namespace', verifyAuth, async (req, res) => {
  try {
    const { contractAddress } = req.params;
    const { domain, tld, chainId, network, txHash, setPrimaryName } = req.body;
    const userId = req.user._id;

    if (!domain || !chainId) {
      return res.status(400).json({ error: 'domain and chainId are required' });
    }

    logger.info('Attaching namespace to trust', {
      userId: userId.toString(),
      contractAddress: contractAddress.substring(0, 10),
      domain
    });

    // Find the deployed contract
    const contract = await DeployedContract.findOne({ 
      contractAddress: contractAddress.toLowerCase()
    });

    if (!contract) {
      return res.status(404).json({ error: 'Trust contract not found' });
    }

    // Verify user owns this contract
    const userWallets = (req.user.wallets || []).map(w => w.address.toLowerCase());
    if (!userWallets.includes(contract.userAddress.toLowerCase())) {
      return res.status(403).json({ error: 'Unauthorized - you do not own this trust' });
    }

    // Update contract with SPACE ID namespace
    const spaceIdData = {
      domain,
      tld: tld || domain.split('.').pop(),
      chainId,
      network: network || CHAIN_CONFIG[chainId]?.network,
      txHash,
      setPrimaryName: setPrimaryName !== false,
      registeredBy: userId.toString(),
      registeredAt: new Date().toISOString()
    };

    contract.contractInfo = {
      ...contract.contractInfo,
      spaceId: spaceIdData
    };

    await contract.save();

    logger.info('Namespace attached successfully', {
      contractAddress: contractAddress.substring(0, 10),
      domain
    });

    // Log attach event
    logSpaceIdEvent(req, contractAddress, 'namespace_attach', {
      domain,
      tld: spaceIdData.tld,
      chainId,
      network: spaceIdData.network,
      txHash,
      setPrimaryName
    });

    res.json({
      success: true,
      message: 'Domain attached to trust',
      namespace: spaceIdData
    });
  } catch (error) {
    logger.error('Failed to attach namespace', { error: error.message });
    res.status(500).json({ error: 'Failed to attach domain', message: error.message });
  }
});

/**
 * @openapi
 * /api/trusts/{contractAddress}/namespace:
 *   get:
 *     summary: Get namespace data for a trust contract
 *     tags: [SPACE ID]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: contractAddress
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Namespace data
 */
router.get('/trusts/:contractAddress/namespace', verifyAuth, async (req, res) => {
  try {
    const { contractAddress } = req.params;
    const userId = req.user._id;

    const contract = await DeployedContract.findOne({ 
      contractAddress: contractAddress.toLowerCase()
    });

    if (!contract) {
      return res.status(404).json({ error: 'Trust contract not found' });
    }

    // Verify user has access to this contract
    const userWallets = (req.user.wallets || []).map(w => w.address.toLowerCase());
    if (!userWallets.includes(contract.userAddress.toLowerCase())) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const spaceId = contract.contractInfo?.spaceId;
    
    if (!spaceId) {
      return res.status(404).json({ error: 'No namespace attached to this trust' });
    }

    res.json(spaceId);
  } catch (error) {
    logger.error('Failed to get namespace', { error: error.message });
    res.status(500).json({ error: 'Failed to get namespace', message: error.message });
  }
});

/**
 * @openapi
 * /api/trusts/{contractAddress}/namespace:
 *   delete:
 *     summary: Remove namespace from a trust contract
 *     tags: [SPACE ID]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: contractAddress
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Namespace removed
 */
router.delete('/trusts/:contractAddress/namespace', verifyAuth, async (req, res) => {
  try {
    const { contractAddress } = req.params;
    const userId = req.user._id;

    const contract = await DeployedContract.findOne({ 
      contractAddress: contractAddress.toLowerCase()
    });

    if (!contract) {
      return res.status(404).json({ error: 'Trust contract not found' });
    }

    // Verify user owns this contract
    const userWallets = (req.user.wallets || []).map(w => w.address.toLowerCase());
    if (!userWallets.includes(contract.userAddress.toLowerCase())) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Remove namespace
    const removedDomain = contract.contractInfo?.spaceId?.domain;
    if (contract.contractInfo?.spaceId) {
      delete contract.contractInfo.spaceId;
      contract.markModified('contractInfo');
      await contract.save();
    }

    logger.info('Namespace removed', {
      contractAddress: contractAddress.substring(0, 10)
    });

    // Log remove event
    logSpaceIdEvent(req, contractAddress, 'namespace_remove', {
      domain: removedDomain
    });

    res.json({
      success: true,
      message: 'Namespace removed from trust'
    });
  } catch (error) {
    logger.error('Failed to remove namespace', { error: error.message });
    res.status(500).json({ error: 'Failed to remove namespace', message: error.message });
  }
});

export default router;
