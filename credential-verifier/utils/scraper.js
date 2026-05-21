/**
 * Scraper Utilities
 * 
 * Common utilities for web scraping with Playwright.
 */

import { chromium } from 'playwright';
import { config } from '../config/index.js';

/**
 * Create a configured browser instance
 */
export async function createBrowser(options = {}) {
  return chromium.launch({
    headless: options.headless ?? config.scraper.headless,
    ...options
  });
}

/**
 * Create a configured browser context
 */
export async function createContext(browser, options = {}) {
  return browser.newContext({
    userAgent: options.userAgent ?? config.scraper.userAgent,
    viewport: { width: 1280, height: 720 },
    ...options
  });
}

/**
 * Create a configured page
 */
export async function createPage(context, options = {}) {
  const page = await context.newPage();
  page.setDefaultTimeout(options.timeout ?? config.scraper.timeout);
  return page;
}

/**
 * High-level scraper wrapper
 * Handles browser lifecycle and error handling
 */
export async function withBrowser(fn, options = {}) {
  let browser = null;
  
  try {
    browser = await createBrowser(options);
    const context = await createContext(browser, options);
    const page = await createPage(context, options);
    
    return await fn(page, context, browser);
    
  } finally {
    if (browser) {
      await browser.close().catch(console.error);
    }
  }
}

/**
 * Wait for an element with multiple selector options
 * Returns the first matching selector
 */
export async function waitForAny(page, selectors, options = {}) {
  const timeout = options.timeout ?? 10000;
  const startTime = Date.now();
  
  while (Date.now() - startTime < timeout) {
    for (const selector of selectors) {
      const element = await page.$(selector);
      if (element) {
        return { element, selector };
      }
    }
    await page.waitForTimeout(100);
  }
  
  return { element: null, selector: null };
}

/**
 * Fill a form field, trying multiple selectors
 */
export async function fillField(page, selectors, value) {
  for (const selector of selectors) {
    const element = await page.$(selector);
    if (element) {
      await element.fill(value);
      return true;
    }
  }
  return false;
}

/**
 * Click a button, trying multiple selectors
 */
export async function clickButton(page, selectors) {
  for (const selector of selectors) {
    const element = await page.$(selector);
    if (element) {
      await element.click();
      return true;
    }
  }
  return false;
}

/**
 * Select from dropdown, trying multiple selectors
 */
export async function selectOption(page, selectors, value) {
  for (const selector of selectors) {
    const element = await page.$(selector);
    if (element) {
      const tagName = await element.evaluate(el => el.tagName.toLowerCase());
      if (tagName === 'select') {
        try {
          await element.selectOption({ value });
          return true;
        } catch {
          // Try by label
          try {
            await element.selectOption({ label: value });
            return true;
          } catch {
            continue;
          }
        }
      }
    }
  }
  return false;
}

/**
 * Extract text from page using multiple selectors
 */
export async function extractText(page, selectors) {
  for (const selector of selectors) {
    const element = await page.$(selector);
    if (element) {
      const text = await element.textContent();
      if (text?.trim()) {
        return text.trim();
      }
    }
  }
  return null;
}

/**
 * Check if page indicates "not found" or "no results"
 */
export async function checkNotFound(page) {
  const indicators = [
    '.no-results',
    '.not-found',
    '[class*="empty"]',
    '[class*="no-match"]'
  ];
  
  for (const selector of indicators) {
    const element = await page.$(selector);
    if (element) {
      const text = await element.textContent();
      if (text?.toLowerCase().match(/no\s*(results?|records?|match|found)/)) {
        return true;
      }
    }
  }
  
  // Check full page text
  const pageText = await page.evaluate(() => document.body.innerText?.toLowerCase());
  if (pageText?.match(/no\s*(results?|records?)\s*found/)) {
    return true;
  }
  
  return false;
}

/**
 * Take a screenshot for debugging
 */
export async function takeDebugScreenshot(page, name) {
  if (config.nodeEnv === 'development') {
    const timestamp = Date.now();
    await page.screenshot({ 
      path: `./debug-screenshots/${name}-${timestamp}.png`,
      fullPage: true 
    }).catch(console.error);
  }
}

/**
 * Extract structured data from a results table
 */
export async function extractTableData(page, tableSelector) {
  return page.evaluate((selector) => {
    const table = document.querySelector(selector);
    if (!table) return [];
    
    const rows = [];
    const headerCells = table.querySelectorAll('thead th, tr:first-child th, tr:first-child td');
    const headers = Array.from(headerCells).map(cell => 
      cell.textContent?.trim().toLowerCase().replace(/\s+/g, '_')
    );
    
    const dataRows = table.querySelectorAll('tbody tr, tr:not(:first-child)');
    dataRows.forEach(row => {
      const cells = row.querySelectorAll('td');
      const rowData = {};
      
      cells.forEach((cell, index) => {
        const key = headers[index] || `col_${index}`;
        rowData[key] = cell.textContent?.trim();
      });
      
      if (Object.values(rowData).some(v => v)) {
        rows.push(rowData);
      }
    });
    
    return rows;
  }, tableSelector);
}

export default {
  createBrowser,
  createContext,
  createPage,
  withBrowser,
  waitForAny,
  fillField,
  clickButton,
  selectOption,
  extractText,
  checkNotFound,
  takeDebugScreenshot,
  extractTableData
};

