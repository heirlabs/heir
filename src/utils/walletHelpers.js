/**
 * Wallet helper utilities for Solana wallet connections
 */

/**
 * Get available Solana wallet provider
 * @returns {Object|null} Wallet provider or null if none found
 */
export function getSolanaProvider() {
  if (typeof window === 'undefined') return null;
  
  // Check for various wallet providers in order of preference
  return window.solana || 
         window.phantom?.solana || 
         window.solflare ||
         window.backpack ||
         null;
}

/**
 * Check if a Solana wallet is installed
 * @returns {boolean} True if wallet is available
 */
export function isWalletInstalled() {
  return getSolanaProvider() !== null;
}

/**
 * Connect to Solana wallet
 * @returns {Promise<string>} Connected wallet address
 * @throws {Error} If connection fails
 */
export async function connectWallet() {
  const provider = getSolanaProvider();
  
  if (!provider) {
    throw new Error('No Solana wallet found. Please install Phantom, Solflare, or Backpack.');
  }
  
  try {
    if (!provider.isConnected) {
      await provider.connect();
    }
    
    const publicKey = provider.publicKey?.toString();
    if (!publicKey) {
      throw new Error('Failed to get wallet address');
    }
    
    return publicKey;
  } catch (error) {
    if (error.message?.includes('User rejected')) {
      throw new Error('Wallet connection cancelled');
    }
    throw error;
  }
}

/**
 * Sign a message with Solana wallet
 * @param {string} message - Message to sign
 * @param {string} expectedAddress - Expected wallet address
 * @returns {Promise<Uint8Array>} Signature
 * @throws {Error} If signing fails
 */
export async function signMessage(message, expectedAddress) {
  const provider = getSolanaProvider();
  
  if (!provider) {
    throw new Error('No wallet provider found');
  }
  
  // Verify correct wallet is connected
  const connectedAddress = provider.publicKey?.toString();
  if (!connectedAddress) {
    throw new Error('Wallet not connected');
  }
  
  if (connectedAddress.toLowerCase() !== expectedAddress.toLowerCase()) {
    throw new Error(
      `Wrong wallet connected. Expected ${expectedAddress.slice(0, 8)}... ` +
      `but got ${connectedAddress.slice(0, 8)}...`
    );
  }
  
  try {
    const encodedMessage = new TextEncoder().encode(message);
    const signature = await provider.signMessage(encodedMessage, 'utf8');
    
    // Handle different response formats from different wallets
    return signature.signature || signature;
  } catch (error) {
    if (error.message?.includes('User rejected') || 
        error.message?.includes('cancelled')) {
      throw new Error('Signature cancelled');
    }
    throw error;
  }
}

/**
 * Encode signature to base58
 * @param {Uint8Array} signature - Signature to encode
 * @returns {Promise<string>} Base58 encoded signature
 */
export async function encodeSignature(signature) {
  try {
    const bs58Module = await import('bs58');
    const bs58 = bs58Module.default || bs58Module;
    return bs58.encode(signature);
  } catch (error) {
    console.error('Failed to encode signature:', error);
    throw new Error('Failed to encode signature');
  }
}

/**
 * Retry an async operation with exponential backoff
 * @param {Function} operation - Async operation to retry
 * @param {number} maxRetries - Maximum number of retries
 * @param {string} operationName - Name for error messages
 * @returns {Promise<any>} Result of the operation
 */
export async function retryWithBackoff(operation, maxRetries = 3, operationName = 'Operation') {
  let lastError;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      
      // Don't retry on user rejection or certain errors
      if (error.message?.includes('User rejected') ||
          error.message?.includes('cancelled') ||
          error.message?.includes('Session expired')) {
        throw error;
      }
      
      // If not last attempt, wait with exponential backoff
      if (attempt < maxRetries - 1) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 5000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw new Error(`${operationName} failed after ${maxRetries} attempts: ${lastError?.message}`);
}

/**
 * Format error message for user display
 * @param {Error} error - Error to format
 * @returns {string} User-friendly error message
 */
export function formatErrorMessage(error) {
  const message = error.message || 'An unexpected error occurred';

  // Preserve specific, already user-friendly cancellation messages
  if (message.toLowerCase().includes('wallet connection cancelled')) {
    return 'Wallet connection cancelled';
  }
  if (message.toLowerCase().includes('signature cancelled')) {
    return 'Signature cancelled';
  }
  
  // Map technical errors to user-friendly messages
  if (message.includes('Network error')) {
    return 'Network connection failed. Please check your internet and try again.';
  }
  if (message.includes('Session expired')) {
    return 'Your session has expired. Please refresh the page and sign in again.';
  }
  if (message.includes('User rejected') || message.includes('cancelled')) {
    return 'Transaction cancelled. Please try again when ready.';
  }
  if (message.includes('Wrong wallet')) {
    return message; // Already user-friendly
  }
  if (message.includes('install')) {
    return 'Solana wallet not found. Please install Phantom or Solflare extension.';
  }
  if (message.includes('already been linked')) {
    return 'This wallet has already been linked to another account.';
  }
  
  return message;
}