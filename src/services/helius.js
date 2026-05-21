/**
 * Helius API service for Solana asset scanning
 * Uses Digital Asset Standard (DAS) API for comprehensive asset retrieval
 * Includes retry logic for production reliability
 */

const HELIUS_API_KEY = import.meta.env.VITE_HELIUS_API_KEY;
const HELIUS_BASE_URL = `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;

// Retry configuration
const RETRY_CONFIG = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 5000,  // 5 seconds max
  backoffMultiplier: 2
};

/**
 * Generic retry wrapper for API calls with exponential backoff
 * @param {Function} apiCall - The API function to retry
 * @param {string} operationName - Name for logging
 * @param {...any} args - Arguments to pass to the API function
 * @returns {Promise} Result of the API call
 */
export async function retryApiCall(apiCall, operationName, ...args) {
  let lastError = null;
  
  for (let attempt = 0; attempt <= RETRY_CONFIG.maxRetries; attempt++) {
    try {
      if (attempt > 0) {
        const delay = Math.min(
          RETRY_CONFIG.baseDelay * Math.pow(RETRY_CONFIG.backoffMultiplier, attempt - 1),
          RETRY_CONFIG.maxDelay
        );
        console.log(`[Helius] Retrying ${operationName} in ${delay}ms (attempt ${attempt + 1}/${RETRY_CONFIG.maxRetries + 1})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
      
      const result = await apiCall(...args);
      
      if (attempt > 0) {
        console.log(`[Helius] ${operationName} succeeded on retry ${attempt + 1}`);
      }
      
      return result;
    } catch (error) {
      lastError = error;
      
      // Don't retry on certain types of errors
      if (error.message.includes('API key') || error.message.includes('unauthorized') || error.message.includes('forbidden')) {
        console.error(`[Helius] ${operationName} failed with non-retryable error:`, error.message);
        throw error;
      }
      
      console.warn(`[Helius] ${operationName} failed (attempt ${attempt + 1}/${RETRY_CONFIG.maxRetries + 1}):`, error.message);
      
      if (attempt === RETRY_CONFIG.maxRetries) {
        break;
      }
    }
  }
  
  // All retries failed
  console.error(`[Helius] ${operationName} failed after ${RETRY_CONFIG.maxRetries + 1} attempts`);
  throw new Error(`${operationName} failed after ${RETRY_CONFIG.maxRetries + 1} attempts. Last error: ${lastError?.message || 'Unknown error'}`);
}

/**
 * Fetch all assets (tokens, NFTs, native SOL) for a wallet address
 * @param {string} walletAddress - Solana wallet address
 * @returns {Promise<Object>} Assets organized by type
 */
export async function scanSolanaAssets(walletAddress) {
  if (!HELIUS_API_KEY) {
    throw new Error('Helius API key not configured');
  }

  console.log('[Helius] Scanning assets for wallet:', walletAddress);
  
  const results = {
    native: null,
    tokens: [],
    nfts: [],
    errors: []
  };

  try {
    // 1. Get native SOL balance using standard RPC
    const nativeBalance = await getNativeSolBalance(walletAddress);
    if (nativeBalance > 0) {
      results.native = {
        type: 'native',
        amount: (nativeBalance / 1e9).toFixed(6),
        symbol: 'SOL',
        balance: nativeBalance
      };
    }

    // 2. Get all assets using Helius DAS API
    const assets = await getAssetsByOwner(walletAddress);
    console.log('[Helius] Found', assets.length, 'total assets');

    // Process assets and categorize them
    for (const asset of assets) {
      try {
        if (asset.interface === 'FungibleToken' || asset.interface === 'FungibleAsset') {
          // SPL Token
          const tokenInfo = await processToken(asset);
          if (tokenInfo) {
            results.tokens.push(tokenInfo);
          }
        } else if (asset.interface === 'NonFungibleToken' || asset.interface === 'NonFungible') {
          // NFT
          const nftInfo = await processNFT(asset);
          if (nftInfo) {
            results.nfts.push(nftInfo);
          }
        }
      } catch (error) {
        console.warn('[Helius] Error processing asset:', asset.id, error);
        results.errors.push({
          assetId: asset.id,
          error: error.message
        });
      }
    }

  } catch (error) {
    console.error('[Helius] Asset scanning failed:', error);
    throw error;
  }

  console.log('[Helius] Scan complete:', {
    native: !!results.native,
    tokens: results.tokens.length,
    nfts: results.nfts.length,
    errors: results.errors.length
  });

  return results;
}

/**
 * Get native SOL balance using standard RPC (internal, for retry wrapper)
 */
async function _getNativeSolBalance(walletAddress) {
  const response = await fetch(HELIUS_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 'get-balance',
      method: 'getBalance',
      params: [walletAddress]
    })
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
  if (data.error) {
    throw new Error(`SOL balance fetch failed: ${data.error.message}`);
  }

  return data.result?.value || 0;
}

/**
 * Get native SOL balance with retry logic
 */
async function getNativeSolBalance(walletAddress) {
  return retryApiCall(_getNativeSolBalance, 'getNativeSolBalance', walletAddress);
}

/**
 * Get all assets owned by a wallet using Helius DAS API (internal, for retry wrapper)
 */
async function _getAssetsByOwner(walletAddress) {
  const response = await fetch(HELIUS_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 'get-assets-by-owner',
      method: 'getAssetsByOwner',
      params: {
        ownerAddress: walletAddress,
        page: 1,
        limit: 1000,
        displayOptions: {
          showFungible: true,
          showNativeBalance: false
        }
      }
    })
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
  if (data.error) {
    throw new Error(`Assets fetch failed: ${data.error.message}`);
  }

  return data.result?.items || [];
}

/**
 * Get all assets owned by a wallet using Helius DAS API with retry logic
 */
async function getAssetsByOwner(walletAddress) {
  return retryApiCall(_getAssetsByOwner, 'getAssetsByOwner', walletAddress);
}

/**
 * Process a fungible token asset
 */
async function processToken(asset) {
  try {
    // Get token account info for balance
    const tokenAccount = await getTokenAccount(asset.id);
    
    if (!tokenAccount || !tokenAccount.amount || tokenAccount.amount === '0') {
      return null; // Skip tokens with zero balance
    }

    const decimals = tokenAccount.decimals || 0;
    const rawAmount = BigInt(tokenAccount.amount);
    const adjustedAmount = Number(rawAmount) / Math.pow(10, decimals);

    return {
      type: 'token',
      contractAddress: asset.id,
      mint: asset.id,
      amount: adjustedAmount.toString(),
      symbol: asset.content?.metadata?.symbol || 'Unknown',
      name: asset.content?.metadata?.name || 'Unknown Token',
      decimals: decimals,
      image: asset.content?.files?.[0]?.uri || null
    };
  } catch (error) {
    console.warn('[Helius] Token processing failed:', error);
    return null;
  }
}

/**
 * Process an NFT asset
 */
async function processNFT(asset) {
  try {
    return {
      type: 'nft',
      contractAddress: asset.grouping?.[0]?.group_value || asset.id,
      tokenId: asset.content?.metadata?.name || asset.id,
      name: asset.content?.metadata?.name || 'Unknown NFT',
      description: asset.content?.metadata?.description || '',
      image: asset.content?.files?.[0]?.uri || asset.content?.json_uri || null,
      collection: asset.grouping?.find(g => g.group_key === 'collection')?.group_value || null,
      attributes: asset.content?.metadata?.attributes || []
    };
  } catch (error) {
    console.warn('[Helius] NFT processing failed:', error);
    return null;
  }
}

/**
 * Get token account information (internal, for retry wrapper)
 */
async function _getTokenAccount(mintAddress) {
  const response = await fetch(HELIUS_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 'get-token-accounts',
      method: 'getTokenAccountsByOwner',
      params: [
        mintAddress,
        { programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
        { encoding: 'jsonParsed' }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
  if (data.error || !data.result?.value?.[0]) {
    return null;
  }

  const accountInfo = data.result.value[0].account.data.parsed.info;
  return {
    amount: accountInfo.tokenAmount.amount,
    decimals: accountInfo.tokenAmount.decimals
  };
}

/**
 * Get token account information with retry logic
 */
async function getTokenAccount(mintAddress) {
  try {
    return await retryApiCall(_getTokenAccount, 'getTokenAccount', mintAddress);
  } catch (error) {
    console.warn('[Helius] Token account fetch failed after retries:', error);
    return null;
  }
}

/**
 * Base58 alphabet (Bitcoin/Solana standard)
 */
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

/**
 * Real base58 decoding for Solana address validation
 */
function base58Decode(str) {
  const alphabet = BASE58_ALPHABET;
  const base = alphabet.length;
  let decoded = 0n;
  let multi = 1n;
  
  // Process string from right to left
  for (let i = str.length - 1; i >= 0; i--) {
    const char = str[i];
    const index = alphabet.indexOf(char);
    if (index === -1) {
      throw new Error(`Invalid base58 character: ${char}`);
    }
    decoded += BigInt(index) * multi;
    multi *= BigInt(base);
  }
  
  // Convert to Uint8Array
  const bytes = [];
  while (decoded > 0n) {
    bytes.unshift(Number(decoded % 256n));
    decoded = decoded / 256n;
  }
  
  // Handle leading zeros
  for (let i = 0; i < str.length && str[i] === '1'; i++) {
    bytes.unshift(0);
  }
  
  return new Uint8Array(bytes);
}

/**
 * Real Solana address validation using proper base58 decoding and length check
 */
export function isValidSolanaAddress(address) {
  if (!address || typeof address !== 'string') {
    return false;
  }
  
  // Solana addresses must be exactly 44 characters (base58-encoded 32 bytes)
  if (address.length !== 44) {
    return false;
  }
  
  try {
    // Decode and verify it's exactly 32 bytes
    const decoded = base58Decode(address);
    if (decoded.length !== 32) {
      return false;
    }
    
    // Additional validation: ensure it's not all zeros or all 255s (invalid addresses)
    const allZeros = decoded.every(byte => byte === 0);
    const allMax = decoded.every(byte => byte === 255);
    
    if (allZeros || allMax) {
      return false;
    }
    
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Create a valid Solana PublicKey-like object for testing/verification
 */
export function createSolanaPublicKey(address) {
  if (!isValidSolanaAddress(address)) {
    throw new Error('Invalid Solana address');
  }
  
  return {
    toString: () => address,
    toBuffer: () => base58Decode(address),
    equals: (other) => other.toString() === address
  };
}