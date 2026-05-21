import { createLogger } from '../utils/logger';

const logger = createLogger('TempoService');

const TEMPO_API_BASE = 'https://api.tempo.xyz/v1';
const TEMPO_VERIFICATION_ENDPOINT = `${TEMPO_API_BASE}/verify`;

class TempoService {
  constructor() {
    this.apiKey = process.env.VITE_TEMPO_API_KEY || '';
    this.isConfigured = !!this.apiKey;
  }

  async verifyWallet(address, proofData) {
    if (!this.isConfigured) {
      logger.warn('Tempo API key not configured');
      return {
        success: false,
        error: 'Tempo verification not configured'
      };
    }

    try {
      const response = await fetch(`${TEMPO_VERIFICATION_ENDPOINT}/wallet`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          address,
          proof: proofData,
          timestamp: Date.now()
        })
      });

      if (!response.ok) {
        const error = await response.text();
        logger.error('Tempo verification failed', { address, error });
        return {
          success: false,
          error: `Verification failed: ${error}`
        };
      }

      const result = await response.json();
      logger.info('Wallet verified with Tempo', { address, score: result.score });
      
      return {
        success: true,
        verified: result.verified,
        score: result.score,
        details: result.details || {}
      };
    } catch (error) {
      logger.error('Tempo verification error', { error: error.message });
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getWalletScore(address) {
    if (!this.isConfigured) {
      return null;
    }

    try {
      const response = await fetch(`${TEMPO_API_BASE}/score/${address}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });

      if (!response.ok) {
        logger.warn('Failed to fetch Tempo score', { address });
        return null;
      }

      const data = await response.json();
      return data.score || 0;
    } catch (error) {
      logger.error('Error fetching Tempo score', { error: error.message });
      return null;
    }
  }

  async checkEligibility(address, requirements = {}) {
    if (!this.isConfigured) {
      return { eligible: false, reason: 'Tempo not configured' };
    }

    try {
      const response = await fetch(`${TEMPO_API_BASE}/eligibility`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          address,
          requirements
        })
      });

      if (!response.ok) {
        return { eligible: false, reason: 'Verification failed' };
      }

      const result = await response.json();
      return {
        eligible: result.eligible,
        reason: result.reason || '',
        score: result.score || 0
      };
    } catch (error) {
      logger.error('Tempo eligibility check error', { error: error.message });
      return { eligible: false, reason: error.message };
    }
  }

  async getVerificationStatus(address) {
    if (!this.isConfigured) {
      return { verified: false, status: 'unconfigured' };
    }

    try {
      const response = await fetch(`${TEMPO_API_BASE}/status/${address}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });

      if (!response.ok) {
        return { verified: false, status: 'unverified' };
      }

      const data = await response.json();
      return {
        verified: data.verified || false,
        status: data.status || 'unverified',
        verifiedAt: data.verifiedAt || null,
        expiresAt: data.expiresAt || null
      };
    } catch (error) {
      logger.error('Error checking Tempo status', { error: error.message });
      return { verified: false, status: 'error' };
    }
  }

  async submitProofOfPersonhood(address, proofType, proofData) {
    if (!this.isConfigured) {
      return { success: false, error: 'Tempo not configured' };
    }

    try {
      const response = await fetch(`${TEMPO_API_BASE}/proof`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          address,
          proofType,
          proofData,
          timestamp: Date.now()
        })
      });

      if (!response.ok) {
        const error = await response.text();
        return { success: false, error };
      }

      const result = await response.json();
      logger.info('Proof of personhood submitted', { address, proofType });
      
      return {
        success: true,
        proofId: result.proofId,
        status: result.status
      };
    } catch (error) {
      logger.error('Error submitting proof of personhood', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  async getBatchVerificationStatus(addresses) {
    if (!this.isConfigured || !addresses || addresses.length === 0) {
      return {};
    }

    try {
      const response = await fetch(`${TEMPO_API_BASE}/batch/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({ addresses })
      });

      if (!response.ok) {
        logger.warn('Batch verification status failed');
        return {};
      }

      const data = await response.json();
      return data.statuses || {};
    } catch (error) {
      logger.error('Error fetching batch verification status', { error: error.message });
      return {};
    }
  }
}

export default new TempoService();