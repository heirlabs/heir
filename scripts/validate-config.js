#!/usr/bin/env node

/**
 * Configuration Validation Script
 * Ensures all required environment variables are set before deployment
 */

const fs = require('fs');
const path = require('path');

// Define required environment variables by environment
const REQUIRED_VARS = {
  common: [
    'VITE_API_URL',
    'VITE_NETWORK',
    'VITE_WALLET_CONNECT_PROJECT_ID',
    'VITE_STRIPE_PUBLISHABLE_KEY'
  ],
  production: [
    'VITE_INFURA_API_KEY',
    'VITE_ALCHEMY_API_KEY',
    'STRIPE_SECRET_KEY',
    'VITE_ANALYTICS_KEY',
    'VITE_SENTRY_DSN'
  ],
  defi: [
    'VITE_DEFAI_MINT_ADDRESS',
    'VITE_DEFAI_STAKING_PROGRAM_ID',
    'VITE_DEFAI_VESTING_PROGRAM_ID'
  ]
};

// Variables that should NOT exist in production
const FORBIDDEN_PRODUCTION = [
  'VITE_DEV_MODE',
  'VITE_DEBUG_LOGGING'
];

// Patterns that indicate test/mock values
const MOCK_PATTERNS = [
  /localhost/i,
  /test_/i,
  /mock/i,
  /example\.com/i,
  /placeholder/i,
  /todo/i,
  /fixme/i,
  /xxx/i
];

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    console.error('❌ .env file not found');
    process.exit(1);
  }

  const envContent = fs.readFileSync(envPath, 'utf-8');
  const env = {};
  
  envContent.split('\n').forEach(line => {
    // Skip comments and empty lines
    if (line.startsWith('#') || !line.trim()) return;
    
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      env[key.trim()] = valueParts.join('=').trim();
    }
  });
  
  return env;
}

function validateRequired(env, isProduction) {
  const errors = [];
  const warnings = [];
  
  // Check common required variables
  REQUIRED_VARS.common.forEach(key => {
    if (!env[key] || env[key] === '') {
      errors.push(`Missing required variable: ${key}`);
    }
  });
  
  // Check production-specific requirements
  if (isProduction) {
    REQUIRED_VARS.production.forEach(key => {
      if (!env[key] || env[key] === '') {
        errors.push(`Missing required production variable: ${key}`);
      }
    });

    const hasPinataJwt = !!(env.PINATA_JWT && env.PINATA_JWT !== '');
    const hasPinataKeyPair = !!(
      env.PINATA_API_KEY &&
      env.PINATA_API_KEY !== '' &&
      ((env.PINATA_SECRET_API_KEY && env.PINATA_SECRET_API_KEY !== '') ||
        (env.PINATA_API_SECRET && env.PINATA_API_SECRET !== ''))
    );

    if (!hasPinataJwt && !hasPinataKeyPair) {
      errors.push('Missing required production variable: PINATA_JWT or PINATA_API_KEY plus PINATA_SECRET_API_KEY/PINATA_API_SECRET');
    }
    
    // Check forbidden production variables
    FORBIDDEN_PRODUCTION.forEach(key => {
      if (env[key] && env[key] !== 'false') {
        errors.push(`Forbidden variable in production: ${key}=${env[key]}`);
      }
    });
  }
  
  // Check DeFi variables if DeFi is enabled
  if (env.VITE_DEFAI_ENABLED === 'true' || env.VITE_FEATURE_DEFI_ENABLED === 'true') {
    REQUIRED_VARS.defi.forEach(key => {
      if (!env[key] || env[key] === '') {
        warnings.push(`DeFi enabled but missing: ${key}`);
      }
    });
  }
  
  return { errors, warnings };
}

function checkMockValues(env) {
  const suspicious = [];
  
  Object.entries(env).forEach(([key, value]) => {
    // Skip checking certain keys that might legitimately contain these patterns
    if (key.includes('_URL') && value.includes('localhost') && process.env.NODE_ENV !== 'production') {
      return; // localhost URLs are OK in development
    }
    
    // Check for mock patterns
    MOCK_PATTERNS.forEach(pattern => {
      if (pattern.test(value)) {
        suspicious.push(`${key} contains suspicious value: "${value}"`);
      }
    });
    
    // Check for placeholder addresses
    if (value.includes('0x742d35cc') || value === 'DEFAI_MINT_ADDRESS') {
      suspicious.push(`${key} contains placeholder address: "${value}"`);
    }
    
    // Check for test Stripe keys in production
    if (process.env.NODE_ENV === 'production') {
      if (value.startsWith('pk_test_') || value.startsWith('sk_test_')) {
        suspicious.push(`${key} contains test Stripe key in production: "${value}"`);
      }
    }
  });
  
  return suspicious;
}

function validateUrls(env) {
  const errors = [];
  const urlKeys = Object.keys(env).filter(key => key.includes('_URL'));
  
  urlKeys.forEach(key => {
    const value = env[key];
    if (!value) return;
    
    try {
      const url = new URL(value);
      
      // In production, URLs should use HTTPS (except for localhost in dev)
      if (process.env.NODE_ENV === 'production') {
        if (url.protocol === 'http:' && !url.hostname.includes('localhost')) {
          errors.push(`${key} uses insecure HTTP in production: ${value}`);
        }
        if (url.hostname.includes('localhost')) {
          errors.push(`${key} contains localhost in production: ${value}`);
        }
      }
    } catch (e) {
      errors.push(`${key} contains invalid URL: ${value}`);
    }
  });
  
  return errors;
}

function main() {
  console.log('🔍 Validating environment configuration...\n');
  
  const isProduction = process.env.NODE_ENV === 'production';
  const env = loadEnv();
  
  console.log(`Environment: ${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'}`);
  console.log(`Variables loaded: ${Object.keys(env).length}\n`);
  
  // Run validations
  const { errors: reqErrors, warnings: reqWarnings } = validateRequired(env, isProduction);
  const mockValues = checkMockValues(env);
  const urlErrors = validateUrls(env);
  
  // Combine all errors
  const allErrors = [...reqErrors, ...urlErrors];
  const allWarnings = [...reqWarnings, ...mockValues];
  
  // Report results
  if (allErrors.length > 0) {
    console.log('❌ ERRORS FOUND:\n');
    allErrors.forEach(error => console.log(`  • ${error}`));
    console.log('');
  }
  
  if (allWarnings.length > 0) {
    console.log('⚠️  WARNINGS:\n');
    allWarnings.forEach(warning => console.log(`  • ${warning}`));
    console.log('');
  }
  
  if (allErrors.length === 0 && allWarnings.length === 0) {
    console.log('✅ Configuration validation passed!\n');
    console.log('Summary:');
    console.log(`  • Network: ${env.VITE_NETWORK || 'not set'}`);
    console.log(`  • API URL: ${env.VITE_API_URL || 'not set'}`);
    console.log(`  • DeFi Enabled: ${env.VITE_DEFAI_ENABLED === 'true' ? 'Yes' : 'No'}`);
    console.log(`  • Stripe Mode: ${env.VITE_STRIPE_PUBLISHABLE_KEY?.startsWith('pk_live') ? 'Live' : 'Test'}`);
  }
  
  // Exit with error code if errors found
  if (allErrors.length > 0) {
    console.log('\n🚨 Configuration validation failed. Please fix errors before deployment.\n');
    process.exit(1);
  }
  
  if (allWarnings.length > 0 && isProduction) {
    console.log('\n⚠️  Production deployment with warnings. Please review.\n');
  }
}

// Run validation
main();