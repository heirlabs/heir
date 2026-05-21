#!/usr/bin/env tsx

import { 
  generatePrioritizedRoutes, 
  getTopPriorityRoutes,
  getRoutesByPriority,
  PagePriority,
  generatePageAnalytics,
  exportRoutesToJSON,
  DEFAULT_CONFIG,
  DEV_CONFIG,
  FULL_CONFIG
} from '../app/[locale]/[slug]/generate-pages';
import { generatePageContent } from '../lib/content-generator';
import { parseSlug } from '../lib/routing';
import fs from 'fs/promises';
import path from 'path';

/**
 * Generation strategy configuration
 */
interface GenerationStrategy {
  name: string;
  description: string;
  maxPages: number;
  priorities: PagePriority[];
  buildType: 'static' | 'isr' | 'hybrid';
  outputFormat: 'json' | 'sitemap' | 'both';
}

/**
 * Page generation report
 */
interface GenerationReport {
  strategy: GenerationStrategy;
  timestamp: string;
  totalRoutes: number;
  generatedPages: number;
  analytics: any;
  routes: Array<{
    url: string;
    priority: string;
    locale: string;
    keyword: string;
    country: string;
    estimatedTraffic: number;
    estimatedRevenue: number;
  }>;
  files: string[];
  performance: {
    executionTime: number;
    averageProcessingTime: number;
  };
}

/**
 * Available generation strategies
 */
const STRATEGIES: Record<string, GenerationStrategy> = {
  dev: {
    name: 'Development',
    description: 'Quick generation of top 20 critical pages for development',
    maxPages: 20,
    priorities: [PagePriority.CRITICAL],
    buildType: 'static',
    outputFormat: 'json'
  },
  
  priority100: {
    name: 'Top 100 Priority',
    description: 'First 100 high-priority pages for initial launch',
    maxPages: 100,
    priorities: [PagePriority.CRITICAL, PagePriority.HIGH],
    buildType: 'isr',
    outputFormat: 'both'
  },

  phase1: {
    name: 'Phase 1 Launch',
    description: 'Critical and high priority pages for launch',
    maxPages: 150,
    priorities: [PagePriority.CRITICAL, PagePriority.HIGH],
    buildType: 'hybrid',
    outputFormat: 'both'
  },

  medium: {
    name: 'Medium Priority',
    description: 'Medium priority pages for expansion',
    maxPages: 300,
    priorities: [PagePriority.MEDIUM],
    buildType: 'isr',
    outputFormat: 'both'
  },

  full: {
    name: 'Full Generation',
    description: 'All 750 pages for complete coverage',
    maxPages: 1000,
    priorities: [PagePriority.CRITICAL, PagePriority.HIGH, PagePriority.MEDIUM, PagePriority.LOW],
    buildType: 'isr',
    outputFormat: 'both'
  }
};

/**
 * Page generator class
 */
export class PriorityPageGenerator {
  private routes: any[] = [];
  private generatedFiles: string[] = [];

  constructor(private strategy: GenerationStrategy, private outputDir: string = './generated') {}

  /**
   * Generate pages based on strategy
   */
  async generate(): Promise<GenerationReport> {
    const startTime = Date.now();
    console.log(`\n🚀 Starting ${this.strategy.name} generation...`);
    console.log(`📊 Target: ${this.strategy.maxPages} pages`);
    console.log(`🎯 Priorities: ${this.strategy.priorities.map(p => PagePriority[p]).join(', ')}`);

    // Ensure output directory exists
    await fs.mkdir(this.outputDir, { recursive: true });

    // Get routes based on strategy
    this.routes = this.getRoutesForStrategy();
    console.log(`📄 Selected ${this.routes.length} routes for generation`);

    // Generate analytics
    const analytics = generatePageAnalytics();

    // Generate different output formats
    if (this.strategy.outputFormat === 'json' || this.strategy.outputFormat === 'both') {
      await this.generateJSONOutput();
    }

    if (this.strategy.outputFormat === 'sitemap' || this.strategy.outputFormat === 'both') {
      await this.generateSitemapOutput();
    }

    // Generate Next.js static params file
    await this.generateStaticParams();

    // Generate individual page content files (for testing/preview)
    await this.generatePagePreviews();

    const executionTime = Date.now() - startTime;
    const averageProcessingTime = this.routes.length > 0 ? executionTime / this.routes.length : 0;

    const report: GenerationReport = {
      strategy: this.strategy,
      timestamp: new Date().toISOString(),
      totalRoutes: this.routes.length,
      generatedPages: this.routes.length,
      analytics,
      routes: this.routes.map(route => ({
        url: `https://heir.es/${route.locale}/${route.slug}`,
        priority: PagePriority[route.priority],
        locale: route.locale,
        keyword: route.keyword,
        country: route.country,
        estimatedTraffic: Math.round(route.searchVolume * 0.15),
        estimatedRevenue: Math.round(route.searchVolume * 0.15 * route.expectedConversion * route.countryData.price.basic)
      })),
      files: this.generatedFiles,
      performance: {
        executionTime,
        averageProcessingTime
      }
    };

    // Save generation report
    const reportPath = path.join(this.outputDir, 'generation-report.json');
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2), 'utf-8');
    this.generatedFiles.push(reportPath);

    console.log(`\n✅ Generation completed in ${executionTime}ms`);
    console.log(`📁 Generated ${this.generatedFiles.length} files`);
    console.log(`📊 Average processing time: ${averageProcessingTime.toFixed(2)}ms per page`);

    return report;
  }

  /**
   * Get routes based on generation strategy
   */
  private getRoutesForStrategy(): any[] {
    let routes: any[];

    if (this.strategy.maxPages && this.strategy.maxPages < 1000) {
      // Get top N routes
      routes = getTopPriorityRoutes(this.strategy.maxPages);
    } else {
      // Get all routes for specified priorities
      routes = this.strategy.priorities.flatMap(priority => 
        getRoutesByPriority(priority)
      );
    }

    // Filter by priorities if specified
    if (this.strategy.priorities.length > 0) {
      routes = routes.filter(route => this.strategy.priorities.includes(route.priority));
    }

    return routes.slice(0, this.strategy.maxPages);
  }

  /**
   * Generate JSON output with full route data
   */
  private async generateJSONOutput(): Promise<void> {
    console.log('📝 Generating JSON output...');
    
    const jsonData = {
      metadata: {
        strategy: this.strategy.name,
        generatedAt: new Date().toISOString(),
        totalRoutes: this.routes.length,
        buildType: this.strategy.buildType
      },
      routes: this.routes.map(route => ({
        locale: route.locale,
        slug: route.slug,
        keyword: route.keyword,
        country: route.country,
        url: `https://heir.es/${route.locale}/${route.slug}`,
        priority: {
          level: route.priority,
          name: PagePriority[route.priority]
        },
        seo: {
          searchVolume: route.searchVolume,
          difficulty: route.competitionScore,
          expectedConversion: route.expectedConversion
        },
        content: {
          title: route.keywordData.title,
          description: route.keywordData.description,
          features: route.keywordData.features.length
        },
        market: {
          country: route.countryData.name,
          currency: route.countryData.currency,
          pricing: route.countryData.price,
          marketSize: route.countryData.marketSize,
          legalFramework: route.countryData.legalFramework
        },
        estimates: {
          monthlyTraffic: Math.round(route.searchVolume * 0.15),
          monthlyConversions: Math.round(route.searchVolume * 0.15 * route.expectedConversion),
          monthlyRevenue: Math.round(route.searchVolume * 0.15 * route.expectedConversion * route.countryData.price.basic)
        }
      }))
    };

    const jsonPath = path.join(this.outputDir, `${this.strategy.name.toLowerCase().replace(/\s+/g, '-')}-routes.json`);
    await fs.writeFile(jsonPath, JSON.stringify(jsonData, null, 2), 'utf-8');
    this.generatedFiles.push(jsonPath);
  }

  /**
   * Generate sitemap for the routes
   */
  private async generateSitemapOutput(): Promise<void> {
    console.log('🗺️ Generating sitemap output...');

    const urls = this.routes.map(route => {
      const priority = route.priority === PagePriority.CRITICAL ? 1.0 :
                     route.priority === PagePriority.HIGH ? 0.8 :
                     route.priority === PagePriority.MEDIUM ? 0.6 : 0.4;

      return `  <url>
    <loc>https://heir.es/${route.locale}/${route.slug}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${priority}</priority>
  </url>`;
    }).join('\n');

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

    const sitemapPath = path.join(this.outputDir, `${this.strategy.name.toLowerCase().replace(/\s+/g, '-')}-sitemap.xml`);
    await fs.writeFile(sitemapPath, sitemap, 'utf-8');
    this.generatedFiles.push(sitemapPath);
  }

  /**
   * Generate Next.js static params file
   */
  private async generateStaticParams(): Promise<void> {
    console.log('⚛️ Generating Next.js static params...');

    const staticParams = this.routes.map(route => ({
      locale: route.locale,
      slug: route.slug
    }));

    const tsContent = `// Auto-generated static params for ${this.strategy.name}
// Generated at: ${new Date().toISOString()}
// Total routes: ${staticParams.length}

export const generatedStaticParams = ${JSON.stringify(staticParams, null, 2)};

export default generatedStaticParams;
`;

    const paramsPath = path.join(this.outputDir, `static-params-${this.strategy.name.toLowerCase().replace(/\s+/g, '-')}.ts`);
    await fs.writeFile(paramsPath, tsContent, 'utf-8');
    this.generatedFiles.push(paramsPath);
  }

  /**
   * Generate page content previews for testing
   */
  private async generatePagePreviews(): Promise<void> {
    console.log('👀 Generating page previews...');

    const previewsDir = path.join(this.outputDir, 'previews');
    await fs.mkdir(previewsDir, { recursive: true });

    // Generate a sample of 10 pages for preview
    const sampleRoutes = this.routes.slice(0, Math.min(10, this.routes.length));

    for (const route of sampleRoutes) {
      const content = generatePageContent(
        route.keywordData,
        route.countryData,
        route.locale
      );

      const previewData = {
        route: {
          locale: route.locale,
          slug: route.slug,
          url: `https://heir.es/${route.locale}/${route.slug}`,
          priority: PagePriority[route.priority]
        },
        meta: {
          title: `${route.keywordData.title[route.locale] || route.keywordData.title.en} - ${route.countryData.name[route.locale] || route.countryData.name.en}`,
          description: route.keywordData.description[route.locale] || route.keywordData.description.en,
          keywords: route.keywordData.relatedKeywords[route.locale] || route.keywordData.relatedKeywords.en
        },
        content: {
          hero: {
            title: content.localizedContent.keyword,
            subtitle: `Starting at ${content.localizedContent.currency}${content.localizedContent.pricing.basic} in ${content.localizedContent.country}`
          },
          features: content.features.map(f => ({
            title: f.title,
            description: f.description,
            icon: f.icon
          })),
          faqs: content.faqs.map(f => ({
            question: f.question,
            answer: f.answer,
            category: f.category
          })),
          statistics: content.statistics,
          comparison: content.comparison
        }
      };

      const previewPath = path.join(previewsDir, `${route.slug}-${route.locale}.json`);
      await fs.writeFile(previewPath, JSON.stringify(previewData, null, 2), 'utf-8');
    }

    this.generatedFiles.push(previewsDir);
  }
}

/**
 * CLI interface
 */
async function main() {
  const args = process.argv.slice(2);
  const strategyName = args[0] || 'priority100';
  const outputDir = args[1] || './generated';

  if (!STRATEGIES[strategyName]) {
    console.error(`❌ Unknown strategy: ${strategyName}`);
    console.log('Available strategies:');
    Object.entries(STRATEGIES).forEach(([name, strategy]) => {
      console.log(`  ${name}: ${strategy.description}`);
    });
    process.exit(1);
  }

  const strategy = STRATEGIES[strategyName];
  const generator = new PriorityPageGenerator(strategy, outputDir);

  try {
    const report = await generator.generate();
    
    console.log('\n📈 Generation Summary:');
    console.log(`   Strategy: ${report.strategy.name}`);
    console.log(`   Pages: ${report.generatedPages}`);
    console.log(`   Execution time: ${report.performance.executionTime}ms`);
    console.log(`   Files generated: ${report.files.length}`);
    
    console.log('\n🏆 Top performing routes:');
    const topRoutes = report.routes
      .sort((a, b) => b.estimatedRevenue - a.estimatedRevenue)
      .slice(0, 5);
    
    topRoutes.forEach((route, index) => {
      console.log(`   ${index + 1}. ${route.keyword} (${route.country}) - $${route.estimatedRevenue}/month`);
    });

    console.log(`\n📁 Generated files saved to: ${outputDir}`);

  } catch (error) {
    console.error('❌ Generation failed:', error);
    process.exit(1);
  }
}

// CLI execution
if (require.main === module) {
  main().catch(console.error);
}

// Export for programmatic use
export { PriorityPageGenerator, STRATEGIES };
export type { GenerationStrategy, GenerationReport };