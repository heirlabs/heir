/**
 * OpenSign E-Signature Service
 * Server-side integration with OpenSign API for document signing
 */
import crypto from 'crypto';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('OpenSignService');

// OpenSign API configuration
const OPENSIGN_API_URL = process.env.OPENSIGN_API_URL || 'https://app.opensignlabs.com/api';
const OPENSIGN_API_KEY = process.env.OPENSIGN_API_KEY;

/**
 * Create headers for OpenSign API requests
 */
function getHeaders() {
  if (!OPENSIGN_API_KEY) {
    throw new Error('OPENSIGN_API_KEY not configured');
  }
  
  return {
    'Content-Type': 'application/json',
    'x-api-token': OPENSIGN_API_KEY
  };
}

/**
 * Upload a document to OpenSign for signing
 * @param {Buffer|string} pdfContent - PDF content as buffer or base64 string
 * @param {string} documentName - Name of the document
 * @returns {Promise<{fileId: string}>}
 */
export async function uploadDocument(pdfContent, documentName) {
  logger.info('Uploading document to OpenSign', { documentName });
  
  try {
    // Convert buffer to base64 if needed
    const base64Content = Buffer.isBuffer(pdfContent) 
      ? pdfContent.toString('base64')
      : pdfContent;

    const response = await fetch(`${OPENSIGN_API_URL}/v1/files`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        name: documentName,
        base64File: base64Content,
        type: 'application/pdf'
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to upload document');
    }

    const data = await response.json();
    logger.info('Document uploaded successfully', { fileId: data.objectId });
    
    return { fileId: data.objectId };
  } catch (error) {
    logger.error('Failed to upload document to OpenSign', { error: error.message });
    throw error;
  }
}

/**
 * Create a signature request
 * @param {Object} options - Signature request options
 * @param {string} options.fileId - OpenSign file ID
 * @param {string} options.title - Document title
 * @param {Array} options.signers - Array of signers [{email, name, role}]
 * @param {string} options.webhookUrl - Webhook URL for status updates
 * @returns {Promise<{documentId: string, signLinks: Array}>}
 */
export async function createSignatureRequest(options) {
  const { fileId, title, signers, webhookUrl } = options;
  
  logger.info('Creating signature request', { fileId, signersCount: signers.length });
  
  try {
    // Create signers array with signature fields
    const signersPayload = signers.map((signer, index) => ({
      name: signer.name,
      email: signer.email,
      role: signer.role || 'signer',
      order: index + 1,
      widgets: [
        {
          type: 'signature',
          page: 1, // Default to last page for signature
          x: 100,
          y: 700 - (index * 100), // Stack signatures
          width: 200,
          height: 50
        },
        {
          type: 'date',
          page: 1,
          x: 310,
          y: 700 - (index * 100),
          width: 100,
          height: 30
        }
      ]
    }));

    const response = await fetch(`${OPENSIGN_API_URL}/v1/createtemplate`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        title,
        fileId,
        signers: signersPayload,
        sendInOrder: true,
        enableOTP: true,
        webhookUrl,
        autoReminder: true,
        reminderDays: 3
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create signature request');
    }

    const data = await response.json();
    
    logger.info('Signature request created', { documentId: data.objectId });
    
    return {
      documentId: data.objectId,
      signLinks: data.signers?.map(s => ({
        email: s.email,
        signLink: s.signUrl
      })) || []
    };
  } catch (error) {
    logger.error('Failed to create signature request', { error: error.message });
    throw error;
  }
}

/**
 * Send document for signature (create and send in one step)
 * @param {Object} options
 * @returns {Promise<{documentId: string}>}
 */
export async function sendForSignature(options) {
  const { fileId, title, signers, webhookUrl } = options;
  
  try {
    const result = await createSignatureRequest(options);
    
    // Send signature request emails
    const sendResponse = await fetch(`${OPENSIGN_API_URL}/v1/senddocument/${result.documentId}`, {
      method: 'POST',
      headers: getHeaders()
    });

    if (!sendResponse.ok) {
      logger.warn('Failed to send signature emails, document created but not sent');
    } else {
      logger.info('Signature request emails sent');
    }
    
    return result;
  } catch (error) {
    logger.error('Failed to send for signature', { error: error.message });
    throw error;
  }
}

/**
 * Get document status
 * @param {string} documentId - OpenSign document ID
 * @returns {Promise<{status: string, signers: Array}>}
 */
export async function getDocumentStatus(documentId) {
  logger.info('Getting document status', { documentId });
  
  try {
    const response = await fetch(`${OPENSIGN_API_URL}/v1/document/${documentId}`, {
      method: 'GET',
      headers: getHeaders()
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to get document status');
    }

    const data = await response.json();
    
    // Map OpenSign status to our status
    let status = 'pending_signature';
    if (data.isCompleted) {
      status = 'signed';
    } else if (data.isDeclined) {
      status = 'rejected';
    }
    
    return {
      status,
      completedAt: data.completedAt,
      signers: data.signers?.map(s => ({
        email: s.email,
        name: s.name,
        status: s.isSigned ? 'signed' : (s.isDeclined ? 'rejected' : 'pending'),
        signedAt: s.signedAt
      })) || []
    };
  } catch (error) {
    logger.error('Failed to get document status', { error: error.message });
    throw error;
  }
}

/**
 * Download signed document
 * @param {string} documentId - OpenSign document ID
 * @returns {Promise<Buffer>}
 */
export async function downloadSignedDocument(documentId) {
  logger.info('Downloading signed document', { documentId });
  
  try {
    const response = await fetch(`${OPENSIGN_API_URL}/v1/document/${documentId}/download`, {
      method: 'GET',
      headers: getHeaders()
    });

    if (!response.ok) {
      throw new Error('Failed to download signed document');
    }

    const buffer = await response.arrayBuffer();
    return Buffer.from(buffer);
  } catch (error) {
    logger.error('Failed to download signed document', { error: error.message });
    throw error;
  }
}

/**
 * Cancel a signature request
 * @param {string} documentId - OpenSign document ID
 * @returns {Promise<{success: boolean}>}
 */
export async function cancelSignatureRequest(documentId) {
  logger.info('Cancelling signature request', { documentId });
  
  try {
    const response = await fetch(`${OPENSIGN_API_URL}/v1/document/${documentId}/void`, {
      method: 'POST',
      headers: getHeaders()
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to cancel signature request');
    }

    logger.info('Signature request cancelled');
    return { success: true };
  } catch (error) {
    logger.error('Failed to cancel signature request', { error: error.message });
    throw error;
  }
}

/**
 * Resend signature request to a specific signer
 * @param {string} documentId - OpenSign document ID
 * @param {string} signerEmail - Email of signer to remind
 * @returns {Promise<{success: boolean}>}
 */
export async function resendToSigner(documentId, signerEmail) {
  logger.info('Resending to signer', { documentId, signerEmail });
  
  try {
    const response = await fetch(`${OPENSIGN_API_URL}/v1/document/${documentId}/remind`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email: signerEmail })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to resend reminder');
    }

    logger.info('Reminder sent successfully');
    return { success: true };
  } catch (error) {
    logger.error('Failed to resend to signer', { error: error.message });
    throw error;
  }
}

/**
 * Verify webhook signature (if OpenSign provides this)
 * @param {string} payload - Raw request body
 * @param {string} signature - Signature from headers
 * @returns {boolean}
 */
export function verifyWebhookSignature(payload, signature) {
  // OpenSign webhook verification logic
  // Implement based on OpenSign's webhook documentation
  const webhookSecret = process.env.OPENSIGN_WEBHOOK_SECRET;
  
  if (!webhookSecret) {
    if (process.env.NODE_ENV === 'production') {
      logger.error('OPENSIGN_WEBHOOK_SECRET not configured in production, rejecting webhook');
      return false;
    }
    logger.warn('OPENSIGN_WEBHOOK_SECRET not configured, skipping verification in development');
    return true;
  }
  
  // Simple verification - adjust based on OpenSign's actual implementation
  // Usually involves HMAC-SHA256
  try {
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(payload)
      .digest('hex');
    
    return signature === expectedSignature;
  } catch (error) {
    logger.error('Failed to verify webhook signature', { error: error.message });
    return false;
  }
}

export default {
  uploadDocument,
  createSignatureRequest,
  sendForSignature,
  getDocumentStatus,
  downloadSignedDocument,
  cancelSignatureRequest,
  resendToSigner,
  verifyWebhookSignature
};

