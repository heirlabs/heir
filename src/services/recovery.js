/**
 * Recovery Service
 *
 * Frontend service for asset recovery operations.
 * Communicates with the /api/recovery backend routes.
 */

import { API } from '../config';

const RECOVERY_API = API.RECOVERY;

export const RecoveryService = {
  // =============================================================================
  // Reference Data
  // =============================================================================

  /**
   * Get supported asset types and categories
   */
  async getAssetTypes() {
    const response = await fetch(`${RECOVERY_API}/asset-types`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch asset types');
    }

    return response.json();
  },

  /**
   * Get supported states for unclaimed property search
   */
  async getSupportedStates() {
    const response = await fetch(`${RECOVERY_API}/supported-states`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch supported states');
    }

    return response.json();
  },

  /**
   * Get credit packages and pricing
   */
  async getCreditPackages() {
    const response = await fetch(`${RECOVERY_API}/credit-packages`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch credit packages');
    }

    return response.json();
  },

  /**
   * Get recovery statistics for the current user
   */
  async getStats() {
    const response = await fetch(`${RECOVERY_API}/stats`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch stats');
    }

    return response.json();
  },

  // =============================================================================
  // Credits
  // =============================================================================

  /**
   * Get current user's credit balance
   */
  async getCredits() {
    const response = await fetch(`${RECOVERY_API}/credits`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch credits');
    }

    return response.json();
  },

  /**
   * Purchase credits
   */
  async purchaseCredits(packageId) {
    const response = await fetch(`${RECOVERY_API}/credits/purchase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ packageId })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to purchase credits');
    }

    return response.json();
  },

  /**
   * Get credit transaction history
   */
  async getCreditTransactions(limit = 50, offset = 0) {
    const params = new URLSearchParams({ limit, offset });
    const response = await fetch(`${RECOVERY_API}/credits/transactions?${params}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch transactions');
    }

    return response.json();
  },

  // =============================================================================
  // Cases
  // =============================================================================

  /**
   * Create a new recovery case
   */
  async createCase({ deceased, relationship, relationshipDetails, jurisdiction, estate }) {
    const response = await fetch(`${RECOVERY_API}/cases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        deceased,
        relationship,
        relationshipDetails,
        jurisdiction,
        estate
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create case');
    }

    return response.json();
  },

  /**
   * Get user's recovery cases
   */
  async getCases(filters = {}) {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.includeArchived) params.append('includeArchived', 'true');

    const response = await fetch(`${RECOVERY_API}/cases?${params}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch cases');
    }

    return response.json();
  },

  /**
   * Get a specific case by ID
   */
  async getCase(caseId) {
    const response = await fetch(`${RECOVERY_API}/cases/${caseId}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Case not found');
    }

    return response.json();
  },

  /**
   * Update a recovery case
   */
  async updateCase(caseId, data) {
    const response = await fetch(`${RECOVERY_API}/cases/${caseId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update case');
    }

    return response.json();
  },

  /**
   * Archive a recovery case
   */
  async archiveCase(caseId) {
    const response = await fetch(`${RECOVERY_API}/cases/${caseId}`, {
      method: 'DELETE',
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to archive case');
    }

    return response.json();
  },

  /**
   * Add a collaborator to a case
   */
  async addCollaborator(caseId, email, role = 'viewer', permissions = {}) {
    const response = await fetch(`${RECOVERY_API}/cases/${caseId}/collaborators`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, role, permissions })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to add collaborator');
    }

    return response.json();
  },

  /**
   * Remove a collaborator from a case
   */
  async removeCollaborator(caseId, email) {
    const response = await fetch(`${RECOVERY_API}/cases/${caseId}/collaborators/${encodeURIComponent(email)}`, {
      method: 'DELETE',
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to remove collaborator');
    }

    return response.json();
  },

  // =============================================================================
  // Claims
  // =============================================================================

  /**
   * Create a new claim
   */
  async createClaim({ caseId, assetType, institution, crypto, value, discoverySource, notes, priority }) {
    const response = await fetch(`${RECOVERY_API}/claims`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        caseId,
        assetType,
        institution,
        crypto,
        value,
        discoverySource,
        notes,
        priority
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create claim');
    }

    return response.json();
  },

  /**
   * Get claims (optionally filtered by case)
   */
  async getClaims(filters = {}) {
    const params = new URLSearchParams();
    if (filters.caseId) params.append('caseId', filters.caseId);
    if (filters.status) params.append('status', filters.status);
    if (filters.assetCategory) params.append('assetCategory', filters.assetCategory);

    const response = await fetch(`${RECOVERY_API}/claims?${params}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch claims');
    }

    return response.json();
  },

  /**
   * Get a specific claim by ID
   */
  async getClaim(claimId) {
    const response = await fetch(`${RECOVERY_API}/claims/${claimId}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Claim not found');
    }

    return response.json();
  },

  /**
   * Update a claim
   */
  async updateClaim(claimId, data) {
    const response = await fetch(`${RECOVERY_API}/claims/${claimId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update claim');
    }

    return response.json();
  },

  /**
   * Get claim timeline/events
   */
  async getClaimTimeline(claimId) {
    const response = await fetch(`${RECOVERY_API}/claims/${claimId}/timeline`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch timeline');
    }

    return response.json();
  },

  // =============================================================================
  // Search
  // =============================================================================

  /**
   * Search for unclaimed property
   */
  async searchUnclaimedProperty({ caseId, firstName, lastName, middleName, state, searchAllStates }) {
    const response = await fetch(`${RECOVERY_API}/search/unclaimed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        caseId,
        firstName,
        lastName,
        middleName,
        state,
        searchAllStates
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Search failed');
    }

    return response.json();
  },

  /**
   * Scan for cryptocurrency wallets
   */
  async scanCrypto({ caseId, walletAddresses, chains, email }) {
    const response = await fetch(`${RECOVERY_API}/search/crypto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        caseId,
        walletAddresses,
        chains,
        email
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Crypto scan failed');
    }

    return response.json();
  },

  /**
   * Get search history
   */
  async getSearches(filters = {}) {
    const params = new URLSearchParams();
    if (filters.caseId) params.append('caseId', filters.caseId);
    if (filters.limit) params.append('limit', filters.limit);

    const response = await fetch(`${RECOVERY_API}/searches?${params}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch searches');
    }

    return response.json();
  },

  /**
   * Get a specific search with results
   */
  async getSearch(searchId) {
    const response = await fetch(`${RECOVERY_API}/searches/${searchId}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Search not found');
    }

    return response.json();
  },

  // =============================================================================
  // Notifications
  // =============================================================================

  /**
   * Send notification to institution
   */
  async sendNotification({ claimId, method, recipient, templateId }) {
    const response = await fetch(`${RECOVERY_API}/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        claimId,
        method,
        recipient,
        templateId
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to send notification');
    }

    return response.json();
  },

  // =============================================================================
  // Documents
  // =============================================================================

  /**
   * Generate a claim document
   */
  async generateDocument({ caseId, claimId, documentType, templateId }) {
    const response = await fetch(`${RECOVERY_API}/documents/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        caseId,
        claimId,
        documentType,
        templateId
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate document');
    }

    return response.json();
  },

  /**
   * Upload a document to a case
   */
  async uploadDocument({ caseId, name, type, url, mimeType, size }) {
    const response = await fetch(`${RECOVERY_API}/documents/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        caseId,
        name,
        type,
        url,
        mimeType,
        size
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to upload document');
    }

    return response.json();
  },

  /**
   * Analyze document with AI
   */
  async analyzeDocument({ caseId, documentId, documentUrl }) {
    const response = await fetch(`${RECOVERY_API}/documents/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        caseId,
        documentId,
        documentUrl
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to analyze document');
    }

    return response.json();
  },

  // =============================================================================
  // AI Assistant
  // =============================================================================

  /**
   * Chat with AI recovery assistant
   */
  async chat({ caseId, message, conversationHistory }) {
    const response = await fetch(`${RECOVERY_API}/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        caseId,
        message,
        conversationHistory
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Chat failed');
    }

    return response.json();
  },

  /**
   * Get AI-powered next step suggestions
   */
  async getSuggestions(caseId) {
    const params = new URLSearchParams();
    if (caseId) params.append('caseId', caseId);

    const response = await fetch(`${RECOVERY_API}/assistant/suggestions?${params}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get suggestions');
    }

    return response.json();
  }
};

export default RecoveryService;
