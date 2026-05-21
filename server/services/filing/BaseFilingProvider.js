/**
 * BaseFilingProvider
 * 
 * Abstract base class for filing providers (CorpNet, FileForms, Simplifile, etc.)
 * Implements the adapter pattern for government filing integrations.
 * 
 * Following LegalZoom's pattern: provider-agnostic interface with vendor-specific implementations.
 */

import { createLogger } from '../../utils/logger.js';

class BaseFilingProvider {
  constructor(providerId) {
    this.providerId = providerId;
    this.logger = createLogger(`FilingProvider:${providerId}`);
  }

  /**
   * Get provider metadata
   */
  getProviderInfo() {
    return {
      id: this.providerId,
      name: this.getDisplayName(),
      supportedCategories: this.getSupportedCategories(),
      supportedStates: this.getSupportedStates()
    };
  }

  /**
   * Display name for UI
   * @returns {string}
   */
  getDisplayName() {
    throw new Error('getDisplayName must be implemented by subclass');
  }

  /**
   * Which filing categories this provider supports
   * @returns {string[]}
   */
  getSupportedCategories() {
    throw new Error('getSupportedCategories must be implemented by subclass');
  }

  /**
   * Which US states this provider supports
   * @returns {string[]} Array of state codes (e.g., ['CA', 'TX', 'DE'])
   */
  getSupportedStates() {
    throw new Error('getSupportedStates must be implemented by subclass');
  }

  /**
   * Check if provider supports a specific filing
   * @param {string} category - Filing category
   * @param {string} state - State code
   * @returns {boolean}
   */
  supportsFilings(category, state) {
    return (
      this.getSupportedCategories().includes(category) &&
      this.getSupportedStates().includes(state)
    );
  }

  /**
   * Validate filing data before submission
   * @param {Object} filing - The Filing document
   * @returns {Promise<{valid: boolean, errors: Array}>}
   */
  async validateFiling(filing) {
    throw new Error('validateFiling must be implemented by subclass');
  }

  /**
   * Submit a filing to the government/provider
   * @param {Object} filing - The Filing document
   * @returns {Promise<{success: boolean, orderId?: string, error?: string}>}
   */
  async submitFiling(filing) {
    throw new Error('submitFiling must be implemented by subclass');
  }

  /**
   * Check the status of a submitted filing
   * @param {Object} filing - The Filing document
   * @returns {Promise<{status: string, message?: string, metadata?: Object}>}
   */
  async checkStatus(filing) {
    throw new Error('checkStatus must be implemented by subclass');
  }

  /**
   * Cancel a pending filing
   * @param {Object} filing - The Filing document
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async cancelFiling(filing) {
    throw new Error('cancelFiling must be implemented by subclass');
  }

  /**
   * Get fee estimate for a filing
   * @param {Object} params - Filing parameters
   * @returns {Promise<{stateFee: number, serviceFee: number, expediteFee?: number}>}
   */
  async estimateFees(params) {
    throw new Error('estimateFees must be implemented by subclass');
  }

  /**
   * Get state-specific requirements
   * @param {string} category - Filing category
   * @param {string} state - State code
   * @returns {Promise<Object>}
   */
  async getStateRequirements(category, state) {
    throw new Error('getStateRequirements must be implemented by subclass');
  }

  /**
   * Handle incoming webhook from provider
   * @param {Object} payload - Webhook payload
   * @param {Object} headers - Request headers
   * @returns {Promise<{filingId: string, status: string, metadata: Object}>}
   */
  async handleWebhook(payload, headers) {
    this.logger.warn('handleWebhook not implemented for this provider');
    return null;
  }

  /**
   * Verify webhook signature
   * @param {Object} payload - Webhook payload
   * @param {string} signature - Signature from headers
   * @returns {boolean}
   */
  verifyWebhookSignature(payload, signature) {
    this.logger.warn('verifyWebhookSignature not implemented for this provider');
    return false;
  }

  /**
   * Normalize provider-specific data to standard format
   * @param {Object} data - Provider data
   * @returns {Object}
   */
  normalizeData(data) {
    return data;
  }

  /**
   * Transform standard format to provider-specific format
   * @param {Object} data - Standard format data
   * @returns {Object}
   */
  denormalizeData(data) {
    return data;
  }

  /**
   * Make authenticated API request to provider
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  async apiRequest({ method, endpoint, body, headers = {} }) {
    throw new Error('apiRequest must be implemented by subclass');
  }
}

export default BaseFilingProvider;
