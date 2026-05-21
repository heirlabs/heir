import { jest } from '@jest/globals';

// Global test setup
beforeAll(() => {
  // Mock console methods to reduce noise in tests
  global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
});

beforeEach(() => {
  // Clear all mocks before each test
  jest.clearAllMocks();
});

afterEach(() => {
  // Clean up after each test
  jest.restoreAllMocks();
});

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.MONGODB_TEST_URI = 'mongodb://localhost:27017/heir_test';
process.env.JWT_SECRET = 'test_jwt_secret_min_32_chars_123456';
process.env.FRONTEND_URL = 'http://localhost:3000';
// Compute Savings tests use base-sepolia. The vault service refuses to attach to a
// network without an RPC URL, so configure a placeholder for tests. Real chain calls
// are mocked via jest.spyOn in individual test cases.
process.env.EVM_RPC_URL_BASE_SEPOLIA = process.env.EVM_RPC_URL_BASE_SEPOLIA || 'https://test-rpc.invalid';