// Price Oracle Service using CoinGecko API
// Free tier allows 10-30 requests/minute without API key

const COINGECKO_API = 'https://api.coingecko.com/api/v3';
const CACHE_DURATION = 60 * 1000; // Cache for 1 minute to avoid rate limits

class PriceOracle {
  constructor() {
    this.cache = new Map();
  }

  async getETHPrice(currency = 'usd') {
    const cacheKey = `eth-${currency}`;
    const cached = this.cache.get(cacheKey);
    
    // Return cached price if still valid
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.price;
    }

    try {
      // Fetch from CoinGecko
      const response = await fetch(
        `${COINGECKO_API}/simple/price?ids=ethereum&vs_currencies=${currency}`,
        {
          headers: {
            'Accept': 'application/json',
          }
        }
      );

      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      const price = data.ethereum[currency];

      if (!price) {
        throw new Error('Invalid price data from CoinGecko');
      }

      // Cache the result
      this.cache.set(cacheKey, {
        price,
        timestamp: Date.now()
      });

      return price;
    } catch (error) {
      console.error('Failed to fetch ETH price from CoinGecko:', error);
      
      // Return cached price if available, even if expired
      if (cached) {
        console.warn('Using expired cached ETH price due to API error');
        return cached.price;
      }
      
      // Fallback to a conservative estimate if no cache
      console.warn('Using fallback ETH price of $3000');
      return 3000;
    }
  }

  async getMultiplePrices(currencies = ['usd', 'eur', 'gbp']) {
    const cacheKey = `eth-multi-${currencies.join('-')}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.prices;
    }

    try {
      const response = await fetch(
        `${COINGECKO_API}/simple/price?ids=ethereum&vs_currencies=${currencies.join(',')}`,
        {
          headers: {
            'Accept': 'application/json',
          }
        }
      );

      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      const prices = data.ethereum;

      // Cache the result
      this.cache.set(cacheKey, {
        prices,
        timestamp: Date.now()
      });

      return prices;
    } catch (error) {
      console.error('Failed to fetch prices from CoinGecko:', error);
      
      // Return cached prices if available
      if (cached) {
        return cached.prices;
      }
      
      // Fallback prices
      return {
        usd: 3000,
        eur: 2800,
        gbp: 2400
      };
    }
  }

  // Get historical price (for analytics)
  async getHistoricalPrice(date, currency = 'usd') {
    // Format date as DD-MM-YYYY for CoinGecko
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    const dateString = `${day}-${month}-${year}`;

    try {
      const response = await fetch(
        `${COINGECKO_API}/coins/ethereum/history?date=${dateString}`,
        {
          headers: {
            'Accept': 'application/json',
          }
        }
      );

      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      return data.market_data?.current_price?.[currency] || null;
    } catch (error) {
      console.error('Failed to fetch historical ETH price:', error);
      return null;
    }
  }

  // Clear cache (useful for testing or manual refresh)
  clearCache() {
    this.cache.clear();
  }
}

// Export singleton instance
export default new PriceOracle();