/**
 * SPACE ID Service
 * Handles domain resolution, availability checks, fee quotes, and registration
 * for SPACE ID domains (.bnb, .arb, .eth)
 * 
 * Docs: https://docs.space.id/developer-guide/web3-name-api-and-sdk
 */

import { API } from '../config';

// SPACE ID Name API base URL
const SPACE_ID_API = 'https://nameapi.space.id';

// Chain configurations for supported TLDs
export const SPACE_ID_CHAINS = {
  bnb: { chainId: 56, network: 'BNB Smart Chain', symbol: 'BNB' },
  arb: { chainId: 42161, network: 'Arbitrum One', symbol: 'ETH' },
  eth: { chainId: 1, network: 'Ethereum', symbol: 'ETH' }
};

// HEIR referrer domain for partner commission (configured via env or default)
const HEIR_REFERRER_DOMAIN = import.meta.env.VITE_SPACEID_REFERRER || 'heir.bnb';

export const SpaceIdService = {
  /**
   * Resolve a domain name to its address via backend proxy
   * @param {string} domain - Full domain name (e.g., "spaceid.bnb")
   * @returns {Promise<{address: string, code: number, msg: string}>}
   */
  async resolveDomain(domain) {
    try {
      const response = await fetch(`${API.URL}/api/spaceid/resolve?domain=${encodeURIComponent(domain)}`);
      
      if (!response.ok) {
        throw new Error('Failed to resolve domain');
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('SPACE ID resolve error:', error);
      throw error;
    }
  },

  /**
   * Reverse resolve an address to its primary domain name
   * @param {number} chainId - Chain ID (56 for BNB, 42161 for ARB)
   * @param {string} address - Wallet address
   * @returns {Promise<{name: string, code: number, msg: string}>}
   */
  async reverseLookup(chainId, address) {
    try {
      const response = await fetch(
        `${API.URL}/api/spaceid/reverse?chainId=${chainId}&address=${encodeURIComponent(address)}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to reverse lookup');
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('SPACE ID reverse lookup error:', error);
      throw error;
    }
  },

  /**
   * Check if a domain name is available for registration
   * Uses the SPACE ID Name API to see if the domain resolves
   * @param {string} domain - Full domain name (e.g., "myname.bnb")
   * @param {number} chainId - Chain ID
   * @returns {Promise<{available: boolean, domain: string}>}
   */
  async checkAvailability(domain, chainId) {
    try {
      // First try to resolve the domain
      const response = await fetch(`${SPACE_ID_API}/getAddress?domain=${encodeURIComponent(domain)}`);
      const data = await response.json();
      
      // If code is 1, domain is not registered (available)
      // If code is 0, domain exists (taken)
      const available = data.code === 1 || !data.address;
      
      // Validate label format
      const label = domain.split('.')[0];
      const isValid = this.validateLabel(label);
      
      if (!isValid.valid) {
        return {
          available: false,
          domain,
          reason: isValid.reason,
          invalid: true
        };
      }
      
      return {
        available,
        domain,
        existingOwner: available ? null : data.address
      };
    } catch (error) {
      console.error('Availability check error:', error);
      throw error;
    }
  },

  /**
   * Validate a domain label
   * @param {string} label - Domain label without TLD
   * @returns {{valid: boolean, reason?: string}}
   */
  validateLabel(label) {
    if (!label || label.length < 3) {
      return { valid: false, reason: 'Label must be at least 3 characters' };
    }
    
    if (label.length > 63) {
      return { valid: false, reason: 'Label cannot exceed 63 characters' };
    }
    
    if (!/^[a-z0-9-]+$/.test(label)) {
      return { valid: false, reason: 'Label can only contain lowercase letters, numbers, and hyphens' };
    }
    
    if (label.startsWith('-') || label.endsWith('-')) {
      return { valid: false, reason: 'Label cannot start or end with a hyphen' };
    }
    
    if (label.includes('--')) {
      return { valid: false, reason: 'Label cannot contain consecutive hyphens' };
    }
    
    return { valid: true };
  },

  /**
   * Get registration fee for a domain
   * Note: This is a placeholder - actual implementation requires the @web3-name-sdk/register package
   * @param {string} label - Domain label without TLD
   * @param {number} chainId - Chain ID
   * @param {number} durationYears - Registration duration in years
   * @returns {Promise<{fee: string, feeFormatted: string, symbol: string, feeUsd?: number}>}
   */
  async getRegistrationFee(label, chainId, durationYears = 1) {
    try {
      // Call backend to get fee quote (which may use SDK or cache pricing)
      const response = await fetch(`${API.URL}/api/spaceid/quote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label, chainId, durationYears })
      });
      
      if (!response.ok) {
        // Fallback to estimated pricing if backend unavailable
        return this.estimateFee(label, chainId, durationYears);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.warn('Fee quote from backend failed, using estimate:', error);
      return this.estimateFee(label, chainId, durationYears);
    }
  },

  /**
   * Estimate registration fee based on label length
   * Pricing varies by TLD and label length
   * @param {string} label - Domain label
   * @param {number} chainId - Chain ID
   * @param {number} durationYears - Duration in years
   * @returns {{fee: string, feeFormatted: string, symbol: string, feeUsd?: number}}
   */
  estimateFee(label, chainId, durationYears = 1) {
    // Approximate pricing (actual prices from SPACE ID contracts)
    const basePricing = {
      56: { // BNB
        3: 0.23,    // 3 char: ~$50
        4: 0.045,   // 4 char: ~$10
        5: 0.007,   // 5+ char: ~$1.5
        symbol: 'BNB',
        usdRate: 220 // Approximate BNB/USD
      },
      42161: { // ARB
        3: 0.05,    // 3 char
        4: 0.01,    // 4 char
        5: 0.002,   // 5+ char
        symbol: 'ETH',
        usdRate: 2000 // Approximate ETH/USD
      },
      1: { // ETH
        3: 0.05,
        4: 0.01,
        5: 0.002,
        symbol: 'ETH',
        usdRate: 2000
      }
    };
    
    const pricing = basePricing[chainId] || basePricing[56];
    let baseFee;
    
    if (label.length === 3) {
      baseFee = pricing[3];
    } else if (label.length === 4) {
      baseFee = pricing[4];
    } else {
      baseFee = pricing[5];
    }
    
    const totalFee = baseFee * durationYears;
    const feeUsd = totalFee * pricing.usdRate;
    
    return {
      fee: totalFee.toString(),
      feeFormatted: totalFee.toFixed(4),
      symbol: pricing.symbol,
      feeUsd,
      estimated: true
    };
  },

  /**
   * Register a domain name
   * Note: Actual registration requires wallet transaction via @web3-name-sdk/register
   * This prepares the transaction parameters
   * @param {Object} params - Registration parameters
   * @param {string} params.label - Domain label
   * @param {number} params.chainId - Chain ID
   * @param {string} params.ownerAddress - Address to own the domain
   * @param {boolean} params.setPrimaryName - Whether to set as primary name
   * @param {number} params.durationYears - Registration duration
   * @returns {Promise<{txHash: string, success: boolean}>}
   */
  async registerDomain({ label, chainId, ownerAddress, setPrimaryName = true, durationYears = 1 }) {
    try {
      // This would integrate with @web3-name-sdk/register
      // For now, we'll call our backend which handles the registration flow
      const response = await fetch(`${API.URL}/api/spaceid/register`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        credentials: 'include',
        body: JSON.stringify({
          label,
          chainId,
          ownerAddress,
          setPrimaryName,
          durationYears,
          referrer: HEIR_REFERRER_DOMAIN
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Registration failed');
      }
      
      const data = await response.json();
      return {
        txHash: data.txHash,
        success: true,
        domain: `${label}.${this.getTldFromChainId(chainId)}`
      };
    } catch (error) {
      console.error('Domain registration error:', error);
      throw error;
    }
  },

  /**
   * Verify that a domain registration was successful
   * @param {string} domain - Full domain name
   * @param {string} expectedOwner - Expected owner address
   * @returns {Promise<boolean>}
   */
  async verifyRegistration(domain, expectedOwner) {
    try {
      // Wait a bit for blockchain confirmation
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      const result = await this.resolveDomain(domain);
      
      if (result.code === 0 && result.address) {
        // Compare addresses (case-insensitive)
        return result.address.toLowerCase() === expectedOwner.toLowerCase();
      }
      
      return false;
    } catch (error) {
      console.error('Verification error:', error);
      return false;
    }
  },

  /**
   * Attach a SPACE ID domain to a trust contract
   * @param {string} contractAddress - Trust contract address
   * @param {Object} domainData - Domain registration data
   * @returns {Promise<{success: boolean}>}
   */
  async attachDomainToTrust(contractAddress, domainData) {
    try {
      const response = await fetch(`${API.URL}/api/trusts/${contractAddress}/namespace`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        credentials: 'include',
        body: JSON.stringify(domainData)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to attach domain');
      }
      
      return await response.json();
    } catch (error) {
      console.error('Attach domain error:', error);
      throw error;
    }
  },

  /**
   * Get namespace data for a trust contract
   * @param {string} contractAddress - Trust contract address
   * @returns {Promise<{domain?: string, tld?: string, chainId?: number}>}
   */
  async getTrustNamespace(contractAddress) {
    try {
      const response = await fetch(`${API.URL}/api/trusts/${contractAddress}/namespace`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        credentials: 'include'
      });
      
      if (!response.ok) {
        if (response.status === 404) {
          return null; // No namespace attached
        }
        throw new Error('Failed to get namespace');
      }
      
      return await response.json();
    } catch (error) {
      console.error('Get namespace error:', error);
      return null;
    }
  },

  /**
   * Get TLD from chain ID
   * @param {number} chainId
   * @returns {string}
   */
  getTldFromChainId(chainId) {
    const mapping = { 56: 'bnb', 42161: 'arb', 1: 'eth' };
    return mapping[chainId] || 'bnb';
  },

  /**
   * Get chain configuration from TLD
   * @param {string} tld
   * @returns {Object}
   */
  getChainFromTld(tld) {
    return SPACE_ID_CHAINS[tld] || SPACE_ID_CHAINS.bnb;
  },

  /**
   * Build SPACE ID app URL for domain management
   * @param {string} domain - Full domain name
   * @returns {string}
   */
  getManageUrl(domain) {
    return `https://space.id/name/${domain}`;
  },

  /**
   * Build referral program URL
   * @returns {string}
   */
  getReferralUrl() {
    return 'https://space.id/referral';
  }
};

export default SpaceIdService;
