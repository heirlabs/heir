/**
 * Filings Service
 * 
 * Frontend service for government filing operations.
 * Communicates with the /api/filings backend routes.
 */

import { API } from '../config';

const FILINGS_API = API.FILINGS;

export const FilingsService = {
  /**
   * Create a new filing
   */
  async createFiling({ category, filingType, jurisdiction, data, documents, options, linkedEntities }) {
    const response = await fetch(FILINGS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        category,
        filingType,
        jurisdiction,
        data,
        documents,
        options,
        linkedEntities
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create filing');
    }

    return response.json();
  },

  /**
   * Get user's filings with optional filters
   */
  async getFilings(filters = {}) {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.category) params.append('category', filters.category);
    if (filters.state) params.append('state', filters.state);
    if (filters.limit) params.append('limit', filters.limit);

    const response = await fetch(`${FILINGS_API}?${params}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch filings');
    }

    return response.json();
  },

  /**
   * Get filing statistics
   */
  async getStats() {
    const response = await fetch(`${FILINGS_API}/stats`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch stats');
    }

    return response.json();
  },

  /**
   * Get a specific filing by ID
   */
  async getFiling(filingId) {
    const response = await fetch(`${FILINGS_API}/${filingId}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Filing not found');
    }

    return response.json();
  },

  /**
   * Update filing data
   */
  async updateFiling(filingId, data) {
    const response = await fetch(`${FILINGS_API}/${filingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ data })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update filing');
    }

    return response.json();
  },

  /**
   * Cancel a filing
   */
  async cancelFiling(filingId) {
    const response = await fetch(`${FILINGS_API}/${filingId}`, {
      method: 'DELETE',
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to cancel filing');
    }

    return response.json();
  },

  /**
   * Validate filing
   */
  async validateFiling(filingId) {
    const response = await fetch(`${FILINGS_API}/${filingId}/validate`, {
      method: 'POST',
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Validation failed');
    }

    return response.json();
  },

  /**
   * Queue filing for submission
   */
  async queueFiling(filingId) {
    const response = await fetch(`${FILINGS_API}/${filingId}/queue`, {
      method: 'POST',
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to queue filing');
    }

    return response.json();
  },

  /**
   * Check filing status
   */
  async checkStatus(filingId) {
    const response = await fetch(`${FILINGS_API}/${filingId}/status`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to check status');
    }

    return response.json();
  },

  /**
   * Get filing event history
   */
  async getEvents(filingId) {
    const response = await fetch(`${FILINGS_API}/${filingId}/events`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get events');
    }

    return response.json();
  },

  /**
   * Validate data without creating a filing
   */
  async validateData({ category, filingType, state, data }) {
    const response = await fetch(`${FILINGS_API}/validate-data`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ category, filingType, state, data })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Validation failed');
    }

    return response.json();
  },

  /**
   * Estimate fees for a filing
   */
  async estimateFees({ category, filingType, state, expedited, pageCount }) {
    const response = await fetch(`${FILINGS_API}/estimate-fees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ category, filingType, state, expedited, pageCount })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to estimate fees');
    }

    return response.json();
  },

  /**
   * Get state-specific requirements
   */
  async getStateRequirements(category, state) {
    const response = await fetch(`${FILINGS_API}/requirements/${category}/${state}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get requirements');
    }

    return response.json();
  },

  /**
   * Get required fields for a filing type
   */
  async getRequiredFields(category, filingType, state) {
    const response = await fetch(`${FILINGS_API}/required-fields/${category}/${filingType}/${state}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get required fields');
    }

    return response.json();
  },

  /**
   * Get state rules
   */
  async getStateRules(state) {
    const response = await fetch(`${FILINGS_API}/state-rules/${state}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get state rules');
    }

    return response.json();
  },

  /**
   * Get supported states
   */
  async getSupportedStates() {
    const response = await fetch(`${FILINGS_API}/supported-states`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get supported states');
    }

    return response.json();
  },

  /**
   * Get filing categories
   */
  async getCategories() {
    const response = await fetch(`${FILINGS_API}/categories`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get categories');
    }

    return response.json();
  }
};

export default FilingsService;
