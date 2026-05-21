/**
 * Recovery Document Generation Service
 *
 * Generates legal documents for asset recovery:
 * - Death notification letters to institutions
 * - Small estate affidavits
 * - Affidavit of heirship
 * - Claim forms by asset type
 * - Authorization letters
 *
 * Uses pdf-lib for PDF generation with institution-specific templates.
 */

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('RecoveryDocumentService');

// Document template configurations
const RECOVERY_DOCUMENT_TEMPLATES = {
  // Notification Letters
  death_notification_bank: {
    name: 'Bank Death Notification Letter',
    category: 'notification',
    description: 'Formal notification to bank of account holder death'
  },
  death_notification_insurance: {
    name: 'Insurance Death Notification',
    category: 'notification',
    description: 'Life insurance claim initiation letter'
  },
  death_notification_retirement: {
    name: 'Retirement Account Death Notification',
    category: 'notification',
    description: '401(k)/IRA beneficiary claim letter'
  },
  death_notification_brokerage: {
    name: 'Brokerage Account Death Notification',
    category: 'notification',
    description: 'Investment account claim letter'
  },

  // Affidavits
  small_estate_affidavit: {
    name: 'Small Estate Affidavit',
    category: 'affidavit',
    description: 'Sworn statement for small estate claims'
  },
  affidavit_of_heirship: {
    name: 'Affidavit of Heirship',
    category: 'affidavit',
    description: 'Declaration of inheritance rights'
  },

  // Authorization
  authorization_letter: {
    name: 'Authorization Letter',
    category: 'authorization',
    description: 'General authorization to act on behalf of estate'
  },
  information_request: {
    name: 'Information Request Letter',
    category: 'authorization',
    description: 'Request for account information'
  },

  // Claims
  unclaimed_property_claim: {
    name: 'Unclaimed Property Claim Form',
    category: 'claim',
    description: 'State unclaimed property claim'
  }
};

class RecoveryDocumentService {
  constructor() {
    this.fonts = {};
  }

  /**
   * Get available document templates
   */
  getAvailableTemplates(category = null) {
    let templates = Object.entries(RECOVERY_DOCUMENT_TEMPLATES);

    if (category) {
      templates = templates.filter(([_, t]) => t.category === category);
    }

    return templates.map(([id, template]) => ({
      id,
      ...template
    }));
  }

  /**
   * Generate a recovery document
   * @param {string} templateType - Type of document to generate
   * @param {Object} caseData - Recovery case data
   * @param {Object} claimData - Optional claim data
   * @param {Object} options - Generation options
   * @returns {Promise<Buffer>} - PDF buffer
   */
  async generateDocument(templateType, caseData, claimData = null, options = {}) {
    const template = RECOVERY_DOCUMENT_TEMPLATES[templateType];
    if (!template) {
      throw new Error(`Unknown document template: ${templateType}`);
    }

    logger.info('Generating recovery document', { templateType, caseId: caseData._id });

    try {
      const pdfDoc = await PDFDocument.create();

      // Embed fonts
      const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
      const timesRomanBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
      const timesRomanItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

      this.fonts = { regular: timesRoman, bold: timesRomanBold, italic: timesRomanItalic };

      // Generate content based on template type
      switch (templateType) {
        case 'death_notification_bank':
          await this.generateBankNotification(pdfDoc, caseData, claimData);
          break;
        case 'death_notification_insurance':
          await this.generateInsuranceNotification(pdfDoc, caseData, claimData);
          break;
        case 'death_notification_retirement':
          await this.generateRetirementNotification(pdfDoc, caseData, claimData);
          break;
        case 'death_notification_brokerage':
          await this.generateBrokerageNotification(pdfDoc, caseData, claimData);
          break;
        case 'small_estate_affidavit':
          await this.generateSmallEstateAffidavit(pdfDoc, caseData);
          break;
        case 'affidavit_of_heirship':
          await this.generateAffidavitOfHeirship(pdfDoc, caseData);
          break;
        case 'authorization_letter':
          await this.generateAuthorizationLetter(pdfDoc, caseData, claimData);
          break;
        case 'information_request':
          await this.generateInformationRequest(pdfDoc, caseData, claimData);
          break;
        case 'unclaimed_property_claim':
          await this.generateUnclaimedPropertyClaim(pdfDoc, caseData, claimData);
          break;
        default:
          throw new Error(`Generator not implemented for: ${templateType}`);
      }

      // Add watermark if draft
      if (options.draft) {
        await this.addWatermark(pdfDoc, 'DRAFT');
      }

      const pdfBytes = await pdfDoc.save();

      logger.info('Recovery document generated', {
        templateType,
        pageCount: pdfDoc.getPageCount(),
        size: pdfBytes.length
      });

      return Buffer.from(pdfBytes);
    } catch (error) {
      logger.error('Recovery document generation failed', { templateType, error: error.message });
      throw error;
    }
  }

  /**
   * Generate Bank Death Notification Letter
   */
  async generateBankNotification(pdfDoc, caseData, claimData) {
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 72;
    const fontSize = 11;
    const lineHeight = fontSize * 1.5;

    let y = height - margin;
    const deceased = caseData.deceased || {};
    const institution = claimData?.institution || {};
    const relationship = caseData.relationship || 'executor';
    const relationshipDetails = caseData.relationshipDetails || {};

    // Date
    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    page.drawText(today, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Institution Address
    page.drawText(institution.name || '[INSTITUTION NAME]', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText(institution.address?.street || '[STREET ADDRESS]', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`${institution.address?.city || '[CITY]'}, ${institution.address?.state || '[STATE]'} ${institution.address?.zip || '[ZIP]'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Subject
    page.drawText('RE: Death Notification and Account Inquiry', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText(`Deceased: ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;

    if (claimData?.institution?.accountNumber) {
      page.drawText(`Account Number: ${claimData.institution.accountNumber}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
      y -= lineHeight;
    }

    page.drawText(`Date of Death: ${this.formatDate(deceased.dateOfDeath)}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Salutation
    page.drawText('Dear Sir or Madam:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 1.5;

    // Body
    const senderName = relationshipDetails.yourName || '[YOUR NAME]';
    const relationshipText = this.getRelationshipText(relationship);

    const paragraphs = [
      `I am writing to notify you of the death of ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}, who passed away on ${this.formatDate(deceased.dateOfDeath)}. I am the ${relationshipText} of the deceased.`,
      `I am enclosing a certified copy of the death certificate. Please freeze the above-referenced account(s) and provide me with the following information:`,
    ];

    for (const para of paragraphs) {
      y = this.drawWrappedText(page, para, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
      y -= lineHeight;
    }

    // Bullet points
    const bulletPoints = [
      'Current account balance(s) as of the date of death',
      'Any automatic payments or deposits set up on the account(s)',
      'Beneficiary designations, if any',
      'Required documents and forms to close the account or transfer funds',
      'Any outstanding checks or pending transactions'
    ];

    y -= lineHeight * 0.5;
    for (const point of bulletPoints) {
      page.drawText(`• ${point}`, { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
      y -= lineHeight;
    }
    y -= lineHeight;

    // Closing paragraphs
    const closingParas = [
      'Please send all correspondence to the address listed below. If you require any additional documentation, please contact me at the information provided.',
      'Thank you for your prompt attention to this matter.'
    ];

    for (const para of closingParas) {
      y = this.drawWrappedText(page, para, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
      y -= lineHeight;
    }

    // Signature
    y -= lineHeight * 2;
    page.drawText('Sincerely,', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 3;
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(senderName, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`${relationshipText} of the Estate`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Contact info
    const address = relationshipDetails.address || {};
    page.drawText(`Address: ${address.street || '_________________'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`City, State, ZIP: ${address.city || '_________'}, ${address.state || '___'} ${address.zip || '_____'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Phone: ${relationshipDetails.phone || '_________________'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Email: ${relationshipDetails.email || '_________________'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Enclosures
    page.drawText('Enclosures:', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText('- Certified Copy of Death Certificate', { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText('- Copy of Letters Testamentary / Letters of Administration (if applicable)', { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
  }

  /**
   * Generate Insurance Death Notification
   */
  async generateInsuranceNotification(pdfDoc, caseData, claimData) {
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 72;
    const fontSize = 11;
    const lineHeight = fontSize * 1.5;

    let y = height - margin;
    const deceased = caseData.deceased || {};
    const institution = claimData?.institution || {};
    const relationshipDetails = caseData.relationshipDetails || {};

    // Date
    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    page.drawText(today, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Header
    page.drawText(institution.name || '[INSURANCE COMPANY]', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText('Claims Department', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(institution.address?.street || '[ADDRESS]', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`${institution.address?.city || '[CITY]'}, ${institution.address?.state || '[STATE]'} ${institution.address?.zip || '[ZIP]'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Subject
    page.drawText('RE: Life Insurance Death Benefit Claim', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText(`Policy Number: ${claimData?.institution?.accountNumber || '[POLICY NUMBER]'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Insured: ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Date of Death: ${this.formatDate(deceased.dateOfDeath)}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Body
    page.drawText('Dear Claims Department:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 1.5;

    const paragraphs = [
      `I am writing to initiate a death benefit claim under the above-referenced life insurance policy. The insured, ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}, passed away on ${this.formatDate(deceased.dateOfDeath)}.`,
      'I am enclosing the following documents in support of this claim:',
    ];

    for (const para of paragraphs) {
      y = this.drawWrappedText(page, para, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
      y -= lineHeight;
    }

    // Documents list
    const documents = [
      'Certified copy of the Death Certificate',
      'Completed Claim Form (if available)',
      'Copy of the insurance policy (if available)',
      'Proof of identity of the beneficiary'
    ];

    for (const doc of documents) {
      page.drawText(`• ${doc}`, { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
      y -= lineHeight;
    }
    y -= lineHeight;

    const closingParas = [
      'Please process this claim at your earliest convenience and advise if any additional documentation is required. Please send all correspondence and the death benefit payment to the address provided below.',
      'If you have any questions, please contact me at the information listed below.'
    ];

    for (const para of closingParas) {
      y = this.drawWrappedText(page, para, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
      y -= lineHeight;
    }

    // Signature section
    y -= lineHeight;
    page.drawText('Sincerely,', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 3;
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(relationshipDetails.yourName || '[BENEFICIARY NAME]', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText('Beneficiary / Claimant', { x: margin, y, size: fontSize, font: this.fonts.regular });
  }

  /**
   * Generate Retirement Account Death Notification
   */
  async generateRetirementNotification(pdfDoc, caseData, claimData) {
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 72;
    const fontSize = 11;
    const lineHeight = fontSize * 1.5;

    let y = height - margin;
    const deceased = caseData.deceased || {};
    const institution = claimData?.institution || {};

    // Date
    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    page.drawText(today, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Header
    page.drawText(institution.name || '[RETIREMENT PLAN ADMINISTRATOR]', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText('Beneficiary Claims Department', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Subject
    page.drawText('RE: Death of Plan Participant - Beneficiary Claim', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText(`Account/Plan Number: ${claimData?.institution?.accountNumber || '[ACCOUNT NUMBER]'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Participant: ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`SSN (last 4): XXX-XX-${deceased.ssn?.slice(-4) || 'XXXX'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Date of Death: ${this.formatDate(deceased.dateOfDeath)}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Body
    page.drawText('To Whom It May Concern:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 1.5;

    const body = `I am writing to notify you of the death of ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}, a participant in your retirement plan. The participant passed away on ${this.formatDate(deceased.dateOfDeath)}. I am the designated beneficiary of this account and am requesting information on how to claim the death benefit.`;

    y = this.drawWrappedText(page, body, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 1.5;

    page.drawText('Please provide:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;

    const requests = [
      'Current account balance',
      'Beneficiary claim forms',
      'Distribution options available to beneficiaries',
      'Required documentation for processing the claim',
      'Tax withholding information and forms'
    ];

    for (const req of requests) {
      page.drawText(`• ${req}`, { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
      y -= lineHeight;
    }
    y -= lineHeight;

    const closing = 'I have enclosed a certified copy of the death certificate. Please advise if any additional documentation is needed to process this claim.';
    y = this.drawWrappedText(page, closing, margin, y, width - 2 * margin, fontSize, this.fonts.regular);

    // Signature
    y -= lineHeight * 2;
    page.drawText('Sincerely,', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 3;
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(caseData.relationshipDetails?.yourName || '[BENEFICIARY NAME]', { x: margin, y, size: fontSize, font: this.fonts.regular });
  }

  /**
   * Generate Brokerage Account Death Notification
   */
  async generateBrokerageNotification(pdfDoc, caseData, claimData) {
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 72;
    const fontSize = 11;
    const lineHeight = fontSize * 1.5;

    let y = height - margin;
    const deceased = caseData.deceased || {};
    const institution = claimData?.institution || {};

    // Date and header
    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    page.drawText(today, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    page.drawText(institution.name || '[BROKERAGE FIRM]', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText('Estate and Trust Services', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Subject
    page.drawText('RE: Death of Account Holder', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText(`Account Number: ${claimData?.institution?.accountNumber || '[ACCOUNT NUMBER]'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Account Holder: ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Date of Death: ${this.formatDate(deceased.dateOfDeath)}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Body
    page.drawText('Dear Sir or Madam:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 1.5;

    const body = `I am writing to notify you of the death of ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}, who maintained a brokerage account with your firm. The account holder passed away on ${this.formatDate(deceased.dateOfDeath)}.`;

    y = this.drawWrappedText(page, body, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 1.5;

    page.drawText('Please take the following actions:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;

    const actions = [
      'Freeze all trading activity on the account',
      'Provide a statement of holdings as of the date of death',
      'Provide cost basis information for all positions',
      'Send the required forms for transferring the account to beneficiaries or the estate',
      'Advise of any Transfer on Death (TOD) beneficiary designations on file'
    ];

    for (const action of actions) {
      page.drawText(`• ${action}`, { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
      y -= lineHeight;
    }

    // Signature
    y -= lineHeight * 2;
    page.drawText('Sincerely,', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 3;
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(caseData.relationshipDetails?.yourName || '[NAME]', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(this.getRelationshipText(caseData.relationship) + ' of the Estate', { x: margin, y, size: fontSize, font: this.fonts.regular });
  }

  /**
   * Generate Small Estate Affidavit
   */
  async generateSmallEstateAffidavit(pdfDoc, caseData) {
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 72;
    const fontSize = 11;
    const lineHeight = fontSize * 1.5;

    let y = height - margin;
    const deceased = caseData.deceased || {};
    const estate = caseData.estate || {};
    const jurisdiction = caseData.jurisdiction || {};

    // Title
    page.drawText('SMALL ESTATE AFFIDAVIT', { x: margin, y, size: 16, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText(`State of ${jurisdiction.state || '[STATE]'}`, { x: margin, y, size: 12, font: this.fonts.italic });
    y -= lineHeight * 2;

    // State declaration
    page.drawText(`STATE OF ${(jurisdiction.state || '[STATE]').toUpperCase()}`, { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText(`COUNTY OF ${(jurisdiction.county || '[COUNTY]').toUpperCase()}`, { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight * 2;

    // Body
    const affiantName = caseData.relationshipDetails?.yourName || '[AFFIANT NAME]';
    const intro = `I, ${affiantName}, being first duly sworn, depose and say:`;
    page.drawText(intro, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 1.5;

    const statements = [
      `1. ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'} ("Decedent") died on ${this.formatDate(deceased.dateOfDeath)}, in ${deceased.lastKnownAddress?.city || '[CITY]'}, ${deceased.lastKnownAddress?.state || '[STATE]'}.`,
      `2. At least ${estate.daysSinceDeath || '30'} days have elapsed since the death of the Decedent.`,
      `3. No application or petition for the appointment of a personal representative is pending or has been granted in any jurisdiction.`,
      `4. The value of the entire estate of the Decedent, wherever located, less liens and encumbrances, does not exceed ${estate.smallEstateLimit ? '$' + estate.smallEstateLimit.toLocaleString() : '$[AMOUNT]'}.`,
      `5. I am entitled to the property of the Decedent as ${this.getRelationshipText(caseData.relationship)}.`,
      `6. I will pay all claims against the estate and distribute the estate to those entitled thereto.`
    ];

    for (const statement of statements) {
      y = this.drawWrappedText(page, statement, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
      y -= lineHeight;
    }

    // Signature and notary
    y -= lineHeight;
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(affiantName, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText('Affiant', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Notary block
    page.drawText('Subscribed and sworn to before me this _____ day of _____________, 20____.', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText('Notary Public', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText('My commission expires: _____________', { x: margin, y, size: fontSize, font: this.fonts.regular });
  }

  /**
   * Generate Affidavit of Heirship
   */
  async generateAffidavitOfHeirship(pdfDoc, caseData) {
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 72;
    const fontSize = 11;
    const lineHeight = fontSize * 1.5;

    let y = height - margin;
    const deceased = caseData.deceased || {};
    const jurisdiction = caseData.jurisdiction || {};

    // Title
    page.drawText('AFFIDAVIT OF HEIRSHIP', { x: margin, y, size: 16, font: this.fonts.bold });
    y -= lineHeight * 2;

    // State declaration
    page.drawText(`STATE OF ${(jurisdiction.state || '[STATE]').toUpperCase()}`, { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText(`COUNTY OF ${(jurisdiction.county || '[COUNTY]').toUpperCase()}`, { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight * 2;

    const affiantName = caseData.relationshipDetails?.yourName || '[AFFIANT NAME]';

    page.drawText(`BEFORE ME, the undersigned authority, personally appeared ${affiantName},`, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText('who, after being duly sworn, stated as follows:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    const statements = [
      `1. I am personally familiar with the family history of ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'} ("Decedent"), who died on ${this.formatDate(deceased.dateOfDeath)}.`,
      `2. At the time of death, the Decedent was a resident of ${deceased.lastKnownAddress?.city || '[CITY]'}, ${deceased.lastKnownAddress?.state || '[STATE]'}.`,
      `3. The Decedent ${deceased.maritalStatus === 'married' ? 'was married to [SPOUSE NAME]' : 'was not married'} at the time of death.`,
      `4. The following persons are the heirs of the Decedent:`,
    ];

    for (const statement of statements) {
      y = this.drawWrappedText(page, statement, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
      y -= lineHeight;
    }

    // Heirs table placeholder
    y -= lineHeight;
    page.drawText('[List heirs with name, relationship, and address]', { x: margin + 40, y, size: fontSize, font: this.fonts.italic });
    y -= lineHeight * 2;

    const moreStatements = [
      `5. To the best of my knowledge, the Decedent did not execute a Last Will and Testament.`,
      `6. The facts stated herein are within my personal knowledge and are true and correct.`
    ];

    for (const statement of moreStatements) {
      y = this.drawWrappedText(page, statement, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
      y -= lineHeight;
    }

    // Signature
    y -= lineHeight * 2;
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(affiantName, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText('Affiant', { x: margin, y, size: fontSize, font: this.fonts.regular });

    // Notary
    y -= lineHeight * 2;
    page.drawText('Subscribed and sworn to before me this _____ day of _____________, 20____.', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText('Notary Public', { x: margin, y, size: fontSize, font: this.fonts.regular });
  }

  /**
   * Generate Authorization Letter
   */
  async generateAuthorizationLetter(pdfDoc, caseData, claimData) {
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 72;
    const fontSize = 11;
    const lineHeight = fontSize * 1.5;

    let y = height - margin;
    const deceased = caseData.deceased || {};

    // Date
    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    page.drawText(today, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Title
    page.drawText('AUTHORIZATION LETTER', { x: margin, y, size: 14, font: this.fonts.bold });
    y -= lineHeight * 2;

    page.drawText('To Whom It May Concern:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 1.5;

    const authorizerName = caseData.relationshipDetails?.yourName || '[AUTHORIZER NAME]';
    const body = `I, ${authorizerName}, as the ${this.getRelationshipText(caseData.relationship)} of the estate of ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}, deceased, do hereby authorize the release of any and all information regarding the decedent's accounts, policies, or other assets to myself or my authorized representative.`;

    y = this.drawWrappedText(page, body, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 1.5;

    const body2 = 'This authorization includes, but is not limited to, account balances, transaction history, beneficiary designations, and any documentation necessary to settle the estate.';
    y = this.drawWrappedText(page, body2, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 1.5;

    // Decedent info
    page.drawText('Decedent Information:', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText(`Name: ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}`, { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Date of Death: ${this.formatDate(deceased.dateOfDeath)}`, { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`SSN (last 4): XXX-XX-${deceased.ssn?.slice(-4) || 'XXXX'}`, { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // Signature
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(authorizerName, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(this.getRelationshipText(caseData.relationship), { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(`Date: ${today}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
  }

  /**
   * Generate Information Request Letter
   */
  async generateInformationRequest(pdfDoc, caseData, claimData) {
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 72;
    const fontSize = 11;
    const lineHeight = fontSize * 1.5;

    let y = height - margin;
    const deceased = caseData.deceased || {};
    const institution = claimData?.institution || {};

    // Date
    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    page.drawText(today, { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    // To
    page.drawText(institution.name || '[INSTITUTION NAME]', { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight * 2;

    page.drawText('RE: Information Request - Estate of ' + `${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}`, { x: margin, y, size: fontSize, font: this.fonts.bold });
    y -= lineHeight * 2;

    page.drawText('To Whom It May Concern:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 1.5;

    const body = `I am writing on behalf of the estate of ${deceased.firstName || '[FIRST NAME]'} ${deceased.lastName || '[LAST NAME]'}, who passed away on ${this.formatDate(deceased.dateOfDeath)}. As ${this.getRelationshipText(caseData.relationship)}, I am requesting information regarding any accounts, policies, or assets held in the decedent's name at your institution.`;

    y = this.drawWrappedText(page, body, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 1.5;

    page.drawText('Specifically, I am requesting:', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;

    const requests = [
      'Confirmation of any accounts held in the decedent\'s name',
      'Account balances as of the date of death',
      'Beneficiary designations on file',
      'Required forms and procedures to claim assets'
    ];

    for (const req of requests) {
      page.drawText(`• ${req}`, { x: margin + 20, y, size: fontSize, font: this.fonts.regular });
      y -= lineHeight;
    }
    y -= lineHeight;

    page.drawText('Please send all correspondence to the address below. A certified copy of the death certificate is enclosed.', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 2;

    page.drawText('Sincerely,', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight * 3;
    page.drawText('_________________________________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText(caseData.relationshipDetails?.yourName || '[NAME]', { x: margin, y, size: fontSize, font: this.fonts.regular });
  }

  /**
   * Generate Unclaimed Property Claim Form
   */
  async generateUnclaimedPropertyClaim(pdfDoc, caseData, claimData) {
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 72;
    const fontSize = 11;
    const lineHeight = fontSize * 1.5;

    let y = height - margin;
    const deceased = caseData.deceased || {};

    // Title
    page.drawText('UNCLAIMED PROPERTY CLAIM FORM', { x: margin, y, size: 16, font: this.fonts.bold });
    y -= lineHeight;
    page.drawText('Estate Claim', { x: margin, y, size: 12, font: this.fonts.italic });
    y -= lineHeight * 2;

    // Section 1: Claimant Information
    page.drawText('SECTION 1: CLAIMANT INFORMATION', { x: margin, y, size: 12, font: this.fonts.bold });
    y -= lineHeight * 1.5;

    const fields1 = [
      { label: 'Claimant Name:', value: caseData.relationshipDetails?.yourName || '' },
      { label: 'Relationship to Owner:', value: this.getRelationshipText(caseData.relationship) },
      { label: 'Address:', value: caseData.relationshipDetails?.address?.street || '' },
      { label: 'City, State, ZIP:', value: `${caseData.relationshipDetails?.address?.city || ''}, ${caseData.relationshipDetails?.address?.state || ''} ${caseData.relationshipDetails?.address?.zip || ''}` },
      { label: 'Phone:', value: caseData.relationshipDetails?.phone || '' },
      { label: 'Email:', value: caseData.relationshipDetails?.email || '' }
    ];

    for (const field of fields1) {
      page.drawText(`${field.label} ${field.value || '_________________'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
      y -= lineHeight;
    }
    y -= lineHeight;

    // Section 2: Deceased Owner Information
    page.drawText('SECTION 2: DECEASED OWNER INFORMATION', { x: margin, y, size: 12, font: this.fonts.bold });
    y -= lineHeight * 1.5;

    const fields2 = [
      { label: 'Owner Name:', value: `${deceased.firstName || ''} ${deceased.lastName || ''}` },
      { label: 'Date of Death:', value: this.formatDate(deceased.dateOfDeath) },
      { label: 'Last Known Address:', value: `${deceased.lastKnownAddress?.city || ''}, ${deceased.lastKnownAddress?.state || ''}` },
      { label: 'SSN (last 4):', value: `XXX-XX-${deceased.ssn?.slice(-4) || 'XXXX'}` }
    ];

    for (const field of fields2) {
      page.drawText(`${field.label} ${field.value || '_________________'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
      y -= lineHeight;
    }
    y -= lineHeight;

    // Section 3: Property Information
    page.drawText('SECTION 3: PROPERTY INFORMATION', { x: margin, y, size: 12, font: this.fonts.bold });
    y -= lineHeight * 1.5;

    const propertyFields = [
      { label: 'Property ID:', value: claimData?.discoverySource?.propertyId || '' },
      { label: 'Holder/Company:', value: claimData?.institution?.name || '' },
      { label: 'Property Type:', value: claimData?.assetType || '' },
      { label: 'Reported Value:', value: claimData?.value?.estimated ? '$' + claimData.value.estimated.toLocaleString() : '' }
    ];

    for (const field of propertyFields) {
      page.drawText(`${field.label} ${field.value || '_________________'}`, { x: margin, y, size: fontSize, font: this.fonts.regular });
      y -= lineHeight;
    }
    y -= lineHeight;

    // Certification
    page.drawText('CERTIFICATION', { x: margin, y, size: 12, font: this.fonts.bold });
    y -= lineHeight * 1.5;

    const cert = 'I certify under penalty of perjury that the information provided is true and correct to the best of my knowledge, and that I am entitled to claim this property as an heir of the deceased owner.';
    y = this.drawWrappedText(page, cert, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 2;

    page.drawText('_________________________________     Date: _____________', { x: margin, y, size: fontSize, font: this.fonts.regular });
    y -= lineHeight;
    page.drawText('Signature of Claimant', { x: margin, y, size: fontSize, font: this.fonts.regular });
  }

  // Helper methods

  formatDate(date) {
    if (!date) return '[DATE]';
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  getRelationshipText(relationship) {
    const relationships = {
      executor: 'Executor',
      administrator: 'Administrator',
      spouse: 'Surviving Spouse',
      child: 'Child',
      parent: 'Parent',
      sibling: 'Sibling',
      beneficiary: 'Beneficiary',
      attorney: 'Attorney for the Estate',
      other: 'Personal Representative'
    };
    return relationships[relationship] || relationship || 'Personal Representative';
  }

  drawWrappedText(page, text, x, y, maxWidth, fontSize, font) {
    const lineHeight = fontSize * 1.4;
    const words = text.split(' ');
    let line = '';

    for (const word of words) {
      const testLine = line + (line ? ' ' : '') + word;
      const width = font.widthOfTextAtSize(testLine, fontSize);

      if (width > maxWidth && line) {
        page.drawText(line, { x, y, size: fontSize, font });
        y -= lineHeight;
        line = word;
      } else {
        line = testLine;
      }
    }

    if (line) {
      page.drawText(line, { x, y, size: fontSize, font });
      y -= lineHeight;
    }

    return y;
  }

  async addWatermark(pdfDoc, text) {
    const pages = pdfDoc.getPages();
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    for (const page of pages) {
      const { width, height } = page.getSize();
      page.drawText(text, {
        x: width / 2 - 100,
        y: height / 2,
        size: 60,
        font,
        color: rgb(0.9, 0.9, 0.9),
        rotate: { type: 'degrees', angle: -45 }
      });
    }
  }
}

export const recoveryDocumentService = new RecoveryDocumentService();
export default recoveryDocumentService;
