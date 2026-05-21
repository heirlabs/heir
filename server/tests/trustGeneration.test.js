
import { jest } from '@jest/globals';

// Use unstable_mockModule for ESM mocking
jest.unstable_mockModule('../services/pdfService.js', () => ({
  default: {
    htmlToPdf: jest.fn().mockResolvedValue(Buffer.from('mock-pdf-content'))
  }
}));

jest.unstable_mockModule('../utils/logger.js', () => ({
  createLogger: jest.fn().mockReturnValue({
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
  })
}));

// Dynamic import for module under test
const { generateTrustPDF } = await import('../generators/legal/trust.js');

describe('Trust PDF Generator', () => {
  const mockFormData = {
    trustor: {
      firstName: 'John',
      lastName: 'Doe',
      name: 'John Doe',
      address: '123 Main St, New York, NY 10001'
    },
    trustee: {
      firstName: 'Jane',
      lastName: 'Smith',
      name: 'Jane Smith',
      address: '456 Oak Ave, Boston, MA 02101'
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
        value: '50000',
        type: 'digital'
      }
    ],
    trustType: 'revocable'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should generate PDF with valid data (revocable trust)', async () => {
    const result = await generateTrustPDF(mockFormData, 'common-law');

    expect(result).toContain('data:application/pdf;base64,');
  });

  test('should generate PDF with valid data (irrevocable trust)', async () => {
    const irrevocableData = { ...mockFormData, trustType: 'irrevocable' };
    const result = await generateTrustPDF(irrevocableData, 'common-law');

    expect(result).toContain('data:application/pdf;base64,');
  });

  test('should throw error when trustor name is missing', async () => {
    const invalidData = { ...mockFormData, trustor: {} };

    await expect(generateTrustPDF(invalidData, 'common-law'))
      .rejects.toThrow('Missing required fields for trust generation');
  });

  test('should throw error when trustee name is missing', async () => {
    const invalidData = { ...mockFormData, trustee: {} };

    await expect(generateTrustPDF(invalidData, 'common-law'))
      .rejects.toThrow('Missing required fields for trust generation');
  });

  test('should throw error when beneficiaries array is empty', async () => {
    const invalidData = { ...mockFormData, beneficiaries: [] };

    await expect(generateTrustPDF(invalidData, 'common-law'))
      .rejects.toThrow('Missing required fields for trust generation');
  });

  test('should handle different jurisdictions', async () => {
    const jurisdictions = ['common-law', 'civil-law', 'US-CA', 'US-NY', 'UK'];

    for (const jurisdiction of jurisdictions) {
      const result = await generateTrustPDF(mockFormData, jurisdiction);
      expect(result).toContain('data:application/pdf;base64,');
    }
  });
});
