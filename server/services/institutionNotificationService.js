/**
 * Institution Notification Service
 *
 * Handles sending death notifications and claim requests to financial institutions.
 * Uses Brevo email templates for professional, compliant communications.
 *
 * Supports multiple notification methods:
 * - Email (via Brevo)
 * - Fax (via third-party integration)
 * - Mail (generates PDF for postal mail)
 *
 * Tracks notification status and follows up automatically.
 */

import { sendBrevoTemplate } from './brevo.js';
import recoveryDocumentService from './recoveryDocumentService.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('InstitutionNotificationService');

// Brevo Template IDs (to be configured in environment)
const BREVO_TEMPLATES = {
  DEATH_NOTIFICATION_BANK: process.env.BREVO_DEATH_NOTIFICATION_BANK_TEMPLATE_ID,
  DEATH_NOTIFICATION_INSURANCE: process.env.BREVO_DEATH_NOTIFICATION_INSURANCE_TEMPLATE_ID,
  DEATH_NOTIFICATION_RETIREMENT: process.env.BREVO_DEATH_NOTIFICATION_RETIREMENT_TEMPLATE_ID,
  DEATH_NOTIFICATION_BROKERAGE: process.env.BREVO_DEATH_NOTIFICATION_BROKERAGE_TEMPLATE_ID,
  CLAIM_FOLLOWUP: process.env.BREVO_CLAIM_FOLLOWUP_TEMPLATE_ID,
  DOCUMENT_REQUEST: process.env.BREVO_DOCUMENT_REQUEST_TEMPLATE_ID
};

// Institution contact database (common institutions)
const INSTITUTION_CONTACTS = {
  // Major Banks
  'chase': {
    name: 'JPMorgan Chase',
    department: 'Estate Services',
    email: 'estate.services@chase.com',
    fax: '1-800-935-9935',
    phone: '1-800-935-9935',
    address: { street: 'PO Box 659754', city: 'San Antonio', state: 'TX', zip: '78265' },
    processingTime: '15-30 days'
  },
  'bank_of_america': {
    name: 'Bank of America',
    department: 'Estates & Trusts',
    email: 'estates@bankofamerica.com',
    phone: '1-800-432-1000',
    address: { street: 'PO Box 25118', city: 'Tampa', state: 'FL', zip: '33622' },
    processingTime: '15-30 days'
  },
  'wells_fargo': {
    name: 'Wells Fargo',
    department: 'Estate Services',
    email: 'estate.services@wellsfargo.com',
    phone: '1-800-869-3557',
    address: { street: 'PO Box 5866', city: 'Denver', state: 'CO', zip: '80217' },
    processingTime: '15-30 days'
  },
  'citi': {
    name: 'Citibank',
    department: 'Estate Services',
    email: 'estate.services@citi.com',
    phone: '1-800-374-9700',
    address: { street: 'PO Box 769004', city: 'San Antonio', state: 'TX', zip: '78245' },
    processingTime: '15-30 days'
  },

  // Insurance Companies
  'metlife': {
    name: 'MetLife',
    department: 'Claims Department',
    email: 'claims@metlife.com',
    phone: '1-800-638-5433',
    address: { street: 'PO Box 6100', city: 'Scranton', state: 'PA', zip: '18505' },
    processingTime: '30-60 days'
  },
  'prudential': {
    name: 'Prudential',
    department: 'Life Insurance Claims',
    email: 'claims@prudential.com',
    phone: '1-800-778-2255',
    address: { street: '751 Broad Street', city: 'Newark', state: 'NJ', zip: '07102' },
    processingTime: '30-60 days'
  },

  // Retirement/401k
  'fidelity': {
    name: 'Fidelity Investments',
    department: 'Beneficiary Services',
    email: 'beneficiary.services@fidelity.com',
    phone: '1-800-544-0003',
    address: { street: 'PO Box 770001', city: 'Cincinnati', state: 'OH', zip: '45277' },
    processingTime: '20-30 days'
  },
  'vanguard': {
    name: 'Vanguard',
    department: 'Beneficiary Services',
    email: 'beneficiary@vanguard.com',
    phone: '1-800-662-2739',
    address: { street: 'PO Box 2600', city: 'Valley Forge', state: 'PA', zip: '19482' },
    processingTime: '20-30 days'
  },
  'schwab': {
    name: 'Charles Schwab',
    department: 'Beneficiary Claims',
    email: 'beneficiary.claims@schwab.com',
    phone: '1-800-435-4000',
    address: { street: 'PO Box 628290', city: 'Orlando', state: 'FL', zip: '32862' },
    processingTime: '20-30 days'
  }
};

class InstitutionNotificationService {
  /**
   * Send a death notification to an institution
   * @param {Object} caseData - Recovery case data
   * @param {Object} claimData - Claim data with institution info
   * @param {Object} options - Notification options
   */
  async sendDeathNotification(caseData, claimData, options = {}) {
    const {
      method = 'email',
      generateDocument = true,
      trackDelivery = true
    } = options;

    const institution = claimData.institution || {};
    const deceased = caseData.deceased || {};
    const assetType = claimData.assetType || 'bank_account';

    logger.info('Sending death notification', {
      caseId: caseData._id,
      claimId: claimData._id,
      institution: institution.name,
      method
    });

    let result = {
      success: false,
      method,
      sentAt: new Date(),
      institution: institution.name,
      recipient: null,
      documentGenerated: null,
      trackingInfo: null
    };

    try {
      // Determine notification type based on asset
      const notificationType = this.getNotificationType(assetType);

      // Get institution contact info
      const contactInfo = this.getInstitutionContact(institution);
      result.recipient = contactInfo.email || institution.contact;

      if (method === 'email') {
        // Send via Brevo email
        result = await this.sendEmailNotification(caseData, claimData, contactInfo, notificationType);
      } else if (method === 'mail') {
        // Generate PDF for postal mail
        result = await this.generateMailNotification(caseData, claimData, notificationType);
      } else if (method === 'fax') {
        // Send via fax service
        result = await this.sendFaxNotification(caseData, claimData, contactInfo, notificationType);
      }

      // Generate supporting document if requested
      if (generateDocument) {
        const documentType = `death_notification_${this.getInstitutionCategory(assetType)}`;
        const pdfBuffer = await recoveryDocumentService.generateDocument(
          documentType,
          caseData,
          claimData,
          { draft: false }
        );
        result.documentGenerated = {
          type: documentType,
          size: pdfBuffer.length
        };
      }

      result.success = true;
      logger.info('Death notification sent', { result });
    } catch (error) {
      logger.error('Failed to send death notification', { error: error.message });
      result.error = error.message;
    }

    return result;
  }

  /**
   * Send email notification via Brevo
   */
  async sendEmailNotification(caseData, claimData, contactInfo, notificationType) {
    const templateId = BREVO_TEMPLATES[notificationType];
    const deceased = caseData.deceased || {};
    const institution = claimData.institution || {};
    const relationshipDetails = caseData.relationshipDetails || {};

    // Prepare template parameters
    const params = {
      // Institution
      institutionName: institution.name || contactInfo.name,
      departmentName: contactInfo.department || 'Customer Service',

      // Deceased
      deceasedFirstName: deceased.firstName || '',
      deceasedLastName: deceased.lastName || '',
      deceasedFullName: `${deceased.firstName || ''} ${deceased.lastName || ''}`.trim(),
      dateOfDeath: this.formatDate(deceased.dateOfDeath),
      accountNumber: institution.accountNumber ? this.maskAccountNumber(institution.accountNumber) : 'On File',

      // Claimant
      claimantName: relationshipDetails.yourName || '',
      claimantRelationship: this.getRelationshipText(caseData.relationship),
      claimantEmail: relationshipDetails.email || '',
      claimantPhone: relationshipDetails.phone || '',
      claimantAddress: this.formatAddress(relationshipDetails.address),

      // Case info
      caseNumber: caseData.caseNumber || '',

      // Dates
      currentDate: this.formatDate(new Date()),
      year: new Date().getFullYear()
    };

    // Use Brevo template if available, otherwise use fallback HTML
    if (templateId) {
      return await sendBrevoTemplate({
        toEmail: contactInfo.email || institution.contact,
        toName: contactInfo.department || institution.name,
        templateId: parseInt(templateId),
        params
      });
    }

    // Fallback: send using generic template
    return await this.sendFallbackEmail(caseData, claimData, contactInfo, params);
  }

  /**
   * Send fallback email when no Brevo template is configured
   */
  async sendFallbackEmail(caseData, claimData, contactInfo, params) {
    const { sendBrevoTemplate } = await import('./brevo.js');

    // Use the generic swarm response template as fallback
    const swarmTemplateId = process.env.BREVO_SWARM_RESPONSE_TEMPLATE_ID;

    if (swarmTemplateId) {
      return await sendBrevoTemplate({
        toEmail: contactInfo.email || claimData.institution?.contact,
        toName: contactInfo.department || claimData.institution?.name,
        templateId: parseInt(swarmTemplateId),
        params: {
          recipientName: contactInfo.department || 'Estate Services',
          agentName: 'HEIR Estate Services',
          responseContent: this.buildNotificationContent(params),
          subject: `Death Notification - ${params.deceasedFullName}`
        }
      });
    }

    // If no template available, return error
    return {
      success: false,
      error: 'No email template configured. Please configure BREVO_DEATH_NOTIFICATION templates.'
    };
  }

  /**
   * Build notification content for fallback email
   */
  buildNotificationContent(params) {
    return `
Dear ${params.departmentName},

This letter serves as formal notification of the death of ${params.deceasedFullName}, who passed away on ${params.dateOfDeath}.

I am the ${params.claimantRelationship} of the deceased and am writing to request information regarding any accounts held at your institution.

**Deceased Information:**
- Name: ${params.deceasedFullName}
- Date of Death: ${params.dateOfDeath}
- Account Reference: ${params.accountNumber}

**Request:**
Please provide the following information:
- Current account balance(s) as of the date of death
- Beneficiary designations on file
- Required forms to process the claim
- Any automatic payments or pending transactions

I have enclosed a certified copy of the death certificate.

Please send all correspondence to:
${params.claimantName}
${params.claimantAddress}
Email: ${params.claimantEmail}
Phone: ${params.claimantPhone}

Reference: Case #${params.caseNumber}

Thank you for your prompt attention to this matter.

Sincerely,
${params.claimantName}
${params.claimantRelationship}
    `.trim();
  }

  /**
   * Generate PDF document for postal mail
   */
  async generateMailNotification(caseData, claimData, notificationType) {
    const documentType = `death_notification_${this.getInstitutionCategory(claimData.assetType)}`;

    const pdfBuffer = await recoveryDocumentService.generateDocument(
      documentType,
      caseData,
      claimData,
      { draft: false }
    );

    return {
      success: true,
      method: 'mail',
      sentAt: new Date(),
      document: {
        type: documentType,
        buffer: pdfBuffer,
        size: pdfBuffer.length,
        filename: `death_notification_${caseData.caseNumber || Date.now()}.pdf`
      },
      instructions: 'Print and mail the attached document via certified mail with return receipt requested.'
    };
  }

  /**
   * Send fax notification (mock integration)
   */
  async sendFaxNotification(caseData, claimData, contactInfo, notificationType) {
    // In production, integrate with fax service (e.g., SRFax, eFax, Phaxio)
    // For now, we simulate the fax transmission
    
    if (!contactInfo.fax) {
        logger.warn('No fax number available for institution - generating document for mail instead');
        return await this.generateMailNotification(caseData, claimData, notificationType);
    }

    logger.info(`Sending fax to ${contactInfo.fax} for ${caseData.caseNumber}`);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return {
        success: true,
        method: 'fax',
        sentAt: new Date(),
        recipient: contactInfo.fax,
        trackingInfo: {
            transmissionId: `FAX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            pages: 2,
            duration: 45
        }
    };
  }

  /**
   * Send follow-up notification
   */
  async sendFollowUp(caseData, claimData, options = {}) {
    const {
      daysSinceInitial = 14,
      urgency = 'normal'
    } = options;

    const templateId = BREVO_TEMPLATES.CLAIM_FOLLOWUP;
    const contactInfo = this.getInstitutionContact(claimData.institution);

    const params = {
      institutionName: claimData.institution?.name,
      deceasedFullName: `${caseData.deceased?.firstName || ''} ${caseData.deceased?.lastName || ''}`.trim(),
      accountNumber: this.maskAccountNumber(claimData.institution?.accountNumber),
      initialNotificationDate: this.formatDate(claimData.notifications?.[0]?.date),
      daysSinceNotification: daysSinceInitial,
      caseNumber: caseData.caseNumber,
      claimantName: caseData.relationshipDetails?.yourName,
      urgencyLevel: urgency
    };

    if (templateId) {
      return await sendBrevoTemplate({
        toEmail: contactInfo.email || claimData.institution?.contact,
        toName: contactInfo.department,
        templateId: parseInt(templateId),
        params
      });
    }

    return {
      success: false,
      error: 'Follow-up template not configured'
    };
  }

  /**
   * Get list of institutions for a given category
   */
  getInstitutionList(category = null) {
    if (!category) {
      return Object.entries(INSTITUTION_CONTACTS).map(([id, data]) => ({
        id,
        ...data
      }));
    }

    // Filter by category based on institution type
    const categoryMap = {
      'bank': ['chase', 'bank_of_america', 'wells_fargo', 'citi'],
      'insurance': ['metlife', 'prudential'],
      'retirement': ['fidelity', 'vanguard'],
      'brokerage': ['fidelity', 'vanguard', 'schwab']
    };

    const ids = categoryMap[category] || [];
    return ids.map(id => ({
      id,
      ...INSTITUTION_CONTACTS[id]
    })).filter(Boolean);
  }

  /**
   * Get contact info for an institution
   */
  getInstitutionContact(institution) {
    if (!institution) return {};

    // Check if we have predefined contact info
    const normalizedName = (institution.name || '').toLowerCase().replace(/[^a-z]/g, '_');

    for (const [key, data] of Object.entries(INSTITUTION_CONTACTS)) {
      if (normalizedName.includes(key) || key.includes(normalizedName.substring(0, 5))) {
        return data;
      }
    }

    // Return provided institution data if no match
    return {
      name: institution.name,
      department: institution.department || 'Customer Service',
      email: institution.contact,
      address: institution.address,
      phone: institution.phone
    };
  }

  /**
   * Get notification type based on asset type
   */
  getNotificationType(assetType) {
    const typeMap = {
      'bank_account': 'DEATH_NOTIFICATION_BANK',
      'savings_account': 'DEATH_NOTIFICATION_BANK',
      'checking_account': 'DEATH_NOTIFICATION_BANK',
      'cd': 'DEATH_NOTIFICATION_BANK',
      'life_insurance': 'DEATH_NOTIFICATION_INSURANCE',
      'annuity': 'DEATH_NOTIFICATION_INSURANCE',
      'retirement_401k': 'DEATH_NOTIFICATION_RETIREMENT',
      'retirement_ira': 'DEATH_NOTIFICATION_RETIREMENT',
      'pension': 'DEATH_NOTIFICATION_RETIREMENT',
      'brokerage': 'DEATH_NOTIFICATION_BROKERAGE'
    };

    return typeMap[assetType] || 'DEATH_NOTIFICATION_BANK';
  }

  /**
   * Get institution category from asset type
   */
  getInstitutionCategory(assetType) {
    const categoryMap = {
      'bank_account': 'bank',
      'savings_account': 'bank',
      'checking_account': 'bank',
      'cd': 'bank',
      'life_insurance': 'insurance',
      'annuity': 'insurance',
      'retirement_401k': 'retirement',
      'retirement_ira': 'retirement',
      'pension': 'retirement',
      'brokerage': 'brokerage'
    };

    return categoryMap[assetType] || 'bank';
  }

  /**
   * Format date for display
   */
  formatDate(date) {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  /**
   * Format address for display
   */
  formatAddress(address) {
    if (!address) return '';
    const parts = [
      address.street,
      `${address.city || ''}, ${address.state || ''} ${address.zip || ''}`
    ].filter(Boolean);
    return parts.join('\n');
  }

  /**
   * Get relationship text
   */
  getRelationshipText(relationship) {
    const relationships = {
      executor: 'Executor',
      administrator: 'Administrator',
      spouse: 'Surviving Spouse',
      child: 'Child',
      beneficiary: 'Beneficiary',
      attorney: 'Attorney for the Estate'
    };
    return relationships[relationship] || relationship || 'Personal Representative';
  }

  /**
   * Mask account number for security
   */
  maskAccountNumber(accountNumber) {
    if (!accountNumber) return '';
    const str = accountNumber.toString();
    if (str.length <= 4) return str;
    return 'X'.repeat(str.length - 4) + str.slice(-4);
  }
}

export const institutionNotificationService = new InstitutionNotificationService();
export default institutionNotificationService;
