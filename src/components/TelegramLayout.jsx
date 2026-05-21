import React, { useEffect } from 'react';
import { useTelegram } from '../providers/TelegramProvider';
import './TelegramLayout.css';

const TelegramLayout = ({ children, showMainButton = false, mainButtonText = "Continue", onMainButtonClick, showBackButton = false, onBackButtonClick }) => {
  const { 
    webApp, 
    showMainButton: showTgMainButton, 
    hideMainButton, 
    showBackButton: showTgBackButton, 
    hideBackButton,
    themeParams,
    colorScheme
  } = useTelegram();

  useEffect(() => {
    if (!webApp) return;

    if (showMainButton && onMainButtonClick) {
      showTgMainButton(mainButtonText, onMainButtonClick);
    } else {
      hideMainButton();
    }

    if (showBackButton && onBackButtonClick) {
      showTgBackButton(onBackButtonClick);
    } else {
      hideBackButton();
    }

    return () => {
      hideMainButton();
      hideBackButton();
    };
  }, [webApp, showMainButton, mainButtonText, onMainButtonClick, showBackButton, onBackButtonClick]);

  useEffect(() => {
    if (themeParams && webApp) {
      const root = document.documentElement;
      
      root.style.setProperty('--tg-bg-color', themeParams.bg_color || '#ffffff');
      root.style.setProperty('--tg-text-color', themeParams.text_color || '#000000');
      root.style.setProperty('--tg-hint-color', themeParams.hint_color || '#999999');
      root.style.setProperty('--tg-link-color', themeParams.link_color || '#007acc');
      root.style.setProperty('--tg-button-color', themeParams.button_color || '#007acc');
      root.style.setProperty('--tg-button-text-color', themeParams.button_text_color || '#ffffff');
      root.style.setProperty('--tg-header-bg-color', themeParams.header_bg_color || '#007acc');
      root.style.setProperty('--tg-secondary-bg-color', themeParams.secondary_bg_color || '#f1f1f1');
      
      document.body.style.backgroundColor = themeParams.bg_color || '#ffffff';
      document.body.style.color = themeParams.text_color || '#000000';
    }
  }, [themeParams, webApp]);

  const isTelegramWebApp = !!webApp;

  return (
    <div className={`telegram-layout ${isTelegramWebApp ? 'telegram-webapp' : 'standalone'} ${colorScheme}`}>
      <div className="telegram-content">
        {children}
      </div>
      
      {isTelegramWebApp && (
        <div className="telegram-safe-area-bottom" />
      )}
    </div>
  );
};

export default TelegramLayout;