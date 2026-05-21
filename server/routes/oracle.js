import express from 'express';
import OracleService from '../services/oracleService.js';
import { dualAuthMiddleware as dualAuth } from '../middleware/dualAuth.js';
import { ethers } from 'ethers';

const router = express.Router();

/**
 * @route POST /api/oracle/register-contract
 * @desc Register a deployed contract with email beneficiaries
 * @access Protected (contract owner only)
 */
router.post('/register-contract', dualAuth, async (req, res) => {
  try {
    const { contractAddress, emailBeneficiaries } = req.body;

    if (!contractAddress || !ethers.isAddress(contractAddress)) {
      return res.status(400).json({
        success: false,
        message: 'Valid contract address is required'
      });
    }

    if (!emailBeneficiaries || !Array.isArray(emailBeneficiaries) || emailBeneficiaries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one email beneficiary is required'
      });
    }

    // Register contract and send verification emails
    const claims = await OracleService.registerContract(contractAddress, emailBeneficiaries);

    res.status(201).json({
      success: true,
      message: `Successfully registered ${claims.length} email beneficiaries`,
      data: {
        contractAddress,
        claims: claims.map(c => ({
          email: c.beneficiaryEmail,
          emailHash: c.emailHash,
          verified: c.verified,
          expiresAt: c.expiresAt
        }))
      }
    });
  } catch (error) {
    console.error('[Oracle API] Register contract error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register contract',
      error: error.message
    });
  }
});

/**
 * @route GET /api/oracle/verify-token/:token
 * @desc Verify email token and get claim details
 * @access Public
 */
router.get('/verify-token/:token', async (req, res) => {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Verification token is required'
      });
    }

    const claim = await OracleService.verifyToken(token);

    res.json({
      success: true,
      data: {
        contractAddress: claim.contractAddress,
        email: claim.beneficiaryEmail,
        emailHash: claim.emailHash,
        verified: claim.verified,
        verifiedAt: claim.verifiedAt,
        walletAddress: claim.walletAddress,
        expiresAt: claim.expiresAt
      }
    });
  } catch (error) {
    console.error('[Oracle API] Verify token error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Invalid or expired token'
    });
  }
});

/**
 * @route POST /api/oracle/complete-verification
 * @desc Complete email verification by providing wallet address
 * @access Public
 */
router.post('/complete-verification', async (req, res) => {
  try {
    const { token, walletAddress } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Verification token is required'
      });
    }

    if (!walletAddress || !ethers.isAddress(walletAddress)) {
      return res.status(400).json({
        success: false,
        message: 'Valid wallet address is required'
      });
    }

    const ipAddress = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const claim = await OracleService.completeVerification(token, walletAddress, ipAddress);

    res.json({
      success: true,
      message: 'Email verified successfully',
      data: {
        contractAddress: claim.contractAddress,
        email: claim.beneficiaryEmail,
        emailHash: claim.emailHash,
        walletAddress: claim.walletAddress,
        verifiedAt: claim.verifiedAt
      }
    });
  } catch (error) {
    console.error('[Oracle API] Complete verification error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Verification failed'
    });
  }
});

/**
 * @route GET /api/oracle/contract-status/:contractAddress
 * @desc Get verification status for all beneficiaries of a contract
 * @access Public
 */
router.get('/contract-status/:contractAddress', async (req, res) => {
  try {
    const { contractAddress } = req.params;

    if (!contractAddress || !ethers.isAddress(contractAddress)) {
      return res.status(400).json({
        success: false,
        message: 'Valid contract address is required'
      });
    }

    const status = await OracleService.getContractVerificationStatus(contractAddress);

    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('[Oracle API] Get contract status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get contract status',
      error: error.message
    });
  }
});

/**
 * @route POST /api/oracle/resend-verification
 * @desc Resend verification email to a beneficiary
 * @access Public (rate-limited)
 */
router.post('/resend-verification', async (req, res) => {
  try {
    const { contractAddress, email } = req.body;

    if (!contractAddress || !ethers.isAddress(contractAddress)) {
      return res.status(400).json({
        success: false,
        message: 'Valid contract address is required'
      });
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Valid email address is required'
      });
    }

    const claim = await OracleService.resendVerificationEmail(contractAddress, email);

    res.json({
      success: true,
      message: 'Verification email resent successfully',
      data: {
        email: claim.beneficiaryEmail,
        expiresAt: claim.expiresAt
      }
    });
  } catch (error) {
    console.error('[Oracle API] Resend verification error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to resend verification email'
    });
  }
});

/**
 * @route POST /api/oracle/generate-claim-signature
 * @desc Generate oracle signature for on-chain claim verification
 * @access Protected (oracle wallet only)
 * @note This endpoint should only be accessible by the oracle service itself
 */
router.post('/generate-claim-signature', async (req, res) => {
  try {
    const { emailHash, claimantAddress, contractAddress } = req.body;

    // Verify all parameters
    if (!emailHash || !/^0x[a-fA-F0-9]{64}$/.test(emailHash)) {
      return res.status(400).json({
        success: false,
        message: 'Valid email hash (32 bytes hex) is required'
      });
    }

    if (!claimantAddress || !ethers.isAddress(claimantAddress)) {
      return res.status(400).json({
        success: false,
        message: 'Valid claimant address is required'
      });
    }

    if (!contractAddress || !ethers.isAddress(contractAddress)) {
      return res.status(400).json({
        success: false,
        message: 'Valid contract address is required'
      });
    }

    // Verify that this email hash is verified for this contract
    const EmailClaim = (await import('../models/EmailClaim.js')).default;
    const claim = await EmailClaim.findOne({
      contractAddress: contractAddress.toLowerCase(),
      emailHash: emailHash.replace('0x', ''),
      verified: true
    });

    if (!claim) {
      return res.status(403).json({
        success: false,
        message: 'Email not verified for this contract'
      });
    }

    // Verify that the claimant address matches the verified wallet
    if (claim.walletAddress.toLowerCase() !== claimantAddress.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: 'Wallet address does not match verified address'
      });
    }

    // Load oracle wallet from environment
    const ORACLE_PRIVATE_KEY = process.env.ORACLE_PRIVATE_KEY;
    if (!ORACLE_PRIVATE_KEY) {
      throw new Error('Oracle private key not configured');
    }

    const oracleWallet = new ethers.Wallet(ORACLE_PRIVATE_KEY);

    // Generate signature
    const signature = await OracleService.generateClaimSignature(
      emailHash,
      claimantAddress,
      contractAddress,
      oracleWallet
    );

    res.json({
      success: true,
      data: {
        signature,
        oracleAddress: oracleWallet.address,
        emailHash,
        claimantAddress,
        contractAddress
      }
    });
  } catch (error) {
    console.error('[Oracle API] Generate claim signature error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate claim signature',
      error: error.message
    });
  }
});

export default router;
