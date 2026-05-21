'use client';

import { useTranslations } from 'next-intl';
import { CountryData } from '@/lib/countries';

interface PricingTableProps {
  locale: string;
  countryData?: CountryData;
}

export default function PricingTable({ locale, countryData }: PricingTableProps) {
  const t = useTranslations('pricing');
  
  // Default pricing if no country data provided
  const defaultCurrency = '€';
  const defaultPricing = { basic: 49, premium: 79, family: 129 };
  
  const currency = countryData?.currency || defaultCurrency;
  const pricing = countryData?.price || defaultPricing;
  
  const plans = [
    {
      id: 'basic',
      name: t('basic.name'),
      price: pricing.basic,
      description: t('basic.description'),
      features: [
        t('basic.features.digitalWill'),
        t('basic.features.passwordVault'),
        t('basic.features.basicCrypto'),
        t('basic.features.oneBeneficiary'),
        t('basic.features.emailSupport'),
      ],
      cta: t('basic.cta'),
      popular: false,
      color: 'blue',
    },
    {
      id: 'premium',
      name: t('premium.name'),
      price: pricing.premium,
      description: t('premium.description'),
      features: [
        t('premium.features.everything'),
        t('premium.features.unlimited'),
        t('premium.features.advancedCrypto'),
        t('premium.features.familyPortal'),
        t('premium.features.liveChat'),
        t('premium.features.legalReview'),
      ],
      cta: t('premium.cta'),
      popular: true,
      color: 'purple',
    },
    {
      id: 'family',
      name: t('family.name'),
      price: pricing.family,
      description: t('family.description'),
      features: [
        t('family.features.everything'),
        t('family.features.fiveMembers'),
        t('family.features.smartContracts'),
        t('family.features.prioritySupport'),
        t('family.features.legalConsultation'),
        t('family.features.annualReview'),
      ],
      cta: t('family.cta'),
      popular: false,
      color: 'green',
    },
  ];

  const getColorClasses = (color: string, isPopular: boolean) => {
    const colors = {
      blue: {
        bg: isPopular ? 'bg-blue-600' : 'bg-blue-50 dark:bg-blue-900/20',
        text: isPopular ? 'text-white' : 'text-blue-600 dark:text-blue-400',
        border: 'border-blue-200 dark:border-blue-800',
        button: 'bg-blue-600 hover:bg-blue-700 text-white',
      },
      purple: {
        bg: isPopular ? 'bg-purple-600' : 'bg-purple-50 dark:bg-purple-900/20',
        text: isPopular ? 'text-white' : 'text-purple-600 dark:text-purple-400',
        border: 'border-purple-200 dark:border-purple-800',
        button: 'bg-purple-600 hover:bg-purple-700 text-white',
      },
      green: {
        bg: isPopular ? 'bg-green-600' : 'bg-green-50 dark:bg-green-900/20',
        text: isPopular ? 'text-white' : 'text-green-600 dark:text-green-400',
        border: 'border-green-200 dark:border-green-800',
        button: 'bg-green-600 hover:bg-green-700 text-white',
      },
    };
    return colors[color] || colors.blue;
  };

  return (
    <section className="py-16 bg-gray-50 dark:bg-gray-800">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl lg:text-4xl font-bold mb-4">
            {t('title')}
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            {t('subtitle', { currency })}
          </p>
          
          {/* Savings callout */}
          {countryData?.competitors && (
            <div className="mt-6 inline-flex items-center bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 px-4 py-2 rounded-full">
              <span className="text-sm font-medium">
                {t('savings', { 
                  amount: currency + (
                    (countryData.competitors.pricing[countryData.competitors.main[0]] || 199) - 
                    pricing.basic
                  ),
                  competitor: countryData.competitors.main[0]
                })}
              </span>
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan) => {
            const colorClasses = getColorClasses(plan.color, plan.popular);
            
            return (
              <div
                key={plan.id}
                className={`relative bg-white dark:bg-gray-700 rounded-2xl shadow-lg border-2 ${
                  plan.popular 
                    ? 'border-purple-500 transform scale-105' 
                    : 'border-gray-200 dark:border-gray-600'
                } overflow-hidden`}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-center py-2 text-sm font-medium">
                    {t('mostPopular')}
                  </div>
                )}
                
                <div className={`p-8 ${plan.popular ? 'pt-12' : ''}`}>
                  {/* Plan header */}
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      {plan.description}
                    </p>
                    <div className="mb-4">
                      <span className="text-4xl lg:text-5xl font-bold">
                        {currency}{plan.price}
                      </span>
                      <span className="text-gray-500 dark:text-gray-400 ml-2">
                        {t('perYear')}
                      </span>
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {t('monthlyEquivalent', { 
                        amount: currency + Math.round(plan.price / 12) 
                      })}
                    </div>
                  </div>

                  {/* Features list */}
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start space-x-3">
                        <div className="w-5 h-5 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-green-600 dark:text-green-400 text-xs">✓</span>
                        </div>
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA Button */}
                  <button
                    className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-all ${colorClasses.button} ${
                      plan.popular ? 'shadow-lg transform hover:scale-105' : ''
                    }`}
                  >
                    {plan.cta}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Additional information */}
        <div className="mt-12 text-center">
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-8">
            <div className="flex items-center justify-center space-x-2">
              <span className="text-green-600 dark:text-green-400 text-xl">💰</span>
              <span className="text-sm font-medium">{t('guarantees.moneyBack')}</span>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <span className="text-blue-600 dark:text-blue-400 text-xl">🔒</span>
              <span className="text-sm font-medium">{t('guarantees.secure')}</span>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <span className="text-purple-600 dark:text-purple-400 text-xl">⚡</span>
              <span className="text-sm font-medium">{t('guarantees.instant')}</span>
            </div>
          </div>
          
          <p className="text-gray-600 dark:text-gray-400 text-sm max-w-2xl mx-auto">
            {t('disclaimer')}
          </p>
        </div>

        {/* Enterprise CTA */}
        <div className="mt-16 bg-gradient-to-r from-gray-800 to-gray-900 dark:from-gray-700 dark:to-gray-800 rounded-2xl p-8 text-center text-white">
          <h3 className="text-2xl font-bold mb-4">{t('enterprise.title')}</h3>
          <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
            {t('enterprise.description')}
          </p>
          <button className="bg-white text-gray-900 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors">
            {t('enterprise.cta')}
          </button>
        </div>
      </div>
    </section>
  );
}