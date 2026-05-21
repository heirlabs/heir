/**
 * Document Generator Service
 * 
 * Generates legal documents (PDFs) for government filings:
 * - Articles of Organization/Incorporation
 * - Operating Agreements
 * - Deeds (Warranty, Quit Claim, TOD)
 * - Annual Reports
 * - Corporate Resolutions
 * 
 * Uses pdf-lib for PDF generation with template-based approach.
 */

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs/promises';
import path from 'path';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('DocumentGenerator');

// Document templates configuration
const DOCUMENT_TEMPLATES = {
  // US LLC Formation
  articles_of_organization: {
    name: 'Articles of Organization',
    category: 'business_formation',
    filingType: 'llc_formation',
    pageSetup: { margin: 72, fontSize: 11 }
  },
  operating_agreement: {
    name: 'Operating Agreement',
    category: 'business_formation',
    filingType: 'llc_formation',
    pageSetup: { margin: 72, fontSize: 10 }
  },
  
  // Corporation
  articles_of_incorporation: {
    name: 'Articles of Incorporation',
    category: 'business_formation',
    filingType: 'corporation_formation',
    pageSetup: { margin: 72, fontSize: 11 }
  },
  corporate_bylaws: {
    name: 'Corporate Bylaws',
    category: 'business_formation',
    filingType: 'corporation_formation',
    pageSetup: { margin: 72, fontSize: 10 }
  },
  
  // Deeds
  warranty_deed: {
    name: 'Warranty Deed',
    category: 'deed_recording',
    filingType: 'warranty_deed',
    pageSetup: { margin: 72, fontSize: 11 }
  },
  quit_claim_deed: {
    name: 'Quit Claim Deed',
    category: 'deed_recording',
    filingType: 'quit_claim_deed',
    pageSetup: { margin: 72, fontSize: 11 }
  },
  tod_deed: {
    name: 'Transfer on Death Deed',
    category: 'deed_recording',
    filingType: 'tod_deed',
    pageSetup: { margin: 72, fontSize: 11 }
  },
  
  // Compliance
  annual_report_form: {
    name: 'Annual Report',
    category: 'annual_report',
    filingType: 'annual_report',
    pageSetup: { margin: 72, fontSize: 10 }
  },
  
  // Consents
  registered_agent_consent: {
    name: 'Registered Agent Consent',
    category: 'business_formation',
    filingType: 'all',
    pageSetup: { margin: 72, fontSize: 11 }
  }
};

class DocumentGenerator {
  constructor() {
    this.fonts = {};
  }

  /**
   * Generate a document based on filing data
   * @param {string} templateType - Type of document to generate
   * @param {Object} filingData - Filing data from the form
   * @param {Object} options - Generation options
   * @returns {Promise<Buffer>} - PDF buffer
   */
  async generateDocument(templateType, filingData, options = {}) {
    const template = DOCUMENT_TEMPLATES[templateType];
    if (!template) {
      throw new Error(`Unknown document template: ${templateType}`);
    }

    logger.info('Generating document', { templateType, filingType: filingData.filingType });

    try {
      // Create new PDF document
      const pdfDoc = await PDFDocument.create();
      
      // Embed fonts
      const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
      const timesRomanBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
      const timesRomanItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
      
      this.fonts = { regular: timesRoman, bold: timesRomanBold, italic: timesRomanItalic };

      // Generate content based on template type
      switch (templateType) {
        case 'articles_of_organization':
          await this.generateArticlesOfOrganization(pdfDoc, filingData, template.pageSetup);
          break;
        case 'operating_agreement':
          await this.generateOperatingAgreement(pdfDoc, filingData, template.pageSetup);
          break;
        case 'articles_of_incorporation':
          await this.generateArticlesOfIncorporation(pdfDoc, filingData, template.pageSetup);
          break;
        case 'warranty_deed':
        case 'quit_claim_deed':
          await this.generateDeed(pdfDoc, filingData, template.pageSetup, templateType);
          break;
        case 'tod_deed':
          await this.generateTODDeed(pdfDoc, filingData, template.pageSetup);
          break;
        case 'annual_report_form':
          await this.generateAnnualReport(pdfDoc, filingData, template.pageSetup);
          break;
        case 'registered_agent_consent':
          await this.generateRegisteredAgentConsent(pdfDoc, filingData, template.pageSetup);
          break;
        default:
          throw new Error(`Generator not implemented for: ${templateType}`);
      }

      // Add watermark if draft
      if (options.draft) {
        await this.addWatermark(pdfDoc, 'DRAFT');
      }

      // Serialize to bytes
      const pdfBytes = await pdfDoc.save();
      
      logger.info('Document generated successfully', { 
        templateType, 
        pageCount: pdfDoc.getPageCount(),
        size: pdfBytes.length 
      });

      return Buffer.from(pdfBytes);
    } catch (error) {
      logger.error('Document generation failed', { templateType, error: error.message });
      throw error;
    }
  }

  /**
   * Generate Articles of Organization for LLC
   */
  async generateArticlesOfOrganization(pdfDoc, data, pageSetup) {
    const { margin, fontSize } = pageSetup;
    const page = pdfDoc.addPage([612, 792]); // Letter size
    const { width, height } = page.getSize();
    
    let y = height - margin;
    const lineHeight = fontSize * 1.5;

    // Title
    page.drawText('ARTICLES OF ORGANIZATION', {
      x: margin,
      y: y,
      size: 16,
      font: this.fonts.bold,
      color: rgb(0, 0, 0)
    });
    y -= lineHeight * 2;

    page.drawText('OF', {
      x: margin,
      y: y,
      size: 14,
      font: this.fonts.bold
    });
    y -= lineHeight;

    page.drawText(data.data?.entityName || '[ENTITY NAME]', {
      x: margin,
      y: y,
      size: 14,
      font: this.fonts.bold
    });
    y -= lineHeight * 2;

    page.drawText(`A Limited Liability Company organized under the laws of ${data.jurisdiction?.state || '[STATE]'}`, {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.italic
    });
    y -= lineHeight * 2;

    // Article I - Name
    y = this.drawArticle(page, 'ARTICLE I - NAME', [
      `The name of the Limited Liability Company is ${data.data?.entityName || '[ENTITY NAME]'}.`
    ], margin, y, fontSize);

    // Article II - Purpose
    y = this.drawArticle(page, 'ARTICLE II - PURPOSE', [
      data.data?.purpose || 'To engage in any lawful act or activity for which limited liability companies may be organized under the laws of this state.'
    ], margin, y, fontSize);

    // Article III - Registered Agent
    const agentData = data.data?.registeredAgent || {};
    const agentAddress = agentData.address || {};
    y = this.drawArticle(page, 'ARTICLE III - REGISTERED AGENT', [
      `The name and address of the registered agent is:`,
      `${agentData.name || '[AGENT NAME]'}`,
      `${agentAddress.street1 || '[STREET ADDRESS]'}`,
      `${agentAddress.city || '[CITY]'}, ${agentAddress.state || '[STATE]'} ${agentAddress.zip || '[ZIP]'}`
    ], margin, y, fontSize);

    // Article IV - Management
    const managementType = data.data?.managementType || 'member-managed';
    y = this.drawArticle(page, 'ARTICLE IV - MANAGEMENT', [
      `The company shall be ${managementType.replace('-', ' ')}.`,
      managementType === 'manager-managed' 
        ? 'The managers shall have full authority to manage the business and affairs of the company.'
        : 'All members shall have the authority to manage the business and affairs of the company.'
    ], margin, y, fontSize);

    // Article V - Organizer
    const organizer = data.data?.organizer || {};
    const organizerName = organizer.name ? `${organizer.name.firstName || ''} ${organizer.name.lastName || ''}`.trim() : '[ORGANIZER NAME]';
    y = this.drawArticle(page, 'ARTICLE V - ORGANIZER', [
      `The name and address of the organizer is:`,
      organizerName,
      `${organizer.address?.street1 || '[STREET ADDRESS]'}`,
      `${organizer.address?.city || '[CITY]'}, ${organizer.address?.state || '[STATE]'} ${organizer.address?.zip || '[ZIP]'}`
    ], margin, y, fontSize);

    // Signature section
    y -= 40;
    page.drawText('IN WITNESS WHEREOF, the undersigned has executed these Articles of Organization', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight;
    page.drawText(`this _____ day of ________________, 20____.`, {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });

    y -= 60;
    page.drawText('_________________________________', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight;
    page.drawText(`${organizerName}, Organizer`, {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
  }

  /**
   * Generate Operating Agreement for LLC
   */
  async generateOperatingAgreement(pdfDoc, data, pageSetup) {
    const { margin, fontSize } = pageSetup;
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    
    let y = height - margin;
    const lineHeight = fontSize * 1.4;

    // Title
    page.drawText('OPERATING AGREEMENT', {
      x: margin,
      y: y,
      size: 16,
      font: this.fonts.bold
    });
    y -= lineHeight * 2;

    page.drawText('OF', {
      x: margin,
      y: y,
      size: 14,
      font: this.fonts.bold
    });
    y -= lineHeight;

    page.drawText(`${data.data?.entityName || '[ENTITY NAME]'}, LLC`, {
      x: margin,
      y: y,
      size: 14,
      font: this.fonts.bold
    });
    y -= lineHeight * 2;

    const stateName = data.jurisdiction?.state || '[STATE]';
    
    // Preamble
    const preambleText = `This Operating Agreement ("Agreement") of ${data.data?.entityName || '[ENTITY NAME]'}, LLC (the "Company"), a ${stateName} limited liability company, is entered into effective as of ________________, 20____, by and between the Members identified below.`;
    
    y = this.drawWrappedText(page, preambleText, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 2;

    // Article 1 - Formation
    y = this.drawArticle(page, 'ARTICLE 1 - FORMATION', [
      '1.1 Formation. The Company was formed as a Limited Liability Company under the laws of ' + stateName + '.',
      '1.2 Name. The name of the Company shall be ' + (data.data?.entityName || '[ENTITY NAME]') + ', LLC.',
      '1.3 Purpose. ' + (data.data?.purpose || 'The Company is formed for the purpose of engaging in any lawful business activity.'),
      '1.4 Principal Place of Business. The principal place of business shall be at the address specified in the Articles of Organization, or such other place as the Members may designate.'
    ], margin, y, fontSize);

    // Article 2 - Members
    y = this.drawArticle(page, 'ARTICLE 2 - MEMBERS', [
      '2.1 Initial Members. The initial Member(s) of the Company are set forth in Exhibit A attached hereto.',
      '2.2 Admission of New Members. New Members may be admitted only with the written consent of all existing Members.'
    ], margin, y, fontSize);

    // Article 3 - Management
    const managementType = data.data?.managementType || 'member-managed';
    y = this.drawArticle(page, 'ARTICLE 3 - MANAGEMENT', [
      `3.1 Management. The Company shall be ${managementType.replace('-', ' ')}.`,
      managementType === 'manager-managed'
        ? '3.2 Manager Authority. The Manager(s) shall have full authority to manage the business and affairs of the Company.'
        : '3.2 Member Authority. All Members shall have equal rights to manage and conduct the business of the Company.'
    ], margin, y, fontSize);

    // Add additional pages as needed
    // This is a simplified version - a full operating agreement would be much longer
  }

  /**
   * Generate Articles of Incorporation
   */
  async generateArticlesOfIncorporation(pdfDoc, data, pageSetup) {
    const { margin, fontSize } = pageSetup;
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    
    let y = height - margin;
    const lineHeight = fontSize * 1.5;

    // Title
    page.drawText('ARTICLES OF INCORPORATION', {
      x: margin,
      y: y,
      size: 16,
      font: this.fonts.bold
    });
    y -= lineHeight * 2;

    page.drawText('OF', {
      x: margin,
      y: y,
      size: 14,
      font: this.fonts.bold
    });
    y -= lineHeight;

    page.drawText(data.data?.entityName || '[CORPORATION NAME]', {
      x: margin,
      y: y,
      size: 14,
      font: this.fonts.bold
    });
    y -= lineHeight * 2;

    // Article I - Name
    y = this.drawArticle(page, 'ARTICLE I - NAME', [
      `The name of the Corporation is ${data.data?.entityName || '[CORPORATION NAME]'}.`
    ], margin, y, fontSize);

    // Article II - Shares
    const shares = data.data?.sharesAuthorized || 10000000;
    const parValue = data.data?.parValue;
    y = this.drawArticle(page, 'ARTICLE II - AUTHORIZED SHARES', [
      `The Corporation is authorized to issue ${shares.toLocaleString()} shares of Common Stock`,
      parValue ? `with a par value of $${parValue} per share.` : 'with no par value.'
    ], margin, y, fontSize);

    // Article III - Registered Agent
    const agentData = data.data?.registeredAgent || {};
    y = this.drawArticle(page, 'ARTICLE III - REGISTERED AGENT', [
      `The name and address of the registered agent is:`,
      `${agentData.name || '[AGENT NAME]'}`,
      `${agentData.address?.street1 || '[ADDRESS]'}`,
      `${agentData.address?.city || '[CITY]'}, ${agentData.address?.state || '[STATE]'} ${agentData.address?.zip || '[ZIP]'}`
    ], margin, y, fontSize);

    // Article IV - Incorporator
    const incorporator = data.data?.incorporator || {};
    const incName = incorporator.name ? `${incorporator.name.firstName || ''} ${incorporator.name.lastName || ''}`.trim() : '[INCORPORATOR NAME]';
    y = this.drawArticle(page, 'ARTICLE IV - INCORPORATOR', [
      `The name and address of the incorporator is:`,
      incName,
      `${incorporator.address?.street1 || '[ADDRESS]'}`,
      `${incorporator.address?.city || '[CITY]'}, ${incorporator.address?.state || '[STATE]'} ${incorporator.address?.zip || '[ZIP]'}`
    ], margin, y, fontSize);

    // Signature
    y -= 50;
    page.drawText('_________________________________', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight;
    page.drawText(`${incName}, Incorporator`, {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
  }

  /**
   * Generate Warranty or Quit Claim Deed
   */
  async generateDeed(pdfDoc, data, pageSetup, deedType) {
    const { margin, fontSize } = pageSetup;
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    
    let y = height - margin;
    const lineHeight = fontSize * 1.5;

    const deedTitle = deedType === 'warranty_deed' ? 'WARRANTY DEED' : 'QUIT CLAIM DEED';

    // Recording information box
    page.drawRectangle({
      x: width - 200,
      y: height - 120,
      width: 180,
      height: 100,
      borderColor: rgb(0, 0, 0),
      borderWidth: 1
    });
    page.drawText('Recording Information', {
      x: width - 190,
      y: height - 40,
      size: 8,
      font: this.fonts.bold
    });

    // Title
    page.drawText(deedTitle, {
      x: margin,
      y: y,
      size: 16,
      font: this.fonts.bold
    });
    y -= lineHeight * 2;

    const grantor = data.data?.grantor || {};
    const grantee = data.data?.grantee || {};
    const property = data.data?.property || {};
    const consideration = data.data?.consideration || {};

    // Grantor/Grantee
    const grantorText = `${grantor.name || '[GRANTOR NAME]'}, ${grantor.type === 'married_couple' ? 'and ' + (grantor.spouseName || '[SPOUSE]') + ', ' : ''}(hereinafter "Grantor")`;
    const granteeText = `${grantee.name || '[GRANTEE NAME]'}${grantee.vesting ? `, as ${grantee.vesting.replace(/_/g, ' ')}` : ''} (hereinafter "Grantee")`;

    const deedText = deedType === 'warranty_deed' 
      ? `This Warranty Deed is made this _____ day of ________________, 20____, by ${grantorText}, in favor of ${granteeText}.`
      : `This Quit Claim Deed is made this _____ day of ________________, 20____, by ${grantorText}, in favor of ${granteeText}.`;

    y = this.drawWrappedText(page, deedText, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 2;

    // Consideration
    const considerationText = consideration.type === 'monetary' 
      ? `For and in consideration of ${consideration.amount ? '$' + consideration.amount.toLocaleString() : 'TEN DOLLARS ($10.00)'} and other good and valuable consideration,`
      : `For and in consideration of love and affection and other good and valuable consideration,`;
    
    y = this.drawWrappedText(page, considerationText, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight;

    // Granting clause
    const grantClause = deedType === 'warranty_deed'
      ? 'the Grantor does hereby grant, bargain, sell, and convey unto the Grantee, and the Grantee\'s heirs and assigns forever, with full covenants of warranty, the following described real property:'
      : 'the Grantor does hereby remise, release, and quit claim unto the Grantee, and the Grantee\'s heirs and assigns forever, all of the Grantor\'s right, title, and interest in and to the following described real property:';

    y = this.drawWrappedText(page, grantClause, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 2;

    // Property description
    page.drawText('LEGAL DESCRIPTION:', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.bold
    });
    y -= lineHeight;

    const legalDesc = property.legalDescription?.description || '[INSERT LEGAL DESCRIPTION]';
    y = this.drawWrappedText(page, legalDesc, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight;

    if (property.parcelNumber) {
      page.drawText(`Parcel Number: ${property.parcelNumber}`, {
        x: margin,
        y: y,
        size: fontSize,
        font: this.fonts.regular
      });
      y -= lineHeight;
    }

    // Property address
    if (property.streetAddress) {
      page.drawText(`Property Address: ${property.streetAddress.street1 || ''}, ${property.streetAddress.city || ''}, ${property.streetAddress.state || ''} ${property.streetAddress.zip || ''}`, {
        x: margin,
        y: y,
        size: fontSize,
        font: this.fonts.regular
      });
      y -= lineHeight * 2;
    }

    // Signature lines
    y -= 40;
    page.drawText('IN WITNESS WHEREOF, the Grantor has executed this deed.', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    
    y -= 50;
    page.drawText('_________________________________', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight;
    page.drawText(`${grantor.name || '[GRANTOR NAME]'}`, {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });

    // Notary section
    y -= 50;
    page.drawText('STATE OF ________________', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight;
    page.drawText('COUNTY OF ________________', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight * 2;

    const notaryText = `Before me, the undersigned notary public, personally appeared ${grantor.name || '[GRANTOR NAME]'}, known to me (or proved to me on the basis of satisfactory evidence) to be the person(s) whose name(s) is/are subscribed to the within instrument and acknowledged to me that he/she/they executed the same.`;
    y = this.drawWrappedText(page, notaryText, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
  }

  /**
   * Generate Transfer on Death Deed
   */
  async generateTODDeed(pdfDoc, data, pageSetup) {
    const { margin, fontSize } = pageSetup;
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    
    let y = height - margin;
    const lineHeight = fontSize * 1.5;

    // Title
    page.drawText('TRANSFER ON DEATH DEED', {
      x: margin,
      y: y,
      size: 16,
      font: this.fonts.bold
    });
    y -= lineHeight;
    
    page.drawText('(Revocable Transfer on Death Beneficiary Deed)', {
      x: margin,
      y: y,
      size: 12,
      font: this.fonts.italic
    });
    y -= lineHeight * 2;

    const grantor = data.data?.grantor || {};
    const beneficiaries = data.data?.beneficiaryDesignation || [];
    const property = data.data?.property || {};

    // Introduction
    const introText = `I, ${grantor.name || '[OWNER NAME]'}, being the owner of the real property described below, hereby transfer said property on my death to the beneficiary(ies) named below. This deed is revocable and may be revoked at any time prior to my death.`;
    y = this.drawWrappedText(page, introText, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 2;

    // Beneficiaries
    page.drawText('BENEFICIARY DESIGNATION:', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.bold
    });
    y -= lineHeight;

    if (beneficiaries.length > 0) {
      beneficiaries.forEach((ben, idx) => {
        const benText = `${idx + 1}. ${ben.name}${ben.relationship ? ` (${ben.relationship})` : ''}${ben.percentage ? ` - ${ben.percentage}%` : ''}`;
        page.drawText(benText, {
          x: margin + 20,
          y: y,
          size: fontSize,
          font: this.fonts.regular
        });
        y -= lineHeight;
      });
    } else {
      page.drawText('[BENEFICIARY NAME(S)]', {
        x: margin + 20,
        y: y,
        size: fontSize,
        font: this.fonts.regular
      });
      y -= lineHeight;
    }
    y -= lineHeight;

    // Property description
    page.drawText('PROPERTY DESCRIPTION:', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.bold
    });
    y -= lineHeight;

    const legalDesc = property.legalDescription?.description || '[INSERT LEGAL DESCRIPTION]';
    y = this.drawWrappedText(page, legalDesc, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
  }

  /**
   * Generate Annual Report Form
   */
  async generateAnnualReport(pdfDoc, data, pageSetup) {
    const { margin, fontSize } = pageSetup;
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    
    let y = height - margin;
    const lineHeight = fontSize * 1.5;

    // Title
    page.drawText('ANNUAL REPORT', {
      x: margin,
      y: y,
      size: 16,
      font: this.fonts.bold
    });
    y -= lineHeight * 2;

    // Entity info
    y = this.drawFormField(page, 'Entity Name:', data.data?.entityName || '', margin, y, fontSize);
    y = this.drawFormField(page, 'State File Number:', data.data?.stateFileNumber || '', margin, y, fontSize);
    y = this.drawFormField(page, 'Entity Type:', data.data?.entityType?.toUpperCase() || '', margin, y, fontSize);
    y -= lineHeight;

    // Registered Agent
    page.drawText('REGISTERED AGENT:', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.bold
    });
    y -= lineHeight;

    const agent = data.data?.registeredAgent || {};
    y = this.drawFormField(page, 'Name:', agent.name || '', margin + 20, y, fontSize);
    y = this.drawFormField(page, 'Address:', agent.address?.street1 || '', margin + 20, y, fontSize);
    y = this.drawFormField(page, 'City, State, ZIP:', 
      `${agent.address?.city || ''}, ${agent.address?.state || ''} ${agent.address?.zip || ''}`, 
      margin + 20, y, fontSize);
    y -= lineHeight;

    // Principal Office
    page.drawText('PRINCIPAL OFFICE:', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.bold
    });
    y -= lineHeight;

    const office = data.data?.principalOffice || {};
    y = this.drawFormField(page, 'Address:', office.street1 || '', margin + 20, y, fontSize);
    y = this.drawFormField(page, 'City, State, ZIP:', 
      `${office.city || ''}, ${office.state || ''} ${office.zip || ''}`, 
      margin + 20, y, fontSize);
    y -= lineHeight * 2;

    // Signature
    const signer = data.data?.authorizedSigner || {};
    page.drawText('AUTHORIZED SIGNATURE:', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.bold
    });
    y -= lineHeight * 2;

    page.drawText('_________________________________', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight;
    page.drawText(`${signer.name || '[NAME]'}, ${signer.title || '[TITLE]'}`, {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
  }

  /**
   * Generate Registered Agent Consent
   */
  async generateRegisteredAgentConsent(pdfDoc, data, pageSetup) {
    const { margin, fontSize } = pageSetup;
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    
    let y = height - margin;
    const lineHeight = fontSize * 1.5;

    // Title
    page.drawText('REGISTERED AGENT CONSENT', {
      x: margin,
      y: y,
      size: 16,
      font: this.fonts.bold
    });
    y -= lineHeight * 2;

    const agent = data.data?.registeredAgent || {};
    const entityName = data.data?.entityName || '[ENTITY NAME]';
    const state = data.jurisdiction?.state || '[STATE]';

    const consentText = `I, ${agent.name || '[AGENT NAME]'}, hereby consent to serve as the Registered Agent for ${entityName} in the State of ${state}.`;
    y = this.drawWrappedText(page, consentText, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 2;

    const addressText = `My address for service of process is:\n${agent.address?.street1 || '[ADDRESS]'}\n${agent.address?.city || '[CITY]'}, ${agent.address?.state || '[STATE]'} ${agent.address?.zip || '[ZIP]'}`;
    y = this.drawWrappedText(page, addressText, margin, y, width - 2 * margin, fontSize, this.fonts.regular);
    y -= lineHeight * 2;

    page.drawText('I understand that as Registered Agent, I must:', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight;

    const duties = [
      '1. Maintain a registered office at the address listed above.',
      '2. Be available during normal business hours to accept service of process.',
      '3. Forward all legal documents to the company in a timely manner.',
      '4. Notify the company of any change in my address.'
    ];

    for (const duty of duties) {
      page.drawText(duty, {
        x: margin + 20,
        y: y,
        size: fontSize,
        font: this.fonts.regular
      });
      y -= lineHeight;
    }

    // Signature
    y -= 40;
    page.drawText('_________________________________', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight;
    page.drawText(agent.name || '[AGENT NAME]', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    y -= lineHeight;
    page.drawText('Date: _________________', {
      x: margin,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
  }

  // Helper methods

  drawArticle(page, title, paragraphs, margin, y, fontSize) {
    const lineHeight = fontSize * 1.5;
    
    page.drawText(title, {
      x: margin,
      y: y,
      size: fontSize + 1,
      font: this.fonts.bold
    });
    y -= lineHeight;

    for (const para of paragraphs) {
      page.drawText(para, {
        x: margin,
        y: y,
        size: fontSize,
        font: this.fonts.regular
      });
      y -= lineHeight;
    }
    
    return y - lineHeight;
  }

  drawFormField(page, label, value, x, y, fontSize) {
    const lineHeight = fontSize * 1.5;
    
    page.drawText(`${label} ${value}`, {
      x: x,
      y: y,
      size: fontSize,
      font: this.fonts.regular
    });
    
    return y - lineHeight;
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

  /**
   * Get list of available document templates
   */
  getAvailableTemplates(category = null, filingType = null) {
    let templates = Object.entries(DOCUMENT_TEMPLATES);
    
    if (category) {
      templates = templates.filter(([_, t]) => t.category === category);
    }
    
    if (filingType) {
      templates = templates.filter(([_, t]) => t.filingType === filingType || t.filingType === 'all');
    }
    
    return templates.map(([id, template]) => ({
      id,
      ...template
    }));
  }
}

export const documentGenerator = new DocumentGenerator();
export default documentGenerator;
