import fetch from 'node-fetch';
import { createLogger } from './logger.js';
import crypto from 'crypto';

const logger = createLogger('TelegramService');

class TelegramService {
  constructor() {
    this.botToken = process.env.TELEGRAM_BOT_TOKEN;
    this.botUsername = process.env.TELEGRAM_BOT_USERNAME || 'H3IR_BOT';
    this.webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET || crypto.randomBytes(32).toString('hex');
    this.isConfigured = !!this.botToken;
    
    if (!this.isConfigured) {
      logger.warn('Telegram Bot not configured. Set TELEGRAM_BOT_TOKEN');
    } else {
      this.apiUrl = `https://api.telegram.org/bot${this.botToken}`;
      // Defer initialization to avoid blocking server startup
      // and prevent rate limiting from repeated restarts
      this._initPromise = null;
    }
    
    // Store user sessions temporarily (should use Redis in production)
    this.userSessions = new Map();
  }

  /**
   * Initialize bot with webhook (deferred - only runs on first API call)
   */
  async initializeBot() {
    if (!this.isConfigured) return;

    // Only initialize once
    if (this._initialized) return;

    try {
      // Get bot info
      const botInfo = await this.makeRequest('getMe');
      if (botInfo.ok) {
        this.botUsername = botInfo.result.username;
        logger.info('Telegram bot initialized', { username: this.botUsername });
        this._initialized = true;
      }

      // Set webhook if URL is provided
      if (process.env.TELEGRAM_WEBHOOK_URL) {
        await this.setWebhook(process.env.TELEGRAM_WEBHOOK_URL);
      }
    } catch (error) {
      logger.error('Failed to initialize Telegram bot', { error: error.message });
    }
  }

  /**
   * Ensure bot is initialized before making requests
   */
  async ensureInitialized() {
    if (!this.isConfigured) return;
    if (this._initialized) return;

    if (!this._initPromise) {
      this._initPromise = this.initializeBot();
    }
    return this._initPromise;
  }

  /**
   * Set webhook URL
   */
  async setWebhook(url) {
    try {
      const response = await this.makeRequest('setWebhook', {
        url: url,
        secret_token: this.webhookSecret,
        allowed_updates: ['message', 'callback_query']
      });
      
      if (response.ok) {
        logger.info('Telegram webhook set', { url });
      } else {
        logger.error('Failed to set webhook', { error: response.description });
      }
    } catch (error) {
      logger.error('Webhook setup error', { error: error.message });
    }
  }

  /**
   * Make API request to Telegram
   */
  async makeRequest(method, params = {}) {
    if (!this.isConfigured) {
      throw new Error('Telegram bot not configured');
    }
    
    const response = await fetch(`${this.apiUrl}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    
    return await response.json();
  }

  /**
   * Send OTP via Telegram
   */
  async sendOTP(identifier, otp, options = {}) {
    if (!this.isConfigured) {
      return {
        success: false,
        error: 'Telegram Bot not configured'
      };
    }

    // Ensure bot is initialized on first use
    await this.ensureInitialized();

    try {
      // identifier could be telegram user ID or username
      const chatId = identifier.startsWith('@') ? identifier : parseInt(identifier);
      
      // Create inline keyboard for quick actions
      const keyboard = {
        inline_keyboard: [
          [
            { text: '✅ Verify Code', callback_data: `verify_otp:${otp}` }
          ],
          [
            { text: '🔄 Resend Code', callback_data: 'resend_otp' },
            { text: '❓ Need Help', callback_data: 'help' }
          ]
        ]
      };
      
      const message = `🔐 *Heir Protocol Verification*\n\n` +
        `Your verification code is:\n\n` +
        `\`${otp}\`\n\n` +
        `⏰ This code expires in 5 minutes.\n\n` +
        `_Never share this code with anyone. Heir Protocol will never ask for this code outside of the verification process._`;
      
      const response = await this.makeRequest('sendMessage', {
        chat_id: chatId,
        text: message,
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
      
      if (response.ok) {
        logger.info('Telegram OTP sent', { to: identifier });
        return { success: true, messageId: response.result.message_id };
      } else {
        logger.error('Failed to send Telegram OTP', { error: response.description });
        return { success: false, error: response.description };
      }
    } catch (error) {
      logger.error('Telegram OTP error', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  /**
   * Send proof of life alert
   */
  async sendProofOfLifeAlert(identifier, message, options = {}) {
    if (!this.isConfigured) {
      return {
        success: false,
        error: 'Telegram Bot not configured'
      };
    }

    // Ensure bot is initialized on first use
    await this.ensureInitialized();

    try {
      const chatId = identifier.startsWith('@') ? identifier : parseInt(identifier);
      
      const keyboard = {
        inline_keyboard: [
          [
            { text: '✅ I\'m Alive', callback_data: 'proof_alive' },
            { text: '🔢 Enter PIN', callback_data: 'enter_pin' }
          ],
          [
            { text: '❓ Help', callback_data: 'help' },
            { text: '⚙️ Settings', callback_data: 'settings' }
          ]
        ]
      };
      
      const alertMessage = `⚠️ *HEIR PROTOCOL ALERT*\n\n` +
        `${message}\n\n` +
        `Please confirm you are alive by:\n` +
        `1. Clicking "I'm Alive" below\n` +
        `2. Entering your 4-digit PIN\n\n` +
        `_If you don't respond, your beneficiaries will be able to claim their inheritance._`;
      
      const response = await this.makeRequest('sendMessage', {
        chat_id: chatId,
        text: alertMessage,
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
      
      if (response.ok) {
        logger.info('Telegram alert sent', { to: identifier });
        return { success: true, messageId: response.result.message_id };
      } else {
        return { success: false, error: response.description };
      }
    } catch (error) {
      logger.error('Telegram alert error', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle incoming webhook from Telegram
   */
  async handleWebhook(update) {
    if (!this.isConfigured) {
      return { processed: false, error: 'Telegram Bot not configured' };
    }

    // Ensure bot is initialized on first use
    await this.ensureInitialized();

    try {
      // Handle different update types
      if (update.message) {
        await this.handleMessage(update.message);
      } else if (update.callback_query) {
        await this.handleCallbackQuery(update.callback_query);
      }
      
      return { processed: true };
    } catch (error) {
      logger.error('Webhook processing error', { error: error.message });
      return { processed: false, error: error.message };
    }
  }

  /**
   * Handle incoming message
   */
  async handleMessage(message) {
    const chatId = message.chat.id;
    const text = message.text || '';
    const userId = message.from.id;
    const username = message.from.username;
    
    // Store username in session if available
    const currentSession = this.userSessions.get(userId);
    if (currentSession && username) {
      currentSession.username = username;
    }
    
    logger.info('Telegram message received', { chatId, userId, username, text: text.substring(0, 50) });
    
    // Handle commands
    if (text.startsWith('/')) {
      const parts = text.split(' ');
      const command = parts[0];
      const startParam = parts[1]; // For deep links like /start=0x123...
      
      await this.handleCommand(chatId, command, userId, startParam);
      return;
    }
    
    // Check session state
    // Don't redeclare session here
    
    // Handle wallet address input
    if (currentSession?.action === 'awaiting_wallet' && text.startsWith('0x')) {
      await this.initiateVerification(chatId, userId, text);
      return;
    }
    
    // Check if this is a PIN (4 digits)
    if (/^\d{4}$/.test(text)) {
      await this.handlePinVerification(chatId, text, userId);
      return;
    }
    
    // Check if this is an OTP (6 digits) or if we're awaiting OTP
    if (/^\d{6}$/.test(text) || currentSession?.action === 'awaiting_otp') {
      await this.handleOtpVerification(chatId, text, userId);
      return;
    }
    
    // Default response
    await this.sendMessage(chatId, 
      'I can help you with:\n' +
      '/start - Get started\n' +
      '/verify - Verify your account\n' +
      '/status - Check your status\n' +
      '/help - Get help'
    );
  }

  /**
   * Handle bot commands
   */
  async handleCommand(chatId, command, userId, startParam = null) {
    const cmd = command.split(' ')[0].toLowerCase();
    
    switch (cmd) {
      case '/start':
        await this.handleStartCommand(chatId, userId, startParam);
        break;
      
      case '/verify':
        await this.handleVerifyCommand(chatId, userId, startParam);
        break;
      
      case '/status':
        await this.handleStatusCommand(chatId, userId);
        break;
      
      case '/help':
        await this.handleHelpCommand(chatId);
        break;
      
      default:
        await this.sendMessage(chatId, 'Unknown command. Type /help for available commands.');
    }
  }

  /**
   * Handle /start command
   */
  async handleStartCommand(chatId, userId, startParam = null) {
    const telegramId = userId.toString();
    
    // If start param contains wallet address, initiate verification
    if (startParam && startParam.startsWith('0x')) {
      await this.initiateVerification(chatId, userId, startParam);
      return;
    }
    
    const keyboard = {
      inline_keyboard: [
        [
          { text: '🔗 Link Account', callback_data: 'link_account' },
          { text: '✅ Verify', callback_data: 'verify_account' }
        ],
        [
          { text: '📚 Learn More', url: 'https://heir.es' }
        ]
      ]
    };
    
    const message = `🏛️ *Welcome to Heir Protocol Bot!*\n\n` +
      `I can help you:\n` +
      `• Receive verification codes\n` +
      `• Get proof-of-life alerts\n` +
      `• Reset your Dead Man's Switch timer\n\n` +
      `Your Telegram ID: \`${telegramId}\`\n\n` +
      `To get started, link your Heir Protocol account:`;
    
    await this.makeRequest('sendMessage', {
      chat_id: chatId,
      text: message,
      parse_mode: 'Markdown',
      reply_markup: keyboard
    });
  }

  /**
   * Handle /verify command
   */
  async handleVerifyCommand(chatId, userId, startParam = null) {
    const telegramId = userId.toString();
    
    // If start param contains wallet address (from deep link)
    if (startParam && startParam.startsWith('0x')) {
      await this.initiateVerification(chatId, userId, startParam);
      return;
    }
    
    // Store session for wallet address input
    this.userSessions.set(userId, {
      action: 'awaiting_wallet',
      timestamp: Date.now(),
      telegramId
    });
    
    const message = `🔗 *Link Your Telegram Account*\n\n` +
      `To link your Telegram account to Heir Protocol:\n\n` +
      `1. Go to your Heir Protocol dashboard\n` +
      `2. Add Telegram as a verification method\n` +
      `3. Enter your Telegram ID: \`${telegramId}\`\n` +
      `4. Or enter your username: \`@${this.botUsername}\`\n\n` +
      `Alternatively, you can enter your wallet address here to start the verification process:`;
    
    await this.makeRequest('sendMessage', {
      chat_id: chatId,
      text: message,
      parse_mode: 'Markdown'
    });
  }
  
  /**
   * Initiate verification process
   */
  async initiateVerification(chatId, userId, ownerAddress) {
    const telegramId = userId.toString();
    const username = chatId.toString(); // Will be updated from message if available
    
    // Store session with owner address
    this.userSessions.set(userId, {
      action: 'awaiting_otp',
      ownerAddress: ownerAddress.toLowerCase(),
      identifier: telegramId,
      timestamp: Date.now(),
      telegramId,
      username
    });
    
    // Import required modules
    const UserVerification = (await import('../models/UserVerification.js')).default;
    const otpService = (await import('./otpService.js')).default;
    
    try {
      // Check if user has Telegram method added (including pending ones)
      const user = await UserVerification.findByOwner(ownerAddress);
      
      if (!user) {
        await this.sendMessage(chatId, 
          '❌ Account not found. Please create an account at heir.es first.'
        );
        return;
      }

      // Look for existing Telegram method (including pending ones)
      let method = user.verificationMethods.find(
        m => m.type === 'telegram' && (
          m.identifier === telegramId || 
          m.identifier === `@${userId}` ||
          m.identifier.startsWith('pending_')
        )
      );
      
      // If no method exists, create one (deep link flow)
      if (!method) {
        method = {
          type: 'telegram',
          identifier: telegramId,
          verified: false,
          priority: user.verificationMethods.length + 1,
          metadata: {
            telegramUserId: telegramId,
            telegramUsername: username
          }
        };
        user.verificationMethods.push(method);
        await user.save();
        logger.info('Telegram method created via deep link', { ownerAddress, telegramId });
      } else if (method.identifier.startsWith('pending_')) {
        // Update pending method with actual Telegram ID
        method.identifier = telegramId;
        method.metadata = method.metadata || {};
        method.metadata.telegramUserId = telegramId;
        method.metadata.telegramUsername = username;
        await user.save();
        logger.info('Pending Telegram method updated', { ownerAddress, telegramId });
      }

      // Generate and send OTP
      const code = otpService.generateOTP();
      const VerificationCode = (await import('../models/VerificationCode.js')).default;
      
      // Delete any existing codes and create new one with the generated code
      await VerificationCode.deleteMany({ identifier: telegramId, type: 'telegram' });
      await VerificationCode.create({
        identifier: telegramId,
        code,
        type: 'telegram',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
      });
      
      // Send OTP via message (don't use the sendOTP method to avoid circular flow)
      const keyboard = {
        inline_keyboard: [
          [
            { text: '✅ Verify Code', callback_data: `verify_otp:${code}` }
          ],
          [
            { text: '🔄 Resend Code', callback_data: 'resend_otp' }
          ]
        ]
      };
      
      await this.makeRequest('sendMessage', {
        chat_id: chatId,
        text: '🔐 *Verification Code*\n\n' +
              `Your 6-digit code is:\n\n` +
              `\`${code}\`\n\n` +
              '⏰ This code expires in 5 minutes.\n\n' +
              'Click the button below to verify or enter the code manually.',
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
    } catch (error) {
      logger.error('Verification initiation error', { error: error.message, stack: error.stack });
      await this.sendMessage(chatId, 
        '❌ Error initiating verification. Please try again later.'
      );
    }
  }

  /**
   * Handle /status command
   */
  async handleStatusCommand(chatId, userId) {
    try {
      const UserVerification = (await import('../models/UserVerification.js')).default;
      const telegramId = userId.toString();
      
      // Find user by Telegram ID
      const user = await UserVerification.findOne({
        'verificationMethods.type': 'telegram',
        'verificationMethods.metadata.telegramUserId': telegramId
      });
      
      if (!user) {
        await this.sendMessage(chatId, 
          '📊 *Your Status*\n\n' +
          'Account: Not Linked\n' +
          'Use /verify to link your Telegram account to Heir Protocol.',
          'Markdown'
        );
        return;
      }
      
      const telegramMethod = user.verificationMethods.find(m => 
        m.type === 'telegram' && m.metadata?.telegramUserId === telegramId
      );
      
      const verifiedMethods = user.verificationMethods.filter(m => m.verified);
      const methodNames = verifiedMethods.map(m => m.type).join(', ') || 'None';
      
      const lastActivity = user.lastProofOfLife 
        ? new Date(user.lastProofOfLife).toLocaleDateString()
        : 'Never';
      
      await this.sendMessage(chatId, 
        `📊 *Your Status*\n\n` +
        `Account: Linked ✅\n` +
        `Owner Address: \`${user.ownerAddress.slice(0, 6)}...${user.ownerAddress.slice(-4)}\`\n` +
        `Last Activity: ${lastActivity}\n` +
        `Status: ${user.status}\n` +
        `Verified Methods: ${methodNames}\n` +
        `Telegram: ${telegramMethod?.verified ? '✅ Verified' : '❌ Not Verified'}`,
        'Markdown'
      );
    } catch (error) {
      logger.error('Status command error', { error: error.message });
      await this.sendMessage(chatId, 
        '❌ Error fetching status. Please try again later.'
      );
    }
  }

  /**
   * Handle /help command
   */
  async handleHelpCommand(chatId) {
    const message = `📚 *Heir Protocol Bot Help*\n\n` +
      `*Commands:*\n` +
      `/start - Initialize bot\n` +
      `/verify - Link your account\n` +
      `/status - Check your status\n` +
      `/help - Show this message\n\n` +
      `*How to use:*\n` +
      `1. Link your account with /verify\n` +
      `2. Add Telegram as a verification method in your dashboard\n` +
      `3. Receive OTP codes and alerts here\n` +
      `4. Reply with your PIN to reset timer\n\n` +
      `*Security:*\n` +
      `• Never share your PIN with anyone\n` +
      `• We will never ask for your private keys\n` +
      `• All messages are encrypted\n\n` +
      `Need more help? Visit [heir.es/help](https://heir.es/help)`;
    
    await this.makeRequest('sendMessage', {
      chat_id: chatId,
      text: message,
      parse_mode: 'Markdown',
      disable_web_page_preview: true
    });
  }

  /**
   * Handle callback queries (button presses)
   */
  async handleCallbackQuery(query) {
    const chatId = query.message.chat.id;
    const userId = query.from.id;
    const username = query.from.username;
    const data = query.data;
    
    // Answer callback to remove loading state
    await this.makeRequest('answerCallbackQuery', {
      callback_query_id: query.id
    });
    
    // Store username in session if available
    const session = this.userSessions.get(userId);
    if (session && username) {
      session.username = username;
    }
    
    // Handle different callbacks
    switch (data) {
      case 'link_account':
        await this.handleVerifyCommand(chatId, userId);
        break;
      
      case 'verify_account':
        await this.handleVerifyCommand(chatId, userId);
        break;
      
      case 'proof_alive':
        this.userSessions.set(userId, {
          action: 'enter_pin',
          timestamp: Date.now(),
          telegramId: userId.toString(),
          username
        });
        await this.sendMessage(chatId, 'Please enter your 4-digit PIN:');
        break;
      
      case 'enter_pin':
        this.userSessions.set(userId, {
          action: 'enter_pin',
          timestamp: Date.now(),
          telegramId: userId.toString(),
          username
        });
        await this.sendMessage(chatId, 'Please enter your 4-digit PIN:');
        break;
      
      case 'resend_otp':
        await this.sendMessage(chatId, 'Please request a new code from your dashboard.');
        break;
      
      case 'help':
        await this.handleHelpCommand(chatId);
        break;
      
      case 'settings':
        this.sendMessage(chatId, 
          '⚙️ Manage your settings at:\nhttps://heir.es/dashboard/settings'
        );
        break;
      
      default:
        // Handle verify_otp:CODE format
        if (data.startsWith('verify_otp:')) {
          const otp = data.split(':')[1];
          const verified = await this.handleOtpVerification(chatId, otp, userId);
          
          // If verification was successful, edit the original message to show completion
          if (verified) {
            try {
              await this.makeRequest('editMessageText', {
                chat_id: chatId,
                message_id: query.message.message_id,
                text: '✅ *Verification Complete!*\n\n' +
                      'Your code has been verified successfully.\n' +
                      'You can now close this chat or use /status to check your account.',
                parse_mode: 'Markdown'
              });
            } catch (err) {
              // Message might have already been edited, ignore error
            }
          }
        }
    }
  }

  /**
   * Handle PIN verification
   */
  async handlePinVerification(chatId, pin, userId) {
    try {
      // Import verification handler
      const { verifyProofOfLife } = await import('./sms.js');
      
      // Get user's phone number from database (telegram ID mapping)
      // For now, we'll need to look up by telegram user ID
      const telegramId = userId.toString();
      
      // Verify PIN
      const result = await verifyProofOfLife(telegramId, pin);
      
      if (result.success) {
        const keyboard = {
          inline_keyboard: [
            [
              { text: '📊 View Status', callback_data: 'status' },
              { text: '⚙️ Settings', callback_data: 'settings' }
            ]
          ]
        };
        
        await this.makeRequest('sendMessage', {
          chat_id: chatId,
          text: '✅ *Verified!*\n\nYour Dead Man\'s Switch timer has been reset successfully.',
          parse_mode: 'Markdown',
          reply_markup: keyboard
        });
      } else {
        await this.sendMessage(chatId, 
          '❌ Incorrect PIN. Please try again or contact support if you need help.'
        );
      }
    } catch (error) {
      logger.error('PIN verification error', { error: error.message });
      await this.sendMessage(chatId, 
        '❌ Verification failed. Please try again later.'
      );
    }
  }

  /**
   * Handle OTP verification
   */
  async handleOtpVerification(chatId, otp, userId) {
    try {
      const session = this.userSessions.get(userId);
      const telegramId = userId.toString();
      
      // Check if we have a pending verification session
      if (!session || !session.ownerAddress) {
        await this.sendMessage(chatId, 
          '⚠️ No active verification session found. Please start by adding Telegram as a verification method in your Heir Protocol dashboard.'
        );
        return;
      }

      const { ownerAddress, identifier } = session;
      
      // Import required modules
      const VerificationCode = (await import('../models/VerificationCode.js')).default;
      const UserVerification = (await import('../models/UserVerification.js')).default;
      
      // Verify OTP code against database
      const isValid = await VerificationCode.verifyCode(identifier, otp);
      
      if (isValid) {
        // Get or create user verification record
        let user = await UserVerification.findByOwner(ownerAddress);
        
        if (!user) {
          user = new UserVerification({
            ownerAddress: ownerAddress.toLowerCase(),
            verificationMethods: []
          });
        }

        // Find the telegram method
        const method = user.verificationMethods.find(
          m => m.type === 'telegram' && m.identifier === identifier
        );
        
        if (method) {
          // Mark as verified
          method.verified = true;
          method.verifiedAt = new Date();
          method.metadata = method.metadata || {};
          method.metadata.telegramUserId = telegramId;
          method.metadata.telegramUsername = session.username;
          
          await user.save();
          
          logger.info('Telegram method verified', { ownerAddress, telegramId });
          
          // Send success message with proper completion
          await this.sendMessage(chatId, 
            '✅ *Verification Successful!*\n\n' +
            'Your Telegram account is now linked to your Heir Protocol account.\n\n' +
            'You will receive:\n' +
            '• OTP verification codes\n' +
            '• Proof-of-life alerts\n' +
            '• Important account notifications\n\n' +
            'Use /status to check your account status.',
            'Markdown'
          );
          
          // Clear the session to indicate completion
          this.userSessions.delete(userId);
          
          // Return success to properly end the flow
          return true;
        } else {
          await this.sendMessage(chatId, 
            '❌ Verification method not found. Please add Telegram as a verification method from your dashboard first.'
          );
        }
      } else {
        await this.sendMessage(chatId, 
          '❌ Invalid or expired verification code. Please request a new code from your dashboard.'
        );
      }
      
      // Clear session on any failure
      this.userSessions.delete(userId);
      return false;
    } catch (error) {
      logger.error('OTP verification error', { error: error.message });
      await this.sendMessage(chatId, 
        '❌ Verification failed. Please try again later or contact support.'
      );
      // Clear session on error
      this.userSessions.delete(userId);
      return false;
    }
  }

  /**
   * Send simple message
   */
  async sendMessage(chatId, text, parseMode = null) {
    if (!this.isConfigured) return;

    // Ensure bot is initialized on first use
    await this.ensureInitialized();

    const params = {
      chat_id: chatId,
      text: text
    };
    
    if (parseMode) {
      params.parse_mode = parseMode;
    }
    
    try {
      await this.makeRequest('sendMessage', params);
    } catch (error) {
      logger.error('Failed to send message', { error: error.message });
    }
  }

  /**
   * Get deep link for user registration
   */
  getDeepLink(data) {
    return `https://t.me/${this.botUsername}?start=${data}`;
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(secretToken) {
    return secretToken === this.webhookSecret;
  }
}

export default new TelegramService();