import { keywords } from './keywords';
import { countries } from './countries';
import { 
  SUPPORTED_LOCALES, 
  isLocaleSupported, 
  generateSlug, 
  getAllRoutes 
} from './routing';
import type { Metadata } from 'next';

export interface StaticParams {
  locale: string;
  slug: string;
}

/**
 * Generate all static params for the dynamic route
 * This generates all 750 combinations (50 keywords × 15 countries)
 * distributed across supported locales
 */
export function generateAllStaticParams(): StaticParams[] {
  const params: StaticParams[] = [];

  keywords.forEach(keywordData => {
    countries.forEach(countryData => {
      const slug = generateSlug(keywordData.slug, countryData.code);
      
      // Add this slug for each locale supported by the country
      SUPPORTED_LOCALES.forEach(locale => {
        if (isLocaleSupported(locale, countryData)) {
          params.push({
            locale,
            slug
          });
        }
      });
    });
  });

  return params;
}

/**
 * Generate static params with ISR optimization
 * Pre-build high-priority pages and use fallback for others
 */
export function generateISRStaticParams(): StaticParams[] {
  const params: StaticParams[] = [];
  const highPriorityRoutes = getAllRoutes().filter(route => {
    // Pre-build high-intent keywords with high search volume
    return route.keywordData.intent === 'high' && 
           route.keywordData.searchVolume > 3000;
  });

  // Add high-priority routes
  highPriorityRoutes.forEach(route => {
    params.push({
      locale: route.locale,
      slug: route.slug
    });
  });

  // Add some medium priority routes for popular locales
  const popularLocales = ['en', 'es', 'de', 'fr'];
  const mediumPriorityRoutes = getAllRoutes().filter(route => {
    return popularLocales.includes(route.locale) &&
           route.keywordData.intent === 'high' &&
           route.keywordData.searchVolume > 1500;
  });

  mediumPriorityRoutes.forEach(route => {
    if (!params.find(p => p.locale === route.locale && p.slug === route.slug)) {
      params.push({
        locale: route.locale,
        slug: route.slug
      });
    }
  });

  return params;
}

/**
 * Generate metadata for a specific route
 */
export interface MetadataOptions {
  locale: string;
  keyword: string;
  country: string;
  keywordData: any;
  countryData: any;
  t: (key: string, values?: Record<string, any>) => string;
}

export function generatePageMetadata({
  locale,
  keyword,
  country,
  keywordData,
  countryData,
  t
}: MetadataOptions): Metadata {
  const localizedKeyword = keywordData.title[locale] || keywordData.title.en;
  const localizedCountry = countryData.name[locale] || countryData.name.en;
  
  const title = t('meta.title', { 
    keyword: localizedKeyword,
    country: localizedCountry,
  });
  
  const description = t('meta.description', {
    keyword: localizedKeyword,
    country: localizedCountry,
    price: countryData.price.basic,
    currency: countryData.currency,
  });

  const slug = generateSlug(keyword, country);
  const canonicalUrl = `https://heir.es/${locale}/${slug}`;

  // Generate alternate language URLs
  const languages: Record<string, string> = {};
  SUPPORTED_LOCALES.forEach(loc => {
    if (isLocaleSupported(loc, countryData)) {
      languages[loc] = `https://heir.es/${loc}/${slug}`;
    }
  });

  return {
    title,
    description,
    keywords: [
      localizedKeyword,
      localizedCountry,
      'digital inheritance',
      'crypto estate planning',
      'digital will',
      'digital assets',
      'cryptocurrency inheritance',
      'blockchain will',
      'estate planning',
      'digital legacy',
      ...(keywordData.relatedKeywords[locale] || keywordData.relatedKeywords.en || []),
    ],
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Heir Digital Inheritance',
      locale: locale,
      type: 'website',
      images: [
        {
          url: `/images/og/${keyword}-${country}-${locale}.jpg`,
          width: 1200,
          height: 630,
          alt: title,
        },
        {
          url: `/images/og/${keyword}-${country}.jpg`,
          width: 1200,
          height: 630,
          alt: title,
        }
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`/images/twitter/${keyword}-${country}-${locale}.jpg`],
      creator: '@heir_digital',
      site: '@heir_digital',
    },
    alternates: {
      canonical: canonicalUrl,
      languages
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    other: {
      'price': `${countryData.currency}${countryData.price.basic}`,
      'price-range': `${countryData.currency}${countryData.price.min}-${countryData.currency}${countryData.price.max}`,
      'availability': 'in-stock',
      'geo.region': country.toUpperCase(),
      'geo.country': country.toUpperCase(),
      'target-country': country.toUpperCase(),
      'content-language': locale,
    }
  };
}

/**
 * Generate structured data for a specific route
 */
export function generateStructuredData({
  locale,
  keyword,
  country,
  keywordData,
  countryData,
  t
}: MetadataOptions) {
  const localizedKeyword = keywordData.title[locale] || keywordData.title.en;
  const localizedCountry = countryData.name[locale] || countryData.name.en;
  const slug = generateSlug(keyword, country);
  const canonicalUrl = `https://heir.es/${locale}/${slug}`;

  // Main Website Schema
  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Heir Digital Inheritance',
    url: 'https://heir.es',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://heir.es/search?q={search_term_string}',
      'query-input': 'required name=search_term_string'
    }
  };

  // Local Business Schema
  const localBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: `Heir Digital Inheritance - ${localizedCountry}`,
    description: t('schema.description', { 
      keyword: localizedKeyword, 
      country: localizedCountry 
    }),
    url: canonicalUrl,
    logo: 'https://heir.es/images/logo.png',
    image: `https://heir.es/images/og/${keyword}-${country}.jpg`,
    priceRange: `${countryData.currency}${countryData.price.min}-${countryData.currency}${countryData.price.max}`,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.8',
      reviewCount: '250',
      bestRating: '5',
      worstRating: '1'
    },
    offers: [
      {
        '@type': 'Offer',
        name: t('schema.offer.basic.name'),
        description: t('schema.offer.basic.description', { keyword: localizedKeyword }),
        price: countryData.price.basic,
        priceCurrency: countryData.currency,
        availability: 'https://schema.org/InStock',
        validFrom: new Date().toISOString(),
        category: 'Digital Inheritance Service',
        url: `${canonicalUrl}#basic-plan`
      },
      {
        '@type': 'Offer',
        name: t('schema.offer.premium.name'),
        description: t('schema.offer.premium.description', { keyword: localizedKeyword }),
        price: countryData.price.premium,
        priceCurrency: countryData.currency,
        availability: 'https://schema.org/InStock',
        validFrom: new Date().toISOString(),
        category: 'Digital Inheritance Service',
        url: `${canonicalUrl}#premium-plan`
      },
      {
        '@type': 'Offer',
        name: t('schema.offer.family.name'),
        description: t('schema.offer.family.description', { keyword: localizedKeyword }),
        price: countryData.price.family,
        priceCurrency: countryData.currency,
        availability: 'https://schema.org/InStock',
        validFrom: new Date().toISOString(),
        category: 'Digital Inheritance Service',
        url: `${canonicalUrl}#family-plan`
      }
    ],
    areaServed: {
      '@type': 'Country',
      name: localizedCountry,
      alternateName: country.toUpperCase()
    },
    serviceType: t('schema.serviceType', { keyword: localizedKeyword }),
    provider: {
      '@type': 'Organization',
      name: 'Heir Digital Inheritance',
      url: 'https://heir.es',
      logo: 'https://heir.es/images/logo.png',
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+34-900-000-000',
        contactType: 'customer service',
        availableLanguage: [locale, 'en']
      }
    }
  };

  // HowTo Schema
  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: t('howTo.title', { keyword: localizedKeyword, country: localizedCountry }),
    description: t('howTo.description', { keyword: localizedKeyword }),
    image: `https://heir.es/images/how-to-${keyword}.jpg`,
    totalTime: 'PT5M',
    estimatedCost: {
      '@type': 'MonetaryAmount',
      currency: countryData.currency,
      value: countryData.price.basic
    },
    step: [
      {
        '@type': 'HowToStep',
        name: t('howTo.step1.name'),
        text: t('howTo.step1.text', { keyword: localizedKeyword }),
        image: 'https://heir.es/images/how-to-step-1.jpg'
      },
      {
        '@type': 'HowToStep',
        name: t('howTo.step2.name'),
        text: t('howTo.step2.text'),
        image: 'https://heir.es/images/how-to-step-2.jpg'
      },
      {
        '@type': 'HowToStep',
        name: t('howTo.step3.name'),
        text: t('howTo.step3.text', { country: localizedCountry }),
        image: 'https://heir.es/images/how-to-step-3.jpg'
      }
    ],
    supply: [
      {
        '@type': 'HowToSupply',
        name: t('howTo.supplies.email')
      },
      {
        '@type': 'HowToSupply',
        name: t('howTo.supplies.phone')
      }
    ],
    tool: [
      {
        '@type': 'HowToTool',
        name: 'Heir Mobile App'
      }
    ]
  };

  // FAQ Schema
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: t('faq.q1', { keyword: localizedKeyword, country: localizedCountry }),
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('faq.a1', { keyword: localizedKeyword, country: localizedCountry })
        }
      },
      {
        '@type': 'Question',
        name: t('faq.q2', { country: localizedCountry }),
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('faq.a2', { 
            country: localizedCountry, 
            currency: countryData.currency, 
            price: countryData.price.basic 
          })
        }
      },
      {
        '@type': 'Question',
        name: t('faq.q3', { keyword: localizedKeyword }),
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('faq.a3', { keyword: localizedKeyword })
        }
      },
      {
        '@type': 'Question',
        name: t('faq.q4'),
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('faq.a4', { country: localizedCountry })
        }
      }
    ]
  };

  // Product Schema for better e-commerce visibility
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${localizedKeyword} - ${localizedCountry}`,
    description: t('schema.product.description', { 
      keyword: localizedKeyword, 
      country: localizedCountry 
    }),
    image: `https://heir.es/images/product/${keyword}-${country}.jpg`,
    brand: {
      '@type': 'Brand',
      name: 'Heir'
    },
    category: 'Digital Inheritance Service',
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.8',
      reviewCount: '250'
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: countryData.currency,
      lowPrice: countryData.price.basic,
      highPrice: countryData.price.family,
      offerCount: 3,
      availability: 'https://schema.org/InStock'
    }
  };

  return {
    website: websiteSchema,
    localBusiness: localBusinessSchema,
    howTo: howToSchema,
    faq: faqSchema,
    product: productSchema
  };
}

/**
 * Generate performance optimized images for different routes
 */
export function generateImageSources(keyword: string, country: string, locale: string) {
  const baseUrl = 'https://heir.es/images';
  
  return {
    hero: {
      desktop: `${baseUrl}/hero/${keyword}-${country}-desktop.jpg`,
      mobile: `${baseUrl}/hero/${keyword}-${country}-mobile.jpg`,
      webp: {
        desktop: `${baseUrl}/hero/${keyword}-${country}-desktop.webp`,
        mobile: `${baseUrl}/hero/${keyword}-${country}-mobile.webp`
      }
    },
    og: {
      main: `${baseUrl}/og/${keyword}-${country}.jpg`,
      localized: `${baseUrl}/og/${keyword}-${country}-${locale}.jpg`
    },
    features: keywordData.features.map((_, index) => ({
      icon: `${baseUrl}/features/${keyword}-feature-${index}.svg`,
      illustration: `${baseUrl}/features/${keyword}-feature-${index}.jpg`
    }))
  };
}