// Wizard step validation service

// Templates that use automatic share calculation (don't require manual percentages)
const AUTO_SHARE_TEMPLATES = [
  'islamic-mirth',
  'jewish',
  'hindu',
  'japanese'
];

export class WizardValidationService {
  static validateStep(stepId, formData) {
    const validators = {
      1: WizardValidationService.validateBlockchainStep,
      2: WizardValidationService.validateAssetsStep,
      3: WizardValidationService.validateInheritanceStep,
      4: WizardValidationService.validateInterviewStep,
      5: WizardValidationService.validateBeneficiariesStep,
      6: WizardValidationService.validateDeadMansSwitchStep,
      7: WizardValidationService.validateReviewStep
    };

    const validator = validators[stepId];
    if (!validator) return { isValid: true, errors: [] };

    return validator(formData);
  }

  static validateBlockchainStep(formData) {
    const errors = [];

    if (!formData.blockchain) {
      errors.push('Please select a blockchain network');
    }

    if (!formData.ownerAddress) {
      errors.push('Owner address is required');
    } else if (!WizardValidationService.isValidAddress(formData.ownerAddress, formData.blockchain)) {
      errors.push('Invalid owner address format');
    }

    // Validate multisig configuration if enabled
    const ownership = formData.ownership;
    if (ownership && ownership.mode === 'multisig') {
      const signers = ownership.signers || [];
      
      if (signers.length === 0) {
        errors.push('At least one signer is required for multisig');
      } else {
        // Check all signers are valid addresses
        const invalidSigners = signers.filter(s => !WizardValidationService.isValidAddress(s, formData.blockchain));
        if (invalidSigners.length > 0) {
          errors.push('One or more signer addresses are invalid');
        }
        
        // Check for duplicate signers (case-insensitive for EVM)
        const normalizedSigners = formData.blockchain === 'evm' 
          ? signers.map(s => s.toLowerCase()) 
          : signers;
        const uniqueSigners = new Set(normalizedSigners);
        if (uniqueSigners.size !== signers.length) {
          errors.push('Duplicate signer addresses are not allowed');
        }
      }
      
      // Validate threshold
      const threshold = ownership.threshold || 0;
      if (threshold < 1) {
        errors.push('Approval threshold must be at least 1');
      } else if (threshold > signers.length) {
        errors.push('Approval threshold cannot exceed number of signers');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateAssetsStep(formData) {
    const errors = [];

    if (!formData.assets || formData.assets.length === 0) {
      errors.push('At least one asset must be added');
    }

    formData.assets?.forEach((asset, index) => {
      if (!asset.type) {
        errors.push(`Asset ${index + 1}: Type is required`);
      }

      if (asset.type === 'native') {
        if (!asset.amount || parseFloat(asset.amount) <= 0) {
          errors.push(`Asset ${index + 1}: Valid amount is required`);
        }
      }

      if (asset.type === 'token') {
        if (!asset.tokenAddress) {
          errors.push(`Asset ${index + 1}: Token address is required`);
        }
        if (!asset.amount || parseFloat(asset.amount) <= 0) {
          errors.push(`Asset ${index + 1}: Valid amount is required`);
        }
      }

      if (asset.type === 'nft') {
        if (!asset.contractAddress) {
          errors.push(`Asset ${index + 1}: NFT contract address is required`);
        }
        if (!asset.tokenId && asset.tokenId !== 0) {
          errors.push(`Asset ${index + 1}: Token ID is required`);
        }
      }
    });

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateInheritanceStep(formData) {
    const errors = [];
    const warnings = [];

    if (!formData.inheritanceTemplate) {
      errors.push('Please select an inheritance rule template');
      return { isValid: false, errors, warnings };
    }

    const template = formData.inheritanceTemplate;

    // Check if multi-religion / combined mode is enabled
    if (template.combinedMode === true) {
      // Validate primary template
      if (!template.primary || !template.primary.type) {
        errors.push('Primary template is required in combined mode');
      }

      // Validate secondary template
      if (!template.secondary || !template.secondary.type) {
        errors.push('Secondary template is required when combined mode is enabled');
      }

      // Validate allocations sum to 100% with epsilon tolerance for floating point
      if (template.primary && template.secondary) {
        const primaryAllocation = template.primary.allocation || 0;
        const secondaryAllocation = template.secondary.allocation || 0;
        const totalAllocation = primaryAllocation + secondaryAllocation;

        const EPSILON = 0.01; // Allow 0.01% tolerance for floating point precision
        const isValidTotal = Math.abs(totalAllocation - 100) < EPSILON;

        if (!isValidTotal) {
          errors.push(`Allocations must sum to 100%. Current total: ${totalAllocation.toFixed(2)}%`);
        }

        // Wasiyyah limit validation (max 33.33% when combined with Faraid)
        if (template.primary.type === 'islamic-mirth' && template.secondary.type === 'islamic-wasiyyah') {
          const WASIYYAH_LIMIT = 33.33 + EPSILON; // Allow epsilon tolerance
          if (secondaryAllocation > WASIYYAH_LIMIT) {
            errors.push(`Wasiyyah allocation must be at least 67% when combined with Faraid (currently ${primaryAllocation.toFixed(2)}%)`);
          }
        }

        // Incompatible combinations validation
        const incompatiblePairs = [
          ['islamic-mirth', 'jewish'],  // Different religious frameworks for same heirs
          ['jewish', 'islamic-mirth'],
        ];
        
        const pair = [template.primary.type, template.secondary.type];
        const isIncompatible = incompatiblePairs.some(
          ([a, b]) => pair[0] === a && pair[1] === b
        );
        
        if (isIncompatible) {
          errors.push(`${template.primary.type} and ${template.secondary.type} are incompatible combinations for the same estate`);
        }

        // Add info warning about multi-religion complexity
        if (errors.length === 0) {
          warnings.push('Multi-religion estates may require legal counsel in your jurisdiction');
        }
      }
    } else {
      // Single template mode - just check type is selected
      if (!template.type) {
        errors.push('Please select an inheritance rule template');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  static validateInterviewStep(formData) {
    const warnings = [];

    // Check if interview has been started or explicitly skipped
    const isStarted = formData.chatHistory && formData.chatHistory.length > 0;
    const isSkipped = formData.interviewSkipped;

    if (!isStarted && !isSkipped) {
      return {
        isValid: false,
        errors: ['Please complete the estate interview or skip to continue'],
        warnings
      };
    }

    // Just show warnings if they haven't interacted much but haven't skipped
    if (!isSkipped && (!formData.chatHistory || formData.chatHistory.length < 3)) {
      warnings.push('Interview incomplete - you can still add beneficiaries manually');
    }

    return {
      isValid: true,
      errors: [],
      warnings
    };
  }

  static validateBeneficiariesStep(formData) {
    const errors = [];

    if (!formData.beneficiaries || formData.beneficiaries.length === 0) {
      errors.push('At least one beneficiary is required');
    }

    // Check if the selected template uses automatic share calculation
    const templateType = formData.inheritanceTemplate?.type;
    const usesAutoShares = AUTO_SHARE_TEMPLATES.includes(templateType);

    // Check if oracle mode is enabled (for email-based claims)
    const oracleEnabled = formData.useOracle === true;

    let totalPercentage = 0;
    formData.beneficiaries?.forEach((beneficiary, index) => {
      if (!beneficiary.name?.trim()) {
        errors.push(`Beneficiary ${index + 1}: Name is required`);
      }

      // Address validation with oracle exception
      // If oracle is enabled, beneficiary can use email instead of wallet address
      const hasWalletAddress = beneficiary.address && beneficiary.address.trim();
      const hasEmail = beneficiary.email && WizardValidationService.isValidEmail(beneficiary.email);

      if (!oracleEnabled) {
        // Oracle disabled: wallet address is mandatory
        if (!hasWalletAddress) {
          errors.push(`Beneficiary ${index + 1}: Wallet address is required`);
        } else if (!WizardValidationService.isValidAddress(beneficiary.address, formData.blockchain)) {
          errors.push(`Beneficiary ${index + 1}: Invalid wallet address format`);
        }
      } else {
        // Oracle enabled: beneficiary must have either wallet address OR email
        if (!hasWalletAddress && !hasEmail) {
          errors.push(`Beneficiary ${index + 1}: Either wallet address or email is required for oracle-based claims`);
        } else if (hasWalletAddress && !WizardValidationService.isValidAddress(beneficiary.address, formData.blockchain)) {
          errors.push(`Beneficiary ${index + 1}: Invalid wallet address format`);
        }
      }

      // Only validate percentages for templates that don't use auto-calculation
      if (!usesAutoShares) {
        if (!beneficiary.percentage || beneficiary.percentage <= 0) {
          errors.push(`Beneficiary ${index + 1}: Valid percentage is required`);
        } else {
          totalPercentage += parseFloat(beneficiary.percentage);
        }
      }

      // For auto-share templates, relationship is crucial for calculation
      if (usesAutoShares && !beneficiary.relationship) {
        errors.push(`Beneficiary ${index + 1}: Relationship is required for automatic share calculation`);
      }

      if (beneficiary.relationship && !WizardValidationService.isValidRelationship(beneficiary.relationship)) {
        errors.push(`Beneficiary ${index + 1}: Invalid relationship specified`);
      }
    });

    // Only check total percentage for non-auto-share templates with epsilon tolerance
    if (!usesAutoShares && formData.beneficiaries?.length > 0) {
      const EPSILON = 0.01; // Allow 0.01% tolerance for floating point precision
      const isValidTotal = Math.abs(totalPercentage - 100) < EPSILON;

      if (!isValidTotal) {
        errors.push(`Total beneficiary percentages must equal 100% (currently ${totalPercentage.toFixed(2)}%)`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateDeadMansSwitchStep(formData) {
    const errors = [];

    if (!formData.deadMansSwitch) {
      errors.push('Dead man\'s switch configuration is required');
      return { isValid: false, errors };
    }

    const dms = formData.deadMansSwitch;

    // lockupPeriod is stored in seconds - just ensure it's a positive value
    if (!dms.lockupPeriod || dms.lockupPeriod <= 0) {
      errors.push('Inactivity period must be set');
    }

    // Grace period validation (stored in seconds)
    if (dms.gracePeriod !== undefined) {
      if (dms.gracePeriod < 0) {
        errors.push('Grace period cannot be negative');
      }
    }

    if (dms.verificationMethod && !WizardValidationService.isValidVerificationMethod(dms.verificationMethod)) {
      errors.push('Invalid verification method selected');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateReviewStep(formData) {
    const errors = [];

    // Run all previous validations
    for (let i = 1; i <= 6; i++) {
      const stepValidation = WizardValidationService.validateStep(i, formData);
      if (!stepValidation.isValid) {
        errors.push(`Step ${i}: ${stepValidation.errors.join(', ')}`);
      }
    }

    // Additional review-specific validations
    if (!formData.termsAccepted) {
      errors.push('Please accept the terms and conditions');
    }

    if (!formData.riskAcknowledged) {
      errors.push('Please acknowledge the risks involved');
    }

    // If oracle is enabled (email beneficiaries), require oracle terms acceptance
    if (formData.useOracle && !formData.oracleTermsAccepted) {
      errors.push('Please accept the oracle service terms for email-based beneficiary claims');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Helper validation functions
  static isValidAddress(address, blockchain) {
    if (!address) return false;

    // Normalize blockchain type
    const chain = blockchain?.toLowerCase();
    
    // EVM-compatible chains
    const evmChains = ['ethereum', 'polygon', 'base', 'avalanche', 'jeju', 'arbitrum', 'optimism', 'evm'];
    
    if (evmChains.includes(chain) || address.startsWith('0x')) {
      // EVM address validation - 0x + 40 hex characters
      return /^0x[a-fA-F0-9]{40}$/.test(address);
    }
    
    if (chain === 'solana' || (!chain && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address))) {
      // Solana address validation (base58, 32-44 characters)
      return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
    }
    
    if (chain === 'ton') {
      // TON address validation (EQ/UQ prefix + base64)
      return /^(EQ|UQ)[A-Za-z0-9_-]{46}$/.test(address);
    }
    
    // Generic validation for unknown chains
    return address.length >= 32 && address.length <= 64;
  }

  static isValidEmail(email) {
    if (!email) return false;
    // Standard email validation regex
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  static isValidRelationship(relationship) {
    const validRelationships = [
      // Basic relationships
      'spouse', 'child', 'parent', 'sibling', 
      'grandchild', 'grandparent', 'cousin',
      'friend', 'business_partner', 'charity', 'other',
      // Extended family (for religious inheritance)
      'son', 'daughter', 'father', 'mother', 
      'brother', 'sister', 'uncle', 'aunt',
      'nephew', 'niece', 'son_of_predeceased_son',
      'daughter_of_predeceased_son',
      // Services/allocations
      'service', 'funeral', 'debts'
    ];
    return validRelationships.includes(relationship);
  }

  static isValidVerificationMethod(method) {
    const validMethods = ['manual', 'email', 'sms', 'biometric', 'hardware_key'];
    return validMethods.includes(method);
  }

  // Get completion percentage for progress tracking
  static getCompletionPercentage(formData) {
    let completedSteps = 0;
    let totalSteps = 7;

    for (let i = 1; i <= totalSteps; i++) {
      const validation = WizardValidationService.validateStep(i, formData);
      if (validation.isValid) {
        completedSteps++;
      }
    }

    return Math.round((completedSteps / totalSteps) * 100);
  }

  // Get all validation errors for the entire form
  static getAllValidationErrors(formData) {
    const allErrors = {};

    for (let i = 1; i <= 7; i++) {
      const validation = WizardValidationService.validateStep(i, formData);
      if (!validation.isValid) {
        allErrors[i] = validation.errors.join('; ');
      }
    }

    return allErrors;
  }

  // Check if wizard can proceed to next step
  static canProceedToStep(currentStep, formData) {
    return WizardValidationService.validateStep(currentStep, formData).isValid;
  }

  // Get completed steps array
  static getCompletedSteps(formData) {
    const completedSteps = [];

    for (let i = 1; i <= 7; i++) {
      const validation = WizardValidationService.validateStep(i, formData);
      if (validation.isValid) {
        completedSteps.push(i);
      }
    }

    return completedSteps;
  }
}