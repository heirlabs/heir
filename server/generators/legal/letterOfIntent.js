/**
 * Letter of Intent / Instructions PDF Generator
 * Generates a non-binding guide for personal wishes including funeral,
 * burial preferences, and special bequests.
 */
import { createLogger } from '../../utils/logger.js';
import { esc, htmlToPdfDataUrl } from './pdfUtils.js';

const logger = createLogger('LetterOfIntentGenerator');

/**
 * Generate Letter of Intent PDF
 * @param {Object} formData - Letter of intent form data
 * @param {string} jurisdiction - Jurisdiction code
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generateLetterOfIntentPDF(formData, jurisdiction = 'us') {
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.author?.firstName && !formData?.author?.lastName) missingFields.push('author name');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for letter of intent generation: ${missingFields.join(', ')}`);
  }

  logger.info('Generating Letter of Intent', { jurisdiction });

  const {
    author = {},
    recipients = [],
    funeralWishes = {},
    burialPreferences = {},
    personalMessages = [],
    specialBequests = [],
    petCare = {},
    digitalWishes = {},
    charitableWishes = [],
    additionalInstructions = '',
    effectiveDate = ''
  } = formData;

  const authorName = esc(`${author.firstName || ''} ${author.lastName || ''}`.trim());

  const recipientsList = recipients.length
    ? recipients.map(r => `${esc(r.firstName)} ${esc(r.lastName)} (${esc(r.relationship)})`).join(', ')
    : 'My loved ones and executor';

  const bequestRows = specialBequests.map((b, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${esc(b.item)}</td>
      <td>${esc(b.recipient)}</td>
      <td>${esc(b.reason)}</td>
    </tr>
  `).join('');

  const charitableRows = charitableWishes.map((c, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${esc(c.organization)}</td>
      <td>${esc(c.amount || c.description)}</td>
      <td>${esc(c.purpose)}</td>
    </tr>
  `).join('');

  const messagesHtml = personalMessages.map(m => `
    <div class="message-block">
      <p><strong>To: ${esc(m.recipient, 'My loved ones')}</strong></p>
      <p>${esc(m.message)}</p>
    </div>
  `).join('');

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Letter of Intent / Instructions</title>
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
    h1 { text-align: center; font-size: 16pt; margin-bottom: 0.2in; }
    h2 { font-size: 13pt; margin-top: 0.3in; border-bottom: 1px solid #000; padding-bottom: 5px; }
    .subtitle { text-align: center; font-size: 10pt; color: #333; margin-bottom: 0.3in; font-style: italic; }
    .intro { font-style: italic; margin: 0.2in 0; padding: 0.15in; background: #f9f9f9; border-left: 3px solid #9c27b0; }
    .party-info { margin: 0.1in 0; padding-left: 0.25in; }
    .message-block {
      margin: 0.15in 0;
      padding: 0.15in;
      background: #faf5ff;
      border-left: 3px solid #9c27b0;
    }
    table { width: 100%; border-collapse: collapse; margin: 0.1in 0; font-size: 10pt; }
    th, td { border: 1px solid #999; padding: 5px 8px; text-align: left; }
    th { background: #f0f0f0; font-weight: bold; }
    .checkbox {
      display: inline-block;
      width: 14px;
      height: 14px;
      border: 1px solid #000;
      margin-right: 8px;
      vertical-align: middle;
    }
    .checkbox.checked::after {
      content: "\\2713";
      font-size: 13px;
      position: relative;
      left: 2px;
      top: -2px;
    }
    .signature-block { margin-top: 0.5in; page-break-inside: avoid; }
    .signature-line { margin-top: 0.4in; display: flex; justify-content: space-between; }
    .signature-field { border-top: 1px solid #000; width: 3in; text-align: center; padding-top: 5px; }
    @page { size: letter; margin: 1in; }
  </style>
</head>
<body>
  <h1>LETTER OF INTENT AND INSTRUCTIONS</h1>
  <p class="subtitle">A personal, non-binding guide to my wishes and preferences</p>

  <div class="intro">
    <p>Dear ${recipientsList},</p>
    <p>This letter is meant to provide guidance and express my personal wishes regarding matters that may not be covered in my legal documents. While this letter is not legally binding, I hope you will honor my preferences to the extent possible.</p>
  </div>

  <div class="section">
    <h2>FROM</h2>
    <div class="party-info">
      <p><strong>Name:</strong> ${authorName}</p>
      <p><strong>Date:</strong> ${effectiveDate || new Date().toLocaleDateString()}</p>
    </div>
  </div>

  <div class="section">
    <h2>FUNERAL AND MEMORIAL WISHES</h2>
    <div class="party-info">
      <p><strong>Service Type:</strong></p>
      <p><span class="checkbox ${funeralWishes.serviceType === 'religious' ? 'checked' : ''}"></span> Religious/Traditional Service</p>
      <p><span class="checkbox ${funeralWishes.serviceType === 'celebration' ? 'checked' : ''}"></span> Celebration of Life</p>
      <p><span class="checkbox ${funeralWishes.serviceType === 'memorial' ? 'checked' : ''}"></span> Memorial Service</p>
      <p><span class="checkbox ${funeralWishes.serviceType === 'private' ? 'checked' : ''}"></span> Private Family Gathering</p>
      <p><span class="checkbox ${funeralWishes.serviceType === 'none' ? 'checked' : ''}"></span> No Formal Service</p>
      ${funeralWishes.location ? `<p><strong>Preferred Location:</strong> ${esc(funeralWishes.location)}</p>` : ''}
      ${funeralWishes.music ? `<p><strong>Music Preferences:</strong> ${esc(funeralWishes.music)}</p>` : ''}
      ${funeralWishes.readings ? `<p><strong>Readings/Poems:</strong> ${esc(funeralWishes.readings)}</p>` : ''}
      ${funeralWishes.flowers ? `<p><strong>Flower Preferences:</strong> ${esc(funeralWishes.flowers)}</p>` : ''}
      ${funeralWishes.charityInLieu ? `<p><strong>In Lieu of Flowers:</strong> Donations to ${esc(funeralWishes.charityInLieu)}</p>` : ''}
      ${funeralWishes.additionalNotes ? `<p><strong>Additional Notes:</strong> ${esc(funeralWishes.additionalNotes)}</p>` : ''}
    </div>
  </div>

  <div class="section">
    <h2>BURIAL / REMAINS PREFERENCES</h2>
    <div class="party-info">
      <p><span class="checkbox ${burialPreferences.method === 'burial' ? 'checked' : ''}"></span> Traditional Burial</p>
      <p><span class="checkbox ${burialPreferences.method === 'cremation' ? 'checked' : ''}"></span> Cremation</p>
      <p><span class="checkbox ${burialPreferences.method === 'green' ? 'checked' : ''}"></span> Green/Natural Burial</p>
      <p><span class="checkbox ${burialPreferences.method === 'donation' ? 'checked' : ''}"></span> Body Donation to Science</p>
      <p><span class="checkbox ${burialPreferences.method === 'other' ? 'checked' : ''}"></span> Other: ${burialPreferences.otherMethod || '_________________________'}</p>
      ${burialPreferences.cemetery ? `<p><strong>Preferred Cemetery/Location:</strong> ${esc(burialPreferences.cemetery)}</p>` : ''}
      ${burialPreferences.plot ? `<p><strong>Plot/Niche Information:</strong> ${esc(burialPreferences.plot)}</p>` : ''}
      ${burialPreferences.cremationWishes ? `<p><strong>Cremation Remains:</strong> ${esc(burialPreferences.cremationWishes)}</p>` : ''}
      ${burialPreferences.casketPreference ? `<p><strong>Casket/Urn Preference:</strong> ${esc(burialPreferences.casketPreference)}</p>` : ''}
    </div>
  </div>

  ${specialBequests.length ? `
  <div class="section">
    <h2>SPECIAL BEQUESTS OF PERSONAL PROPERTY</h2>
    <p>I wish the following personal items to be given to the named individuals:</p>
    <table>
      <thead>
        <tr><th>#</th><th>Item</th><th>Recipient</th><th>Reason/Story</th></tr>
      </thead>
      <tbody>
        ${bequestRows}
      </tbody>
    </table>
  </div>
  ` : ''}

  ${petCare.hasPets ? `
  <div class="section">
    <h2>PET CARE INSTRUCTIONS</h2>
    <div class="party-info">
      <p><strong>Pet(s):</strong> ${esc(petCare.petNames, '_________________________')}</p>
      <p><strong>Preferred Caretaker:</strong> ${esc(petCare.caretaker, '_________________________')}</p>
      <p><strong>Veterinarian:</strong> ${esc(petCare.veterinarian, '_________________________')}</p>
      ${petCare.specialNeeds ? `<p><strong>Special Needs/Diet:</strong> ${esc(petCare.specialNeeds)}</p>` : ''}
      ${petCare.financialProvision ? `<p><strong>Financial Provision:</strong> ${esc(petCare.financialProvision)}</p>` : ''}
    </div>
  </div>
  ` : ''}

  ${digitalWishes.instructions ? `
  <div class="section">
    <h2>DIGITAL LEGACY WISHES</h2>
    <p>${esc(digitalWishes.instructions)}</p>
    ${digitalWishes.socialMediaAction ? `<p><strong>Social Media Accounts:</strong> ${esc(digitalWishes.socialMediaAction)}</p>` : ''}
    ${digitalWishes.emailAction ? `<p><strong>Email Accounts:</strong> ${esc(digitalWishes.emailAction)}</p>` : ''}
  </div>
  ` : ''}

  ${charitableWishes.length ? `
  <div class="section">
    <h2>CHARITABLE WISHES</h2>
    <table>
      <thead>
        <tr><th>#</th><th>Organization</th><th>Amount/Description</th><th>Purpose</th></tr>
      </thead>
      <tbody>
        ${charitableRows}
      </tbody>
    </table>
  </div>
  ` : ''}

  ${messagesHtml ? `
  <div class="section">
    <h2>PERSONAL MESSAGES</h2>
    ${messagesHtml}
  </div>
  ` : ''}

  ${additionalInstructions ? `
  <div class="section">
    <h2>ADDITIONAL INSTRUCTIONS</h2>
    <p>${esc(additionalInstructions)}</p>
  </div>
  ` : ''}

  <div class="signature-block">
    <h2>CLOSING</h2>
    <p>I have prepared this letter with love and care. While it is not a legal document, I trust that my wishes will be respected to the extent possible.</p>
    <p>With love,</p>
    <div class="signature-line">
      <div class="signature-field">
        <p>${authorName}</p>
      </div>
      <div class="signature-field">
        <p>Date: ${esc(effectiveDate, '______________')}</p>
      </div>
    </div>
  </div>

  <footer style="margin-top: 0.75in; font-size: 10pt; color: #666; text-align: center;">
    <p>Generated by HEIR.ES Estate Planning Platform</p>
    <p>This letter is non-binding and intended as a personal guide for your loved ones.</p>
  </footer>
</body>
</html>
  `;

  return htmlToPdfDataUrl(html, 'LetterOfIntentGenerator');
}

export default { generateLetterOfIntentPDF };
