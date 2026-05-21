import { body, param, validationResult } from 'express-validator';
import mongoSanitize from 'mongo-sanitize';

// Sanitize and validate MongoDB ObjectId
export const validateSquadId = [
  param('squadId')
    .trim()
    .isMongoId()
    .withMessage('Invalid squad ID format')
    .customSanitizer(value => mongoSanitize(value))
];

// Validate powerup selection
export const validatePowerups = [
  body('powerups')
    .isArray({ min: 1, max: 3 })
    .withMessage('Must select 1-3 powerups'),
  body('powerups.*')
    .isIn(['squad_accelerator', 'squad_arsenal', 'elite_status'])
    .withMessage('Invalid powerup type')
];

// Validate checkout request
export const validateCheckout = [
  param('squadId')
    .trim()
    .isMongoId()
    .withMessage('Invalid squad ID format')
    .customSanitizer(value => mongoSanitize(value)),
  body('returnUrl')
    .optional()
    .isURL({ 
      protocols: ['http', 'https'],
      require_protocol: true 
    })
    .withMessage('Invalid return URL')
];

// Validate daily bonus claim
export const validateDailyBonus = [
  param('squadId')
    .trim()
    .isMongoId()
    .withMessage('Invalid squad ID format')
    .customSanitizer(value => mongoSanitize(value))
];

// Middleware to check validation results
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array().map(err => ({
        field: err.param || err.path,
        message: err.msg
      }))
    });
  }
  
  next();
};

// Sanitize all input
export const sanitizeInput = (req, res, next) => {
  // Sanitize params
  if (req.params) {
    Object.keys(req.params).forEach(key => {
      if (typeof req.params[key] === 'string') {
        req.params[key] = mongoSanitize(req.params[key].trim());
      }
    });
  }
  
  // Sanitize body
  if (req.body) {
    req.body = mongoSanitize(req.body);
  }
  
  // Sanitize query
  if (req.query) {
    Object.keys(req.query).forEach(key => {
      if (typeof req.query[key] === 'string') {
        req.query[key] = mongoSanitize(req.query[key].trim());
      }
    });
  }
  
  next();
};

// Rate limiting key generator for squad operations
export const getSquadRateLimitKey = (req) => {
  const userId = req.waitlistId || req.user?._id || req.ip;
  const squadId = req.params.squadId;
  return `squad_${squadId}_user_${userId}`;
};

// Validate Stripe webhook signature
export const validateStripeWebhook = (endpointSecret) => {
  return (req, res, next) => {
    const sig = req.headers['stripe-signature'];
    
    if (!sig) {
      return res.status(400).json({
        error: 'Missing stripe-signature header'
      });
    }
    
    // Stripe webhook validation happens in the handler
    // This just ensures the header exists
    next();
  };
};

// Validate IP for geolocation
export const validateIpAddress = (ip) => {
  // IPv4 regex
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  // IPv6 regex (simplified)
  const ipv6Regex = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;
  
  if (!ip) return false;
  
  // Check for local/private IPs that should be ignored
  const privateIps = [
    '127.0.0.1',
    'localhost',
    '::1',
    '0.0.0.0'
  ];
  
  if (privateIps.includes(ip)) return false;
  
  // Check for private IP ranges
  if (ip.startsWith('192.168.') || 
      ip.startsWith('10.') || 
      ip.startsWith('172.')) {
    return false;
  }
  
  return ipv4Regex.test(ip) || ipv6Regex.test(ip);
};

// Validate currency code
export const validateCurrency = (currency) => {
  const validCurrencies = ['USD', 'EUR'];
  return validCurrencies.includes(currency?.toUpperCase());
};

// Sanitize and validate item types for crafting
export const validateItemCrafting = [
  body('ingredients')
    .isArray({ min: 3, max: 5 })
    .withMessage('Crafting requires 3-5 items'),
  body('ingredients.*.type')
    .isString()
    .isIn([
      'rally_cry', 'point_boost', 'freeze_pack', 'shield',
      'xp_surge', 'tier_boost', 'fortify', 'decoy',
      'point_drain', 'cooldown_curse', 'fog_of_war',
      'event_pass', 'member_slot', 'counter_attack',
      'streak_breaker', 'invite_block', 'sabotage',
      'golden_ticket', 'recruitment_drive', 'alliance', 'time_warp'
    ])
    .withMessage('Invalid item type'),
  body('ingredients.*.quantity')
    .isInt({ min: 1, max: 10 })
    .withMessage('Invalid item quantity')
];

// Validate subscription status update
export const validateSubscriptionUpdate = [
  body('status')
    .optional()
    .isIn(['active', 'past_due', 'canceled', 'trialing', 'paused'])
    .withMessage('Invalid subscription status'),
  body('cancelAtPeriodEnd')
    .optional()
    .isBoolean()
    .withMessage('cancelAtPeriodEnd must be boolean')
];

export default {
  validateSquadId,
  validatePowerups,
  validateCheckout,
  validateDailyBonus,
  handleValidationErrors,
  sanitizeInput,
  getSquadRateLimitKey,
  validateStripeWebhook,
  validateIpAddress,
  validateCurrency,
  validateItemCrafting,
  validateSubscriptionUpdate
};