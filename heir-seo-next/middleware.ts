import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { locales, defaultLocale, localeCountryMapping } from './i18n.config';

// Country detection based on request headers
function detectCountryFromRequest(request: NextRequest): string {
  // Try Cloudflare country header first (most accurate)
  const cfCountry = request.headers.get('cf-ipcountry');
  if (cfCountry && cfCountry !== 'XX') {
    return cfCountry.toLowerCase();
  }

  // Try Vercel/Netlify geo headers
  const vercelCountry = request.headers.get('x-vercel-ip-country');
  if (vercelCountry && vercelCountry !== 'XX') {
    return vercelCountry.toLowerCase();
  }

  // Try Accept-Language header for country hints
  const acceptLanguage = request.headers.get('accept-language');
  if (acceptLanguage) {
    // Parse Accept-Language header for country codes (e.g., "en-US, en;q=0.9")
    const langCountryMatch = acceptLanguage.match(/[a-z]{2}-([A-Z]{2})/);
    if (langCountryMatch) {
      return langCountryMatch[1].toLowerCase();
    }
  }

  // Default to US if no country detected
  return 'us';
}

// Get best locale for detected country
function getLocaleForCountry(countryCode: string): string {
  // Find which locales support this country
  for (const [locale, countries] of Object.entries(localeCountryMapping)) {
    if (countries.includes(countryCode)) {
      return locale;
    }
  }

  // Fallback mapping for common cases not in our main mapping
  const countryFallbacks: Record<string, string> = {
    // European countries default to local languages when available
    at: 'de', // Austria -> German
    be: 'nl', // Belgium -> Dutch (could be 'fr' too)
    lu: 'fr', // Luxembourg -> French
    li: 'de', // Liechtenstein -> German
    
    // Latin America -> Spanish
    mx: 'es', // Mexico
    ar: 'es', // Argentina  
    cl: 'es', // Chile
    co: 'es', // Colombia
    pe: 'es', // Peru
    ve: 'es', // Venezuela
    
    // Portuguese speaking
    pt: 'pt', // Portugal -> Portuguese
    ao: 'pt', // Angola
    mz: 'pt', // Mozambique
    
    // Arabic speaking regions -> Arabic
    sa: 'ar', // Saudi Arabia
    eg: 'ar', // Egypt
    ma: 'ar', // Morocco
    tn: 'ar', // Tunisia
    jo: 'ar', // Jordan
    kw: 'ar', // Kuwait
    qa: 'ar', // Qatar
    bh: 'ar', // Bahrain
    om: 'ar', // Oman
    
    // Asian countries with English preference
    th: 'en', // Thailand
    vn: 'en', // Vietnam
    ph: 'en', // Philippines
    my: 'en', // Malaysia
    id: 'en', // Indonesia
    in: 'en', // India
    
    // Default English for others
  };

  return countryFallbacks[countryCode] || defaultLocale;
}

// Create the next-intl middleware
const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always', // Always include locale in URL
  alternateLinks: true, // Generate hreflang links
  localeDetection: true, // Enable automatic locale detection
});

export default function middleware(request: NextRequest) {
  // Skip middleware for certain paths
  const pathname = request.nextUrl.pathname;
  
  // Skip for API routes, static files, and Next.js internals
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/robots.txt') ||
    pathname.startsWith('/sitemap') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Custom locale detection logic
  if (pathname === '/' || !locales.some(locale => pathname.startsWith(`/${locale}`))) {
    const detectedCountry = detectCountryFromRequest(request);
    const suggestedLocale = getLocaleForCountry(detectedCountry);
    
    // Redirect to detected locale if not already there
    const url = request.nextUrl.clone();
    if (pathname === '/') {
      url.pathname = `/${suggestedLocale}`;
    } else {
      // For non-localized paths, prepend the suggested locale
      url.pathname = `/${suggestedLocale}${pathname}`;
    }
    
    // Add geo info as search params for analytics
    url.searchParams.set('geo_country', detectedCountry);
    url.searchParams.set('detected_locale', suggestedLocale);
    
    return NextResponse.redirect(url);
  }

  // Handle SEO landing pages format: /[locale]/[keyword]-[country]
  const pathSegments = pathname.split('/').filter(Boolean);
  if (pathSegments.length === 2) {
    const [locale, slugPart] = pathSegments;
    
    // Check if this matches our landing page pattern
    if (locales.includes(locale as any) && slugPart.includes('-')) {
      const lastDashIndex = slugPart.lastIndexOf('-');
      const keyword = slugPart.substring(0, lastDashIndex);
      const country = slugPart.substring(lastDashIndex + 1);
      
      // Validate the country code and keyword
      if (country.length === 2 && keyword.length > 0) {
        // Add geo and page info to request headers for the page
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set('x-pathname', pathname);
        requestHeaders.set('x-keyword', keyword);
        requestHeaders.set('x-country', country);
        requestHeaders.set('x-locale', locale);
        requestHeaders.set('x-page-type', 'landing');
        
        return NextResponse.next({
          request: {
            headers: requestHeaders,
          },
        });
      }
    }
  }

  // For all other requests, use the default next-intl middleware
  const response = intlMiddleware(request);
  
  // Add security headers
  if (response) {
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  }
  
  return response;
}

export const config = {
  // Match all pathnames except for:
  // - API routes
  // - Static files
  // - Next.js internals
  matcher: [
    // Match all pathnames except for
    '/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap|.*\\.).*)',
  ],
};

// Export types for type safety
export type MiddlewareLocale = typeof locales[number];
export type MiddlewareCountry = keyof typeof localeCountryMapping;