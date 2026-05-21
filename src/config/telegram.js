export const TELEGRAM_CONFIG = {
  // Bot configuration
  BOT_USERNAME:'H3IR_BOT',
  BOT_URL: `https://t.me/H3IR_BOT`,
  
  // Mini App configuration
  APP_URL: import.meta.env.VITE_APP_URL || 'https://heir.es',
  API_URL: import.meta.env.VITE_API_URL || 'https://api.heir.es',
  
  // Telegram WebApp theme configuration
  THEME: {
    LIGHT: {
      bg_color: '#ffffff',
      text_color: '#000000',
      hint_color: '#6c757d',
      link_color: '#007acc',
      button_color: '#7c3aed',
      button_text_color: '#ffffff',
      header_bg_color: '#f8f9fa',
      secondary_bg_color: '#f1f3f4'
    },
    DARK: {
      bg_color: '#1a1a1a',
      text_color: '#ffffff',
      hint_color: '#b0b0b0',
      link_color: '#64b5f6',
      button_color: '#7c3aed',
      button_text_color: '#ffffff',
      header_bg_color: '#2d2d2d',
      secondary_bg_color: '#333333'
    }
  },
  
  // Payment configuration
  PAYMENTS: {
    PROVIDER_TOKEN: import.meta.env.VITE_TELEGRAM_PAYMENT_PROVIDER_TOKEN,
    CURRENCY: 'USD',
    PRICES: {
      BASIC: 9900, // $99.00 in cents
      PREMIUM: 19900, // $199.00 in cents
      FAMILY_OFFICE: 99900 // $999.00 in cents
    }
  },
  
  // Feature flags for Telegram
  FEATURES: {
    HAPTIC_FEEDBACK: true,
    MAIN_BUTTON: true,
    BACK_BUTTON: true,
    CLOSING_CONFIRMATION: true,
    VERTICAL_SWIPES: false,
    PAYMENT_INTEGRATION: true
  },
  
  // Deep linking configuration
  DEEP_LINKS: {
    START: '/start',
    WIZARD: '/start=wizard',
    DASHBOARD: '/start=dashboard',
    BENEFICIARIES: '/start=beneficiaries',
    SETTINGS: '/start=settings'
  },
  
  // Notification templates
  NOTIFICATIONS: {
    WELCOME: '🎉 Welcome to Heir Protocol! Your digital inheritance platform is ready.',
    WILL_CREATED: '✅ Your digital will has been created successfully!',
    BENEFICIARY_ADDED: '👥 A new beneficiary has been added to your will.',
    PAYMENT_SUCCESS: '💳 Payment processed successfully. Premium features unlocked!',
    REMINDER: '⏰ Don\'t forget to update your will regularly.',
    PROOF_OF_LIFE: '💪 Proof of life check - please confirm you\'re active.',
    INHERITANCE_TRIGGERED: '⚠️ Inheritance process has been triggered for one of your beneficiaries.'
  },
  
  // Commands for the bot
  COMMANDS: [
    { command: 'start', description: 'Launch Heir Protocol Mini App' },
    { command: 'help', description: 'Get help and support' },
    { command: 'dashboard', description: 'Open your dashboard' },
    { command: 'create', description: 'Create a new will' },
    { command: 'status', description: 'Check your will status' },
    { command: 'settings', description: 'Manage settings' }
  ],
  
  // Inline keyboard buttons
  KEYBOARDS: {
    MAIN_MENU: {
      inline_keyboard: [
        [{ text: '🚀 Launch App', web_app: { url: import.meta.env.VITE_APP_URL || 'https://heir.es' } }],
        [{ text: '📱 Create Will', web_app: { url: `${import.meta.env.VITE_APP_URL || 'https://heir.es'}/estate/new` } }],
        [{ text: '💼 Dashboard', web_app: { url: `${import.meta.env.VITE_APP_URL || 'https://heir.es'}/estate` } }],
        [{ text: '❓ Help', callback_data: 'help' }]
      ]
    },
    HELP_MENU: {
      inline_keyboard: [
        [{ text: '📖 Documentation', url: 'https://docs.heir.es' }],
        [{ text: '💬 Support', url: 'https://t.me/HeirProtocolSupport' }],
        [{ text: '🔙 Back to Menu', callback_data: 'main_menu' }]
      ]
    }
  },
  
  // Analytics events
  ANALYTICS: {
    USER_STARTED: 'user_started_bot',
    APP_OPENED: 'miniapp_opened',
    WILL_CREATED: 'will_created',
    PAYMENT_INITIATED: 'payment_initiated',
    PAYMENT_COMPLETED: 'payment_completed',
    BENEFICIARY_ADDED: 'beneficiary_added',
    SHARE_ATTEMPTED: 'share_attempted'
  }
};

export default TELEGRAM_CONFIG;