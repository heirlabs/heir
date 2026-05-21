import { createLogger } from '../utils/logger.js';

const logger = createLogger('AssetRecoveryAssistant');

/**
 * Rule-Based Asset Recovery Assistant
 *
 * Provides guided responses for common asset recovery scenarios
 * using keyword matching and regex extraction. Not AI-powered.
 */
class AssetRecoveryAssistant {
  constructor() {
    this.isRuleBased = true;
  }

  async chat(message, history = [], context = {}) {
    return this.ruleBasedResponse(message, context);
  }

  async analyzeDocument(documentText, documentType) {
    const extractedData = {};
    const suggestedActions = [];

    const lowerText = documentText.toLowerCase();

    if (documentType === 'death_certificate' || lowerText.includes('certificate of death')) {
        // Extract Name
        const nameMatch = documentText.match(/Name:\s*([A-Z\s]+)/i);
        if (nameMatch) extractedData.deceasedName = nameMatch[1].trim();

        // Extract Date
        const dateMatch = documentText.match(/Date of Death:\s*(\d{1,2}\/\d{1,2}\/\d{4})/i);
        if (dateMatch) extractedData.dateOfDeath = dateMatch[1];

        suggestedActions.push('Create claims for bank accounts');
        suggestedActions.push('Contact Social Security Administration');
    }

    const fieldsExtracted = Object.keys(extractedData).length;
    return {
        documentType: documentType || 'unknown',
        extractedData,
        suggestedActions,
        confidence: fieldsExtracted > 0 ? 0.6 : 0.0,
        method: 'regex'
    };
  }

  ruleBasedResponse(message, context) {
    const lowerMsg = message.toLowerCase();

    if (lowerMsg.includes('unclaimed') || lowerMsg.includes('property')) {
        return {
            message: "To search for unclaimed property, I can help you search state databases. We support searching across multiple states. Would you like to start a search?",
            suggestedActions: [{ action: 'search_unclaimed', label: 'Search Unclaimed Property' }]
        };
    }

    if (lowerMsg.includes('bank') || lowerMsg.includes('account')) {
        return {
            message: "For bank accounts, you'll generally need a Death Certificate and Letters Testamentary / Administration. Have you uploaded these documents yet?",
            suggestedActions: [{ action: 'upload_document', label: 'Upload Document' }]
        };
    }

    if (lowerMsg.includes('crypto') || lowerMsg.includes('bitcoin')) {
        return {
            message: "I can help scan for cryptocurrency assets if you know the public wallet addresses. We support Ethereum, Solana, and other major chains.",
            suggestedActions: [{ action: 'crypto_scan', label: 'Scan Crypto Wallets' }]
        };
    }

    return {
        message: "I can help you with asset recovery. You can ask me about unclaimed property, bank accounts, insurance policies, or cryptocurrency.",
        suggestedActions: [
            { action: 'search_unclaimed', label: 'Search Unclaimed Property' },
            { action: 'create_claim', label: 'Start New Claim' }
        ]
    };
  }
}

export default new AssetRecoveryAssistant();
