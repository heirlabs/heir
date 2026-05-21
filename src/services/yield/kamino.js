// Kamino Finance Yield Fetcher - Solana
// Uses DefiLlama API as primary source (tracks Kamino pools)

// Fallback APY values (conservative estimates based on historical data)
const FALLBACK_APY = {
  USDC: 6.0,
  USDT: 5.5,
  SOL: 7.5,
  mSOL: 8.0
};

/**
 * Fetch supply APY from Kamino Finance via DefiLlama
 * @param {string} asset - Asset symbol (default: USDC)
 * @returns {Promise<{apy: number, protocol: string, asset: string, isFallback: boolean}>}
 */
export async function fetchKaminoYield(asset = 'USDC') {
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

    // Find Kamino lending pool for the asset on Solana
    const pool = data.data.find(p =>
      (p.project === 'kamino-lend' || p.project === 'kamino') &&
      p.chain === 'Solana' &&
      p.symbol?.toUpperCase().includes(asset.toUpperCase())
    );

    if (!pool) {
      throw new Error(`No Kamino pool found for ${asset}`);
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
      protocol: 'Kamino Finance',
      asset: asset,
      chain: 'solana',
      source: 'defillama',
      poolId: pool.pool,
      isFallback: false,
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.warn(`Kamino yield fetch failed for ${asset}:`, error.message);
    return createFallbackResponse(asset, error.message);
  }
}

/**
 * Create a fallback response with estimated values
 */
function createFallbackResponse(asset, errorMessage = null) {
  return {
    apy: FALLBACK_APY[asset.toUpperCase()] || 5.0,
    protocol: 'Kamino Finance',
    asset: asset,
    chain: 'solana',
    source: 'estimated',
    isFallback: true,
    error: errorMessage,
    lastUpdated: new Date().toISOString()
  };
}

/**
 * Fetch all Kamino lending pools from DefiLlama
 */
export async function fetchAllKaminoPools() {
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

    // Filter for Kamino pools on Solana
    const pools = data.data.filter(pool =>
      (pool.project === 'kamino-lend' || pool.project === 'kamino') &&
      pool.chain === 'Solana'
    );

    return pools.map(pool => ({
      poolId: pool.pool,
      chain: pool.chain,
      symbol: pool.symbol,
      apy: pool.apy,
      apyBase: pool.apyBase,
      apyReward: pool.apyReward,
      tvlUsd: pool.tvlUsd,
      protocol: 'Kamino Finance',
      source: 'defillama',
      isFallback: false
    }));
  } catch (error) {
    console.error('Failed to fetch Kamino pools:', error);
    return [];
  }
}

export default {
  fetchKaminoYield,
  fetchAllKaminoPools
};
