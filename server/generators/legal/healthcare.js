/**
 * Healthcare Directive Document PDF Generator
 * Generates Advance Healthcare Directive / Living Will documents
 */
import { createLogger } from '../../utils/logger.js';

const logger = createLogger('HealthcareGenerator');

import PdfService from '../../services/pdfService.js';

/**
 * Generate Healthcare Directive document HTML/PDF
 * @param {Object} formData - Healthcare directive form data
 * @param {string} jurisdiction - Jurisdiction code
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generateHealthcarePDF(formData, jurisdiction = 'common-law') {
  // Validate required fields before generating
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.declarant?.firstName && !formData?.declarant?.lastName) missingFields.push('declarant name');
  if (!formData?.healthcareAgent?.firstName && !formData?.healthcareAgent?.lastName) missingFields.push('healthcare agent name');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for healthcare directive generation: ${missingFields.join(', ')}`);
  }

  logger.info('Generating Healthcare Directive document', { jurisdiction });

  const {
    declarant = {},
    healthcareAgent = {},
    alternateAgent = {},
    physician = {},
    lifeSustainingTreatment = {},
    painManagement = {},
    organDonation = {},
    specificInstructions = '',
    religiousBeliefs = '',
    effectiveDate
  } = formData;

  // Generate HTML document
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Advance Healthcare Directive</title>
  <style>
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 12pt;
      line-height: 1.6;
      max-width: 8.5in;
      margin: 0 auto;
      padding: 1in;
      color: #000;
    }
    h1 {
      text-align: center;
      font-size: 18pt;
      text-transform: uppercase;
      margin-bottom: 0.5in;
    }
    h2 {
      font-size: 14pt;
      margin-top: 0.3in;
      border-bottom: 1px solid #000;
      padding-bottom: 5px;
    }
    .part {
      margin: 0.3in 0;
      padding: 0.25in;
      background: #f9f9f9;
      border-left: 4px solid #333;
    }
    .part-title {
      font-weight: bold;
      font-size: 13pt;
      margin-bottom: 0.15in;
    }
    .section {
      margin: 0.2in 0;
    }
    .party-info {
      margin: 0.15in 0;
      padding-left: 0.25in;
    }
    .checkbox {
      display: inline-block;
      width: 15px;
      height: 15px;
      border: 1px solid #000;
      margin-right: 8px;
      vertical-align: middle;
    }
    .checkbox.checked::after {
      content: "✓";
      font-size: 14px;
      position: relative;
      left: 2px;
      top: -2px;
    }
    .important-notice {
      background: #ffe6e6;
      border: 2px solid #ff0000;
      padding: 0.25in;
      margin: 0.25in 0;
    }
    .signature-block {
      margin-top: 0.75in;
      page-break-inside: avoid;
    }
    .signature-line {
      margin-top: 0.5in;
      display: flex;
      justify-content: space-between;
    }
    .signature-field {
      border-top: 1px solid #000;
      width: 3in;
      text-align: center;
      padding-top: 5px;
    }
    .witness-section {
      margin-top: 0.5in;
      border-top: 1px solid #000;
      padding-top: 0.25in;
    }
    .notary-section {
      margin-top: 0.5in;
      border: 1px solid #000;
      padding: 0.25in;
    }
    @page {
      size: letter;
      margin: 1in;
    }
  </style>
</head>
<body>
  <h1>ADVANCE HEALTHCARE DIRECTIVE</h1>
  <h2 style="text-align: center; border: none; font-size: 14pt;">(Living Will and Healthcare Power of Attorney)</h2>
  
  <div class="important-notice">
    <strong>⚠️ IMPORTANT NOTICE TO PERSON EXECUTING THIS DOCUMENT:</strong>
    <p>This is an important legal document. Before executing this document, you should understand the following:</p>
    <ul>
      <li>This document allows you to make decisions in advance about healthcare matters</li>
      <li>You can appoint a healthcare agent to make decisions for you</li>
      <li>You can state your wishes about life-sustaining treatment</li>
      <li>This document can be revoked at any time</li>
    </ul>
  </div>

  <div class="section">
    <h2>DECLARANT INFORMATION</h2>
    <div class="party-info">
      <p><strong>Name:</strong> ${declarant.name || '_________________________'}</p>
      <p><strong>Date of Birth:</strong> ${declarant.dateOfBirth || '_________________________'}</p>
      <p><strong>Address:</strong> ${declarant.address || '_________________________'}</p>
    </div>
  </div>

  <div class="part">
    <div class="part-title">PART I - HEALTHCARE POWER OF ATTORNEY</div>
    
    <p>I hereby designate the following person as my healthcare agent to make healthcare decisions on my behalf if I become unable to make decisions for myself:</p>
    
    <div class="party-info">
      <p><strong>Primary Healthcare Agent:</strong></p>
      <p>Name: ${healthcareAgent.name || '_________________________'}</p>
      <p>Address: ${healthcareAgent.address || '_________________________'}</p>
      <p>Phone: ${healthcareAgent.phone || '_________________________'}</p>
      <p>Relationship: ${healthcareAgent.relationship || '_________________________'}</p>
    </div>

    ${alternateAgent.name ? `
    <div class="party-info">
      <p><strong>Alternate Healthcare Agent:</strong></p>
      <p>If my primary agent is unable or unwilling to serve, I designate:</p>
      <p>Name: ${alternateAgent.name}</p>
      <p>Address: ${alternateAgent.address || '_________________________'}</p>
      <p>Phone: ${alternateAgent.phone || '_________________________'}</p>
    </div>
    ` : ''}

    <p><strong>Agent Authority:</strong> My healthcare agent has authority to:</p>
    <ul>
      <li>Consent to or refuse any medical treatment, including life-sustaining treatment</li>
      <li>Access my medical records and information</li>
      <li>Hire and fire healthcare providers</li>
      <li>Make decisions about my care facilities</li>
      <li>Make anatomical gift decisions</li>
      <li>Take any necessary actions to carry out my wishes</li>
    </ul>
  </div>

  <div class="part">
    <div class="part-title">PART II - INSTRUCTIONS FOR HEALTHCARE (LIVING WILL)</div>
    
    <h3>A. Life-Sustaining Treatment</h3>
    <p>If I am in any of the following conditions, I direct my healthcare providers and agent to follow these instructions regarding life-sustaining treatment:</p>
    
    <div class="section">
      <p><strong>1. Terminal Condition:</strong> If I have an incurable condition that will result in death within a relatively short time:</p>
      <p><span class="checkbox ${lifeSustainingTreatment.terminal === 'provide' ? 'checked' : ''}"></span> Provide all life-sustaining treatment</p>
      <p><span class="checkbox ${lifeSustainingTreatment.terminal === 'withhold' ? 'checked' : ''}"></span> Withhold life-sustaining treatment</p>
      <p><span class="checkbox ${lifeSustainingTreatment.terminal === 'trial' ? 'checked' : ''}"></span> Trial period of treatment, then reassess</p>
      <p><span class="checkbox ${!lifeSustainingTreatment.terminal ? 'checked' : ''}"></span> I want my agent to decide</p>
    </div>

    <div class="section">
      <p><strong>2. Permanent Unconsciousness:</strong> If I am in a persistent vegetative state or permanent coma:</p>
      <p><span class="checkbox ${lifeSustainingTreatment.unconscious === 'provide' ? 'checked' : ''}"></span> Provide all life-sustaining treatment</p>
      <p><span class="checkbox ${lifeSustainingTreatment.unconscious === 'withhold' ? 'checked' : ''}"></span> Withhold life-sustaining treatment</p>
      <p><span class="checkbox ${!lifeSustainingTreatment.unconscious ? 'checked' : ''}"></span> I want my agent to decide</p>
    </div>

    <div class="section">
      <p><strong>3. Advanced Dementia:</strong> If I have advanced dementia and cannot recognize family:</p>
      <p><span class="checkbox ${lifeSustainingTreatment.dementia === 'provide' ? 'checked' : ''}"></span> Provide all life-sustaining treatment</p>
      <p><span class="checkbox ${lifeSustainingTreatment.dementia === 'withhold' ? 'checked' : ''}"></span> Withhold life-sustaining treatment</p>
      <p><span class="checkbox ${lifeSustainingTreatment.dementia === 'comfort' ? 'checked' : ''}"></span> Comfort care only</p>
      <p><span class="checkbox ${!lifeSustainingTreatment.dementia ? 'checked' : ''}"></span> I want my agent to decide</p>
    </div>

    <h3>B. Specific Treatments</h3>
    <div class="section">
      <p><strong>Artificial Nutrition and Hydration (Tube Feeding):</strong></p>
      <p><span class="checkbox ${lifeSustainingTreatment.artificialNutrition === 'yes' ? 'checked' : ''}"></span> I want artificial nutrition/hydration</p>
      <p><span class="checkbox ${lifeSustainingTreatment.artificialNutrition === 'no' ? 'checked' : ''}"></span> I do NOT want artificial nutrition/hydration</p>
      <p><span class="checkbox ${lifeSustainingTreatment.artificialNutrition === 'trial' ? 'checked' : ''}"></span> Trial period, then reassess</p>
    </div>

    <div class="section">
      <p><strong>Cardiopulmonary Resuscitation (CPR):</strong></p>
      <p><span class="checkbox ${lifeSustainingTreatment.cpr === 'yes' ? 'checked' : ''}"></span> I want CPR attempted</p>
      <p><span class="checkbox ${lifeSustainingTreatment.cpr === 'no' ? 'checked' : ''}"></span> I do NOT want CPR (DNR)</p>
    </div>

    <div class="section">
      <p><strong>Mechanical Ventilation (Breathing Machine):</strong></p>
      <p><span class="checkbox ${lifeSustainingTreatment.ventilator === 'yes' ? 'checked' : ''}"></span> I want mechanical ventilation</p>
      <p><span class="checkbox ${lifeSustainingTreatment.ventilator === 'no' ? 'checked' : ''}"></span> I do NOT want mechanical ventilation</p>
      <p><span class="checkbox ${lifeSustainingTreatment.ventilator === 'trial' ? 'checked' : ''}"></span> Trial period, then reassess</p>
    </div>
  </div>

  <div class="part">
    <div class="part-title">PART III - PAIN MANAGEMENT</div>
    <p><span class="checkbox ${painManagement.comfort === true ? 'checked' : ''}"></span> I want to receive adequate pain medication to keep me comfortable, even if it may hasten my death.</p>
    <p><span class="checkbox ${painManagement.maxRelief === true ? 'checked' : ''}"></span> I want maximum pain relief, even if it causes sedation.</p>
    <p>${painManagement.specificRequests || ''}</p>
  </div>

  <div class="part">
    <div class="part-title">PART IV - ORGAN AND TISSUE DONATION</div>
    <p><span class="checkbox ${organDonation.donate === 'all' ? 'checked' : ''}"></span> I wish to donate any organs and tissues that can be used</p>
    <p><span class="checkbox ${organDonation.donate === 'specific' ? 'checked' : ''}"></span> I wish to donate only: ${organDonation.specificOrgans || '_________________________'}</p>
    <p><span class="checkbox ${organDonation.donate === 'none' ? 'checked' : ''}"></span> I do NOT wish to donate any organs or tissues</p>
    <p><span class="checkbox ${organDonation.donate === 'research' ? 'checked' : ''}"></span> I wish to donate my body for medical research/education</p>
  </div>

  ${specificInstructions ? `
  <div class="part">
    <div class="part-title">PART V - ADDITIONAL INSTRUCTIONS</div>
    <p>${specificInstructions}</p>
  </div>
  ` : ''}

  ${religiousBeliefs ? `
  <div class="part">
    <div class="part-title">PART VI - RELIGIOUS/SPIRITUAL CONSIDERATIONS</div>
    <p>${religiousBeliefs}</p>
  </div>
  ` : ''}

  ${physician.name ? `
  <div class="section">
    <h2>PHYSICIAN INFORMATION</h2>
    <div class="party-info">
      <p><strong>Primary Physician:</strong> ${physician.name}</p>
      <p><strong>Phone:</strong> ${physician.phone || '_________________________'}</p>
      <p><strong>Address:</strong> ${physician.address || '_________________________'}</p>
    </div>
  </div>
  ` : ''}

  <div class="section">
    <h2>GOVERNING LAW</h2>
    <p>This Advance Healthcare Directive shall be governed by the laws of <strong>${getJurisdictionName(jurisdiction)}</strong>.</p>
  </div>

  <div class="signature-block">
    <h2>DECLARANT'S SIGNATURE</h2>
    <p>I, <strong>${declarant.name || '_________________________'}</strong>, being of sound mind, willfully and voluntarily make this Advance Healthcare Directive to be followed if I become incapacitated.</p>
    <p>Date of Execution: <strong>${effectiveDate || '__________________'}</strong></p>
    
    <div class="signature-line">
      <div class="signature-field">
        <p>${declarant.name || '_________________________'}</p>
        <p>Declarant</p>
      </div>
      <div class="signature-field">
        <p>Date: ______________</p>
      </div>
    </div>
  </div>

  <div class="witness-section">
    <h2>WITNESS STATEMENT</h2>
    <p>We declare that the person who signed this document, or asked another to sign on his/her behalf, did so in our presence, that he/she appears to be of sound mind and under no duress, fraud, or undue influence, and that we are not:</p>
    <ul>
      <li>Related to the declarant by blood, marriage, or adoption</li>
      <li>The attending physician or an employee of the attending physician</li>
      <li>A patient or employee of the healthcare facility where the declarant is a patient</li>
      <li>Named as healthcare agent or alternate agent in this document</li>
      <li>Entitled to any portion of the declarant's estate</li>
    </ul>
    
    <div class="signature-line">
      <div style="width: 45%;">
        <p><strong>Witness 1:</strong></p>
        <p>Signature: _________________________</p>
        <p>Print Name: _________________________</p>
        <p>Address: _________________________</p>
        <p>Date: _____________</p>
      </div>
      <div style="width: 45%;">
        <p><strong>Witness 2:</strong></p>
        <p>Signature: _________________________</p>
        <p>Print Name: _________________________</p>
        <p>Address: _________________________</p>
        <p>Date: _____________</p>
      </div>
    </div>
  </div>

  <div class="notary-section">
    <h3>NOTARY ACKNOWLEDGMENT (If Required by State Law)</h3>
    <p>State of ____________________</p>
    <p>County of ____________________</p>
    <p>On this _____ day of _______________, 20___, before me, the undersigned Notary Public, personally appeared <strong>${declarant.name || '_________________________'}</strong>, known to me (or proved to me on the basis of satisfactory evidence) to be the person whose name is subscribed to this instrument, and acknowledged that he/she executed it.</p>
    <br>
    <p>WITNESS my hand and official seal.</p>
    <br><br>
    <div class="signature-field" style="width: 200px;">
      <p>Notary Public</p>
    </div>
    <p>My Commission Expires: _______________</p>
  </div>

  <footer style="margin-top: 1in; font-size: 10pt; color: #666; text-align: center;">
    <p>Generated by HEIR.ES Estate Planning Platform</p>
    <p>This document is a template and should be reviewed by a qualified attorney and healthcare provider.</p>
  </footer>
</body>
</html>
  `;

  // Convert HTML to PDF
  try {
    const pdfBuffer = await PdfService.htmlToPdf(html);
    const base64Pdf = pdfBuffer.toString('base64');
    return `data:application/pdf;base64,${base64Pdf}`;
  } catch (error) {
    logger.error('Failed to generate PDF, falling back to HTML', { error: error.message });
    const base64Html = Buffer.from(html).toString('base64');
    return `data:text/html;base64,${base64Html}`;
  }
}

/**
 * Get human-readable jurisdiction name
 */
function getJurisdictionName(code) {
  const jurisdictions = {
    'common-law': 'Common Law Jurisdiction',
    'civil-law': 'Civil Law Jurisdiction',
    'islamic': 'Islamic Law (Sharia)',
    'US-CA': 'California, United States',
    'US-NY': 'New York, United States',
    'US-TX': 'Texas, United States',
    'US-FL': 'Florida, United States',
    'UK': 'United Kingdom',
    'AU': 'Australia',
    'CA': 'Canada'
  };
  return jurisdictions[code] || code;
}

export default { generateHealthcarePDF };

