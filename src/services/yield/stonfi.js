// STON.fi Yield Fetcher - TON Blockchain
// Uses DefiLlama API as primary source (tracks TON DeFi protocols)

const TONAPI_URL = 'https://tonapi.io/v2';

// Fallback APY values (conservative estimates)
const FALLBACK_APY = {
  USDe: 12.0,
  USDT: 8.0,
  USDC: 7.5,
  TON: 10.0
};

/**
 * Fetch stablecoin APY from STON.fi via DefiLlama
 * @param {string} asset - Asset symbol (default: USDe)
 * @returns {Promise<{apy: number, protocol: string, asset: string, isFallback: boolean}>}
 */
export async function fetchStonfiYield(asset = 'USDe') {
  try {
    // Fetch from DefiLlama pools endpoint
    const response = await fetch('https://yields.llama.fi/pools', {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`DefiLlama API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.data || !Array.isArray(data.data)) {
      throw new Error('Invalid response structure');
    }

    // Find STON.fi pool for the asset on TON
    // DefiLlama uses "TON" as the chain name
    const pool = data.data.find(p =>
      (p.project === 'ston-fi' || p.project === 'stonfi') &&
      p.chain === 'TON' &&
      p.symbol?.toUpperCase().includes(asset.toUpperCase())
    );

    if (!pool) {
      // Try alternative: look for any TON stablecoin pool
      const altPool = data.data.find(p =>
        p.chain === 'TON' &&
        p.symbol?.toUpperCase().includes(asset.toUpperCase())
      );

      if (altPool) {
        return {
          apy: Number(altPool.apy?.toFixed(2)) || FALLBACK_APY[asset.toUpperCase()],
          apyBase: altPool.apyBase,
          apyReward: altPool.apyReward,
          tvlUsd: altPool.tvlUsd,
          protocol: altPool.project || 'TON DeFi',
          asset: asset,
          chain: 'ton',
          source: 'defillama',
          poolId: altPool.pool,
          isFallback: false,
          lastUpdated: new Date().toISOString()
        };
      }

      throw new Error(`No TON pool found for ${asset}`);
    }

    // Validate APY
    const apy = typeof pool.apy === 'number' ? pool.apy : null;
    if (apy === null || isNaN(apy)) {
      throw new Error('Invalid APY value');
    }

    return {
      apy: Number(apy.toFixed(2)),
      apyBase: pool.apyBase,
      apyReward: pool.apyReward,
      tvlUsd: pool.tvlUsd,
      protocol: 'STON.fi',
      asset: asset,
      chain: 'ton',
      source: 'defillama',
      poolId: pool.pool,
      isFallback: false,
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.warn(`STON.fi yield fetch failed for ${asset}:`, error.message);
    return createFallbackResponse(asset, error.message);
  }
}

/**
 * Create a fallback response with estimated values
 */
function createFallbackResponse(asset, errorMessage = null) {
  return {
    apy: FALLBACK_APY[asset?.toUpperCase()] || 8.0,
    protocol: 'STON.fi',
    asset: asset,
    chain: 'ton',
    source: 'estimated',
    isFallback: true,
    error: errorMessage,
    lastUpdated: new Date().toISOString()
  };
}

/**
 * Fetch all TON DeFi pools from DefiLlama
 */
export async function fetchAllTonPools() {
  try {
    const response = await fetch('https://yields.llama.fi/pools', {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.data || !Array.isArray(data.data)) {
      throw new Error('Invalid response');
    }

    // Filter for TON chain pools
    const pools = data.data.filter(pool => pool.chain === 'TON');

    return pools.map(pool => ({
      poolId: pool.pool,
      chain: pool.chain,
      project: pool.project,
      symbol: pool.symbol,
      apy: pool.apy,
      apyBase: pool.apyBase,
      apyReward: pool.apyReward,
      tvlUsd: pool.tvlUsd,
      source: 'defillama',
      isFallback: false
    }));
  } catch (error) {
    console.error('Failed to fetch TON pools:', error);
    return [];
  }
}

/**
 * Fetch TON wallet balance
 * @param {string} address - TON wallet address
 */
export async function fetchTonBalance(address) {
  try {
    const response = await fetch(`${TONAPI_URL}/accounts/${address}`);

    if (!response.ok) {
      throw new Error('Account not found');
    }

    const account = await response.json();

    return {
      balance: account.balance,
      tonBalance: Number(account.balance) / 1e9,
      lastActivity: account.last_activity
    };
  } catch (error) {
    console.error('TON balance fetch error:', error);
    throw error;
  }
}

export default {
  fetchStonfiYield,
  fetchAllTonPools,
  fetchTonBalance
};
