/**
 * Will Document Generator
 * Generates PDF documents for Last Will & Testament
 */
import { createLogger } from '../../utils/logger.js';
import puppeteer from 'puppeteer-core';
import { uploadPDFToIPFS, isIPFSConfigured } from '../../utils/ipfs.js';
import { accessSync } from 'fs';

const logger = createLogger('WillGenerator');

// Jurisdiction-specific requirements
const JURISDICTION_RULES = {
  us: {
    witnessCount: 2,
    notarizationRequired: false,
    ageRequirement: 18,
    mentalCapacityClause: true
  },
  uk: {
    witnessCount: 2,
    notarizationRequired: false,
    ageRequirement: 18,
    mentalCapacityClause: true
  },
  default: {
    witnessCount: 2,
    notarizationRequired: false,
    ageRequirement: 18,
    mentalCapacityClause: true
  }
};

/**
 * Generate HTML content for the will document
 */
function generateWillHTML(formData, jurisdiction) {
  const rules = JURISDICTION_RULES[jurisdiction] || JURISDICTION_RULES.default;
  const testator = formData.testator || {};
  const executor = formData.executor || {};
  const beneficiaries = formData.beneficiaries || [];
  const guardians = formData.guardians || {};
  const assets = formData.assets || [];
  
  const testatorName = `${testator.firstName || ''} ${testator.lastName || ''}`.trim();
  const executorName = `${executor.firstName || ''} ${executor.lastName || ''}`.trim();
  const today = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Last Will and Testament - ${testatorName}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 12pt;
      line-height: 1.6;
      color: #333;
      padding: 1in;
      max-width: 8.5in;
      margin: 0 auto;
    }
    h1 {
      text-align: center;
      font-size: 18pt;
      font-weight: bold;
      text-transform: uppercase;
      margin-bottom: 0.5in;
      border-bottom: 2px solid #333;
      padding-bottom: 0.25in;
    }
    h2 {
      font-size: 14pt;
      font-weight: bold;
      margin-top: 0.25in;
      margin-bottom: 0.15in;
      text-transform: uppercase;
    }
    p {
      margin-bottom: 0.15in;
      text-align: justify;
    }
    .section {
      margin-bottom: 0.25in;
    }
    .article-number {
      font-weight: bold;
    }
    .signature-block {
      margin-top: 0.5in;
      page-break-inside: avoid;
    }
    .signature-line {
      border-bottom: 1px solid #333;
      width: 3in;
      margin-top: 0.5in;
      margin-bottom: 0.1in;
    }
    .signature-label {
      font-size: 10pt;
    }
    .witness-section {
      margin-top: 0.5in;
      padding-top: 0.25in;
      border-top: 1px solid #ccc;
    }
    .two-column {
      display: flex;
      justify-content: space-between;
      gap: 0.5in;
    }
    .column {
      flex: 1;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 0.15in 0;
    }
    th, td {
      border: 1px solid #ccc;
      padding: 8px;
      text-align: left;
    }
    th {
      background: #f5f5f5;
    }
    .legal-notice {
      font-size: 10pt;
      color: #666;
      margin-top: 0.5in;
      padding-top: 0.25in;
      border-top: 1px solid #ccc;
    }
    .draft-watermark {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-45deg);
      font-size: 72pt;
      color: rgba(200, 200, 200, 0.3);
      z-index: -1;
      pointer-events: none;
    }
    @media print {
      body { padding: 0.5in; }
      .draft-watermark { display: none; }
    }
  </style>
</head>
<body>
  <div class="draft-watermark">DRAFT</div>
  
  <h1>Last Will and Testament</h1>
  
  <div class="section">
    <p>
      I, <strong>${testatorName}</strong>, of ${testator.city || '[City]'}, 
      ${testator.state || '[State]'}, ${testator.country || '[Country]'}, 
      being of legal age and sound mind and memory, do hereby declare this 
      instrument to be my Last Will and Testament, hereby revoking all previous 
      wills and codicils made by me.
    </p>
  </div>

  <div class="section">
    <h2>Article I - Family Declaration</h2>
    <p>
      I am currently <strong>${formatMaritalStatus(testator.maritalStatus)}</strong>.
      ${formData.hasMinorChildren ? 'I have minor children.' : ''}
    </p>
  </div>

  <div class="section">
    <h2>Article II - Appointment of Executor</h2>
    <p>
      I hereby appoint <strong>${executorName}</strong>
      ${executor.relationship ? `, my ${executor.relationship},` : ''} 
      as the Executor of this Will. My Executor shall have full power and authority 
      to manage my estate, pay my debts and expenses, and distribute my assets 
      according to the terms of this Will.
    </p>
    ${formData.alternateExecutor?.firstName ? `
    <p>
      If ${executorName} is unable or unwilling to serve as Executor, I appoint 
      <strong>${formData.alternateExecutor.firstName} ${formData.alternateExecutor.lastName}</strong> 
      as alternate Executor.
    </p>
    ` : ''}
  </div>

  ${formData.hasMinorChildren && guardians.primary?.firstName ? `
  <div class="section">
    <h2>Article III - Guardian of Minor Children</h2>
    <p>
      If any of my children are minors at the time of my death, I appoint 
      <strong>${guardians.primary.firstName} ${guardians.primary.lastName}</strong>
      ${guardians.primary.relationship ? `, my ${guardians.primary.relationship},` : ''} 
      as guardian of my minor children.
    </p>
    ${guardians.alternate?.firstName ? `
    <p>
      If the above-named guardian is unable or unwilling to serve, I appoint 
      <strong>${guardians.alternate.firstName} ${guardians.alternate.lastName}</strong> 
      as alternate guardian.
    </p>
    ` : ''}
  </div>
  ` : ''}

  <div class="section">
    <h2>Article ${formData.hasMinorChildren ? 'IV' : 'III'} - Distribution of Estate</h2>
    <p>
      I direct that my estate be distributed to the following beneficiaries:
    </p>
    ${beneficiaries.length > 0 ? `
    <table>
      <thead>
        <tr>
          <th>Beneficiary</th>
          <th>Relationship</th>
          <th>Share</th>
        </tr>
      </thead>
      <tbody>
        ${beneficiaries.map(b => `
        <tr>
          <td>${b.firstName} ${b.lastName}</td>
          <td>${b.relationship || 'Not specified'}</td>
          <td>${b.percentage}%</td>
        </tr>
        `).join('')}
      </tbody>
    </table>
    ` : '<p><em>No beneficiaries specified.</em></p>'}
  </div>

  ${assets.length > 0 ? `
  <div class="section">
    <h2>Article ${formData.hasMinorChildren ? 'V' : 'IV'} - Specific Bequests</h2>
    <p>
      I make the following specific bequests:
    </p>
    <table>
      <thead>
        <tr>
          <th>Asset</th>
          <th>Type</th>
          <th>Beneficiary</th>
        </tr>
      </thead>
      <tbody>
        ${assets.map(a => {
          const beneficiary = beneficiaries.find(b => b.id === a.beneficiaryId);
          return `
          <tr>
            <td>${a.description}</td>
            <td>${formatAssetType(a.type)}</td>
            <td>${beneficiary ? `${beneficiary.firstName} ${beneficiary.lastName}` : 'Estate'}</td>
          </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}

  ${formData.specialInstructions ? `
  <div class="section">
    <h2>Special Instructions</h2>
    <p>${formData.specialInstructions}</p>
  </div>
  ` : ''}

  <div class="section">
    <h2>General Provisions</h2>
    <p>
      If any beneficiary named in this Will shall predecease me, such beneficiary's 
      share shall pass to their surviving descendants, per stirpes. If there are no 
      surviving descendants, such share shall be distributed equally among the 
      remaining beneficiaries.
    </p>
    <p>
      I direct that all inheritance, estate, and succession taxes payable by reason 
      of my death shall be paid from the residue of my estate.
    </p>
  </div>

  <div class="signature-block">
    <h2>Testator's Signature</h2>
    <p>
      IN WITNESS WHEREOF, I have hereunto set my hand to this, my Last Will and 
      Testament, on this ______ day of ______________, 20____.
    </p>
    <div class="signature-line"></div>
    <p class="signature-label">${testatorName}, Testator</p>
  </div>

  <div class="witness-section">
    <h2>Witness Attestation</h2>
    <p>
      We, the undersigned, declare that the person who signed this Will, or asked 
      another to sign for them, did so in our presence, and that we believe them 
      to be of sound mind. We also declare that we signed this Will as witnesses 
      in the presence of the testator and in the presence of each other.
    </p>
    
    <div class="two-column">
      ${Array.from({ length: rules.witnessCount }, (_, i) => `
      <div class="column">
        <div class="signature-line"></div>
        <p class="signature-label">Witness ${i + 1} Signature</p>
        <br>
        <p class="signature-label">Print Name: _________________________</p>
        <p class="signature-label">Address: ____________________________</p>
        <p class="signature-label">Date: _______________________________</p>
      </div>
      `).join('')}
    </div>
  </div>

  ${rules.notarizationRequired ? `
  <div class="witness-section">
    <h2>Notary Acknowledgment</h2>
    <p>
      State of _______________<br>
      County of ______________
    </p>
    <p>
      On this _____ day of ______________, 20____, before me, the undersigned 
      notary public, personally appeared ${testatorName}, known to me (or proved 
      to me on the basis of satisfactory evidence) to be the person whose name is 
      subscribed to the within instrument and acknowledged to me that they executed 
      the same in their authorized capacity, and that by their signature on the 
      instrument the person, or the entity upon behalf of which the person acted, 
      executed the instrument.
    </p>
    <div class="signature-line"></div>
    <p class="signature-label">Notary Public</p>
    <p class="signature-label">My Commission Expires: ________________</p>
  </div>
  ` : ''}

  <div class="legal-notice">
    <p>
      <strong>IMPORTANT NOTICE:</strong> This document was generated by HEIR.ES 
      as a draft for review purposes. This document should be reviewed by a 
      qualified attorney before execution. Laws regarding wills vary by jurisdiction. 
      Generated on ${today}.
    </p>
  </div>
</body>
</html>
  `;
}

/**
 * Generate PDF from will form data
 * Returns URL to the generated PDF (stored in IPFS or temporary storage)
 */
export async function generateWillPDF(formData, jurisdiction = 'us') {
  // Validate required fields before generating
  const missingFields = [];
  if (!formData) missingFields.push('formData');
  if (!formData?.testator?.firstName && !formData?.testator?.lastName) missingFields.push('testator name');
  if (!formData?.executor?.firstName && !formData?.executor?.lastName) missingFields.push('executor name');
  if (!formData?.beneficiaries?.length) missingFields.push('beneficiaries');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields for will generation: ${missingFields.join(', ')}`);
  }

  logger.info('Generating will PDF', { jurisdiction });

  try {
    // Generate HTML content
    const htmlContent = generateWillHTML(formData, jurisdiction);

    // Generate PDF using Puppeteer
    let pdfBuffer;
    let browser;
    
    try {
      // Launch browser - puppeteer-core requires Chrome/Chromium to be installed
      // Try to find Chrome executable in common locations
      let executablePath = process.env.CHROME_EXECUTABLE_PATH || 
                          process.env.PUPPETEER_EXECUTABLE_PATH;
      
      if (!executablePath) {
        // Try to find Chrome in common locations
        const commonPaths = {
          darwin: [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Chromium.app/Contents/MacOS/Chromium'
          ],
          linux: [
            '/usr/bin/google-chrome',
            '/usr/bin/chromium',
            '/usr/bin/chromium-browser'
          ],
          win32: [
            'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
          ]
        };
        
        const paths = commonPaths[process.platform] || [];
        for (const path of paths) {
          try {
            accessSync(path);
            executablePath = path;
            break;
          } catch {
            // Path doesn't exist, try next
          }
        }
      }
      
      const launchOptions = {
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
      };
      
      if (executablePath) {
        launchOptions.executablePath = executablePath;
        logger.debug('Using Chrome executable', { path: executablePath });
      } else {
        logger.warn('Chrome executable not found - puppeteer may fail. Set CHROME_EXECUTABLE_PATH env var.');
      }
      
      browser = await puppeteer.launch(launchOptions);
      const page = await browser.newPage();
      
      // Set content and wait for fonts/styles to load
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
      
      // Generate PDF
      pdfBuffer = await page.pdf({
        format: 'Letter',
        printBackground: true,
        margin: {
          top: '0.5in',
          right: '0.5in',
          bottom: '0.5in',
          left: '0.5in'
        }
      });
      
      await browser.close();
      
      logger.info('PDF generated successfully', { size: pdfBuffer.length });
    } catch (puppeteerError) {
      if (browser) {
        await browser.close().catch(e => logger.debug('Browser cleanup failed:', e.message));
      }
      
      logger.error('Puppeteer PDF generation failed', { error: puppeteerError.message });
      
      // Fallback: Return HTML as data URL if PDF generation fails
      logger.warn('Falling back to HTML data URL');
      const base64Html = Buffer.from(htmlContent).toString('base64');
      return `data:text/html;base64,${base64Html}`;
    }

    // Upload to IPFS if configured
    if (isIPFSConfigured()) {
      try {
        const testatorName = `${formData.testator?.firstName || ''} ${formData.testator?.lastName || ''}`.trim() || 'Will';
        const fileName = `will-${testatorName.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.pdf`;
        
        const ipfsResult = await uploadPDFToIPFS(pdfBuffer, fileName, {
          documentType: 'will',
          jurisdiction,
          testatorName
        });
        
        logger.info('Will PDF uploaded to IPFS', {
          ipfsHash: ipfsResult.ipfsHash,
          url: ipfsResult.url
        });
        
        return ipfsResult.url;
      } catch (ipfsError) {
        logger.error('IPFS upload failed, returning PDF as base64', { error: ipfsError.message });
        // Fallback: Return PDF as base64 data URL
        const base64Pdf = pdfBuffer.toString('base64');
        return `data:application/pdf;base64,${base64Pdf}`;
      }
    } else {
      // IPFS not configured, return PDF as base64 data URL
      logger.warn('IPFS not configured, returning PDF as base64 data URL');
      const base64Pdf = pdfBuffer.toString('base64');
      return `data:application/pdf;base64,${base64Pdf}`;
    }
  } catch (error) {
    logger.error('Failed to generate will PDF', { error: error.message });
    throw error;
  }
}

/**
 * Get jurisdiction-specific rules for wills
 */
export function getWillRules(jurisdiction) {
  return JURISDICTION_RULES[jurisdiction] || JURISDICTION_RULES.default;
}

// Helper functions
function formatMaritalStatus(status) {
  const statuses = {
    single: 'single/unmarried',
    married: 'married',
    divorced: 'divorced',
    widowed: 'widowed'
  };
  return statuses[status] || 'of unspecified marital status';
}

function formatAssetType(type) {
  const types = {
    real_estate: 'Real Estate',
    vehicle: 'Vehicle',
    bank_account: 'Bank Account',
    investment: 'Investment',
    crypto: 'Cryptocurrency',
    other: 'Other'
  };
  return types[type] || type;
}

export default { generateWillPDF, getWillRules };

