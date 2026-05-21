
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
const { generateHealthcarePDF } = await import('../generators/legal/healthcare.js');

describe('Healthcare Directive PDF Generator', () => {
  const mockFormData = {
    declarant: {
      firstName: 'John',
      lastName: 'Doe',
      name: 'John Doe',
      dateOfBirth: '1960-01-15',
      address: '123 Main St, New York, NY 10001'
    },
    healthcareAgent: {
      firstName: 'Jane',
      lastName: 'Smith',
      name: 'Jane Smith',
      address: '456 Oak Ave, Boston, MA 02101',
      phone: '555-987-6543',
      relationship: 'spouse'
    },
    lifeSustainingTreatment: {
      terminal: 'withhold',
      unconscious: 'withhold',
      dementia: 'comfort',
      artificialNutrition: 'no',
      cpr: 'no',
      ventilator: 'trial'
    },
    painManagement: {
      comfort: true,
      maxRelief: true
    },
    organDonation: {
      donate: 'all'
    },
    effectiveDate: '2026-02-06'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should generate PDF with valid data', async () => {
    const result = await generateHealthcarePDF(mockFormData, 'common-law');

    expect(result).toContain('data:application/pdf;base64,');
  });

  test('should throw error when declarant name is missing', async () => {
    const invalidData = { ...mockFormData, declarant: {} };

    await expect(generateHealthcarePDF(invalidData, 'common-law'))
      .rejects.toThrow('Missing required fields for healthcare directive generation');
  });

  test('should throw error when healthcare agent name is missing', async () => {
    const invalidData = { ...mockFormData, healthcareAgent: {} };

    await expect(generateHealthcarePDF(invalidData, 'common-law'))
      .rejects.toThrow('Missing required fields for healthcare directive generation');
  });

  test('should handle organ donation preferences', async () => {
    const donationVariants = [
      { donate: 'all' },
      { donate: 'none' },
      { donate: 'specific', specificOrgans: 'kidneys, corneas' },
      { donate: 'research' }
    ];

    for (const organDonation of donationVariants) {
      const data = { ...mockFormData, organDonation };
      const result = await generateHealthcarePDF(data, 'common-law');
      expect(result).toContain('data:application/pdf;base64,');
    }
  });

  test('should handle life-sustaining treatment preferences', async () => {
    const treatmentPrefs = {
      terminal: 'provide',
      unconscious: 'provide',
      dementia: 'provide',
      artificialNutrition: 'yes',
      cpr: 'yes',
      ventilator: 'yes'
    };
    const data = { ...mockFormData, lifeSustainingTreatment: treatmentPrefs };
    const result = await generateHealthcarePDF(data, 'common-law');

    expect(result).toContain('data:application/pdf;base64,');
  });

  test('should handle different jurisdictions', async () => {
    const jurisdictions = ['common-law', 'civil-law', 'US-CA', 'US-NY', 'UK'];

    for (const jurisdiction of jurisdictions) {
      const result = await generateHealthcarePDF(mockFormData, jurisdiction);
      expect(result).toContain('data:application/pdf;base64,');
    }
  });
});
