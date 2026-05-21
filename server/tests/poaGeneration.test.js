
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
const { generatePOAPDF } = await import('../generators/legal/poa.js');

describe('POA PDF Generator', () => {
  const mockFormData = {
    principal: {
      firstName: 'John',
      lastName: 'Doe',
      name: 'John Doe',
      address: '123 Main St, New York, NY 10001',
      dateOfBirth: '1960-01-15',
      phone: '555-123-4567'
    },
    agent: {
      firstName: 'Jane',
      lastName: 'Smith',
      name: 'Jane Smith',
      address: '456 Oak Ave, Boston, MA 02101',
      phone: '555-987-6543',
      relationship: 'spouse'
    },
    poaType: 'general',
    powers: [
      'Banking and financial transactions',
      'Real estate transactions',
      'Tax matters'
    ],
    limitations: 'Agent may not make gifts exceeding $15,000 per year.',
    effectiveDate: '2026-02-06'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should generate PDF with valid data (general POA)', async () => {
    const result = await generatePOAPDF(mockFormData, 'common-law');

    expect(result).toContain('data:application/pdf;base64,');
  });

  test('should generate PDF with valid data (durable POA)', async () => {
    const durableData = { ...mockFormData, poaType: 'durable' };
    const result = await generatePOAPDF(durableData, 'common-law');

    expect(result).toContain('data:application/pdf;base64,');
  });

  test('should throw error when principal name is missing', async () => {
    const invalidData = { ...mockFormData, principal: {} };

    await expect(generatePOAPDF(invalidData, 'common-law'))
      .rejects.toThrow('Missing required fields for POA generation');
  });

  test('should throw error when agent name is missing', async () => {
    const invalidData = { ...mockFormData, agent: {} };

    await expect(generatePOAPDF(invalidData, 'common-law'))
      .rejects.toThrow('Missing required fields for POA generation');
  });

  test('should handle powers array and limitations', async () => {
    const dataWithPowers = {
      ...mockFormData,
      powers: [
        'Banking and financial transactions',
        'Investment management',
        'Insurance matters',
        'Digital assets and online accounts'
      ],
      limitations: 'Agent may not sell real property without court approval.'
    };
    const result = await generatePOAPDF(dataWithPowers, 'common-law');

    expect(result).toContain('data:application/pdf;base64,');
  });

  test('should handle different jurisdictions', async () => {
    const jurisdictions = ['common-law', 'civil-law', 'US-CA', 'US-NY', 'UK'];

    for (const jurisdiction of jurisdictions) {
      const result = await generatePOAPDF(mockFormData, jurisdiction);
      expect(result).toContain('data:application/pdf;base64,');
    }
  });
});
