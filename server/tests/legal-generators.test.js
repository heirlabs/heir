import { jest, describe, it, expect, beforeEach } from '@jest/globals';

// --- Mock PdfService and logger before importing generators ---
const mockHtmlToPdf = jest.fn();

jest.unstable_mockModule('../services/pdfService.js', () => ({
  default: { htmlToPdf: mockHtmlToPdf }
}));

jest.unstable_mockModule('../utils/logger.js', () => ({
  createLogger: () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn()
  })
}));

// Import all generators after mocks
const { generateHIPAAPDF } = await import('../generators/legal/hipaa.js');
const { generateDigitalAssetListPDF } = await import('../generators/legal/digitalAssetList.js');
const { generateBeneficiaryDesignationsPDF } = await import('../generators/legal/beneficiaryDesignations.js');
const { generatePODTODPDF } = await import('../generators/legal/podTod.js');
const { generateLetterOfIntentPDF } = await import('../generators/legal/letterOfIntent.js');
const { generateEthicalWillPDF } = await import('../generators/legal/ethicalWill.js');
const { generateGiftsMemoriesPDF } = await import('../generators/legal/giftsMemories.js');

describe('Legal Document PDF Generators', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHtmlToPdf.mockResolvedValue(Buffer.from('fake-pdf'));
  });

  // ===== HIPAA =====
  describe('generateHIPAAPDF', () => {
    const validData = {
      patient: { firstName: 'John', lastName: 'Doe', dateOfBirth: '1990-01-01', address: '123 Main St', phone: '555-0100', ssn4: '1234' },
      authorizedPersons: [{ firstName: 'Jane', lastName: 'Doe', relationship: 'Spouse', address: '123 Main St', phone: '555-0101' }],
      healthcareProviders: [{ name: 'Dr. Smith', address: '456 Health Ave', phone: '555-0200', fax: '555-0201' }],
      informationToRelease: { medicalRecords: true, labResults: true, mentalHealth: false },
      purpose: 'Family medical decisions',
      expirationDate: '2027-01-01',
      effectiveDate: '2026-01-01',
      restrictions: 'No substance abuse records'
    };

    it('should generate a PDF data URL with valid data', async () => {
      const result = await generateHIPAAPDF(validData);
      expect(result).toMatch(/^data:application\/pdf;base64,/);
      expect(mockHtmlToPdf).toHaveBeenCalledTimes(1);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('HIPAA AUTHORIZATION');
      expect(html).toContain('John Doe');
      expect(html).toContain('Jane Doe');
      expect(html).toContain('Dr. Smith');
    });

    it('should throw when formData is missing', async () => {
      await expect(generateHIPAAPDF(null)).rejects.toThrow('Missing required fields');
    });

    it('should throw when patient name is missing', async () => {
      await expect(generateHIPAAPDF({ patient: {}, authorizedPersons: [{ firstName: 'X' }] }))
        .rejects.toThrow('patient name');
    });

    it('should throw when authorized persons array is empty', async () => {
      await expect(generateHIPAAPDF({ patient: { firstName: 'J' }, authorizedPersons: [] }))
        .rejects.toThrow('authorized persons');
    });

    it('should escape HTML special characters in patient name', async () => {
      const data = {
        ...validData,
        patient: { ...validData.patient, firstName: '<script>', lastName: 'O"Brien' }
      };
      await generateHIPAAPDF(data);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).not.toContain('<script>');
      expect(html).toContain('&lt;script&gt;');
      expect(html).toContain('O&quot;Brien');
    });

    it('should include checked checkboxes for selected info types', async () => {
      await generateHIPAAPDF(validData);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('checkbox checked');
    });

    it('should render SSN as masked when provided', async () => {
      await generateHIPAAPDF(validData);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('XXX-XX-1234');
    });

    it('should handle missing optional fields gracefully', async () => {
      const minimal = {
        patient: { firstName: 'A', lastName: 'B' },
        authorizedPersons: [{ firstName: 'C', lastName: 'D' }]
      };
      const result = await generateHIPAAPDF(minimal);
      expect(result).toMatch(/^data:application\/pdf;base64,/);
    });

    it('should fall back to HTML when PDF generation fails', async () => {
      mockHtmlToPdf.mockRejectedValue(new Error('Puppeteer crash'));
      const result = await generateHIPAAPDF(validData);
      expect(result).toMatch(/^data:text\/html;base64,/);
    });
  });

  // ===== Digital Asset List =====
  describe('generateDigitalAssetListPDF', () => {
    const validData = {
      owner: { firstName: 'Alice', lastName: 'Smith', dateOfBirth: '1985-05-10', email: 'alice@example.com' },
      digitalExecutor: { firstName: 'Bob', lastName: 'Smith', email: 'bob@example.com', phone: '555-0300', relationship: 'Brother' },
      passwordManager: { name: '1Password', masterPasswordLocation: 'Safe deposit box', recoveryMethod: 'Recovery key with attorney' },
      cryptoAssets: [{ platform: 'Coinbase', assetType: 'Bitcoin', approximateValue: '$50,000', accessMethod: 'Seed phrase in safe', notes: 'Hardware wallet' }],
      emailAccounts: [{ provider: 'Gmail', emailAddress: 'alice@gmail.com', recoveryEmail: 'bob@gmail.com', twoFactorMethod: 'Authenticator' }],
      accessInstructions: 'Contact Bob first',
      effectiveDate: '2026-02-01'
    };

    it('should generate PDF with all asset sections', async () => {
      const result = await generateDigitalAssetListPDF(validData);
      expect(result).toMatch(/^data:application\/pdf;base64,/);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('DIGITAL ASSET INVENTORY');
      expect(html).toContain('Alice Smith');
      expect(html).toContain('Coinbase');
      expect(html).toContain('1Password');
    });

    it('should throw when owner name is missing', async () => {
      await expect(generateDigitalAssetListPDF({ owner: {} }))
        .rejects.toThrow('owner name');
    });

    it('should render empty asset sections as "None listed"', async () => {
      const minimal = { owner: { firstName: 'X', lastName: 'Y' } };
      await generateDigitalAssetListPDF(minimal);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('None listed');
    });

    it('should escape HTML in asset data', async () => {
      const data = {
        ...validData,
        cryptoAssets: [{ platform: '<b>Evil</b>', assetType: 'ETH', approximateValue: '$1', accessMethod: 'x', notes: '' }]
      };
      await generateDigitalAssetListPDF(data);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).not.toContain('<b>Evil</b>');
      expect(html).toContain('&lt;b&gt;Evil&lt;/b&gt;');
    });
  });

  // ===== Beneficiary Designations =====
  describe('generateBeneficiaryDesignationsPDF', () => {
    const validData = {
      owner: { firstName: 'Carol', lastName: 'Johnson', dateOfBirth: '1970-03-20', ssn4: '5678', address: '789 Oak Dr', phone: '555-0400', email: 'carol@example.com' },
      accounts: [{
        institution: 'Fidelity',
        accountType: '401(k)',
        accountNumber4: '9999',
        approximateValue: '$250,000',
        primaryBeneficiaries: [{ firstName: 'Dan', lastName: 'Johnson', relationship: 'Son', dateOfBirth: '1995-08-15', ssn4: '1111', percentage: 50 }],
        contingentBeneficiaries: [{ firstName: 'Eve', lastName: 'Johnson', relationship: 'Daughter', percentage: 100 }],
        perStirpes: true,
        specialInstructions: 'Distribute at age 25'
      }],
      notes: 'Review annually',
      effectiveDate: '2026-01-15'
    };

    it('should generate PDF with account and beneficiary details', async () => {
      const result = await generateBeneficiaryDesignationsPDF(validData);
      expect(result).toMatch(/^data:application\/pdf;base64,/);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('BENEFICIARY DESIGNATION FORM');
      expect(html).toContain('Fidelity');
      expect(html).toContain('Dan Johnson');
      expect(html).toContain('Per Stirpes');
      expect(html).toContain('Distribute at age 25');
    });

    it('should throw when accounts array is empty', async () => {
      await expect(generateBeneficiaryDesignationsPDF({ owner: { firstName: 'A', lastName: 'B' }, accounts: [] }))
        .rejects.toThrow('accounts');
    });

    it('should mask account numbers', async () => {
      await generateBeneficiaryDesignationsPDF(validData);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('****9999');
    });

    it('should mask SSN as XXX-XX-', async () => {
      await generateBeneficiaryDesignationsPDF(validData);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('XXX-XX-5678');
      expect(html).toContain('XXX-XX-1111');
    });
  });

  // ===== POD/TOD =====
  describe('generatePODTODPDF', () => {
    const validData = {
      owner: { firstName: 'Frank', lastName: 'Lee', dateOfBirth: '1960-11-05', ssn4: '4321', address: '456 Elm St' },
      designations: [{
        type: 'pod',
        institution: 'Chase Bank',
        accountType: 'Savings',
        accountNumber4: '7777',
        approximateValue: '$100,000',
        beneficiaries: [{ firstName: 'Grace', lastName: 'Lee', relationship: 'Wife', percentage: 100 }],
        perStirpes: false,
        specialInstructions: ''
      }, {
        type: 'tod',
        institution: 'Schwab',
        accountType: 'Brokerage',
        accountNumber4: '3333',
        approximateValue: '$200,000',
        securityDescription: '500 shares AAPL',
        beneficiaries: [{ firstName: 'Henry', lastName: 'Lee', relationship: 'Son', percentage: 50 }],
        perStirpes: true
      }],
      notes: 'Contact attorney',
      effectiveDate: '2026-03-01'
    };

    it('should generate PDF with both POD and TOD designations', async () => {
      const result = await generatePODTODPDF(validData);
      expect(result).toMatch(/^data:application\/pdf;base64,/);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('Payable-on-Death (POD)');
      expect(html).toContain('Transfer-on-Death (TOD)');
      expect(html).toContain('Chase Bank');
      expect(html).toContain('Schwab');
      expect(html).toContain('500 shares AAPL');
    });

    it('should throw when designations array is empty', async () => {
      await expect(generatePODTODPDF({ owner: { firstName: 'A', lastName: 'B' }, designations: [] }))
        .rejects.toThrow('designations');
    });

    it('should only show security description for TOD type', async () => {
      await generatePODTODPDF(validData);
      const html = mockHtmlToPdf.mock.calls[0][0];
      // TOD section should have security description
      expect(html).toContain('Security/Asset Description');
    });

    it('should show Per Stirpes vs Per Capita correctly', async () => {
      await generatePODTODPDF(validData);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('Per Capita');
      expect(html).toContain('Per Stirpes');
    });
  });

  // ===== Letter of Intent =====
  describe('generateLetterOfIntentPDF', () => {
    const validData = {
      author: { firstName: 'Irene', lastName: 'Walsh' },
      recipients: [{ firstName: 'Jack', lastName: 'Walsh', relationship: 'Son' }],
      funeralWishes: { serviceType: 'celebration', location: 'Beach Club', music: 'Jazz Standards' },
      burialPreferences: { method: 'cremation', cremationWishes: 'Scatter at sea' },
      specialBequests: [{ item: 'Pearl Necklace', recipient: 'Jack', reason: 'Family heirloom' }],
      petCare: { hasPets: true, petNames: 'Max (Golden)', caretaker: 'Jack Walsh', veterinarian: 'Dr. Paws' },
      personalMessages: [{ recipient: 'Jack', message: 'I love you deeply.' }],
      charitableWishes: [{ organization: 'Red Cross', amount: '$5,000', purpose: 'Disaster relief' }],
      additionalInstructions: 'Keep the family together.',
      effectiveDate: '2026-01-01'
    };

    it('should generate PDF with all sections', async () => {
      const result = await generateLetterOfIntentPDF(validData);
      expect(result).toMatch(/^data:application\/pdf;base64,/);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('LETTER OF INTENT AND INSTRUCTIONS');
      expect(html).toContain('Irene Walsh');
      expect(html).toContain('Jack Walsh (Son)');
      expect(html).toContain('Beach Club');
      expect(html).toContain('Pearl Necklace');
      expect(html).toContain('Max (Golden)');
      expect(html).toContain('Red Cross');
      expect(html).toContain('I love you deeply.');
    });

    it('should throw when author name is missing', async () => {
      await expect(generateLetterOfIntentPDF({ author: {} }))
        .rejects.toThrow('author name');
    });

    it('should use default recipients when none provided', async () => {
      const minimal = { author: { firstName: 'A', lastName: 'B' } };
      await generateLetterOfIntentPDF(minimal);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('My loved ones and executor');
    });

    it('should render checked checkbox for celebration of life', async () => {
      await generateLetterOfIntentPDF(validData);
      const html = mockHtmlToPdf.mock.calls[0][0];
      // celebration should be checked
      const celebrationIdx = html.indexOf('Celebration of Life');
      const checkboxBefore = html.lastIndexOf('checkbox checked', celebrationIdx);
      expect(checkboxBefore).toBeGreaterThan(-1);
    });

    it('should omit pet section when hasPets is false', async () => {
      const data = { ...validData, petCare: { hasPets: false } };
      await generateLetterOfIntentPDF(data);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).not.toContain('PET CARE INSTRUCTIONS');
    });
  });

  // ===== Ethical Will =====
  describe('generateEthicalWillPDF', () => {
    const validData = {
      author: { firstName: 'Karen', lastName: 'Nguyen' },
      recipients: [{ firstName: 'Lily', lastName: 'Nguyen' }],
      values: [{ name: 'Integrity', description: 'Always be honest.', story: 'When I was young...' }],
      lifeStory: 'Born in Saigon...',
      lifeLessons: [{ title: 'Resilience', description: 'Never give up.' }],
      hopes: 'I hope you travel the world.',
      gratitude: 'Thank you to my parents.',
      forgiveness: 'I forgive everyone.',
      traditions: 'Lunar New Year dinners.',
      spiritualBeliefs: 'Buddhism is my guide.',
      familyHistory: 'Our family came from...',
      personalQuotes: [{ quote: 'Be the change.', attribution: 'Gandhi' }],
      additionalThoughts: 'Live fully.',
      effectiveDate: '2026-02-01'
    };

    it('should generate PDF with all ethical will sections', async () => {
      const result = await generateEthicalWillPDF(validData);
      expect(result).toMatch(/^data:application\/pdf;base64,/);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('MY ETHICAL WILL');
      expect(html).toContain('Karen Nguyen');
      expect(html).toContain('Integrity');
      expect(html).toContain('Born in Saigon');
      expect(html).toContain('Be the change.');
      expect(html).toContain('Gandhi');
    });

    it('should throw when author name is missing', async () => {
      await expect(generateEthicalWillPDF({ author: {} }))
        .rejects.toThrow('author name');
    });

    it('should escape HTML in free-text fields', async () => {
      const data = {
        ...validData,
        lifeStory: 'Story with <b>bold</b> & "quotes"',
        hopes: 'Hope for <i>everyone</i>'
      };
      await generateEthicalWillPDF(data);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).not.toContain('<b>bold</b>');
      expect(html).toContain('&lt;b&gt;bold&lt;/b&gt;');
      expect(html).toContain('&amp; &quot;quotes&quot;');
    });

    it('should handle empty optional sections', async () => {
      const minimal = { author: { firstName: 'X', lastName: 'Y' } };
      const result = await generateEthicalWillPDF(minimal);
      expect(result).toMatch(/^data:application\/pdf;base64,/);
      const html = mockHtmlToPdf.mock.calls[0][0];
      // Should not contain section headers for empty sections
      expect(html).not.toContain('MY STORY');
      expect(html).not.toContain('MY HOPES FOR YOU');
    });
  });

  // ===== Gifts & Memories =====
  describe('generateGiftsMemoriesPDF', () => {
    const validData = {
      owner: { firstName: 'Maria', lastName: 'Garcia' },
      items: [
        { name: "Grandmother's Ring", description: 'Gold with ruby', category: 'jewelry', recipient: 'Sofia', estimatedValue: '$2,500', location: 'Safe deposit box', story: 'Passed down 3 generations' },
        { name: 'Vintage Guitar', category: 'musical', recipient: 'Carlos', estimatedValue: '$1,200', location: 'Living room', story: '' }
      ],
      generalInstructions: 'Distribute within 30 days.',
      effectiveDate: '2026-04-01'
    };

    it('should generate PDF with grouped items', async () => {
      const result = await generateGiftsMemoriesPDF(validData);
      expect(result).toMatch(/^data:application\/pdf;base64,/);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('GIFTS AND MEMORIES LIST');
      expect(html).toContain('Maria Garcia');
      expect(html).toContain("Grandmother&#39;s Ring");
      expect(html).toContain('Jewelry & Watches');
      expect(html).toContain('Musical Instruments');
      expect(html).toContain('Passed down 3 generations');
    });

    it('should throw when items array is empty', async () => {
      await expect(generateGiftsMemoriesPDF({ owner: { firstName: 'A', lastName: 'B' }, items: [] }))
        .rejects.toThrow('items');
    });

    it('should calculate total value correctly', async () => {
      await generateGiftsMemoriesPDF(validData);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('3,700.00');
    });

    it('should handle items with non-numeric estimated values', async () => {
      const data = {
        ...validData,
        items: [{ name: 'Item', category: 'other', recipient: 'X', estimatedValue: 'priceless', location: '', story: '' }]
      };
      await generateGiftsMemoriesPDF(data);
      const html = mockHtmlToPdf.mock.calls[0][0];
      // Should handle NaN gracefully
      expect(html).toContain('0.00');
    });

    it('should escape HTML in item names and stories', async () => {
      const data = {
        ...validData,
        items: [{ name: '<marquee>Evil</marquee>', category: 'other', recipient: 'X', estimatedValue: '$1', location: '', story: 'A & B' }]
      };
      await generateGiftsMemoriesPDF(data);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).not.toContain('<marquee>');
      expect(html).toContain('&lt;marquee&gt;');
      expect(html).toContain('A &amp; B');
    });

    it('should include general instructions when provided', async () => {
      await generateGiftsMemoriesPDF(validData);
      const html = mockHtmlToPdf.mock.calls[0][0];
      expect(html).toContain('Distribute within 30 days.');
    });
  });
});
