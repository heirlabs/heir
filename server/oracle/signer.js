import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

// In production, this key should be stored in a secure vault (e.g., AWS KMS, Google Secret Manager)
// For this MVP/Railay deployment, we'll use an environment variable.
const PRIVATE_KEY = process.env.ORACLE_PRIVATE_KEY;

if (!PRIVATE_KEY) {
  console.warn('WARNING: ORACLE_PRIVATE_KEY is not set. Oracle signing will fail.');
}

const wallet = PRIVATE_KEY ? new ethers.Wallet(PRIVATE_KEY) : null;

/**
 * Signs a claim message for the beneficiary
 * @param {string} emailHash - Keccak256 hash of the beneficiary's email
 * @param {string} claimerAddress - The address claiming the inheritance
 * @param {string} contractAddress - The inheritance contract address
 * @returns {Promise<string>} The signature
 */
export async function signClaim(emailHash, claimerAddress, contractAddress) {
  if (!wallet) {
    throw new Error('Oracle wallet not initialized');
  }

  // Recreate the message hash exactly as Solidity does:
  // keccak256(abi.encodePacked(emailHash, msg.sender, address(this)))
  
  const messageHash = ethers.solidityPackedKeccak256(
    ['bytes32', 'address', 'address'],
    [emailHash, claimerAddress, contractAddress]
  );

  // Sign the binary hash
  // Note: ethers.Wallet.signMessage automatically adds the "\x19Ethereum Signed Message:\n" prefix
  const signature = await wallet.signMessage(ethers.getBytes(messageHash));
  
  return signature;
}

export function getOracleAddress() {
  return wallet ? wallet.address : null;
}

