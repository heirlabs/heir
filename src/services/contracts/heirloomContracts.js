/**
 * Heirloom Protocol Wagmi Hooks
 *
 * Provides React hooks for interacting with the Heirloom smart contracts
 * following the pattern established in baseContracts.js
 */

import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import {
  HEIRLOOM_CONTRACTS,
  HEIRLOOM_CHAIN_ID,
  HEIRLOOM_ABI,
  SENTIENCE_MODULE_ABI,
} from '../../config/contracts/heirloom';

// ============================================================================
// READ HOOKS - Heirloom Contract
// ============================================================================

/**
 * Read module information (beneficiary and end timestamp) for a vault
 * @param {string} descendantModule - Token Bound Account address
 * @param {bigint|string} moduleId - Token ID
 * @returns Wagmi query result with [beneficiary, endTimestamp]
 */
export function useModuleInformation(descendantModule, moduleId) {
  return useReadContract({
    address: HEIRLOOM_CONTRACTS.heirloom,
    abi: HEIRLOOM_ABI,
    functionName: 'viewModuleInformation',
    args: descendantModule && moduleId !== undefined ? [descendantModule, BigInt(moduleId)] : undefined,
    chainId: HEIRLOOM_CHAIN_ID,
    query: {
      enabled: !!descendantModule && moduleId !== undefined,
    },
  });
}

/**
 * Get descendant module address at index
 * @param {number} index - Module index (0-4)
 */
export function useDescendantModule(index) {
  const functionName = `descendantModule${index}`;
  return useReadContract({
    address: HEIRLOOM_CONTRACTS.heirloom,
    abi: HEIRLOOM_ABI,
    functionName,
    chainId: HEIRLOOM_CHAIN_ID,
  });
}

// ============================================================================
// READ HOOKS - SentienceModule NFT Contract
// ============================================================================

/**
 * Get NFT balance for an address
 * @param {string} ownerAddress - Wallet address
 */
export function useSentienceBalance(ownerAddress) {
  return useReadContract({
    address: HEIRLOOM_CONTRACTS.sentienceModule1,
    abi: SENTIENCE_MODULE_ABI,
    functionName: 'balanceOf',
    args: ownerAddress ? [ownerAddress] : undefined,
    chainId: HEIRLOOM_CHAIN_ID,
    query: {
      enabled: !!ownerAddress,
    },
  });
}

/**
 * Get owner of a specific token
 * @param {bigint|string} tokenId - Token ID
 */
export function useSentienceOwner(tokenId) {
  return useReadContract({
    address: HEIRLOOM_CONTRACTS.sentienceModule1,
    abi: SENTIENCE_MODULE_ABI,
    functionName: 'ownerOf',
    args: tokenId !== undefined ? [BigInt(tokenId)] : undefined,
    chainId: HEIRLOOM_CHAIN_ID,
    query: {
      enabled: tokenId !== undefined,
    },
  });
}

/**
 * Check if Heirloom contract is approved for all tokens
 * @param {string} ownerAddress - Token owner address
 */
export function useIsHeirloomApproved(ownerAddress) {
  return useReadContract({
    address: HEIRLOOM_CONTRACTS.sentienceModule1,
    abi: SENTIENCE_MODULE_ABI,
    functionName: 'isApprovedForAll',
    args: ownerAddress ? [ownerAddress, HEIRLOOM_CONTRACTS.heirloom] : undefined,
    chainId: HEIRLOOM_CHAIN_ID,
    query: {
      enabled: !!ownerAddress,
    },
  });
}

/**
 * Get mint cost in ETH
 */
export function useMintCost() {
  return useReadContract({
    address: HEIRLOOM_CONTRACTS.sentienceModule1,
    abi: SENTIENCE_MODULE_ABI,
    functionName: 'ethCost',
    chainId: HEIRLOOM_CHAIN_ID,
  });
}

/**
 * Get total supply of minted NFTs
 */
export function useTotalSupply() {
  return useReadContract({
    address: HEIRLOOM_CONTRACTS.sentienceModule1,
    abi: SENTIENCE_MODULE_ABI,
    functionName: 'totalSupply',
    chainId: HEIRLOOM_CHAIN_ID,
  });
}

/**
 * Get max supply of NFTs
 */
export function useMaxSupply() {
  return useReadContract({
    address: HEIRLOOM_CONTRACTS.sentienceModule1,
    abi: SENTIENCE_MODULE_ABI,
    functionName: 'maxSupply',
    chainId: HEIRLOOM_CHAIN_ID,
  });
}

/**
 * Get token URI for metadata
 * @param {bigint|string} tokenId - Token ID
 */
export function useTokenURI(tokenId) {
  return useReadContract({
    address: HEIRLOOM_CONTRACTS.sentienceModule1,
    abi: SENTIENCE_MODULE_ABI,
    functionName: 'tokenURI',
    args: tokenId !== undefined ? [BigInt(tokenId)] : undefined,
    chainId: HEIRLOOM_CHAIN_ID,
    query: {
      enabled: tokenId !== undefined,
    },
  });
}

// ============================================================================
// WRITE HOOKS - Heirloom Contract
// ============================================================================

/**
 * Set module configuration (beneficiary and timer)
 * Must be called by NFT owner after approving Heirloom contract
 *
 * @returns {object} { setModule, hash, isPending, isConfirming, isSuccess, error }
 */
export function useSetModule() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const setModule = (descendantModule, moduleId, timerSeconds, beneficiary) => {
    return writeContract({
      address: HEIRLOOM_CONTRACTS.heirloom,
      abi: HEIRLOOM_ABI,
      functionName: 'setModule',
      args: [descendantModule, BigInt(moduleId), BigInt(timerSeconds), beneficiary],
      chainId: HEIRLOOM_CHAIN_ID,
    });
  };

  return { setModule, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * Reset module timer (proof of life)
 * Must be called by NFT owner before timer expires
 *
 * @returns {object} { resetTimer, hash, isPending, isConfirming, isSuccess, error }
 */
export function useResetModuleTimer() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const resetTimer = (descendantModule, moduleId, newTimerSeconds) => {
    return writeContract({
      address: HEIRLOOM_CONTRACTS.heirloom,
      abi: HEIRLOOM_ABI,
      functionName: 'resetModuleTimer',
      args: [descendantModule, BigInt(moduleId), BigInt(newTimerSeconds)],
      chainId: HEIRLOOM_CHAIN_ID,
    });
  };

  return { resetTimer, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * Claim module as beneficiary
 * Can only be called after timer expires and before claimed
 *
 * @returns {object} { claimModule, hash, isPending, isConfirming, isSuccess, error }
 */
export function useClaimModule() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const claimModule = (descendantModule, moduleId) => {
    return writeContract({
      address: HEIRLOOM_CONTRACTS.heirloom,
      abi: HEIRLOOM_ABI,
      functionName: 'claimModule',
      args: [descendantModule, BigInt(moduleId)],
      chainId: HEIRLOOM_CHAIN_ID,
    });
  };

  return { claimModule, hash, isPending, isConfirming, isSuccess, error };
}

// ============================================================================
// WRITE HOOKS - SentienceModule NFT Contract
// ============================================================================

/**
 * Mint a new SentienceModule NFT
 *
 * @returns {object} { mint, hash, isPending, isConfirming, isSuccess, error }
 */
export function useMintSentienceNFT() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const mint = (toAddress, value) => {
    return writeContract({
      address: HEIRLOOM_CONTRACTS.sentienceModule1,
      abi: SENTIENCE_MODULE_ABI,
      functionName: 'mint',
      args: [toAddress],
      chainId: HEIRLOOM_CHAIN_ID,
      value: value || 0n,
    });
  };

  return { mint, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * Approve Heirloom contract to manage all NFTs
 * Required before setModule can be called
 *
 * @returns {object} { approve, hash, isPending, isConfirming, isSuccess, error }
 */
export function useApproveHeirloom() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const approve = (approved = true) => {
    return writeContract({
      address: HEIRLOOM_CONTRACTS.sentienceModule1,
      abi: SENTIENCE_MODULE_ABI,
      functionName: 'setApprovalForAll',
      args: [HEIRLOOM_CONTRACTS.heirloom, approved],
      chainId: HEIRLOOM_CHAIN_ID,
    });
  };

  return { approve, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * Transfer NFT to another address
 *
 * @returns {object} { transfer, hash, isPending, isConfirming, isSuccess, error }
 */
export function useTransferSentienceNFT() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const transfer = (from, to, tokenId) => {
    return writeContract({
      address: HEIRLOOM_CONTRACTS.sentienceModule1,
      abi: SENTIENCE_MODULE_ABI,
      functionName: 'safeTransferFrom',
      args: [from, to, BigInt(tokenId)],
      chainId: HEIRLOOM_CHAIN_ID,
    });
  };

  return { transfer, hash, isPending, isConfirming, isSuccess, error };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Format seconds to human readable duration
 * @param {number} seconds - Duration in seconds
 * @returns {string} Formatted string like "30 days" or "12 hours"
 */
export function formatDuration(seconds) {
  if (seconds <= 0) return 'Expired';

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else {
    return `${minutes}m`;
  }
}

/**
 * Calculate time remaining until timestamp
 * @param {number} endTimestamp - Unix timestamp in seconds
 * @returns {number} Seconds remaining (negative if past)
 */
export function getTimeRemaining(endTimestamp) {
  const now = Math.floor(Date.now() / 1000);
  return endTimestamp - now;
}

/**
 * Check if vault is claimable (expired but not claimed)
 * @param {number} endTimestamp - Unix timestamp in seconds
 * @param {boolean} claimed - Whether already claimed
 * @returns {boolean}
 */
export function isVaultClaimable(endTimestamp, claimed) {
  if (claimed) return false;
  return getTimeRemaining(endTimestamp) <= 0;
}

/**
 * Get vault status
 * @param {object} vault - Vault object with endTimestamp, claimed, isConfigured
 * @returns {string} 'unconfigured' | 'active' | 'expired' | 'claimed'
 */
export function getVaultStatus(vault) {
  if (!vault.isConfigured) return 'unconfigured';
  if (vault.claimed) return 'claimed';
  if (getTimeRemaining(vault.endTimestamp) <= 0) return 'expired';
  return 'active';
}

/**
 * Truncate an Ethereum address for display
 * @param {string} address - Full Ethereum address
 * @param {number} startChars - Characters to show at start (default 6)
 * @param {number} endChars - Characters to show at end (default 4)
 * @returns {string} Truncated address like "0x1234...5678"
 */
export function truncateAddress(address, startChars = 6, endChars = 4) {
  if (!address) return 'Unknown';
  if (address.length <= startChars + endChars) return address;
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
}

// Export constants for external use
export { HEIRLOOM_CONTRACTS, HEIRLOOM_CHAIN_ID };
