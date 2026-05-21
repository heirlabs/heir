'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { CountryData } from '@/lib/countries';
import { KeywordData } from '@/lib/keywords';

interface HeroSectionProps {
  locale: string;
  keyword?: string;
  country?: string;
  countryData?: CountryData;
  keywordData?: KeywordData;
}

export default function HeroSection({ 
  locale, 
  keyword, 
  country, 
  countryData, 
  keywordData 
}: HeroSectionProps) {
  const t = useTranslations('hero');
  
  const isLandingPage = !!(keyword && country && countryData && keywordData);
  
  return (
    <section className="hero bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-purple-900 py-16 lg:py-24">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-left">
            {/* Dynamic headline based on keyword/country */}
            <h1 className="text-4xl lg:text-6xl font-bold leading-tight mb-6">
              {isLandingPage ? (
                <>
                  <span className="text-gray-900 dark:text-white">
                    {t('landingTitle', { 
                      keyword: keyword,
                      country: country
                    })}
                  </span>
                  <span className="block text-blue-600 dark:text-blue-400 mt-2">
                    {t('landingSubtitle', { 
                      price: countryData?.currency + countryData?.price.basic
                    })}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-gray-900 dark:text-white">
                    {t('title')}
                  </span>
                  <span className="block text-blue-600 dark:text-blue-400 mt-2">
                    {t('subtitle')}
                  </span>
                </>
              )}
            </h1>
            
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-lg">
              {isLandingPage 
                ? t('landingDescription', { 
                    keyword: keyword,
                    country: country,
                    gdpr: countryData?.legalFramework.gdprCompliant ? t('gdprCompliant') : ''
                  })
                : t('description')
              }
            </p>

            {/* Trust indicators */}
            <div className="flex items-center space-x-6 mb-8">
              <div className="flex items-center space-x-2">
                <div className="flex -space-x-1">
                  <Image
                    src="/images/avatars/user1.jpg"
                    alt="User testimonial"
                    width={32}
                    height={32}
                    className="rounded-full border-2 border-white"
                  />
                  <Image
                    src="/images/avatars/user2.jpg"
                    alt="User testimonial"
                    width={32}
                    height={32}
                    className="rounded-full border-2 border-white"
                  />
                  <Image
                    src="/images/avatars/user3.jpg"
                    alt="User testimonial"
                    width={32}
                    height={32}
                    className="rounded-full border-2 border-white"
                  />
                </div>
                <div className="text-sm">
                  <div className="flex text-yellow-400">
                    {'★'.repeat(5)}
                  </div>
                  <span className="text-gray-600 dark:text-gray-400">
                    {t('trustIndicators.reviews')}
                  </span>
                </div>
              </div>
              
              {countryData?.legalFramework.gdprCompliant && (
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
                    <span className="text-white text-xs font-bold">🇪🇺</span>
                  </div>
                  <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                    {t('trustIndicators.gdpr')}
                  </span>
                </div>
              )}
            </div>

            {/* Speed indicator */}
            <div className="bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-8">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-xl">⚡</span>
                </div>
                <div>
                  <div className="font-semibold text-green-800 dark:text-green-300">
                    {t('speedIndicator.title')}
                  </div>
                  <div className="text-sm text-green-700 dark:text-green-400">
                    {t('speedIndicator.description')}
                  </div>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-colors shadow-lg">
                {isLandingPage 
                  ? t('cta.landingPrimary', { 
                      price: countryData?.currency + countryData?.price.basic 
                    })
                  : t('cta.primary')
                }
              </button>
              <button className="border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white px-8 py-4 rounded-lg font-semibold text-lg transition-colors">
                {t('cta.secondary')}
              </button>
            </div>

            {/* Security badges */}
            <div className="flex items-center space-x-4 mt-8 text-sm text-gray-500 dark:text-gray-400">
              <div className="flex items-center space-x-1">
                <span>🔒</span>
                <span>{t('security.encryption')}</span>
              </div>
              <div className="flex items-center space-x-1">
                <span>🛡️</span>
                <span>{t('security.privacy')}</span>
              </div>
              <div className="flex items-center space-x-1">
                <span>✅</span>
                <span>{t('security.compliance')}</span>
              </div>
            </div>
          </div>

          {/* Hero Image/Video */}
          <div className="relative">
            <div className="relative z-10">
              <Image
                src={isLandingPage 
                  ? `/images/hero-${keyword}-${country}.jpg`
                  : '/images/hero-main.jpg'
                }
                alt={isLandingPage 
                  ? t('imageAlt.landing', { keyword, country })
                  : t('imageAlt.main')
                }
                width={600}
                height={400}
                className="rounded-2xl shadow-2xl"
                priority
              />
              
              {/* Play button for demo video */}
              <div className="absolute inset-0 flex items-center justify-center">
                <button className="w-20 h-20 bg-blue-600 bg-opacity-90 hover:bg-opacity-100 rounded-full flex items-center justify-center transition-all transform hover:scale-110 shadow-lg">
                  <span className="text-white text-2xl ml-1">▶</span>
                </button>
              </div>
            </div>

            {/* Floating feature cards */}
            <div className="absolute -top-4 -left-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 z-20 max-w-xs">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm">✓</span>
                </div>
                <div>
                  <div className="font-semibold text-sm">{t('features.setup')}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t('features.setupTime')}</div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-4 -right-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 z-20 max-w-xs">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm">₿</span>
                </div>
                <div>
                  <div className="font-semibold text-sm">{t('features.crypto')}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t('features.cryptoSupport')}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-16 pt-16 border-t border-gray-200 dark:border-gray-700">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">
              {isLandingPage 
                ? countryData?.statistics.unprotectedAssets + '%'
                : '84%'
              }
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {t('stats.unprotected')}
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-2">
              {isLandingPage 
                ? countryData?.currency + countryData?.statistics.averageLoss
                : '€15,000'
              }
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {t('stats.averageLoss')}
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-2">5 min</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {t('stats.setupTime')}
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-orange-600 dark:text-orange-400 mb-2">100+</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {t('stats.cryptoSupported')}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}