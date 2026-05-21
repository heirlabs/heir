/**
 * Payable-on-Death / Transfer-on-Death Designations PDF Generator
 * Generates POD/TOD designation forms for bank and investment accounts.
 */
import { createLogger } from '../../utils/logger.js';
import { esc, htmlToPdfDataUrl } from './pdfUtils.js';

const logger = createLogger('PODTODGenerator');

/**
 * Generate POD/TOD Designations PDF
 * @param {Object} formData - POD/TOD form data
 * @param {string} jurisdiction - Jurisdiction code
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generatePODTODPDF(formData, jurisdiction = 'us') {
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.owner?.firstName && !formData?.owner?.lastName) missingFields.push('owner name');
  if (!formData?.designations?.length) missingFields.push('designations');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for POD/TOD generation: ${missingFields.join(', ')}`);
  }

  logger.info('Generating POD/TOD Designations', { jurisdiction });

  const {
    owner = {},
    designations = [],
    effectiveDate = '',
    notes = ''
  } = formData;

  const ownerName = esc(`${owner.firstName || ''} ${owner.lastName || ''}`.trim());

  const designationSections = designations.map((d, i) => {
    const beneficiaries = (d.beneficiaries || []).map((b, j) => `
      <tr>
        <td>${j + 1}</td>
        <td>${esc(b.firstName)} ${esc(b.lastName)}</td>
        <td>${esc(b.relationship)}</td>
        <td>${esc(b.dateOfBirth)}</td>
        <td>${b.ssn4 ? 'XXX-XX-' + esc(b.ssn4) : ''}</td>
        <td>${esc(b.percentage, '0')}%</td>
      </tr>
    `).join('');

    const designationType = d.type === 'pod' ? 'Payable-on-Death (POD)' : 'Transfer-on-Death (TOD)';

    return `
    <div class="designation-section">
      <h2>DESIGNATION ${i + 1}: ${designationType}</h2>
      <div class="party-info">
        <p><strong>Designation Type:</strong> ${designationType}</p>
        <p><strong>Financial Institution:</strong> ${esc(d.institution, '_________________________')}</p>
        <p><strong>Account Type:</strong> ${esc(d.accountType, '_________________________')}</p>
        <p><strong>Account Number (last 4):</strong> ${d.accountNumber4 ? '****' + esc(d.accountNumber4) : '_________________________'}</p>
        <p><strong>Current Value (approx.):</strong> ${esc(d.approximateValue, '_________________________')}</p>
        ${d.type === 'tod' ? `<p><strong>Security/Asset Description:</strong> ${esc(d.securityDescription, '_________________________')}</p>` : ''}
      </div>

      <h3>Designated Beneficiaries</h3>
      <p>Upon my death, I designate the following persons to receive the balance/assets in this account:</p>
      <table>
        <thead>
          <tr><th>#</th><th>Name</th><th>Relationship</th><th>DOB</th><th>SSN (last 4)</th><th>Share %</th></tr>
        </thead>
        <tbody>
          ${beneficiaries || '<tr><td colspan="6"><em>None designated</em></td></tr>'}
        </tbody>
      </table>

      <p><strong>Distribution:</strong> ${d.perStirpes ? 'Per Stirpes' : 'Per Capita'} &mdash; ${d.perStirpes ? 'If a beneficiary predeceases me, their share passes to their descendants.' : 'If a beneficiary predeceases me, their share is divided equally among surviving beneficiaries.'}</p>
      ${d.specialInstructions ? `<p><strong>Special Instructions:</strong> ${esc(d.specialInstructions)}</p>` : ''}
    </div>
    `;
  }).join('');

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Payable/Transfer-on-Death Designations</title>
  <style>
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 11pt;
      line-height: 1.5;
      max-width: 8.5in;
      margin: 0 auto;
      padding: 1in;
      color: #000;
    }
    h1 { text-align: center; font-size: 16pt; text-transform: uppercase; margin-bottom: 0.2in; }
    h2 { font-size: 13pt; margin-top: 0.25in; border-bottom: 1px solid #000; padding-bottom: 5px; }
    h3 { font-size: 12pt; margin-top: 0.15in; }
    .subtitle { text-align: center; font-size: 10pt; color: #333; margin-bottom: 0.3in; }
    .party-info { margin: 0.1in 0; padding-left: 0.25in; }
    .designation-section {
      margin: 0.25in 0;
      padding: 0.2in;
      border: 1px solid #ddd;
      background: #fafafa;
    }
    table { width: 100%; border-collapse: collapse; margin: 0.1in 0; font-size: 10pt; }
    th, td { border: 1px solid #999; padding: 5px 8px; text-align: left; }
    th { background: #f0f0f0; font-weight: bold; }
    .important-notice {
      background: #e3f2fd;
      border: 2px solid #1565c0;
      padding: 0.2in;
      margin: 0.2in 0;
      font-size: 10pt;
    }
    .signature-block { margin-top: 0.5in; page-break-inside: avoid; }
    .signature-line { margin-top: 0.4in; display: flex; justify-content: space-between; }
    .signature-field { border-top: 1px solid #000; width: 3in; text-align: center; padding-top: 5px; }
    @page { size: letter; margin: 1in; }
  </style>
</head>
<body>
  <h1>PAYABLE-ON-DEATH / TRANSFER-ON-DEATH DESIGNATIONS</h1>
  <p class="subtitle">Non-Probate Asset Transfer Designations</p>

  <div class="important-notice">
    <strong>IMPORTANT:</strong> POD and TOD designations allow assets to transfer directly to named beneficiaries at death, bypassing probate. These designations supersede your will or trust for the specified accounts. You must submit the official institution forms to make these designations legally effective. This document serves as your comprehensive record.
  </div>

  <div class="section">
    <h2>ACCOUNT OWNER</h2>
    <div class="party-info">
      <p><strong>Name:</strong> ${ownerName}</p>
      <p><strong>Date of Birth:</strong> ${esc(owner.dateOfBirth, '_________________________')}</p>
      <p><strong>SSN (last 4):</strong> ${owner.ssn4 ? 'XXX-XX-' + esc(owner.ssn4) : '_________________________'}</p>
      <p><strong>Address:</strong> ${esc(owner.address, '_________________________')}</p>
    </div>
  </div>

  ${designationSections}

  ${notes ? `
  <div class="section">
    <h2>ADDITIONAL NOTES</h2>
    <p>${esc(notes)}</p>
  </div>
  ` : ''}

  <div class="section">
    <h2>LEGAL NOTICE</h2>
    <ul>
      <li>POD/TOD designations are governed by state law and may not be available for all account types in all states.</li>
      <li>Community property and marital rights may affect the validity of POD/TOD designations.</li>
      <li>Creditor claims may still attach to POD/TOD accounts in some jurisdictions.</li>
      <li>This document is a record of intent and does not replace official institution forms.</li>
    </ul>
  </div>

  <div class="signature-block">
    <h2>ATTESTATION</h2>
    <p>I, <strong>${ownerName}</strong>, declare that the designations above represent my current intentions for the non-probate transfer of these assets.</p>
    <p>Date: <strong>${esc(effectiveDate, '__________________')}</strong></p>
    <div class="signature-line">
      <div class="signature-field">
        <p>${ownerName}</p>
        <p>Owner Signature</p>
      </div>
      <div class="signature-field">
        <p>Date: ______________</p>
      </div>
    </div>
  </div>

  <footer style="margin-top: 0.75in; font-size: 10pt; color: #666; text-align: center;">
    <p>Generated by HEIR.ES Estate Planning Platform</p>
    <p>Consult a financial advisor or attorney for guidance on POD/TOD designations in your state.</p>
  </footer>
</body>
</html>
  `;

  return htmlToPdfDataUrl(html, 'PODTODGenerator');
}

export default { generatePODTODPDF };
