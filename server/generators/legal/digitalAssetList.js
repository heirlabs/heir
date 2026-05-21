/**
 * Digital Asset List PDF Generator
 * Generates an inventory of digital accounts, passwords, and online assets
 */
import { createLogger } from '../../utils/logger.js';
import { esc, htmlToPdfDataUrl } from './pdfUtils.js';

const logger = createLogger('DigitalAssetListGenerator');

/**
 * Generate Digital Asset List PDF
 * @param {Object} formData - Digital asset list form data
 * @param {string} jurisdiction - Jurisdiction code
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generateDigitalAssetListPDF(formData, jurisdiction = 'us') {
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.owner?.firstName && !formData?.owner?.lastName) missingFields.push('owner name');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for digital asset list generation: ${missingFields.join(', ')}`);
  }

  logger.info('Generating Digital Asset List', { jurisdiction });

  const {
    owner = {},
    digitalExecutor = {},
    cryptoAssets = [],
    financialAccounts = [],
    socialMedia = [],
    emailAccounts = [],
    cloudStorage = [],
    subscriptions = [],
    domains = [],
    otherAccounts = [],
    accessInstructions = '',
    passwordManager = {},
    effectiveDate = ''
  } = formData;

  const ownerName = esc(`${owner.firstName || ''} ${owner.lastName || ''}`.trim());

  function renderAssetTable(assets, columns) {
    if (!assets.length) return '<p><em>None listed</em></p>';
    const headerCells = columns.map(c => `<th>${esc(c.label)}</th>`).join('');
    const rows = assets.map(a => {
      const cells = columns.map(c => `<td>${esc(a[c.key])}</td>`).join('');
      return `<tr>${cells}</tr>`;
    }).join('');
    return `<table><thead><tr>${headerCells}</tr></thead><tbody>${rows}</tbody></table>`;
  }

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Digital Asset Inventory</title>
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
    .subtitle { text-align: center; font-size: 10pt; color: #333; margin-bottom: 0.3in; }
    .party-info { margin: 0.15in 0; padding-left: 0.25in; }
    .important-notice {
      background: #e8f5e9;
      border: 2px solid #2e7d32;
      padding: 0.2in;
      margin: 0.2in 0;
      font-size: 10pt;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 0.15in 0;
      font-size: 10pt;
    }
    th, td {
      border: 1px solid #999;
      padding: 6px 8px;
      text-align: left;
    }
    th { background: #f5f5f5; font-weight: bold; }
    .signature-block { margin-top: 0.5in; page-break-inside: avoid; }
    .signature-line { margin-top: 0.4in; display: flex; justify-content: space-between; }
    .signature-field { border-top: 1px solid #000; width: 3in; text-align: center; padding-top: 5px; }
    @page { size: letter; margin: 1in; }
  </style>
</head>
<body>
  <h1>DIGITAL ASSET INVENTORY</h1>
  <p class="subtitle">Comprehensive Record of Digital Accounts, Assets, and Access Information</p>

  <div class="important-notice">
    <strong>CONFIDENTIAL:</strong> This document contains sensitive information including account details and access credentials. Store this document securely. Consider encrypting this document and providing access instructions only to your designated digital executor or trusted representative.
  </div>

  <div class="section">
    <h2>OWNER INFORMATION</h2>
    <div class="party-info">
      <p><strong>Name:</strong> ${ownerName}</p>
      <p><strong>Date of Birth:</strong> ${esc(owner.dateOfBirth, '_________________________')}</p>
      <p><strong>Email:</strong> ${esc(owner.email, '_________________________')}</p>
    </div>
  </div>

  ${digitalExecutor.firstName || digitalExecutor.lastName ? `
  <div class="section">
    <h2>DESIGNATED DIGITAL EXECUTOR</h2>
    <div class="party-info">
      <p><strong>Name:</strong> ${esc(digitalExecutor.firstName)} ${esc(digitalExecutor.lastName)}</p>
      <p><strong>Email:</strong> ${esc(digitalExecutor.email, '_________________________')}</p>
      <p><strong>Phone:</strong> ${esc(digitalExecutor.phone, '_________________________')}</p>
      <p><strong>Relationship:</strong> ${esc(digitalExecutor.relationship, '_________________________')}</p>
    </div>
  </div>
  ` : ''}

  ${passwordManager.name ? `
  <div class="section">
    <h2>PASSWORD MANAGER</h2>
    <div class="party-info">
      <p><strong>Service:</strong> ${esc(passwordManager.name)}</p>
      <p><strong>Master Password Location:</strong> ${esc(passwordManager.masterPasswordLocation, 'Not specified')}</p>
      <p><strong>Recovery Method:</strong> ${esc(passwordManager.recoveryMethod, 'Not specified')}</p>
    </div>
  </div>
  ` : ''}

  <div class="section">
    <h2>CRYPTOCURRENCY & BLOCKCHAIN ASSETS</h2>
    ${renderAssetTable(cryptoAssets, [
      { key: 'platform', label: 'Platform/Wallet' },
      { key: 'assetType', label: 'Asset Type' },
      { key: 'approximateValue', label: 'Approx. Value' },
      { key: 'accessMethod', label: 'Access Method' },
      { key: 'notes', label: 'Notes' }
    ])}
  </div>

  <div class="section">
    <h2>FINANCIAL ACCOUNTS (ONLINE)</h2>
    ${renderAssetTable(financialAccounts, [
      { key: 'institution', label: 'Institution' },
      { key: 'accountType', label: 'Account Type' },
      { key: 'accountIdentifier', label: 'Account ID (last 4)' },
      { key: 'accessMethod', label: 'Access Method' }
    ])}
  </div>

  <div class="section">
    <h2>EMAIL ACCOUNTS</h2>
    ${renderAssetTable(emailAccounts, [
      { key: 'provider', label: 'Provider' },
      { key: 'emailAddress', label: 'Email Address' },
      { key: 'recoveryEmail', label: 'Recovery Email' },
      { key: 'twoFactorMethod', label: '2FA Method' }
    ])}
  </div>

  <div class="section">
    <h2>SOCIAL MEDIA ACCOUNTS</h2>
    ${renderAssetTable(socialMedia, [
      { key: 'platform', label: 'Platform' },
      { key: 'username', label: 'Username' },
      { key: 'desiredAction', label: 'After Death Action' },
      { key: 'legacyContact', label: 'Legacy Contact' }
    ])}
  </div>

  <div class="section">
    <h2>CLOUD STORAGE</h2>
    ${renderAssetTable(cloudStorage, [
      { key: 'service', label: 'Service' },
      { key: 'accountEmail', label: 'Account Email' },
      { key: 'storageUsed', label: 'Storage Used' },
      { key: 'importantContents', label: 'Important Contents' }
    ])}
  </div>

  <div class="section">
    <h2>SUBSCRIPTIONS & MEMBERSHIPS</h2>
    ${renderAssetTable(subscriptions, [
      { key: 'service', label: 'Service' },
      { key: 'billingFrequency', label: 'Billing' },
      { key: 'paymentMethod', label: 'Payment Method' },
      { key: 'action', label: 'Action Needed' }
    ])}
  </div>

  ${domains.length ? `
  <div class="section">
    <h2>DOMAIN NAMES & WEBSITES</h2>
    ${renderAssetTable(domains, [
      { key: 'domain', label: 'Domain' },
      { key: 'registrar', label: 'Registrar' },
      { key: 'expirationDate', label: 'Expires' },
      { key: 'hostingProvider', label: 'Hosting' }
    ])}
  </div>
  ` : ''}

  ${otherAccounts.length ? `
  <div class="section">
    <h2>OTHER DIGITAL ACCOUNTS</h2>
    ${renderAssetTable(otherAccounts, [
      { key: 'service', label: 'Service/Platform' },
      { key: 'username', label: 'Username' },
      { key: 'purpose', label: 'Purpose' },
      { key: 'notes', label: 'Notes' }
    ])}
  </div>
  ` : ''}

  ${accessInstructions ? `
  <div class="section">
    <h2>GENERAL ACCESS INSTRUCTIONS</h2>
    <p>${esc(accessInstructions)}</p>
  </div>
  ` : ''}

  <div class="signature-block">
    <h2>ATTESTATION</h2>
    <p>I, <strong>${ownerName}</strong>, certify that the information in this Digital Asset Inventory is accurate and complete to the best of my knowledge as of the date below.</p>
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
    <p>Keep this document updated regularly. Review at least quarterly.</p>
  </footer>
</body>
</html>
  `;

  return htmlToPdfDataUrl(html, 'DigitalAssetListGenerator');
}

export default { generateDigitalAssetListPDF };
