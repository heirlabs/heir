/**
 * Gifts and Memories List PDF Generator
 * Generates a detailed inventory of personal property items with
 * designated recipients, stories, and sentimental value descriptions.
 */
import { createLogger } from '../../utils/logger.js';
import { esc, htmlToPdfDataUrl } from './pdfUtils.js';

const logger = createLogger('GiftsMemoriesGenerator');

/**
 * Generate Gifts and Memories List PDF
 * @param {Object} formData - Gifts and memories form data
 * @param {string} jurisdiction - Jurisdiction code
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generateGiftsMemoriesPDF(formData, jurisdiction = 'us') {
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.owner?.firstName && !formData?.owner?.lastName) missingFields.push('owner name');
  if (!formData?.items?.length) missingFields.push('items');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for gifts and memories list: ${missingFields.join(', ')}`);
  }

  logger.info('Generating Gifts and Memories List', { jurisdiction });

  const {
    owner = {},
    items = [],
    categories = {},
    generalInstructions = '',
    effectiveDate = ''
  } = formData;

  const ownerName = esc(`${owner.firstName || ''} ${owner.lastName || ''}`.trim());

  // Group items by category
  const groupedItems = {};
  for (const item of items) {
    const cat = item.category || 'Other';
    if (!groupedItems[cat]) groupedItems[cat] = [];
    groupedItems[cat].push(item);
  }

  const categoryLabels = {
    jewelry: 'Jewelry & Watches',
    art: 'Art & Collectibles',
    furniture: 'Furniture & Home Decor',
    clothing: 'Clothing & Accessories',
    books: 'Books & Documents',
    photos: 'Photographs & Albums',
    heirlooms: 'Family Heirlooms',
    electronics: 'Electronics & Devices',
    vehicles: 'Vehicles & Sporting Equipment',
    musical: 'Musical Instruments',
    kitchenware: 'Kitchenware & China',
    garden: 'Garden & Outdoor Items',
    other: 'Other Personal Property'
  };

  const categorySections = Object.entries(groupedItems).map(([cat, catItems]) => {
    const label = categoryLabels[cat.toLowerCase()] || cat;
    const rows = catItems.map((item, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>
          <strong>${esc(item.name)}</strong>
          ${item.description ? `<br><span class="item-desc">${esc(item.description)}</span>` : ''}
        </td>
        <td>${esc(item.recipient)}</td>
        <td>${esc(item.estimatedValue)}</td>
        <td>${esc(item.location)}</td>
      </tr>
      ${item.story ? `
      <tr class="story-row">
        <td colspan="5"><em>Story/Significance: ${esc(item.story)}</em></td>
      </tr>
      ` : ''}
    `).join('');

    return `
    <div class="category-section">
      <h3>${label}</h3>
      <table>
        <thead>
          <tr><th>#</th><th>Item</th><th>Recipient</th><th>Value</th><th>Location</th></tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
    `;
  }).join('');

  const totalItems = items.length;
  const totalValue = items.reduce((sum, item) => {
    const val = parseFloat(String(item.estimatedValue || '0').replace(/[^0-9.]/g, ''));
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Gifts and Memories List</title>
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
    h3 { font-size: 12pt; margin-top: 0.2in; color: #e65100; }
    .subtitle { text-align: center; font-size: 10pt; color: #333; margin-bottom: 0.3in; }
    .party-info { margin: 0.1in 0; padding-left: 0.25in; }
    .category-section { margin: 0.2in 0; }
    table { width: 100%; border-collapse: collapse; margin: 0.1in 0; font-size: 10pt; }
    th, td { border: 1px solid #999; padding: 5px 8px; text-align: left; vertical-align: top; }
    th { background: #f0f0f0; font-weight: bold; }
    .story-row td {
      background: #fff8e1;
      border-top: none;
      font-size: 9pt;
      padding: 3px 8px 6px;
    }
    .item-desc { font-size: 9pt; color: #555; }
    .summary-box {
      background: #f5f5f5;
      border: 1px solid #ccc;
      padding: 0.15in;
      margin: 0.2in 0;
      text-align: center;
    }
    .important-notice {
      background: #fff3e0;
      border: 2px solid #e65100;
      padding: 0.15in;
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
  <h1>GIFTS AND MEMORIES LIST</h1>
  <p class="subtitle">Personal Property Distribution with Stories and Significance</p>

  <div class="important-notice">
    <strong>NOTE:</strong> This list supplements your Last Will and Testament. In most jurisdictions, a personal property memorandum referenced in a will can be updated without amending the will itself. Consult your attorney to ensure this list is properly referenced in your estate plan.
  </div>

  <div class="section">
    <h2>OWNER INFORMATION</h2>
    <div class="party-info">
      <p><strong>Name:</strong> ${ownerName}</p>
      <p><strong>Date:</strong> ${effectiveDate || new Date().toLocaleDateString()}</p>
    </div>
  </div>

  <div class="summary-box">
    <strong>Total Items Listed:</strong> ${totalItems} &nbsp;&nbsp;|&nbsp;&nbsp;
    <strong>Total Estimated Value:</strong> $${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
  </div>

  <div class="section">
    <h2>PERSONAL PROPERTY ITEMS</h2>
    ${categorySections}
  </div>

  ${generalInstructions ? `
  <div class="section">
    <h2>GENERAL INSTRUCTIONS</h2>
    <p>${esc(generalInstructions)}</p>
  </div>
  ` : ''}

  <div class="section">
    <h2>INSTRUCTIONS FOR EXECUTOR</h2>
    <ul>
      <li>Distribute items to the named recipients as soon as practical.</li>
      <li>If a named recipient has predeceased me, the item should go to their descendants, unless otherwise noted.</li>
      <li>Items not specifically listed here should be distributed according to my Will.</li>
      <li>I encourage recipients to share the stories behind these items with future generations.</li>
    </ul>
  </div>

  <div class="signature-block">
    <h2>ATTESTATION</h2>
    <p>I, <strong>${ownerName}</strong>, have prepared this Gifts and Memories List to identify specific items of personal property and the individuals I wish to receive them. This list may be updated from time to time and the most recent version shall take precedence.</p>
    <div class="signature-line">
      <div class="signature-field">
        <p>${ownerName}</p>
        <p>Signature</p>
      </div>
      <div class="signature-field">
        <p>Date: ${effectiveDate || '______________'}</p>
      </div>
    </div>

    <div class="signature-line" style="margin-top: 0.3in;">
      <div style="width: 45%;">
        <p><strong>Witness:</strong></p>
        <p>Signature: _________________________</p>
        <p>Print Name: _________________________</p>
        <p>Date: _____________</p>
      </div>
    </div>
  </div>

  <footer style="margin-top: 0.75in; font-size: 10pt; color: #666; text-align: center;">
    <p>Generated by HEIR.ES Estate Planning Platform</p>
    <p>Update this list whenever you acquire or dispose of significant personal property.</p>
  </footer>
</body>
</html>
  `;

  return htmlToPdfDataUrl(html, 'GiftsMemoriesGenerator');
}

export default { generateGiftsMemoriesPDF };
