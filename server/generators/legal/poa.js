/**
 * Power of Attorney Document PDF Generator
 * Generates legal POA documents based on form data and jurisdiction
 */
import { createLogger } from '../../utils/logger.js';

const logger = createLogger('POAGenerator');

import PdfService from '../../services/pdfService.js';

/**
 * Generate Power of Attorney document HTML/PDF
 * @param {Object} formData - POA form data
 * @param {string} jurisdiction - Jurisdiction code
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generatePOAPDF(formData, jurisdiction = 'common-law') {
  // Validate required fields before generating
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.principal?.firstName && !formData?.principal?.lastName) missingFields.push('principal name');
  if (!formData?.agent?.firstName && !formData?.agent?.lastName) missingFields.push('agent name');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for POA generation: ${missingFields.join(', ')}`);
  }

  logger.info('Generating Power of Attorney document', { jurisdiction });

  const {
    principal = {},
    agent = {},
    successorAgent = {},
    poaType = 'general',
    effectiveDate,
    expirationDate,
    powers = [],
    limitations = '',
    specialInstructions = ''
  } = formData;

  const poaTypeLabels = {
    'general': 'General Power of Attorney',
    'limited': 'Limited Power of Attorney',
    'durable': 'Durable Power of Attorney',
    'springing': 'Springing Power of Attorney',
    'financial': 'Financial Power of Attorney',
    'healthcare': 'Healthcare Power of Attorney'
  };

  // Generate HTML document
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${poaTypeLabels[poaType] || 'Power of Attorney'}</title>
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
    .section {
      margin: 0.25in 0;
    }
    .party-info {
      margin: 0.15in 0;
      padding-left: 0.25in;
      border-left: 3px solid #333;
    }
    .powers-list {
      margin-left: 0.25in;
    }
    .powers-list li {
      margin: 0.1in 0;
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
    .warning-box {
      background: #fff3cd;
      border: 1px solid #ffc107;
      padding: 0.5in;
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
  <h1>${poaTypeLabels[poaType] || 'POWER OF ATTORNEY'}</h1>
  
  <div class="warning-box">
    <strong>IMPORTANT NOTICE:</strong> This is a legal document. By signing this document, you are authorizing another person to act on your behalf. Please read carefully before signing.
  </div>

  <div class="section">
    <h2>PRINCIPAL (Person Granting Power)</h2>
    <div class="party-info">
      <p><strong>Name:</strong> ${principal.name || '_________________________'}</p>
      <p><strong>Address:</strong> ${principal.address || '_________________________'}</p>
      <p><strong>Date of Birth:</strong> ${principal.dateOfBirth || '_________________________'}</p>
      <p><strong>Phone:</strong> ${principal.phone || '_________________________'}</p>
    </div>
  </div>

  <div class="section">
    <h2>AGENT (Attorney-in-Fact)</h2>
    <div class="party-info">
      <p><strong>Name:</strong> ${agent.name || '_________________________'}</p>
      <p><strong>Address:</strong> ${agent.address || '_________________________'}</p>
      <p><strong>Phone:</strong> ${agent.phone || '_________________________'}</p>
      <p><strong>Relationship:</strong> ${agent.relationship || '_________________________'}</p>
    </div>
  </div>

  ${successorAgent.name ? `
  <div class="section">
    <h2>SUCCESSOR AGENT</h2>
    <p>If my primary Agent is unable or unwilling to serve, I appoint the following as Successor Agent:</p>
    <div class="party-info">
      <p><strong>Name:</strong> ${successorAgent.name}</p>
      <p><strong>Address:</strong> ${successorAgent.address || '_________________________'}</p>
      <p><strong>Phone:</strong> ${successorAgent.phone || '_________________________'}</p>
    </div>
  </div>
  ` : ''}

  <div class="section">
    <h2>GRANT OF AUTHORITY</h2>
    <p>I, <strong>${principal.name || '_________________________'}</strong>, hereby appoint the above-named Agent to act on my behalf with respect to the following matters:</p>
    
    ${powers.length > 0 ? `
    <ul class="powers-list">
      ${powers.map(power => `
        <li><span class="checkbox checked"></span>${power}</li>
      `).join('')}
    </ul>
    ` : `
    <ul class="powers-list">
      ${poaType === 'general' || poaType === 'durable' ? `
        <li><span class="checkbox checked"></span>Banking and financial transactions</li>
        <li><span class="checkbox checked"></span>Real estate transactions</li>
        <li><span class="checkbox checked"></span>Investment management</li>
        <li><span class="checkbox checked"></span>Tax matters</li>
        <li><span class="checkbox checked"></span>Insurance matters</li>
        <li><span class="checkbox checked"></span>Claims and litigation</li>
        <li><span class="checkbox checked"></span>Personal and family maintenance</li>
        <li><span class="checkbox checked"></span>Government benefits</li>
        <li><span class="checkbox checked"></span>Business operations</li>
        <li><span class="checkbox checked"></span>Digital assets and online accounts</li>
      ` : poaType === 'financial' ? `
        <li><span class="checkbox checked"></span>Banking and financial transactions</li>
        <li><span class="checkbox checked"></span>Investment management</li>
        <li><span class="checkbox checked"></span>Tax matters</li>
        <li><span class="checkbox checked"></span>Insurance matters</li>
        <li><span class="checkbox checked"></span>Real estate transactions</li>
      ` : poaType === 'healthcare' ? `
        <li><span class="checkbox checked"></span>Making healthcare decisions</li>
        <li><span class="checkbox checked"></span>Access to medical records</li>
        <li><span class="checkbox checked"></span>Hiring and firing medical personnel</li>
        <li><span class="checkbox checked"></span>Consent to or refuse treatment</li>
        <li><span class="checkbox checked"></span>End-of-life decisions</li>
      ` : `
        <li>Powers as specifically described below:</li>
      `}
    </ul>
    `}
  </div>

  <div class="section">
    <h2>EFFECTIVE DATE</h2>
    ${poaType === 'springing' ? `
    <p>This Power of Attorney shall become effective upon the occurrence of the following event or condition: <strong>My incapacity as certified by my attending physician or two licensed physicians.</strong></p>
    ` : `
    <p>This Power of Attorney is effective immediately upon execution and shall remain in effect until ${expirationDate ? `<strong>${expirationDate}</strong>` : 'revoked by me or terminated by operation of law'}.</p>
    `}
    <p>Execution Date: <strong>${effectiveDate || '__________________'}</strong></p>
  </div>

  ${poaType === 'durable' ? `
  <div class="section">
    <h2>DURABILITY PROVISION</h2>
    <p><strong>THIS POWER OF ATTORNEY SHALL NOT BE AFFECTED BY MY SUBSEQUENT DISABILITY OR INCAPACITY.</strong></p>
    <p>This Power of Attorney shall remain in full force and effect even if I become disabled, incapacitated, or incompetent.</p>
  </div>
  ` : ''}

  ${limitations ? `
  <div class="section">
    <h2>LIMITATIONS AND RESTRICTIONS</h2>
    <p>The Agent's authority is subject to the following limitations:</p>
    <p>${limitations}</p>
  </div>
  ` : ''}

  ${specialInstructions ? `
  <div class="section">
    <h2>SPECIAL INSTRUCTIONS</h2>
    <p>${specialInstructions}</p>
  </div>
  ` : ''}

  <div class="section">
    <h2>COMPENSATION AND EXPENSES</h2>
    <p>My Agent ${agent.compensation ? 'shall be entitled to reasonable compensation for services rendered' : 'shall serve without compensation'} but shall be entitled to reimbursement for all reasonable expenses incurred in connection with this Power of Attorney.</p>
  </div>

  <div class="section">
    <h2>THIRD PARTY RELIANCE</h2>
    <p>Third parties may rely upon the authority granted in this Power of Attorney. Any person who relies in good faith upon the representations of my Agent shall not be liable to me, my estate, or my heirs.</p>
  </div>

  <div class="section">
    <h2>REVOCATION</h2>
    <p>I reserve the right to revoke this Power of Attorney at any time by providing written notice to my Agent. This Power of Attorney is automatically revoked upon my death.</p>
  </div>

  <div class="section">
    <h2>GOVERNING LAW</h2>
    <p>This Power of Attorney shall be governed by the laws of <strong>${getJurisdictionName(jurisdiction)}</strong>.</p>
  </div>

  <div class="signature-block">
    <h2>PRINCIPAL'S SIGNATURE</h2>
    <p>I have read this Power of Attorney and understand its contents. I am signing this document voluntarily and with full knowledge of its meaning.</p>
    
    <div class="signature-line">
      <div class="signature-field">
        <p>${principal.name || '_________________________'}</p>
        <p>Principal</p>
      </div>
      <div class="signature-field">
        <p>Date: ______________</p>
      </div>
    </div>
  </div>

  <div class="signature-block">
    <h2>AGENT'S ACCEPTANCE (Optional)</h2>
    <p>I, the undersigned Agent, accept appointment under this Power of Attorney and agree to act in the Principal's best interest and in accordance with the Principal's reasonable expectations and the law.</p>
    
    <div class="signature-line">
      <div class="signature-field">
        <p>${agent.name || '_________________________'}</p>
        <p>Agent</p>
      </div>
      <div class="signature-field">
        <p>Date: ______________</p>
      </div>
    </div>
  </div>

  <div class="witness-section">
    <h2>WITNESSES</h2>
    <p>The Principal signed this Power of Attorney in our presence and we believe the Principal to be of sound mind and under no duress, fraud, or undue influence.</p>
    
    <div class="signature-line">
      <div class="signature-field">
        <p>_________________________</p>
        <p>Witness 1 Signature</p>
        <p>Name: _________________________</p>
        <p>Address: _________________________</p>
      </div>
      <div class="signature-field">
        <p>_________________________</p>
        <p>Witness 2 Signature</p>
        <p>Name: _________________________</p>
        <p>Address: _________________________</p>
      </div>
    </div>
  </div>

  <div class="notary-section">
    <h3>NOTARY ACKNOWLEDGMENT</h3>
    <p>State of ____________________</p>
    <p>County of ____________________</p>
    <p>On this _____ day of _______________, 20___, before me, the undersigned Notary Public, personally appeared <strong>${principal.name || '_________________________'}</strong>, known to me (or proved to me on the basis of satisfactory evidence) to be the person whose name is subscribed to this instrument, and acknowledged that he/she executed it.</p>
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
    <p>This document is a template and should be reviewed by a qualified attorney.</p>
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

export default { generatePOAPDF };

