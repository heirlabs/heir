import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import EmailClaim from '../models/EmailClaim.js';
import { sendEmail } from '../utils/email.js';
import { ethers } from 'ethers';
import { getConfig } from '../config/env.js';

// BUG-005 fix: hardcoded fallback secrets allowed operation with publicly known credentials. Now requires env vars to be set.
// These are validated in config/env.js and will cause server startup to fail if missing
const JWT_SECRET = getConfig('JWT_SECRET');
const EMAIL_HASH_SECRET = getConfig('EMAIL_HASH_SECRET');
const FRONTEND_URL = getConfig('FRONTEND_URL') || 'https://heir.es';

export class OracleService {
  /**
   * Generate email hash using HMAC-SHA256
   * @param {string} email - Beneficiary email address
   * @returns {string} - Hex-encoded email hash
   */
  static generateEmailHash(email) {
    return crypto
      .createHmac('sha256', EMAIL_HASH_SECRET)
      .update(email.toLowerCase().trim())
      .digest('hex');
  }

  /**
   * Register a new contract with email beneficiaries
   * @param {string} contractAddress - Deployed contract address
   * @param {Array} emailBeneficiaries - Array of { email, name, percentage } objects
   * @returns {Promise<Array>} - Array of created EmailClaim documents
   */
  static async registerContract(contractAddress, emailBeneficiaries) {
    if (!contractAddress || !ethers.isAddress(contractAddress)) {
      throw new Error('Invalid contract address');
    }

    if (!emailBeneficiaries || emailBeneficiaries.length === 0) {
      throw new Error('At least one email beneficiary is required');
    }

    const claims = [];

    for (const beneficiary of emailBeneficiaries) {
      const { email, name } = beneficiary;

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        console.warn(`[OracleService] Skipping invalid email: ${email}`);
        continue;
      }

      // Generate unique verification token
      const verificationToken = jwt.sign(
        {
          email: email.toLowerCase().trim(),
          contractAddress: contractAddress.toLowerCase(),
          name,
          timestamp: Date.now()
        },
        JWT_SECRET,
        { expiresIn: '30d' } // Token expires in 30 days
      );

      // Generate email hash
      const emailHash = OracleService.generateEmailHash(email);

      // Check if claim already exists for this contract + email
      const existingClaim = await EmailClaim.findOne({
        contractAddress: contractAddress.toLowerCase(),
        emailHash
      });

      if (existingClaim) {
        console.log(`[OracleService] Claim already exists for ${email} on contract ${contractAddress}`);
        claims.push(existingClaim);
        continue;
      }

      // Create new email claim
      const claim = new EmailClaim({
        contractAddress: contractAddress.toLowerCase(),
        beneficiaryEmail: email.toLowerCase().trim(),
        emailHash,
        verificationToken,
        verified: false,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      });

      await claim.save();
      claims.push(claim);

      // Send verification email
      try {
        await OracleService.sendVerificationEmail(claim, name);
      } catch (emailError) {
        console.error(`[OracleService] Failed to send verification email to ${email}:`, emailError);
        // Don't fail the entire registration if email fails - claim is still created
      }
    }

    console.log(`[OracleService] Registered ${claims.length} email beneficiaries for contract ${contractAddress}`);
    return claims;
  }

  /**
   * Send verification email to beneficiary
   * @param {EmailClaim} claim - EmailClaim document
   * @param {string} beneficiaryName - Name of the beneficiary
   */
  static async sendVerificationEmail(claim, beneficiaryName) {
    const verificationUrl = `${FRONTEND_URL}/claim?token=${claim.verificationToken}&contract=${claim.contractAddress}`;

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
          .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
          .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 HEIR.ES Inheritance Notification</h1>
          </div>
          <div class="content">
            <p>Dear ${beneficiaryName || 'Beneficiary'},</p>

            <p>You have been named as a beneficiary in a digital inheritance smart contract managed through HEIR.ES.</p>

            <p><strong>What this means:</strong></p>
            <ul>
              <li>Someone has designated you to receive digital assets in their estate plan</li>
              <li>These assets are secured by blockchain smart contracts</li>
              <li>You need to verify your email to enable future claims</li>
            </ul>

            <p><strong>Next Steps:</strong></p>
            <ol>
              <li>Click the verification button below</li>
              <li>Connect or generate a cryptocurrency wallet</li>
              <li>Complete the verification process</li>
            </ol>

            <center>
              <a href="${verificationUrl}" class="button">Verify Email & Set Up Claim</a>
            </center>

            <p style="font-size: 12px; color: #666;">Or copy this link: <br/>${verificationUrl}</p>

            <div class="warning">
              <strong>⚠️ Important Security Notice:</strong>
              <ul>
                <li>This link expires in 30 days</li>
                <li>HEIR.ES will never ask for your private keys or seed phrases</li>
                <li>If you did not expect this email, you can safely ignore it</li>
                <li>Do not share this verification link with anyone</li>
              </ul>
            </div>

            <p>If you have questions, please visit <a href="https://heir.es/docs">heir.es/docs</a> or contact support.</p>

            <p>Best regards,<br/>The HEIR.ES Team</p>
          </div>
          <div class="footer">
            <p>Contract Address: ${claim.contractAddress}</p>
            <p>This is an automated message from HEIR.ES inheritance platform</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const emailText = `
HEIR.ES Inheritance Notification

Dear ${beneficiaryName || 'Beneficiary'},

You have been named as a beneficiary in a digital inheritance smart contract.

To verify your email and set up your claim, visit:
${verificationUrl}

This link expires in 30 days.

Contract Address: ${claim.contractAddress}

If you have questions, visit heir.es/docs or contact support.

Best regards,
The HEIR.ES Team
    `;

    await sendEmail({
      to: claim.beneficiaryEmail,
      subject: '🔐 You\'ve Been Named as a Beneficiary - HEIR.ES',
      html: emailHtml,
      text: emailText
    });

    console.log(`[OracleService] Verification email sent to ${claim.beneficiaryEmail}`);
  }

  /**
   * Verify email token and return claim data
   * @param {string} token - JWT verification token
   * @returns {Promise<EmailClaim>} - EmailClaim document
   */
  static async verifyToken(token) {
    // Verify JWT
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      throw new Error('Invalid or expired verification token');
    }

    // Find claim by token
    const claim = await EmailClaim.findByToken(token);
    if (!claim) {
      throw new Error('Claim not found or expired');
    }

    return claim;
  }

  /**
   * Complete email verification with wallet address
   * @param {string} token - Verification token
   * @param {string} walletAddress - Beneficiary's wallet address
   * @param {string} ipAddress - Request IP for audit
   * @returns {Promise<EmailClaim>} - Updated EmailClaim document
   */
  static async completeVerification(token, walletAddress, ipAddress) {
    if (!walletAddress || !ethers.isAddress(walletAddress)) {
      throw new Error('Invalid wallet address');
    }

    const claim = await OracleService.verifyToken(token);

    if (claim.verified) {
      throw new Error('Email already verified');
    }

    // Mark as verified
    await claim.markVerified(walletAddress, ipAddress);

    console.log(`[OracleService] Email verified: ${claim.beneficiaryEmail} → ${walletAddress}`);
    return claim;
  }

  /**
   * Generate oracle signature for on-chain verification
   * @param {string} emailHash - Keccak256 hash of email
   * @param {string} claimantAddress - Wallet address claiming
   * @param {string} contractAddress - Contract address
   * @param {ethers.Wallet} oracleWallet - Oracle's signing wallet
   * @returns {Promise<string>} - Signature bytes
   */
  static async generateClaimSignature(emailHash, claimantAddress, contractAddress, oracleWallet) {
    // Create message hash matching contract's verification logic
    // signed(emailHash + msg.sender + address(this))
    const messageHash = ethers.solidityPackedKeccak256(
      ['bytes32', 'address', 'address'],
      [emailHash, claimantAddress, contractAddress]
    );

    // Sign with oracle wallet
    const signature = await oracleWallet.signMessage(ethers.getBytes(messageHash));

    return signature;
  }

  /**
   * Get verification status for a contract
   * @param {string} contractAddress - Contract address
   * @returns {Promise<Object>} - Verification status summary
   */
  static async getContractVerificationStatus(contractAddress) {
    const claims = await EmailClaim.findActiveClaimsForContract(contractAddress);

    const verifiedCount = claims.filter(c => c.verified).length;
    const pendingCount = claims.length - verifiedCount;

    return {
      contractAddress,
      totalBeneficiaries: claims.length,
      verified: verifiedCount,
      pending: pendingCount,
      claims: claims.map(c => ({
        email: c.verified ? c.beneficiaryEmail : c.beneficiaryEmail.replace(/(.{2}).*(@.*)/, '$1***$2'), // Mask unverified emails
        verified: c.verified,
        verifiedAt: c.verifiedAt,
        walletAddress: c.walletAddress,
        expiresAt: c.expiresAt
      }))
    };
  }

  /**
   * Resend verification email
   * @param {string} contractAddress - Contract address
   * @param {string} email - Beneficiary email
   * @returns {Promise<EmailClaim>} - Updated claim
   */
  static async resendVerificationEmail(contractAddress, email) {
    const emailHash = OracleService.generateEmailHash(email);

    const claim = await EmailClaim.findOne({
      contractAddress: contractAddress.toLowerCase(),
      emailHash
    });

    if (!claim) {
      throw new Error('Claim not found');
    }

    if (claim.verified) {
      throw new Error('Email already verified');
    }

    if (claim.isExpired) {
      throw new Error('Verification link has expired. Contact contract owner for new invitation.');
    }

    // Rate limiting check
    if (claim.verificationAttempts >= 5) {
      throw new Error('Too many verification attempts. Please contact support.');
    }

    await claim.recordVerificationAttempt();

    // Send email
    await OracleService.sendVerificationEmail(claim, 'Beneficiary');

    return claim;
  }
}

export default OracleService;
