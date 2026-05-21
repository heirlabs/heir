/**
 * CPAVerifyProvider
 * 
 * Verifies CPA licenses using CPAverify.org - the official NASBA verification service.
 * Covers all US jurisdictions.
 */

import BaseProvider from './BaseProvider.js';
import { chromium } from 'playwright';
import { config } from '../config/index.js';

export default class CPAVerifyProvider extends BaseProvider {
  constructor() {
    super({
      name: 'cpaVerify',
      displayName: 'CPAverify (NASBA)',
      supportedTypes: ['cpa_license'],
      supportedJurisdictions: ['US'],
      rateLimit: config.rateLimits?.cpaVerify || { requests: 10, perSeconds: 60 }
    });
    
    this.baseUrl = 'https://cpaverify.org';
    this.searchUrl = 'https://cpaverify.org/search';
  }
  
  /**
   * Verify a CPA license
   */
  async verify(params) {
    const { licenseNumber, jurisdiction, applicantName } = params;
    
    // CPAverify only works for US
    if (jurisdiction.country !== 'US') {
      return this.manualReviewResult('CPAverify only supports US CPA licenses');
    }
    
    // Rate limit check
    try {
      this.checkRateLimit();
    } catch (error) {
      return this.manualReviewResult(error.message);
    }
    
    console.log(`[CPAVerifyProvider] Verifying CPA license: ${licenseNumber} in ${jurisdiction.state || 'US'}`);
    
    let browser = null;
    
    try {
      // Launch browser
      browser = await chromium.launch({
        headless: config.scraper.headless
      });
      
      const context = await browser.newContext({
        userAgent: config.scraper.userAgent
      });
      
      const page = await context.newPage();
      page.setDefaultTimeout(config.scraper.timeout);
      
      // Navigate to CPAverify
      await page.goto(this.baseUrl, { waitUntil: 'networkidle' });
      
      // Search by license number if state is provided
      if (jurisdiction.state) {
        // Use state-specific search
        const result = await this.searchByState(page, licenseNumber, jurisdiction.state, applicantName);
        return result;
      } else {
        // Use general search with name
        if (!applicantName?.lastName) {
          return this.manualReviewResult('State or applicant name required for CPAverify search');
        }
        const result = await this.searchByName(page, applicantName, licenseNumber);
        return result;
      }
      
    } catch (error) {
      console.error('[CPAVerifyProvider] Error:', error);
      
      // Determine if we should retry or escalate
      if (error.message.includes('timeout') || error.message.includes('navigation')) {
        return this.manualReviewResult(`CPAverify temporarily unavailable: ${error.message}`);
      }
      
      return this.failureResult(`Verification error: ${error.message}`, {
        error: error.message,
        stack: error.stack
      });
      
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }
  
  /**
   * Search CPAverify by state and license number
   */
  async searchByState(page, licenseNumber, state, applicantName) {
    try {
      // Navigate to state board page
      // CPAverify organizes by state board
      const stateUrl = `${this.baseUrl}/cpas`;
      await page.goto(stateUrl, { waitUntil: 'networkidle' });
      
      // Look for search form
      const searchForm = await page.$('form[action*="search"], form#search-form, input[name="license"], input[placeholder*="license"]');
      
      if (!searchForm) {
        // Try alternative search method
        return await this.alternativeSearch(page, licenseNumber, state, applicantName);
      }
      
      // Fill in license number
      const licenseInput = await page.$('input[name="license"], input[name="licenseNumber"], input[id*="license"]');
      if (licenseInput) {
        await licenseInput.fill(licenseNumber);
      }
      
      // Select state if dropdown exists
      const stateSelect = await page.$('select[name="state"], select[name="jurisdiction"]');
      if (stateSelect) {
        await stateSelect.selectOption({ value: state });
      }
      
      // Submit search
      const submitButton = await page.$('button[type="submit"], input[type="submit"]');
      if (submitButton) {
        await submitButton.click();
        await page.waitForLoadState('networkidle');
      }
      
      // Parse results
      return await this.parseSearchResults(page, licenseNumber, applicantName);
      
    } catch (error) {
      console.error('[CPAVerifyProvider] State search error:', error);
      return this.manualReviewResult(`State search failed: ${error.message}`);
    }
  }
  
  /**
   * Search CPAverify by name
   */
  async searchByName(page, applicantName, licenseNumber) {
    try {
      // Navigate to search page
      await page.goto(this.searchUrl, { waitUntil: 'networkidle' });
      
      // Look for name search fields
      const lastNameInput = await page.$('input[name="lastName"], input[name="last_name"], input[placeholder*="Last"]');
      const firstNameInput = await page.$('input[name="firstName"], input[name="first_name"], input[placeholder*="First"]');
      
      if (lastNameInput) {
        await lastNameInput.fill(applicantName.lastName);
      }
      
      if (firstNameInput && applicantName.firstName) {
        await firstNameInput.fill(applicantName.firstName);
      }
      
      // Submit search
      const submitButton = await page.$('button[type="submit"], input[type="submit"]');
      if (submitButton) {
        await submitButton.click();
        await page.waitForLoadState('networkidle');
      }
      
      // Parse results
      return await this.parseSearchResults(page, licenseNumber, applicantName);
      
    } catch (error) {
      console.error('[CPAVerifyProvider] Name search error:', error);
      return this.manualReviewResult(`Name search failed: ${error.message}`);
    }
  }
  
  /**
   * Alternative search method using direct URL patterns
   */
  async alternativeSearch(page, licenseNumber, state, applicantName) {
    // Some state boards have direct lookup URLs
    // This is a fallback when the standard search doesn't work
    
    console.log('[CPAVerifyProvider] Using alternative search method');
    
    // Try NASBA direct API if available
    const directUrl = `${this.baseUrl}/api/verify?license=${encodeURIComponent(licenseNumber)}&state=${encodeURIComponent(state)}`;
    
    try {
      const response = await page.goto(directUrl);
      const contentType = response?.headers()['content-type'] || '';
      
      if (contentType.includes('application/json')) {
        const jsonData = await page.evaluate(() => {
          try {
            return JSON.parse(document.body.innerText);
          } catch {
            return null;
          }
        });
        
        if (jsonData) {
          return this.parseApiResponse(jsonData, licenseNumber, applicantName);
        }
      }
    } catch (error) {
      console.log('[CPAVerifyProvider] Direct API not available');
    }
    
    // Escalate to manual review
    return this.manualReviewResult(
      'Automated CPAverify search unavailable. Please verify manually at cpaverify.org'
    );
  }
  
  /**
   * Parse search results from the page
   */
  async parseSearchResults(page, licenseNumber, applicantName) {
    try {
      // Wait for results to load
      await page.waitForSelector('.results, .search-results, table, [class*="result"]', { 
        timeout: 10000 
      }).catch(() => null);
      
      // Check for "no results" message
      const noResults = await page.$('.no-results, .not-found, [class*="empty"]');
      if (noResults) {
        const noResultsText = await noResults.textContent();
        if (noResultsText?.toLowerCase().includes('no') || noResultsText?.toLowerCase().includes('not found')) {
          return this.failureResult('No CPA license found matching the provided information');
        }
      }
      
      // Extract result data
      const resultData = await page.evaluate(() => {
        // Try to find structured data
        const result = {};
        
        // Look for common data patterns
        const getName = () => {
          const nameEl = document.querySelector('[class*="name"], .cpa-name, td:first-child');
          return nameEl?.textContent?.trim();
        };
        
        const getStatus = () => {
          const statusEl = document.querySelector('[class*="status"], .license-status');
          return statusEl?.textContent?.trim();
        };
        
        const getLicense = () => {
          const licenseEl = document.querySelector('[class*="license"], .license-number');
          return licenseEl?.textContent?.trim();
        };
        
        const getState = () => {
          const stateEl = document.querySelector('[class*="state"], [class*="jurisdiction"]');
          return stateEl?.textContent?.trim();
        };
        
        const getExpiry = () => {
          const expiryEl = document.querySelector('[class*="expir"], [class*="valid"]');
          return expiryEl?.textContent?.trim();
        };
        
        result.name = getName();
        result.status = getStatus();
        result.licenseNumber = getLicense();
        result.state = getState();
        result.expiryDate = getExpiry();
        
        // Get full page text as fallback
        result.pageText = document.body.innerText?.substring(0, 5000);
        
        return result;
      });
      
      // Validate the results
      if (!resultData.name && !resultData.status && !resultData.licenseNumber) {
        return this.manualReviewResult(
          'Could not parse CPAverify results. Manual verification required.',
          { pageText: resultData.pageText?.substring(0, 1000) }
        );
      }
      
      // Check if name matches (if provided)
      if (applicantName?.lastName && resultData.name) {
        if (!this.namesMatch(resultData.name, `${applicantName.firstName || ''} ${applicantName.lastName}`)) {
          return this.failureResult(
            `Name mismatch: Found "${resultData.name}" but expected "${applicantName.firstName} ${applicantName.lastName}"`,
            { foundData: resultData }
          );
        }
      }
      
      // Check license status
      const statusLower = (resultData.status || '').toLowerCase();
      const isActive = statusLower.includes('active') || 
                       statusLower.includes('current') || 
                       statusLower.includes('good standing');
      
      if (!isActive && resultData.status) {
        return this.failureResult(
          `CPA license status is not active: ${resultData.status}`,
          { foundData: resultData }
        );
      }
      
      // Parse expiry date if available
      let expiryDate = null;
      if (resultData.expiryDate) {
        const dateMatch = resultData.expiryDate.match(/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/);
        if (dateMatch) {
          expiryDate = new Date(dateMatch[0]);
          if (isNaN(expiryDate.getTime())) {
            expiryDate = null;
          }
        }
      }
      
      // Success!
      const verifiedData = {
        name: resultData.name,
        licenseStatus: resultData.status || 'active',
        expiryDate,
        additionalInfo: {
          state: resultData.state,
          verificationSource: 'cpaverify.org'
        }
      };
      
      return this.successResult(verifiedData, resultData);
      
    } catch (error) {
      console.error('[CPAVerifyProvider] Parse error:', error);
      return this.manualReviewResult(`Could not parse results: ${error.message}`);
    }
  }
  
  /**
   * Parse API response if available
   */
  parseApiResponse(jsonData, licenseNumber, applicantName) {
    try {
      // Handle different API response formats
      const data = jsonData.data || jsonData.result || jsonData;
      
      if (data.error || data.status === 'error') {
        return this.failureResult(data.message || 'API returned error');
      }
      
      if (!data.found && data.found !== undefined) {
        return this.failureResult('No CPA license found');
      }
      
      const verifiedData = {
        name: data.name || data.fullName || `${data.firstName} ${data.lastName}`,
        licenseStatus: data.status || data.licenseStatus || 'active',
        issueDate: data.issueDate ? new Date(data.issueDate) : undefined,
        expiryDate: data.expiryDate || data.expirationDate ? new Date(data.expiryDate || data.expirationDate) : undefined,
        firm: data.firm || data.employer,
        additionalInfo: {
          state: data.state || data.jurisdiction,
          verificationSource: 'cpaverify.org (API)'
        }
      };
      
      return this.successResult(verifiedData, jsonData);
      
    } catch (error) {
      return this.manualReviewResult(`Could not parse API response: ${error.message}`);
    }
  }
}

