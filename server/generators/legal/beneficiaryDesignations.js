/**
 * Beneficiary Designations PDF Generator
 * Generates a form for designating beneficiaries for retirement accounts,
 * life insurance, and payable-on-death accounts.
 */
import { createLogger } from '../../utils/logger.js';
import { esc, htmlToPdfDataUrl } from './pdfUtils.js';

const logger = createLogger('BeneficiaryDesignationsGenerator');

/**
 * Generate Beneficiary Designations PDF
 * @param {Object} formData - Beneficiary designations form data
 * @param {string} jurisdiction - Jurisdiction code
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generateBeneficiaryDesignationsPDF(formData, jurisdiction = 'us') {
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.owner?.firstName && !formData?.owner?.lastName) missingFields.push('owner name');
  if (!formData?.accounts?.length) missingFields.push('accounts');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for beneficiary designations: ${missingFields.join(', ')}`);
  }

  logger.info('Generating Beneficiary Designations', { jurisdiction });

  const {
    owner = {},
    accounts = [],
    effectiveDate = '',
    notes = ''
  } = formData;

  const ownerName = esc(`${owner.firstName || ''} ${owner.lastName || ''}`.trim());

  const accountSections = accounts.map((account, i) => {
    const primaryBeneficiaries = (account.primaryBeneficiaries || []).map((b, j) => `
      <tr>
        <td>${j + 1}</td>
        <td>${esc(b.firstName)} ${esc(b.lastName)}</td>
        <td>${esc(b.relationship)}</td>
        <td>${esc(b.dateOfBirth)}</td>
        <td>${b.ssn4 ? 'XXX-XX-' + esc(b.ssn4) : ''}</td>
        <td>${esc(b.percentage, '0')}%</td>
      </tr>
    `).join('');

    const contingentBeneficiaries = (account.contingentBeneficiaries || []).map((b, j) => `
      <tr>
        <td>${j + 1}</td>
        <td>${esc(b.firstName)} ${esc(b.lastName)}</td>
        <td>${esc(b.relationship)}</td>
        <td>${esc(b.dateOfBirth)}</td>
        <td>${b.ssn4 ? 'XXX-XX-' + esc(b.ssn4) : ''}</td>
        <td>${esc(b.percentage, '0')}%</td>
      </tr>
    `).join('');

    return `
    <div class="account-section">
      <h2>ACCOUNT ${i + 1}: ${esc((account.accountType || 'Account').toUpperCase())}</h2>
      <div class="party-info">
        <p><strong>Institution:</strong> ${esc(account.institution, '_________________________')}</p>
        <p><strong>Account Type:</strong> ${esc(account.accountType, '_________________________')}</p>
        <p><strong>Account Number (last 4):</strong> ${account.accountNumber4 ? '****' + esc(account.accountNumber4) : '_________________________'}</p>
        <p><strong>Approximate Value:</strong> ${esc(account.approximateValue, '_________________________')}</p>
      </div>

      <h3>Primary Beneficiaries</h3>
      <p>If I die, I designate the following primary beneficiaries to receive the proceeds of this account:</p>
      <table>
        <thead>
          <tr><th>#</th><th>Name</th><th>Relationship</th><th>DOB</th><th>SSN (last 4)</th><th>Share %</th></tr>
        </thead>
        <tbody>
          ${primaryBeneficiaries || '<tr><td colspan="6"><em>None designated</em></td></tr>'}
        </tbody>
      </table>

      ${(account.contingentBeneficiaries || []).length ? `
      <h3>Contingent Beneficiaries</h3>
      <p>If all primary beneficiaries predecease me, I designate the following contingent beneficiaries:</p>
      <table>
        <thead>
          <tr><th>#</th><th>Name</th><th>Relationship</th><th>DOB</th><th>SSN (last 4)</th><th>Share %</th></tr>
        </thead>
        <tbody>
          ${contingentBeneficiaries}
        </tbody>
      </table>
      ` : ''}

      ${account.perStirpes ? '<p><strong>Distribution Method:</strong> Per Stirpes (shares pass to beneficiary\'s descendants if beneficiary predeceases me)</p>' : ''}
      ${account.specialInstructions ? `<p><strong>Special Instructions:</strong> ${esc(account.specialInstructions)}</p>` : ''}
    </div>
    `;
  }).join('');

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Beneficiary Designations</title>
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
    h2 { font-size: 13pt; margin-top: 0.3in; border-bottom: 1px solid #000; padding-bottom: 5px; }
    h3 { font-size: 12pt; margin-top: 0.2in; }
    .subtitle { text-align: center; font-size: 10pt; color: #333; margin-bottom: 0.3in; }
    .party-info { margin: 0.1in 0; padding-left: 0.25in; }
    .account-section {
      margin: 0.3in 0;
      padding: 0.2in;
      border: 1px solid #ddd;
      background: #fafafa;
    }
    table { width: 100%; border-collapse: collapse; margin: 0.1in 0; font-size: 10pt; }
    th, td { border: 1px solid #999; padding: 5px 8px; text-align: left; }
    th { background: #f0f0f0; font-weight: bold; }
    .important-notice {
      background: #fff3e0;
      border: 2px solid #e65100;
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
  <h1>BENEFICIARY DESIGNATION FORM</h1>
  <p class="subtitle">Comprehensive Beneficiary Designations for Financial Accounts</p>

  <div class="important-notice">
    <strong>IMPORTANT:</strong> This form serves as a record of your beneficiary wishes. You must also complete the official beneficiary designation forms provided by each financial institution. Beneficiary designations on file with institutions supersede provisions in your will or trust. Review and update after marriage, divorce, birth of children, or death of a beneficiary.
  </div>

  <div class="section">
    <h2>ACCOUNT OWNER INFORMATION</h2>
    <div class="party-info">
      <p><strong>Name:</strong> ${ownerName}</p>
      <p><strong>Date of Birth:</strong> ${esc(owner.dateOfBirth, '_________________________')}</p>
      <p><strong>SSN (last 4):</strong> ${owner.ssn4 ? 'XXX-XX-' + esc(owner.ssn4) : '_________________________'}</p>
      <p><strong>Address:</strong> ${esc(owner.address, '_________________________')}</p>
      <p><strong>Phone:</strong> ${esc(owner.phone, '_________________________')}</p>
      <p><strong>Email:</strong> ${esc(owner.email, '_________________________')}</p>
    </div>
  </div>

  ${accountSections}

  ${notes ? `
  <div class="section">
    <h2>ADDITIONAL NOTES</h2>
    <p>${esc(notes)}</p>
  </div>
  ` : ''}

  <div class="section">
    <h2>REVOCATION OF PRIOR DESIGNATIONS</h2>
    <p>This designation supersedes all prior beneficiary designations I have made for the accounts listed above. I understand that I must also update the official beneficiary forms on file with each financial institution.</p>
  </div>

  <div class="signature-block">
    <h2>ATTESTATION</h2>
    <p>I, <strong>${ownerName}</strong>, certify that the beneficiary designations above reflect my current wishes. I understand this document serves as a personal record and that official beneficiary change forms must be filed with each institution.</p>
    <p>Date: <strong>${esc(effectiveDate, '__________________')}</strong></p>
    <div class="signature-line">
      <div class="signature-field">
        <p>${ownerName}</p>
        <p>Account Owner Signature</p>
      </div>
      <div class="signature-field">
        <p>Date: ______________</p>
      </div>
    </div>

    <div class="signature-line" style="margin-top: 0.3in;">
      <div style="width: 45%;">
        <p><strong>Witness 1:</strong></p>
        <p>Signature: _________________________</p>
        <p>Print Name: _________________________</p>
        <p>Date: _____________</p>
      </div>
      <div style="width: 45%;">
        <p><strong>Witness 2:</strong></p>
        <p>Signature: _________________________</p>
        <p>Print Name: _________________________</p>
        <p>Date: _____________</p>
      </div>
    </div>
  </div>

  <footer style="margin-top: 0.75in; font-size: 10pt; color: #666; text-align: center;">
    <p>Generated by HEIR.ES Estate Planning Platform</p>
    <p>Review and update beneficiary designations annually and after major life events.</p>
  </footer>
</body>
</html>
  `;

  return htmlToPdfDataUrl(html, 'BeneficiaryDesignationsGenerator');
}

export default { generateBeneficiaryDesignationsPDF };
