import puppeteer from 'puppeteer-core';
import { createLogger } from '../utils/logger.js';
import fs from 'fs';
import path from 'path';

const logger = createLogger('PdfService');

// Common chrome paths
const CHROME_PATHS = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Program Files/Google/Chrome/Application/chrome.exe',
  '/Program Files (x86)/Google/Chrome/Application/chrome.exe'
].filter(Boolean);

class PdfService {
  constructor() {
    this.browser = null;
  }

  getStatus() {
    const localExecutable = CHROME_PATHS.find((candidate) => fs.existsSync(candidate)) || null;
    return {
      configured: Boolean(localExecutable || process.env.BROWSER_WS_ENDPOINT),
      localExecutable,
      remoteEndpointConfigured: Boolean(process.env.BROWSER_WS_ENDPOINT),
      browserConnected: Boolean(this.browser)
    };
  }

  async getBrowser() {
    if (this.browser) return this.browser;

    let executablePath = null;
    for (const p of CHROME_PATHS) {
      if (fs.existsSync(p)) {
        executablePath = p;
        break;
      }
    }

    if (!executablePath) {
      // If no local chrome, check if we can connect to a remote instance
      // or throw clear error
      if (process.env.BROWSER_WS_ENDPOINT) {
        this.browser = await puppeteer.connect({
            browserWSEndpoint: process.env.BROWSER_WS_ENDPOINT
        });
        return this.browser;
      }
      throw new Error('Chrome executable not found. Please set CHROME_PATH environment variable.');
    }

    this.browser = await puppeteer.launch({
      executablePath,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });

    return this.browser;
  }

  /**
   * Convert HTML to PDF Buffer
   * @param {string} html 
   * @returns {Promise<Buffer>}
   */
  async htmlToPdf(html, options = {}) {
    let page = null;
    try {
      const browser = await this.getBrowser();
      page = await browser.newPage();
      
      await page.setContent(html, { waitUntil: 'networkidle0' });
      const pdfBuffer = await page.pdf({
        printBackground: true,
        format: 'Letter',
        margin: {
          top: '0.5in',
          bottom: '0.5in',
          left: '0.5in',
          right: '0.5in'
        },
        ...options
      });

      return Buffer.from(pdfBuffer);
    } catch (error) {
      logger.error('PDF generation failed', { error: error.message });
      throw error;
    } finally {
      if (page) await page.close();
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

export default new PdfService();
