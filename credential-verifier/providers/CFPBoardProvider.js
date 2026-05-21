/**
 * CFPBoardProvider
 * 
 * Verifies CFP® (Certified Financial Planner) certifications using the 
 * CFP Board's official lookup at letsmakeaplan.org
 */

import BaseProvider from './BaseProvider.js';
import { chromium } from 'playwright';
import { config } from '../config/index.js';

export default class CFPBoardProvider extends BaseProvider {
  constructor() {
    super({
      name: 'cfpBoard',
      displayName: 'CFP Board',
      supportedTypes: ['cfp_certification'],
      supportedJurisdictions: ['US'],
      rateLimit: config.rateLimits?.cfpBoard || { requests: 10, perSeconds: 60 }
    });
    
    this.baseUrl = 'https://www.letsmakeaplan.org';
    this.searchUrl = 'https://www.letsmakeaplan.org/find-a-cfp-professional';
  }
  
  /**
   * Verify a CFP certification
   */
  async verify(params) {
    const { licenseNumber, jurisdiction, applicantName } = params;
    
    // CFP Board lookup primarily works for US
    if (jurisdiction.country !== 'US') {
      return this.manualReviewResult('CFP Board lookup primarily supports US CFP professionals');
    }
    
    // Require either certification number or name
    if (!licenseNumber && !applicantName?.lastName) {
      return this.failureResult('CFP certification number or applicant name is required');
    }
    
    // Rate limit check
    try {
      this.checkRateLimit();
    } catch (error) {
      return this.manualReviewResult(error.message);
    }
    
    console.log(`[CFPBoardProvider] Verifying CFP certification: ${licenseNumber || applicantName?.lastName}`);
    
    let browser = null;
    
    try {
      browser = await chromium.launch({
        headless: config.scraper.headless
      });
      
      const context = await browser.newContext({
        userAgent: config.scraper.userAgent
      });
      
      const page = await context.newPage();
      page.setDefaultTimeout(config.scraper.timeout);
      
      // Navigate to CFP Board lookup
      await page.goto(this.searchUrl, { waitUntil: 'networkidle' });
      
      // Perform search
      const result = await this.searchCFP(page, licenseNumber, applicantName, jurisdiction.state);
      
      return result;
      
    } catch (error) {
      console.error('[CFPBoardProvider] Error:', error);
      
      if (error.message.includes('timeout') || error.message.includes('navigation')) {
        return this.manualReviewResult(`CFP Board temporarily unavailable: ${error.message}`);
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
   * Search for CFP professional
   */
  async searchCFP(page, certNumber, applicantName, state) {
    try {
      // Wait for page to be interactive
      await page.waitForLoadState('domcontentloaded');
      
      // Look for search form elements
      // CFP Board site structure may vary
      
      // Try searching by name first (more reliable on this site)
      if (applicantName?.lastName) {
        // Look for name search fields
        const lastNameInput = await page.$('input[name*="last"], input[placeholder*="Last"], input[id*="lastName"]');
        const firstNameInput = await page.$('input[name*="first"], input[placeholder*="First"], input[id*="firstName"]');
        
        if (lastNameInput) {
          await lastNameInput.fill(applicantName.lastName);
          
          if (firstNameInput && applicantName.firstName) {
            await firstNameInput.fill(applicantName.firstName);
          }
        }
      }
      
      // If state is provided, try to set it
      if (state) {
        const stateInput = await page.$('select[name*="state"], select[id*="state"], input[name*="location"]');
        if (stateInput) {
          const tagName = await stateInput.evaluate(el => el.tagName.toLowerCase());
          if (tagName === 'select') {
            await stateInput.selectOption({ value: state }).catch(() => {
              // Try by label if value doesn't work
              const stateNames = {
                'CA': 'California', 'NY': 'New York', 'TX': 'Texas', 'FL': 'Florida',
                'IL': 'Illinois', 'PA': 'Pennsylvania', 'OH': 'Ohio', 'GA': 'Georgia'
              };
              return stateInput.selectOption({ label: stateNames[state] || state });
            });
          } else {
            await stateInput.fill(state);
          }
        }
      }
      
      // Submit search
      const searchButton = await page.$('button[type="submit"], input[type="submit"], button:has-text("Search"), button:has-text("Find")');
      if (searchButton) {
        await searchButton.click();
        await page.waitForLoadState('networkidle');
      }
      
      // Wait for results
      await page.waitForTimeout(2000); // Allow time for results to render
      
      // Parse results
      return await this.parseResults(page, certNumber, applicantName);
      
    } catch (error) {
      console.error('[CFPBoardProvider] Search error:', error);
      return this.manualReviewResult(`Search failed: ${error.message}`);
    }
  }
  
  /**
   * Parse search results
   */
  async parseResults(page, certNumber, applicantName) {
    try {
      // Check for no results
      const noResults = await page.$('.no-results, [class*="empty"], [class*="not-found"]');
      if (noResults) {
        const text = await noResults.textContent();
        if (text?.toLowerCase().includes('no') || text?.toLowerCase().includes('not found')) {
          return this.failureResult('No CFP professional found matching the search criteria');
        }
      }
      
      // Look for result cards/rows
      const resultSelector = '.result-card, .professional-card, .cfp-result, [class*="result"], table tbody tr';
      await page.waitForSelector(resultSelector, { timeout: 5000 }).catch(() => null);
      
      // Extract data from results
      const results = await page.evaluate(() => {
        const items = [];
        
        // Try various selectors for result items
        const cards = document.querySelectorAll('.result-card, .professional-card, .cfp-result, [class*="result-item"]');
        
        cards.forEach(card => {
          const item = {};
          
          // Extract name
          const nameEl = card.querySelector('h2, h3, .name, [class*="name"]');
          item.name = nameEl?.textContent?.trim();
          
          // Extract credentials/status
          const credEl = card.querySelector('.credentials, .status, [class*="credential"]');
          item.credentials = credEl?.textContent?.trim();
          
          // Extract certification number if visible
          const certEl = card.querySelector('.cert-number, [class*="certification"], [class*="id"]');
          item.certNumber = certEl?.textContent?.trim();
          
          // Extract location
          const locEl = card.querySelector('.location, .city, [class*="location"]');
          item.location = locEl?.textContent?.trim();
          
          // Extract firm
          const firmEl = card.querySelector('.firm, .company, [class*="firm"]');
          item.firm = firmEl?.textContent?.trim();
          
          if (item.name) {
            items.push(item);
          }
        });
        
        // If no cards found, try table format
        if (items.length === 0) {
          const rows = document.querySelectorAll('table tbody tr');
          rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 2) {
              items.push({
                name: cells[0]?.textContent?.trim(),
                credentials: cells[1]?.textContent?.trim(),
                location: cells[2]?.textContent?.trim(),
                firm: cells[3]?.textContent?.trim()
              });
            }
          });
        }
        
        return items;
      });
      
      if (results.length === 0) {
        // Get page text for manual review
        const pageText = await page.evaluate(() => document.body.innerText?.substring(0, 2000));
        
        // Check if page contains CFP certification indicator
        if (pageText?.includes('CFP®') || pageText?.includes('CERTIFIED FINANCIAL PLANNER')) {
          return this.manualReviewResult(
            'Found CFP information but could not parse structured data. Manual verification recommended.',
            { pageText: pageText?.substring(0, 500) }
          );
        }
        
        return this.failureResult('No results found for CFP search');
      }
      
      // Find matching result
      let matchingResult = null;
      
      if (applicantName?.lastName) {
        // Try to find exact or close match by name
        matchingResult = results.find(r => {
          if (!r.name) return false;
          return this.namesMatch(r.name, `${applicantName.firstName || ''} ${applicantName.lastName}`);
        });
      }
      
      // If no name match and cert number provided, try that
      if (!matchingResult && certNumber) {
        matchingResult = results.find(r => 
          r.certNumber && r.certNumber.includes(certNumber)
        );
      }
      
      // Default to first result if only one found
      if (!matchingResult && results.length === 1) {
        matchingResult = results[0];
      }
      
      if (!matchingResult) {
        return this.manualReviewResult(
          `Found ${results.length} CFP professionals but could not confirm match. Manual verification required.`,
          { foundResults: results.slice(0, 5) }
        );
      }
      
      // Verify credentials indicate CFP status
      const credText = (matchingResult.credentials || '').toLowerCase();
      const isCFP = credText.includes('cfp') || 
                    credText.includes('certified financial planner') ||
                    matchingResult.name?.includes('CFP');
      
      if (!isCFP) {
        return this.failureResult(
          'Professional found but CFP® certification not confirmed',
          { foundData: matchingResult }
        );
      }
      
      // Success!
      const verifiedData = {
        name: matchingResult.name?.replace(/,?\s*CFP®?/gi, '').trim(),
        licenseStatus: 'active', // If found on letsmakeaplan, they're active
        firm: matchingResult.firm,
        additionalInfo: {
          location: matchingResult.location,
          credentials: matchingResult.credentials,
          verificationSource: 'letsmakeaplan.org'
        }
      };
      
      return this.successResult(verifiedData, matchingResult);
      
    } catch (error) {
      console.error('[CFPBoardProvider] Parse error:', error);
      return this.manualReviewResult(`Could not parse results: ${error.message}`);
    }
  }
}

