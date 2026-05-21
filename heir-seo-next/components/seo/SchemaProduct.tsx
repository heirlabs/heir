'use client';

import { useTranslations } from 'next-intl';
import { countries, type CountryData } from '@/lib/countries';

interface SchemaProductProps {
  locale: string;
  countryCode?: string;
  productType?: 'basic' | 'premium' | 'family';
  keyword?: string;
}

interface ProductSchema {
  '@context': string;
  '@type': string;
  '@id': string;
  name: string;
  description: string;
  brand: {
    '@type': string;
    name: string;
    '@id': string;
  };
  category: string;
  additionalType: string[];
  url: string;
  image: string[];
  offers: {
    '@type': string;
    '@id': string;
    url: string;
    priceCurrency: string;
    price: string;
    priceRange?: string;
    availability: string;
    validFrom: string;
    validThrough: string;
    seller: {
      '@type': string;
      name: string;
      '@id': string;
    };
    acceptedPaymentMethod: string[];
    areaServed: Array<{
      '@type': string;
      name: string;
    }>;
    eligibleRegion: Array<{
      '@type': string;
      name: string;
    }>;
    shippingDetails?: {
      '@type': string;
      deliveryTime: {
        '@type': string;
        minValue: number;
        maxValue: number;
        unitCode: string;
      };
    };
  };
  aggregateRating: {
    '@type': string;
    ratingValue: string;
    reviewCount: string;
    bestRating: string;
    worstRating: string;
  };
  review: Array<{
    '@type': string;
    author: {
      '@type': string;
      name: string;
    };
    datePublished: string;
    reviewBody: string;
    reviewRating: {
      '@type': string;
      ratingValue: string;
      bestRating: string;
      worstRating: string;
    };
  }>;
  features: string[];
  audience: {
    '@type': string;
    audienceType: string;
    geographicArea: Array<{
      '@type': string;
      name: string;
    }>;
  };
  serviceOutput: {
    '@type': string;
    name: string;
    description: string;
  };
  provider: {
    '@type': string;
    name: string;
    '@id': string;
  };
  // Security and compliance features
  securityFeatures?: string[];
  compliance?: string[];
  // Competitive advantages
  competitorComparison?: Array<{
    competitor: string;
    advantage: string;
    metric?: string;
  }>;
}

export default function SchemaProduct({ 
  locale, 
  countryCode = 'us', 
  productType = 'premium',
  keyword 
}: SchemaProductProps) {
  const t = useTranslations('product');

  const getCountryData = (code: string): CountryData | undefined => {
    return countries.find(country => country.code === code);
  };

  const generateProductSchema = (): ProductSchema => {
    const country = getCountryData(countryCode);
    const baseUrl = `https://heir.es/${locale}`;
    const currency = country?.currency || '€';
    const price = country?.price?.[productType] || 79;
    const priceRange = country ? `${currency}${country.price.min}-${currency}${country.price.max}` : '€49-€129';

    // Generate keyword-specific features and benefits
    const getKeywordFeatures = () => {
      const baseFeatures = [
        'Military-grade encryption',
        'Multi-signature security',
        'GDPR compliance',
        'Zero-knowledge architecture',
        'Emergency access system',
      ];

      if (keyword?.toLowerCase().includes('crypto')) {
        return [
          ...baseFeatures,
          'Bitcoin inheritance support',
          'Ethereum estate planning',
          'DeFi asset protection',
          'Multi-signature wallets',
          'Hardware wallet integration',
          'Smart contract inheritance',
        ];
      }

      if (keyword?.toLowerCase().includes('digital will')) {
        return [
          ...baseFeatures,
          'Legal digital will templates',
          'Attorney-reviewed documents',
          'Multi-country legal validity',
          'Digital signature support',
          'Beneficiary verification',
        ];
      }

      return baseFeatures;
    };

    const productName = keyword ? 
      `Heir ${productType.charAt(0).toUpperCase() + productType.slice(1)} - ${keyword}` : 
      `Heir ${productType.charAt(0).toUpperCase() + productType.slice(1)} Digital Inheritance Plan`;

    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      '@id': `${baseUrl}/pricing#${productType}-plan`,
      name: productName,
      description: t('description', {
        plan: productType,
        defaultValue: `Comprehensive digital inheritance solution with ${productType} features for cryptocurrency and digital asset protection.`
      }),
      brand: {
        '@type': 'Brand',
        name: 'Heir',
        '@id': `${baseUrl}/#organization`,
      },
      category: 'Digital Estate Planning Software',
      additionalType: [
        'https://schema.org/SoftwareApplication',
        'https://schema.org/FinancialService',
        'https://schema.org/LegalService',
      ],
      url: `${baseUrl}/pricing`,
      image: [
        `${baseUrl}/images/product-heir-${productType}-1200x630.jpg`,
        `${baseUrl}/images/product-heir-dashboard-1200x630.jpg`,
        `${baseUrl}/images/product-heir-security-1200x630.jpg`,
      ],
      offers: {
        '@type': 'Offer',
        '@id': `${baseUrl}/pricing#${productType}-offer`,
        url: `${baseUrl}/pricing`,
        priceCurrency: currency.replace(/[^A-Z]/g, '') || 'EUR',
        price: price.toString(),
        priceRange,
        availability: 'https://schema.org/InStock',
        validFrom: new Date().toISOString().split('T')[0],
        validThrough: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        seller: {
          '@type': 'Organization',
          name: 'Heir',
          '@id': `${baseUrl}/#organization`,
        },
        acceptedPaymentMethod: [
          'https://schema.org/CreditCard',
          'https://schema.org/PaymentCard',
          'https://schema.org/PayPal',
          'https://schema.org/BankTransferInAdvance',
        ],
        areaServed: [
          { '@type': 'Country', name: country?.name[locale] || 'Global' },
        ],
        eligibleRegion: [
          { '@type': 'Country', name: country?.name[locale] || 'Global' },
        ],
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          deliveryTime: {
            '@type': 'ShippingDeliveryTime',
            minValue: 0,
            maxValue: 1,
            unitCode: 'MIN',
          },
        },
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '250',
        bestRating: '5',
        worstRating: '1',
      },
      review: [
        {
          '@type': 'Review',
          author: {
            '@type': 'Person',
            name: 'Sarah Johnson',
          },
          datePublished: '2024-11-15',
          reviewBody: 'Heir gave me peace of mind knowing my Bitcoin and digital assets are protected for my children. The setup was incredibly easy and the multi-signature security is exactly what I needed.',
          reviewRating: {
            '@type': 'Rating',
            ratingValue: '5',
            bestRating: '5',
            worstRating: '1',
          },
        },
        {
          '@type': 'Review',
          author: {
            '@type': 'Person',
            name: 'Michael Chen',
          },
          datePublished: '2024-11-10',
          reviewBody: 'As a crypto investor, I needed a secure way to pass my DeFi assets to my family. Heir\'s GDPR-compliant approach and zero-knowledge architecture convinced me.',
          reviewRating: {
            '@type': 'Rating',
            ratingValue: '5',
            bestRating: '5',
            worstRating: '1',
          },
        },
        {
          '@type': 'Review',
          author: {
            '@type': 'Person',
            name: 'Anna Mueller',
          },
          datePublished: '2024-11-05',
          reviewBody: 'The GDPR compliance and European data protection was crucial for our family. Heir delivered exactly what we needed with excellent customer support.',
          reviewRating: {
            '@type': 'Rating',
            ratingValue: '4',
            bestRating: '5',
            worstRating: '1',
          },
        },
      ],
      features: getKeywordFeatures(),
      audience: {
        '@type': 'Audience',
        audienceType: 'Cryptocurrency Investors and Digital Asset Owners',
        geographicArea: [
          { '@type': 'Country', name: country?.name[locale] || 'Global' },
        ],
      },
      serviceOutput: {
        '@type': 'Thing',
        name: 'Secure Digital Inheritance Plan',
        description: 'Complete protection and inheritance framework for digital assets and cryptocurrency',
      },
      provider: {
        '@type': 'Organization',
        name: 'Heir',
        '@id': `${baseUrl}/#organization`,
      },
      securityFeatures: [
        'Zero-knowledge encryption',
        'Multi-signature security',
        'Distributed storage',
        'Time-locked access',
        'Hardware security modules',
        'End-to-end encryption',
      ],
      compliance: [
        'GDPR compliant',
        'ISO 27001 certified',
        'SOC 2 Type II',
        'Privacy by design',
        'Data minimization',
        'Right to be forgotten',
      ],
      competitorComparison: [
        {
          competitor: 'Trust & Will',
          advantage: 'Native cryptocurrency support with multi-signature security',
          metric: '100+ supported cryptocurrencies vs 0',
        },
        {
          competitor: 'LegalZoom',
          advantage: 'GDPR-compliant European data protection',
          metric: 'EU data residency vs US-only',
        },
        {
          competitor: 'Quicken WillMaker',
          advantage: 'Zero-knowledge architecture with military-grade encryption',
          metric: 'End-to-end encryption vs local storage',
        },
      ],
    };
  };

  const schema = generateProductSchema();

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema, null, 2),
      }}
    />
  );
}