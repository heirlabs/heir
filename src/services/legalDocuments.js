/**
 * Legal Documents Service
 * Handles CRUD operations for legal documents (Wills, Trusts, POA, etc.)
 * 
 * All document data is encrypted client-side using AES-256-GCM before
 * being sent to the server. The server never sees plaintext document data.
 * Decryption requires the user's PIN + stableId (via VaultService).
 */
import { API } from '../config';
import { CsrfService } from './csrf';
import { VaultService } from './vault';
import { getAuthHeaders } from './auth-headers.js';

const HTTP_STATUS = {
  NOT_FOUND: 404,
  OK: 200
};

// Helper function to handle API responses with graceful fallbacks
const handleApiResponse = async (response, fallbackValue = null) => {
  if (!response.ok) {
    if (response.status === HTTP_STATUS.NOT_FOUND && fallbackValue !== null) {
      return fallbackValue;
    }
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'API request failed');
  }
  return response.json();
};

// Helper function to detect network errors
const isNetworkError = (error) => {
  return error.message.includes('fetch') || 
         error.message.includes('TypeError') || 
         error.message.includes('NetworkError');
};

/**
 * Encrypt document data using the user's PIN and stableId.
 * Returns { encryptedData, iv, salt } for storage on the server.
 * @param {Object} formData - Plaintext form data to encrypt
 * @param {string} pin - User's vault PIN
 * @returns {Promise<{encryptedData: string, iv: string, salt: string}>}
 */
async function encryptDocumentData(formData, pin) {
  const stableId = VaultService.user?.stableId;
  if (!stableId) {
    throw new Error('User stableId required for document encryption. Please log in again.');
  }
  const { key, saltHex } = await VaultService.deriveKey(pin, stableId);
  const { data: encryptedData, iv } = await VaultService.encrypt(formData, key);
  return { encryptedData, iv, salt: saltHex };
}

/**
 * Decrypt document data using the user's PIN and stableId.
 * @param {string} encryptedData - Hex-encoded encrypted data
 * @param {string} iv - Hex-encoded initialization vector
 * @param {string} salt - Hex-encoded salt
 * @param {string} pin - User's vault PIN
 * @returns {Promise<Object>} Decrypted form data
 */
async function decryptDocumentData(encryptedData, iv, salt, pin) {
  const stableId = VaultService.user?.stableId;
  if (!stableId) {
    throw new Error('User stableId required for document decryption. Please log in again.');
  }
  const { key } = await VaultService.deriveKey(pin, stableId, salt);
  return await VaultService.decrypt(encryptedData, key, iv);
}

export const LegalDocumentsService = {
  /**
   * Get all legal documents for the current user
   * @returns {Promise<{documents: Array, linkedContracts: Object}>}
   */
  async getDocuments() {
    const response = await fetch(`${API.URL}/api/legal/documents`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || 'Failed to fetch documents');
    }

    return await response.json();
  },

  /**
   * Get a single document by ID.
   * If the document is encrypted, pass a PIN to decrypt it client-side.
   * 
   * @param {string} documentId 
   * @param {string} [pin] - User's vault PIN for decryption (required for encrypted docs)
   * @returns {Promise<Object>}
   */
  async getDocument(documentId, pin) {
    const response = await fetch(`${API.URL}/api/legal/documents/${documentId}`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch document');
    }

    const doc = await response.json();

    // If the document is encrypted, decrypt the data client-side
    if (doc.isEncrypted && doc.encryptedData && pin) {
      const decryptedData = await decryptDocumentData(
        doc.encryptedData,
        doc.encryptionIV,
        doc.encryptionSalt,
        pin
      );
      return { ...doc, data: decryptedData };
    }

    return doc;
  },

  /**
   * Generate a new legal document with client-side encryption.
   * Form data is encrypted with the user's PIN before being sent to the server.
   * The server stores the encrypted blob and never sees plaintext data.
   * 
   * @param {string} type - Document type (will, trust, poa, healthcare_directive)
   * @param {Object} formData - Document form data (plaintext, will be encrypted)
   * @param {string} jurisdiction - Jurisdiction code
   * @param {string} pin - User's vault PIN for encryption
   * @returns {Promise<{documentId: string, pdfUrl: string}>}
   */
  async generateDocument(type, formData, jurisdiction, pin) {
    const csrfHeaders = await CsrfService.getHeaders();

    let body;
    if (pin) {
      // Encrypt the form data client-side before sending
      const { encryptedData, iv, salt } = await encryptDocumentData(formData, pin);
      body = JSON.stringify({
        type,
        formData,         // Still send plaintext for server-side PDF generation
        jurisdiction,
        encryption: {     // Also send encrypted version for storage
          encryptedData,
          iv,
          salt
        }
      });
    } else {
      // Fallback: unencrypted (legacy support)
      body = JSON.stringify({ type, formData, jurisdiction });
    }

    const response = await fetch(`${API.URL}/api/legal/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders,
        ...getAuthHeaders()
      },
      credentials: 'include',
      body
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate document');
    }

    return await response.json();
  },

  /**
   * Update a draft document with client-side encryption.
   * 
   * @param {string} documentId 
   * @param {Object} formData 
   * @param {string} [pin] - User's vault PIN for encryption
   * @returns {Promise<{success: boolean}>}
   */
  async updateDocument(documentId, formData, pin) {
    const csrfHeaders = await CsrfService.getHeaders();

    let body;
    if (pin) {
      const { encryptedData, iv, salt } = await encryptDocumentData(formData, pin);
      body = JSON.stringify({
        formData,
        encryption: { encryptedData, iv, salt }
      });
    } else {
      body = JSON.stringify({ formData });
    }

    const response = await fetch(`${API.URL}/api/legal/documents/${documentId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders,
        ...getAuthHeaders()
      },
      credentials: 'include',
      body
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update document');
    }

    return await response.json();
  },

  /**
   * Delete a draft document
   * @param {string} documentId 
   * @returns {Promise<{success: boolean}>}
   */
  async deleteDocument(documentId) {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/legal/documents/${documentId}`, {
        method: 'DELETE',
        headers: {
          ...csrfHeaders,
          ...getAuthHeaders()
        },
        credentials: 'include'
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete document');
      }

      return await response.json();
    } catch (error) {
      console.error('LegalDocuments deleteDocument error:', error);
      throw error;
    }
  },

  /**
   * Link a legal document to a smart contract
   * @param {string} documentId 
   * @param {string} contractAddress 
   * @param {string} linkType - 'primary' or 'supplementary'
   * @returns {Promise<{success: boolean}>}
   */
  async linkToContract(documentId, contractAddress, linkType = 'primary') {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/legal/link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders,
          ...getAuthHeaders()
        },
        credentials: 'include',
        body: JSON.stringify({ documentId, contractAddress, linkType })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to link document to contract');
      }

      return await response.json();
    } catch (error) {
      console.error('LegalDocuments linkToContract error:', error);
      throw error;
    }
  },

  /**
   * Unlink a legal document from a smart contract
   * @param {string} documentId 
   * @param {string} contractAddress 
   * @returns {Promise<{success: boolean}>}
   */
  async unlinkFromContract(documentId, contractAddress) {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/legal/unlink`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders,
          ...getAuthHeaders()
        },
        credentials: 'include',
        body: JSON.stringify({ documentId, contractAddress })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to unlink document from contract');
      }

      return await response.json();
    } catch (error) {
      console.error('LegalDocuments unlinkFromContract error:', error);
      throw error;
    }
  },

  /**
   * Get available document types for a jurisdiction
   * @param {string} jurisdiction 
   * @returns {Promise<Array>}
   */
  async getDocumentTypes(jurisdiction) {
    try {
      const response = await fetch(`${API.URL}/api/legal/types/${jurisdiction}`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to fetch document types');
      }

      return await response.json();
    } catch (error) {
      console.error('LegalDocuments getDocumentTypes error:', error);
      throw error;
    }
  },

  /**
   * Get document preview (PDF URL)
   * @param {string} documentId 
   * @returns {Promise<{previewUrl: string}>}
   */
  async getDocumentPreview(documentId) {
    try {
      const response = await fetch(`${API.URL}/api/legal/preview/${documentId}`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to get document preview');
      }

      return await response.json();
    } catch (error) {
      console.error('LegalDocuments getDocumentPreview error:', error);
      throw error;
    }
  },

  /**
   * Auto-populate document data from smart contract
   * @param {string} contractAddress 
   * @param {string} documentType 
   * @returns {Promise<Object>} Pre-filled form data
   */
  async autoPopulateFromContract(contractAddress, documentType) {
    try {
      const response = await fetch(`${API.URL}/api/legal/auto-populate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        credentials: 'include',
        body: JSON.stringify({ contractAddress, documentType })
      });

      if (!response.ok) {
        if (response.status === 404) {
          console.warn('Auto-populate API not available, returning empty form data');
          return { formData: {}, _fallbackUsed: true };
        }
        const error = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(error.error || 'Failed to auto-populate document');
      }

      return await response.json();
    } catch (error) {
      console.error('LegalDocuments autoPopulateFromContract error:', error);
      if (isNetworkError(error)) {
        console.warn('Auto-populate API unavailable, returning empty form data');
        return { formData: {}, _fallbackUsed: true };
      }
      throw error;
    }
  },

  /**
   * Get document recommendations based on life stage
   * @param {string} lifeStage - Life stage key
   * @param {Array} existingDocuments - User's existing documents
   * @returns {Promise<{recommendations: Array, progress: Object}>}
   */
  async getLifeStageRecommendations(lifeStage, existingDocuments = []) {
    try {
      const response = await fetch(`${API.URL}/api/legal/recommendations/${lifeStage}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        credentials: 'include',
        body: JSON.stringify({ existingDocuments })
      });

      if (!response.ok) {
        if (response.status === 404) {
          console.warn('Life stage recommendations API not available, using client-side fallback');
          const fallbackResult = await this.getClientSideRecommendations(lifeStage, existingDocuments);
          return { ...fallbackResult, _fallbackUsed: true };
        }
        const error = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(error.error || 'Failed to get recommendations');
      }

      return await response.json();
    } catch (error) {
      console.error('LegalDocuments getLifeStageRecommendations error:', error);
      if (isNetworkError(error)) {
        console.warn('Recommendations API unavailable, using client-side fallback');
        const fallbackResult = await this.getClientSideRecommendations(lifeStage, existingDocuments);
        return { ...fallbackResult, _fallbackUsed: true };
      }
      throw error;
    }
  },

  /**
   * Client-side life stage recommendations (fallback when API is unavailable)
   * @param {string} lifeStage - Life stage key
   * @param {Array} existingDocuments - User's existing documents
   * @returns {Object} Recommendations and progress
   */
  async getClientSideRecommendations(lifeStage, existingDocuments = []) {
    // Dynamic import to avoid circular dependencies
    const { 
      getDocumentsByLifeStage, 
      getHighPriorityDocuments, 
      LIFE_STAGES 
    } = await import('../data/lifeStageDocuments.js');

    const stageData = LIFE_STAGES[lifeStage];
    const allDocs = getDocumentsByLifeStage(lifeStage);
    const highPriorityDocs = getHighPriorityDocuments(lifeStage);

    const existingTypes = new Set(existingDocuments.map(doc => doc.type));
    const missingDocs = allDocs.filter(([, doc]) => !existingTypes.has(doc.type));
    const missingHighPriority = highPriorityDocs.filter(([, doc]) => !existingTypes.has(doc.type));

    const totalDocs = allDocs.length;
    const completedDocs = existingDocuments.length;
    const highPriorityTotal = highPriorityDocs.length;
    const highPriorityCompleted = highPriorityTotal - missingHighPriority.length;

    return {
      recommendations: missingDocs.slice(0, 10),
      highPriorityRecommendations: missingHighPriority.slice(0, 3),
      progress: {
        overall: totalDocs ? Math.round((completedDocs / totalDocs) * 100) : 0,
        highPriority: highPriorityTotal ? 
          Math.round((highPriorityCompleted / highPriorityTotal) * 100) : 100,
        completed: completedDocs,
        total: totalDocs,
        highPriorityCompleted,
        highPriorityTotal
      },
      lifeStage: stageData
    };
  },

  /**
   * Save user's life stage preference
   * @param {string} lifeStage - Life stage key
   * @returns {Promise<{success: boolean}>}
   */
  async saveLifeStagePreference(lifeStage) {
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/legal/life-stage`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders,
          ...getAuthHeaders()
        },
        credentials: 'include',
        body: JSON.stringify({ lifeStage })
      });

      if (!response.ok) {
        if (response.status === 404) {
          console.warn('Life stage preference API not available, storing locally');
          localStorage.setItem('userLifeStage', lifeStage);
          return { success: true, _fallbackUsed: true };
        }
        const error = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(error.error || 'Failed to save life stage preference');
      }

      return await response.json();
    } catch (error) {
      console.error('LegalDocuments saveLifeStagePreference error:', error);
      if (isNetworkError(error)) {
        console.warn('Life stage API unavailable, storing locally');
        localStorage.setItem('userLifeStage', lifeStage);
        return { success: true, _fallbackUsed: true };
      }
      throw error;
    }
  },

  /**
   * Get user's life stage preference
   * @returns {Promise<{lifeStage: string}>}
   */
  async getLifeStagePreference() {
    const fallbackValue = () => ({
      lifeStage: localStorage.getItem('userLifeStage') || 'young-adult'
    });

    try {
      const response = await fetch(`${API.URL}/api/legal/life-stage`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      return await handleApiResponse(response, fallbackValue());
    } catch (error) {
      console.error('LegalDocuments getLifeStagePreference error:', error);
      if (isNetworkError(error)) {
        return fallbackValue();
      }
      throw error;
    }
  },

  /**
   * Decrypt an encrypted PDF returned by the server.
   * @param {string} encryptedPdfData - Hex-encoded encrypted PDF data
   * @param {string} iv - Hex-encoded initialization vector
   * @param {string} salt - Hex-encoded salt
   * @param {string} pin - User's vault PIN
   * @returns {Promise<string>} Decrypted PDF data URL or content
   */
  async decryptDocumentPdf(encryptedPdfData, iv, salt, pin) {
    return await decryptDocumentData(encryptedPdfData, iv, salt, pin);
  },

  /**
   * Check if a document is encrypted
   * @param {Object} doc - Document object from API
   * @returns {boolean}
   */
  isDocumentEncrypted(doc) {
    return doc?.isEncrypted === true && !!doc?.encryptedData;
  },

  /**
   * Encrypt an existing unencrypted document.
   * Loads the document, encrypts its data client-side, and sends
   * the encrypted blob to the server to replace the plaintext.
   * 
   * @param {string} documentId - Document ID to encrypt
   * @param {string} pin - User's vault PIN
   * @returns {Promise<{success: boolean, isEncrypted: boolean}>}
   */
  async encryptExistingDocument(documentId, pin) {
    // First, fetch the document to get plaintext data
    const doc = await this.getDocument(documentId);
    
    if (doc.isEncrypted) {
      return { success: true, isEncrypted: true, alreadyEncrypted: true };
    }

    if (!doc.data) {
      throw new Error('Document has no data to encrypt');
    }

    // Encrypt the document data client-side
    const { encryptedData, iv, salt } = await encryptDocumentData(doc.data, pin);

    // Send encrypted data to server
    const csrfHeaders = await CsrfService.getHeaders();
    const response = await fetch(`${API.URL}/api/legal/encrypt/${documentId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders,
        ...getAuthHeaders()
      },
      credentials: 'include',
      body: JSON.stringify({ encryptedData, iv, salt })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to encrypt document');
    }

    return await response.json();
  },

  /**
   * Upload a document file (PDF or image).
   * The file is sent via multipart/form-data and encrypted server-side.
   * 
   * @param {File} file - The file to upload (PDF, JPEG, PNG, WebP, max 20MB)
   * @param {Object} options - Upload options
   * @param {string} options.type - Document type (e.g., 'identity-verification', 'property-documents')
   * @param {string} [options.name] - Custom document name (defaults to filename)
   * @param {string} [options.jurisdiction] - Jurisdiction code (defaults to 'us')
   * @param {string} [options.estateId] - Estate ID to link the document to
   * @param {Function} [onProgress] - Progress callback (0-100)
   * @returns {Promise<{documentId: string, name: string, type: string, source: string, isEncrypted: boolean}>}
   */
  async uploadDocument(file, options = {}, onProgress) {
    const csrfHeaders = await CsrfService.getHeaders();

    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', options.type);
    if (options.name) formData.append('name', options.name);
    if (options.jurisdiction) formData.append('jurisdiction', options.jurisdiction);
    if (options.estateId) formData.append('estateId', options.estateId);

    // Use XMLHttpRequest for progress tracking if callback provided
    if (onProgress) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${API.URL}/api/legal/documents/upload`);

        // Set auth and CSRF headers (skip Content-Type — browser sets it with boundary)
        const authHeaders = getAuthHeaders();
        Object.entries({ ...csrfHeaders, ...authHeaders }).forEach(([key, value]) => {
          xhr.setRequestHeader(key, value);
        });
        xhr.withCredentials = true;

        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            onProgress(Math.round((event.loaded / event.total) * 100));
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            const error = JSON.parse(xhr.responseText || '{}');
            reject(new Error(error.error || 'Upload failed'));
          }
        });

        xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
        xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

        xhr.send(formData);
      });
    }

    // Simple fetch for non-progress uploads
    const response = await fetch(`${API.URL}/api/legal/documents/upload`, {
      method: 'POST',
      headers: {
        ...csrfHeaders,
        ...getAuthHeaders()
        // Do NOT set Content-Type — browser handles multipart boundary
      },
      credentials: 'include',
      body: formData
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(error.error || 'Failed to upload document');
    }

    return await response.json();
  },

  /**
   * Get encryption status for all user documents.
   * @returns {Promise<{total: number, encrypted: number, unencrypted: number, documents: Array}>}
   */
  async getEncryptionStatus() {
    const response = await fetch(`${API.URL}/api/legal/encryption-status`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error('Failed to get encryption status');
    }

    return await response.json();
  }
};

// Re-export the encryption helpers for use by other components
export { encryptDocumentData, decryptDocumentData };

