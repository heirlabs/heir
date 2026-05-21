/**
 * Test Configuration
 * Centralizes all test-specific values and mock data
 * This file should NEVER be imported in production code
 */

// Test API URLs
export const TEST_API_URL = 'https://test-api.heir.es';
export const TEST_API_BASE = 'https://test-api.heir.es/api';
export const TEST_LOCAL_URL = 'http://localhost:3002';

// Test user data
export const TEST_USER = {
  email: 'test.user@heir-test.com',
  firstName: 'Test',
  lastName: 'User',
  walletAddress: '0x' + 'a'.repeat(40)
};

// Test Stripe keys (for testing only)
export const TEST_STRIPE_KEYS = {
  publishable: process.env.TEST_STRIPE_PUBLISHABLE_KEY || 'pk_test_mock',
  secret: process.env.TEST_STRIPE_SECRET_KEY || 'sk_test_mock'
};

// Test blockchain addresses
export const TEST_ADDRESSES = {
  evm: '0x' + 'a'.repeat(40),
  solana: '11111111111111111111111111111112'
};

// Test environment configuration
export const TEST_ENV = {
  apiUrl: TEST_API_URL,
  apiBase: TEST_API_BASE,
  localUrl: TEST_LOCAL_URL,
  timeout: 5000,
  retries: 3
};

// Mock data generators
export function generateMockContact() {
  const id = Math.random().toString(36).substring(7);
  return {
    id,
    firstName: `Test${id}`,
    lastName: 'Contact',
    email: `test.${id}@heir-test.com`,
    phone: '555-0100',
    company: 'Test Company'
  };
}

export function generateMockVault() {
  const id = Math.random().toString(36).substring(7);
  return {
    id,
    name: `Test Vault ${id}`,
    ownerAddress: TEST_ADDRESSES.evm,
    blockchain: 'evm',
    network: 'ethereum',
    beneficiaries: [
      {
        name: 'Test Beneficiary',
        address: TEST_ADDRESSES.evm,
        percentage: 100
      }
    ]
  };
}

// Test utilities
export const testUtils = {
  waitForCondition: async (condition, timeout = 5000) => {
    const startTime = Date.now();
    while (Date.now() - startTime < timeout) {
      if (await condition()) return true;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return false;
  },
  
  mockApiResponse: (data, status = 200) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
    text: async () => JSON.stringify(data)
  }),
  
  cleanupTestData: async () => {
    // Cleanup any test data created during tests
    console.log('Cleaning up test data...');
  }
};

export default {
  TEST_API_URL,
  TEST_API_BASE,
  TEST_LOCAL_URL,
  TEST_USER,
  TEST_STRIPE_KEYS,
  TEST_ADDRESSES,
  TEST_ENV,
  generateMockContact,
  generateMockVault,
  testUtils
};