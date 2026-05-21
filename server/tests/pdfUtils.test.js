import { jest, describe, it, expect, beforeEach } from '@jest/globals';

const mockHtmlToPdf = jest.fn();

jest.unstable_mockModule('../services/pdfService.js', () => ({
  default: { htmlToPdf: mockHtmlToPdf }
}));

jest.unstable_mockModule('../utils/logger.js', () => ({
  createLogger: () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn()
  })
}));

const { escapeHtml, esc, htmlToPdfDataUrl } = await import('../generators/legal/pdfUtils.js');

describe('pdfUtils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('escapeHtml', () => {
    it('should escape ampersands', () => {
      expect(escapeHtml('AT&T')).toBe('AT&amp;T');
    });

    it('should escape angle brackets', () => {
      expect(escapeHtml('<script>alert("xss")</script>')).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    });

    it('should escape double quotes', () => {
      expect(escapeHtml('He said "hello"')).toBe('He said &quot;hello&quot;');
    });

    it('should escape single quotes', () => {
      expect(escapeHtml("it's")).toBe('it&#39;s');
    });

    it('should return empty string for null', () => {
      expect(escapeHtml(null)).toBe('');
    });

    it('should return empty string for undefined', () => {
      expect(escapeHtml(undefined)).toBe('');
    });

    it('should coerce numbers to string', () => {
      expect(escapeHtml(42)).toBe('42');
    });

    it('should handle empty string', () => {
      expect(escapeHtml('')).toBe('');
    });

    it('should handle strings with no special characters', () => {
      expect(escapeHtml('John Doe')).toBe('John Doe');
    });

    it('should handle all special chars in one string', () => {
      expect(escapeHtml('<div class="test">&\'end')).toBe(
        '&lt;div class=&quot;test&quot;&gt;&amp;&#39;end'
      );
    });
  });

  describe('esc', () => {
    it('should return escaped value when non-empty', () => {
      expect(esc('John <Doe>')).toBe('John &lt;Doe&gt;');
    });

    it('should return fallback when value is empty string', () => {
      expect(esc('', '_____')).toBe('_____');
    });

    it('should return fallback when value is null', () => {
      expect(esc(null, 'N/A')).toBe('N/A');
    });

    it('should return fallback when value is undefined', () => {
      expect(esc(undefined, 'default')).toBe('default');
    });

    it('should return empty string when no fallback and value is empty', () => {
      expect(esc('')).toBe('');
    });

    it('should return zero as a valid value', () => {
      expect(esc(0)).toBe('0');
    });
  });

  describe('htmlToPdfDataUrl', () => {
    it('should return a PDF data URL on success', async () => {
      const html = '<html><body>Test</body></html>';
      const pdfBuffer = Buffer.from('fake-pdf-content');
      mockHtmlToPdf.mockResolvedValue(pdfBuffer);

      const result = await htmlToPdfDataUrl(html, 'TestGenerator');

      expect(result).toBe(`data:application/pdf;base64,${pdfBuffer.toString('base64')}`);
      expect(mockHtmlToPdf).toHaveBeenCalledWith(html);
    });

    it('should fall back to HTML data URL when PDF generation fails', async () => {
      const html = '<html><body>Test</body></html>';
      mockHtmlToPdf.mockRejectedValue(new Error('Puppeteer not available'));

      const result = await htmlToPdfDataUrl(html, 'TestGenerator');

      expect(result).toBe(`data:text/html;base64,${Buffer.from(html).toString('base64')}`);
    });

    it('should use default generator name when not provided', async () => {
      mockHtmlToPdf.mockResolvedValue(Buffer.from('pdf'));
      const result = await htmlToPdfDataUrl('<html></html>');
      expect(result).toMatch(/^data:application\/pdf;base64,/);
    });
  });
});
