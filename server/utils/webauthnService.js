import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} from '@simplewebauthn/server';
import { createLogger } from './logger.js';

const logger = createLogger('WebAuthnService');

class WebAuthnService {
  constructor() {
    this.rpName = process.env.WEBAUTHN_RP_NAME || 'Heir Protocol';
    this.rpID = process.env.WEBAUTHN_RP_ID || 'localhost';
    this.origin = process.env.WEBAUTHN_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:3000';
    
    // In production, these should be HTTPS URLs
    if (process.env.NODE_ENV === 'production') {
      this.rpID = process.env.WEBAUTHN_RP_ID || 'heir.es';
      this.origin = process.env.WEBAUTHN_ORIGIN || 'https://heir.es';
    }

    // Store for challenge verification (should use Redis in production)
    this.challengeStorage = new Map();

    logger.info('WebAuthn service initialized', {
      rpName: this.rpName,
      rpID: this.rpID,
      origin: this.origin
    });
  }

  /**
   * Generate registration options for creating a new passkey
   */
  async generateRegistration(ownerAddress, userName = null) {
    try {
      const userDisplayName = userName || `${ownerAddress.slice(0, 6)}...${ownerAddress.slice(-4)}`;
      
      const options = await generateRegistrationOptions({
        rpName: this.rpName,
        rpID: this.rpID,
        userID: ownerAddress.toLowerCase(),
        userName: ownerAddress.toLowerCase(),
        userDisplayName,
        timeout: 60000,
        attestationType: 'indirect',
        /**
         * Prevent users from re-registering existing authenticators
         */
        excludeCredentials: [],
        authenticatorSelection: {
          // Prefer platform authenticators (Face ID, Touch ID, Windows Hello)
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred'
        },
        supportedAlgorithmIDs: [-7, -257] // ES256, RS256
      });

      // Store challenge for verification
      this.challengeStorage.set(ownerAddress.toLowerCase(), {
        challenge: options.challenge,
        timestamp: Date.now()
      });

      // Clean up old challenges (older than 5 minutes)
      this.cleanupOldChallenges();

      logger.info('Registration options generated', { ownerAddress });
      return {
        success: true,
        options
      };
    } catch (error) {
      logger.error('Failed to generate registration options', { 
        error: error.message,
        ownerAddress 
      });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Verify registration response and return credential data
   */
  async verifyRegistration(ownerAddress, registrationResponse) {
    try {
      const storedChallenge = this.challengeStorage.get(ownerAddress.toLowerCase());
      
      if (!storedChallenge) {
        return {
          success: false,
          error: 'No challenge found or challenge expired'
        };
      }

      const verification = await verifyRegistrationResponse({
        response: registrationResponse,
        expectedChallenge: storedChallenge.challenge,
        expectedOrigin: this.origin,
        expectedRPID: this.rpID,
        requireUserVerification: true
      });

      // Clean up used challenge
      this.challengeStorage.delete(ownerAddress.toLowerCase());

      if (verification.verified && verification.registrationInfo) {
        const { credentialID, credentialPublicKey, counter } = verification.registrationInfo;

        logger.info('Registration verified successfully', { ownerAddress });
        return {
          success: true,
          credentialData: {
            credentialID: Buffer.from(credentialID).toString('base64'),
            publicKey: Buffer.from(credentialPublicKey).toString('base64'),
            counter,
            transports: registrationResponse.response.getTransports?.() || []
          }
        };
      } else {
        logger.warn('Registration verification failed', { ownerAddress });
        return {
          success: false,
          error: 'Registration verification failed'
        };
      }
    } catch (error) {
      logger.error('Registration verification error', { 
        error: error.message,
        ownerAddress 
      });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Generate authentication options for existing passkey
   */
  async generateAuthentication(ownerAddress, credentialData) {
    try {
      const allowCredentials = [{
        id: Buffer.from(credentialData.credentialID, 'base64'),
        type: 'public-key',
        transports: credentialData.transports || ['internal', 'hybrid']
      }];

      const options = await generateAuthenticationOptions({
        timeout: 60000,
        allowCredentials,
        userVerification: 'required',
        rpID: this.rpID
      });

      // Store challenge for verification
      this.challengeStorage.set(ownerAddress.toLowerCase(), {
        challenge: options.challenge,
        timestamp: Date.now()
      });

      logger.info('Authentication options generated', { ownerAddress });
      return {
        success: true,
        options
      };
    } catch (error) {
      logger.error('Failed to generate authentication options', { 
        error: error.message,
        ownerAddress 
      });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Verify authentication response
   */
  async verifyAuthentication(ownerAddress, authenticationResponse, credentialData) {
    try {
      const storedChallenge = this.challengeStorage.get(ownerAddress.toLowerCase());
      
      if (!storedChallenge) {
        return {
          success: false,
          error: 'No challenge found or challenge expired'
        };
      }

      const verification = await verifyAuthenticationResponse({
        response: authenticationResponse,
        expectedChallenge: storedChallenge.challenge,
        expectedOrigin: this.origin,
        expectedRPID: this.rpID,
        authenticator: {
          credentialID: Buffer.from(credentialData.credentialID, 'base64'),
          credentialPublicKey: Buffer.from(credentialData.publicKey, 'base64'),
          counter: credentialData.counter,
          transports: credentialData.transports
        },
        requireUserVerification: true
      });

      // Clean up used challenge
      this.challengeStorage.delete(ownerAddress.toLowerCase());

      if (verification.verified) {
        logger.info('Authentication verified successfully', { ownerAddress });
        return {
          success: true,
          newCounter: verification.authenticationInfo.newCounter
        };
      } else {
        logger.warn('Authentication verification failed', { ownerAddress });
        return {
          success: false,
          error: 'Authentication verification failed'
        };
      }
    } catch (error) {
      logger.error('Authentication verification error', { 
        error: error.message,
        ownerAddress 
      });
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check if WebAuthn is supported in the current environment
   */
  isSupported() {
    // Server-side is always supported, client-side check happens in browser
    return true;
  }

  /**
   * Clean up expired challenges (older than 5 minutes)
   */
  cleanupOldChallenges() {
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 minutes

    for (const [key, value] of this.challengeStorage.entries()) {
      if (now - value.timestamp > maxAge) {
        this.challengeStorage.delete(key);
      }
    }
  }

  /**
   * Send proof of life alert (WebAuthn is passive, doesn't send alerts)
   */
  async sendProofOfLifeAlert(identifier, message) {
    // WebAuthn/Passkeys don't send alerts, they're used for authentication only
    return {
      success: true,
      passive: true,
      message: 'WebAuthn is used for authentication, not alerts'
    };
  }

  /**
   * Get supported authenticator types
   */
  getSupportedAuthenticators() {
    return [
      {
        type: 'platform',
        name: 'Platform Authenticator',
        description: 'Built-in biometric authentication (Face ID, Touch ID, Windows Hello)',
        supported: true
      },
      {
        type: 'cross-platform',
        name: 'Security Key',
        description: 'External security keys (YubiKey, etc.)',
        supported: true
      }
    ];
  }
}

export default new WebAuthnService();