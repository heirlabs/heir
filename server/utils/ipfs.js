/**
 * IPFS Upload Utility
 * Handles uploading files to IPFS via Pinata using secure direct API
 * Replaced vulnerable @pinata/sdk dependency with secure implementation
 */
import { SecurePinataClient } from './pinataClient.js';
import { createLogger } from './logger.js';

const logger = createLogger('IPFS');

let pinata = null;

/**
 * Initialize secure Pinata client
 */
function initPinata() {
  if (pinata) return pinata;
  
  const apiKey = process.env.PINATA_API_KEY;
  const secretKey = process.env.PINATA_SECRET_API_KEY;
  
  if (!apiKey || !secretKey) {
    logger.warn('Pinata credentials not configured - IPFS uploads will be disabled');
    return null;
  }
  
  try {
    pinata = new SecurePinataClient(apiKey, secretKey);
    logger.info('Secure Pinata client initialized');
    return pinata;
  } catch (error) {
    logger.error('Failed to initialize secure Pinata client', { error: error.message });
    return null;
  }
}

/**
 * Upload a PDF buffer to IPFS via Pinata
 * @param {Buffer} pdfBuffer - PDF file buffer
 * @param {string} fileName - Name for the file
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<string>} IPFS hash (CID)
 */
export async function uploadPDFToIPFS(pdfBuffer, fileName = 'document.pdf', metadata = {}) {
  const client = initPinata();
  
  if (!client) {
    throw new Error('IPFS upload not available - Pinata credentials not configured');
  }
  
  try {
    logger.info('Uploading PDF to IPFS', { fileName, size: pdfBuffer.length });
    
    // Add metadata
    const options = {
      pinataMetadata: {
        name: fileName,
        keyvalues: {
          type: 'legal-document',
          generatedAt: new Date().toISOString(),
          ...metadata
        }
      },
      pinataOptions: {
        cidVersion: 0
      }
    };
    
    // Use buffer directly with secure client
    const result = await client.pinFileToIPFS(pdfBuffer, options);
    
    logger.info('PDF uploaded to IPFS successfully', {
      fileName,
      ipfsHash: result.IpfsHash,
      size: result.PinSize
    });
    
    // Return IPFS URL
    return {
      ipfsHash: result.IpfsHash,
      url: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`,
      ipfsUrl: `ipfs://${result.IpfsHash}`
    };
  } catch (error) {
    logger.error('Failed to upload PDF to IPFS', {
      fileName,
      error: error.message
    });
    throw new Error(`IPFS upload failed: ${error.message}`);
  }
}

/**
 * Upload any file buffer to IPFS via Pinata
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} fileName - Name for the file
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<{ipfsHash: string, url: string, ipfsUrl: string}>}
 */
export async function uploadFileToIPFS(fileBuffer, fileName = 'file', metadata = {}) {
  const client = initPinata();

  if (!client) {
    throw new Error('IPFS upload not available - Pinata credentials not configured');
  }

  try {
    logger.info('Uploading file to IPFS', { fileName, size: fileBuffer.length });

    const options = {
      pinataMetadata: {
        name: fileName,
        keyvalues: {
          type: 'myheir-media',
          uploadedAt: new Date().toISOString(),
          ...metadata,
        },
      },
      pinataOptions: {
        cidVersion: 0,
      },
    };

    // Use buffer directly with secure client
    const result = await client.pinFileToIPFS(fileBuffer, options);

    logger.info('File uploaded to IPFS successfully', {
      fileName,
      ipfsHash: result.IpfsHash,
      size: result.PinSize,
    });

    return {
      ipfsHash: result.IpfsHash,
      url: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`,
      ipfsUrl: `ipfs://${result.IpfsHash}`,
    };
  } catch (error) {
    logger.error('Failed to upload file to IPFS', {
      fileName,
      error: error.message,
    });
    throw new Error(`IPFS upload failed: ${error.message}`);
  }
}

/**
 * Check if IPFS is configured
 */
export function isIPFSConfigured() {
  return !!(process.env.PINATA_API_KEY && process.env.PINATA_SECRET_API_KEY);
}

/**
 * Build a public IPFS gateway URL from a CID. Accepts hashes with or without
 * the `ipfs://` prefix and gateways with or without a trailing `/ipfs` segment.
 * @param {string} hash - IPFS CID
 * @param {string} [gateway] - Gateway base URL
 * @returns {string}
 */
export function buildPublicIpfsUrl(hash, gateway = 'https://gateway.pinata.cloud') {
  if (!hash) {
    throw new Error('IPFS hash is required');
  }
  const cleanHash = String(hash).replace(/^ipfs:\/\//, '');
  const baseGateway = gateway.endsWith('/ipfs') ? gateway : `${gateway}/ipfs`;
  return `${baseGateway}/${cleanHash}`;
}

/**
 * Return a configured SecurePinataClient using env credentials. Returns null
 * when credentials are missing so callers can guard with `if (!pinata)` rather
 * than relying on a throw.
 * @returns {SecurePinataClient|null}
 */
export function createPinataClient() {
  return initPinata();
}

export default {
  uploadPDFToIPFS,
  uploadFileToIPFS,
  isIPFSConfigured,
  buildPublicIpfsUrl,
  createPinataClient
};

