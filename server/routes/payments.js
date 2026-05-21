import express from 'express';
import StripeService from '../services/stripeService.js';
import GasOracle from '../services/gasOracle.js';
import PriceOracle from '../services/priceOracle.js';
import { paymentLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// GET /api/payments/config - Check if payments are enabled
router.get('/config', (req, res) => {
  res.json({ 
    enabled: !!process.env.STRIPE_PUBLISHABLE_KEY,
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY 
  });
});

// POST /api/payments/create-intent - Rate limited to prevent abuse
router.post('/create-intent', paymentLimiter, async (req, res) => {
  try {
    const { amountUSD, email, metadata, username, type } = req.body;

    if (type === 'premium_username') {
        if (!username || !email) {
            return res.status(400).json({ error: 'Missing username or email' });
        }
        
        let price = 100; // Default fallback
        if (username.length === 3) price = 999;
        else if (username.length === 4) price = 499;
        else if (username.length === 5) price = 199;

        const result = await StripeService.createPaymentIntent(price, email, {
            ...metadata,
            service: 'premium_username',
            username: username
        });
        return res.json(result);
    }
    
    if (!amountUSD || !email) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await StripeService.createPaymentIntent(amountUSD, email, metadata);
    res.json(result);
  } catch (error) {
    console.error('Payment intent creation failed:', {
      error: error.message,
      stack: error.stack,
      amountUSD,
      email,
      metadata
    });
    res.status(500).json({ error: error.message });
  }
});

// GET /api/payments/quote-gas
router.get('/quote-gas', async (req, res) => {
  try {
    const { network, bytecodeLength } = req.query;
    
    // BUG-005 fix: parseInt on unvalidated user input produces NaN or negative values,
    // causing '00'.repeat(NaN) to return '' or repeat() to throw RangeError.
    // Now validates and clamps to safe range.
    let length = 15000; // default
    if (bytecodeLength) {
      const parsed = parseInt(bytecodeLength, 10);
      if (isNaN(parsed) || parsed <= 0) {
        return res.status(400).json({ error: 'bytecodeLength must be a positive integer' });
      }
      length = Math.min(parsed, 100000); // cap at 100KB to prevent memory abuse
    }
    
    // Create dummy bytecode for estimation if not provided
    const dummyBytecode = '0x' + '00'.repeat(length);
    
    const cost = await GasOracle.estimateDeploymentCost(dummyBytecode, network || 'sepolia');
    
    if (cost.error) {
        throw new Error('Gas estimation failed');
    }

    // Calculate USD cost
    // Get real ETH price from CoinGecko via PriceOracle
    const ethPriceUSD = await PriceOracle.getETHPrice('usd');
    const ethCost = parseFloat(cost.estimatedCostEth);
    const usdCost = ethCost * ethPriceUSD;
    
    // Add platform fee (e.g. 20%)
    const totalUSD = usdCost * 1.2;

    res.json({
      gasPrice: {
        standard: parseFloat(cost.gasPrice),
        fast: parseFloat(cost.gasPrice) * 1.2, // Rough estimate for fast
        network: network || 'sepolia'
      },
      estimatedGas: cost.gasLimit,
      ethCost,
      usdCost,
      totalUSD: Math.max(totalUSD, 5), // Min $5
      currency: 'USD'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/payments/network-info - Get network configuration
router.get('/network-info', (req, res) => {
  try {
    const { network } = req.query;
    
    if (!network) {
      return res.status(400).json({ error: 'Network parameter required' });
    }
    
    const networkInfo = GasOracle.getNetworkInfo(network);
    res.json(networkInfo);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

