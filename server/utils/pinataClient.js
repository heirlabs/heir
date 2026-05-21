/**
 * Secure Pinata IPFS Client
 * Direct API implementation using secure axios@1.16.0
 * Replaces vulnerable @pinata/sdk dependency
 */
import axios from 'axios';
import FormData from 'form-data';
import { createLogger } from './logger.js';

const logger = createLogger('PinataClient');

/**
 * Secure Pinata client with direct API calls
 */
export class SecurePinataClient {
  constructor(apiKey, secretKey) {
    if (!apiKey || !secretKey) {
      throw new Error('Pinata API credentials are required');
    }

    this.apiKey = apiKey;
    this.secretKey = secretKey;
    this.baseURL = 'https://api.pinata.cloud';

    // Create axios instance with security configuration
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        pinata_api_key: this.apiKey,
        pinata_secret_api_key: this.secretKey
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      // Security: Disable redirects to prevent SSRF
      maxRedirects: 0
    });

    this.client.interceptors.request.use(
      (config) => {
        logger.debug('Pinata API request', {
          method: config.method,
          url: config.url,
          contentType: config.headers['Content-Type']
        });
        return config;
      },
      (error) => {
        logger.error('Pinata request failed', { error: error.message });
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
      (response) => {
        logger.debug('Pinata API response', {
          status: response.status,
          url: response.config.url
        });
        return response;
      },
      (error) => {
        logger.error('Pinata API error', {
          status: error.response?.status,
          message: error.response?.data?.message || error.message,
          url: error.config?.url
        });
        return Promise.reject(error);
      }
    );
  }

  async testAuthentication() {
    try {
      const response = await this.client.get('/data/testAuthentication');
      return response.data;
    } catch (error) {
      logger.error('Pinata authentication test failed', { error: error.message });
      throw new Error(`Pinata authentication failed: ${error.message}`);
    }
  }

  async pinFileToIPFS(fileData, options = {}) {
    try {
      const formData = new FormData();

      if (Buffer.isBuffer(fileData)) {
        formData.append('file', fileData, {
          filename: options.pinataMetadata?.name || 'file',
          contentType: this.getContentType(options.pinataMetadata?.name)
        });
      } else if (fileData.readable) {
        formData.append('file', fileData, {
          filename: options.pinataMetadata?.name || 'file',
          contentType: this.getContentType(options.pinataMetadata?.name)
        });
      } else {
        throw new Error('Invalid file data - must be Buffer or readable stream');
      }

      if (options.pinataMetadata) {
        formData.append('pinataMetadata', JSON.stringify({
          name: options.pinataMetadata.name,
          keyvalues: options.pinataMetadata.keyvalues || {}
        }));
      }

      if (options.pinataOptions) {
        formData.append('pinataOptions', JSON.stringify({
          cidVersion: options.pinataOptions.cidVersion || 0,
          wrapWithDirectory: options.pinataOptions.wrapWithDirectory || false
        }));
      }

      const response = await this.client.post('/pinning/pinFileToIPFS', formData, {
        headers: {
          ...formData.getHeaders(),
          pinata_api_key: this.apiKey,
          pinata_secret_api_key: this.secretKey
        },
        timeout: 60000
      });

      if (!response.data || !response.data.IpfsHash) {
        throw new Error('Invalid response from Pinata API');
      }

      logger.info('File pinned to IPFS successfully', {
        ipfsHash: response.data.IpfsHash,
        pinSize: response.data.PinSize,
        timestamp: response.data.Timestamp
      });

      return response.data;
    } catch (error) {
      logger.error('Failed to pin file to IPFS', {
        error: error.message,
        status: error.response?.status
      });

      if (error.response?.status === 401) {
        throw new Error('Pinata authentication failed - check API credentials');
      } else if (error.response?.status === 413) {
        throw new Error('File too large for Pinata upload');
      } else if (error.response?.status === 429) {
        throw new Error('Rate limit exceeded - please try again later');
      }

      throw new Error(`Failed to upload to IPFS: ${error.message}`);
    }
  }

  async pinJSONToIPFS(jsonBody, options = {}) {
    try {
      const requestBody = {
        pinataContent: jsonBody,
        pinataMetadata: options.pinataMetadata || {},
        pinataOptions: options.pinataOptions || {}
      };

      const response = await this.client.post('/pinning/pinJSONToIPFS', requestBody);

      if (!response.data || !response.data.IpfsHash) {
        throw new Error('Invalid response from Pinata API');
      }

      logger.info('JSON pinned to IPFS successfully', {
        ipfsHash: response.data.IpfsHash,
        pinSize: response.data.PinSize
      });

      return response.data;
    } catch (error) {
      logger.error('Failed to pin JSON to IPFS', {
        error: error.message,
        status: error.response?.status
      });
      throw new Error(`Failed to upload JSON to IPFS: ${error.message}`);
    }
  }

  getContentType(filename) {
    if (!filename) return 'application/octet-stream';

    const ext = filename.toLowerCase().split('.').pop();
    const mimeTypes = {
      pdf: 'application/pdf',
      json: 'application/json',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      txt: 'text/plain',
      md: 'text/markdown'
    };

    return mimeTypes[ext] || 'application/octet-stream';
  }
}

export function createPinataClient(apiKey, secretKey) {
  return new SecurePinataClient(apiKey, secretKey);
}

export default SecurePinataClient;
