import { keywords, KeywordData } from './keywords';
import { countries, CountryData } from './countries';

export interface RouteParams {
  locale: string;
  slug: string;
}

export interface ParsedSlug {
  keyword: string;
  country: string;
  keywordData?: KeywordData;
  countryData?: CountryData;
}

export interface GeneratedRoute {
  locale: string;
  slug: string;
  keyword: string;
  country: string;
  keywordData: KeywordData;
  countryData: CountryData;
}

// Supported locales based on the locale layout
export const SUPPORTED_LOCALES = ['en', 'es', 'de', 'fr', 'it', 'nl', 'pt', 'ja', 'ko', 'ar'] as const;
export type SupportedLocale = typeof SUPPORTED_LOCALES[number];

/**
 * Parse a slug in the format "keyword-country" into its components
 */
export function parseSlug(slug: string): ParsedSlug | null {
  const parts = slug.split('-');
  
  if (parts.length < 2) {
    return null;
  }

  // The last part should be the country code
  const country = parts[parts.length - 1];
  // Everything before the last part should be the keyword (joined with hyphens)
  const keyword = parts.slice(0, -1).join('-');

  const keywordData = keywords.find(k => k.slug === keyword);
  const countryData = countries.find(c => c.code === country);

  if (!keywordData || !countryData) {
    return null;
  }

  return {
    keyword,
    country,
    keywordData,
    countryData
  };
}

/**
 * Generate a slug from keyword and country
 */
export function generateSlug(keyword: string, country: string): string {
  return `${keyword}-${country}`;
}

/**
 * Check if a locale is supported for a specific country
 */
export function isLocaleSupported(locale: string, countryData: CountryData): boolean {
  return countryData.supportedLocales[locale] === true;
}

/**
 * Get canonical URL for a given route
 */
export function getCanonicalUrl(locale: string, slug: string): string {
  return `https://heir.es/${locale}/${slug}`;
}

/**
 * Generate all alternate language URLs for a given slug
 */
export function generateAlternateUrls(slug: string, countryData: CountryData): Record<string, string> {
  const alternates: Record<string, string> = {};
  
  // Add x-default
  alternates['x-default'] = `https://heir.es/${slug}`;
  
  // Add supported locales for this country
  SUPPORTED_LOCALES.forEach(locale => {
    if (isLocaleSupported(locale, countryData)) {
      alternates[locale] = `https://heir.es/${locale}/${slug}`;
    }
  });

  return alternates;
}

/**
 * Generate breadcrumb navigation for a given route
 */
export interface BreadcrumbItem {
  label: string;
  href: string;
}

export function generateBreadcrumbs(
  locale: string, 
  slug: string, 
  parsedSlug: ParsedSlug
): BreadcrumbItem[] {
  if (!parsedSlug.keywordData || !parsedSlug.countryData) {
    return [];
  }

  const keywordTitle = parsedSlug.keywordData.title[locale] || parsedSlug.keywordData.title.en;
  const countryName = parsedSlug.countryData.name[locale] || parsedSlug.countryData.name.en;

  return [
    {
      label: 'Home',
      href: `/${locale}`
    },
    {
      label: 'Digital Inheritance',
      href: `/${locale}/digital-inheritance`
    },
    {
      label: countryName,
      href: `/${locale}/countries/${parsedSlug.country}`
    },
    {
      label: keywordTitle,
      href: `/${locale}/${slug}`
    }
  ];
}

/**
 * Get all possible route combinations
 */
export function getAllRoutes(): GeneratedRoute[] {
  const routes: GeneratedRoute[] = [];

  keywords.forEach(keywordData => {
    countries.forEach(countryData => {
      SUPPORTED_LOCALES.forEach(locale => {
        // Only include routes for locales supported by the country
        if (isLocaleSupported(locale, countryData)) {
          const slug = generateSlug(keywordData.slug, countryData.code);
          
          routes.push({
            locale,
            slug,
            keyword: keywordData.slug,
            country: countryData.code,
            keywordData,
            countryData
          });
        }
      });
    });
  });

  return routes;
}

/**
 * Get routes for a specific locale
 */
export function getRoutesForLocale(locale: string): GeneratedRoute[] {
  return getAllRoutes().filter(route => route.locale === locale);
}

/**
 * Get sitemap URLs for all routes
 */
export interface SitemapUrl {
  loc: string;
  lastmod: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
  alternates?: { lang: string; href: string }[];
}

export function getSitemapUrls(): SitemapUrl[] {
  const routes = getAllRoutes();
  const sitemapUrls: SitemapUrl[] = [];

  // Group routes by slug to handle alternates
  const routesBySlug = new Map<string, GeneratedRoute[]>();
  
  routes.forEach(route => {
    const existing = routesBySlug.get(route.slug) || [];
    existing.push(route);
    routesBySlug.set(route.slug, existing);
  });

  routesBySlug.forEach((routeGroup, slug) => {
    // Use the first route as the primary
    const primaryRoute = routeGroup[0];
    
    // Generate alternates for all locales of this slug
    const alternates = routeGroup.map(route => ({
      lang: route.locale,
      href: getCanonicalUrl(route.locale, route.slug)
    }));

    // Add x-default alternate
    alternates.push({
      lang: 'x-default',
      href: `https://heir.es/${slug}`
    });

    sitemapUrls.push({
      loc: getCanonicalUrl(primaryRoute.locale, slug),
      lastmod: new Date().toISOString(),
      changefreq: 'daily',
      priority: getPriorityForKeyword(primaryRoute.keywordData),
      alternates
    });
  });

  return sitemapUrls;
}

/**
 * Get SEO priority based on keyword intent and search volume
 */
function getPriorityForKeyword(keywordData: KeywordData): number {
  // High intent + high volume = highest priority
  if (keywordData.intent === 'high' && keywordData.searchVolume > 3000) {
    return 1.0;
  }
  
  // High intent or high volume = high priority
  if (keywordData.intent === 'high' || keywordData.searchVolume > 2000) {
    return 0.8;
  }
  
  // Medium intent = medium priority
  if (keywordData.intent === 'medium') {
    return 0.6;
  }
  
  // Default priority
  return 0.4;
}

/**
 * Validate route parameters
 */
export function validateRouteParams(params: RouteParams): boolean {
  if (!SUPPORTED_LOCALES.includes(params.locale as SupportedLocale)) {
    return false;
  }

  const parsedSlug = parseSlug(params.slug);
  if (!parsedSlug) {
    return false;
  }

  // Check if the locale is supported for this country
  return isLocaleSupported(params.locale, parsedSlug.countryData!);
}

/**
 * Get related routes for cross-promotion
 */
export function getRelatedRoutes(
  currentSlug: string, 
  locale: string, 
  limit: number = 5
): GeneratedRoute[] {
  const parsed = parseSlug(currentSlug);
  if (!parsed || !parsed.keywordData || !parsed.countryData) {
    return [];
  }

  const allRoutes = getRoutesForLocale(locale);
  const related: GeneratedRoute[] = [];

  // 1. Same keyword, different countries
  allRoutes
    .filter(route => 
      route.keyword === parsed.keyword && 
      route.country !== parsed.country
    )
    .slice(0, Math.ceil(limit / 2))
    .forEach(route => related.push(route));

  // 2. Same country, different keywords with high intent
  allRoutes
    .filter(route => 
      route.country === parsed.country && 
      route.keyword !== parsed.keyword &&
      route.keywordData.intent === 'high'
    )
    .slice(0, limit - related.length)
    .forEach(route => related.push(route));

  return related.slice(0, limit);
}