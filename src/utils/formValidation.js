/**
 * Form Validation Utility
 * Provides real-time validation for form inputs
 */
import { WizardValidationService } from '../services/wizardValidation.js';

/**
 * Validation rules for different input types
 */
export const ValidationRules = {
  email: {
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: 'Please enter a valid email address'
  },
  evmAddress: {
    pattern: /^0x[a-fA-F0-9]{40}$/,
    message: 'Invalid Ethereum address format (must start with 0x and be 42 characters)'
  },
  solanaAddress: {
    pattern: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
    message: 'Invalid Solana address format'
  },
  tonAddress: {
    pattern: /^(EQ|UQ)[A-Za-z0-9_-]{46}$/,
    message: 'Invalid TON address format'
  },
  percentage: {
    min: 0,
    max: 100,
    message: 'Percentage must be between 0 and 100'
  },
  amount: {
    min: 0,
    message: 'Amount must be greater than 0'
  },
  pin: {
    pattern: /^\d{4}$/,
    message: 'PIN must be exactly 4 digits'
  },
  name: {
    minLength: 1,
    maxLength: 100,
    pattern: /^[a-zA-Z\s\-'\.]+$/,
    message: 'Name can only contain letters, spaces, hyphens, apostrophes, and periods'
  },
  tokenId: {
    pattern: /^[a-zA-Z0-9]+$/,
    message: 'Token ID must be alphanumeric'
  }
};

/**
 * Validate a single field value
 */
export function validateField(fieldName, value, rules = {}) {
  const errors = [];

  // Required check
  if (rules.required && (!value || value.toString().trim() === '')) {
    return {
      isValid: false,
      error: rules.requiredMessage || `${fieldName} is required`
    };
  }

  // Skip other validations if value is empty and not required
  if (!value || value.toString().trim() === '') {
    return { isValid: true, error: null };
  }

  const stringValue = value.toString().trim();

  // Pattern validation
  if (rules.pattern && !rules.pattern.test(stringValue)) {
    errors.push(rules.message || `Invalid ${fieldName} format`);
  }

  // Min length validation
  if (rules.minLength && stringValue.length < rules.minLength) {
    errors.push(`${fieldName} must be at least ${rules.minLength} characters`);
  }

  // Max length validation
  if (rules.maxLength && stringValue.length > rules.maxLength) {
    errors.push(`${fieldName} must be no more than ${rules.maxLength} characters`);
  }

  // Numeric validations
  const numValue = parseFloat(stringValue);
  if (!isNaN(numValue)) {
    if (rules.min !== undefined && numValue < rules.min) {
      errors.push(`${fieldName} must be at least ${rules.min}`);
    }
    if (rules.max !== undefined && numValue > rules.max) {
      errors.push(`${fieldName} must be no more than ${rules.max}`);
    }
  }

  // Custom validator function
  if (rules.validator && typeof rules.validator === 'function') {
    const customError = rules.validator(value);
    if (customError) {
      errors.push(customError);
    }
  }

  return {
    isValid: errors.length === 0,
    error: errors.length > 0 ? errors[0] : null,
    errors
  };
}

/**
 * Validate email address
 */
export function validateEmail(email) {
  return validateField('Email', email, {
    pattern: ValidationRules.email.pattern,
    message: ValidationRules.email.message
  });
}

/**
 * Validate blockchain address
 */
export function validateAddress(address, blockchain) {
  if (!address) {
    return { isValid: false, error: 'Address is required' };
  }

  const chain = blockchain?.toLowerCase();
  
  if (chain === 'ton') {
    return validateField('Address', address, {
      pattern: ValidationRules.tonAddress.pattern,
      message: ValidationRules.tonAddress.message
    });
  }
  
  if (chain === 'solana') {
    return validateField('Address', address, {
      pattern: ValidationRules.solanaAddress.pattern,
      message: ValidationRules.solanaAddress.message
    });
  }
  
  // Default to EVM
  return validateField('Address', address, {
    pattern: ValidationRules.evmAddress.pattern,
    message: ValidationRules.evmAddress.message
  });
}

/**
 * Validate percentage
 */
export function validatePercentage(percentage) {
  const numValue = parseFloat(percentage);
  if (isNaN(numValue)) {
    return { isValid: false, error: 'Percentage must be a number' };
  }
  
  return validateField('Percentage', numValue, {
    min: ValidationRules.percentage.min,
    max: ValidationRules.percentage.max,
    message: ValidationRules.percentage.message
  });
}

/**
 * Validate amount
 */
export function validateAmount(amount) {
  const numValue = parseFloat(amount);
  if (isNaN(numValue)) {
    return { isValid: false, error: 'Amount must be a number' };
  }
  
  return validateField('Amount', numValue, {
    min: ValidationRules.amount.min,
    message: ValidationRules.amount.message
  });
}

/**
 * Validate PIN
 */
export function validatePIN(pin) {
  return validateField('PIN', pin, {
    pattern: ValidationRules.pin.pattern,
    message: ValidationRules.pin.message,
    required: true
  });
}

/**
 * Validate name
 */
export function validateName(name) {
  return validateField('Name', name, {
    minLength: ValidationRules.name.minLength,
    maxLength: ValidationRules.name.maxLength,
    pattern: ValidationRules.name.pattern,
    message: ValidationRules.name.message,
    required: true
  });
}

/**
 * Validate token ID
 */
export function validateTokenId(tokenId) {
  return validateField('Token ID', tokenId, {
    pattern: ValidationRules.tokenId.pattern,
    message: ValidationRules.tokenId.message,
    required: true
  });
}

/**
 * Note: For React hooks, create a custom hook in a separate file
 * This utility provides pure validation functions only
 */

/**
 * Validate entire form data
 */
export function validateForm(formData, formSchema) {
  const errors = {};
  let isValid = true;

  for (const [fieldName, rules] of Object.entries(formSchema)) {
    const value = formData[fieldName];
    const result = validateField(fieldName, value, rules);
    
    if (!result.isValid) {
      errors[fieldName] = result.error;
      isValid = false;
    }
  }

  return {
    isValid,
    errors
  };
}

export default {
  validateField,
  validateEmail,
  validateAddress,
  validatePercentage,
  validateAmount,
  validatePIN,
  validateName,
  validateTokenId,
  validateForm,
  ValidationRules
};

