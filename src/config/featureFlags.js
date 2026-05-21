/**
 * Feature Flags Configuration
 * Controls which features are enabled/disabled in the application
 */

export const FeatureFlags = {
  /**
   * DEFAI Integration Features
   * Currently incomplete and should be disabled in production
   */
  DEFI_INTEGRATION: {
    enabled: process.env.VITE_FEATURE_DEFI_ENABLED === 'true',
    showInUI: process.env.VITE_FEATURE_DEFI_SHOW_UI === 'true',
    staking: process.env.VITE_FEATURE_DEFI_STAKING === 'true',
    vesting: process.env.VITE_FEATURE_DEFI_VESTING === 'true',
    crossChain: process.env.VITE_FEATURE_DEFI_CROSSCHAIN === 'true',
    message: 'DeFi features are coming soon and currently under development.'
  },

  CROSS_CHAIN: {
    enabled: process.env.VITE_FEATURE_CROSSCHAIN_ENABLED === 'true',
    showInUI: process.env.VITE_FEATURE_CROSSCHAIN_SHOW_UI === 'true',
    bridging: process.env.VITE_FEATURE_CROSSCHAIN_BRIDGING === 'true',
    stateSync: process.env.VITE_FEATURE_CROSSCHAIN_STATE_SYNC === 'true',
    multiDeploy: process.env.VITE_FEATURE_CROSSCHAIN_MULTI_DEPLOY === 'true',
    message: 'Cross-chain interoperability features for multi-chain estate management.'
  },

  IDENTITY: {
    enabled: process.env.VITE_FEATURE_IDENTITY_ENABLED === 'true',
    showInUI: process.env.VITE_FEATURE_IDENTITY_SHOW_UI === 'true',
    soulboundNFT: process.env.VITE_FEATURE_IDENTITY_SBT === 'true',
    zkProofs: process.env.VITE_FEATURE_IDENTITY_ZK === 'true',
    crossChainBridge: process.env.VITE_FEATURE_IDENTITY_BRIDGE === 'true',
    message: 'Decentralized identity with soul-bound NFTs and ZK proofs.'
  },

  GOVERNANCE: {
    enabled: process.env.VITE_FEATURE_GOVERNANCE_ENABLED === 'true',
    showInUI: process.env.VITE_FEATURE_GOVERNANCE_SHOW_UI === 'true',
    daoCreation: process.env.VITE_FEATURE_GOVERNANCE_DAO === 'true',
    proposals: process.env.VITE_FEATURE_GOVERNANCE_PROPOSALS === 'true',
    treasury: process.env.VITE_FEATURE_GOVERNANCE_TREASURY === 'true',
    message: 'DAO governance for family estates with voting and proposals.'
  },

  PREDICTIVE: {
    enabled: process.env.VITE_FEATURE_PREDICTIVE_ENABLED === 'true',
    showInUI: process.env.VITE_FEATURE_PREDICTIVE_SHOW_UI === 'true',
    taxOptimization: process.env.VITE_FEATURE_PREDICTIVE_TAX === 'true',
    assetForecasting: process.env.VITE_FEATURE_PREDICTIVE_FORECAST === 'true',
    beneficiaryAnalysis: process.env.VITE_FEATURE_PREDICTIVE_BENEFICIARY === 'true',
    message: 'ML-powered predictive estate planning and optimization.'
  },

  AUTONOMOUS: {
    enabled: process.env.VITE_FEATURE_AUTONOMOUS_ENABLED === 'true',
    showInUI: process.env.VITE_FEATURE_AUTONOMOUS_SHOW_UI === 'true',
    strategyEngine: process.env.VITE_FEATURE_AUTONOMOUS_STRATEGY === 'true',
    autoRebalance: process.env.VITE_FEATURE_AUTONOMOUS_REBALANCE === 'true',
    dynamicAllocation: process.env.VITE_FEATURE_AUTONOMOUS_ALLOCATION === 'true',
    message: 'Self-managing smart contracts with automated strategies.'
  },

  COMPLIANCE: {
    enabled: process.env.VITE_FEATURE_COMPLIANCE_ENABLED === 'true',
    showInUI: process.env.VITE_FEATURE_COMPLIANCE_SHOW_UI === 'true',
    regulatoryMonitor: process.env.VITE_FEATURE_COMPLIANCE_MONITOR === 'true',
    documentGeneration: process.env.VITE_FEATURE_COMPLIANCE_DOCUMENTS === 'true',
    jurisdictionManager: process.env.VITE_FEATURE_COMPLIANCE_JURISDICTIONS === 'true',
    message: 'AI-powered legal compliance and regulatory monitoring.'
  },

  ANALYTICS: {
    enabled: process.env.VITE_FEATURE_ANALYTICS_ENABLED === 'true',
    showInUI: process.env.VITE_FEATURE_ANALYTICS_SHOW_UI === 'true',
    aiInsights: process.env.VITE_FEATURE_ANALYTICS_AI === 'true',
    reporting: process.env.VITE_FEATURE_ANALYTICS_REPORTS === 'true',
    realtime: process.env.VITE_FEATURE_ANALYTICS_REALTIME === 'true',
    message: 'Advanced analytics dashboard with AI-powered insights.'
  },

  SALESFORCE_SYNC: {
    enabled: process.env.VITE_FEATURE_SALESFORCE_SYNC === 'true',
    showInUI: process.env.VITE_FEATURE_SALESFORCE_CONNECT === 'true',
    message: 'Salesforce sync is coming soon. You can connect your account, but data sync is not yet available.'
  },

  /**
   * Professional Tier Features
   */
  PROFESSIONAL_TIER: {
    enabled: process.env.VITE_FEATURE_PROFESSIONAL_TIER !== 'false',
    onboarding: process.env.VITE_FEATURE_PRO_ONBOARDING === 'true',
    integrations: process.env.VITE_FEATURE_PRO_INTEGRATIONS === 'true'
  },

  /**
   * Debug and Development Features
   */
  DEBUG: {
    enabled: process.env.VITE_DEBUG_MODE === 'true',
    logging: process.env.VITE_DEBUG_LOGGING === 'true',
    mockData: process.env.VITE_USE_MOCK_DATA === 'true'
  },

  /**
   * Check if a feature is enabled
   * @param {string} feature - Feature path (e.g., 'DEFI_INTEGRATION.staking')
   * @returns {boolean}
   */
  isEnabled(feature) {
    const keys = feature.split('.');
    let current = this;
    
    for (const key of keys) {
      if (current[key] === undefined) return false;
      current = current[key];
    }
    
    return current === true || (typeof current === 'object' && current.enabled === true);
  },

  /**
   * Get feature message
   * @param {string} feature - Feature path
   * @returns {string|null}
   */
  getMessage(feature) {
    const keys = feature.split('.');
    let current = this;
    
    for (const key of keys) {
      if (current[key] === undefined) return null;
      current = current[key];
    }
    
    return current.message || null;
  },

  /**
   * Check if feature should be shown in UI (even if disabled)
   * @param {string} feature - Feature path
   * @returns {boolean}
   */
  shouldShowInUI(feature) {
    const keys = feature.split('.');
    let current = this;
    
    for (const key of keys) {
      if (current[key] === undefined) return false;
      current = current[key];
    }
    
    return current.showInUI === true;
  }
};

if (process.env.NODE_ENV === 'production') {
  const warnIfEnabled = (flag, label) => {
    if (flag.enabled) console.warn(`Feature "${label}" is enabled in production - verify readiness`);
  };
  warnIfEnabled(FeatureFlags.DEFI_INTEGRATION, 'DeFi Integration');
  warnIfEnabled(FeatureFlags.SALESFORCE_SYNC, 'Salesforce Sync');
  warnIfEnabled(FeatureFlags.IDENTITY, 'Decentralized Identity');
  warnIfEnabled(FeatureFlags.GOVERNANCE, 'DAO Governance');
  warnIfEnabled(FeatureFlags.PREDICTIVE, 'Predictive Planning');
  warnIfEnabled(FeatureFlags.AUTONOMOUS, 'Autonomous Management');
  warnIfEnabled(FeatureFlags.COMPLIANCE, 'Legal Compliance');
  warnIfEnabled(FeatureFlags.ANALYTICS, 'Analytics Dashboard');

  if (FeatureFlags.DEBUG.enabled || FeatureFlags.DEBUG.logging) {
    console.error('Debug features are enabled in production! This should be disabled.');
  }
}

export default FeatureFlags;