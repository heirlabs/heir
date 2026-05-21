/**
 * StateBarProvider
 * 
 * Verifies attorney bar licenses using state bar association lookup sites.
 * Currently supports: California, New York, Texas, Florida
 */

import BaseProvider from './BaseProvider.js';
import { chromium } from 'playwright';
import { config } from '../config/index.js';

// State bar lookup configurations
const STATE_BAR_CONFIGS = {
  CA: {
    name: 'State Bar of California',
    url: 'https://apps.calbar.ca.gov/attorney/LicenseeSearch/QuickSearch',
    searchType: 'form'
  },
  NY: {
    name: 'New York Courts Attorney Search',
    url: 'https://iapps.courts.state.ny.us/attorneyservices/search',
    searchType: 'form'
  },
  TX: {
    name: 'State Bar of Texas',
    url: 'https://www.texasbar.com/AM/Template.cfm?Section=Find_A_Lawyer',
    searchType: 'form'
  },
  FL: {
    name: 'Florida Bar',
    url: 'https://www.floridabar.org/directories/find-mbr/',
    searchType: 'form'
  }
};

export default class StateBarProvider extends BaseProvider {
  constructor() {
    super({
      name: 'stateBar',
      displayName: 'State Bar Association',
      supportedTypes: ['bar_license'],
      supportedJurisdictions: ['US-CA', 'US-NY', 'US-TX', 'US-FL'],
      rateLimit: config.rateLimits?.stateBar || { requests: 5, perSeconds: 60 }
    });
    
    this.stateConfigs = STATE_BAR_CONFIGS;
  }
  
  /**
   * Check if we can verify for this jurisdiction
   */
  canVerify(credentialType, jurisdiction) {
    if (credentialType !== 'bar_license') return false;
    if (jurisdiction.country !== 'US') return false;
    
    return !!this.stateConfigs[jurisdiction.state];
  }
  
  /**
   * Verify a bar license
   */
  async verify(params) {
    const { licenseNumber, jurisdiction, applicantName } = params;
    
    // Check if we support this state
    const stateConfig = this.stateConfigs[jurisdiction.state];
    if (!stateConfig) {
      return this.manualReviewResult(
        `State bar verification not yet implemented for ${jurisdiction.state}`
      );
    }
    
    // Require either bar number or name
    if (!licenseNumber && !applicantName?.lastName) {
      return this.failureResult('Bar number or attorney name is required');
    }
    
    // Rate limit check
    try {
      this.checkRateLimit();
    } catch (error) {
      return this.manualReviewResult(error.message);
    }
    
    console.log(`[StateBarProvider] Verifying bar license in ${jurisdiction.state}: ${licenseNumber || applicantName?.lastName}`);
    
    // Route to state-specific handler
    switch (jurisdiction.state) {
      case 'CA':
        return this.verifyCaliforniaBar(licenseNumber, applicantName);
      case 'NY':
        return this.verifyNewYorkBar(licenseNumber, applicantName);
      case 'TX':
        return this.verifyTexasBar(licenseNumber, applicantName);
      case 'FL':
        return this.verifyFloridaBar(licenseNumber, applicantName);
      default:
        return this.manualReviewResult(`No handler for state: ${jurisdiction.state}`);
    }
  }
  
  /**
   * California State Bar verification
   */
  async verifyCaliforniaBar(barNumber, applicantName) {
    let browser = null;
    
    try {
      browser = await chromium.launch({ headless: config.scraper.headless });
      const context = await browser.newContext({ userAgent: config.scraper.userAgent });
      const page = await context.newPage();
      page.setDefaultTimeout(config.scraper.timeout);
      
      await page.goto(this.stateConfigs.CA.url, { waitUntil: 'networkidle' });
      
      // California State Bar search
      if (barNumber) {
        // Search by bar number
        const barNumberInput = await page.$('input[name="BarNumber"], input[id*="barNumber"], input[placeholder*="Bar Number"]');
        if (barNumberInput) {
          await barNumberInput.fill(barNumber.toString());
        }
      } else if (applicantName?.lastName) {
        // Search by name
        const lastNameInput = await page.$('input[name="LastName"], input[id*="lastName"]');
        if (lastNameInput) {
          await lastNameInput.fill(applicantName.lastName);
        }
        
        if (applicantName.firstName) {
          const firstNameInput = await page.$('input[name="FirstName"], input[id*="firstName"]');
          if (firstNameInput) {
            await firstNameInput.fill(applicantName.firstName);
          }
        }
      }
      
      // Submit search
      const searchButton = await page.$('input[type="submit"], button[type="submit"], input[value="Search"]');
      if (searchButton) {
        await searchButton.click();
        await page.waitForLoadState('networkidle');
      }
      
      // Parse results
      const result = await this.parseCaliforniaResults(page, barNumber, applicantName);
      return result;
      
    } catch (error) {
      console.error('[StateBarProvider] California verification error:', error);
      return this.manualReviewResult(`California bar verification failed: ${error.message}`);
    } finally {
      if (browser) await browser.close();
    }
  }
  
  /**
   * Parse California State Bar results
   */
  async parseCaliforniaResults(page, barNumber, applicantName) {
    try {
      await page.waitForTimeout(2000);
      
      // Check for results
      const resultData = await page.evaluate(() => {
        // Look for attorney details on the page
        const data = {};
        
        // California bar typically shows results in a specific format
        const nameEl = document.querySelector('.attorney-name, h1, h2, [class*="name"]');
        data.name = nameEl?.textContent?.trim();
        
        const statusEl = document.querySelector('.status, [class*="status"], td:contains("Status")');
        data.status = statusEl?.textContent?.trim();
        
        const barNumEl = document.querySelector('.bar-number, [class*="bar"], td:contains("Bar Number")');
        data.barNumber = barNumEl?.textContent?.trim();
        
        const admitDateEl = document.querySelector('.admit-date, [class*="admit"], td:contains("Admitted")');
        data.admitDate = admitDateEl?.textContent?.trim();
        
        // Get all text as fallback
        data.pageText = document.body.innerText?.substring(0, 3000);
        
        return data;
      });
      
      // Try to extract status from page text if not found in structured data
      if (!resultData.status && resultData.pageText) {
        if (resultData.pageText.toLowerCase().includes('active')) {
          resultData.status = 'Active';
        } else if (resultData.pageText.toLowerCase().includes('inactive')) {
          resultData.status = 'Inactive';
        } else if (resultData.pageText.toLowerCase().includes('suspended')) {
          resultData.status = 'Suspended';
        } else if (resultData.pageText.toLowerCase().includes('disbarred')) {
          resultData.status = 'Disbarred';
        }
      }
      
      // Check for "not found" indicators
      if (resultData.pageText?.toLowerCase().includes('no records found') ||
          resultData.pageText?.toLowerCase().includes('no results') ||
          resultData.pageText?.toLowerCase().includes('not found')) {
        return this.failureResult('No California bar record found');
      }
      
      // Validate name match if both provided
      if (applicantName?.lastName && resultData.name) {
        if (!this.namesMatch(resultData.name, `${applicantName.firstName || ''} ${applicantName.lastName}`)) {
          return this.failureResult(
            `Name mismatch: Found "${resultData.name}"`,
            { foundData: resultData }
          );
        }
      }
      
      // Check status
      const status = (resultData.status || '').toLowerCase();
      if (status.includes('disbarred') || status.includes('suspended')) {
        return this.failureResult(
          `Attorney is ${resultData.status}`,
          { foundData: resultData }
        );
      }
      
      if (!status.includes('active') && resultData.status) {
        return this.manualReviewResult(
          `Status is "${resultData.status}" - requires manual review`,
          { foundData: resultData }
        );
      }
      
      // Parse admission date
      let admitDate = null;
      if (resultData.admitDate) {
        const dateMatch = resultData.admitDate.match(/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/);
        if (dateMatch) {
          admitDate = new Date(dateMatch[0]);
        }
      }
      
      const verifiedData = {
        name: resultData.name,
        licenseStatus: resultData.status || 'Active',
        issueDate: admitDate,
        additionalInfo: {
          barNumber: resultData.barNumber || barNumber,
          state: 'California',
          verificationSource: 'calbar.ca.gov'
        }
      };
      
      return this.successResult(verifiedData, resultData);
      
    } catch (error) {
      return this.manualReviewResult(`Could not parse California bar results: ${error.message}`);
    }
  }
  
  /**
   * New York Bar verification
   */
  async verifyNewYorkBar(barNumber, applicantName) {
    let browser = null;
    
    try {
      browser = await chromium.launch({ headless: config.scraper.headless });
      const context = await browser.newContext({ userAgent: config.scraper.userAgent });
      const page = await context.newPage();
      page.setDefaultTimeout(config.scraper.timeout);
      
      await page.goto(this.stateConfigs.NY.url, { waitUntil: 'networkidle' });
      
      // New York attorney search
      if (applicantName?.lastName) {
        const lastNameInput = await page.$('input[name="lastName"], input[id*="lastName"], input[name="txtLastName"]');
        if (lastNameInput) {
          await lastNameInput.fill(applicantName.lastName);
        }
        
        if (applicantName.firstName) {
          const firstNameInput = await page.$('input[name="firstName"], input[id*="firstName"], input[name="txtFirstName"]');
          if (firstNameInput) {
            await firstNameInput.fill(applicantName.firstName);
          }
        }
      }
      
      // Submit search
      const searchButton = await page.$('input[type="submit"], button[type="submit"], input[value="Search"]');
      if (searchButton) {
        await searchButton.click();
        await page.waitForLoadState('networkidle');
      }
      
      // Generic result parsing
      return await this.parseGenericBarResults(page, barNumber, applicantName, 'New York');
      
    } catch (error) {
      console.error('[StateBarProvider] New York verification error:', error);
      return this.manualReviewResult(`New York bar verification failed: ${error.message}`);
    } finally {
      if (browser) await browser.close();
    }
  }
  
  /**
   * Texas Bar verification
   */
  async verifyTexasBar(barNumber, applicantName) {
    let browser = null;
    
    try {
      browser = await chromium.launch({ headless: config.scraper.headless });
      const context = await browser.newContext({ userAgent: config.scraper.userAgent });
      const page = await context.newPage();
      page.setDefaultTimeout(config.scraper.timeout);
      
      await page.goto(this.stateConfigs.TX.url, { waitUntil: 'networkidle' });
      
      // Texas bar search - often uses iframe or different form
      if (barNumber) {
        const barNumInput = await page.$('input[name*="bar"], input[id*="barNumber"]');
        if (barNumInput) {
          await barNumInput.fill(barNumber.toString());
        }
      }
      
      if (applicantName?.lastName) {
        const lastNameInput = await page.$('input[name*="lastName"], input[name*="last"], input[id*="lastName"]');
        if (lastNameInput) {
          await lastNameInput.fill(applicantName.lastName);
        }
      }
      
      // Submit search
      const searchButton = await page.$('input[type="submit"], button[type="submit"], button:has-text("Search")');
      if (searchButton) {
        await searchButton.click();
        await page.waitForLoadState('networkidle');
      }
      
      return await this.parseGenericBarResults(page, barNumber, applicantName, 'Texas');
      
    } catch (error) {
      console.error('[StateBarProvider] Texas verification error:', error);
      return this.manualReviewResult(`Texas bar verification failed: ${error.message}`);
    } finally {
      if (browser) await browser.close();
    }
  }
  
  /**
   * Florida Bar verification
   */
  async verifyFloridaBar(barNumber, applicantName) {
    let browser = null;
    
    try {
      browser = await chromium.launch({ headless: config.scraper.headless });
      const context = await browser.newContext({ userAgent: config.scraper.userAgent });
      const page = await context.newPage();
      page.setDefaultTimeout(config.scraper.timeout);
      
      await page.goto(this.stateConfigs.FL.url, { waitUntil: 'networkidle' });
      
      // Florida bar search
      if (barNumber) {
        const barNumInput = await page.$('input[name*="barNumber"], input[id*="barNumber"], input[name="mbrnum"]');
        if (barNumInput) {
          await barNumInput.fill(barNumber.toString());
        }
      }
      
      if (applicantName?.lastName) {
        const lastNameInput = await page.$('input[name*="lastName"], input[name*="lname"], input[id*="lastName"]');
        if (lastNameInput) {
          await lastNameInput.fill(applicantName.lastName);
        }
        
        if (applicantName.firstName) {
          const firstNameInput = await page.$('input[name*="firstName"], input[name*="fname"], input[id*="firstName"]');
          if (firstNameInput) {
            await firstNameInput.fill(applicantName.firstName);
          }
        }
      }
      
      // Submit search
      const searchButton = await page.$('input[type="submit"], button[type="submit"], button:has-text("Search"), input[value*="Search"]');
      if (searchButton) {
        await searchButton.click();
        await page.waitForLoadState('networkidle');
      }
      
      return await this.parseGenericBarResults(page, barNumber, applicantName, 'Florida');
      
    } catch (error) {
      console.error('[StateBarProvider] Florida verification error:', error);
      return this.manualReviewResult(`Florida bar verification failed: ${error.message}`);
    } finally {
      if (browser) await browser.close();
    }
  }
  
  /**
   * Generic bar results parser - works for most state bar sites
   */
  async parseGenericBarResults(page, barNumber, applicantName, stateName) {
    try {
      await page.waitForTimeout(2000);
      
      const resultData = await page.evaluate(() => {
        const data = {};
        
        // Try various common selectors
        const nameSelectors = ['.attorney-name', '.name', 'h1', 'h2', '.result-name', '[class*="name"]'];
        for (const sel of nameSelectors) {
          const el = document.querySelector(sel);
          if (el?.textContent?.trim()) {
            data.name = el.textContent.trim();
            break;
          }
        }
        
        // Status
        const statusMatch = document.body.innerText.match(/(status|standing)[:\s]*([\w\s]+)/i);
        if (statusMatch) {
          data.status = statusMatch[2].trim();
        }
        
        // Active indicator
        const pageText = document.body.innerText.toLowerCase();
        if (pageText.includes('active') || pageText.includes('good standing')) {
          data.isActive = true;
        }
        if (pageText.includes('inactive') || pageText.includes('suspended') || pageText.includes('disbarred')) {
          data.isActive = false;
        }
        
        // Bar number
        const barMatch = document.body.innerText.match(/(bar\s*(number|#|no)?)[:\s]*(\d+)/i);
        if (barMatch) {
          data.barNumber = barMatch[3];
        }
        
        // Admission date
        const dateMatch = document.body.innerText.match(/(admitted?|admission)[:\s]*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i);
        if (dateMatch) {
          data.admitDate = dateMatch[2];
        }
        
        data.pageText = document.body.innerText?.substring(0, 2000);
        
        return data;
      });
      
      // Check for not found
      if (resultData.pageText?.toLowerCase().includes('no records') ||
          resultData.pageText?.toLowerCase().includes('no results') ||
          resultData.pageText?.toLowerCase().includes('not found')) {
        return this.failureResult(`No ${stateName} bar record found`);
      }
      
      // Validate name match
      if (applicantName?.lastName && resultData.name) {
        if (!this.namesMatch(resultData.name, `${applicantName.firstName || ''} ${applicantName.lastName}`)) {
          return this.failureResult(`Name mismatch: Found "${resultData.name}"`, { foundData: resultData });
        }
      }
      
      // Check status
      if (resultData.isActive === false) {
        return this.failureResult(
          `Attorney status is not active: ${resultData.status || 'inactive/suspended'}`,
          { foundData: resultData }
        );
      }
      
      // Need confirmation of active status
      if (resultData.isActive !== true && !resultData.name) {
        return this.manualReviewResult(
          `Could not confirm ${stateName} bar status. Manual verification required.`,
          { pageText: resultData.pageText?.substring(0, 500) }
        );
      }
      
      // Parse admission date
      let admitDate = null;
      if (resultData.admitDate) {
        admitDate = new Date(resultData.admitDate);
        if (isNaN(admitDate.getTime())) admitDate = null;
      }
      
      const verifiedData = {
        name: resultData.name,
        licenseStatus: resultData.status || 'Active',
        issueDate: admitDate,
        additionalInfo: {
          barNumber: resultData.barNumber || barNumber,
          state: stateName,
          verificationSource: `${stateName} State Bar`
        }
      };
      
      return this.successResult(verifiedData, resultData);
      
    } catch (error) {
      return this.manualReviewResult(`Could not parse ${stateName} bar results: ${error.message}`);
    }
  }
}

