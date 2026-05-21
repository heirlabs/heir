/**
 * Trust Document PDF Generator
 * Generates legal trust documents based on form data and jurisdiction
 */
import { createLogger } from '../../utils/logger.js';

const logger = createLogger('TrustGenerator');

import PdfService from '../../services/pdfService.js';

/**
 * Generate Trust document HTML/PDF
 * @param {Object} formData - Trust form data
 * @param {string} jurisdiction - Jurisdiction code
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generateTrustPDF(formData, jurisdiction = 'common-law') {
  // Validate required fields before generating
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.trustor?.firstName && !formData?.trustor?.lastName) missingFields.push('trustor name');
  if (!formData?.trustee?.firstName && !formData?.trustee?.lastName) missingFields.push('trustee name');
  if (!formData?.beneficiaries?.length) missingFields.push('beneficiaries');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for trust generation: ${missingFields.join(', ')}`);
  }

  logger.info('Generating Trust document', { jurisdiction });

  const {
    trustor = {},
    trustee = {},
    successorTrustee = {},
    beneficiaries = [],
    assets = [],
    trustType = 'revocable',
    effectiveDate,
    distributions = {},
    specialProvisions = ''
  } = formData;

  // Generate HTML document
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${trustType === 'revocable' ? 'Revocable Living Trust' : 'Irrevocable Trust'}</title>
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
    .article {
      margin: 0.25in 0;
    }
    .article-title {
      font-weight: bold;
      font-size: 13pt;
      margin-bottom: 0.1in;
    }
    .section {
      margin-left: 0.25in;
      margin-bottom: 0.15in;
    }
    .party-info {
      margin: 0.15in 0;
      padding-left: 0.25in;
    }
    .beneficiary-item, .asset-item {
      margin: 0.1in 0;
      padding-left: 0.25in;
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
    .notary-section {
      margin-top: 0.5in;
      border: 1px solid #000;
      padding: 0.25in;
    }
    .notary-section h3 {
      margin-top: 0;
    }
    .schedule {
      margin: 0.25in 0;
      padding: 0.25in;
      background: #f9f9f9;
      border: 1px solid #ddd;
    }
    @page {
      size: letter;
      margin: 1in;
    }
  </style>
</head>
<body>
  <h1>${trustType === 'revocable' ? 'REVOCABLE LIVING TRUST AGREEMENT' : 'IRREVOCABLE TRUST AGREEMENT'}</h1>
  
  <p>This Trust Agreement is made and entered into on <strong>${effectiveDate || '__________________'}</strong>, by and between:</p>
  
  <div class="party-info">
    <p><strong>TRUSTOR/GRANTOR:</strong> ${trustor.name || '_________________________'}</p>
    <p>Address: ${trustor.address || '_________________________'}</p>
  </div>

  <div class="party-info">
    <p><strong>TRUSTEE:</strong> ${trustee.name || '_________________________'}</p>
    <p>Address: ${trustee.address || '_________________________'}</p>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE I - CREATION AND NAME OF TRUST</div>
    <div class="section">
      <p>1.1 The Trustor hereby creates and establishes this Trust, to be known as the "<strong>${trustor.name ? trustor.name.split(' ').pop() : '_____________'} Family Trust</strong>", effective as of the date first written above.</p>
      <p>1.2 This Trust is ${trustType === 'revocable' ? 'revocable' : 'irrevocable'} and shall be governed by the laws of the jurisdiction selected below.</p>
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE II - TRUST PROPERTY</div>
    <div class="section">
      <p>2.1 The Trustor hereby transfers, assigns, and conveys to the Trustee the property described in Schedule A attached hereto, to be held, managed, and distributed in accordance with the terms of this Agreement.</p>
      <p>2.2 The Trustee shall hold, administer, and distribute the Trust property and any additions thereto for the benefit of the beneficiaries named herein.</p>
      ${assets.length > 0 ? `
      <div class="schedule">
        <h3>Schedule A - Trust Assets</h3>
        ${assets.map((asset, i) => `
          <div class="asset-item">
            ${i + 1}. <strong>${asset.description || 'Asset'}</strong>
            ${asset.value ? ` - Estimated Value: ${asset.value}` : ''}
            ${asset.type ? ` (${asset.type})` : ''}
          </div>
        `).join('')}
      </div>
      ` : ''}
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE III - BENEFICIARIES</div>
    <div class="section">
      ${beneficiaries.length > 0 ? beneficiaries.map((ben, i) => `
        <div class="beneficiary-item">
          <p><strong>3.${i + 1}</strong> <strong>${ben.name || 'Beneficiary ' + (i + 1)}</strong></p>
          <p>Relationship: ${ben.relationship || 'Not specified'}</p>
          <p>Share: ${ben.share || ben.percentage ? ben.percentage + '%' : 'As specified below'}</p>
          ${ben.conditions ? `<p>Conditions: ${ben.conditions}</p>` : ''}
        </div>
      `).join('') : `
        <p>Primary Beneficiaries: _________________________</p>
        <p>Contingent Beneficiaries: _________________________</p>
      `}
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE IV - DISTRIBUTIONS</div>
    <div class="section">
      <p>4.1 <strong>During Trustor's Lifetime:</strong> ${distributions.duringLifetime || 'The Trustee shall distribute to the Trustor such amounts of principal and income as the Trustor shall request from time to time.'}</p>
      <p>4.2 <strong>Upon Trustor's Death:</strong> ${distributions.uponDeath || 'Upon the death of the Trustor, the Trustee shall distribute the remaining Trust property to the beneficiaries as specified in Article III.'}</p>
      ${distributions.discretionary ? `<p>4.3 <strong>Discretionary Distributions:</strong> ${distributions.discretionary}</p>` : ''}
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE V - POWERS OF TRUSTEE</div>
    <div class="section">
      <p>The Trustee shall have the following powers in addition to any powers granted by law:</p>
      <ul>
        <li>To invest and reinvest Trust funds in any property or investment</li>
        <li>To sell, exchange, or lease any Trust property</li>
        <li>To borrow money and mortgage Trust property</li>
        <li>To employ agents, attorneys, and accountants</li>
        <li>To make distributions in cash or in kind</li>
        <li>To hold property in the Trustee's name or in nominee form</li>
        <li>To continue any business interest received as part of the Trust</li>
      </ul>
    </div>
  </div>

  <div class="article">
    <div class="article-title">ARTICLE VI - SUCCESSOR TRUSTEE</div>
    <div class="section">
      <p>6.1 If the initial Trustee ceases to serve for any reason, the following shall serve as Successor Trustee:</p>
      <div class="party-info">
        <p><strong>Successor Trustee:</strong> ${successorTrustee.name || '_________________________'}</p>
        <p>Address: ${successorTrustee.address || '_________________________'}</p>
      </div>
      <p>6.2 The Successor Trustee shall have all powers and duties granted to the original Trustee.</p>
    </div>
  </div>

  ${trustType === 'revocable' ? `
  <div class="article">
    <div class="article-title">ARTICLE VII - REVOCATION AND AMENDMENT</div>
    <div class="section">
      <p>7.1 The Trustor reserves the right to revoke this Trust in whole or in part at any time during the Trustor's lifetime by written instrument delivered to the Trustee.</p>
      <p>7.2 The Trustor reserves the right to amend this Trust at any time during the Trustor's lifetime by written instrument delivered to the Trustee.</p>
      <p>7.3 Upon the death of the Trustor, this Trust shall become irrevocable.</p>
    </div>
  </div>
  ` : `
  <div class="article">
    <div class="article-title">ARTICLE VII - IRREVOCABILITY</div>
    <div class="section">
      <p>7.1 This Trust is irrevocable. The Trustor hereby relinquishes all right to alter, amend, revoke, or terminate any trust provision or any interest in the Trust.</p>
      <p>7.2 The Trustor has no right to any return of the Trust property or income therefrom.</p>
    </div>
  </div>
  `}

  <div class="article">
    <div class="article-title">ARTICLE VIII - SPENDTHRIFT PROVISION</div>
    <div class="section">
      <p>No beneficiary shall have the power to anticipate, assign, or encumber any interest in the Trust, nor shall any interest be subject to claims of creditors or other persons.</p>
    </div>
  </div>

  ${specialProvisions ? `
  <div class="article">
    <div class="article-title">ARTICLE IX - SPECIAL PROVISIONS</div>
    <div class="section">
      <p>${specialProvisions}</p>
    </div>
  </div>
  ` : ''}

  <div class="article">
    <div class="article-title">ARTICLE ${specialProvisions ? 'X' : 'IX'} - GOVERNING LAW</div>
    <div class="section">
      <p>This Trust shall be governed by and construed in accordance with the laws of <strong>${getJurisdictionName(jurisdiction)}</strong>.</p>
    </div>
  </div>

  <div class="signature-block">
    <h2>SIGNATURES</h2>
    
    <p>IN WITNESS WHEREOF, the Trustor and Trustee have executed this Trust Agreement as of the date first written above.</p>
    
    <div class="signature-line">
      <div class="signature-field">
        <p>${trustor.name || '_________________________'}</p>
        <p>Trustor</p>
      </div>
      <div class="signature-field">
        <p>Date: ______________</p>
      </div>
    </div>

    <div class="signature-line">
      <div class="signature-field">
        <p>${trustee.name || '_________________________'}</p>
        <p>Trustee</p>
      </div>
      <div class="signature-field">
        <p>Date: ______________</p>
      </div>
    </div>
  </div>

  <div class="notary-section">
    <h3>NOTARY ACKNOWLEDGMENT</h3>
    <p>State of ____________________</p>
    <p>County of ____________________</p>
    <p>On this _____ day of _______________, 20___, before me, the undersigned Notary Public, personally appeared _____________________________, proved to me on the basis of satisfactory evidence to be the person(s) whose name(s) is/are subscribed to the within instrument and acknowledged to me that he/she/they executed the same in his/her/their authorized capacity(ies), and that by his/her/their signature(s) on the instrument the person(s), or the entity upon behalf of which the person(s) acted, executed the instrument.</p>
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
    // Fallback only if strict PDF generation fails (e.g. no chrome)
    // ensuring the user still gets *something* usable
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

export default { generateTrustPDF };

