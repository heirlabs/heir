/**
 * Logto Provider
 * 
 * Wraps the application with Logto context for authentication.
 * This provider only activates when Logto is enabled via feature flags.
 * 
 * IMPORTANT: This works alongside the existing auth system.
 * Legacy auth continues to function - this is additive, not replacement.
 */

import React from 'react';
import { LogtoProvider as LogtoSDKProvider } from '@logto/react';
import { AuthFeatureFlags } from '../config/authFeatureFlags';

/**
 * Get Logto configuration from environment
 */
const getLogtoConfig = () => {
  const endpoint = AuthFeatureFlags.logtoEndpoint;
  const appId = AuthFeatureFlags.logtoAppId;

  if (!endpoint || !appId) {
    return null;
  }

  return {
    endpoint,
    appId,
    scopes: ['openid', 'email', 'profile', 'offline_access'],
  };
};

/**
 * Logto Provider Component
 * 
 * Conditionally wraps children with Logto SDK provider.
 * If Logto is not configured, just renders children directly.
 */
export function HeirLogtoProvider({ children }) {
  const config = getLogtoConfig();
  const isLogtoEnabled = AuthFeatureFlags.isLogtoEnabled;

  // If Logto is not enabled or not configured, just render children
  if (!isLogtoEnabled || !config) {
    console.log('[LogtoProvider] Logto disabled or not configured, using legacy auth only');
    return <>{children}</>;
  }

  return (
    <LogtoSDKProvider config={config}>
      {children}
    </LogtoSDKProvider>
  );
}

/**
 * Hook to check if Logto provider is active
 * Useful for components that need to know which auth system is in use
 */
export function useLogtoStatus() {
  return {
    isLogtoEnabled: AuthFeatureFlags.isLogtoEnabled,
    isLogtoConfigured: AuthFeatureFlags.isLogtoConfigured,
    activeProvider: AuthFeatureFlags.getActiveProvider(),
  };
}

export default HeirLogtoProvider;
