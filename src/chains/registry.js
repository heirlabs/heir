/**
 * Chain Registry
 *
 * Central registry for all supported blockchain networks.
 * Maps chain IDs to their configurations and adapter classes.
 */

/**
 * Chain configurations for all supported networks
 * @type {Object.<string, import('./types').ChainConfig>}
 */
export const CHAIN_CONFIGS = {
  solana: {
    id: 'solana',
    name: 'Solana',
    logo: '◎',
    currency: 'SOL',
    language: 'Rust (Anchor)',
    rpcUrl: import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
    explorerUrl: 'https://solscan.io',
    colors: {
      primary: '#9945FF',
      secondary: '#14F195',
      gradient: 'linear-gradient(135deg, #9945FF 0%, #14F195 100%)'
    },
    status: 'production',
    features: ['staking', 'ai-agent', 'workspace', 'portfolio', 'estate', 'rwa'],
    contracts: {
      stakingProgram: import.meta.env.VITE_STAKING_PROGRAM_ID || '4x2F7kaJ66og63Hq31G1ddtmNV5uJMt8ys8v2Ewtt9CZ',
      swapProgram: import.meta.env.VITE_SWAP_PROGRAM_ID || '5pmceM9vG9gpLCM8W7wTC92m8GsXnZEpE7wmbbHpFUeT',
      estateProgram: import.meta.env.VITE_ESTATE_PROGRAM_ID,
      heirMint: import.meta.env.VITE_HEIR_MINT || 'DefAiyqJJP9U9nB3n8sjXBHpPckXFHBtw7qzPn9tq1m'
    }
  },

  'solana-devnet': {
    id: 'solana-devnet',
    name: 'Solana Devnet',
    logo: '◎',
    currency: 'SOL',
    language: 'Rust (Anchor)',
    rpcUrl: import.meta.env.VITE_SOLANA_DEVNET_RPC_URL || 'https://api.devnet.solana.com',
    explorerUrl: 'https://solscan.io?cluster=devnet',
    colors: {
      primary: '#9945FF',
      secondary: '#14F195',
      gradient: 'linear-gradient(135deg, #9945FF 0%, #14F195 100%)'
    },
    status: 'beta',
    features: ['staking', 'ai-agent', 'workspace', 'portfolio', 'estate', 'rwa'],
    contracts: {
      stakingProgram: import.meta.env.VITE_STAKING_PROGRAM_ID_DEVNET,
      swapProgram: import.meta.env.VITE_SWAP_PROGRAM_ID_DEVNET,
      estateProgram: import.meta.env.VITE_ESTATE_PROGRAM_ID_DEVNET,
      heirMint: import.meta.env.VITE_HEIR_MINT_DEVNET
    }
  },

  ethereum: {
    id: 'ethereum',
    name: 'Ethereum',
    logo: 'Ξ',
    currency: 'ETH',
    language: 'Solidity',
    chainId: 1,
    rpcUrl: import.meta.env.VITE_ETHEREUM_RPC_URL || 'https://eth.llamarpc.com',
    explorerUrl: 'https://etherscan.io',
    colors: {
      primary: '#627EEA',
      secondary: '#C9B8FF',
      gradient: 'linear-gradient(135deg, #627EEA 0%, #C9B8FF 100%)'
    },
    status: 'beta',
    features: ['staking', 'portfolio'],
    contracts: {
      staking: import.meta.env.VITE_HEIR_STAKING_ETH,
      token: import.meta.env.VITE_HEIR_TOKEN_ETH
    }
  },

  base: {
    id: 'base',
    name: 'Base',
    logo: '🔵',
    currency: 'ETH',
    language: 'Solidity',
    chainId: 8453,
    rpcUrl: import.meta.env.VITE_BASE_RPC_URL || 'https://mainnet.base.org',
    explorerUrl: 'https://basescan.org',
    colors: {
      primary: '#0052FF',
      secondary: '#00D4FF',
      gradient: 'linear-gradient(135deg, #0052FF 0%, #00D4FF 100%)'
    },
    status: 'beta',
    features: ['staking', 'portfolio', 'estate'],
    contracts: {
      staking: import.meta.env.VITE_HEIR_STAKING_BASE,
      token: import.meta.env.VITE_HEIR_TOKEN_BASE,
      estate: import.meta.env.VITE_HEIR_ESTATE_BASE
    }
  },

  'base-sepolia': {
    id: 'base-sepolia',
    name: 'Base Sepolia',
    logo: '🔵',
    currency: 'ETH',
    language: 'Solidity',
    chainId: 84532,
    rpcUrl: import.meta.env.VITE_BASE_SEPOLIA_RPC_URL || 'https://sepolia.base.org',
    explorerUrl: 'https://sepolia.basescan.org',
    colors: {
      primary: '#0052FF',
      secondary: '#00D4FF',
      gradient: 'linear-gradient(135deg, #0052FF 0%, #00D4FF 100%)'
    },
    status: 'beta',
    features: ['staking', 'portfolio', 'estate'],
    contracts: {
      staking: import.meta.env.VITE_HEIR_STAKING_BASE_SEPOLIA,
      token: import.meta.env.VITE_HEIR_TOKEN_BASE_SEPOLIA,
      estate: import.meta.env.VITE_HEIR_ESTATE_BASE_SEPOLIA
    }
  },

  polygon: {
    id: 'polygon',
    name: 'Polygon',
    logo: '⬡',
    currency: 'MATIC',
    language: 'Solidity',
    chainId: 137,
    rpcUrl: import.meta.env.VITE_POLYGON_RPC_URL || 'https://polygon-rpc.com',
    explorerUrl: 'https://polygonscan.com',
    colors: {
      primary: '#8247E5',
      secondary: '#A982ED',
      gradient: 'linear-gradient(135deg, #8247E5 0%, #A982ED 100%)'
    },
    status: 'planned',
    features: ['staking', 'portfolio'],
    contracts: {
      staking: import.meta.env.VITE_HEIR_STAKING_POLYGON,
      token: import.meta.env.VITE_HEIR_TOKEN_POLYGON
    }
  },

  avalanche: {
    id: 'avalanche',
    name: 'Avalanche',
    logo: '🔺',
    currency: 'AVAX',
    language: 'Solidity',
    chainId: 43114,
    rpcUrl: import.meta.env.VITE_AVALANCHE_RPC_URL || 'https://api.avax.network/ext/bc/C/rpc',
    explorerUrl: 'https://snowtrace.io',
    colors: {
      primary: '#E84142',
      secondary: '#FF6B6B',
      gradient: 'linear-gradient(135deg, #E84142 0%, #FF6B6B 100%)'
    },
    status: 'planned',
    features: ['staking', 'portfolio'],
    contracts: {
      staking: import.meta.env.VITE_HEIR_STAKING_AVAX,
      token: import.meta.env.VITE_HEIR_TOKEN_AVAX
    }
  },

  ton: {
    id: 'ton',
    name: 'TON',
    logo: '💎',
    currency: 'TON',
    language: 'FunC',
    rpcUrl: import.meta.env.VITE_TON_RPC_URL || 'https://toncenter.com/api/v2/jsonRPC',
    explorerUrl: 'https://tonscan.org',
    colors: {
      primary: '#0088CC',
      secondary: '#29B6F6',
      gradient: 'linear-gradient(135deg, #0088CC 0%, #29B6F6 100%)'
    },
    status: 'coming-soon',
    features: ['staking', 'portfolio'],
    contracts: {
      staking: import.meta.env.VITE_HEIR_STAKING_TON,
      jetton: import.meta.env.VITE_HEIR_JETTON_TON
    }
  },

  'ton-testnet': {
    id: 'ton-testnet',
    name: 'TON Testnet',
    logo: '💎',
    currency: 'TON',
    language: 'FunC',
    rpcUrl: import.meta.env.VITE_TON_TESTNET_RPC_URL || 'https://testnet.toncenter.com/api/v2/jsonRPC',
    explorerUrl: 'https://testnet.tonscan.org',
    colors: {
      primary: '#0088CC',
      secondary: '#29B6F6',
      gradient: 'linear-gradient(135deg, #0088CC 0%, #29B6F6 100%)'
    },
    status: 'coming-soon',
    features: ['staking', 'portfolio'],
    contracts: {
      staking: import.meta.env.VITE_HEIR_STAKING_TON_TESTNET,
      jetton: import.meta.env.VITE_HEIR_JETTON_TON_TESTNET
    }
  }
};

/**
 * Lazy-loaded adapter registry
 * Adapters are loaded dynamically to avoid bundling unused chains
 * @type {Object.<string, Function>}
 */
const ADAPTER_LOADERS = {
  solana: () => import('./solana/adapter').then(m => m.SolanaAdapter),
  'solana-devnet': () => import('./solana/adapter').then(m => m.SolanaAdapter),
  ethereum: () => import('./evm/adapter').then(m => m.EVMAdapter),
  base: () => import('./evm/adapter').then(m => m.EVMAdapter),
  'base-sepolia': () => import('./evm/adapter').then(m => m.EVMAdapter),
  polygon: () => import('./evm/adapter').then(m => m.EVMAdapter),
  avalanche: () => import('./evm/adapter').then(m => m.EVMAdapter),
  ton: () => import('./ton/adapter').then(m => m.TONAdapter),
  'ton-testnet': () => import('./ton/adapter').then(m => m.TONAdapter)
};

/**
 * Cache for instantiated adapters
 * @type {Map<string, import('./types').ChainAdapter>}
 */
const adapterCache = new Map();

/**
 * Get chain adapter instance (lazy loaded and cached)
 * @param {string} chainId - Chain identifier
 * @returns {Promise<import('./types').ChainAdapter>}
 */
export async function getChainAdapter(chainId) {
  // Return cached adapter if available
  if (adapterCache.has(chainId)) {
    return adapterCache.get(chainId);
  }

  const config = CHAIN_CONFIGS[chainId];
  const loader = ADAPTER_LOADERS[chainId];

  if (!config) {
    throw new Error(`Unsupported chain: ${chainId}. Available chains: ${Object.keys(CHAIN_CONFIGS).join(', ')}`);
  }

  if (!loader) {
    throw new Error(`No adapter available for chain: ${chainId}`);
  }

  // Load adapter class dynamically
  const AdapterClass = await loader();

  // Create and cache adapter instance
  const adapter = new AdapterClass(config);
  adapterCache.set(chainId, adapter);

  return adapter;
}

/**
 * Get chain adapter synchronously (must be pre-loaded)
 * @param {string} chainId - Chain identifier
 * @returns {import('./types').ChainAdapter|null}
 */
export function getChainAdapterSync(chainId) {
  return adapterCache.get(chainId) || null;
}

/**
 * Pre-load adapters for specified chains
 * @param {string[]} chainIds - Chain identifiers to pre-load
 * @returns {Promise<void>}
 */
export async function preloadAdapters(chainIds) {
  await Promise.all(chainIds.map(id => getChainAdapter(id)));
}

/**
 * Clear adapter cache (useful for testing or config changes)
 */
export function clearAdapterCache() {
  adapterCache.clear();
}

/**
 * Get all supported chain configurations
 * @returns {import('./types').ChainConfig[]}
 */
export function getAllChains() {
  return Object.values(CHAIN_CONFIGS);
}

/**
 * Get chains filtered by status
 * @param {'production' | 'beta' | 'coming-soon' | 'planned'} status - Chain status
 * @returns {import('./types').ChainConfig[]}
 */
export function getChainsByStatus(status) {
  return Object.values(CHAIN_CONFIGS).filter(c => c.status === status);
}

/**
 * Get all available chains (not 'planned')
 * @returns {import('./types').ChainConfig[]}
 */
export function getAvailableChains() {
  return Object.values(CHAIN_CONFIGS).filter(c => c.status !== 'planned');
}

/**
 * Get production-ready chains
 * @returns {import('./types').ChainConfig[]}
 */
export function getProductionChains() {
  return Object.values(CHAIN_CONFIGS).filter(c => c.status === 'production');
}

/**
 * Get chains by smart contract language
 * @param {string} language - Smart contract language (e.g., 'Solidity', 'Rust (Anchor)', 'FunC')
 * @returns {import('./types').ChainConfig[]}
 */
export function getChainsByLanguage(language) {
  return Object.values(CHAIN_CONFIGS).filter(c => c.language === language);
}

/**
 * Get EVM-compatible chains
 * @returns {import('./types').ChainConfig[]}
 */
export function getEVMChains() {
  return Object.values(CHAIN_CONFIGS).filter(c => c.chainId !== undefined);
}

/**
 * Get chains that support a specific feature
 * @param {string} feature - Feature name ('staking', 'ai-agent', 'workspace', 'portfolio', 'estate', 'rwa')
 * @returns {import('./types').ChainConfig[]}
 */
export function getChainsByFeature(feature) {
  return Object.values(CHAIN_CONFIGS).filter(c => c.features?.includes(feature));
}

/**
 * Get chain configuration by ID
 * @param {string} chainId - Chain identifier
 * @returns {import('./types').ChainConfig|undefined}
 */
export function getChainConfig(chainId) {
  return CHAIN_CONFIGS[chainId];
}

/**
 * Check if a chain is supported
 * @param {string} chainId - Chain identifier
 * @returns {boolean}
 */
export function isChainSupported(chainId) {
  return chainId in CHAIN_CONFIGS;
}

/**
 * Check if a chain is available (not planned)
 * @param {string} chainId - Chain identifier
 * @returns {boolean}
 */
export function isChainAvailable(chainId) {
  const config = CHAIN_CONFIGS[chainId];
  return config ? config.status !== 'planned' : false;
}

/**
 * Get chain by EVM chain ID
 * @param {number} evmChainId - EVM chain ID (e.g., 1 for Ethereum, 8453 for Base)
 * @returns {import('./types').ChainConfig|undefined}
 */
export function getChainByEvmId(evmChainId) {
  return Object.values(CHAIN_CONFIGS).find(c => c.chainId === evmChainId);
}

/**
 * Map of EVM chain IDs to chain config IDs
 * @type {Object.<number, string>}
 */
export const EVM_CHAIN_ID_MAP = Object.entries(CHAIN_CONFIGS)
  .filter(([_, config]) => config.chainId !== undefined)
  .reduce((acc, [id, config]) => {
    acc[config.chainId] = id;
    return acc;
  }, {});

/**
 * Default chain ID for the application
 */
export const DEFAULT_CHAIN_ID = 'solana';

/**
 * Testnet chain IDs
 */
export const TESTNET_CHAIN_IDS = ['solana-devnet', 'base-sepolia', 'ton-testnet'];

/**
 * Mainnet chain IDs
 */
export const MAINNET_CHAIN_IDS = Object.keys(CHAIN_CONFIGS).filter(
  id => !TESTNET_CHAIN_IDS.includes(id)
);

/**
 * Get mainnet equivalent for a testnet chain
 * @param {string} testnetChainId - Testnet chain ID
 * @returns {string|null}
 */
export function getMainnetEquivalent(testnetChainId) {
  const mapping = {
    'solana-devnet': 'solana',
    'base-sepolia': 'base',
    'ton-testnet': 'ton'
  };
  return mapping[testnetChainId] || null;
}

/**
 * Get testnet equivalent for a mainnet chain
 * @param {string} mainnetChainId - Mainnet chain ID
 * @returns {string|null}
 */
export function getTestnetEquivalent(mainnetChainId) {
  const mapping = {
    solana: 'solana-devnet',
    base: 'base-sepolia',
    ton: 'ton-testnet'
  };
  return mapping[mainnetChainId] || null;
}
