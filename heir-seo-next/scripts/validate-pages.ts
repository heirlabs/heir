#!/usr/bin/env tsx

import { chromium, Browser, Page } from 'playwright';
import { generatePrioritizedRoutes, getTopPriorityRoutes, PagePriority } from '../app/[locale]/[slug]/generate-pages';
import { parseSlug } from '../lib/routing';
import fs from 'fs/promises';
import path from 'path';

/**
 * Page validation result
 */
interface PageValidationResult {
  url: string;
  slug: string;
  locale: string;
  timestamp: string;
  performance: {
    loadTime: number;
    domContentLoaded: number;
    lighthouse?: {
      performance: number;
      accessibility: number;
      bestPractices: number;
      seo: number;
    };
  };
  seo: {
    title: string;
    titleLength: number;
    description: string;
    descriptionLength: number;
    h1Count: number;
    h1Text: string;
    canonicalUrl: string;
    hreflangLinks: string[];
    metaRobots: string;
    openGraphTags: Record<string, string>;
    schemaMarkup: string[];
  };
  accessibility: {
    missingAltText: number;
    headingStructure: boolean;
    colorContrast: boolean;
    ariaLabels: boolean;
  };
  content: {
    wordCount: number;
    uniqueContent: boolean;
    duplicateContent: string[];
    internalLinks: number;
    externalLinks: number;
  };
  technical: {
    statusCode: number;
    responseTime: number;
    mobileResponsive: boolean;
    httpsEnabled: boolean;
    noIndexErrors: string[];
  };
  errors: string[];
  warnings: string[];
  score: number; // Overall score 0-100
}

/**
 * Validation configuration
 */
interface ValidationConfig {
  baseUrl: string;
  timeout: number;
  concurrent: number;
  includePerformance: boolean;
  includeLighthouse: boolean;
  outputPath: string;
  maxPages?: number;
  priorityFilter?: PagePriority[];
}

/**
 * Page validator class
 */
export class PageValidator {
  private browser: Browser | null = null;
  private results: PageValidationResult[] = [];
  
  constructor(private config: ValidationConfig) {}

  /**
   * Initialize browser for validation
   */
  async init(): Promise<void> {
    this.browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage']
    });
  }

  /**
   * Close browser
   */
  async cleanup(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Get routes to validate based on configuration
   */
  private getRoutesToValidate(): Array<{ locale: string; slug: string; url: string }> {
    let routes;
    
    if (this.config.maxPages) {
      routes = getTopPriorityRoutes(this.config.maxPages);
    } else {
      routes = generatePrioritizedRoutes();
    }

    if (this.config.priorityFilter) {
      routes = routes.filter(route => this.config.priorityFilter!.includes(route.priority));
    }

    return routes.map(route => ({
      locale: route.locale,
      slug: route.slug,
      url: `${this.config.baseUrl}/${route.locale}/${route.slug}`
    }));
  }

  /**
   * Validate a single page
   */
  private async validatePage(page: Page, routeInfo: { locale: string; slug: string; url: string }): Promise<PageValidationResult> {
    const startTime = Date.now();
    const result: PageValidationResult = {
      url: routeInfo.url,
      slug: routeInfo.slug,
      locale: routeInfo.locale,
      timestamp: new Date().toISOString(),
      performance: { loadTime: 0, domContentLoaded: 0 },
      seo: {
        title: '',
        titleLength: 0,
        description: '',
        descriptionLength: 0,
        h1Count: 0,
        h1Text: '',
        canonicalUrl: '',
        hreflangLinks: [],
        metaRobots: '',
        openGraphTags: {},
        schemaMarkup: []
      },
      accessibility: {
        missingAltText: 0,
        headingStructure: false,
        colorContrast: true,
        ariaLabels: true
      },
      content: {
        wordCount: 0,
        uniqueContent: true,
        duplicateContent: [],
        internalLinks: 0,
        externalLinks: 0
      },
      technical: {
        statusCode: 0,
        responseTime: 0,
        mobileResponsive: true,
        httpsEnabled: true,
        noIndexErrors: []
      },
      errors: [],
      warnings: [],
      score: 0
    };

    try {
      // Navigate to page
      const response = await page.goto(routeInfo.url, { 
        waitUntil: 'domcontentloaded',
        timeout: this.config.timeout 
      });

      const loadTime = Date.now() - startTime;
      result.performance.loadTime = loadTime;
      result.technical.statusCode = response?.status() || 0;
      result.technical.responseTime = loadTime;

      if (result.technical.statusCode !== 200) {
        result.errors.push(`HTTP ${result.technical.statusCode}: Page not accessible`);
        return result;
      }

      // Wait for page to be fully loaded
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {
        result.warnings.push('Page did not reach networkidle state within 5s');
      });

      // Extract SEO data
      await this.extractSEOData(page, result);

      // Extract accessibility data
      await this.extractAccessibilityData(page, result);

      // Extract content data
      await this.extractContentData(page, result);

      // Validate mobile responsiveness
      await this.validateMobileResponsiveness(page, result);

      // Calculate overall score
      result.score = this.calculateScore(result);

    } catch (error) {
      result.errors.push(`Validation failed: ${error.message}`);
      result.score = 0;
    }

    return result;
  }

  /**
   * Extract SEO-related data
   */
  private async extractSEOData(page: Page, result: PageValidationResult): Promise<void> {
    try {
      // Title
      result.seo.title = await page.title();
      result.seo.titleLength = result.seo.title.length;

      if (result.seo.titleLength < 30) {
        result.warnings.push('Title is too short (< 30 characters)');
      } else if (result.seo.titleLength > 60) {
        result.warnings.push('Title is too long (> 60 characters)');
      }

      // Meta description
      const description = await page.locator('meta[name="description"]').getAttribute('content');
      result.seo.description = description || '';
      result.seo.descriptionLength = result.seo.description.length;

      if (result.seo.descriptionLength < 120) {
        result.warnings.push('Meta description is too short (< 120 characters)');
      } else if (result.seo.descriptionLength > 160) {
        result.warnings.push('Meta description is too long (> 160 characters)');
      }

      // H1 tags
      const h1Elements = await page.locator('h1');
      result.seo.h1Count = await h1Elements.count();
      
      if (result.seo.h1Count === 0) {
        result.errors.push('No H1 tag found');
      } else if (result.seo.h1Count > 1) {
        result.warnings.push('Multiple H1 tags found');
      } else {
        result.seo.h1Text = await h1Elements.first().textContent() || '';
      }

      // Canonical URL
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      result.seo.canonicalUrl = canonical || '';

      if (!result.seo.canonicalUrl) {
        result.warnings.push('No canonical URL specified');
      }

      // Hreflang links
      const hreflangElements = await page.locator('link[rel="alternate"][hreflang]');
      const hreflangCount = await hreflangElements.count();
      
      for (let i = 0; i < hreflangCount; i++) {
        const hreflang = await hreflangElements.nth(i).getAttribute('hreflang');
        const href = await hreflangElements.nth(i).getAttribute('href');
        if (hreflang && href) {
          result.seo.hreflangLinks.push(`${hreflang}: ${href}`);
        }
      }

      // Meta robots
      const metaRobots = await page.locator('meta[name="robots"]').getAttribute('content');
      result.seo.metaRobots = metaRobots || '';

      // Open Graph tags
      const ogTags = await page.locator('meta[property^="og:"]');
      const ogCount = await ogTags.count();
      
      for (let i = 0; i < ogCount; i++) {
        const property = await ogTags.nth(i).getAttribute('property');
        const content = await ogTags.nth(i).getAttribute('content');
        if (property && content) {
          result.seo.openGraphTags[property] = content;
        }
      }

      // Schema markup
      const scriptElements = await page.locator('script[type="application/ld+json"]');
      const scriptCount = await scriptElements.count();
      
      for (let i = 0; i < scriptCount; i++) {
        const scriptContent = await scriptElements.nth(i).textContent();
        if (scriptContent) {
          try {
            const schema = JSON.parse(scriptContent);
            result.seo.schemaMarkup.push(schema['@type'] || 'Unknown');
          } catch (e) {
            result.warnings.push('Invalid JSON-LD schema markup found');
          }
        }
      }

    } catch (error) {
      result.errors.push(`SEO extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract accessibility data
   */
  private async extractAccessibilityData(page: Page, result: PageValidationResult): Promise<void> {
    try {
      // Missing alt text
      const images = await page.locator('img');
      const imageCount = await images.count();
      let missingAltCount = 0;

      for (let i = 0; i < imageCount; i++) {
        const alt = await images.nth(i).getAttribute('alt');
        if (!alt || alt.trim() === '') {
          missingAltCount++;
        }
      }
      result.accessibility.missingAltText = missingAltCount;

      // Heading structure
      const headings = await page.locator('h1, h2, h3, h4, h5, h6');
      const headingCount = await headings.count();
      
      if (headingCount > 0) {
        const firstHeading = await headings.first();
        const tagName = await firstHeading.evaluate(el => el.tagName.toLowerCase());
        result.accessibility.headingStructure = tagName === 'h1';
      }

      // ARIA labels for interactive elements
      const interactiveElements = await page.locator('button, input, select, textarea, [role="button"]');
      const interactiveCount = await interactiveElements.count();
      let missingAriaCount = 0;

      for (let i = 0; i < interactiveCount; i++) {
        const ariaLabel = await interactiveElements.nth(i).getAttribute('aria-label');
        const ariaLabelledBy = await interactiveElements.nth(i).getAttribute('aria-labelledby');
        const text = await interactiveElements.nth(i).textContent();
        
        if (!ariaLabel && !ariaLabelledBy && (!text || text.trim() === '')) {
          missingAriaCount++;
        }
      }
      
      result.accessibility.ariaLabels = missingAriaCount === 0;

    } catch (error) {
      result.errors.push(`Accessibility extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract content data
   */
  private async extractContentData(page: Page, result: PageValidationResult): Promise<void> {
    try {
      // Word count
      const bodyText = await page.locator('body').textContent();
      const words = bodyText?.split(/\s+/).filter(word => word.length > 0) || [];
      result.content.wordCount = words.length;

      if (result.content.wordCount < 500) {
        result.warnings.push('Low word count (< 500 words)');
      }

      // Internal and external links
      const links = await page.locator('a[href]');
      const linkCount = await links.count();
      let internalLinks = 0;
      let externalLinks = 0;

      for (let i = 0; i < linkCount; i++) {
        const href = await links.nth(i).getAttribute('href');
        if (href) {
          if (href.startsWith('/') || href.includes(this.config.baseUrl)) {
            internalLinks++;
          } else if (href.startsWith('http')) {
            externalLinks++;
          }
        }
      }

      result.content.internalLinks = internalLinks;
      result.content.externalLinks = externalLinks;

    } catch (error) {
      result.errors.push(`Content extraction failed: ${error.message}`);
    }
  }

  /**
   * Validate mobile responsiveness
   */
  private async validateMobileResponsiveness(page: Page, result: PageValidationResult): Promise<void> {
    try {
      // Test mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });
      await page.waitForTimeout(1000);

      // Check if content is visible and not overflowing
      const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
      result.technical.mobileResponsive = bodyWidth <= 375;

      if (!result.technical.mobileResponsive) {
        result.warnings.push('Content may overflow on mobile devices');
      }

    } catch (error) {
      result.warnings.push(`Mobile responsiveness check failed: ${error.message}`);
    }
  }

  /**
   * Calculate overall score
   */
  private calculateScore(result: PageValidationResult): number {
    let score = 100;

    // Deduct points for errors (more severe)
    score -= result.errors.length * 15;

    // Deduct points for warnings (less severe)
    score -= result.warnings.length * 5;

    // SEO factors
    if (result.seo.title.length < 30 || result.seo.title.length > 60) score -= 10;
    if (result.seo.description.length < 120 || result.seo.description.length > 160) score -= 10;
    if (result.seo.h1Count !== 1) score -= 10;
    if (!result.seo.canonicalUrl) score -= 5;
    if (result.seo.hreflangLinks.length === 0) score -= 5;

    // Performance factors
    if (result.performance.loadTime > 3000) score -= 15;
    if (result.performance.loadTime > 2000) score -= 10;

    // Accessibility factors
    if (result.accessibility.missingAltText > 0) score -= 10;
    if (!result.accessibility.headingStructure) score -= 10;
    if (!result.accessibility.ariaLabels) score -= 5;

    // Content factors
    if (result.content.wordCount < 300) score -= 15;
    if (result.content.wordCount < 500) score -= 10;

    return Math.max(0, score);
  }

  /**
   * Validate multiple pages concurrently
   */
  async validatePages(): Promise<PageValidationResult[]> {
    if (!this.browser) {
      throw new Error('Browser not initialized. Call init() first.');
    }

    const routes = this.getRoutesToValidate();
    console.log(`Validating ${routes.length} pages...`);

    // Process pages in batches
    const batchSize = this.config.concurrent;
    const batches: typeof routes[] = [];
    
    for (let i = 0; i < routes.length; i += batchSize) {
      batches.push(routes.slice(i, i + batchSize));
    }

    for (const [batchIndex, batch] of batches.entries()) {
      console.log(`Processing batch ${batchIndex + 1}/${batches.length} (${batch.length} pages)`);
      
      const batchPromises = batch.map(async (routeInfo) => {
        const context = await this.browser!.newContext();
        const page = await context.newPage();
        
        try {
          const result = await this.validatePage(page, routeInfo);
          console.log(`✓ ${routeInfo.url} (Score: ${result.score})`);
          return result;
        } catch (error) {
          console.error(`✗ ${routeInfo.url}: ${error.message}`);
          return {
            ...routeInfo,
            timestamp: new Date().toISOString(),
            performance: { loadTime: 0, domContentLoaded: 0 },
            seo: { title: '', titleLength: 0, description: '', descriptionLength: 0, h1Count: 0, h1Text: '', canonicalUrl: '', hreflangLinks: [], metaRobots: '', openGraphTags: {}, schemaMarkup: [] },
            accessibility: { missingAltText: 0, headingStructure: false, colorContrast: true, ariaLabels: true },
            content: { wordCount: 0, uniqueContent: true, duplicateContent: [], internalLinks: 0, externalLinks: 0 },
            technical: { statusCode: 0, responseTime: 0, mobileResponsive: true, httpsEnabled: true, noIndexErrors: [] },
            errors: [error.message],
            warnings: [],
            score: 0
          } as PageValidationResult;
        } finally {
          await context.close();
        }
      });

      const batchResults = await Promise.all(batchPromises);
      this.results.push(...batchResults);
    }

    return this.results;
  }

  /**
   * Generate validation report
   */
  async generateReport(): Promise<void> {
    const summary = {
      totalPages: this.results.length,
      averageScore: this.results.reduce((sum, r) => sum + r.score, 0) / this.results.length,
      pagesWithErrors: this.results.filter(r => r.errors.length > 0).length,
      pagesWithWarnings: this.results.filter(r => r.warnings.length > 0).length,
      averageLoadTime: this.results.reduce((sum, r) => sum + r.performance.loadTime, 0) / this.results.length,
      seoIssues: {
        missingTitles: this.results.filter(r => !r.seo.title).length,
        missingDescriptions: this.results.filter(r => !r.seo.description).length,
        missingH1: this.results.filter(r => r.seo.h1Count !== 1).length,
        missingCanonical: this.results.filter(r => !r.seo.canonicalUrl).length,
        missingHreflang: this.results.filter(r => r.seo.hreflangLinks.length === 0).length,
      },
      accessibilityIssues: {
        missingAltText: this.results.reduce((sum, r) => sum + r.accessibility.missingAltText, 0),
        headingIssues: this.results.filter(r => !r.accessibility.headingStructure).length,
      },
      performance: {
        slowPages: this.results.filter(r => r.performance.loadTime > 3000).length,
        fastPages: this.results.filter(r => r.performance.loadTime < 1000).length,
      }
    };

    const report = {
      metadata: {
        generatedAt: new Date().toISOString(),
        config: this.config,
        summary
      },
      results: this.results,
      recommendations: this.generateRecommendations(summary)
    };

    await fs.writeFile(
      this.config.outputPath,
      JSON.stringify(report, null, 2),
      'utf-8'
    );

    console.log('\n=== VALIDATION SUMMARY ===');
    console.log(`Total pages validated: ${summary.totalPages}`);
    console.log(`Average score: ${summary.averageScore.toFixed(1)}/100`);
    console.log(`Pages with errors: ${summary.pagesWithErrors}`);
    console.log(`Pages with warnings: ${summary.pagesWithWarnings}`);
    console.log(`Average load time: ${summary.averageLoadTime.toFixed(0)}ms`);
    console.log(`Report saved to: ${this.config.outputPath}`);
  }

  /**
   * Generate recommendations based on validation results
   */
  private generateRecommendations(summary: any): string[] {
    const recommendations: string[] = [];

    if (summary.averageScore < 80) {
      recommendations.push('Overall page quality needs improvement. Focus on fixing common SEO and performance issues.');
    }

    if (summary.seoIssues.missingTitles > 0) {
      recommendations.push(`Fix ${summary.seoIssues.missingTitles} pages missing page titles.`);
    }

    if (summary.seoIssues.missingH1 > 0) {
      recommendations.push(`Fix H1 tag issues on ${summary.seoIssues.missingH1} pages.`);
    }

    if (summary.performance.slowPages > summary.totalPages * 0.1) {
      recommendations.push('Optimize page load times. More than 10% of pages load slower than 3 seconds.');
    }

    if (summary.accessibilityIssues.missingAltText > 0) {
      recommendations.push(`Add alt text to ${summary.accessibilityIssues.missingAltText} images for better accessibility.`);
    }

    if (summary.seoIssues.missingHreflang > summary.totalPages * 0.5) {
      recommendations.push('Implement hreflang tags for better international SEO.');
    }

    return recommendations;
  }
}

/**
 * CLI interface for validation
 */
export async function runValidation(options: Partial<ValidationConfig> = {}): Promise<void> {
  const config: ValidationConfig = {
    baseUrl: 'https://heir.es',
    timeout: 30000,
    concurrent: 3,
    includePerformance: true,
    includeLighthouse: false,
    outputPath: './validation-report.json',
    maxPages: 100,
    priorityFilter: [PagePriority.CRITICAL, PagePriority.HIGH],
    ...options
  };

  const validator = new PageValidator(config);

  try {
    console.log('Initializing validation...');
    await validator.init();

    console.log('Starting page validation...');
    await validator.validatePages();

    console.log('Generating validation report...');
    await validator.generateReport();

  } catch (error) {
    console.error('Validation failed:', error);
    process.exit(1);
  } finally {
    await validator.cleanup();
  }
}

// CLI execution
if (require.main === module) {
  const args = process.argv.slice(2);
  const options: Partial<ValidationConfig> = {};

  // Parse CLI arguments
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i]?.replace('--', '');
    const value = args[i + 1];
    
    switch (key) {
      case 'base-url':
        options.baseUrl = value;
        break;
      case 'max-pages':
        options.maxPages = parseInt(value);
        break;
      case 'concurrent':
        options.concurrent = parseInt(value);
        break;
      case 'output':
        options.outputPath = value;
        break;
    }
  }

  runValidation(options).catch(console.error);
}