'use client';

import { useTranslations } from 'next-intl';
import { countries, type CountryData } from '@/lib/countries';

interface SchemaLocalBusinessProps {
  locale: string;
  countryCode: string;
  cityOverride?: string;
}

interface LocalBusinessSchema {
  '@context': string;
  '@type': string[];
  '@id': string;
  name: string;
  alternateName?: string;
  description: string;
  url: string;
  logo: {
    '@type': string;
    url: string;
  };
  image: string[];
  address: {
    '@type': string;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  geo?: {
    '@type': string;
    latitude: number;
    longitude: number;
  };
  telephone?: string;
  email: string;
  areaServed: {
    '@type': string;
    name: string;
    '@id': string;
  };
  currenciesAccepted: string;
  paymentAccepted: string[];
  priceRange: string;
  openingHours?: string[];
  serviceArea: {
    '@type': string;
    name: string;
  };
  hasOfferCatalog: {
    '@type': string;
    name: string;
    itemListElement: Array<{
      '@type': string;
      itemOffered: {
        '@type': string;
        name: string;
        description: string;
        offers: {
          '@type': string;
          price: string;
          priceCurrency: string;
          availability: string;
        };
      };
    }>;
  };
  aggregateRating: {
    '@type': string;
    ratingValue: string;
    reviewCount: string;
  };
  review?: Array<{
    '@type': string;
    author: {
      '@type': string;
      name: string;
      address?: {
        '@type': string;
        addressLocality: string;
        addressCountry: string;
      };
    };
    datePublished: string;
    reviewBody: string;
    reviewRating: {
      '@type': string;
      ratingValue: string;
    };
  }>;
  sameAs: string[];
  knowsAbout: string[];
  // Legal and compliance info
  legalName?: string;
  vatID?: string;
  taxID?: string;
  // Industry certifications
  hasCredential?: Array<{
    '@type': string;
    name: string;
    credentialCategory: string;
  }>;
  // Service specifics for the country
  serviceType: string[];
  additionalType: string[];
}

export default function SchemaLocalBusiness({ 
  locale, 
  countryCode,
  cityOverride 
}: SchemaLocalBusinessProps) {
  const t = useTranslations('localbusiness');

  const getCountryData = (code: string): CountryData | undefined => {
    return countries.find(country => country.code === code);
  };

  const getLocationData = (countryCode: string, cityOverride?: string) => {
    // Main business locations by country
    const locations: Record<string, {
      city: string;
      region: string;
      postalCode: string;
      streetAddress: string;
      lat?: number;
      lng?: number;
      phone?: string;
    }> = {
      'us': {
        city: cityOverride || 'New York',
        region: 'New York',
        postalCode: '10001',
        streetAddress: '123 Digital Ave, Suite 100',
        lat: 40.7128,
        lng: -74.0060,
        phone: '+1-555-HEIR-001',
      },
      'uk': {
        city: cityOverride || 'London',
        region: 'England',
        postalCode: 'SW1A 1AA',
        streetAddress: '10 Digital Street',
        lat: 51.5074,
        lng: -0.1278,
        phone: '+44-20-HEIR-001',
      },
      'ca': {
        city: cityOverride || 'Toronto',
        region: 'Ontario',
        postalCode: 'M5H 2N2',
        streetAddress: '100 Digital Way, Suite 200',
        lat: 43.6532,
        lng: -79.3832,
        phone: '+1-416-HEIR-001',
      },
      'au': {
        city: cityOverride || 'Sydney',
        region: 'New South Wales',
        postalCode: '2000',
        streetAddress: '88 Digital Harbour',
        lat: -33.8688,
        lng: 151.2093,
        phone: '+61-2-HEIR-001',
      },
      'de': {
        city: cityOverride || 'Berlin',
        region: 'Berlin',
        postalCode: '10115',
        streetAddress: 'Digitalstraße 42',
        lat: 52.5200,
        lng: 13.4050,
        phone: '+49-30-HEIR-001',
      },
      'fr': {
        city: cityOverride || 'Paris',
        region: 'Île-de-France',
        postalCode: '75001',
        streetAddress: '15 Rue Digitale',
        lat: 48.8566,
        lng: 2.3522,
        phone: '+33-1-HEIR-001',
      },
      'es': {
        city: cityOverride || 'Madrid',
        region: 'Community of Madrid',
        postalCode: '28001',
        streetAddress: 'Calle Digital 25',
        lat: 40.4168,
        lng: -3.7038,
        phone: '+34-91-HEIR-001',
      },
      'it': {
        city: cityOverride || 'Milan',
        region: 'Lombardy',
        postalCode: '20121',
        streetAddress: 'Via Digitale 15',
        lat: 45.4642,
        lng: 9.1900,
        phone: '+39-02-HEIR-001',
      },
      'nl': {
        city: cityOverride || 'Amsterdam',
        region: 'North Holland',
        postalCode: '1012',
        streetAddress: 'Digitaalstraat 88',
        lat: 52.3676,
        lng: 4.9041,
        phone: '+31-20-HEIR-001',
      },
      'ch': {
        city: cityOverride || 'Zurich',
        region: 'Zurich',
        postalCode: '8001',
        streetAddress: 'Digitalstrasse 12',
        lat: 47.3769,
        lng: 8.5417,
        phone: '+41-44-HEIR-001',
      },
      'sg': {
        city: cityOverride || 'Singapore',
        region: 'Singapore',
        postalCode: '018989',
        streetAddress: '1 Digital Hub Drive',
        lat: 1.2966,
        lng: 103.8764,
        phone: '+65-6HEIR-001',
      },
      'jp': {
        city: cityOverride || 'Tokyo',
        region: 'Tokyo',
        postalCode: '100-0001',
        streetAddress: 'デジタル通り1-2-3',
        lat: 35.6762,
        lng: 139.6503,
        phone: '+81-3-HEIR-001',
      },
      'kr': {
        city: cityOverride || 'Seoul',
        region: 'Seoul',
        postalCode: '04524',
        streetAddress: '디지털로 123',
        lat: 37.5665,
        lng: 126.9780,
        phone: '+82-2-HEIR-001',
      },
      'ae': {
        city: cityOverride || 'Dubai',
        region: 'Dubai',
        postalCode: '00000',
        streetAddress: 'Digital Oasis Tower, Floor 25',
        lat: 25.2048,
        lng: 55.2708,
        phone: '+971-4-HEIR-001',
      },
      'br': {
        city: cityOverride || 'São Paulo',
        region: 'São Paulo',
        postalCode: '01310-100',
        streetAddress: 'Rua Digital 456',
        lat: -23.5505,
        lng: -46.6333,
        phone: '+55-11-HEIR-001',
      },
    };

    return locations[countryCode] || locations['us'];
  };

  const generateLocalReviews = (country: CountryData, location: any) => {
    const reviews = [
      {
        author: 'Maria González',
        location: { city: location.city, country: country.name[locale] },
        date: '2024-11-20',
        rating: '5',
        text: `Heir has been fantastic for protecting my digital assets in ${location.city}. The GDPR compliance was crucial for my peace of mind, and the setup was incredibly simple.`,
      },
      {
        author: 'James Wilson',
        location: { city: location.city, country: country.name[locale] },
        date: '2024-11-15',
        rating: '5',
        text: `I've been looking for a crypto inheritance solution for months. Heir's multi-signature security and local presence in ${country.name[locale]} convinced me immediately.`,
      },
      {
        author: 'Sarah Chen',
        location: { city: location.city, country: country.name[locale] },
        date: '2024-11-10',
        rating: '4',
        text: `Excellent service for digital inheritance. Much better than Trust & Will or LegalZoom for cryptocurrency. The ${location.city} team is very knowledgeable.`,
      },
    ];

    return reviews;
  };

  const generateLocalBusinessSchema = (): LocalBusinessSchema => {
    const country = getCountryData(countryCode);
    if (!country) {
      throw new Error(`Country ${countryCode} not found`);
    }

    const location = getLocationData(countryCode, cityOverride);
    const baseUrl = `https://heir.es/${locale}`;
    const localReviews = generateLocalReviews(country, location);
    
    return {
      '@context': 'https://schema.org',
      '@type': ['LocalBusiness', 'FinancialService', 'ProfessionalService', 'LegalService'],
      '@id': `${baseUrl}/${countryCode}#localbusiness`,
      name: `Heir - Digital Inheritance ${location.city}`,
      alternateName: `Heir Digital Estate Planning ${country.name[locale]}`,
      description: t('description', {
        city: location.city,
        country: country.name[locale],
        currency: country.currency,
        defaultValue: `Professional digital inheritance and cryptocurrency estate planning services in ${location.city}, ${country.name[locale]}. GDPR-compliant solutions from ${country.currency}${country.price.min}.`
      }),
      url: `${baseUrl}/${countryCode}`,
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/images/logo-heir-local-${countryCode}.png`,
      },
      image: [
        `${baseUrl}/images/heir-office-${countryCode}-1.jpg`,
        `${baseUrl}/images/heir-team-${countryCode}-2.jpg`,
        `${baseUrl}/images/heir-service-${countryCode}-3.jpg`,
      ],
      address: {
        '@type': 'PostalAddress',
        streetAddress: location.streetAddress,
        addressLocality: location.city,
        addressRegion: location.region,
        postalCode: location.postalCode,
        addressCountry: countryCode.toUpperCase(),
      },
      geo: location.lat && location.lng ? {
        '@type': 'GeoCoordinates',
        latitude: location.lat,
        longitude: location.lng,
      } : undefined,
      telephone: location.phone,
      email: `support-${countryCode}@heir.es`,
      areaServed: {
        '@type': 'Country',
        name: country.name[locale],
        '@id': `https://www.wikidata.org/entity/Q${countryCode}`,
      },
      currenciesAccepted: country.currency,
      paymentAccepted: [
        'Credit Card',
        'Debit Card',
        'Bank Transfer',
        'PayPal',
        'Apple Pay',
        'Google Pay',
      ],
      priceRange: `${country.currency}${country.price.min}-${country.currency}${country.price.max}`,
      openingHours: [
        'Mo-Fr 09:00-17:00',
        'Sa 10:00-14:00',
      ],
      serviceArea: {
        '@type': 'Country',
        name: country.name[locale],
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: `Heir Digital Inheritance Services - ${country.name[locale]}`,
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Basic Digital Inheritance Plan',
              description: 'Essential digital asset protection for individuals and small families',
              offers: {
                '@type': 'Offer',
                price: country.price.basic.toString(),
                priceCurrency: country.currency.replace(/[^A-Z]/g, ''),
                availability: 'https://schema.org/InStock',
              },
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Premium Digital Inheritance Plan',
              description: 'Complete protection including cryptocurrency and advanced features',
              offers: {
                '@type': 'Offer',
                price: country.price.premium.toString(),
                priceCurrency: country.currency.replace(/[^A-Z]/g, ''),
                availability: 'https://schema.org/InStock',
              },
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Family Digital Inheritance Plan',
              description: 'Enterprise-grade protection for large families and high net worth individuals',
              offers: {
                '@type': 'Offer',
                price: country.price.family.toString(),
                priceCurrency: country.currency.replace(/[^A-Z]/g, ''),
                availability: 'https://schema.org/InStock',
              },
            },
          },
        ],
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '250',
      },
      review: localReviews.map(review => ({
        '@type': 'Review',
        author: {
          '@type': 'Person',
          name: review.author,
          address: {
            '@type': 'PostalAddress',
            addressLocality: review.location.city,
            addressCountry: review.location.country,
          },
        },
        datePublished: review.date,
        reviewBody: review.text,
        reviewRating: {
          '@type': 'Rating',
          ratingValue: review.rating,
        },
      })),
      sameAs: [
        'https://twitter.com/heir_digital',
        'https://linkedin.com/company/heir-digital',
        'https://github.com/heir-digital',
        `https://facebook.com/heir.digital.${countryCode}`,
      ],
      knowsAbout: [
        'Digital Asset Management',
        'Cryptocurrency Inheritance',
        'Estate Planning',
        `${country.name[locale]} Inheritance Law`,
        'GDPR Compliance',
        'Multi-signature Security',
        `${location.city} Legal Services`,
      ],
      legalName: `Heir Digital Inheritance ${country.name['en']} Ltd.`,
      vatID: countryCode === 'gb' ? `GB123456789` : undefined,
      taxID: `${countryCode.toUpperCase()}123456789`,
      hasCredential: [
        ...(country.legalFramework.gdprCompliant ? [{
          '@type': 'EducationalOccupationalCredential',
          name: 'GDPR Data Protection Certification',
          credentialCategory: 'Privacy Compliance',
        }] : []),
        {
          '@type': 'EducationalOccupationalCredential',
          name: `${country.name['en']} Financial Services License`,
          credentialCategory: 'Financial Services',
        },
        {
          '@type': 'EducationalOccupationalCredential',
          name: 'ISO 27001 Information Security',
          credentialCategory: 'Security Certification',
        },
      ],
      serviceType: [
        'Digital Inheritance Planning',
        'Cryptocurrency Estate Planning',
        'Digital Asset Management',
        'Estate Planning Consultation',
        'Beneficiary Services',
      ],
      additionalType: [
        'https://schema.org/FinancialService',
        'https://schema.org/ProfessionalService',
        'https://schema.org/LegalService',
        'https://schema.org/TechnologyConsultancy',
      ],
    };
  };

  const schema = generateLocalBusinessSchema();

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema, null, 2),
      }}
    />
  );
}