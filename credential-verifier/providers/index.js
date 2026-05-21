/**
 * Provider Registry
 * 
 * Manages verification providers and routes credentials to appropriate providers.
 */

import BaseProvider from './BaseProvider.js';
import ManualProvider from './ManualProvider.js';
import CPAVerifyProvider from './CPAVerifyProvider.js';
import CFPBoardProvider from './CFPBoardProvider.js';
import StateBarProvider from './StateBarProvider.js';

// Provider registry
const providers = {
  manual: new ManualProvider(),
  cpaVerify: new CPAVerifyProvider(),
  cfpBoard: new CFPBoardProvider(),
  stateBar: new StateBarProvider(),
  // State-specific aliases
  stateBar_CA: new StateBarProvider(),
  stateBar_NY: new StateBarProvider(),
  stateBar_TX: new StateBarProvider(),
  stateBar_FL: new StateBarProvider()
};

// Provider mapping by credential type and jurisdiction
const providerMapping = {
  bar_license: {
    US: {
      CA: 'stateBar_CA',
      NY: 'stateBar_NY',
      TX: 'stateBar_TX',
      FL: 'stateBar_FL',
      default: 'manual'
    },
    default: 'manual'
  },
  cpa_license: {
    US: 'cpaVerify',
    default: 'manual'
  },
  cfp_certification: {
    US: 'cfpBoard',
    default: 'manual'
  },
  insurance_license: {
    default: 'manual'
  },
  finra_registration: {
    US: 'manual', // Future: BrokerCheck API
    default: 'manual'
  },
  notary_commission: {
    default: 'manual'
  },
  islamic_finance_cert: {
    default: 'manual'
  },
  other: {
    default: 'manual'
  }
};

/**
 * Register a provider
 */
export function registerProvider(name, provider) {
  if (!(provider instanceof BaseProvider)) {
    throw new Error('Provider must extend BaseProvider');
  }
  providers[name] = provider;
  console.log(`[Providers] Registered provider: ${name}`);
}

/**
 * Get provider instance by name
 */
export function getProvider(name) {
  return providers[name] || providers.manual;
}

/**
 * Determine which provider to use for a credential
 */
export function getProviderForCredential(credentialType, jurisdiction) {
  const typeMapping = providerMapping[credentialType] || providerMapping.other;
  
  let providerName = 'manual';
  
  // Check country-specific mapping
  if (jurisdiction?.country && typeMapping[jurisdiction.country]) {
    const countryMapping = typeMapping[jurisdiction.country];
    
    if (typeof countryMapping === 'string') {
      providerName = countryMapping;
    } else if (typeof countryMapping === 'object') {
      // Check state-specific mapping
      if (jurisdiction.state && countryMapping[jurisdiction.state]) {
        providerName = countryMapping[jurisdiction.state];
      } else {
        providerName = countryMapping.default || 'manual';
      }
    }
  } else if (typeMapping.default) {
    providerName = typeMapping.default;
  }
  
  const provider = providers[providerName];
  
  if (!provider) {
    console.warn(`[Providers] Provider '${providerName}' not found, using manual`);
    return providers.manual;
  }
  
  return provider;
}

/**
 * Execute verification using the appropriate provider
 */
export async function executeVerification(params) {
  const { credentialType, licenseNumber, jurisdiction, applicantName } = params;
  
  const provider = getProviderForCredential(credentialType, jurisdiction);
  
  console.log(`[Providers] Using provider '${provider.name}' for ${credentialType}`);
  
  // Check if provider can handle this verification
  if (!provider.canVerify(credentialType, jurisdiction)) {
    return {
      success: false,
      needsManualReview: true,
      reason: `Provider '${provider.name}' cannot verify ${credentialType} in ${jurisdiction.country}`
    };
  }
  
  try {
    const result = await provider.verify({
      credentialType,
      licenseNumber,
      jurisdiction,
      applicantName
    });
    
    return result;
    
  } catch (error) {
    console.error(`[Providers] Verification error:`, error);
    
    return {
      success: false,
      needsManualReview: true,
      reason: `Verification error: ${error.message}`,
      errorDetails: { message: error.message, stack: error.stack }
    };
  }
}

/**
 * Get list of all registered providers
 */
export function listProviders() {
  return Object.entries(providers).map(([name, provider]) => ({
    name,
    displayName: provider.displayName,
    supportedTypes: provider.supportedTypes,
    supportedJurisdictions: provider.supportedJurisdictions
  }));
}

export default {
  registerProvider,
  getProvider,
  getProviderForCredential,
  executeVerification,
  listProviders
};

