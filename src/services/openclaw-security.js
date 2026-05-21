import crypto from 'crypto';
import { ethers } from 'ethers';

class OpenClawSecurity {
  constructor() {
    this.securityConfig = null;
    this.sessionTokens = new Map();
    this.nonces = new Map();
    this.rateLimiters = new Map();
    this.blockedAddresses = new Set();
    this.auditLog = [];
  }

  async initialize() {
    try {
      // Load security configuration
      const response = await fetch('/openclaw/security-config.json');
      this.securityConfig = await response.json();
      
      // Initialize security components
      this.initializeRateLimiting();
      this.initializeThreatDetection();
      this.initializeAuditLogging();
      
      console.log('OpenClaw Security initialized');
      return true;
    } catch (error) {
      console.error('Failed to initialize OpenClaw Security:', error);
      return false;
    }
  }

  // Authentication Methods

  async authenticateWallet(address, signature, message) {
    try {
      // Verify the signature
      const recoveredAddress = ethers.utils.verifyMessage(message, signature);
      
      if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
        this.logSecurityEvent('AUTH_FAILURE', { address, reason: 'Invalid signature' });
        return { success: false, error: 'Invalid signature' };
      }

      // Check if address is blocked
      if (this.blockedAddresses.has(address.toLowerCase())) {
        this.logSecurityEvent('AUTH_BLOCKED', { address, reason: 'Blocked address' });
        return { success: false, error: 'Access denied' };
      }

      // Generate session token
      const token = this.generateSessionToken(address);
      
      this.logSecurityEvent('AUTH_SUCCESS', { address });
      
      return {
        success: true,
        token,
        expiresIn: this.securityConfig.security.authentication.jwt.expiresIn
      };
    } catch (error) {
      this.logSecurityEvent('AUTH_ERROR', { address, error: error.message });
      return { success: false, error: 'Authentication failed' };
    }
  }

  generateSessionToken(address) {
    const payload = {
      address,
      timestamp: Date.now(),
      nonce: crypto.randomBytes(16).toString('hex')
    };
    
    const jwtSecret = process.env.OPENCLAW_JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('OPENCLAW_JWT_SECRET environment variable is required for security');
    }
    
    const token = crypto
      .createHmac('sha256', jwtSecret)
      .update(JSON.stringify(payload))
      .digest('hex');
    
    this.sessionTokens.set(token, {
      ...payload,
      expiresAt: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
    });
    
    return token;
  }

  validateSessionToken(token) {
    const session = this.sessionTokens.get(token);
    
    if (!session) {
      return { valid: false, error: 'Invalid token' };
    }
    
    if (Date.now() > session.expiresAt) {
      this.sessionTokens.delete(token);
      return { valid: false, error: 'Token expired' };
    }
    
    return { valid: true, session };
  }

  // Input Validation & Sanitization

  validateAndSanitizeInput(data, schema) {
    const errors = [];
    const sanitized = {};
    
    for (const [field, rules] of Object.entries(schema)) {
      const value = data[field];
      
      // Required field check
      if (rules.required && !value) {
        errors.push(`${field} is required`);
        continue;
      }
      
      // Type validation
      if (value && rules.type) {
        if (rules.type === 'address') {
          if (!this.isValidAddress(value)) {
            errors.push(`${field} is not a valid address`);
            continue;
          }
        } else if (rules.type === 'number') {
          if (isNaN(value) || value < (rules.min || 0) || value > (rules.max || Infinity)) {
            errors.push(`${field} must be a valid number within range`);
            continue;
          }
        } else if (rules.type === 'string') {
          if (typeof value !== 'string') {
            errors.push(`${field} must be a string`);
            continue;
          }
        }
      }
      
      // Sanitization
      if (value) {
        sanitized[field] = this.sanitizeValue(value, rules.type);
      }
    }
    
    return {
      valid: errors.length === 0,
      errors,
      data: sanitized
    };
  }

  sanitizeValue(value, type) {
    if (type === 'string') {
      // Remove potential XSS vectors
      return value
        .replace(/[<>]/g, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+=/gi, '')
        .trim();
    }
    return value;
  }

  isValidAddress(address) {
    // Ethereum address validation
    if (address.startsWith('0x')) {
      return /^0x[a-fA-F0-9]{40}$/.test(address);
    }
    // Solana address validation
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
  }

  // Encryption Methods

  encryptSensitiveData(data) {
    const algorithm = 'aes-256-gcm';
    const encryptionKey = process.env.OPENCLAW_ENCRYPTION_KEY;
    if (!encryptionKey) {
      throw new Error('OPENCLAW_ENCRYPTION_KEY environment variable is required for data encryption');
    }
    
    const key = crypto.scryptSync(
      encryptionKey,
      'salt',
      32
    );
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    
    let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }

  decryptSensitiveData(encryptedData) {
    const algorithm = 'aes-256-gcm';
    const encryptionKey = process.env.OPENCLAW_ENCRYPTION_KEY;
    if (!encryptionKey) {
      throw new Error('OPENCLAW_ENCRYPTION_KEY environment variable is required for data decryption');
    }
    
    const key = crypto.scryptSync(
      encryptionKey,
      'salt',
      32
    );
    
    const decipher = crypto.createDecipheriv(
      algorithm,
      key,
      Buffer.from(encryptedData.iv, 'hex')
    );
    
    decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));
    
    let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return JSON.parse(decrypted);
  }

  // Rate Limiting

  initializeRateLimiting() {
    this.rateLimitConfig = this.securityConfig.security.access_control.rate_limiting;
  }

  checkRateLimit(identifier, endpoint = 'default') {
    const now = Date.now();
    const windowMs = this.rateLimitConfig.window_ms;
    const maxRequests = this.rateLimitConfig.by_endpoint[endpoint] || this.rateLimitConfig.max_requests;
    
    const key = `${identifier}:${endpoint}`;
    
    if (!this.rateLimiters.has(key)) {
      this.rateLimiters.set(key, {
        requests: [],
        blocked: false
      });
    }
    
    const limiter = this.rateLimiters.get(key);
    
    // Remove old requests outside the window
    limiter.requests = limiter.requests.filter(timestamp => now - timestamp < windowMs);
    
    // Check if blocked
    if (limiter.blocked && now - limiter.blockedAt < 3600000) { // 1 hour block
      return { allowed: false, reason: 'Temporarily blocked due to rate limit violations' };
    }
    
    // Check rate limit
    if (limiter.requests.length >= maxRequests) {
      limiter.blocked = true;
      limiter.blockedAt = now;
      this.logSecurityEvent('RATE_LIMIT_EXCEEDED', { identifier, endpoint });
      return { allowed: false, reason: 'Rate limit exceeded' };
    }
    
    // Add current request
    limiter.requests.push(now);
    
    return { allowed: true, remaining: maxRequests - limiter.requests.length };
  }

  // Threat Detection

  initializeThreatDetection() {
    this.threatPatterns = [
      { pattern: /\.(exe|dll|bat|cmd|sh|ps1)$/i, type: 'MALICIOUS_FILE' },
      { pattern: /<script|javascript:|onerror=/i, type: 'XSS_ATTEMPT' },
      { pattern: /union.*select|drop.*table|insert.*into/i, type: 'SQL_INJECTION' },
      { pattern: /\.\.[\/\\]/g, type: 'PATH_TRAVERSAL' },
      { pattern: /0x0{40}|0xdead|0x000000/i, type: 'SUSPICIOUS_ADDRESS' }
    ];
  }

  detectThreats(data) {
    const threats = [];
    const dataString = JSON.stringify(data);
    
    for (const { pattern, type } of this.threatPatterns) {
      if (pattern.test(dataString)) {
        threats.push({
          type,
          pattern: pattern.toString(),
          timestamp: new Date().toISOString()
        });
      }
    }
    
    if (threats.length > 0) {
      this.logSecurityEvent('THREAT_DETECTED', { threats, data: dataString.substring(0, 100) });
    }
    
    return threats;
  }

  // Audit Logging

  initializeAuditLogging() {
    this.auditConfig = this.securityConfig.security.data_privacy.audit_logging;
  }

  logSecurityEvent(eventType, details) {
    const event = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      type: eventType,
      details: this.sanitizeLogData(details),
      severity: this.getEventSeverity(eventType)
    };
    
    this.auditLog.push(event);
    
    // Trim log if too large
    if (this.auditLog.length > 10000) {
      this.auditLog = this.auditLog.slice(-5000);
    }
    
    // Alert on critical events
    if (event.severity === 'CRITICAL') {
      this.sendSecurityAlert(event);
    }
    
    console.log(`[SECURITY] ${eventType}:`, event);
    
    return event;
  }

  sanitizeLogData(data) {
    // Remove sensitive information from logs
    const sanitized = { ...data };
    
    const sensitiveFields = [
      'password', 'secret', 'private_key', 'seed_phrase',
      'ssn', 'tax_id', 'credit_card'
    ];
    
    for (const field of sensitiveFields) {
      if (sanitized[field]) {
        sanitized[field] = '***REDACTED***';
      }
    }
    
    return sanitized;
  }

  getEventSeverity(eventType) {
    const severityMap = {
      'AUTH_FAILURE': 'WARNING',
      'AUTH_BLOCKED': 'HIGH',
      'RATE_LIMIT_EXCEEDED': 'MEDIUM',
      'THREAT_DETECTED': 'HIGH',
      'SQL_INJECTION': 'CRITICAL',
      'XSS_ATTEMPT': 'HIGH',
      'SUSPICIOUS_TRANSACTION': 'CRITICAL'
    };
    
    return severityMap[eventType] || 'INFO';
  }

  sendSecurityAlert(event) {
    // Send critical security alerts
    console.error('[CRITICAL SECURITY ALERT]', event);
    
    // In production, this would send to monitoring services
    // Example: Slack, PagerDuty, email, etc.
  }

  // Blockchain Security

  async validateTransaction(transaction) {
    const issues = [];
    
    // Check if to address is blacklisted
    if (this.blockedAddresses.has(transaction.to?.toLowerCase())) {
      issues.push({
        type: 'BLOCKED_ADDRESS',
        message: 'Transaction to blocked address'
      });
    }
    
    // Check for suspicious patterns
    if (transaction.value && BigInt(transaction.value) > BigInt('1000000000000000000000')) {
      issues.push({
        type: 'HIGH_VALUE',
        message: 'Unusually high transaction value'
      });
    }
    
    // Check gas limits
    if (transaction.gasLimit && BigInt(transaction.gasLimit) > BigInt('10000000')) {
      issues.push({
        type: 'HIGH_GAS',
        message: 'Excessive gas limit'
      });
    }
    
    return {
      valid: issues.length === 0,
      issues
    };
  }

  // CSRF Protection

  generateCSRFToken() {
    const token = crypto.randomBytes(32).toString('hex');
    this.nonces.set(token, {
      createdAt: Date.now(),
      used: false
    });
    
    // Clean old nonces
    for (const [key, value] of this.nonces.entries()) {
      if (Date.now() - value.createdAt > 3600000) { // 1 hour
        this.nonces.delete(key);
      }
    }
    
    return token;
  }

  validateCSRFToken(token) {
    const nonce = this.nonces.get(token);
    
    if (!nonce) {
      return { valid: false, error: 'Invalid CSRF token' };
    }
    
    if (nonce.used) {
      return { valid: false, error: 'CSRF token already used' };
    }
    
    if (Date.now() - nonce.createdAt > 3600000) { // 1 hour
      this.nonces.delete(token);
      return { valid: false, error: 'CSRF token expired' };
    }
    
    nonce.used = true;
    return { valid: true };
  }

  // Security Headers

  getSecurityHeaders() {
    return this.securityConfig.security_headers;
  }

  // Compliance Checks

  async checkCompliance(data, jurisdiction) {
    const complianceIssues = [];
    
    // KYC/AML checks
    if (this.securityConfig.security.compliance.kyc_aml.enabled) {
      if (!data.kycVerified) {
        complianceIssues.push({
          type: 'KYC_REQUIRED',
          message: 'KYC verification required for this transaction'
        });
      }
    }
    
    // Jurisdiction-specific checks
    if (jurisdiction === 'US' && data.value > 10000) {
      complianceIssues.push({
        type: 'REPORTING_REQUIRED',
        message: 'Transaction requires regulatory reporting'
      });
    }
    
    return {
      compliant: complianceIssues.length === 0,
      issues: complianceIssues
    };
  }

  // Export audit log

  exportAuditLog(startDate, endDate) {
    const filtered = this.auditLog.filter(event => {
      const eventDate = new Date(event.timestamp);
      return eventDate >= startDate && eventDate <= endDate;
    });
    
    return {
      exported: new Date().toISOString(),
      period: { start: startDate, end: endDate },
      events: filtered,
      summary: {
        total: filtered.length,
        critical: filtered.filter(e => e.severity === 'CRITICAL').length,
        high: filtered.filter(e => e.severity === 'HIGH').length,
        medium: filtered.filter(e => e.severity === 'MEDIUM').length,
        low: filtered.filter(e => e.severity === 'LOW').length
      }
    };
  }

  // Clean up
  
  cleanup() {
    // Clear sensitive data from memory
    this.sessionTokens.clear();
    this.nonces.clear();
    this.rateLimiters.clear();
    this.auditLog = [];
  }
}

// Create singleton instance
const openClawSecurity = new OpenClawSecurity();

// Auto-initialize when imported
if (typeof window !== 'undefined') {
  openClawSecurity.initialize().catch(console.error);
}

export default openClawSecurity;