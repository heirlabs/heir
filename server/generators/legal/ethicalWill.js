/**
 * Ethical Will PDF Generator
 * Generates a personal letter expressing values, life lessons, and family legacy.
 */
import { createLogger } from '../../utils/logger.js';
import { esc, htmlToPdfDataUrl } from './pdfUtils.js';

const logger = createLogger('EthicalWillGenerator');

/**
 * Generate Ethical Will PDF
 * @param {Object} formData - Ethical will form data
 * @param {string} jurisdiction - Jurisdiction code (not legally relevant for ethical wills)
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generateEthicalWillPDF(formData, jurisdiction = 'us') {
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.author?.firstName && !formData?.author?.lastName) missingFields.push('author name');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for ethical will generation: ${missingFields.join(', ')}`);
  }

  logger.info('Generating Ethical Will', { jurisdiction });

  const {
    author = {},
    recipients = [],
    values = [],
    lifeStory = '',
    lifeLessons = [],
    hopes = '',
    forgiveness = '',
    gratitude = '',
    traditions = '',
    spiritualBeliefs = '',
    familyHistory = '',
    personalQuotes = [],
    additionalThoughts = '',
    effectiveDate = ''
  } = formData;

  const authorName = esc(`${author.firstName || ''} ${author.lastName || ''}`.trim());

  const recipientsList = recipients.length
    ? recipients.map(r => `${esc(r.firstName)} ${esc(r.lastName)}`).join(', ')
    : 'My beloved family and friends';

  const valuesHtml = values.length
    ? values.map(v => `
      <div class="value-item">
        <p><strong>${esc(v.name, 'Value')}:</strong> ${esc(v.description)}</p>
        ${v.story ? `<p class="story"><em>${esc(v.story)}</em></p>` : ''}
      </div>
    `).join('')
    : '';

  const lessonsHtml = lifeLessons.length
    ? lifeLessons.map((l, i) => `
      <div class="lesson-item">
        <p><strong>${i + 1}. ${esc(l.title, 'Lesson')}:</strong> ${esc(l.description)}</p>
      </div>
    `).join('')
    : '';

  const quotesHtml = personalQuotes.length
    ? personalQuotes.map(q => `
      <blockquote>"${esc(q.quote)}"${q.attribution ? ` &mdash; ${esc(q.attribution)}` : ''}</blockquote>
    `).join('')
    : '';

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Ethical Will</title>
  <style>
    body {
      font-family: Georgia, 'Times New Roman', Times, serif;
      font-size: 12pt;
      line-height: 1.8;
      max-width: 8.5in;
      margin: 0 auto;
      padding: 1in;
      color: #1a1a1a;
    }
    h1 {
      text-align: center;
      font-size: 20pt;
      margin-bottom: 0.1in;
      color: #2e7d32;
    }
    h2 {
      font-size: 14pt;
      margin-top: 0.3in;
      color: #2e7d32;
      border-bottom: 1px solid #2e7d32;
      padding-bottom: 5px;
    }
    .subtitle {
      text-align: center;
      font-size: 11pt;
      color: #555;
      margin-bottom: 0.4in;
      font-style: italic;
    }
    .dedication {
      text-align: center;
      font-style: italic;
      font-size: 13pt;
      margin: 0.3in 0;
      padding: 0.2in;
      border-top: 1px solid #ccc;
      border-bottom: 1px solid #ccc;
    }
    .value-item {
      margin: 0.1in 0;
      padding: 0.1in 0.15in;
      border-left: 3px solid #4caf50;
      background: #f1f8e9;
    }
    .lesson-item {
      margin: 0.1in 0;
      padding: 0.05in 0;
    }
    .story { font-style: italic; color: #555; padding-left: 0.2in; }
    blockquote {
      margin: 0.15in 0.3in;
      padding: 0.1in 0.2in;
      border-left: 3px solid #9c27b0;
      font-style: italic;
      color: #444;
      background: #f3e5f5;
    }
    .section-content {
      margin: 0.1in 0;
      text-align: justify;
    }
    .signature-block { margin-top: 0.5in; page-break-inside: avoid; }
    .signature-field { border-top: 1px solid #000; width: 3in; text-align: center; padding-top: 5px; display: inline-block; }
    @page { size: letter; margin: 1in; }
  </style>
</head>
<body>
  <h1>MY ETHICAL WILL</h1>
  <p class="subtitle">A Legacy of Values, Love, and Wisdom</p>

  <div class="dedication">
    To ${recipientsList}
  </div>

  ${lifeStory ? `
  <div class="section">
    <h2>MY STORY</h2>
    <div class="section-content">${esc(lifeStory)}</div>
  </div>
  ` : ''}

  ${valuesHtml ? `
  <div class="section">
    <h2>THE VALUES I HOLD DEAR</h2>
    <p>These are the principles that have guided my life. I share them with the hope that they may offer guidance in yours:</p>
    ${valuesHtml}
  </div>
  ` : ''}

  ${lessonsHtml ? `
  <div class="section">
    <h2>LESSONS I'VE LEARNED</h2>
    <p>Through the years, life has taught me these lessons. I offer them to you with love:</p>
    ${lessonsHtml}
  </div>
  ` : ''}

  ${hopes ? `
  <div class="section">
    <h2>MY HOPES FOR YOU</h2>
    <div class="section-content">${esc(hopes)}</div>
  </div>
  ` : ''}

  ${gratitude ? `
  <div class="section">
    <h2>GRATITUDE</h2>
    <div class="section-content">${esc(gratitude)}</div>
  </div>
  ` : ''}

  ${forgiveness ? `
  <div class="section">
    <h2>FORGIVENESS AND RECONCILIATION</h2>
    <div class="section-content">${esc(forgiveness)}</div>
  </div>
  ` : ''}

  ${traditions ? `
  <div class="section">
    <h2>FAMILY TRADITIONS</h2>
    <div class="section-content">${esc(traditions)}</div>
  </div>
  ` : ''}

  ${familyHistory ? `
  <div class="section">
    <h2>OUR FAMILY HISTORY</h2>
    <div class="section-content">${esc(familyHistory)}</div>
  </div>
  ` : ''}

  ${spiritualBeliefs ? `
  <div class="section">
    <h2>SPIRITUAL AND PHILOSOPHICAL BELIEFS</h2>
    <div class="section-content">${esc(spiritualBeliefs)}</div>
  </div>
  ` : ''}

  ${quotesHtml ? `
  <div class="section">
    <h2>WORDS THAT INSPIRED ME</h2>
    ${quotesHtml}
  </div>
  ` : ''}

  ${additionalThoughts ? `
  <div class="section">
    <h2>FINAL THOUGHTS</h2>
    <div class="section-content">${esc(additionalThoughts)}</div>
  </div>
  ` : ''}

  <div class="signature-block">
    <p>Written with love and intention,</p>
    <br>
    <div class="signature-field">
      <p>${authorName}</p>
    </div>
    <br>
    <p>Date: ${effectiveDate || new Date().toLocaleDateString()}</p>
  </div>

  <footer style="margin-top: 0.75in; font-size: 10pt; color: #999; text-align: center;">
    <p>Generated by HEIR.ES Estate Planning Platform</p>
    <p>An ethical will is a personal document, not a legal instrument. It is a gift of love to those you cherish.</p>
  </footer>
</body>
</html>
  `;

  return htmlToPdfDataUrl(html, 'EthicalWillGenerator');
}

export default { generateEthicalWillPDF };
