import { keywords, KeywordData } from '@/lib/keywords';
import { countries, CountryData } from '@/lib/countries';
import { 
  generateSlug, 
  isLocaleSupported, 
  SUPPORTED_LOCALES,
  getAllRoutes,
  type GeneratedRoute 
} from '@/lib/routing';
import { generatePageMetadata, generateStructuredData } from '@/lib/generatePages';
import fs from 'fs/promises';
import path from 'path';

/**
 * Page generation priority levels
 */
export enum PagePriority {
  CRITICAL = 1,    // Emergency keywords, high search volume
  HIGH = 2,        // High intent keywords, popular countries
  MEDIUM = 3,      // Medium intent keywords, all countries
  LOW = 4,         // Low intent keywords, all countries
}

/**
 * Page generation strategy interface
 */
export interface PageGenerationConfig {
  maxPages: number;
  priorityLevels: PagePriority[];
  buildStrategy: 'all' | 'isr' | 'priority';
  isrRevalidate: number;
  outputPath: string;
}

/**
 * Route with priority and metadata
 */
export interface PrioritizedRoute extends GeneratedRoute {
  priority: PagePriority;
  searchVolume: number;
  competitionScore: number;
  expectedConversion: number;
  generatedAt: string;
}

/**
 * Calculate priority for a route based on multiple factors
 */
export function calculateRoutePriority(
  keywordData: KeywordData, 
  countryData: CountryData, 
  locale: string
): PagePriority {
  let score = 0;

  // Keyword intent (highest weight)
  switch (keywordData.intent) {
    case 'high':
      score += 50;
      break;
    case 'medium':
      score += 30;
      break;
    case 'low':
      score += 10;
      break;
  }

  // Search volume factor
  if (keywordData.searchVolume > 4000) {
    score += 30;
  } else if (keywordData.searchVolume > 2000) {
    score += 20;
  } else if (keywordData.searchVolume > 1000) {
    score += 15;
  } else {
    score += 5;
  }

  // Competition difficulty (lower is better)
  if (keywordData.difficulty < 30) {
    score += 20;
  } else if (keywordData.difficulty < 45) {
    score += 15;
  } else if (keywordData.difficulty < 60) {
    score += 10;
  } else {
    score += 5;
  }

  // Market size and crypto adoption
  if (countryData.marketSize.cryptoUsers > 5000000) {
    score += 15;
  } else if (countryData.marketSize.cryptoUsers > 2000000) {
    score += 10;
  } else if (countryData.marketSize.cryptoUsers > 1000000) {
    score += 5;
  }

  // GDPR compliance advantage in European markets
  if (countryData.legalFramework.gdprCompliant) {
    score += 10;
  }

  // Digital will recognition
  if (countryData.legalFramework.digitalWillsRecognized) {
    score += 8;
  }

  // Locale preference (English and native language get boost)
  if (locale === 'en' || countryData.supportedLocales[locale]) {
    score += 5;
  }

  // Determine priority tier
  if (score >= 90) return PagePriority.CRITICAL;
  if (score >= 70) return PagePriority.HIGH;
  if (score >= 50) return PagePriority.MEDIUM;
  return PagePriority.LOW;
}

/**
 * Calculate expected conversion rate based on route characteristics
 */
export function calculateExpectedConversion(
  keywordData: KeywordData,
  countryData: CountryData,
  locale: string
): number {
  let conversionRate = 0.02; // Base 2% conversion

  // Intent multiplier
  switch (keywordData.intent) {
    case 'high':
      conversionRate *= 3.5;
      break;
    case 'medium':
      conversionRate *= 2.0;
      break;
    case 'low':
      conversionRate *= 1.2;
      break;
  }

  // Emergency keywords have much higher conversion
  if (keywordData.slug.includes('emergency') || keywordData.slug.includes('urgent')) {
    conversionRate *= 2.0;
  }

  // Buying intent keywords
  if (keywordData.slug.includes('buy') || keywordData.slug.includes('price') || keywordData.slug.includes('cost')) {
    conversionRate *= 1.8;
  }

  // Country-specific factors
  if (countryData.statistics.cryptoAdoption > 20) {
    conversionRate *= 1.3;
  }

  if (countryData.statistics.recoveryRate < 10) {
    conversionRate *= 1.2; // High need for service
  }

  // Price competitiveness
  const avgCompetitorPrice = Object.values(countryData.competitors.pricing)
    .reduce((sum, price) => sum + price, 0) / Object.values(countryData.competitors.pricing).length;
  
  if (countryData.price.basic < avgCompetitorPrice * 0.7) {
    conversionRate *= 1.4; // Significant price advantage
  }

  return Math.min(conversionRate, 0.25); // Cap at 25%
}

/**
 * Generate all prioritized routes with metadata
 */
export function generatePrioritizedRoutes(): PrioritizedRoute[] {
  const allRoutes = getAllRoutes();
  const prioritizedRoutes: PrioritizedRoute[] = [];

  allRoutes.forEach(route => {
    const priority = calculateRoutePriority(
      route.keywordData, 
      route.countryData, 
      route.locale
    );

    const expectedConversion = calculateExpectedConversion(
      route.keywordData,
      route.countryData,
      route.locale
    );

    const competitionScore = route.keywordData.difficulty;

    prioritizedRoutes.push({
      ...route,
      priority,
      searchVolume: route.keywordData.searchVolume,
      competitionScore,
      expectedConversion,
      generatedAt: new Date().toISOString()
    });
  });

  // Sort by priority, then by expected revenue (search volume × conversion)
  return prioritizedRoutes.sort((a, b) => {
    if (a.priority !== b.priority) {
      return a.priority - b.priority; // Lower number = higher priority
    }
    
    const aRevenue = a.searchVolume * a.expectedConversion;
    const bRevenue = b.searchVolume * b.expectedConversion;
    return bRevenue - aRevenue; // Higher revenue first
  });
}

/**
 * Get top N routes by priority
 */
export function getTopPriorityRoutes(count: number): PrioritizedRoute[] {
  const prioritizedRoutes = generatePrioritizedRoutes();
  return prioritizedRoutes.slice(0, count);
}

/**
 * Get routes by priority level
 */
export function getRoutesByPriority(priority: PagePriority): PrioritizedRoute[] {
  const prioritizedRoutes = generatePrioritizedRoutes();
  return prioritizedRoutes.filter(route => route.priority === priority);
}

/**
 * Generate static params for Next.js based on strategy
 */
export function generateStaticParamsWithStrategy(config: PageGenerationConfig) {
  const prioritizedRoutes = generatePrioritizedRoutes();
  
  switch (config.buildStrategy) {
    case 'all':
      return prioritizedRoutes.map(route => ({
        locale: route.locale,
        slug: route.slug
      }));

    case 'priority':
      const filteredRoutes = prioritizedRoutes.filter(route =>
        config.priorityLevels.includes(route.priority)
      );
      return filteredRoutes.slice(0, config.maxPages).map(route => ({
        locale: route.locale,
        slug: route.slug
      }));

    case 'isr':
      // For ISR, only pre-build critical and high priority pages
      const isrRoutes = prioritizedRoutes.filter(route =>
        route.priority <= PagePriority.HIGH
      );
      return isrRoutes.slice(0, config.maxPages).map(route => ({
        locale: route.locale,
        slug: route.slug
      }));

    default:
      return [];
  }
}

/**
 * Generate comprehensive page analytics
 */
export interface PageAnalytics {
  totalRoutes: number;
  routesByPriority: Record<PagePriority, number>;
  routesByLocale: Record<string, number>;
  routesByCountry: Record<string, number>;
  routesByKeyword: Record<string, number>;
  topKeywords: Array<{ keyword: string; routes: number; totalVolume: number }>;
  topCountries: Array<{ country: string; routes: number; totalVolume: number }>;
  estimatedTraffic: number;
  estimatedConversions: number;
  estimatedRevenue: number;
}

export function generatePageAnalytics(): PageAnalytics {
  const prioritizedRoutes = generatePrioritizedRoutes();
  
  const analytics: PageAnalytics = {
    totalRoutes: prioritizedRoutes.length,
    routesByPriority: {
      [PagePriority.CRITICAL]: 0,
      [PagePriority.HIGH]: 0,
      [PagePriority.MEDIUM]: 0,
      [PagePriority.LOW]: 0,
    },
    routesByLocale: {},
    routesByCountry: {},
    routesByKeyword: {},
    topKeywords: [],
    topCountries: [],
    estimatedTraffic: 0,
    estimatedConversions: 0,
    estimatedRevenue: 0,
  };

  // Aggregate statistics
  const keywordStats = new Map<string, { routes: number; totalVolume: number }>();
  const countryStats = new Map<string, { routes: number; totalVolume: number }>();

  prioritizedRoutes.forEach(route => {
    // Priority distribution
    analytics.routesByPriority[route.priority]++;

    // Locale distribution
    analytics.routesByLocale[route.locale] = 
      (analytics.routesByLocale[route.locale] || 0) + 1;

    // Country distribution
    analytics.routesByCountry[route.country] = 
      (analytics.routesByCountry[route.country] || 0) + 1;

    // Keyword distribution
    analytics.routesByKeyword[route.keyword] = 
      (analytics.routesByKeyword[route.keyword] || 0) + 1;

    // Keyword stats
    const keywordStat = keywordStats.get(route.keyword) || { routes: 0, totalVolume: 0 };
    keywordStat.routes++;
    keywordStat.totalVolume += route.searchVolume;
    keywordStats.set(route.keyword, keywordStat);

    // Country stats
    const countryStat = countryStats.get(route.country) || { routes: 0, totalVolume: 0 };
    countryStat.routes++;
    countryStat.totalVolume += route.searchVolume;
    countryStats.set(route.country, countryStat);

    // Traffic and revenue estimates
    analytics.estimatedTraffic += route.searchVolume * 0.15; // 15% CTR assumption
    analytics.estimatedConversions += route.searchVolume * 0.15 * route.expectedConversion;
    analytics.estimatedRevenue += route.searchVolume * 0.15 * route.expectedConversion * route.countryData.price.basic;
  });

  // Top keywords
  analytics.topKeywords = Array.from(keywordStats.entries())
    .map(([keyword, stats]) => ({ keyword, ...stats }))
    .sort((a, b) => b.totalVolume - a.totalVolume)
    .slice(0, 10);

  // Top countries
  analytics.topCountries = Array.from(countryStats.entries())
    .map(([country, stats]) => ({ country, ...stats }))
    .sort((a, b) => b.totalVolume - a.totalVolume)
    .slice(0, 10);

  return analytics;
}

/**
 * Export routes to JSON file for analysis and debugging
 */
export async function exportRoutesToJSON(filePath: string): Promise<void> {
  const prioritizedRoutes = generatePrioritizedRoutes();
  const analytics = generatePageAnalytics();

  const exportData = {
    metadata: {
      generatedAt: new Date().toISOString(),
      totalRoutes: prioritizedRoutes.length,
      version: '1.0.0',
    },
    analytics,
    routes: prioritizedRoutes.map(route => ({
      locale: route.locale,
      slug: route.slug,
      keyword: route.keyword,
      country: route.country,
      priority: route.priority,
      priorityName: PagePriority[route.priority],
      searchVolume: route.searchVolume,
      competitionScore: route.competitionScore,
      expectedConversion: route.expectedConversion,
      estimatedMonthlyTraffic: route.searchVolume * 0.15,
      estimatedMonthlyConversions: route.searchVolume * 0.15 * route.expectedConversion,
      estimatedMonthlyRevenue: route.searchVolume * 0.15 * route.expectedConversion * route.countryData.price.basic,
      url: `https://heir.es/${route.locale}/${route.slug}`,
      keywordTitle: route.keywordData.title,
      countryName: route.countryData.name,
      price: route.countryData.price,
      currency: route.countryData.currency,
      gdprCompliant: route.countryData.legalFramework.gdprCompliant,
      digitalWillsRecognized: route.countryData.legalFramework.digitalWillsRecognized,
    })),
  };

  await fs.writeFile(filePath, JSON.stringify(exportData, null, 2), 'utf-8');
}

/**
 * Default configuration for production
 */
export const DEFAULT_CONFIG: PageGenerationConfig = {
  maxPages: 100, // Start with top 100 pages
  priorityLevels: [PagePriority.CRITICAL, PagePriority.HIGH],
  buildStrategy: 'isr',
  isrRevalidate: 86400, // 24 hours
  outputPath: '/data/landing-pages.json',
};

/**
 * Configuration for development (more focused)
 */
export const DEV_CONFIG: PageGenerationConfig = {
  maxPages: 20,
  priorityLevels: [PagePriority.CRITICAL],
  buildStrategy: 'priority',
  isrRevalidate: 3600, // 1 hour
  outputPath: '/data/landing-pages-dev.json',
};

/**
 * Configuration for full generation (all 750 pages)
 */
export const FULL_CONFIG: PageGenerationConfig = {
  maxPages: 1000,
  priorityLevels: [PagePriority.CRITICAL, PagePriority.HIGH, PagePriority.MEDIUM, PagePriority.LOW],
  buildStrategy: 'all',
  isrRevalidate: 86400, // 24 hours
  outputPath: '/data/landing-pages-full.json',
};