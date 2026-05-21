import React, { createContext, useContext, useEffect, useState } from 'react';
// Note: Using window.Telegram.WebApp directly instead of @twa-dev/sdk

const TelegramContext = createContext(null);

export const TelegramProvider = ({ children }) => {
  const [webApp, setWebApp] = useState(null);
  const [user, setUser] = useState(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const initTelegram = () => {
      if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
        const tg = window.Telegram.WebApp;
        
        tg.ready();
        tg.expand();
        
        // Check if enableClosingConfirmation is available (v6.1+)
        if (typeof tg.enableClosingConfirmation === 'function') {
          tg.enableClosingConfirmation();
        }
        
        tg.MainButton.setText('Create Will');
        tg.MainButton.color = '#7c3aed';
        tg.MainButton.textColor = '#ffffff';
        
        // Check if BackButton is available (v6.1+)
        if (tg.BackButton && typeof tg.BackButton.onClick === 'function') {
          tg.BackButton.onClick(() => {
            window.history.back();
          });
        }
        
        // Theme is managed by ThemeProvider; Telegram colorScheme
        // is picked up automatically via getInitialTheme()
        const colorScheme = tg.colorScheme || 'light';
        document.documentElement.setAttribute('data-theme', colorScheme);
        localStorage.setItem('heir-theme-preference', colorScheme);
        
        if (tg.initDataUnsafe?.user) {
          setUser(tg.initDataUnsafe.user);
          authenticateUser(tg.initData);
        }
        
        setWebApp(tg);
        setIsReady(true);
      } else {
        console.log('Running outside Telegram WebApp');
        setIsReady(true);
      }
    };

    const authenticateUser = async (initData) => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'https://api.heir.es'}/api/telegram/auth/telegram`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ initData }),
        });

        if (response.ok) {
          const data = await response.json();
          localStorage.setItem('authToken', data.token);
          localStorage.setItem('telegramUser', JSON.stringify(data.user));
        }
      } catch (error) {
        console.error('Telegram auth error:', error);
      }
    };

    initTelegram();
  }, []);

  const showMainButton = (text, onClick) => {
    if (webApp) {
      webApp.MainButton.setText(text);
      webApp.MainButton.show();
      webApp.MainButton.onClick(onClick);
    }
  };

  const hideMainButton = () => {
    if (webApp) {
      webApp.MainButton.hide();
    }
  };

  const showBackButton = (onClick) => {
    if (webApp && webApp.BackButton) {
      webApp.BackButton.show();
      webApp.BackButton.onClick(onClick);
    }
  };

  const hideBackButton = () => {
    if (webApp && webApp.BackButton) {
      webApp.BackButton.hide();
    }
  };

  const showPopup = (params) => {
    if (webApp) {
      return new Promise((resolve) => {
        webApp.showPopup(params, (buttonId) => {
          resolve(buttonId);
        });
      });
    }
  };

  const showConfirm = (message) => {
    if (webApp) {
      return new Promise((resolve) => {
        webApp.showConfirm(message, (confirmed) => {
          resolve(confirmed);
        });
      });
    }
    return window.confirm(message);
  };

  const showAlert = (message) => {
    if (webApp) {
      webApp.showAlert(message);
    } else {
      alert(message);
    }
  };

  const openLink = (url) => {
    if (webApp) {
      webApp.openLink(url);
    } else {
      window.open(url, '_blank');
    }
  };

  const openTelegramLink = (url) => {
    if (webApp) {
      webApp.openTelegramLink(url);
    } else {
      window.open(url, '_blank');
    }
  };

  const sendData = (data) => {
    if (webApp) {
      webApp.sendData(JSON.stringify(data));
    }
  };

  const close = () => {
    if (webApp) {
      webApp.close();
    }
  };

  const enableVerticalSwipes = () => {
    if (webApp && webApp.isVerticalSwipesEnabled === false) {
      webApp.enableVerticalSwipes();
    }
  };

  const disableVerticalSwipes = () => {
    if (webApp && webApp.isVerticalSwipesEnabled === true) {
      webApp.disableVerticalSwipes();
    }
  };

  const value = {
    webApp,
    user,
    isReady,
    showMainButton,
    hideMainButton,
    showBackButton,
    hideBackButton,
    showPopup,
    showConfirm,
    showAlert,
    openLink,
    openTelegramLink,
    sendData,
    close,
    enableVerticalSwipes,
    disableVerticalSwipes,
    themeParams: webApp?.themeParams,
    colorScheme: webApp?.colorScheme,
    viewportHeight: webApp?.viewportHeight,
    viewportStableHeight: webApp?.viewportStableHeight,
    headerColor: webApp?.headerColor,
    backgroundColor: webApp?.backgroundColor,
    isExpanded: webApp?.isExpanded,
    platform: webApp?.platform,
    version: webApp?.version,
  };

  return (
    <TelegramContext.Provider value={value}>
      {children}
    </TelegramContext.Provider>
  );
};

export const useTelegram = () => {
  const context = useContext(TelegramContext);
  if (!context) {
    throw new Error('useTelegram must be used within TelegramProvider');
  }
  return context;
};

export default TelegramProvider;