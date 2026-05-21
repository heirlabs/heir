/**
 * Masks a phone number for privacy, showing only the last 4 digits.
 * @param {string} phoneNumber - The phone number to mask
 * @returns {string} - The masked phone number (e.g. "+1******7890" or "****7890")
 */
export const maskPhoneNumber = (phoneNumber) => {
  if (!phoneNumber) return '';
  
  // If it's not a string or too short, just return masked string
  if (typeof phoneNumber !== 'string' || phoneNumber.length < 5) {
    return '****';
  }

  // Keep last 4 digits
  const last4 = phoneNumber.slice(-4);
  
  // If it starts with +, keep that too
  const prefix = phoneNumber.startsWith('+') ? '+' : '';
  const firstDigit = phoneNumber.startsWith('+') && phoneNumber.length > 5 ? phoneNumber[1] : '';
  
  if (prefix && firstDigit) {
     return `${prefix}${firstDigit}******${last4}`;
  }
  
  return `******${last4}`;
};

/**
 * Masks an email address for privacy.
 * @param {string} email - The email to mask
 * @returns {string} - The masked email
 */
export const maskEmail = (email) => {
  if (!email || !email.includes('@')) return '****@****.***';
  
  const [local, domain] = email.split('@');
  if (local.length <= 2) {
    return `${local}****@${domain}`;
  }
  
  return `${local.slice(0, 2)}****@${domain}`;
};

/**
 * Masks a generic identifier based on type
 * @param {string} type - The type of identifier
 * @param {string} identifier - The identifier value
 * @returns {string} - The masked value
 */
export const maskIdentifier = (type, identifier) => {
  if (!identifier) return '';
  
  switch (type) {
    case 'sms':
    case 'whatsapp':
    case 'phone':
      return maskPhoneNumber(identifier);
    case 'email':
      return maskEmail(identifier);
    case 'telegram':
      // Telegram ID is a number, usually just show it's linked
      return 'Linked Telegram Account';
    case 'authenticator':
      return 'Configured';
    case 'passkey':
      return 'Registered Passkey';
    default:
      return '******' + identifier.slice(-4);
  }
};

