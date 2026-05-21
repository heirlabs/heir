import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import HeroSection from '@/components/landing/HeroSection';
import CompetitorComparison from '@/components/seo/CompetitorComparison';
import PricingTable from '@/components/landing/PricingTable';
import TrustBadges from '@/components/landing/TrustBadges';
import SchemaMarkup from '@/components/seo/SchemaMarkup';
import { 
  parseSlug, 
  validateRouteParams, 
  generateBreadcrumbs, 
  getRelatedRoutes,
  getCanonicalUrl,
  generateAlternateUrls
} from '@/lib/routing';
import { 
  generateAllStaticParams, 
  generateISRStaticParams, 
  generatePageMetadata, 
  generateStructuredData 
} from '@/lib/generatePages';

interface LandingPageProps {
  params: { 
    locale: string; 
    slug: string; 
  };
}

// Generate static params for ISR with optimized pre-building
export async function generateStaticParams() {
  // Use ISR strategy: pre-build high-priority pages, use fallback for others
  // Check if we have pre-generated static params from the build process
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const generatedParamsPath = path.resolve('./generated/static-params-top-100-priority.ts');
    const statsPath = path.resolve('./generated/generation-report.json');
    
    // Check if generated params exist
    try {
      await fs.access(generatedParamsPath);
      const { generatedStaticParams } = await import(generatedParamsPath);
      console.log(`📄 Using pre-generated static params: ${generatedStaticParams.length} pages`);
      return generatedStaticParams;
    } catch {
      // Fallback to runtime generation
      console.log('📄 Using runtime static params generation');
      return generateISRStaticParams();
    }
  } catch (error) {
    console.warn('⚠️ Error loading pre-generated params, using fallback:', error.message);
    return generateISRStaticParams();
  }
}

export async function generateMetadata({ 
  params: { locale, slug } 
}: LandingPageProps): Promise<Metadata> {
  // Validate route parameters
  if (!validateRouteParams({ locale, slug })) {
    return { title: 'Page Not Found' };
  }

  const parsedSlug = parseSlug(slug);
  if (!parsedSlug || !parsedSlug.keywordData || !parsedSlug.countryData) {
    return { title: 'Page Not Found' };
  }

  const t = await getTranslations({ locale, namespace: 'landingPage' });
  
  return generatePageMetadata({
    locale,
    keyword: parsedSlug.keyword,
    country: parsedSlug.country,
    keywordData: parsedSlug.keywordData,
    countryData: parsedSlug.countryData,
    t
  });
}

export default async function LandingPage({ 
  params: { locale, slug } 
}: LandingPageProps) {
  // Validate route parameters
  if (!validateRouteParams({ locale, slug })) {
    notFound();
  }

  const parsedSlug = parseSlug(slug);
  if (!parsedSlug || !parsedSlug.keywordData || !parsedSlug.countryData) {
    notFound();
  }

  const { keyword, country, keywordData, countryData } = parsedSlug;
  const t = await getTranslations({ locale, namespace: 'landingPage' });
  
  const localizedKeyword = keywordData.title[locale] || keywordData.title.en;
  const localizedCountry = countryData.name[locale] || countryData.name.en;
  
  // Generate structured data
  const schemas = generateStructuredData({
    locale,
    keyword,
    country,
    keywordData,
    countryData,
    t
  });

  // Generate breadcrumbs
  const breadcrumbs = generateBreadcrumbs(locale, slug, parsedSlug);

  // Get related routes for cross-promotion
  const relatedRoutes = getRelatedRoutes(slug, locale, 6);

  // Generate canonical and alternate URLs
  const canonicalUrl = getCanonicalUrl(locale, slug);
  const alternateUrls = generateAlternateUrls(slug, countryData);

  return (
    <>
      <main>
        {/* Breadcrumb Navigation */}
        <nav className="bg-gray-50 dark:bg-gray-900 py-3" aria-label="Breadcrumb">
          <div className="container mx-auto px-4">
            <ol className="flex items-center space-x-2 text-sm">
              {breadcrumbs.map((item, index) => (
                <li key={index} className="flex items-center">
                  {index > 0 && (
                    <svg className="w-4 h-4 mx-2 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                  {index === breadcrumbs.length - 1 ? (
                    <span className="text-gray-500 dark:text-gray-400" aria-current="page">
                      {item.label}
                    </span>
                  ) : (
                    <a 
                      href={item.href} 
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </nav>

        {/* Hero Section with localized content */}
        <HeroSection 
          locale={locale}
          keyword={localizedKeyword}
          country={localizedCountry}
          countryData={countryData}
          keywordData={keywordData}
          canonicalUrl={canonicalUrl}
          alternateUrls={alternateUrls}
        />
        
        {/* Competitor Comparison with country-specific pricing */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">
              {t('comparison.title', { keyword: localizedKeyword, country: localizedCountry })}
            </h2>
            <CompetitorComparison 
              locale={locale} 
              country={country}
              keyword={keyword}
              countryData={countryData}
              keywordData={keywordData}
            />
          </div>
        </section>

        {/* Keyword-specific Problem Statement with Country Statistics */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-3xl font-bold mb-8">
                {t('problem.title', { keyword: localizedKeyword, country: localizedCountry })}
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-400 mb-12">
                {t('problem.description', { keyword: localizedKeyword, country: localizedCountry })}
              </p>
              <div className="grid md:grid-cols-3 gap-8 mb-12">
                <div className="text-center p-6 bg-white dark:bg-gray-700 rounded-lg shadow-sm">
                  <div className="text-4xl font-bold text-red-600 mb-2">
                    {countryData.statistics.unprotectedAssets}%
                  </div>
                  <p className="text-gray-600 dark:text-gray-400">
                    {t('problem.stat1', { country: localizedCountry })}
                  </p>
                </div>
                <div className="text-center p-6 bg-white dark:bg-gray-700 rounded-lg shadow-sm">
                  <div className="text-4xl font-bold text-red-600 mb-2">
                    {countryData.currency}{countryData.statistics.averageLoss.toLocaleString()}
                  </div>
                  <p className="text-gray-600 dark:text-gray-400">
                    {t('problem.stat2', { country: localizedCountry })}
                  </p>
                </div>
                <div className="text-center p-6 bg-white dark:bg-gray-700 rounded-lg shadow-sm">
                  <div className="text-4xl font-bold text-red-600 mb-2">
                    {countryData.statistics.recoveryRate}%
                  </div>
                  <p className="text-gray-600 dark:text-gray-400">
                    {t('problem.stat3', { keyword: localizedKeyword })}
                  </p>
                </div>
              </div>
              
              {/* Additional crypto adoption stat if relevant */}
              {countryData.statistics.cryptoAdoption > 10 && (
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 mb-8">
                  <div className="text-2xl font-bold text-blue-600 mb-2">
                    {countryData.statistics.cryptoAdoption}%
                  </div>
                  <p className="text-gray-600 dark:text-gray-400">
                    {t('problem.cryptoAdoption', { country: localizedCountry })}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Localized Unique Features */}
        <section className="py-16 bg-blue-50 dark:bg-blue-900/20">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">
              {t('features.title', { country: localizedCountry })}
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {keywordData.features.map((feature: any, index: number) => (
                <div key={index} className="text-center p-6 bg-white dark:bg-gray-700 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl">{feature.icon}</span>
                  </div>
                  <h3 className="text-lg font-semibold mb-2">
                    {feature.title[locale] || feature.title.en}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {feature.description[locale] || feature.description.en}
                  </p>
                </div>
              ))}
              
              {/* Country-specific legal compliance feature */}
              <div className="text-center p-6 bg-white dark:bg-gray-700 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">⚖️</span>
                </div>
                <h3 className="text-lg font-semibold mb-2">
                  {t('features.legal.title', { country: localizedCountry })}
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {countryData.legalFramework.gdprCompliant 
                    ? t('features.legal.gdpr', { country: localizedCountry })
                    : t('features.legal.local', { 
                        country: localizedCountry, 
                        framework: countryData.legalFramework.dataRetention 
                      })
                  }
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Trust Badges with country-specific compliance */}
        <TrustBadges locale={locale} country={country} />

        {/* Pricing Table with local currency and competitive analysis */}
        <PricingTable 
          locale={locale} 
          countryData={countryData} 
          competitors={countryData.competitors}
        />

        {/* FAQ Section with Dynamic Content */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">
              {t('faq.title', { keyword: localizedKeyword, country: localizedCountry })}
            </h2>
            <div className="max-w-4xl mx-auto space-y-6">
              {schemas.faq.mainEntity.map((faq: any, index: number) => (
                <details key={index} className="bg-white dark:bg-gray-700 rounded-lg p-6 group">
                  <summary className="text-lg font-semibold cursor-pointer list-none">
                    <div className="flex justify-between items-center">
                      <span>{faq.name}</span>
                      <span className="transform group-open:rotate-180 transition-transform">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </span>
                    </div>
                  </summary>
                  <div className="mt-4 text-gray-600 dark:text-gray-400">
                    <p>{faq.acceptedAnswer.text}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Related Routes / Cross-Promotion Section */}
        {relatedRoutes.length > 0 && (
          <section className="py-16">
            <div className="container mx-auto px-4">
              <h2 className="text-3xl font-bold text-center mb-12">
                {t('related.title')}
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                {relatedRoutes.map((route, index) => {
                  const routeKeyword = route.keywordData.title[locale] || route.keywordData.title.en;
                  const routeCountry = route.countryData.name[locale] || route.countryData.name.en;
                  
                  return (
                    <a 
                      key={index}
                      href={`/${route.locale}/${route.slug}`}
                      className="block p-6 bg-white dark:bg-gray-700 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-600"
                    >
                      <h3 className="text-lg font-semibold mb-2">
                        {routeKeyword}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-3">
                        {routeCountry} • {route.countryData.currency}{route.countryData.price.basic}
                      </p>
                      <span className="text-blue-600 dark:text-blue-400 text-sm font-medium">
                        {t('related.learnMore')} →
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* CTA Section with urgency and local pricing */}
        <section className="py-16 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold mb-4">
              {t('cta.title', { keyword: localizedKeyword, country: localizedCountry })}
            </h2>
            <p className="text-xl mb-8 opacity-90">
              {t('cta.subtitle', { 
                currency: countryData.currency, 
                price: countryData.price.basic,
                competitors: Math.max(...Object.values(countryData.competitors.pricing))
              })}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="bg-white text-blue-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-gray-100 transition-colors">
                {t('cta.button.primary', { country: localizedCountry })}
              </button>
              <button className="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white hover:text-blue-600 transition-colors">
                {t('cta.button.secondary')}
              </button>
            </div>
            
            {/* Trust indicators */}
            <div className="mt-8 flex flex-wrap justify-center items-center gap-6 text-sm opacity-80">
              <span>✓ {t('cta.trust.setup')}</span>
              <span>✓ {t('cta.trust.guarantee')}</span>
              <span>✓ {t('cta.trust.support')}</span>
              {countryData.legalFramework.gdprCompliant && (
                <span>✓ {t('cta.trust.gdpr')}</span>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Schema Markup - All structured data */}
      <SchemaMarkup 
        schema={[
          schemas.website,
          schemas.localBusiness, 
          schemas.howTo, 
          schemas.faq, 
          schemas.product
        ]} 
      />
    </>
  );
}

// Enable ISR with 24-hour revalidation for dynamic content
export const revalidate = 86400; // 24 hours

// Enable fallback for non-pre-built routes
export const dynamicParams = true;