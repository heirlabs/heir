/**
 * OpenSign E-Signature Service
 * Handles document signature flow via OpenSign API
 */
import { API } from '../config';
import { CsrfService } from './csrf';

const OPENSIGN_API_URL = import.meta.env.VITE_OPENSIGN_API_URL || 'https://api.opensignlabs.com';

export const OpenSignService = {
  /**
   * Create a new document for signing
   * @param {string} documentId - Internal document ID
   * @param {Array} signers - Array of signer objects [{email, name, role}]
   * @returns {Promise<{opensignId: string, signatureUrl: string}>}
   */
  async createSignatureRequest(documentId, signers) {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/legal/sign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders
        },
        credentials: 'include',
        body: JSON.stringify({ documentId, signers })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create signature request');
      }

      return await response.json();
    } catch (error) {
      console.error('OpenSign createSignatureRequest error:', error);
      throw error;
    }
  },

  /**
   * Get signature status for a document
   * @param {string} documentId - Internal document ID
   * @returns {Promise<{status: string, signedAt?: Date, signers: Array}>}
   */
  async getSignatureStatus(documentId) {
    try {
      const response = await fetch(`${API.URL}/api/legal/status/${documentId}`, {
        credentials: 'include'
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to get signature status');
      }

      return await response.json();
    } catch (error) {
      console.error('OpenSign getSignatureStatus error:', error);
      throw error;
    }
  },

  /**
   * Download signed document
   * @param {string} documentId - Internal document ID
   * @returns {Promise<Blob>}
   */
  async downloadSignedDocument(documentId) {
    try {
      const response = await fetch(`${API.URL}/api/legal/download/${documentId}`, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to download signed document');
      }

      return await response.blob();
    } catch (error) {
      console.error('OpenSign downloadSignedDocument error:', error);
      throw error;
    }
  },

  /**
   * Cancel a pending signature request
   * @param {string} documentId - Internal document ID
   * @returns {Promise<{success: boolean}>}
   */
  async cancelSignatureRequest(documentId) {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/legal/cancel/${documentId}`, {
        method: 'POST',
        headers: csrfHeaders,
        credentials: 'include'
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to cancel signature request');
      }

      return await response.json();
    } catch (error) {
      console.error('OpenSign cancelSignatureRequest error:', error);
      throw error;
    }
  },

  /**
   * Resend signature request to a signer
   * @param {string} documentId - Internal document ID
   * @param {string} signerEmail - Email of signer to remind
   * @returns {Promise<{success: boolean}>}
   */
  async resendSignatureRequest(documentId, signerEmail) {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/legal/resend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders
        },
        credentials: 'include',
        body: JSON.stringify({ documentId, signerEmail })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to resend signature request');
      }

      return await response.json();
    } catch (error) {
      console.error('OpenSign resendSignatureRequest error:', error);
      throw error;
    }
  }
};

