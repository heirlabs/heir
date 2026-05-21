import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import HeroSection from '@/components/landing/HeroSection';
import CompetitorComparison from '@/components/seo/CompetitorComparison';
import PricingTable from '@/components/landing/PricingTable';
import TrustBadges from '@/components/landing/TrustBadges';
import AllSchemas from '@/components/seo/AllSchemas';

interface HomePageProps {
  params: { locale: string };
}

export async function generateMetadata({ 
  params: { locale } 
}: HomePageProps): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'home' });
  
  return {
    title: t('meta.title'),
    description: t('meta.description'),
    keywords: t('meta.keywords'),
    openGraph: {
      title: t('meta.ogTitle'),
      description: t('meta.ogDescription'),
      url: `https://heir.es/${locale}`,
      images: [
        {
          url: `/images/og-home-${locale}.jpg`,
          width: 1200,
          height: 630,
          alt: t('meta.ogImageAlt'),
        },
      ],
    },
    twitter: {
      title: t('meta.twitterTitle'),
      description: t('meta.twitterDescription'),
      images: [`/images/twitter-home-${locale}.jpg`],
    },
    alternates: {
      canonical: `https://heir.es/${locale}`,
    },
  };
}

export default async function HomePage({ params: { locale } }: HomePageProps) {
  const t = await getTranslations({ locale, namespace: 'home' });
  
  // Determine country code from locale
  const getCountryFromLocale = (locale: string): string => {
    const localeToCountry: Record<string, string> = {
      'en': 'us',
      'es': 'es', 
      'de': 'de',
      'fr': 'fr',
      'it': 'it',
      'nl': 'nl',
      'pt': 'br',
      'ja': 'jp',
      'ko': 'kr',
      'ar': 'ae',
    };
    return localeToCountry[locale] || 'us';
  };

  const countryCode = getCountryFromLocale(locale);
  
  // Custom FAQs for homepage (optional - will use auto-generated if not provided)
  const customFAQs = [
    {
      question: t('faq.q1', { defaultValue: 'What is digital inheritance and why do I need it?' }),
      answer: t('faq.a1', { defaultValue: 'Digital inheritance protects your digital assets, cryptocurrency, and online accounts for your family. With 84% of digital assets going unprotected, securing your digital legacy is crucial for your family\'s financial future.' }),
    },
    {
      question: t('faq.q2', { defaultValue: 'How secure is Heir compared to competitors like Trust & Will?' }),
      answer: t('faq.a2', { defaultValue: 'Heir uses military-grade zero-knowledge encryption and multi-signature security that competitors lack. Unlike Trust & Will and LegalZoom, we offer native cryptocurrency support, GDPR compliance, and European data residency.' }),
    },
    {
      question: t('faq.q3', { defaultValue: 'How much does Heir cost?' }),
      answer: t('faq.a3', { defaultValue: 'Heir plans start from €49/month, offering significantly more features than competitors. While Trust & Will charges €199+ and LegalZoom charges €99+ for basic wills, Heir provides complete digital asset protection at a lower cost.' }),
    },
  ];

  return (
    <>
      <main>
        {/* Hero Section */}
        <HeroSection locale={locale} />
        
        {/* Competitor Comparison */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">
              {t('comparison.title')}
            </h2>
            <CompetitorComparison locale={locale} />
          </div>
        </section>

        {/* Problem Statement */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-3xl font-bold mb-8">{t('problem.title')}</h2>
              <div className="grid md:grid-cols-3 gap-8 mb-12">
                <div className="text-center">
                  <div className="text-4xl font-bold text-red-600 mb-2">84%</div>
                  <p className="text-gray-600 dark:text-gray-400">
                    {t('problem.stat1')}
                  </p>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-red-600 mb-2">€15,000</div>
                  <p className="text-gray-600 dark:text-gray-400">
                    {t('problem.stat2')}
                  </p>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-red-600 mb-2">0%</div>
                  <p className="text-gray-600 dark:text-gray-400">
                    {t('problem.stat3')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Process */}
        <section className="py-16 bg-blue-50 dark:bg-blue-900/20">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">
              {t('process.title')}
            </h2>
            <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">1</div>
                <h3 className="text-xl font-semibold mb-2">{t('process.step1.title')}</h3>
                <p className="text-gray-600 dark:text-gray-400">{t('process.step1.description')}</p>
                <div className="text-sm text-blue-600 font-medium mt-2">2 {t('process.minutes')}</div>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">2</div>
                <h3 className="text-xl font-semibold mb-2">{t('process.step2.title')}</h3>
                <p className="text-gray-600 dark:text-gray-400">{t('process.step2.description')}</p>
                <div className="text-sm text-blue-600 font-medium mt-2">2 {t('process.minutes')}</div>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">3</div>
                <h3 className="text-xl font-semibold mb-2">{t('process.step3.title')}</h3>
                <p className="text-gray-600 dark:text-gray-400">{t('process.step3.description')}</p>
                <div className="text-sm text-blue-600 font-medium mt-2">1 {t('process.minute')}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Unique Features */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">
              {t('features.title')}
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
              <div className="text-center p-6">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold mb-2">{t('features.collaboration.title')}</h3>
                <p className="text-gray-600 dark:text-gray-400">{t('features.collaboration.description')}</p>
              </div>
              <div className="text-center p-6">
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold mb-2">{t('features.crypto.title')}</h3>
                <p className="text-gray-600 dark:text-gray-400">{t('features.crypto.description')}</p>
              </div>
              <div className="text-center p-6">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold mb-2">{t('features.notifications.title')}</h3>
                <p className="text-gray-600 dark:text-gray-400">{t('features.notifications.description')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Trust Badges */}
        <TrustBadges locale={locale} />

        {/* Pricing Table */}
        <PricingTable locale={locale} />

        {/* FAQ Section */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">
              {t('faq.title')}
            </h2>
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="bg-white dark:bg-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-2">{t('faq.q1')}</h3>
                <p className="text-gray-600 dark:text-gray-400">{t('faq.a1')}</p>
              </div>
              <div className="bg-white dark:bg-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-2">{t('faq.q2')}</h3>
                <p className="text-gray-600 dark:text-gray-400">{t('faq.a2')}</p>
              </div>
              <div className="bg-white dark:bg-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-2">{t('faq.q3')}</h3>
                <p className="text-gray-600 dark:text-gray-400">{t('faq.a3')}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Comprehensive Schema Markup */}
      <AllSchemas
        locale={locale}
        countryCode={countryCode}
        pageType="home"
        customFAQs={customFAQs}
        pageTitle={t('meta.title', { defaultValue: 'Secure Digital Inheritance & Crypto Estate Planning' })}
        showLocalBusiness={true}
        howToProcess="setup"
      />
    </>
  );
}