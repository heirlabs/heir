import { z } from 'zod';
import { validateInputSecurity } from '../services/contractSecurityValidator.js';

const addressSchema = z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address format');
const solanaAddressSchema = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, 'Invalid Solana address format');
const tonAddressSchema = z.string().regex(/^(EQ|UQ)[A-Za-z0-9_-]{46}$/, 'Invalid TON address format');

// Helper to validate address based on blockchain
function isValidAddressForChain(address, blockchain) {
  if (!address) return false;
  
  if (blockchain === 'evm') {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  }
  if (blockchain === 'solana') {
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
  }
  if (blockchain === 'ton') {
    return /^(EQ|UQ)[A-Za-z0-9_-]{46}$/.test(address);
  }
  return false;
}

const assetSchema = z.object({
  type: z.enum(['native', 'token', 'nft']),
  amount: z.string().optional(),
  contractAddress: z.string().optional(),
  tokenId: z.string().optional(),
});

const beneficiarySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().optional(),
  address: z.string(),
  assets: z.array(assetSchema).optional(),
  percentage: z.number().min(0).max(100).optional(),
});

const inheritanceTemplateSchema = z.object({
  type: z.enum([
    'common-law', 'civil-law', 'islamic-mirth', 'islamic-wasiyyah', 'islamic-waqf',
    'african', 'chinese', 'christian', 'hindu', 'japanese', 'jewish', 'indigenous',
    'custom'
  ]),
  params: z.record(z.any()).optional(),
});

export function validateContractInput(input) {
  // #region agent log
  console.log('[DEBUG][A,B] validator-entry:', JSON.stringify({hasBlockchain:!!input.blockchain,blockchain:input.blockchain,hasOwner:!!input.ownerAddress,hasBeneficiaries:!!input.beneficiaries,beneficiaryCount:input.beneficiaries?.length,hasTemplate:!!input.inheritanceTemplate,templateType:typeof input.inheritanceTemplate,templateValue:input.inheritanceTemplate,hasDeadMansSwitch:!!input.deadMansSwitch,hasOwnership:!!input.ownership}));
  // #endregion
  
  try {
    // Basic structure validation - now accepts TON
    if (!input.blockchain || !['evm', 'solana', 'ton'].includes(input.blockchain)) {
      return { valid: false, errors: ['Invalid blockchain selection'] };
    }

    // Validate owner address based on blockchain
    if (!isValidAddressForChain(input.ownerAddress, input.blockchain)) {
      return { valid: false, errors: ['Invalid owner address format'] };
    }

    // Validate beneficiaries
    if (!input.beneficiaries || !Array.isArray(input.beneficiaries) || input.beneficiaries.length === 0) {
      return { valid: false, errors: ['At least one beneficiary is required'] };
    }

    for (const beneficiary of input.beneficiaries) {
      const beneficiaryValidation = beneficiarySchema.safeParse(beneficiary);
      if (!beneficiaryValidation.success) {
        // #region agent log
        console.log('[DEBUG][B] beneficiary-validation-FAILED:', JSON.stringify({beneficiary,zodError:beneficiaryValidation.error?.errors}));
        // #endregion
        return { valid: false, errors: [`Invalid beneficiary: ${beneficiaryValidation.error.message}`] };
      }

      // Validate beneficiary address based on blockchain
      if (!isValidAddressForChain(beneficiary.address, input.blockchain)) {
        // #region agent log
        console.log('[DEBUG][B] address-validation-FAILED:', JSON.stringify({address:beneficiary.address,name:beneficiary.name,blockchain:input.blockchain}));
        // #endregion
        return { valid: false, errors: [`Invalid beneficiary address: ${beneficiary.address}`] };
      }
    }

    // Validate optional multisig ownership configuration
    if (input.ownership && input.ownership.mode === 'multisig') {
      const signers = input.ownership.signers || [];
      
      if (signers.length === 0) {
        return { valid: false, errors: ['At least one signer is required for multisig'] };
      }
      
      // Validate all signers are valid addresses for the chain
      for (const signer of signers) {
        if (!isValidAddressForChain(signer, input.blockchain)) {
          return { valid: false, errors: [`Invalid multisig signer address: ${signer}`] };
        }
      }
      
      // Check for duplicate signers (case-insensitive for EVM)
      const normalizedSigners = input.blockchain === 'evm' 
        ? signers.map(s => s.toLowerCase()) 
        : signers;
      const uniqueSigners = new Set(normalizedSigners);
      if (uniqueSigners.size !== signers.length) {
        return { valid: false, errors: ['Duplicate multisig signer addresses are not allowed'] };
      }
      
      // Validate threshold
      const threshold = input.ownership.threshold || 0;
      if (threshold < 1) {
        return { valid: false, errors: ['Multisig approval threshold must be at least 1'] };
      }
      if (threshold > signers.length) {
        return { valid: false, errors: ['Multisig approval threshold cannot exceed number of signers'] };
      }
      
      // #region agent log
      console.log('[DEBUG][A] multisig-validation-PASSED:', JSON.stringify({signerCount:signers.length,threshold}));
      // #endregion
    }

    // Validate inheritance template
    if (!input.inheritanceTemplate) {
      // #region agent log
      console.log('[DEBUG][A] template-MISSING:', JSON.stringify({templateValue:input.inheritanceTemplate,fullInput:Object.keys(input)}));
      // #endregion
      return { valid: false, errors: ['Inheritance template is required'] };
    }

    // Handle case where template might be sent as a string instead of object
    let templateToValidate = input.inheritanceTemplate;
    if (typeof input.inheritanceTemplate === 'string') {
      // Map common variations to correct template types
      const templateMapping = {
        'civil': 'civil-law',
        'common': 'common-law',
        'islamic': 'islamic-mirth'
      };
      const mappedType = templateMapping[input.inheritanceTemplate] || input.inheritanceTemplate;
      templateToValidate = {
        type: mappedType,
        params: {}
      };
    } else if (typeof input.inheritanceTemplate === 'object' && input.inheritanceTemplate.type) {
      // Map template type if needed
      const templateMapping = {
        'civil': 'civil-law',
        'common': 'common-law',
        'islamic': 'islamic-mirth'
      };
      if (templateMapping[input.inheritanceTemplate.type]) {
        templateToValidate = {
          ...input.inheritanceTemplate,
          type: templateMapping[input.inheritanceTemplate.type]
        };
      }
    }

    const templateValidation = inheritanceTemplateSchema.safeParse(templateToValidate);
    if (!templateValidation.success) {
      const errorDetails = templateValidation.error?.errors?.[0]?.message || 'Unknown validation error';
      const receivedValue = typeof input.inheritanceTemplate === 'object' 
        ? JSON.stringify(input.inheritanceTemplate)
        : input.inheritanceTemplate;
      // #region agent log
      console.log('[DEBUG][A] template-validation-FAILED:', JSON.stringify({templateToValidate,zodError:templateValidation.error?.errors,receivedValue}));
      // #endregion
      return { 
        valid: false, 
        errors: [`Invalid inheritance template: ${errorDetails}. Received: ${receivedValue}. Expected format: { type: 'civil-law'|'common-law'|..., params: {...} }`] 
      };
    }
    
    // #region agent log
    console.log('[DEBUG][A] template-validation-PASSED:', JSON.stringify({normalizedTemplate:templateToValidate}));
    // #endregion
    
    // Update input with normalized template
    input.inheritanceTemplate = templateToValidate;

    // Validate dead man's switch parameters
    if (!input.deadMansSwitch || !input.deadMansSwitch.type) {
      return { valid: false, errors: ['Dead man\'s switch configuration is required'] };
    }

    if (input.deadMansSwitch.type === 'timeout' && !input.deadMansSwitch.lockupPeriod) {
      return { valid: false, errors: ['Lockup period is required for timeout-based dead man\'s switch'] };
    }

    // Validate useOracle flag if present
    if (input.useOracle !== undefined && typeof input.useOracle !== 'boolean') {
      return { valid: false, errors: ['useOracle must be a boolean'] };
    }

    // Run security validation
    const securityIssues = validateInputSecurity(input);
    if (securityIssues.length > 0) {
      const criticalIssues = securityIssues.filter(i => i.severity === 'CRITICAL');
      if (criticalIssues.length > 0) {
        return { 
          valid: false, 
          errors: criticalIssues.map(i => `Security: ${i.issue}`),
          warnings: securityIssues.filter(i => i.severity !== 'CRITICAL').map(i => `${i.issue}`)
        };
      }
    }

    // Property-based validation: Total shares must equal 100%
    const autoShareTemplates = ['islamic-mirth', 'jewish', 'hindu', 'japanese'];
    const templateType = templateToValidate?.type || input.inheritanceTemplate?.type;
    const isAutoShare = autoShareTemplates.includes(templateType);
    const totalPercentage = input.beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);

    if (isAutoShare) {
      // Auto-share templates calculate percentages from relationships - zero is expected
    } else if (totalPercentage === 0) {
      return {
        valid: false,
        errors: ['Beneficiary share percentages are required and must total 100%']
      };
    } else if (totalPercentage !== 100) {
      return {
        valid: false,
        errors: [`Property violation: Total beneficiary percentage (${totalPercentage}%) must equal 100%`]
      };
    }

    // Property-based validation: No duplicate beneficiaries
    const uniqueAddresses = new Set(input.beneficiaries.map(b => 
      input.blockchain === 'evm' ? b.address.toLowerCase() : b.address
    ));
    if (uniqueAddresses.size !== input.beneficiaries.length) {
      return { 
        valid: false, 
        errors: ['Property violation: Duplicate beneficiary addresses are not allowed'] 
      };
    }

    // Property-based validation: Multisig threshold invariants
    if (input.ownership?.mode === 'multisig') {
      const threshold = input.ownership.threshold;
      const signerCount = input.ownership.signers.length;
      
      if (threshold > signerCount) {
        return {
          valid: false,
          errors: [`Property violation: Threshold (${threshold}) cannot exceed signer count (${signerCount})`]
        };
      }
      
      if (threshold < Math.ceil(signerCount / 2)) {
        console.warn(`Warning: Threshold ${threshold} is less than majority (${Math.ceil(signerCount / 2)})`);
      }
    }

    return { 
      valid: true,
      warnings: securityIssues.filter(i => i.severity !== 'CRITICAL').map(i => i.issue)
    };
  } catch (error) {
    return { valid: false, errors: [error.message] };
  }
}

