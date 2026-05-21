/**
 * Profile validation to prevent MongoDB injection and data corruption
 */

// Allowed fields for user profile updates
const ALLOWED_PROFILE_FIELDS = [
  'firstName',
  'lastName',
  'middleName',
  'dateOfBirth',
  'nationality',
  'jurisdiction',
  'phoneNumber',
  'addressLine1',
  'addressLine2',
  'city',
  'state',
  'zipCode',
  'country',
  'emergencyContact',
  'kycStatus',
  'kycDocuments'
];

// Validate and sanitize profile data
export const validateProfileData = (profileData) => {
  if (!profileData || typeof profileData !== 'object') {
    return { valid: false, errors: ['Profile data must be an object'] };
  }

  const errors = [];
  const sanitized = {};

  // Only allow whitelisted fields
  for (const key of Object.keys(profileData)) {
    if (!ALLOWED_PROFILE_FIELDS.includes(key)) {
      errors.push(`Field '${key}' is not allowed in profile`);
      continue;
    }

    const value = profileData[key];

    // Validate field types and constraints
    switch (key) {
      case 'firstName':
      case 'lastName':
      case 'middleName':
        if (value && typeof value !== 'string') {
          errors.push(`${key} must be a string`);
        } else if (value && value.length > 100) {
          errors.push(`${key} must be less than 100 characters`);
        } else if (value && !/^[a-zA-Z\s\-']+$/.test(value)) {
          errors.push(`${key} contains invalid characters`);
        } else {
          sanitized[key] = value ? value.trim() : value;
        }
        break;

      case 'nationality':
      case 'jurisdiction':
        if (value && typeof value !== 'string') {
          errors.push(`${key} must be a string`);
        } else if (value && value.length > 100) {
          errors.push(`${key} must be less than 100 characters`);
        } else {
          sanitized[key] = value ? value.trim() : value;
        }
        break;

      case 'dateOfBirth':
        if (value) {
          const date = new Date(value);
          if (isNaN(date.getTime())) {
            errors.push('Invalid date of birth');
          } else if (date > new Date()) {
            errors.push('Date of birth cannot be in the future');
          } else if (date < new Date('1900-01-01')) {
            errors.push('Invalid date of birth');
          } else {
            sanitized[key] = date.toISOString();
          }
        }
        break;

      case 'phoneNumber':
        if (value) {
          // Basic phone validation - adjust regex for your needs
          const phoneRegex = /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,4}[-\s\.]?[0-9]{1,9}$/;
          if (!phoneRegex.test(value)) {
            errors.push('Invalid phone number format');
          } else {
            sanitized[key] = value.replace(/\s/g, '');
          }
        }
        break;

      case 'addressLine1':
      case 'addressLine2':
      case 'city':
      case 'state':
        if (value && typeof value !== 'string') {
          errors.push(`${key} must be a string`);
        } else if (value && value.length > 200) {
          errors.push(`${key} must be less than 200 characters`);
        } else if (value && /<[^>]*>/g.test(value)) {
          errors.push(`${key} contains invalid HTML`);
        } else {
          sanitized[key] = value ? value.trim() : value;
        }
        break;

      case 'zipCode':
        if (value) {
          // US ZIP code validation - adjust for international
          const zipRegex = /^\d{5}(-\d{4})?$/;
          if (!zipRegex.test(value)) {
            errors.push('Invalid ZIP code format');
          } else {
            sanitized[key] = value;
          }
        }
        break;

      case 'country':
        if (value && typeof value !== 'string') {
          errors.push('Country must be a string');
        } else if (value && value.length !== 2 && value.length !== 3) {
          errors.push('Country must be a 2 or 3 letter code');
        } else {
          sanitized[key] = value ? value.toUpperCase() : value;
        }
        break;

      case 'emergencyContact':
        if (value && typeof value === 'object') {
          // Recursively validate emergency contact
          const ecErrors = [];
          const ecSanitized = {};
          
          if (value.name && typeof value.name === 'string' && value.name.length <= 100) {
            ecSanitized.name = value.name.trim();
          } else if (value.name) {
            ecErrors.push('Invalid emergency contact name');
          }
          
          if (value.phone) {
            const phoneRegex = /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,4}[-\s\.]?[0-9]{1,9}$/;
            if (phoneRegex.test(value.phone)) {
              ecSanitized.phone = value.phone.replace(/\s/g, '');
            } else {
              ecErrors.push('Invalid emergency contact phone');
            }
          }
          
          if (value.relationship && typeof value.relationship === 'string' && value.relationship.length <= 50) {
            ecSanitized.relationship = value.relationship.trim();
          } else if (value.relationship) {
            ecErrors.push('Invalid emergency contact relationship');
          }
          
          if (ecErrors.length > 0) {
            errors.push(...ecErrors);
          } else {
            sanitized[key] = ecSanitized;
          }
        } else if (value) {
          errors.push('Emergency contact must be an object');
        }
        break;

      case 'kycStatus':
        if (value) {
          const validStatuses = ['pending', 'verified', 'rejected', 'none'];
          if (!validStatuses.includes(value)) {
            errors.push('Invalid KYC status');
          } else {
            sanitized[key] = value;
          }
        }
        break;

      case 'kycDocuments':
        if (value && Array.isArray(value)) {
          const validDocs = [];
          for (const doc of value) {
            if (doc && typeof doc === 'object' && doc.type && doc.url) {
              // Validate document type and URL
              const validTypes = ['passport', 'driver_license', 'national_id', 'utility_bill'];
              if (validTypes.includes(doc.type) && typeof doc.url === 'string') {
                validDocs.push({
                  type: doc.type,
                  url: doc.url,
                  uploadedAt: doc.uploadedAt || new Date().toISOString()
                });
              }
            }
          }
          sanitized[key] = validDocs;
        } else if (value) {
          errors.push('KYC documents must be an array');
        }
        break;

      default:
        // For any other allowed fields, do basic sanitization
        sanitized[key] = value;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    data: sanitized
  };
};

// Validate vault data to prevent injection
export const validateVaultData = (vaultData) => {
  if (!vaultData || typeof vaultData !== 'object') {
    return { valid: false, errors: ['Vault data must be an object'] };
  }

  const errors = [];

  // Check required fields
  if (!vaultData.name || typeof vaultData.name !== 'string') {
    errors.push('Vault name is required and must be a string');
  } else if (vaultData.name.length > 100) {
    errors.push('Vault name must be less than 100 characters');
  }

  if (!vaultData.data || typeof vaultData.data !== 'string') {
    errors.push('Vault data is required and must be encrypted string');
  }

  if (!vaultData.iv || typeof vaultData.iv !== 'string') {
    errors.push('Vault IV is required');
  }

  if (!vaultData.salt || typeof vaultData.salt !== 'string') {
    errors.push('Vault salt is required');
  }

  return {
    valid: errors.length === 0,
    errors
  };
};