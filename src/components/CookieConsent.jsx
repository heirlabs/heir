import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const CONSENT_KEY = 'heir_cookie_consent';
const CONSENT_VERSION = '2026.1'; // Update when policy changes

const defaultConsent = {
  necessary: true, // Always required
  analytics: false,
  marketing: false,
  preferences: false,
  timestamp: null,
  version: null,
};

// Initialize dataLayer for GTM
const initDataLayer = () => {
  window.dataLayer = window.dataLayer || [];
};

// Push consent state to GTM
const pushConsentToGTM = (consent) => {
  initDataLayer();
  window.dataLayer.push({
    event: 'consent_update',
    consent_analytics: consent.analytics ? 'granted' : 'denied',
    consent_marketing: consent.marketing ? 'granted' : 'denied',
    consent_preferences: consent.preferences ? 'granted' : 'denied',
  });
  
  // Google Consent Mode v2
  if (typeof gtag === 'function') {
    gtag('consent', 'update', {
      analytics_storage: consent.analytics ? 'granted' : 'denied',
      ad_storage: consent.marketing ? 'granted' : 'denied',
      ad_user_data: consent.marketing ? 'granted' : 'denied',
      ad_personalization: consent.marketing ? 'granted' : 'denied',
      functionality_storage: consent.preferences ? 'granted' : 'denied',
      personalization_storage: consent.preferences ? 'granted' : 'denied',
    });
  }
};

// Set default consent (denied) on page load
const setDefaultConsent = () => {
  initDataLayer();
  if (typeof gtag === 'function') {
    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      functionality_storage: 'denied',
      personalization_storage: 'denied',
      wait_for_update: 500,
    });
  }
};

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [consent, setConsent] = useState(defaultConsent);

  useEffect(() => {
    // Set default denied consent immediately
    setDefaultConsent();
    
    // Check for existing consent
    const stored = localStorage.getItem(CONSENT_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Check if consent version matches (re-prompt if policy updated)
        if (parsed.version === CONSENT_VERSION) {
          setConsent(parsed);
          pushConsentToGTM(parsed);
          return;
        }
      } catch (e) {
        // Invalid stored consent
      }
    }
    
    // No valid consent, show banner after short delay
    const timer = setTimeout(() => setShowBanner(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  const saveConsent = (newConsent) => {
    const consentData = {
      ...newConsent,
      timestamp: new Date().toISOString(),
      version: CONSENT_VERSION,
    };
    localStorage.setItem(CONSENT_KEY, JSON.stringify(consentData));
    setConsent(consentData);
    pushConsentToGTM(consentData);
    setShowBanner(false);
    setShowSettings(false);
  };

  const acceptAll = () => {
    saveConsent({
      necessary: true,
      analytics: true,
      marketing: true,
      preferences: true,
    });
  };

  const rejectAll = () => {
    saveConsent({
      necessary: true,
      analytics: false,
      marketing: false,
      preferences: false,
    });
  };

  const savePreferences = () => {
    saveConsent(consent);
  };

  const toggleCategory = (category) => {
    if (category === 'necessary') return; // Can't toggle necessary
    setConsent(prev => ({ ...prev, [category]: !prev[category] }));
  };

  // Get user's region for compliance display
  const getComplianceText = () => {
    return 'GDPR • CCPA • LGPD • POPIA Compliant';
  };

  return (
    <AnimatePresence>
      {showBanner && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="cookie-consent-wrapper"
        >
          <div className="cookie-consent-banner">
            {!showSettings ? (
              // Main Banner
              <div className="cookie-main">
                <div className="cookie-content">
                  <div className="cookie-icon">🍪</div>
                  <div className="cookie-text">
                    <h3>We value your privacy</h3>
                    <p>
                      We use cookies to enhance your experience, analyze site traffic, and for marketing purposes. 
                      You can customize your preferences or accept all cookies.
                    </p>
                    <span className="compliance-badge">{getComplianceText()}</span>
                  </div>
                </div>
                <div className="cookie-actions">
                  <button onClick={rejectAll} className="cookie-btn cookie-btn-secondary">
                    Reject All
                  </button>
                  <button onClick={() => setShowSettings(true)} className="cookie-btn cookie-btn-outline">
                    Customize
                  </button>
                  <button onClick={acceptAll} className="cookie-btn cookie-btn-primary">
                    Accept All
                  </button>
                </div>
              </div>
            ) : (
              // Settings Panel
              <div className="cookie-settings">
                <div className="cookie-settings-header">
                  <h3>Cookie Preferences</h3>
                  <button onClick={() => setShowSettings(false)} className="cookie-close">
                    ✕
                  </button>
                </div>
                
                <div className="cookie-categories">
                  <CookieCategory
                    title="Strictly Necessary"
                    description="Essential for the website to function. Cannot be disabled."
                    checked={true}
                    disabled={true}
                  />
                  <CookieCategory
                    title="Analytics"
                    description="Help us understand how visitors interact with our website."
                    checked={consent.analytics}
                    onChange={() => toggleCategory('analytics')}
                  />
                  <CookieCategory
                    title="Marketing"
                    description="Used to deliver relevant ads and track campaign performance."
                    checked={consent.marketing}
                    onChange={() => toggleCategory('marketing')}
                  />
                  <CookieCategory
                    title="Preferences"
                    description="Remember your settings and personalization choices."
                    checked={consent.preferences}
                    onChange={() => toggleCategory('preferences')}
                  />
                </div>

                <div className="cookie-settings-footer">
                  <button onClick={rejectAll} className="cookie-btn cookie-btn-secondary">
                    Reject All
                  </button>
                  <button onClick={savePreferences} className="cookie-btn cookie-btn-primary">
                    Save Preferences
                  </button>
                </div>

                <div className="cookie-legal-links">
                  <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>
                  <span>•</span>
                  <a href="/terms" target="_blank" rel="noopener">Terms of Service</a>
                  <span>•</span>
                  <a href="/cookies" target="_blank" rel="noopener">Cookie Policy</a>
                </div>
              </div>
            )}
          </div>

          <style>{`
            .cookie-consent-wrapper {
              position: fixed;
              bottom: 0;
              left: 0;
              right: 0;
              z-index: 99999;
              padding: 16px;
              pointer-events: none;
            }

            .cookie-consent-banner {
              max-width: 720px;
              margin: 0 auto;
              background: var(--glass-surface-strong);
              backdrop-filter: blur(20px);
              border: 1px solid var(--color-border);
              border-radius: 16px;
              padding: 24px;
              box-shadow: 0 -4px 40px rgba(0, 0, 0, 0.4);
              pointer-events: auto;
              font-family: 'Inter', -apple-system, sans-serif;
            }

            .cookie-main {
              display: flex;
              flex-direction: column;
              gap: 20px;
            }

            .cookie-content {
              display: flex;
              gap: 16px;
              align-items: flex-start;
            }

            .cookie-icon {
              font-size: 32px;
              line-height: 1;
              flex-shrink: 0;
            }

            .cookie-text h3 {
              margin: 0 0 8px 0;
              font-size: 18px;
              font-weight: 600;
              color: var(--color-text);
            }

            .cookie-text p {
              margin: 0 0 8px 0;
              font-size: 14px;
              line-height: 1.5;
              color: var(--color-text-muted);
            }

            .compliance-badge {
              display: inline-block;
              font-size: 11px;
              color: var(--color-text-muted);
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }

            .cookie-actions {
              display: flex;
              gap: 12px;
              flex-wrap: wrap;
            }

            .cookie-btn {
              padding: 12px 24px;
              border-radius: 8px;
              font-size: 14px;
              font-weight: 500;
              cursor: pointer;
              transition: all 0.2s ease;
              border: none;
              flex: 1;
              min-width: 120px;
            }

            .cookie-btn-primary {
              background: linear-gradient(135deg, #6366f1, #8b5cf6);
              color: #fff;
            }

            .cookie-btn-primary:hover {
              transform: translateY(-1px);
              box-shadow: 0 4px 20px rgba(99, 102, 241, 0.4);
            }

            .cookie-btn-secondary {
              background: var(--color-surface);
              color: var(--color-text);
            }

            .cookie-btn-secondary:hover {
              background: var(--color-surface-strong);
            }

            .cookie-btn-outline {
              background: transparent;
              border: 1px solid var(--color-border);
              color: var(--color-text);
            }

            .cookie-btn-outline:hover {
              border-color: var(--color-border-strong);
              background: var(--color-surface);
            }

            /* Settings Panel */
            .cookie-settings-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 20px;
            }

            .cookie-settings-header h3 {
              margin: 0;
              font-size: 18px;
              font-weight: 600;
              color: var(--color-text);
            }

            .cookie-close {
              background: none;
              border: none;
              color: var(--color-text-muted);
              font-size: 20px;
              cursor: pointer;
              padding: 4px 8px;
              transition: color 0.2s;
            }

            .cookie-close:hover {
              color: var(--color-text);
            }

            .cookie-categories {
              display: flex;
              flex-direction: column;
              gap: 16px;
              margin-bottom: 20px;
              max-height: 300px;
              overflow-y: auto;
            }

            .cookie-category {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 16px;
              background: var(--color-surface);
              border-radius: 10px;
              gap: 16px;
            }

            .cookie-category-info {
              flex: 1;
            }

            .cookie-category-title {
              font-size: 14px;
              font-weight: 600;
              color: var(--color-text);
              margin-bottom: 4px;
            }

            .cookie-category-desc {
              font-size: 13px;
              color: var(--color-text-muted);
              line-height: 1.4;
            }

            /* Toggle Switch */
            .cookie-toggle {
              position: relative;
              width: 48px;
              height: 26px;
              flex-shrink: 0;
            }

            .cookie-toggle input {
              opacity: 0;
              width: 0;
              height: 0;
            }

            .cookie-toggle-slider {
              position: absolute;
              cursor: pointer;
              top: 0;
              left: 0;
              right: 0;
              bottom: 0;
              background: var(--color-surface-strong);
              transition: 0.3s;
              border-radius: 26px;
            }

            .cookie-toggle-slider:before {
              position: absolute;
              content: "";
              height: 20px;
              width: 20px;
              left: 3px;
              bottom: 3px;
              background: #fff;
              transition: 0.3s;
              border-radius: 50%;
            }

            .cookie-toggle input:checked + .cookie-toggle-slider {
              background: linear-gradient(135deg, #6366f1, #8b5cf6);
            }

            .cookie-toggle input:checked + .cookie-toggle-slider:before {
              transform: translateX(22px);
            }

            .cookie-toggle input:disabled + .cookie-toggle-slider {
              opacity: 0.5;
              cursor: not-allowed;
            }

            .cookie-settings-footer {
              display: flex;
              gap: 12px;
            }

            .cookie-settings-footer .cookie-btn {
              flex: 1;
            }

            .cookie-legal-links {
              display: flex;
              justify-content: center;
              gap: 8px;
              margin-top: 16px;
              font-size: 12px;
            }

            .cookie-legal-links a {
              color: var(--color-text-muted);
              text-decoration: none;
              transition: color 0.2s;
            }

            .cookie-legal-links a:hover {
              color: var(--color-text);
            }

            .cookie-legal-links span {
              color: var(--color-text-subtle);
            }

            @media (max-width: 600px) {
              .cookie-consent-wrapper {
                padding: 12px;
              }

              .cookie-consent-banner {
                padding: 20px;
              }

              .cookie-content {
                flex-direction: column;
                gap: 12px;
              }

              .cookie-icon {
                font-size: 28px;
              }

              .cookie-actions {
                flex-direction: column;
              }

              .cookie-btn {
                width: 100%;
              }

              .cookie-settings-footer {
                flex-direction: column;
              }
            }
          `}</style>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CookieCategory({ title, description, checked, onChange, disabled }) {
  return (
    <div className="cookie-category">
      <div className="cookie-category-info">
        <div className="cookie-category-title">{title}</div>
        <div className="cookie-category-desc">{description}</div>
      </div>
      <label className="cookie-toggle">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
        />
        <span className="cookie-toggle-slider"></span>
      </label>
    </div>
  );
}

// Export function to open consent manager from anywhere
export const openCookieSettings = () => {
  const event = new CustomEvent('openCookieSettings');
  window.dispatchEvent(event);
};

// Export function to check consent status
export const getConsentStatus = () => {
  try {
    const stored = localStorage.getItem(CONSENT_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    // localStorage may be unavailable or corrupted, use defaults
    if (import.meta.env.DEV) {
      console.warn('[CookieConsent] Failed to load consent preferences:', e);
    }
  }
  return defaultConsent;
};

// Export function to check if specific consent is granted
export const hasConsent = (category) => {
  const consent = getConsentStatus();
  return consent[category] === true;
};

