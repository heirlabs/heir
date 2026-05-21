import { describe, it, expect, vi } from 'vitest';
import {
  assetValidationSchema,
  beneficiaryValidationSchema,
  deadMansSwitchValidationSchema,
  inheritanceTemplateValidationSchema,
  validateWizardStep,
  validateField
} from '../validationSchemas';

// Mock the utilities
vi.mock('../formValidation', () => ({
  validateAddress: vi.fn(),
  validateAmount: vi.fn(),
  validateTokenId: vi.fn()
}));

vi.mock('../../services/helius', () => ({
  isValidSolanaAddress: vi.fn((address) => {
    // Mock implementation - valid Solana addresses are base58 and 32-44 chars
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
  })
}));

describe('Asset Validation Schema', () => {
  describe('Address Validation', () => {
    it('should validate EVM addresses', () => {
      const validEVMAddress = '0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b2';
      const result = assetValidationSchema.address.validator(validEVMAddress, { blockchain: 'evm' });
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid EVM addresses', () => {
      const invalidAddress = '0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b'; // too short
      const result = assetValidationSchema.address.validator(invalidAddress, { blockchain: 'evm' });
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Invalid EVM address format');
    });

    it('should validate Solana addresses', () => {
      const validSolanaAddress = 'DjVE6JNiYqPL2QXyCUUh8rNjHrbz9hXHNYt99MQ59qw1';
      const result = assetValidationSchema.address.validator(validSolanaAddress, { blockchain: 'solana' });
      expect(result.isValid).toBe(true);
    });

    it('should reject empty addresses', () => {
      const result = assetValidationSchema.address.validator('', { blockchain: 'evm' });
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Asset address is required');
    });

    it('should default to EVM validation without context', () => {
      const validEVMAddress = '0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b2';
      const result = assetValidationSchema.address.validator(validEVMAddress);
      expect(result.isValid).toBe(true);
    });
  });

  describe('Amount Validation', () => {
    it('should validate positive numbers', () => {
      const result = assetValidationSchema.amount.validator('100.5');
      expect(result.isValid).toBe(true);
    });

    it('should reject zero or negative amounts', () => {
      const zeroResult = assetValidationSchema.amount.validator('0');
      expect(zeroResult.isValid).toBe(false);
      expect(zeroResult.error).toBe('Amount must be greater than 0');

      const negativeResult = assetValidationSchema.amount.validator('-10');
      expect(negativeResult.isValid).toBe(false);
      expect(negativeResult.error).toBe('Amount must be greater than 0');
    });

    it('should reject non-numeric values', () => {
      const result = assetValidationSchema.amount.validator('not a number');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Amount must be a number');
    });

    it('should reject empty amounts', () => {
      const result = assetValidationSchema.amount.validator('');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Amount is required');
    });

    it('should limit decimal places', () => {
      const tooManyDecimals = '1.1234567890123456789';
      const result = assetValidationSchema.amount.validator(tooManyDecimals);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Maximum 18 decimal places allowed');
    });

    it('should accept valid decimal amounts', () => {
      const validDecimal = '1.123456789012345678';
      const result = assetValidationSchema.amount.validator(validDecimal);
      expect(result.isValid).toBe(true);
    });
  });

  describe('Token ID Validation', () => {
    it('should not require token ID for non-NFT assets', () => {
      const result = assetValidationSchema.tokenId.validator('', { assetType: 'token' });
      expect(result.isValid).toBe(true);
    });

    it('should require token ID for NFTs', () => {
      const result = assetValidationSchema.tokenId.validator('', { assetType: 'nft' });
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Token ID is required for NFTs');
    });

    it('should validate alphanumeric token IDs', () => {
      const validResult = assetValidationSchema.tokenId.validator('ABC123', { assetType: 'nft' });
      expect(validResult.isValid).toBe(true);

      const invalidResult = assetValidationSchema.tokenId.validator('ABC-123!', { assetType: 'nft' });
      expect(invalidResult.isValid).toBe(false);
      expect(invalidResult.error).toBe('Token ID must be alphanumeric');
    });
  });
});

describe('Beneficiary Validation Schema', () => {
  describe('Name Validation', () => {
    it('should validate proper names', () => {
      const validNames = ["John Doe", "Mary O'Connor", "Jean-Pierre"];
      
      validNames.forEach(name => {
        const result = beneficiaryValidationSchema.name.validator(name);
        expect(result.isValid).toBe(true);
      });
    });

    it('should reject empty names', () => {
      const result = beneficiaryValidationSchema.name.validator('');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Beneficiary name is required');
    });

    it('should reject names with invalid characters', () => {
      const result = beneficiaryValidationSchema.name.validator('John123');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Name can only contain letters, spaces, apostrophes, and hyphens');
    });

    it('should enforce length limits', () => {
      const longName = 'a'.repeat(101);
      const result = beneficiaryValidationSchema.name.validator(longName);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Name must be 100 characters or less');
    });
  });

  describe('Percentage Validation', () => {
    it('should validate percentages within range', () => {
      const validPercentages = ['50', '25.5', '0.01', '100'];
      
      validPercentages.forEach(percentage => {
        const result = beneficiaryValidationSchema.percentage.validator(percentage);
        expect(result.isValid).toBe(true);
      });
    });

    it('should reject percentages outside valid range', () => {
      const tooSmallResult = beneficiaryValidationSchema.percentage.validator('0');
      expect(tooSmallResult.isValid).toBe(false);
      expect(tooSmallResult.error).toBe('Percentage must be between 0.01 and 100');

      const tooLargeResult = beneficiaryValidationSchema.percentage.validator('101');
      expect(tooLargeResult.isValid).toBe(false);
      expect(tooLargeResult.error).toBe('Percentage must be between 0.01 and 100');
    });

    it('should check total percentage with context', () => {
      const allBeneficiaries = [
        { percentage: '50' },
        { percentage: '40' }
      ];
      
      const result = beneficiaryValidationSchema.percentage.validator('20', { allBeneficiaries });
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Total percentage exceeds 100%');
    });

    it('should allow total percentage equal to 100%', () => {
      const allBeneficiaries = [
        { percentage: '50' },
        { percentage: '30' }
      ];
      
      const result = beneficiaryValidationSchema.percentage.validator('20', { allBeneficiaries });
      expect(result.isValid).toBe(true);
    });
  });

  describe('Relationship Validation', () => {
    it('should allow empty relationships', () => {
      const result = beneficiaryValidationSchema.relationship.validator('');
      expect(result.isValid).toBe(true);
    });

    it('should enforce length limits', () => {
      const longRelationship = 'a'.repeat(51);
      const result = beneficiaryValidationSchema.relationship.validator(longRelationship);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Relationship must be 50 characters or less');
    });

    it('should accept valid relationships', () => {
      const validRelationships = ['spouse', 'child', 'sibling', 'parent'];
      
      validRelationships.forEach(relationship => {
        const result = beneficiaryValidationSchema.relationship.validator(relationship);
        expect(result.isValid).toBe(true);
      });
    });
  });
});

describe('Dead Man\'s Switch Validation Schema', () => {
  describe('Lockup Period Validation', () => {
    it('should validate reasonable lockup periods', () => {
      const validPeriods = ['30', '365', '1825']; // 30 days, 1 year, 5 years
      
      validPeriods.forEach(period => {
        const result = deadMansSwitchValidationSchema.lockupPeriod.validator(period);
        expect(result.isValid).toBe(true);
      });
    });

    it('should reject periods outside valid range', () => {
      const tooShortResult = deadMansSwitchValidationSchema.lockupPeriod.validator('0');
      expect(tooShortResult.isValid).toBe(false);
      expect(tooShortResult.error).toBe('Lockup period must be at least 1 day');

      const tooLongResult = deadMansSwitchValidationSchema.lockupPeriod.validator('40000');
      expect(tooLongResult.isValid).toBe(false);
      expect(tooLongResult.error).toBe('Lockup period cannot exceed 100 years');
    });
  });

  describe('Grace Period Validation', () => {
    it('should validate grace periods', () => {
      const result = deadMansSwitchValidationSchema.gracePeriod.validator('7');
      expect(result.isValid).toBe(true);
    });

    it('should ensure grace period is less than lockup period', () => {
      const result = deadMansSwitchValidationSchema.gracePeriod.validator('30', { lockupPeriod: '30' });
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Grace period must be less than lockup period');
    });

    it('should allow grace period less than lockup period', () => {
      const result = deadMansSwitchValidationSchema.gracePeriod.validator('7', { lockupPeriod: '30' });
      expect(result.isValid).toBe(true);
    });

    it('should reject grace periods outside valid range', () => {
      const tooLongResult = deadMansSwitchValidationSchema.gracePeriod.validator('400');
      expect(tooLongResult.isValid).toBe(false);
      expect(tooLongResult.error).toBe('Grace period cannot exceed 365 days');
    });
  });
});

describe('Inheritance Template Validation Schema', () => {
  describe('Template Type Validation', () => {
    it('should validate valid template types', () => {
      const validTypes = ['perCapita', 'perStirpes', 'forcedHeirship', 'islamic', 'custom'];
      
      validTypes.forEach(type => {
        const result = inheritanceTemplateValidationSchema.type.validator(type);
        expect(result.isValid).toBe(true);
      });
    });

    it('should reject invalid template types', () => {
      const result = inheritanceTemplateValidationSchema.type.validator('invalidType');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Please select an inheritance template');
    });

    it('should reject empty template type', () => {
      const result = inheritanceTemplateValidationSchema.type.validator('');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Please select an inheritance template');
    });
  });

  describe('Islamic Shares Validation', () => {
    it('should not validate Islamic shares for non-Islamic templates', () => {
      const result = inheritanceTemplateValidationSchema.islamicShares.validator(
        null,
        { templateType: 'perCapita' }
      );
      expect(result.isValid).toBe(true);
    });

    it('should validate Islamic inheritance shares', () => {
      const validShares = {
        sons: 2,
        daughters: 1,
        spouse: 1,
        parents: 2
      };
      
      const result = inheritanceTemplateValidationSchema.islamicShares.validator(
        validShares,
        { templateType: 'islamic' }
      );
      expect(result.isValid).toBe(true);
    });

    it('should reject negative heir counts', () => {
      const invalidShares = {
        sons: -1,
        daughters: 1
      };
      
      const result = inheritanceTemplateValidationSchema.islamicShares.validator(
        invalidShares,
        { templateType: 'islamic' }
      );
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Number of heirs cannot be negative');
    });

    it('should require at least one heir', () => {
      const noHeirs = {
        sons: 0,
        daughters: 0,
        spouse: 0,
        parents: 0
      };
      
      const result = inheritanceTemplateValidationSchema.islamicShares.validator(
        noHeirs,
        { templateType: 'islamic' }
      );
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('At least one heir must be specified');
    });
  });
});

describe('Wizard Step Validation', () => {
  describe('Asset Step Validation', () => {
    it('should require at least one asset', () => {
      const data = { assets: [] };
      const result = validateWizardStep('assets', data);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.assets).toBe('At least one asset must be added');
    });

    it('should validate each asset', () => {
      const data = {
        blockchain: 'evm',
        assets: [
          {
            address: '0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b2',
            amount: '100',
            type: 'token'
          },
          {
            address: 'invalid',
            amount: '-50',
            type: 'nft',
            tokenId: ''
          }
        ]
      };
      
      const result = validateWizardStep('assets', data);
      
      expect(result.isValid).toBe(false);
      expect(result.errors['asset_1_address']).toContain('Invalid EVM address format');
      expect(result.errors['asset_1_amount']).toBe('Amount must be greater than 0');
      expect(result.errors['asset_1_tokenId']).toBe('Token ID is required for NFTs');
    });
  });

  describe('Beneficiary Step Validation', () => {
    it('should require at least one beneficiary', () => {
      const data = { beneficiaries: [] };
      const result = validateWizardStep('beneficiaries', data);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.beneficiaries).toBe('At least one beneficiary must be added');
    });

    it('should enforce 100% total percentage', () => {
      const data = {
        blockchain: 'evm',
        beneficiaries: [
          {
            name: 'John Doe',
            address: '0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b2',
            percentage: '50'
          },
          {
            name: 'Jane Smith',
            address: '0x742d35Cc6634C0532925a3b8D4eaD4D6D7D4C9b2',
            percentage: '30'
          }
        ]
      };
      
      const result = validateWizardStep('beneficiaries', data);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.totalPercentage).toBe('Total percentage must equal 100% (currently 80.00%)');
    });

    it('should validate individual beneficiaries', () => {
      const data = {
        blockchain: 'evm',
        beneficiaries: [
          {
            name: '',
            address: 'invalid',
            percentage: '150'
          }
        ]
      };
      
      const result = validateWizardStep('beneficiaries', data);
      
      expect(result.isValid).toBe(false);
      expect(result.errors['beneficiary_0_name']).toBe('Beneficiary name is required');
      expect(result.errors['beneficiary_0_address']).toContain('Invalid EVM address format');
      expect(result.errors['beneficiary_0_percentage']).toBe('Percentage must be between 0.01 and 100');
    });
  });

  describe('Dead Man\'s Switch Step Validation', () => {
    it('should validate lockup and grace periods', () => {
      const data = {
        lockupPeriod: '30',
        gracePeriod: '7'
      };
      
      const result = validateWizardStep('deadMansSwitch', data);
      expect(result.isValid).toBe(true);
    });

    it('should reject invalid periods', () => {
      const data = {
        lockupPeriod: '0',
        gracePeriod: '50'
      };
      
      const result = validateWizardStep('deadMansSwitch', data);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.lockupPeriod).toBe('Lockup period must be at least 1 day');
      expect(result.errors.gracePeriod).toBe('Grace period must be less than lockup period');
    });
  });

  describe('Inheritance Template Step Validation', () => {
    it('should validate template selection', () => {
      const data = {
        inheritanceTemplate: {
          type: 'perCapita'
        }
      };
      
      const result = validateWizardStep('inheritanceTemplate', data);
      expect(result.isValid).toBe(true);
    });

    it('should validate Islamic template parameters', () => {
      const data = {
        inheritanceTemplate: {
          type: 'islamic',
          parameters: {
            sons: 2,
            daughters: 1,
            spouse: 1,
            parents: 0
          }
        }
      };
      
      const result = validateWizardStep('inheritanceTemplate', data);
      expect(result.isValid).toBe(true);
    });
  });
});

describe('Field Validation', () => {
  it('should validate required fields', () => {
    const schema = {
      testField: { required: true }
    };
    
    const emptyResult = validateField('testField', '', schema);
    expect(emptyResult.isValid).toBe(false);
    expect(emptyResult.error).toBe('testField is required');
    
    const validResult = validateField('testField', 'value', schema);
    expect(validResult.isValid).toBe(true);
  });

  it('should validate numeric ranges', () => {
    const schema = {
      numberField: { min: 10, max: 100 }
    };
    
    const tooSmallResult = validateField('numberField', '5', schema);
    expect(tooSmallResult.isValid).toBe(false);
    expect(tooSmallResult.error).toBe('Minimum value is 10');
    
    const tooLargeResult = validateField('numberField', '150', schema);
    expect(tooLargeResult.isValid).toBe(false);
    expect(tooLargeResult.error).toBe('Maximum value is 100');
    
    const validResult = validateField('numberField', '50', schema);
    expect(validResult.isValid).toBe(true);
  });

  it('should validate string lengths', () => {
    const schema = {
      stringField: { minLength: 3, maxLength: 10 }
    };
    
    const tooShortResult = validateField('stringField', 'hi', schema);
    expect(tooShortResult.isValid).toBe(false);
    expect(tooShortResult.error).toBe('Minimum length is 3');
    
    const tooLongResult = validateField('stringField', 'this is too long', schema);
    expect(tooLongResult.isValid).toBe(false);
    expect(tooLongResult.error).toBe('Maximum length is 10');
    
    const validResult = validateField('stringField', 'hello', schema);
    expect(validResult.isValid).toBe(true);
  });

  it('should run custom validators', () => {
    const schema = {
      customField: {
        validator: (value, context) => {
          if (value === 'forbidden') {
            return { isValid: false, error: 'This value is forbidden' };
          }
          return { isValid: true };
        }
      }
    };
    
    const invalidResult = validateField('customField', 'forbidden', schema);
    expect(invalidResult.isValid).toBe(false);
    expect(invalidResult.error).toBe('This value is forbidden');
    
    const validResult = validateField('customField', 'allowed', schema);
    expect(validResult.isValid).toBe(true);
  });

  it('should return valid for unknown fields', () => {
    const schema = {};
    const result = validateField('unknownField', 'value', schema);
    expect(result.isValid).toBe(true);
  });
});