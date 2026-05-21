import dotenv from 'dotenv';
import express from 'express';
import crypto from 'crypto';

import { compile, health } from './compilers/index.js';

dotenv.config();

const app = express();
app.use(express.json({ limit: '10mb' }));

function getBearerToken(req) {
  const auth = req.headers.authorization;
  if (!auth || typeof auth !== 'string') return null;
  if (!auth.startsWith('Bearer ')) return null;
  return auth.slice('Bearer '.length);
}

function requireCompilerAuth(req, res, next) {
  const expected = process.env.API_SECRET;
  if (!expected) {
    return res.status(503).json({ success: false, error: 'API_SECRET is not configured' });
  }

  const provided = req.headers['x-api-secret'] || getBearerToken(req);
  if (!provided || provided !== expected) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  return next();
}

app.get('/health', async (req, res) => {
  try {
    const details = await health();
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      chains: details.chains,
      tools: details.tools,
    });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err?.message || String(err) });
  }
});

/**
 * POST /compile
 * Body:
 *  {
 *    chain: "solana" | "ton",
 *    network: "devnet" | "testnet" | "mainnet",
 *    code: string,
 *    data?: any // chain-specific deployment context (optional)
 *  }
 */
app.post('/compile', requireCompilerAuth, async (req, res) => {
  const requestId = crypto.randomBytes(8).toString('hex');

  try {
    const { chain, network, code, data } = req.body || {};

    if (!chain || typeof chain !== 'string') {
      return res.status(400).json({ success: false, error: 'Missing required field: chain' });
    }
    if (!network || typeof network !== 'string') {
      return res.status(400).json({ success: false, error: 'Missing required field: network' });
    }
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ success: false, error: 'Missing required field: code' });
    }

    const result = await compile({ chain, network, code, data, requestId });
    return res.json({ success: true, requestId, ...result });
  } catch (err) {
    return res.status(500).json({
      success: false,
      requestId,
      error: err?.message || String(err),
    });
  }
});

const port = process.env.PORT || 3002;
app.listen(port, () => {
  // Intentionally minimal logging; Railway captures stdout.
  console.log(`[chain-compiler] listening on ${port}`);
});


