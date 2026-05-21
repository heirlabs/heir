import express from 'express';
import SolanaService from '../services/solanaService.js';
import { generateSolanaContract } from '../generators/solana.js';
import { verifyAuth } from '../middleware/auth.js';
import StripeService from '../services/stripeService.js';
import logger from '../utils/logger.js';

const router = express.Router();
const solanaService = new SolanaService();

/**
 * Solana Smart Contract Routes
 * 
 * Handles Solana contract generation, compilation, and deployment
 * Each user gets a UNIQUE smart contract deployed to Solana
 */

// GET /api/solana/status - Check if Solana deployment is configured
router.get('/status', async (req, res) => {
  try {
    const config = await solanaService.isConfigured();
    
    res.json({
      ready: config.ready,
      details: config,
      message: config.ready
        ? 'Solana compiler service is ready'
        : 'Solana compiler service not ready. Ensure COMPILER_SERVICE_URL/COMPILER_SERVICE_SECRET are set and the chain-compiler service is healthy.'
    });
  } catch (error) {
    logger.error('Error checking Solana status', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

// GET /api/solana/cost?network=devnet - Get deployment cost estimate
router.get('/cost', async (req, res) => {
  try {
    const { network = 'devnet' } = req.query;
    const cost = await solanaService.getDeploymentCost(network);
    
    res.json(cost);
  } catch (error) {
    logger.error('Error getting deployment cost', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

// POST /api/solana/compile - Compile contract without deploying (for preview)
router.post('/compile', verifyAuth, async (req, res) => {
  try {
    const { contractCode } = req.body;
    
    if (!contractCode) {
      return res.status(400).json({ error: 'contractCode is required' });
    }
    
    const config = await solanaService.isConfigured();
    if (!config.ready) {
      return res.status(503).json({
        error: 'Compiler service not available',
        message: 'Solana compilation/deployment service is not available. Please download the code and compile/deploy locally.',
        details: config
      });
    }
    
    // For now, just return success if tools are available
    // Full compilation without deployment is resource-intensive
    res.json({
      success: true,
      message: 'Compiler service available. Contract can be compiled/deployed.',
      canDeploy: config.ready
    });
    
  } catch (error) {
    logger.error('Error checking compilation', { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

// POST /api/solana/deploy - Deploy contract (requires payment)
router.post('/deploy', verifyAuth, async (req, res) => {
  try {
    const { 
      contractCode,
      contractData, // Original form data for generating code if not provided
      network = 'devnet',
      paymentIntentId
    } = req.body;
    
    // 1. Verify payment if provided
    if (paymentIntentId) {
      const paymentVerified = await StripeService.verifyPayment(paymentIntentId);
      if (!paymentVerified) {
        logger.warn('Payment verification failed', { paymentIntentId });
        return res.status(402).json({
          success: false,
          error: 'Payment verification failed'
        });
      }
    }
    
    // 2. Check if service is ready
    const config = await solanaService.isConfigured();
    if (!config.ready) {
      return res.status(503).json({
        success: false,
        error: 'Solana deployment service not ready',
        message: 'Server-side Solana deployment requires Rust, Anchor CLI, and deployer wallet. ' +
                 'Please download the contract code and deploy manually using Anchor CLI.',
        details: config
      });
    }
    
    // 3. Get contract code
    let code = contractCode;
    if (!code && contractData) {
      // Generate from contract data
      const generated = generateSolanaContract(contractData);
      code = generated.code;
    }
    
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Either contractCode or contractData is required'
      });
    }
    
    // 4. Build and deploy
    logger.info('Starting Solana deployment', { network, hasPayment: !!paymentIntentId });
    
    const result = await solanaService.buildAndDeploy(code, network);
    
    logger.info('Solana deployment successful', { 
      programId: result.programId,
      network 
    });
    
    res.json({
      success: true,
      programId: result.programId,
      network,
      message: 'Your unique Solana inheritance contract has been deployed!',
      explorerUrl: network === 'mainnet' 
        ? `https://explorer.solana.com/address/${result.programId}`
        : `https://explorer.solana.com/address/${result.programId}?cluster=${network}`
    });
    
  } catch (error) {
    logger.error('Solana deployment failed', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Deployment failed. Please try again or download the code to deploy manually.'
    });
  }
});

// POST /api/solana/deploy-gasless - Gasless deployment via Stripe payment
router.post('/deploy-gasless', verifyAuth, async (req, res) => {
  try {
    const { 
      paymentIntentId, 
      contractCode,
      contractData,
      network = 'devnet' 
    } = req.body;
    
    // 1. Validate inputs
    if (!paymentIntentId) {
      return res.status(400).json({
        success: false,
        error: 'paymentIntentId is required for gasless deployment'
      });
    }
    
    // 2. Verify Stripe payment
    const paymentVerified = await StripeService.verifyPayment(paymentIntentId);
    if (!paymentVerified) {
      logger.warn('Solana gasless payment verification failed', { paymentIntentId });
      return res.status(402).json({
        success: false,
        error: 'Payment verification failed'
      });
    }
    
    // 3. Check configuration
    const config = await solanaService.isConfigured();
    if (!config.ready) {
      // Refund would happen here in production
      return res.status(503).json({
        success: false,
        error: 'Solana deployment service not available',
        message: 'Server-side compilation is not configured. Please download the code and deploy manually. Contact support for refund.',
        details: config
      });
    }
    
    // 4. Get contract code
    let code = contractCode;
    if (!code && contractData) {
      const generated = generateSolanaContract(contractData);
      code = generated.code;
    }
    
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Either contractCode or contractData is required'
      });
    }
    
    // 5. Build and deploy
    logger.info('Starting gasless Solana deployment', { 
      network, 
      paymentIntentId 
    });
    
    const result = await solanaService.buildAndDeploy(code, network);
    
    logger.info('Gasless Solana deployment successful', { 
      programId: result.programId,
      network,
      paymentIntentId
    });
    
    res.json({
      success: true,
      programId: result.programId,
      network,
      paymentIntentId,
      message: 'Your unique Solana inheritance contract has been deployed!',
      explorerUrl: network === 'mainnet' 
        ? `https://explorer.solana.com/address/${result.programId}`
        : `https://explorer.solana.com/address/${result.programId}?cluster=${network}`
    });
    
  } catch (error) {
    logger.error('Gasless Solana deployment error', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Deployment failed. Contact support with your payment ID for assistance.'
    });
  }
});

export default router;
