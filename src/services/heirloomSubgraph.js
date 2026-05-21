/**
 * Heirloom Subgraph Query Service
 *
 * Provides functions to query the Heirloom subgraph for vault data.
 * Uses native fetch (no Apollo dependency) to keep the implementation simple.
 */

import { HEIRLOOM_SUBGRAPH, HEIRLOOM_CONTRACTS } from '../config/contracts/heirloom';

/**
 * Execute a GraphQL query against the Heirloom subgraph
 * @param {string} query - GraphQL query string
 * @param {object} variables - Query variables
 * @returns {Promise<object>} Query result data
 */
async function querySubgraph(query, variables = {}) {
  const url = HEIRLOOM_SUBGRAPH.url;

  if (!url) {
    throw new Error('Subgraph not configured. Please check your environment settings.');
  }

  const headers = {
    'Content-Type': 'application/json',
  };

  // Add API key if available
  if (HEIRLOOM_SUBGRAPH.apiKey) {
    headers['Authorization'] = `Bearer ${HEIRLOOM_SUBGRAPH.apiKey}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw new Error('Unable to connect to subgraph. Please check your network connection.');
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Subgraph authentication failed. Please check API key configuration.');
    }
    throw new Error(`Subgraph request failed (${response.status}). Please try again.`);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('Invalid response from subgraph. Please try again.');
  }

  if (result.errors && result.errors.length > 0) {
    // Provide user-friendly error message without exposing GraphQL internals
    console.error('GraphQL Error:', result.errors[0]);
    throw new Error('Failed to fetch vault data. Please try again.');
  }

  return result.data;
}

/**
 * Get all SentienceModule NFTs owned by an address
 * @param {string} address - Wallet address
 * @returns {Promise<object>} Holdings for all 5 sentience modules
 */
export async function getUserOwnedNFTs(address) {
  const query = `
    query UserModules($id: String!) {
      holderSentienceOne(id: $id) {
        holdingIds
        holdCount
      }
      holderSentienceTwo(id: $id) {
        holdCount
        holdingIds
      }
      holderSentienceThree(id: $id) {
        holdCount
        holdingIds
      }
      holderSentienceFour(id: $id) {
        holdCount
        holdingIds
      }
      holderSentienceFive(id: $id) {
        holdCount
        holdingIds
      }
    }
  `;

  return querySubgraph(query, { id: address.toLowerCase() });
}

/**
 * Get the Token Bound Account (TBA) address for an NFT
 * @param {string} tokenContract - NFT contract address
 * @param {string|bigint} tokenId - Token ID
 * @returns {Promise<string|null>} TBA address or null if not found
 */
export async function getTBAAddress(tokenContract, tokenId) {
  const query = `
    query GetTBAAddress($tokenContract: String!, $tokenId: String!) {
      erc6551AccountCreateds(
        where: { tokenContract: $tokenContract, tokenId: $tokenId }
        first: 1
      ) {
        account
        tokenId
      }
    }
  `;

  const data = await querySubgraph(query, {
    tokenContract: tokenContract.toLowerCase(),
    tokenId: tokenId.toString(),
  });

  if (data.erc6551AccountCreateds && data.erc6551AccountCreateds.length > 0) {
    return data.erc6551AccountCreateds[0].account;
  }

  return null;
}

/**
 * Get TBA addresses for multiple NFTs in a single query
 * @param {Array<{tokenContract: string, tokenId: string}>} tokens - Array of token info
 * @returns {Promise<Map<string, string>>} Map of tokenId -> TBA address
 */
export async function getBatchTBAAddresses(tokens) {
  if (!tokens || tokens.length === 0) {
    return new Map();
  }

  // Build dynamic query for all tokens
  let queryParts = '';
  tokens.forEach((token, idx) => {
    queryParts += `
      tba${idx}: erc6551AccountCreateds(
        where: { tokenContract: "${token.tokenContract.toLowerCase()}", tokenId: "${token.tokenId}" }
        first: 1
      ) {
        account
        tokenId
      }
    `;
  });

  const query = `query GetBatchTBAAddresses { ${queryParts} }`;

  const data = await querySubgraph(query);

  const result = new Map();
  tokens.forEach((token, idx) => {
    const key = `tba${idx}`;
    if (data[key] && data[key].length > 0) {
      result.set(token.tokenId.toString(), data[key][0].account);
    }
  });

  return result;
}

/**
 * Get all modules where the user is set as beneficiary
 * @param {string} address - Wallet address (beneficiary)
 * @returns {Promise<Array>} Array of module configurations
 */
export async function getBeneficiaryModules(address) {
  const query = `
    query HeirHeirlooms($id: String!) {
      modules(where: { beneficiary: $id }) {
        id
        claimed
        endTimestamp
        moduleId
        descendantModule
        beneficiary
        timer
        blockTimestamp
      }
    }
  `;

  const data = await querySubgraph(query, { id: address.toLowerCase() });
  return data.modules || [];
}

/**
 * Get module configuration for a specific descendant module (TBA)
 * @param {string} descendantAddress - TBA address
 * @returns {Promise<object|null>} Module configuration or null
 */
export async function getModuleByDescendant(descendantAddress) {
  const query = `
    query ModuleByDescendant($descendant: String!) {
      modules(where: { descendantModule: $descendant }, first: 1) {
        id
        moduleId
        beneficiary
        timer
        claimed
        endTimestamp
        blockTimestamp
        descendantModule
      }
    }
  `;

  const data = await querySubgraph(query, { descendant: descendantAddress.toLowerCase() });

  if (data.modules && data.modules.length > 0) {
    return data.modules[0];
  }

  return null;
}

/**
 * Get modules by multiple descendant addresses
 * @param {Array<string>} descendantAddresses - Array of TBA addresses
 * @returns {Promise<Map<string, object>>} Map of descendant address -> module config
 */
export async function getBatchModulesByDescendant(descendantAddresses) {
  if (!descendantAddresses || descendantAddresses.length === 0) {
    return new Map();
  }

  // Build OR filter for all addresses
  const addressList = descendantAddresses.map(addr => `"${addr.toLowerCase()}"`).join(', ');

  const query = `
    query BatchModules {
      modules(where: { descendantModule_in: [${addressList}] }) {
        id
        moduleId
        beneficiary
        timer
        claimed
        endTimestamp
        blockTimestamp
        descendantModule
      }
    }
  `;

  const data = await querySubgraph(query);

  const result = new Map();
  if (data.modules) {
    data.modules.forEach(module => {
      result.set(module.descendantModule.toLowerCase(), module);
    });
  }

  return result;
}

/**
 * Get all ERC6551 accounts created (for debugging/admin)
 * @param {number} first - Number of results to fetch
 * @param {number} skip - Number of results to skip
 * @returns {Promise<Array>} Array of created accounts
 */
export async function getAllERC6551Accounts(first = 100, skip = 0) {
  const query = `
    query GetAll6551Accounts($first: Int!, $skip: Int!) {
      erc6551AccountCreateds(
        orderBy: blockTimestamp
        orderDirection: desc
        first: $first
        skip: $skip
      ) {
        blockTimestamp
        blockNumber
        id
        tokenId
        account
        tokenContract
      }
    }
  `;

  const data = await querySubgraph(query, { first, skip });
  return data.erc6551AccountCreateds || [];
}

/**
 * Aggregate function to get complete vault data for a user
 * This combines owned NFTs with their TBA addresses and module configurations
 * @param {string} address - Wallet address
 * @returns {Promise<{ownedVaults: Array, beneficiaryVaults: Array}>}
 */
export async function getCompleteVaultData(address) {
  // Fetch owned NFTs and beneficiary modules in parallel
  const [ownedNFTsData, beneficiaryModules] = await Promise.all([
    getUserOwnedNFTs(address),
    getBeneficiaryModules(address),
  ]);

  // Collect all owned token IDs across all sentience modules
  const ownedTokens = [];

  // Process holderSentienceOne (the main module on Base)
  if (ownedNFTsData.holderSentienceOne && ownedNFTsData.holderSentienceOne.holdingIds) {
    ownedNFTsData.holderSentienceOne.holdingIds.forEach(tokenId => {
      ownedTokens.push({
        tokenContract: HEIRLOOM_CONTRACTS.sentienceModule1,
        tokenId: tokenId.toString(),
        moduleType: 1,
      });
    });
  }

  // Get TBA addresses for all owned tokens
  const tbaMap = await getBatchTBAAddresses(ownedTokens);

  // Get TBA addresses as array for module lookup
  const tbaAddresses = Array.from(tbaMap.values());

  // Get module configurations for all TBAs
  const moduleMap = await getBatchModulesByDescendant(tbaAddresses);

  // Build complete owned vault objects
  const ownedVaults = ownedTokens.map(token => {
    const tbaAddress = tbaMap.get(token.tokenId);
    const moduleConfig = tbaAddress ? moduleMap.get(tbaAddress.toLowerCase()) : null;

    return {
      tokenId: token.tokenId,
      tokenContract: token.tokenContract,
      moduleType: token.moduleType,
      tbaAddress,
      isConfigured: !!moduleConfig,
      moduleConfig: moduleConfig || null,
      // Computed fields for UI
      beneficiary: moduleConfig?.beneficiary || null,
      endTimestamp: moduleConfig?.endTimestamp ? Number(moduleConfig.endTimestamp) : null,
      claimed: moduleConfig?.claimed || false,
      isExpired: moduleConfig?.endTimestamp ? Number(moduleConfig.endTimestamp) * 1000 < Date.now() : false,
    };
  });

  // Process beneficiary vaults with computed fields
  const beneficiaryVaults = beneficiaryModules.map(module => ({
    ...module,
    endTimestamp: Number(module.endTimestamp),
    isClaimable: Number(module.endTimestamp) * 1000 < Date.now() && !module.claimed,
  }));

  return {
    ownedVaults,
    beneficiaryVaults,
  };
}
