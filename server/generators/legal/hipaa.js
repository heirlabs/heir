/**
 * HIPAA Release Form PDF Generator
 * Generates HIPAA Authorization for Release of Medical Information
 */
import { createLogger } from '../../utils/logger.js';
import { esc, htmlToPdfDataUrl } from './pdfUtils.js';

const logger = createLogger('HIPAAGenerator');

/**
 * Generate HIPAA Release Form PDF
 * @param {Object} formData - HIPAA form data
 * @param {string} jurisdiction - Jurisdiction code
 * @returns {Promise<string>} - PDF Data URL
 */
export async function generateHIPAAPDF(formData, jurisdiction = 'us') {
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.patient?.firstName && !formData?.patient?.lastName) missingFields.push('patient name');
  if (!formData?.authorizedPersons?.length) missingFields.push('authorized persons');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for HIPAA release generation: ${missingFields.join(', ')}`);
  }

  logger.info('Generating HIPAA Release Form', { jurisdiction });

  const {
    patient = {},
    authorizedPersons = [],
    healthcareProviders = [],
    informationToRelease = {},
    purpose = '',
    expirationDate = '',
    effectiveDate = '',
    restrictions = ''
  } = formData;

  const patientName = esc(`${patient.firstName || ''} ${patient.lastName || ''}`.trim());

  const authorizedPersonsHtml = authorizedPersons.map((person, i) => `
    <div class="party-info">
      <p><strong>Authorized Person ${i + 1}:</strong></p>
      <p>Name: ${esc(person.firstName)} ${esc(person.lastName)}</p>
      <p>Relationship: ${esc(person.relationship, '_________________________')}</p>
      <p>Address: ${esc(person.address, '_________________________')}</p>
      <p>Phone: ${esc(person.phone, '_________________________')}</p>
    </div>
  `).join('');

  const providersHtml = healthcareProviders.map((provider, i) => `
    <div class="party-info">
      <p><strong>Provider ${i + 1}:</strong></p>
      <p>Name/Facility: ${esc(provider.name, '_________________________')}</p>
      <p>Address: ${esc(provider.address, '_________________________')}</p>
      <p>Phone: ${esc(provider.phone, '_________________________')}</p>
      <p>Fax: ${esc(provider.fax, '_________________________')}</p>
    </div>
  `).join('');

  const infoTypes = [
    { key: 'medicalRecords', label: 'Complete Medical Records' },
    { key: 'labResults', label: 'Laboratory/Test Results' },
    { key: 'mentalHealth', label: 'Mental Health Records' },
    { key: 'substanceAbuse', label: 'Substance Abuse Treatment Records' },
    { key: 'hiv', label: 'HIV/AIDS Related Information' },
    { key: 'genetic', label: 'Genetic Testing Information' },
    { key: 'billing', label: 'Billing/Insurance Records' },
    { key: 'immunization', label: 'Immunization Records' },
    { key: 'prescriptions', label: 'Prescription History' },
    { key: 'imaging', label: 'Imaging/Radiology Reports' }
  ];

  const infoCheckboxes = infoTypes.map(t =>
    `<p><span class="checkbox ${informationToRelease[t.key] ? 'checked' : ''}"></span> ${t.label}</p>`
  ).join('\n');

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>HIPAA Authorization for Release of Medical Information</title>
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
      font-size: 16pt;
      text-transform: uppercase;
      margin-bottom: 0.3in;
    }
    h2 {
      font-size: 13pt;
      margin-top: 0.3in;
      border-bottom: 1px solid #000;
      padding-bottom: 5px;
    }
    .subtitle {
      text-align: center;
      font-size: 11pt;
      color: #333;
      margin-bottom: 0.4in;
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
    .important-notice {
      background: #fff8e1;
      border: 2px solid #f9a825;
      padding: 0.2in;
      margin: 0.25in 0;
      font-size: 10pt;
    }
    .signature-block {
      margin-top: 0.5in;
      page-break-inside: avoid;
    }
    .signature-line {
      margin-top: 0.4in;
      display: flex;
      justify-content: space-between;
    }
    .signature-field {
      border-top: 1px solid #000;
      width: 3in;
      text-align: center;
      padding-top: 5px;
    }
    @page { size: letter; margin: 1in; }
  </style>
</head>
<body>
  <h1>HIPAA AUTHORIZATION</h1>
  <p class="subtitle">Authorization for Release of Protected Health Information<br>Pursuant to 45 CFR 164.508</p>

  <div class="important-notice">
    <strong>NOTICE:</strong> This authorization is voluntary. You have the right to revoke this authorization at any time by providing written notice to the healthcare provider(s) listed below. Revocation will not affect any actions already taken in reliance on this authorization. Your treatment, payment, enrollment, or eligibility for benefits will not be conditioned on signing this authorization.
  </div>

  <div class="section">
    <h2>SECTION 1: PATIENT INFORMATION</h2>
    <div class="party-info">
      <p><strong>Patient Name:</strong> ${patientName || '_________________________'}</p>
      <p><strong>Date of Birth:</strong> ${esc(patient.dateOfBirth, '_________________________')}</p>
      <p><strong>Address:</strong> ${esc(patient.address, '_________________________')}</p>
      <p><strong>Phone:</strong> ${esc(patient.phone, '_________________________')}</p>
      <p><strong>Social Security (last 4):</strong> ${patient.ssn4 ? `XXX-XX-${esc(patient.ssn4)}` : '_________________________'}</p>
    </div>
  </div>

  <div class="section">
    <h2>SECTION 2: PERSONS AUTHORIZED TO RECEIVE INFORMATION</h2>
    <p>I authorize the following person(s) to receive my protected health information:</p>
    ${authorizedPersonsHtml || '<div class="party-info"><p>_________________________</p></div>'}
  </div>

  <div class="section">
    <h2>SECTION 3: HEALTHCARE PROVIDERS AUTHORIZED TO DISCLOSE</h2>
    <p>I authorize the following healthcare provider(s) to disclose my protected health information:</p>
    ${providersHtml || '<div class="party-info"><p>_________________________</p></div>'}
  </div>

  <div class="section">
    <h2>SECTION 4: INFORMATION TO BE RELEASED</h2>
    <p>I authorize the release of the following categories of information:</p>
    ${infoCheckboxes}
    ${informationToRelease.other ? `<p><span class="checkbox checked"></span> Other: ${informationToRelease.otherDescription || ''}</p>` : ''}
    ${informationToRelease.dateRange ? `<p><strong>Date range of records:</strong> ${informationToRelease.dateRangeStart || ''} to ${informationToRelease.dateRangeEnd || 'present'}</p>` : ''}
  </div>

  <div class="section">
    <h2>SECTION 5: PURPOSE OF DISCLOSURE</h2>
    <p>${esc(purpose, 'At my request / for personal records')}</p>
  </div>

  ${restrictions ? `
  <div class="section">
    <h2>SECTION 6: RESTRICTIONS</h2>
    <p>${esc(restrictions)}</p>
  </div>
  ` : ''}

  <div class="section">
    <h2>EXPIRATION</h2>
    <p>This authorization shall expire on: <strong>${esc(expirationDate, 'one year from the date of signature')}</strong></p>
    <p>If no date is specified, this authorization will expire one (1) year from the date of signing.</p>
  </div>

  <div class="section">
    <h2>PATIENT RIGHTS</h2>
    <ul>
      <li>I understand I have the right to revoke this authorization at any time by notifying the healthcare provider(s) in writing.</li>
      <li>I understand that once the information is disclosed, it may no longer be protected by federal privacy regulations.</li>
      <li>I understand that I may refuse to sign this authorization and that such refusal will not affect my ability to obtain treatment or payment.</li>
      <li>I understand that information disclosed pursuant to this authorization may be subject to re-disclosure by the recipient.</li>
    </ul>
  </div>

  <div class="signature-block">
    <h2>SIGNATURES</h2>
    <p>By signing below, I acknowledge that I have read and understand this authorization form and authorize the release of the above-described information.</p>
    <p>Date of Execution: <strong>${esc(effectiveDate, '__________________')}</strong></p>

    <div class="signature-line">
      <div class="signature-field">
        <p>${patientName || '_________________________'}</p>
        <p>Patient Signature</p>
      </div>
      <div class="signature-field">
        <p>Date: ______________</p>
      </div>
    </div>

    <div class="signature-line" style="margin-top: 0.3in;">
      <div class="signature-field">
        <p>_________________________</p>
        <p>Personal Representative (if applicable)</p>
      </div>
      <div class="signature-field">
        <p>_________________________</p>
        <p>Relationship to Patient</p>
      </div>
    </div>
  </div>

  <footer style="margin-top: 0.75in; font-size: 10pt; color: #666; text-align: center;">
    <p>Generated by HEIR.ES Estate Planning Platform</p>
    <p>This document is a template and should be reviewed by a qualified healthcare attorney.</p>
  </footer>
</body>
</html>
  `;

  return htmlToPdfDataUrl(html, 'HIPAAGenerator');
}

export default { generateHIPAAPDF };
