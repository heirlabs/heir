/**
 * useLegacyVaults Hook
 *
 * Aggregated hook for fetching and managing legacy vault data.
 * Combines subgraph queries with React Query for caching and automatic refetching.
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppKitAccount, useAppKitNetwork } from '@reown/appkit/react';
import { getCompleteVaultData } from '../services/heirloomSubgraph';
import { HEIRLOOM_CHAIN_ID } from '../services/contracts/heirloomContracts';

/**
 * Main hook for accessing legacy vault data
 *
 * @returns {object} {
 *   ownedVaults: Array - Vaults owned by connected wallet
 *   beneficiaryVaults: Array - Vaults where user is beneficiary
 *   isLoading: boolean
 *   isError: boolean
 *   error: Error | null
 *   refetch: Function - Manually refetch data
 *   invalidate: Function - Invalidate cache and refetch
 *   isCorrectNetwork: boolean - Whether user is on Base
 * }
 */
export function useLegacyVaults() {
  const { address, isConnected } = useAppKitAccount();
  const { caipNetwork } = useAppKitNetwork();
  const queryClient = useQueryClient();

  // Check if user is on the correct network (Base mainnet)
  // caipNetwork.id can be CAIP-2 format "eip155:8453" or just a number
  const currentChainId = (() => {
    if (!caipNetwork?.id) return null;
    if (typeof caipNetwork.id === 'number') return caipNetwork.id;
    if (typeof caipNetwork.id === 'string' && caipNetwork.id.includes(':')) {
      return parseInt(caipNetwork.id.split(':')[1]);
    }
    return parseInt(caipNetwork.id);
  })();
  const isCorrectNetwork = currentChainId === HEIRLOOM_CHAIN_ID;

  // Query for complete vault data
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['legacy-vaults', address],
    queryFn: () => getCompleteVaultData(address),
    enabled: isConnected && !!address && isCorrectNetwork,
    staleTime: 30_000, // Consider data stale after 30 seconds
    refetchInterval: 60_000, // Refetch every minute
    refetchOnWindowFocus: true,
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
  });

  // Function to invalidate cache and trigger refetch
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['legacy-vaults', address] });
  };

  return {
    ownedVaults: data?.ownedVaults || [],
    beneficiaryVaults: data?.beneficiaryVaults || [],
    isLoading: isLoading || isFetching,
    isError,
    error,
    refetch,
    invalidate,
    isCorrectNetwork,
    isConnected,
  };
}

/**
 * Hook for checking if user has any legacy vaults
 * Lighter weight than full useLegacyVaults
 */
export function useHasLegacyVaults() {
  const { ownedVaults, beneficiaryVaults, isLoading, isCorrectNetwork } = useLegacyVaults();

  return {
    hasOwnedVaults: ownedVaults.length > 0,
    hasBeneficiaryVaults: beneficiaryVaults.length > 0,
    hasAnyVaults: ownedVaults.length > 0 || beneficiaryVaults.length > 0,
    totalVaults: ownedVaults.length + beneficiaryVaults.length,
    isLoading,
    isCorrectNetwork,
  };
}

/**
 * Hook for getting a specific owned vault by token ID
 * @param {string} tokenId - Token ID to find
 */
export function useOwnedVault(tokenId) {
  const { ownedVaults, isLoading, isError, error, refetch } = useLegacyVaults();

  const vault = ownedVaults.find(v => v.tokenId === tokenId) || null;

  return {
    vault,
    isLoading,
    isError,
    error,
    refetch,
    exists: !!vault,
  };
}

/**
 * Hook for getting vaults that need attention (expired or unconfigured)
 */
export function useVaultsNeedingAttention() {
  const { ownedVaults, beneficiaryVaults, isLoading } = useLegacyVaults();

  // Unconfigured vaults (owned but no setModule called)
  const unconfiguredVaults = ownedVaults.filter(v => !v.isConfigured);

  // Expired vaults (owned, configured, timer expired but not claimed)
  const expiredOwnedVaults = ownedVaults.filter(v =>
    v.isConfigured && v.isExpired && !v.claimed
  );

  // Claimable vaults (beneficiary vaults that can be claimed)
  const claimableVaults = beneficiaryVaults.filter(v => v.isClaimable);

  return {
    unconfiguredVaults,
    expiredOwnedVaults,
    claimableVaults,
    totalNeedingAttention: unconfiguredVaults.length + expiredOwnedVaults.length + claimableVaults.length,
    isLoading,
  };
}

/**
 * Hook for vault statistics
 */
export function useLegacyVaultStats() {
  const { ownedVaults, beneficiaryVaults, isLoading, isCorrectNetwork } = useLegacyVaults();

  const stats = {
    totalOwned: ownedVaults.length,
    totalBeneficiary: beneficiaryVaults.length,
    configuredVaults: ownedVaults.filter(v => v.isConfigured).length,
    unconfiguredVaults: ownedVaults.filter(v => !v.isConfigured).length,
    activeVaults: ownedVaults.filter(v => v.isConfigured && !v.isExpired && !v.claimed).length,
    expiredVaults: ownedVaults.filter(v => v.isExpired && !v.claimed).length,
    claimedVaults: ownedVaults.filter(v => v.claimed).length,
    claimableAsHeirVaults: beneficiaryVaults.filter(v => v.isClaimable).length,
  };

  return {
    stats,
    isLoading,
    isCorrectNetwork,
  };
}

export default useLegacyVaults;
