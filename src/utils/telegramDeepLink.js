import { useTelegram } from '../providers/TelegramProvider';
import { useNavigate } from 'react-router-dom';
import { useEffect, useCallback } from 'react';

// Deep link handler for Telegram Mini App
export const useTelegramDeepLink = () => {
  const { webApp } = useTelegram();
  const navigate = useNavigate();

  const handleDeepLink = useCallback((param) => {
    switch (param) {
      case 'wizard':
        navigate('/estate/new');
        break;
      case 'dashboard':
        navigate('/estate');
        break;
      case 'beneficiaries':
        navigate('/estate#beneficiaries');
        break;
      case 'settings':
        navigate('/estate#settings');
        break;
      case 'product':
        navigate('/product');
        break;
      case 'pricing':
        navigate('/pricing');
        break;
      case 'help':
        // Show help within the app
        if (webApp) {
          webApp.showPopup({
            title: 'Help & Support',
            message: 'Welcome to Heir Protocol! Need assistance? Contact our support team.',
            buttons: [
              { type: 'ok', text: 'Got it' }
            ]
          });
        }
        break;
      default:
        // Default to home if unknown param
        navigate('/');
        break;
    }
  }, [navigate, webApp]);

  useEffect(() => {
    if (!webApp) return;

    // Get start parameter from Telegram
    const startParam = webApp.initDataUnsafe?.start_param;
    
    if (startParam) {
      handleDeepLink(startParam);
    }

    // Listen for hash changes for internal navigation
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#tg-')) {
        const param = hash.substring(4); // Remove '#tg-'
        handleDeepLink(param);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [webApp, handleDeepLink]);

  return { handleDeepLink };
};

// Generate deep link URLs for sharing
export const generateTelegramDeepLink = (action, botUsername = 'H3IR_BOT') => {
  const baseUrl = `https://t.me/${botUsername}`;
  
  switch (action) {
    case 'start':
      return `${baseUrl}/start`;
    case 'wizard':
      return `${baseUrl}?start=wizard`;
    case 'dashboard':
      return `${baseUrl}?start=dashboard`;
    case 'beneficiaries':
      return `${baseUrl}?start=beneficiaries`;
    case 'settings':
      return `${baseUrl}?start=settings`;
    case 'product':
      return `${baseUrl}?start=product`;
    case 'pricing':
      return `${baseUrl}?start=pricing`;
    default:
      return `${baseUrl}/start`;
  }
};

// Share utilities for Telegram
export const shareTelegramMiniApp = (action = 'start', message = null) => {
  const deepLink = generateTelegramDeepLink(action);
  const defaultMessage = '🏛️ Check out Heir Protocol - the future of digital inheritance!';
  const shareMessage = message || defaultMessage;
  
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(deepLink)}&text=${encodeURIComponent(shareMessage)}`;
  
  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openTelegramLink(shareUrl);
  } else {
    window.open(shareUrl, '_blank');
  }
};

// Bot command handlers
export const TelegramCommands = {
  START: '/start',
  HELP: '/help',
  DASHBOARD: '/dashboard',
  CREATE: '/create',
  STATUS: '/status',
  SETTINGS: '/settings'
};

// URL parameter parser for Telegram Web App
export const parseTelegramParams = () => {
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash;
  
  return {
    startParam: params.get('start'),
    tgWebApp: params.get('tgWebApp') === '1',
    hashParam: hash.startsWith('#tg-') ? hash.substring(4) : null
  };
};

// Telegram-specific navigation with haptic feedback
export const navigateWithHaptic = (navigate, path, webApp) => {
  // Trigger haptic feedback if available
  if (webApp?.HapticFeedback) {
    webApp.HapticFeedback.impactOccurred('light');
  }
  
  navigate(path);
};

// Back button handler for Telegram
export const setupTelegramBackButton = (webApp, navigate, customHandler = null) => {
  if (!webApp) return () => {};

  const handleBack = () => {
    if (customHandler) {
      customHandler();
    } else {
      // Default back behavior
      if (window.history.length > 1) {
        window.history.back();
      } else {
        navigate('/');
      }
    }
  };

  webApp.BackButton.show();
  webApp.BackButton.onClick(handleBack);

  // Cleanup function
  return () => {
    webApp.BackButton.hide();
    webApp.BackButton.offClick(handleBack);
  };
};

export default {
  useTelegramDeepLink,
  generateTelegramDeepLink,
  shareTelegramMiniApp,
  TelegramCommands,
  parseTelegramParams,
  navigateWithHaptic,
  setupTelegramBackButton
};