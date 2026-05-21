import express from 'express';
import TelegramBot from 'node-telegram-bot-api';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { verifyTelegramWebAppData } from '../middleware/telegramAuth.js';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('TelegramRoutes');
const router = express.Router();

const WEBAPP_URL = process.env.CLIENT_URL || 'https://heir.es';

// Initialize bot with graceful error handling
let bot = null;
let botInitialized = false;

// IMPORTANT: In production, we use webhooks handled by Express routes directly.
// We do NOT instantiate node-telegram-bot-api's internal server to avoid port conflicts.
// The bot is only used for sending messages via the Telegram API.

function initializeBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    logger.warn('TELEGRAM_BOT_TOKEN not configured - Telegram features disabled');
    return null;
  }

  try {
    // CRITICAL: Set polling: false and webHook: false to prevent the library
    // from starting any servers or polling loops. We handle webhooks ourselves.
    const newBot = new TelegramBot(token, {
      polling: false,
      webHook: false
    });

    // Handle errors gracefully
    newBot.on('error', (error) => {
      logger.error('Telegram bot error', { error: error.message });
    });

    logger.info('Telegram bot initialized (webhook mode via Express)');
    botInitialized = true;

    return newBot;
  } catch (error) {
    logger.error('Failed to initialize Telegram bot', { error: error.message });
    return null;
  }
}

// Defer bot initialization to avoid blocking server startup
let botInitPromise = null;

function ensureBotInitialized() {
  if (bot !== null) return Promise.resolve(bot);
  if (botInitPromise) return botInitPromise;

  botInitPromise = new Promise((resolve) => {
    // Delay initialization by 2 seconds to let server start first
    setTimeout(() => {
      bot = initializeBot();
      resolve(bot);
    }, 2000);
  });

  return botInitPromise;
}

// Start deferred initialization (non-blocking)
ensureBotInitialized();

// Validate Telegram webhook secret token
const validateTelegramWebhook = (req, res, next) => {
  const secretToken = req.headers['x-telegram-bot-api-secret-token'];
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  
  // Skip validation in development if no secret configured
  if (process.env.NODE_ENV !== 'production' && !expectedSecret) {
    return next();
  }
  
  // In production, require the secret
  if (expectedSecret && secretToken !== expectedSecret) {
    logger.warnThrottled('Invalid Telegram webhook secret token');
    return res.sendStatus(401);
  }
  
  next();
};

router.post('/webhook', validateTelegramWebhook, async (req, res) => {
  if (!bot) {
    logger.warn('Telegram webhook received but bot not initialized');
    return res.sendStatus(503);
  }

  try {
    bot.processUpdate(req.body);
    res.sendStatus(200);
  } catch (error) {
    logger.error('Telegram webhook error:', error);
    res.sendStatus(500);
  }
});

// Setup bot event handlers only if bot is initialized
if (bot) {
  bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const username = msg.from.username || `user${userId}`;

    try {
      let user = await User.findOne({ telegramId: userId });

      if (!user) {
        user = new User({
          telegramId: userId,
          username: username,
          firstName: msg.from.first_name,
          lastName: msg.from.last_name,
          isBot: msg.from.is_bot,
          languageCode: msg.from.language_code
        });
        await user.save();
      }

      const keyboard = {
        inline_keyboard: [
          [{
            text: '🚀 Launch Heir App',
            web_app: { url: WEBAPP_URL }
          }],
          [{
            text: '📱 Create Will',
            web_app: { url: `${WEBAPP_URL}/wizard` }
          }],
          [{
            text: '💼 Manage Heirs',
            web_app: { url: `${WEBAPP_URL}/dashboard` }
          }],
          [{
            text: '❓ Help',
            callback_data: 'help'
          }]
        ]
      };

      await bot.sendMessage(chatId,
        `Welcome to Heir Protocol! 🏛️\n\n` +
        `Your decentralized digital will platform.\n\n` +
        `Secure your digital legacy with:\n` +
        `• Multi-chain support\n` +
        `• AI-powered assistance\n` +
        `• Smart contract automation\n` +
        `• Complete privacy\n\n` +
        `Click below to get started:`,
        { reply_markup: keyboard }
      );
    } catch (error) {
      logger.error('Error handling /start:', { error: error.message });
      bot.sendMessage(chatId, 'An error occurred. Please try again later.');
    }
  });

  bot.on('callback_query', async (callbackQuery) => {
    const chatId = callbackQuery.message.chat.id;
    const data = callbackQuery.data;

    if (data === 'help') {
      await bot.sendMessage(chatId,
        `*How to use Heir Protocol:*\n\n` +
        `1️⃣ *Create Your Will*\n` +
        `Use our wizard to set up your digital will with AI assistance.\n\n` +
        `2️⃣ *Add Beneficiaries*\n` +
        `Designate who inherits your digital assets.\n\n` +
        `3️⃣ *Set Conditions*\n` +
        `Define when and how inheritance triggers.\n\n` +
        `4️⃣ *Deploy On-Chain*\n` +
        `Your will is secured on the blockchain.\n\n` +
        `5️⃣ *Monitor & Update*\n` +
        `Track status and make changes anytime.\n\n` +
        `Need support? Contact @HeirProtocolSupport`,
        { parse_mode: 'Markdown' }
      );
    }

    bot.answerCallbackQuery(callbackQuery.id);
  });
}

router.post('/auth/telegram', async (req, res) => {
  try {
    const { initData } = req.body;
    
    const verification = verifyTelegramWebAppData(initData);
    
    if (!verification.valid) {
      return res.status(401).json({ error: verification.error });
    }
    
    const userData = verification.user;
    
    if (!userData) {
      return res.status(401).json({ error: 'No user data found' });
    }
    
    let user = await User.findOne({ telegramId: userData.id });
    
    if (!user) {
      user = new User({
        telegramId: userData.id,
        username: userData.username || `user${userData.id}`,
        firstName: userData.first_name,
        lastName: userData.last_name,
        isBot: userData.is_bot || false,
        languageCode: userData.language_code,
        isPremium: userData.is_premium || false
      });
      await user.save();
    } else {
      // Update user info if changed
      user.username = userData.username || user.username;
      user.firstName = userData.first_name || user.firstName;
      user.lastName = userData.last_name || user.lastName;
      user.languageCode = userData.language_code || user.languageCode;
      user.isPremium = userData.is_premium || user.isPremium;
      await user.save();
    }
    
    const token = jwt.sign(
      { 
        userId: user._id,
        telegramId: user.telegramId,
        username: user.username,
        type: 'telegram'
      },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );
    
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        telegramId: user.telegramId,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        isPremium: user.isPremium
      }
    });
  } catch (error) {
    console.error('Telegram auth error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// SECURITY: Requires authentication to prevent unauthorized notifications
router.post('/send-notification', verifyAuth, async (req, res) => {
  if (!bot) {
    return res.status(503).json({ error: 'Telegram service unavailable' });
  }

  try {
    const { telegramId, message, options = {} } = req.body;

    if (!telegramId || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Verify user can only send to their own Telegram ID
    if (req.user.telegramId && req.user.telegramId !== telegramId) {
      logger.warn('Attempted notification to unauthorized Telegram ID', {
        userId: req.user._id,
        targetTelegramId: telegramId
      });
      return res.status(403).json({ error: 'Unauthorized to send to this Telegram ID' });
    }

    await bot.sendMessage(telegramId, message, options);
    res.json({ success: true });
  } catch (error) {
    logger.error('Send notification error:', { error: error.message });
    res.status(500).json({ error: 'Failed to send notification' });
  }
});

export default router;