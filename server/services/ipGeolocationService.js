import { createLogger } from '../utils/logger.js';

const logger = createLogger('IPGeolocation');

// European countries that use EUR
const EUR_COUNTRIES = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  // Non-EU but EUR users
  'AD', 'MC', 'SM', 'VA', 'ME', 'XK'
];

// Countries with local currency but we'll use USD for simplicity
const USD_COUNTRIES = [
  'US', 'CA', 'MX', 'GB', 'AU', 'NZ', 'JP', 'KR', 'CN', 'IN',
  'BR', 'AR', 'CL', 'CO', 'PE', 'ZA', 'NG', 'EG', 'KE', 'GH',
  'AE', 'SA', 'IL', 'SG', 'MY', 'TH', 'ID', 'PH', 'VN', 'PK',
  'BD', 'TR', 'RU', 'UA'
];

class IPGeolocationService {
  constructor() {
    // We'll use multiple services as fallbacks
    this.services = [
      {
        name: 'ipapi',
        url: (ip) => `https://ipapi.co/${ip}/json/`,
        parseCountry: (data) => data.country_code
      },
      {
        name: 'ip-api',
        url: (ip) => `http://ip-api.com/json/${ip}`,
        parseCountry: (data) => data.countryCode
      },
      {
        name: 'ipgeolocation',
        url: (ip) => `https://api.ipgeolocation.io/ipgeo?apiKey=${process.env.IPGEO_API_KEY || 'demo'}&ip=${ip}`,
        parseCountry: (data) => data.country_code2
      }
    ];
  }

  /**
   * Get country code from IP address
   */
  async getCountry(ip) {
    // Handle localhost/development
    if (!ip || ip === '::1' || ip === '127.0.0.1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
      logger.info('Local IP detected, defaulting to US');
      return 'US';
    }

    // Try each service until one works
    for (const service of this.services) {
      try {
        const response = await fetch(service.url(ip), {
          signal: AbortSignal.timeout(3000) // 3 second timeout
        });

        if (!response.ok) {
          continue;
        }

        const data = await response.json();
        const country = service.parseCountry(data);

        if (country) {
          logger.info('Country detected', { 
            service: service.name, 
            ip: ip.substring(0, 8) + '***', 
            country 
          });
          return country.toUpperCase();
        }
      } catch (error) {
        logger.debug(`${service.name} failed`, { error: error.message });
        continue;
      }
    }

    // Default to US if all services fail
    logger.warn('All geolocation services failed, defaulting to US');
    return 'US';
  }

  /**
   * Get currency based on country code
   */
  getCurrency(countryCode) {
    if (!countryCode) return { currency: 'USD', amount: 100 };
    
    const country = countryCode.toUpperCase();
    
    if (EUR_COUNTRIES.includes(country)) {
      return {
        currency: 'EUR',
        amount: 100, // €1.00 in cents
        symbol: '€',
        displayAmount: '€1'
      };
    }
    
    // Default to USD for all other countries
    return {
      currency: 'USD',
      amount: 100, // $1.00 in cents
      symbol: '$',
      displayAmount: '$1'
    };
  }

  /**
   * Get Stripe price ID based on location
   */
  async getStripePriceForIP(ip) {
    const country = await this.getCountry(ip);
    const pricing = this.getCurrency(country);
    
    // These would be your actual Stripe price IDs
    // You'll need to create these in your Stripe dashboard
    const stripePrices = {
      USD: process.env.STRIPE_SQUAD_PRICE_USD || 'price_squad_usd_100',
      EUR: process.env.STRIPE_SQUAD_PRICE_EUR || 'price_squad_eur_100'
    };
    
    return {
      priceId: stripePrices[pricing.currency],
      ...pricing,
      country
    };
  }

  /**
   * Extract IP from Express request
   */
  getIpFromRequest(req) {
    // Check various headers that might contain the real IP
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      // x-forwarded-for can contain multiple IPs, take the first one
      return forwarded.split(',')[0].trim();
    }
    
    // Other common headers
    const realIp = req.headers['x-real-ip'];
    if (realIp) return realIp;
    
    const cfIp = req.headers['cf-connecting-ip']; // Cloudflare
    if (cfIp) return cfIp;
    
    const clientIp = req.headers['x-client-ip'];
    if (clientIp) return clientIp;
    
    // Fallback to request connection
    return req.connection?.remoteAddress || req.ip;
  }

  /**
   * Get location-based pricing for a request
   */
  async getPricingForRequest(req) {
    const ip = this.getIpFromRequest(req);
    const pricing = await this.getStripePriceForIP(ip);
    
    logger.info('Pricing determined for request', {
      ip: ip.substring(0, 8) + '***',
      country: pricing.country,
      currency: pricing.currency
    });
    
    return pricing;
  }

  /**
   * Validate if a country is supported
   */
  isCountrySupported(countryCode) {
    if (!countryCode) return false;
    const country = countryCode.toUpperCase();
    return EUR_COUNTRIES.includes(country) || USD_COUNTRIES.includes(country);
  }

  /**
   * Get display text for pricing based on location
   */
  async getPricingDisplay(ip) {
    const pricing = await this.getStripePriceForIP(ip);
    
    return {
      monthly: `${pricing.displayAmount}/month`,
      yearly: `${pricing.symbol}${pricing.currency === 'EUR' ? '10' : '10'}/year`,
      currency: pricing.currency,
      country: pricing.country
    };
  }
}

// Export singleton instance
export default new IPGeolocationService();