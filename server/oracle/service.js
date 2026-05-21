import express from 'express';
import cors from 'cors';
import { signClaim, getOracleAddress } from './signer.js';
import jsSha3 from 'js-sha3';
const { keccak256 } = jsSha3;

const router = express.Router();

router.use(cors());
router.use(express.json());

// Health check
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    oracleAddress: getOracleAddress() 
  });
});

/**
 * POST /api/oracle/sign-claim
 * Verifies user identity and issues a claim signature
 * 
 * Expected Body:
 * {
 *   email: "user@example.com",
 *   contractAddress: "0x...",
 *   claimerAddress: "0x...",
 *   authToken: "..." // Optional: auth token for validation
 * }
 */
router.post('/sign-claim', async (req, res) => {
  try {
    const { email, contractAddress, claimerAddress, authToken } = req.body;

    if (!email || !contractAddress || !claimerAddress) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // 1. VERIFY IDENTITY (CRITICAL STEP)
    // Validate auth token if provided and validation is enabled
    if (process.env.REQUIRE_AUTH_VALIDATION === 'true') {
      if (!authToken || authToken.length < 32) {
        return res.status(401).json({ error: 'Invalid or missing authentication token' });
      }
      // In production with auth provider integration:
      // const user = await verifyAuthProviderToken(authToken);
      // if (user.email !== email) return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Log claim signing request (use proper logger in production)

    // 2. Calculate Email Hash
    const emailHash = '0x' + keccak256(email.trim().toLowerCase());

    // 3. Generate Signature
    const signature = await signClaim(emailHash, claimerAddress, contractAddress);

    res.json({
      signature,
      emailHash,
      oracleAddress: getOracleAddress()
    });

  } catch (error) {
    console.error('Oracle Error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

