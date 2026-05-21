/**
 * BaseProvider
 * 
 * Abstract base class for credential verification providers.
 * All providers must extend this class.
 */

export default class BaseProvider {
  constructor(config = {}) {
    if (new.target === BaseProvider) {
      throw new Error('BaseProvider is abstract and cannot be instantiated directly');
    }
    
    this.name = config.name || 'base';
    this.displayName = config.displayName || 'Base Provider';
    this.supportedTypes = config.supportedTypes || [];
    this.supportedJurisdictions = config.supportedJurisdictions || [];
    this.rateLimit = config.rateLimit || { requests: 10, perSeconds: 60 };
    
    // Rate limiting state
    this._requestTimestamps = [];
  }
  
  /**
   * Check if this provider can verify a specific credential type and jurisdiction
   */
  canVerify(credentialType, jurisdiction) {
    // Check credential type
    if (this.supportedTypes.length > 0 && !this.supportedTypes.includes(credentialType)) {
      return false;
    }
    
    // Check jurisdiction
    if (this.supportedJurisdictions.length > 0) {
      const jurisdictionKey = jurisdiction.state 
        ? `${jurisdiction.country}-${jurisdiction.state}`
        : jurisdiction.country;
      
      const canHandle = this.supportedJurisdictions.some(j => 
        j === jurisdiction.country || 
        j === jurisdictionKey ||
        j === '*'
      );
      
      if (!canHandle) {
        return false;
      }
    }
    
    return true;
  }
  
  /**
   * Check rate limit before making a request
   */
  checkRateLimit() {
    const now = Date.now();
    const windowStart = now - (this.rateLimit.perSeconds * 1000);
    
    // Remove old timestamps
    this._requestTimestamps = this._requestTimestamps.filter(ts => ts > windowStart);
    
    if (this._requestTimestamps.length >= this.rateLimit.requests) {
      const oldestTimestamp = this._requestTimestamps[0];
      const waitTime = Math.ceil((oldestTimestamp + (this.rateLimit.perSeconds * 1000) - now) / 1000);
      throw new Error(`Rate limit exceeded. Try again in ${waitTime} seconds.`);
    }
    
    this._requestTimestamps.push(now);
  }
  
  /**
   * Verify a credential - must be implemented by subclasses
   * @param {Object} params - Verification parameters
   * @param {string} params.credentialType - Type of credential
   * @param {string} params.licenseNumber - License/certification number
   * @param {Object} params.jurisdiction - { country, state }
   * @param {Object} params.applicantName - { firstName, lastName }
   * @returns {Promise<Object>} Verification result
   */
  async verify(params) {
    throw new Error('verify() must be implemented by subclass');
  }
  
  /**
   * Create a successful verification result
   */
  successResult(verifiedData, rawResponse = null) {
    return {
      success: true,
      verifiedData,
      rawResponse,
      provider: this.name,
      verifiedAt: new Date()
    };
  }
  
  /**
   * Create a failed verification result
   */
  failureResult(reason, errorDetails = null) {
    return {
      success: false,
      needsManualReview: false,
      reason,
      errorDetails,
      provider: this.name
    };
  }
  
  /**
   * Create a manual review escalation result
   */
  manualReviewResult(reason) {
    return {
      success: false,
      needsManualReview: true,
      reason,
      provider: this.name
    };
  }
  
  /**
   * Normalize a name for comparison
   */
  normalizeName(name) {
    if (!name) return '';
    return name
      .toLowerCase()
      .replace(/[^a-z]/g, '')
      .trim();
  }
  
  /**
   * Compare two names with fuzzy matching
   */
  namesMatch(name1, name2, threshold = 0.8) {
    const n1 = this.normalizeName(name1);
    const n2 = this.normalizeName(name2);
    
    if (n1 === n2) return true;
    
    // Check if one contains the other
    if (n1.includes(n2) || n2.includes(n1)) return true;
    
    // Simple Levenshtein distance check
    const distance = this.levenshteinDistance(n1, n2);
    const maxLength = Math.max(n1.length, n2.length);
    const similarity = 1 - (distance / maxLength);
    
    return similarity >= threshold;
  }
  
  /**
   * Calculate Levenshtein distance between two strings
   */
  levenshteinDistance(str1, str2) {
    const m = str1.length;
    const n = str2.length;
    
    const dp = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
    
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (str1[i - 1] === str2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
      }
    }
    
    return dp[m][n];
  }
}

