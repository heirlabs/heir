
import { jest } from '@jest/globals';

// Use unstable_mockModule for ESM mocking
jest.unstable_mockModule('../utils/ipfs.js', () => ({
  uploadPDFToIPFS: jest.fn().mockResolvedValue({
    ipfsHash: 'QmHash123',
    url: 'https://gateway.pinata.cloud/ipfs/QmHash123'
  }),
  isIPFSConfigured: jest.fn().mockReturnValue(true)
}));

jest.unstable_mockModule('puppeteer-core', () => ({
  default: {
    launch: jest.fn().mockResolvedValue({
      newPage: jest.fn().mockResolvedValue({
        setContent: jest.fn().mockResolvedValue(undefined),
        pdf: jest.fn().mockResolvedValue(Buffer.from('mock-pdf-content')),
      }),
      close: jest.fn().mockResolvedValue(undefined),
    }),
  },
  launch: jest.fn().mockResolvedValue({
    newPage: jest.fn().mockResolvedValue({
      setContent: jest.fn().mockResolvedValue(undefined),
      pdf: jest.fn().mockResolvedValue(Buffer.from('mock-pdf-content')),
    }),
    close: jest.fn().mockResolvedValue(undefined),
  })
}));

jest.unstable_mockModule('fs', () => ({
  default: {
    existsSync: jest.fn().mockReturnValue(true),
    accessSync: jest.fn().mockReturnValue(undefined),
    promises: {
      readFile: jest.fn().mockResolvedValue('mock-file-content'),
    }
  },
  existsSync: jest.fn().mockReturnValue(true),
  accessSync: jest.fn().mockReturnValue(undefined),
  promises: {
    readFile: jest.fn().mockResolvedValue('mock-file-content'),
  }
}));

// Dynamic import for module under test
const { generateWillPDF } = await import('../generators/legal/will.js');
const ipfsUtils = await import('../utils/ipfs.js');

describe('Will PDF Generator', () => {
  const mockFormData = {
    testator: {
      firstName: 'John',
      lastName: 'Doe',
      address: '123 Main St',
      city: 'New York',
      state: 'NY',
      zip: '10001',
      country: 'USA'
    },
    executor: {
      firstName: 'Jane',
      lastName: 'Doe',
      relationship: 'spouse'
    },
    beneficiaries: [
      {
        name: 'Alice Doe',
        relationship: 'daughter',
        percentage: 50
      },
      {
        name: 'Bob Doe',
        relationship: 'son',
        percentage: 50
      }
    ],
    assets: [
      {
        description: 'Crypto Wallet',
        value: '10000'
      }
    ]
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should generate PDF and upload to IPFS when configured', async () => {
    const result = await generateWillPDF(mockFormData, 'us');
    
    expect(result).toBe('https://gateway.pinata.cloud/ipfs/QmHash123');
    expect(ipfsUtils.uploadPDFToIPFS).toHaveBeenCalled();
  });

  test('should return base64 when IPFS is not configured', async () => {
    ipfsUtils.isIPFSConfigured.mockReturnValue(false);
    
    const result = await generateWillPDF(mockFormData, 'us');
    
    expect(result).toContain('data:application/pdf;base64,');
    expect(ipfsUtils.uploadPDFToIPFS).not.toHaveBeenCalled();
  });
});
