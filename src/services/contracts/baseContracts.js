/**
 * Base Network Contract Service
 * 
 * Wagmi hooks for interacting with HEIR contracts on Base
 */

import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'viem';
import { BASE_SEPOLIA_CONTRACTS, BASE_MAINNET_CONTRACTS, isBaseAvailable } from '../../config/contracts/base';

// ============================================
// Contract ABIs (minimal - only what we need)
// ============================================

export const HEIR_STAKING_ABI = [
  // Read functions
  {
    name: 'getStakePosition',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'user', type: 'address' }],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'amount', type: 'uint256' },
          { name: 'tier', type: 'uint8' },
          { name: 'startTime', type: 'uint256' },
          { name: 'lastClaimTime', type: 'uint256' },
          { name: 'accruedRewards', type: 'uint256' }
        ]
      }
    ]
  },
  {
    name: 'getPendingRewards',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'user', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'getPoolStats',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      { name: '_totalStaked', type: 'uint256' },
      { name: '_totalStakers', type: 'uint256' },
      { name: '_totalRewardsPaid', type: 'uint256' },
      { name: '_rewardPool', type: 'uint256' }
    ]
  },
  {
    name: 'getTierAPY',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tier', type: 'uint8' }],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'tierConfigs',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: '', type: 'uint8' }],
    outputs: [
      { name: 'minStake', type: 'uint256' },
      { name: 'maxStake', type: 'uint256' },
      { name: 'apyBps', type: 'uint256' },
      { name: 'name', type: 'string' }
    ]
  },
  // Write functions
  {
    name: 'stake',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'amount', type: 'uint256' }],
    outputs: []
  },
  {
    name: 'unstake',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'amount', type: 'uint256' }],
    outputs: []
  },
  {
    name: 'claimRewards',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [],
    outputs: []
  }
];

export const HEIR_ESTATE_ABI = [
  // Read functions
  {
    name: 'getEstate',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'estateId', type: 'uint256' }],
    outputs: [
      { name: 'owner', type: 'address' },
      { name: 'lastActive', type: 'uint256' },
      { name: 'inactivityPeriod', type: 'uint256' },
      { name: 'gracePeriod', type: 'uint256' },
      { name: 'totalValue', type: 'uint256' },
      { name: 'isLocked', type: 'bool' },
      { name: 'isClaimable', type: 'bool' },
      { name: 'beneficiaryCount', type: 'uint256' }
    ]
  },
  {
    name: 'getOwnerEstates',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ name: '', type: 'uint256[]' }]
  },
  {
    name: 'isInDanger',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'estateId', type: 'uint256' }],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    name: 'getTimeUntilClaimable',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'estateId', type: 'uint256' }],
    outputs: [{ name: '', type: 'uint256' }]
  },
  // Write functions
  {
    name: 'createEstate',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'inactivityPeriod', type: 'uint256' },
      { name: 'gracePeriod', type: 'uint256' },
      { name: 'ownerEmailHash', type: 'string' }
    ],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'checkIn',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'estateId', type: 'uint256' }],
    outputs: []
  },
  {
    name: 'addBeneficiary',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'estateId', type: 'uint256' },
      { name: 'wallet', type: 'address' },
      { name: 'emailHash', type: 'string' },
      { name: 'sharePercent', type: 'uint256' }
    ],
    outputs: []
  }
];

export const ERC20_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  }
];

// ============================================
// Helper Functions
// ============================================

const TIER_NAMES = ['Gold', 'Titanium', 'Infinite'];

export function getTierName(tierIndex) {
  return TIER_NAMES[tierIndex] || 'Unknown';
}

export function formatTokenAmount(amount, decimals = 18) {
  if (!amount) return '0';
  return formatEther(amount);
}

export function parseTokenAmount(amount, decimals = 18) {
  if (!amount) return BigInt(0);
  return parseEther(amount.toString());
}

// ============================================
// Staking Hooks
// ============================================

/**
 * Get user's staking position
 */
export function useStakePosition(address, chainId = 84532) {
  const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
  
  return useReadContract({
    address: contracts.heirStaking,
    abi: HEIR_STAKING_ABI,
    functionName: 'getStakePosition',
    args: address ? [address] : undefined,
    enabled: !!address && !!contracts.heirStaking,
    chainId: contracts.chainId,
  });
}

/**
 * Get user's pending rewards
 */
export function usePendingRewards(address, chainId = 84532) {
  const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
  
  return useReadContract({
    address: contracts.heirStaking,
    abi: HEIR_STAKING_ABI,
    functionName: 'getPendingRewards',
    args: address ? [address] : undefined,
    enabled: !!address && !!contracts.heirStaking,
    chainId: contracts.chainId,
  });
}

/**
 * Get pool statistics
 */
export function usePoolStats(chainId = 84532) {
  const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
  
  return useReadContract({
    address: contracts.heirStaking,
    abi: HEIR_STAKING_ABI,
    functionName: 'getPoolStats',
    enabled: !!contracts.heirStaking,
    chainId: contracts.chainId,
  });
}

/**
 * Get tier configuration
 */
export function useTierConfig(tierIndex, chainId = 84532) {
  const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
  
  return useReadContract({
    address: contracts.heirStaking,
    abi: HEIR_STAKING_ABI,
    functionName: 'tierConfigs',
    args: [tierIndex],
    enabled: tierIndex !== undefined && !!contracts.heirStaking,
    chainId: contracts.chainId,
  });
}

/**
 * Stake tokens
 */
export function useStake() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const stake = async (amount, chainId = 84532) => {
    const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
    if (!contracts.heirStaking) throw new Error('Staking contract not deployed');
    
    return writeContract({
      address: contracts.heirStaking,
      abi: HEIR_STAKING_ABI,
      functionName: 'stake',
      args: [parseTokenAmount(amount)],
      chainId: contracts.chainId,
    });
  };

  return { stake, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * Unstake tokens
 */
export function useUnstake() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const unstake = async (amount, chainId = 84532) => {
    const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
    if (!contracts.heirStaking) throw new Error('Staking contract not deployed');
    
    return writeContract({
      address: contracts.heirStaking,
      abi: HEIR_STAKING_ABI,
      functionName: 'unstake',
      args: [parseTokenAmount(amount)],
      chainId: contracts.chainId,
    });
  };

  return { unstake, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * Claim rewards
 */
export function useClaimRewards() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const claim = async (chainId = 84532) => {
    const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
    if (!contracts.heirStaking) throw new Error('Staking contract not deployed');
    
    return writeContract({
      address: contracts.heirStaking,
      abi: HEIR_STAKING_ABI,
      functionName: 'claimRewards',
      chainId: contracts.chainId,
    });
  };

  return { claim, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * Approve token spending
 */
export function useApproveToken() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const approve = async (amount, chainId = 84532) => {
    const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
    if (!contracts.heirToken || !contracts.heirStaking) {
      throw new Error('Contracts not deployed');
    }
    
    return writeContract({
      address: contracts.heirToken,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [contracts.heirStaking, parseTokenAmount(amount)],
      chainId: contracts.chainId,
    });
  };

  return { approve, hash, isPending, isConfirming, isSuccess, error };
}

/**
 * Check token allowance
 */
export function useTokenAllowance(owner, chainId = 84532) {
  const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
  
  return useReadContract({
    address: contracts.heirToken,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: owner && contracts.heirStaking ? [owner, contracts.heirStaking] : undefined,
    enabled: !!owner && !!contracts.heirToken && !!contracts.heirStaking,
    chainId: contracts.chainId,
  });
}

/**
 * Get token balance
 */
export function useTokenBalance(address, chainId = 84532) {
  const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
  
  return useReadContract({
    address: contracts.heirToken,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    enabled: !!address && !!contracts.heirToken,
    chainId: contracts.chainId,
  });
}

// ============================================
// Estate Hooks
// ============================================

/**
 * Get user's estates
 */
export function useOwnerEstates(address, chainId = 84532) {
  const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
  
  return useReadContract({
    address: contracts.heirEstate,
    abi: HEIR_ESTATE_ABI,
    functionName: 'getOwnerEstates',
    args: address ? [address] : undefined,
    enabled: !!address && !!contracts.heirEstate,
    chainId: contracts.chainId,
  });
}

/**
 * Get estate details
 */
export function useEstate(estateId, chainId = 84532) {
  const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
  
  return useReadContract({
    address: contracts.heirEstate,
    abi: HEIR_ESTATE_ABI,
    functionName: 'getEstate',
    args: estateId !== undefined ? [estateId] : undefined,
    enabled: estateId !== undefined && !!contracts.heirEstate,
    chainId: contracts.chainId,
  });
}

/**
 * Check if estate is in danger (past inactivity period)
 */
export function useEstateInDanger(estateId, chainId = 84532) {
  const contracts = chainId === 8453 ? BASE_MAINNET_CONTRACTS : BASE_SEPOLIA_CONTRACTS;
  
  return useReadContract({
    address: contracts.heirEstate,
    abi: HEIR_ESTATE_ABI,
    functionName: 'isInDanger',
    args: estateId !== undefined ? [estateId] : undefined,
    enabled: estateId !== undefined && !!contracts.heirEstate,
    chainId: contracts.chainId,
  });
}

// Export contract addresses for external use
export { BASE_SEPOLIA_CONTRACTS, BASE_MAINNET_CONTRACTS, isBaseAvailable };
