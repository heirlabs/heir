import { useState, useCallback } from 'react';
import { useTelegram } from '../providers/TelegramProvider';
import TELEGRAM_CONFIG from '../config/telegram';

export const useTelegramPayments = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const { webApp, user } = useTelegram();

  const initiateTelegramPayment = useCallback(async (planType) => {
    if (!webApp || !user) {
      throw new Error('Telegram WebApp not available');
    }

    setIsProcessing(true);
    setError(null);

    try {
      const price = TELEGRAM_CONFIG.PAYMENTS.PRICES[planType.toUpperCase()];
      
      if (!price) {
        throw new Error('Invalid plan type');
      }

      // Create payment invoice
      const invoice = {
        title: `Heir Protocol - ${planType} Plan`,
        description: `Premium digital inheritance plan with advanced features`,
        payload: JSON.stringify({
          userId: user.telegramId,
          planType: planType,
          timestamp: Date.now()
        }),
        provider_token: TELEGRAM_CONFIG.PAYMENTS.PROVIDER_TOKEN,
        currency: TELEGRAM_CONFIG.PAYMENTS.CURRENCY,
        prices: [
          {
            label: `${planType} Plan`,
            amount: price
          }
        ]
      };

      // Show invoice in Telegram
      return new Promise((resolve, reject) => {
        webApp.showPopup({
          title: 'Confirm Purchase',
          message: `Upgrade to ${planType} plan for $${price / 100}?`,
          buttons: [
            { type: 'ok', text: 'Pay Now' },
            { type: 'cancel', text: 'Cancel' }
          ]
        }, (buttonId) => {
          if (buttonId === 'ok') {
            // In a real implementation, you would use webApp.openInvoice()
            // For now, we'll simulate the payment
            processPayment(planType, price)
              .then(resolve)
              .catch(reject);
          } else {
            reject(new Error('Payment cancelled by user'));
          }
        });
      });
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [webApp, user]);

  const processPayment = async (planType, amount) => {
    try {
      const response = await fetch(`${TELEGRAM_CONFIG.API_URL}/api/payments/telegram`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          planType,
          amount,
          currency: TELEGRAM_CONFIG.PAYMENTS.CURRENCY,
          telegramId: user.telegramId
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Payment failed');
      }

      const result = await response.json();
      
      // Send success notification
      if (webApp) {
        webApp.showAlert('Payment successful! Your plan has been upgraded.');
      }

      return result;
    } catch (error) {
      if (webApp) {
        webApp.showAlert('Payment failed. Please try again.');
      }
      throw error;
    }
  };

  const checkTelegramStars = useCallback(async () => {
    // Telegram Stars integration for in-app purchases
    if (!webApp || !webApp.isVersionAtLeast || !webApp.isVersionAtLeast('6.9')) {
      return false;
    }

    try {
      // Check if Telegram Stars are available
      return webApp.isFeatureSupported?.('stars') || false;
    } catch (error) {
      console.log('Telegram Stars not available:', error);
      return false;
    }
  }, [webApp]);

  const payWithTelegramStars = useCallback(async (planType, starsAmount) => {
    if (!webApp || !user) {
      throw new Error('Telegram WebApp not available');
    }

    setIsProcessing(true);
    setError(null);

    try {
      const starsSupported = await checkTelegramStars();
      
      if (!starsSupported) {
        throw new Error('Telegram Stars not supported in this version');
      }

      // Create Stars invoice
      const starsInvoice = {
        title: `Heir Protocol - ${planType} Plan`,
        description: `Premium digital inheritance plan`,
        payload: JSON.stringify({
          userId: user.telegramId,
          planType: planType,
          paymentMethod: 'stars',
          timestamp: Date.now()
        }),
        stars: starsAmount
      };

      // Show Stars payment
      return new Promise((resolve, reject) => {
        webApp.openInvoice(starsInvoice, (status) => {
          if (status === 'paid') {
            resolve({ success: true, paymentMethod: 'stars' });
          } else {
            reject(new Error('Stars payment failed or cancelled'));
          }
        });
      });
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [webApp, user, checkTelegramStars]);

  const getAvailablePaymentMethods = useCallback(async () => {
    const methods = ['stripe']; // Always available via web

    if (webApp) {
      methods.push('telegram_invoice');
      
      const starsSupported = await checkTelegramStars();
      if (starsSupported) {
        methods.push('telegram_stars');
      }
    }

    return methods;
  }, [webApp, checkTelegramStars]);

  return {
    initiateTelegramPayment,
    payWithTelegramStars,
    checkTelegramStars,
    getAvailablePaymentMethods,
    isProcessing,
    error
  };
};