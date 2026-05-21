'use client';

import { useTranslations } from 'next-intl';
import { countries } from '@/lib/countries';

interface CompetitorComparisonProps {
  locale: string;
  country?: string;
  keyword?: string;
}

export default function CompetitorComparison({ 
  locale, 
  country = 'us',
  keyword
}: CompetitorComparisonProps) {
  const t = useTranslations('comparison');
  const countryData = countries.find(c => c.code === country) || countries[0];
  
  const comparisonData = [
    {
      feature: t('features.price'),
      heir: `${countryData.currency}${countryData.price.basic}`,
      competitor1: `${countryData.currency}${countryData.competitors.pricing[countryData.competitors.main[0]] || 199}`,
      competitor2: `${countryData.currency}${countryData.competitors.pricing[countryData.competitors.main[1]] || 99}`,
    },
    {
      feature: t('features.setupTime'),
      heir: '5 ' + t('minutes'),
      competitor1: '30 ' + t('minutes'),
      competitor2: '45 ' + t('minutes'),
    },
    {
      feature: t('features.mobileApp'),
      heir: t('yes'),
      competitor1: t('no'),
      competitor2: t('partial'),
    },
    {
      feature: t('features.cryptoSupport'),
      heir: '100+ ' + t('cryptocurrencies'),
      competitor1: t('limited'),
      competitor2: t('no'),
    },
    {
      feature: t('features.gdprCompliant'),
      heir: t('fullCompliance'),
      competitor1: t('no'),
      competitor2: t('partial'),
    },
    {
      feature: t('features.familyCollaboration'),
      heir: t('yes'),
      competitor1: t('limited'),
      competitor2: t('no'),
    },
    {
      feature: t('features.multilingual'),
      heir: '10 ' + t('languages'),
      competitor1: t('englishOnly'),
      competitor2: t('englishOnly'),
    },
    {
      feature: t('features.customerSupport'),
      heir: '24/7',
      competitor1: t('businessHours'),
      competitor2: t('emailOnly'),
    },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            <th className="text-left p-4 font-semibold">{t('feature')}</th>
            <th className="text-center p-4">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mb-2">
                  <span className="text-white font-bold text-lg">H</span>
                </div>
                <span className="font-bold text-blue-600">Heir</span>
                <div className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs px-2 py-1 rounded-full mt-1">
                  {t('recommended')}
                </div>
              </div>
            </th>
            <th className="text-center p-4">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-gray-400 rounded-full flex items-center justify-center mb-2">
                  <span className="text-white font-bold text-xs">T&W</span>
                </div>
                <span className="font-semibold text-gray-600 dark:text-gray-400">
                  {countryData.competitors.main[0]}
                </span>
              </div>
            </th>
            <th className="text-center p-4">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-gray-400 rounded-full flex items-center justify-center mb-2">
                  <span className="text-white font-bold text-xs">LZ</span>
                </div>
                <span className="font-semibold text-gray-600 dark:text-gray-400">
                  {countryData.competitors.main[1]}
                </span>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          {comparisonData.map((row, index) => (
            <tr 
              key={index} 
              className={`border-b border-gray-100 dark:border-gray-700 ${
                index % 2 === 0 ? 'bg-gray-50 dark:bg-gray-700/50' : ''
              }`}
            >
              <td className="p-4 font-medium">{row.feature}</td>
              <td className="p-4 text-center">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 font-semibold">
                  {row.heir}
                </span>
              </td>
              <td className="p-4 text-center text-gray-600 dark:text-gray-400">
                {row.competitor1}
              </td>
              <td className="p-4 text-center text-gray-600 dark:text-gray-400">
                {row.competitor2}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      
      {/* Competitive Advantages Summary */}
      <div className="mt-8 grid md:grid-cols-3 gap-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-lg">
          <h3 className="font-bold text-blue-800 dark:text-blue-300 mb-2">
            {t('advantages.price.title')}
          </h3>
          <p className="text-sm text-blue-700 dark:text-blue-400">
            {t('advantages.price.description', { 
              price: countryData.currency + countryData.price.basic,
              competitor: countryData.currency + (countryData.competitors.pricing[countryData.competitors.main[0]] || 199)
            })}
          </p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-lg">
          <h3 className="font-bold text-green-800 dark:text-green-300 mb-2">
            {t('advantages.speed.title')}
          </h3>
          <p className="text-sm text-green-700 dark:text-green-400">
            {t('advantages.speed.description')}
          </p>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-lg">
          <h3 className="font-bold text-purple-800 dark:text-purple-300 mb-2">
            {t('advantages.compliance.title')}
          </h3>
          <p className="text-sm text-purple-700 dark:text-purple-400">
            {t('advantages.compliance.description')}
          </p>
        </div>
      </div>

      {/* Call to Action */}
      <div className="mt-8 bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-lg text-center">
        <h3 className="text-xl font-bold mb-2">
          {t('cta.title')}
        </h3>
        <p className="mb-4 opacity-90">
          {t('cta.subtitle', { 
            savings: countryData.currency + (
              (countryData.competitors.pricing[countryData.competitors.main[0]] || 199) - 
              countryData.price.basic
            )
          })}
        </p>
        <button className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors">
          {t('cta.button')}
        </button>
      </div>
    </div>
  );
}