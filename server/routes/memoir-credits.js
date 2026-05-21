import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import MyHeirTransaction from '../models/MyHeirTransaction.js';
import myHeirCreditService, { MYHEIR_CREDIT_PACKS } from '../services/myHeirCreditService.js';

const router = express.Router();

router.get('/packs', (_req, res) => {
  res.json({ success: true, packs: Object.values(MYHEIR_CREDIT_PACKS) });
});

router.get('/wallet', verifyAuth, async (req, res) => {
  try {
    const wallet = await myHeirCreditService.getOrCreateWallet({ userId: req.user._id });
    const status = await myHeirCreditService.getWalletStatus(wallet);
    res.json({ success: true, ...status });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/purchase', verifyAuth, async (req, res) => {
  try {
    const { packType, successUrl, cancelUrl } = req.body;
    if (!packType) {
      return res.status(400).json({ success: false, error: 'Pack type is required' });
    }

    const wallet = await myHeirCreditService.getOrCreateWallet({ userId: req.user._id });
    const fallbackOrigin = process.env.FRONTEND_URL || 'https://heir.es';
    const checkout = await myHeirCreditService.createCheckoutSession({
      wallet,
      user: req.user,
      packType,
      successUrl: successUrl || `${fallbackOrigin}/myheir?credits=success`,
      cancelUrl: cancelUrl || `${fallbackOrigin}/myheir?credits=cancelled`
    });

    res.json({ success: true, ...checkout });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.put('/auto-reload', verifyAuth, async (req, res) => {
  try {
    const { enabled, packType, thresholds, maxMonthlySpend } = req.body;
    const wallet = await myHeirCreditService.getOrCreateWallet({ userId: req.user._id });

    wallet.autoReload = {
      enabled: Boolean(enabled),
      packType: packType || wallet.autoReload?.packType,
      thresholds: thresholds || wallet.autoReload?.thresholds,
      maxMonthlySpend: maxMonthlySpend || wallet.autoReload?.maxMonthlySpend || 50
    };
    await wallet.save();

    res.json({ success: true, autoReload: wallet.autoReload });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get('/history', verifyAuth, async (req, res) => {
  try {
    const { limit = 20, type, creditType } = req.query;
    const wallet = await myHeirCreditService.getOrCreateWallet({ userId: req.user._id });

    const query = { walletId: wallet._id };
    if (type) query.type = type;
    if (creditType) query.creditType = creditType;

    const transactions = await MyHeirTransaction.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.json({ success: true, transactions });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
