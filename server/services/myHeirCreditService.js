import stripeService from './stripeService.js';
import MyHeirWallet from '../models/MyHeirWallet.js';
import MyHeirTransaction from '../models/MyHeirTransaction.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('MyHeirCredits');

export const MYHEIR_CREDIT_PACKS = {
  STARTER: {
    id: 'STARTER',
    name: 'Starter Pack',
    priceUSD: 4.99,
    validityDays: 90,
    credits: {
      storage: 2,
      inference: 50,
      chat: 100
    }
  },
  STANDARD: {
    id: 'STANDARD',
    name: 'Standard Pack',
    priceUSD: 14.99,
    validityDays: 180,
    credits: {
      storage: 5,
      inference: 200,
      voice: 50,
      chat: 500
    }
  },
  PREMIUM: {
    id: 'PREMIUM',
    name: 'Premium Pack',
    priceUSD: 49.99,
    validityDays: 365,
    credits: {
      storage: 20,
      inference: 1000,
      voice: 250,
      chat: -1,
      clone_setup: 1
    }
  },
  PRO: {
    id: 'PRO',
    name: 'Pro Pack',
    priceUSD: 99.99,
    validityDays: 365,
    credits: {
      storage: 50,
      inference: 2500,
      voice: 500,
      chat: -1,
      clone_setup: 2
    }
  }
};

const FREE_TIER = {
  storage: 0.5,
  inference: 10,
  chat: 50
};

const OPERATION_COSTS = {
  photo_inference: { creditType: 'inference', cost: 1 },
  audio_transcription: { creditType: 'inference', cost: 1, perMinute: true },
  video_processing: { creditType: 'inference', cost: 2, perMinute: true },
  voice_synthesis: { creditType: 'voice', cost: 1, per1000Chars: true },
  voice_sample_add: { creditType: 'voice', cost: 2 },
  voice_clone_setup: { creditType: 'clone_setup', cost: 1 },
  chat_message: { creditType: 'chat', cost: 0.1 },
  storage_gb_month: { creditType: 'storage', cost: 1 },
  avatar_video: { creditType: 'inference', cost: 5, perTenSeconds: true }
};

class MyHeirCreditService {
  async getOrCreateWallet({ userId, estateId }) {
    const query = userId ? { userId } : { estateId };
    let wallet = await MyHeirWallet.findOne(query);

    if (!wallet) {
      wallet = await MyHeirWallet.create({
        ...query,
        balances: {
          storage: 0,
          inference: 0,
          voice: 0,
          chat: 0,
          clone_setup: 0
        }
      });
      await this.grantFreeCredits(wallet);
    }

    return wallet;
  }

  async grantFreeCredits(wallet) {
    const updates = [];
    Object.entries(FREE_TIER).forEach(([creditType, amount]) => {
      if (!wallet.freeTierUsed?.[creditType]) {
        wallet.balances[creditType] += amount;
        wallet.freeTierUsed[creditType] = true;
        updates.push({
          creditType,
          amount,
          balanceAfter: wallet.balances[creditType]
        });
      }
    });

    if (updates.length > 0) {
      await wallet.save();
      await Promise.all(
        updates.map((entry) =>
          MyHeirTransaction.create({
            walletId: wallet._id,
            type: 'bonus',
            creditType: entry.creditType,
            amount: entry.amount,
            balanceAfter: entry.balanceAfter,
            description: 'Free MyHeir starter credits'
          })
        )
      );
    }
  }

  calculateRequiredCredits(operation, params = {}) {
    const opConfig = OPERATION_COSTS[operation];
    if (!opConfig) {
      throw new Error(`Unknown MyHeir credit operation: ${operation}`);
    }

    let requiredCredits = opConfig.cost;

    if (opConfig.perMinute && params.durationMinutes) {
      requiredCredits = Math.ceil(opConfig.cost * params.durationMinutes);
    }
    if (opConfig.per1000Chars && params.charCount) {
      requiredCredits = Math.ceil(opConfig.cost * (params.charCount / 1000));
    }
    if (opConfig.perTenSeconds && params.durationSeconds) {
      const units = Math.max(1, Math.ceil(params.durationSeconds / 10));
      requiredCredits = opConfig.cost * units;
    }

    return { ...opConfig, requiredCredits };
  }

  async canPerformOperation(wallet, operation, params = {}) {
    const { creditType, requiredCredits } = this.calculateRequiredCredits(operation, params);
    const balance = wallet.balances?.[creditType] ?? 0;

    if (balance === -1) {
      return { allowed: true, creditType, requiredCredits: 0, currentBalance: balance };
    }

    return {
      allowed: balance >= requiredCredits,
      creditType,
      requiredCredits,
      currentBalance: balance,
      shortfall: Math.max(0, requiredCredits - balance)
    };
  }

  async deductCredits(wallet, operation, params = {}) {
    const check = await this.canPerformOperation(wallet, operation, params);

    if (!check.allowed) {
      throw new Error(`Insufficient ${check.creditType} credits`);
    }

    if (check.requiredCredits > 0 && wallet.balances[check.creditType] !== -1) {
      wallet.balances[check.creditType] = Number(
        (wallet.balances[check.creditType] - check.requiredCredits).toFixed(3)
      );
      await wallet.save();

      await MyHeirTransaction.create({
        walletId: wallet._id,
        type: 'usage',
        creditType: check.creditType,
        amount: -check.requiredCredits,
        balanceAfter: wallet.balances[check.creditType],
        usage: {
          operation,
          resourceId: params.resourceId,
          details: params
        },
        description: `MyHeir usage: ${operation}`
      });
    }

    return { success: true, creditsUsed: check.requiredCredits };
  }

  async createCheckoutSession({ wallet, user, packType, successUrl, cancelUrl }) {
    const pack = MYHEIR_CREDIT_PACKS[packType];
    if (!pack) {
      throw new Error('Invalid MyHeir credit pack');
    }

    if (!stripeService.stripe) {
      throw new Error('Stripe not configured');
    }

    const session = await stripeService.stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `MyHeir ${pack.name}`,
              description: this.formatPackDescription(pack)
            },
            unit_amount: Math.round(pack.priceUSD * 100)
          },
          quantity: 1
        }
      ],
      metadata: {
        walletId: wallet._id.toString(),
        packType: pack.id,
        product: 'myheir_credits',
        userId: user._id.toString()
      },
      success_url: successUrl,
      cancel_url: cancelUrl
    });

    return { checkoutUrl: session.url, sessionId: session.id };
  }

  async applyPurchase({ walletId, packType, stripePaymentIntentId, stripePriceId }) {
    const wallet = await MyHeirWallet.findById(walletId);
    if (!wallet) {
      throw new Error('MyHeir wallet not found');
    }

    const pack = MYHEIR_CREDIT_PACKS[packType];
    if (!pack) {
      throw new Error('Invalid MyHeir credit pack');
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + pack.validityDays);

    const transactions = [];
    Object.entries(pack.credits).forEach(([creditType, amount]) => {
      if (amount === -1) {
        wallet.balances[creditType] = -1;
      } else {
        wallet.balances[creditType] = Number(
          ((wallet.balances[creditType] || 0) + amount).toFixed(3)
        );
      }

      if (amount > 0) {
        wallet.expirations.push({ creditType, amount, expiresAt });
      }

      transactions.push({
        walletId: wallet._id,
        type: 'purchase',
        creditType,
        amount,
        balanceAfter: wallet.balances[creditType],
        purchase: {
          packType,
          priceUSD: pack.priceUSD,
          stripePaymentIntentId,
          stripePriceId
        },
        description: `Purchased ${pack.name}`
      });
    });

    await wallet.save();
    await MyHeirTransaction.insertMany(transactions);

    logger.info('MyHeir credits purchased', {
      walletId: wallet._id.toString(),
      packType
    });

    return wallet;
  }

  async getWalletStatus(wallet) {
    const storageUsedBytes = wallet.storageUsed?.currentBytes || 0;
    const storageUsedGB = Number((storageUsedBytes / (1024 * 1024 * 1024)).toFixed(2));

    const nextExpiration = wallet.expirations
      ?.filter((item) => item.expiresAt > new Date())
      .sort((a, b) => a.expiresAt - b.expiresAt)[0];

    return {
      balances: wallet.balances,
      maxBalances: {
        storage: 100,  // 100GB max
        inference: 1000, // 1000 AI operations max
        voice: 1000, // 1000K characters max
        chat: wallet.balances.chat === -1 ? -1 : 10000 // 10K chat messages max (unless unlimited)
      },
      storage: {
        usedGB: storageUsedGB,
        allocatedGB: wallet.balances.storage,
        percentUsed: wallet.balances.storage > 0
          ? Math.min(100, Math.round((storageUsedGB / wallet.balances.storage) * 100))
          : 0
      },
      autoReload: wallet.autoReload,
      nextExpiration: nextExpiration
        ? {
            creditType: nextExpiration.creditType,
            amount: nextExpiration.amount,
            expiresAt: nextExpiration.expiresAt
          }
        : null,
      freeTierUsed: wallet.freeTierUsed
    };
  }

  formatPackDescription(pack) {
    const parts = [];
    if (pack.credits.storage) parts.push(`${pack.credits.storage} GB storage`);
    if (pack.credits.inference) parts.push(`${pack.credits.inference} AI ops`);
    if (pack.credits.voice) parts.push(`${pack.credits.voice}K voice chars`);
    if (pack.credits.chat === -1) parts.push('Unlimited chat');
    if (pack.credits.chat && pack.credits.chat !== -1) parts.push(`${pack.credits.chat * 10} messages`);
    if (pack.credits.clone_setup) parts.push('Voice clone included');
    return parts.join(' • ');
  }
}

export default new MyHeirCreditService();
