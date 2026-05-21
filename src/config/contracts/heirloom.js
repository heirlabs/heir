/**
 * Heirloom Protocol (v1 Legacy Vaults) Configuration
 *
 * This configuration defines the contract addresses and ABIs for the
 * ERC6551-based inheritance protocol deployed on Base mainnet.
 */

// Base mainnet chain ID
export const HEIRLOOM_CHAIN_ID = 8453;

// Contract addresses on Base mainnet
export const HEIRLOOM_CONTRACTS = {
  chainId: 8453,
  chainName: 'Base',
  rpcUrl: 'https://mainnet.base.org',
  blockExplorer: 'https://basescan.org',

  // SentienceModule1 - ERC721 NFT that users mint to create vaults
  sentienceModule1: '0xFB3a1745e9dDb9bd40a3f395bc76C4fd1A85c96c',

  // Heirloom - Manager contract for inheritance configuration
  heirloom: '0x75eceD356f06050caD25EF38f9487fcA9989488A',

  // ERC6551 Registry - Creates Token Bound Accounts for NFTs
  erc6551Registry: '0x34773E620cDCBFf1eE05D46feeFFfF34aaa01854',

  // Module Factory - Factory for creating new modules
  moduleFactory: '0x0EF37De6a2dE907253f1979fD4fE86785dcba888',

  isDeployed: true,
};

// Subgraph configuration - uses existing env vars
export const HEIRLOOM_SUBGRAPH = {
  url: import.meta.env.VITE_GRAPHQL_BASE_URI,
  apiKey: import.meta.env.VITE_GRAPH_API_KEY,
};

// Heirloom Manager Contract ABI
export const HEIRLOOM_ABI = [
  {
    inputs: [
      { internalType: 'address', name: '_descendantModule0', type: 'address' },
      { internalType: 'address', name: '_descendantModule1', type: 'address' },
      { internalType: 'address', name: '_descendantModule2', type: 'address' },
      { internalType: 'address', name: '_descendantModule3', type: 'address' },
      { internalType: 'address', name: '_descendantModule4', type: 'address' },
    ],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  { inputs: [], name: 'ReentrancyGuardReentrantCall', type: 'error' },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: '_descendantModule', type: 'address' },
      { indexed: true, internalType: 'uint256', name: '_moduleId', type: 'uint256' },
      { indexed: false, internalType: 'address', name: '_previousBeneficiary', type: 'address' },
      { indexed: false, internalType: 'address', name: '_newBeneficiary', type: 'address' },
    ],
    name: 'ModuleBenefiaryReplaced',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: '_descendantModule', type: 'address' },
      { indexed: true, internalType: 'uint256', name: '_moduleId', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: '_timer', type: 'uint256' },
    ],
    name: 'ModuleCanceled',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: '_descendantModule', type: 'address' },
      { indexed: true, internalType: 'uint256', name: '_moduleId', type: 'uint256' },
      { indexed: false, internalType: 'address', name: '_beneficiary', type: 'address' },
    ],
    name: 'ModuleClaimed',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: '_descendantModule', type: 'address' },
      { indexed: true, internalType: 'uint256', name: '_moduleId', type: 'uint256' },
      { indexed: false, internalType: 'uint256', name: '_timer', type: 'uint256' },
    ],
    name: 'ModuleReset',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: '_descendantModule', type: 'address' },
      { indexed: true, internalType: 'uint256', name: '_moduleId', type: 'uint256' },
      { indexed: false, internalType: 'address', name: '_beneficiary', type: 'address' },
      { indexed: false, internalType: 'uint256', name: '_timer', type: 'uint256' },
    ],
    name: 'ModuleSet',
    type: 'event',
  },
  {
    inputs: [
      { internalType: 'address', name: '_descendantModule', type: 'address' },
      { internalType: 'uint256', name: '_moduleId', type: 'uint256' },
    ],
    name: 'claimModule',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'descendantModule0',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'descendantModule1',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'descendantModule2',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'descendantModule3',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'descendantModule4',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '_descendantModule', type: 'address' },
      { internalType: 'uint256', name: '_moduleId', type: 'uint256' },
      { internalType: 'uint256', name: '_timer', type: 'uint256' },
    ],
    name: 'resetModuleTimer',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '_descendantModule', type: 'address' },
      { internalType: 'uint256', name: '_moduleId', type: 'uint256' },
      { internalType: 'uint256', name: '_timer', type: 'uint256' },
      { internalType: 'address', name: '_beneficiary', type: 'address' },
    ],
    name: 'setModule',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '_descendantModule', type: 'address' },
      { internalType: 'uint256', name: '_moduleId', type: 'uint256' },
    ],
    name: 'viewModuleInformation',
    outputs: [
      { internalType: 'address', name: '', type: 'address' },
      { internalType: 'uint256', name: '', type: 'uint256' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
];

// SentienceModule1 (ERC721) ABI - only the functions we need
export const SENTIENCE_MODULE_ABI = [
  {
    inputs: [
      { internalType: 'string', name: '_name', type: 'string' },
      { internalType: 'string', name: '_symbol', type: 'string' },
      { internalType: 'uint256', name: '_maxSupply', type: 'uint256' },
      { internalType: 'uint256', name: '_tokenCost', type: 'uint256' },
      { internalType: 'uint256', name: '_ethCost', type: 'uint256' },
      { internalType: 'string', name: '_URI', type: 'string' },
      { internalType: 'uint256', name: '_maxMintPerWallet', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'owner', type: 'address' },
      { indexed: true, internalType: 'address', name: 'approved', type: 'address' },
      { indexed: true, internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'Approval',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'owner', type: 'address' },
      { indexed: true, internalType: 'address', name: 'operator', type: 'address' },
      { indexed: false, internalType: 'bool', name: 'approved', type: 'bool' },
    ],
    name: 'ApprovalForAll',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'from', type: 'address' },
      { indexed: true, internalType: 'address', name: 'to', type: 'address' },
      { indexed: true, internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'Transfer',
    type: 'event',
  },
  {
    inputs: [{ internalType: 'address', name: 'owner', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'ethCost',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'tokenId', type: 'uint256' }],
    name: 'getApproved',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'owner', type: 'address' },
      { internalType: 'address', name: 'operator', type: 'address' },
    ],
    name: 'isApprovedForAll',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'maxMintPerWallet',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'maxSupply',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'to', type: 'address' }],
    name: 'mint',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'name',
    outputs: [{ internalType: 'string', name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'tokenId', type: 'uint256' }],
    name: 'ownerOf',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'operator', type: 'address' },
      { internalType: 'bool', name: 'approved', type: 'bool' },
    ],
    name: 'setApprovalForAll',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'symbol',
    outputs: [{ internalType: 'string', name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'tokenCost',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'tokenId', type: 'uint256' }],
    name: 'tokenURI',
    outputs: [{ internalType: 'string', name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'totalSupply',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'from', type: 'address' },
      { internalType: 'address', name: 'to', type: 'address' },
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'transferFrom',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'from', type: 'address' },
      { internalType: 'address', name: 'to', type: 'address' },
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'safeTransferFrom',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'from', type: 'address' },
      { internalType: 'address', name: 'to', type: 'address' },
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
      { internalType: 'bytes', name: 'data', type: 'bytes' },
    ],
    name: 'safeTransferFrom',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'to', type: 'address' },
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'approve',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
];

// ERC6551 Registry ABI - for getting Token Bound Account addresses
export const ERC6551_REGISTRY_ABI = [
  {
    anonymous: false,
    inputs: [
      { indexed: false, internalType: 'address', name: 'account', type: 'address' },
      { indexed: true, internalType: 'address', name: 'implementation', type: 'address' },
      { indexed: false, internalType: 'bytes32', name: 'salt', type: 'bytes32' },
      { indexed: false, internalType: 'uint256', name: 'chainId', type: 'uint256' },
      { indexed: true, internalType: 'address', name: 'tokenContract', type: 'address' },
      { indexed: true, internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'ERC6551AccountCreated',
    type: 'event',
  },
  {
    inputs: [
      { internalType: 'address', name: 'implementation', type: 'address' },
      { internalType: 'bytes32', name: 'salt', type: 'bytes32' },
      { internalType: 'uint256', name: 'chainId', type: 'uint256' },
      { internalType: 'address', name: 'tokenContract', type: 'address' },
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'account',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'implementation', type: 'address' },
      { internalType: 'bytes32', name: 'salt', type: 'bytes32' },
      { internalType: 'uint256', name: 'chainId', type: 'uint256' },
      { internalType: 'address', name: 'tokenContract', type: 'address' },
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'createAccount',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
];
