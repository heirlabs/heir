import express from 'express';
import relayerService from '../services/relayerService.js';
import RelayerTransaction from '../models/RelayerTransaction.js';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('RelayerAPI');

// Get relayer status
router.get('/status', async (req, res) => {
  try {
    const status = await relayerService.getStatus();
    res.json(status);
  } catch (error) {
    logger.error('Failed to get relayer status', error);
    res.status(500).json({ error: 'Failed to get relayer status' });
  }
});

// Estimate gas cost for a transaction
router.post('/estimate', verifyAuth, async (req, res) => {
  const { contractAddress, ownerAddress } = req.body;
  
  if (!contractAddress) {
    return res.status(400).json({ error: 'Contract address required' });
  }

  try {
    const estimate = await relayerService.estimateGasCost(
      contractAddress,
      ownerAddress || req.user.wallets?.[0]?.address
    );
    
    res.json({
      success: true,
      estimate
    });
  } catch (error) {
    logger.error('Failed to estimate gas', error);
    res.status(500).json({ error: 'Failed to estimate gas cost' });
  }
});

// Submit a reset timer transaction
router.post('/reset-timer', verifyAuth, async (req, res) => {
  const { contractAddress, ownerAddress } = req.body;
  
  if (!contractAddress) {
    return res.status(400).json({ error: 'Contract address required' });
  }

  try {
    // Create database record
    const dbTransaction = await RelayerTransaction.createTransaction({
      type: 'RESET_TIMER',
      contractAddress,
      ownerAddress: ownerAddress || req.user.wallets?.[0]?.address || req.user.email,
      metadata: {
        source: 'API',
        userId: req.user._id.toString(),
        notes: 'Manual reset via API'
      }
    });

    // Submit to relayer
    const txId = await relayerService.resetTimer(
      contractAddress,
      ownerAddress || req.user.wallets?.[0]?.address,
      {
        userId: req.user._id.toString(),
        dbTransactionId: dbTransaction._id.toString()
      }
    );

    res.json({
      success: true,
      transactionId: txId,
      dbTransactionId: dbTransaction._id,
      message: 'Transaction queued for processing'
    });
  } catch (error) {
    logger.error('Failed to submit reset timer transaction', error);
    res.status(500).json({ error: 'Failed to submit transaction' });
  }
});

// BUG-004 fix: User-supplied status was passed directly to MongoDB query without validation,
// enabling potential NoSQL injection. Now validates against allowed values.
const VALID_TRANSACTION_STATUSES = ['pending', 'submitted', 'confirmed', 'failed'];

router.get('/transactions', verifyAuth, async (req, res) => {
  const { limit = 10, status } = req.query;

  if (status && !VALID_TRANSACTION_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_TRANSACTION_STATUSES.join(', ')}` });
  }

  try {
    const query = {
      $or: [
        { 'metadata.userId': req.user._id.toString() },
        { ownerAddress: req.user.email }
      ]
    };

    if (status) {
      query.status = status;
    }
    
    const transactions = await RelayerTransaction
      .find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));
    
    res.json({
      success: true,
      transactions
    });
  } catch (error) {
    logger.error('Failed to fetch transactions', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// Get specific transaction status
router.get('/transaction/:id', verifyAuth, async (req, res) => {
  const { id } = req.params;
  
  try {
    const transaction = await RelayerTransaction.findOne({
      $or: [
        { transactionId: id },
        { _id: id }
      ]
    });
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    // Check if user has access to this transaction
    if (transaction.metadata?.userId !== req.user._id.toString() && 
        transaction.ownerAddress !== req.user.email) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json({
      success: true,
      transaction
    });
  } catch (error) {
    logger.error('Failed to fetch transaction', error);
    res.status(500).json({ error: 'Failed to fetch transaction' });
  }
});

// BUG-003 fix: Missing admin/owner authorization allowed any authenticated user to retry any transaction.
// Now requires the user to be an admin or the owner of the transaction.
router.post('/retry/:id', verifyAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const transaction = await RelayerTransaction.findById(id);

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    // Authorization: only admin or transaction owner can retry
    const isAdmin = req.user.role === 'admin';
    const isOwner = transaction.metadata?.userId === req.user._id.toString() ||
                    transaction.ownerAddress === req.user.email;
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ error: 'Access denied: only admins or transaction owners can retry' });
    }

    if (transaction.status !== 'failed') {
      return res.status(400).json({ error: 'Can only retry failed transactions' });
    }
    
    // Reset status and increment retry count
    transaction.status = 'pending';
    transaction.retryCount += 1;
    await transaction.save();
    
    // Resubmit to relayer
    const txId = await relayerService.resetTimer(
      transaction.contractAddress,
      transaction.ownerAddress,
      {
        ...transaction.metadata,
        retry: true,
        originalId: transaction.transactionId
      }
    );
    
    res.json({
      success: true,
      transactionId: txId,
      message: 'Transaction requeued for processing'
    });
  } catch (error) {
    logger.error('Failed to retry transaction', error);
    res.status(500).json({ error: 'Failed to retry transaction' });
  }
});

// Webhook endpoint for transaction updates (if using external relayer)
// SECURITY: Requires WEBHOOK_SECRET in production
router.post('/webhook', async (req, res) => {
  const { transactionId, status, txHash, receipt, error } = req.body;
  
  // Verify webhook signature if using external service
  const signature = req.headers['x-webhook-signature'];
  const webhookSecret = process.env.RELAYER_WEBHOOK_SECRET;
  
  // In production, require signature verification if secret is configured
  if (process.env.NODE_ENV === 'production' && webhookSecret) {
    if (!signature) {
      logger.warnThrottled('Relayer webhook missing signature');
      return res.status(401).json({ error: 'Missing webhook signature' });
    }
    
    // Verify HMAC signature
    const crypto = await import('crypto');
    const expectedSignature = crypto.default
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(req.body))
      .digest('hex');
    
    if (signature !== expectedSignature) {
      logger.warnThrottled('Invalid relayer webhook signature');
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }
  }
  
  try {
    const transaction = await RelayerTransaction.findOne({ transactionId });
    
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    switch (status) {
      case 'submitted':
        await transaction.markSubmitted(txHash);
        break;
      case 'confirmed':
        await transaction.markConfirmed(receipt);
        break;
      case 'failed':
        await transaction.markFailed(error);
        break;
    }
    
    res.json({ success: true });
  } catch (error) {
    logger.error('Failed to process webhook', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

export default router;