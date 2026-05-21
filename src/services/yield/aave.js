// Aave V3 Yield Fetcher - Base / EVM chains
// Uses DefiLlama API as primary source (free, reliable, updated hourly)

// DefiLlama pool IDs for Aave V3 USDC
const DEFILLAMA_POOL_IDS = {
  base: 'aa70268e-4b52-42bf-a116-608b370f9501', // Aave V3 USDC on Base
  ethereum: '747c1d2a-c668-4682-b9f9-296708a3dd90', // Aave V3 USDC on Ethereum
  polygon: 'c8a24fee-ec00-4f38-86c0-9f6daebc4225' // Aave V3 USDC on Polygon
};

// Fallback APY values (conservative estimates)
const FALLBACK_APY = {
  base: 4.5,
  ethereum: 3.5,
  polygon: 4.0
};

/**
 * Fetch USDC supply APY from Aave V3 via DefiLlama
 * @param {string} asset - Asset symbol (default: USDC)
 * @param {string} chain - Chain to query (default: base)
 * @returns {Promise<{apy: number, protocol: string, asset: string, isFallback: boolean}>}
 */
export async function fetchAaveYield(asset = 'USDC', chain = 'base') {
  const poolId = DEFILLAMA_POOL_IDS[chain];

  if (!poolId) {
    console.warn(`No DefiLlama pool ID for chain: ${chain}`);
    return createFallbackResponse(chain, asset);
  }

  try {
    // DefiLlama chart endpoint returns historical data with latest APY
    const response = await fetch(`https://yields.llama.fi/chart/${poolId}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`DefiLlama API error: ${response.status}`);
    }

    const data = await response.json();

    // Validate response structure
    if (!data.data || !Array.isArray(data.data) || data.data.length === 0) {
      throw new Error('Invalid response structure from DefiLlama');
    }

    // Get the most recent data point
    const latest = data.data[data.data.length - 1];

    // Validate APY value
    const apy = typeof latest.apy === 'number' ? latest.apy : null;
    if (apy === null || isNaN(apy)) {
      throw new Error('Invalid APY value in response');
    }

    return {
      apy: Number(apy.toFixed(2)),
      apyBase: latest.apyBase,
      apyReward: latest.apyReward,
      tvlUsd: latest.tvlUsd,
      protocol: 'Aave V3',
      asset: asset,
      chain: chain,
      source: 'defillama',
      isFallback: false,
      lastUpdated: latest.timestamp
        ? new Date(latest.timestamp).toISOString()
        : new Date().toISOString()
    };
  } catch (error) {
    console.warn(`DefiLlama fetch error for ${chain}:`, error.message);
    return createFallbackResponse(chain, asset, error.message);
  }
}

/**
 * Create a fallback response with estimated values
 */
function createFallbackResponse(chain, asset, errorMessage = null) {
  console.warn(`[Yield] Using fallback APY for ${chain}/${asset}: ${FALLBACK_APY[chain] || 4.0}%`, errorMessage || '');
  return {
    apy: FALLBACK_APY[chain] || 4.0,
    protocol: 'Aave V3',
    asset: asset,
    chain: chain,
    source: 'estimated',
    isFallback: true,
    fallbackNote: 'Static estimate - live rate unavailable',
    error: errorMessage,
    lastUpdated: new Date().toISOString()
  };
}

/**
 * Fetch all Aave V3 stablecoin pools from DefiLlama
 * @param {string} chain - Optional chain filter (base, ethereum, polygon)
 */
export async function fetchAllAavePools(chain = null) {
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
      throw new Error('Invalid response from DefiLlama');
    }

    // Filter for Aave V3 stablecoin pools
    let pools = data.data.filter(pool =>
      pool.project === 'aave-v3' &&
      (pool.symbol?.includes('USDC') || pool.symbol?.includes('USDT') || pool.symbol?.includes('DAI'))
    );

    // Filter by chain if specified
    if (chain) {
      const chainName = chain.charAt(0).toUpperCase() + chain.slice(1);
      pools = pools.filter(pool => pool.chain === chainName);
    }

    return pools.map(pool => ({
      poolId: pool.pool,
      chain: pool.chain,
      symbol: pool.symbol,
      apy: pool.apy,
      apyBase: pool.apyBase,
      apyReward: pool.apyReward,
      tvlUsd: pool.tvlUsd,
      protocol: 'Aave V3',
      source: 'defillama',
      isFallback: false
    }));
  } catch (error) {
    console.error('Failed to fetch Aave pools:', error);
    return [];
  }
}

export default {
  fetchAaveYield,
  fetchAllAavePools
};
