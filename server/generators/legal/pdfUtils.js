/**
 * Shared PDF generation utilities for legal document generators.
 * Provides HTML escaping and HTML-to-PDF conversion with fallback.
 */
import PdfService from '../../services/pdfService.js';
import { createLogger } from '../../utils/logger.js';

const logger = createLogger('PdfUtils');

/**
 * Escape HTML special characters to prevent broken PDF rendering.
 * User input interpolated into HTML templates must be escaped.
 * @param {*} value - Value to escape (coerced to string)
 * @returns {string} HTML-safe string
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Shorthand: escape value, return fallback if empty.
 * @param {*} value - Value to escape
 * @param {string} fallback - Fallback string if value is empty
 * @returns {string}
 */
export function esc(value, fallback = '') {
  const escaped = escapeHtml(value);
  return escaped || fallback;
}

/**
 * Convert an HTML string to a PDF data URL.
 * Falls back to returning the HTML as a base64 data URL if PDF generation fails.
 *
 * @param {string} html - Complete HTML document string
 * @param {string} generatorName - Name of the calling generator (for logging)
 * @returns {Promise<string>} Data URL (application/pdf or text/html fallback)
 */
export async function htmlToPdfDataUrl(html, generatorName = 'LegalGenerator') {
  try {
    const pdfBuffer = await PdfService.htmlToPdf(html);
    const base64Pdf = pdfBuffer.toString('base64');
    return `data:application/pdf;base64,${base64Pdf}`;
  } catch (error) {
    logger.error(`${generatorName}: PDF generation failed, falling back to HTML`, {
      error: error.message
    });
    const base64Html = Buffer.from(html).toString('base64');
    return `data:text/html;base64,${base64Html}`;
  }
}
