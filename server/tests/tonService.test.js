
import { jest } from '@jest/globals';
import TONService from '../services/tonService.js';

// Valid addresses for testing
const VALID_ADDRESS_1 = 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N';
const VALID_ADDRESS_2 = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
const VALID_ADDRESS_3 = 'EQD__________________________________________0vo';

// Mock Dictionary from @ton/core
const mockDictionary = {
  set: jest.fn(),
  endCell: jest.fn().mockReturnValue({}),
};

// Mock @ton/core
jest.mock('@ton/core', () => {
  const original = jest.requireActual('@ton/core');
  
  // We'll use the real Address implementation if possible, or mock it better if needed.
  // Since real Address validation is strict, we should use valid addresses in tests.
  // But here we are mocking the module, so we control what Address.parse does.
  // If the error persists, it means Jest is not using this mock for the internal imports in tonService.js
  // unless we use unstable_mockModule (for ESM) or ensure this mock works.
  
  // Actually, for ESM, jest.mock might not work for dependencies of imported modules if not using babel-jest/ts-jest with transforms.
  // But we are using `node --experimental-vm-modules` which supports ESM mocking via jest.unstable_mockModule.
  // Standard jest.mock works for CJS mostly.
  
  // Let's rely on valid addresses instead of mocking @ton/core heavily, 
  // but if we do mock, we must be careful.
  // Since the previous error showed the real Address.js being used, my jest.mock call didn't work for the dependency.
  
  // So I'll remove the mock for @ton/core and @ton/ton and rely on real implementations with valid data.
  // Only mock network calls (TonClient).
  
  return original;
});

// Mock @ton/ton - verify if jest.mock works. If not, use unstable_mockModule
// For node native ESM, we should use unstable_mockModule for all mocks of ESM dependencies.
jest.unstable_mockModule('@ton/ton', () => ({
  TonClient: jest.fn().mockImplementation(() => ({
    getBalance: jest.fn().mockResolvedValue(BigInt(1000000000)),
    callGetMethod: jest.fn().mockResolvedValue({
      stack: {
        readBigNumber: jest.fn().mockReturnValue(BigInt(123)),
        readAddress: jest.fn().mockReturnValue({ toString: () => VALID_ADDRESS_1 }),
        readBoolean: jest.fn().mockReturnValue(true),
      }
    }),
    open: jest.fn().mockReturnValue({
      sender: jest.fn().mockReturnValue({
        send: jest.fn().mockResolvedValue({ hash: 'tx-hash' })
      }),
      getSeqno: jest.fn().mockResolvedValue(1),
    }),
    runMethod: jest.fn().mockResolvedValue({})
  })),
  WalletContractV4: {
    create: jest.fn().mockReturnValue({
      address: { toString: () => 'EQDeployerAddress' }
    })
  },
  internal: jest.fn(),
  fromNano: jest.fn(val => (Number(val) / 1e9).toString()),
  toNano: jest.fn(val => BigInt(val * 1e9)),
}));

jest.unstable_mockModule('@ton/crypto', () => ({
  mnemonicNew: jest.fn().mockResolvedValue(['word1', 'word2']),
  mnemonicToPrivateKey: jest.fn().mockResolvedValue({
    publicKey: Buffer.from('pubkey'),
    secretKey: Buffer.from('secret')
  }),
}));

describe('TON Service Implementation', () => {
  let tonService;

  beforeEach(async () => {
    // Re-import after mocking
    const { default: Service } = await import('../services/tonService.js');
    tonService = new Service();
    jest.clearAllMocks();
  });

  describe('prepareInitialData', () => {
    test('should create initial data cell with dictionaries', () => {
      const contractData = {
        ownerAddress: VALID_ADDRESS_1,
        beneficiaries: [
          { address: VALID_ADDRESS_2, percentage: 50 },
          { address: VALID_ADDRESS_3, percentage: 50 }
        ],
        assets: [
          { type: 'native', value: 100 }
        ],
        conditions: { timelock: 1000 }
      };

      const result = tonService.prepareInitialData(contractData);
      
      expect(result).toBeDefined();
    });
  });

  describe('compileFUNCCode', () => {
    test('should throw error for FUNC source code when compiler service is not configured', async () => {
      const sourceCode = '#include "stdlib.fc"; void main() {}';
      await expect(tonService.compileFUNCCode(sourceCode)).rejects.toThrow('FUNC compilation requires compiler service');
    });
  });

  describe('waitForTransaction', () => {
    test('should wait for contract to be active', async () => {
      // Mock client
      const mockClient = {
        getBalance: jest.fn().mockResolvedValue(BigInt(100)),
        runMethod: jest.fn().mockResolvedValue({})
      };

      const result = await tonService.waitForTransaction(mockClient, VALID_ADDRESS_1);
      
      expect(result).toBe(true);
    });
  });
});
