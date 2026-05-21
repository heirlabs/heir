/**
 * Base Network Contract Configuration
 * 
 * Update these addresses after deploying to Base Sepolia or Mainnet
 */

// Base Sepolia Testnet (chainId: 84532)
export const BASE_SEPOLIA_CONTRACTS = {
  chainId: 84532,
  chainName: 'Base Sepolia',
  rpcUrl: 'https://sepolia.base.org',
  blockExplorer: 'https://sepolia.basescan.org',
  
  // Contract addresses - UPDATE AFTER DEPLOYMENT
  heirToken: null, // MockHeirToken address
  heirStaking: null, // HeirStaking address
  heirEstate: null, // HeirEstate address
  
  // Set to true once contracts are deployed and verified
  isDeployed: false,
};

// Base Mainnet (chainId: 8453)
export const BASE_MAINNET_CONTRACTS = {
  chainId: 8453,
  chainName: 'Base',
  rpcUrl: 'https://mainnet.base.org',
  blockExplorer: 'https://basescan.org',
  
  // Contract addresses - UPDATE AFTER DEPLOYMENT
  heirToken: null, // Wormhole-bridged $HEIR address
  heirStaking: null, // HeirStaking address
  heirEstate: null, // HeirEstate address
  
  // Set to true once contracts are deployed and verified
  isDeployed: false,
};

// Get contracts for current environment
export function getBaseContracts(isTestnet = true) {
  return isTestnet ? BASE_SEPOLIA_CONTRACTS : BASE_MAINNET_CONTRACTS;
}

// Check if Base contracts are available
export function isBaseAvailable(isTestnet = true) {
  const contracts = getBaseContracts(isTestnet);
  return contracts.isDeployed && contracts.heirStaking && contracts.heirEstate;
}
