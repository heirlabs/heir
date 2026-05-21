'use client';

import { useTranslations } from 'next-intl';

interface SchemaOrganizationProps {
  locale: string;
}

interface OrganizationSchema {
  '@context': string;
  '@type': string;
  '@id': string;
  name: string;
  alternateName?: string;
  url: string;
  logo: {
    '@type': string;
    url: string;
    width: number;
    height: number;
  };
  description: string;
  foundingDate: string;
  founder: Array<{
    '@type': string;
    name: string;
  }>;
  address: {
    '@type': string;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  contactPoint: Array<{
    '@type': string;
    telephone?: string;
    contactType: string;
    email?: string;
    availableLanguage: string[];
    areaServed: string;
  }>;
  sameAs: string[];
  areaServed: Array<{
    '@type': string;
    name: string;
  }>;
  knowsAbout: string[];
  award?: string[];
  aggregateRating: {
    '@type': string;
    ratingValue: string;
    reviewCount: string;
    bestRating: string;
    worstRating: string;
  };
  // Competitive differentiation
  hasOfferCatalog: {
    '@type': string;
    name: string;
    itemListElement: Array<{
      '@type': string;
      itemOffered: {
        '@type': string;
        name: string;
        description: string;
        category: string;
        additionalType?: string;
      };
    }>;
  };
  // Security credentials
  hasCredential?: Array<{
    '@type': string;
    name: string;
    credentialCategory: string;
    recognizedBy: {
      '@type': string;
      name: string;
    };
  }>;
  // Compliance framework
  operatingSystem?: string[];
  serviceType: string;
  additionalType: string[];
}

export default function SchemaOrganization({ locale }: SchemaOrganizationProps) {
  const t = useTranslations('organization');

  const generateOrganizationSchema = (): OrganizationSchema => {
    const baseUrl = `https://heir.es`;
    
    return {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${baseUrl}/#organization`,
      name: 'Heir',
      alternateName: 'Heir Digital Inheritance',
      url: baseUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/images/logo-heir-512x512.png`,
        width: 512,
        height: 512,
      },
      description: t('description', {
        defaultValue: 'GDPR-compliant digital inheritance platform for cryptocurrency and digital assets with military-grade security. Trusted by 10,000+ families worldwide.'
      }),
      foundingDate: '2023-01-15',
      founder: [
        {
          '@type': 'Person',
          name: 'Heir Founding Team',
        },
      ],
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Calle de Alcalá 123',
        addressLocality: 'Madrid',
        addressRegion: 'Community of Madrid',
        postalCode: '28009',
        addressCountry: 'ES',
      },
      contactPoint: [
        {
          '@type': 'ContactPoint',
          email: 'support@heir.es',
          contactType: 'Customer Support',
          availableLanguage: ['English', 'Spanish', 'German', 'French', 'Italian', 'Dutch', 'Portuguese', 'Japanese', 'Korean', 'Arabic'],
          areaServed: 'Worldwide',
        },
        {
          '@type': 'ContactPoint',
          email: 'legal@heir.es',
          contactType: 'Legal',
          availableLanguage: ['English', 'Spanish', 'German', 'French'],
          areaServed: 'Europe',
        },
      ],
      sameAs: [
        'https://twitter.com/heir_digital',
        'https://linkedin.com/company/heir-digital',
        'https://github.com/heir-digital',
        'https://discord.gg/heir',
      ],
      areaServed: [
        { '@type': 'Country', name: 'United States' },
        { '@type': 'Country', name: 'United Kingdom' },
        { '@type': 'Country', name: 'Canada' },
        { '@type': 'Country', name: 'Australia' },
        { '@type': 'Country', name: 'Germany' },
        { '@type': 'Country', name: 'France' },
        { '@type': 'Country', name: 'Spain' },
        { '@type': 'Country', name: 'Italy' },
        { '@type': 'Country', name: 'Netherlands' },
        { '@type': 'Country', name: 'Switzerland' },
        { '@type': 'Country', name: 'Singapore' },
        { '@type': 'Country', name: 'Japan' },
        { '@type': 'Country', name: 'South Korea' },
        { '@type': 'Country', name: 'United Arab Emirates' },
        { '@type': 'Country', name: 'Brazil' },
      ],
      knowsAbout: [
        'Digital Asset Management',
        'Cryptocurrency Inheritance',
        'Estate Planning',
        'GDPR Compliance',
        'Multi-signature Security',
        'Digital Will Creation',
        'Beneficiary Management',
        'Zero-Knowledge Encryption',
        'DeFi Asset Protection',
        'Smart Contract Inheritance',
      ],
      award: [
        'Best Digital Inheritance Platform 2024',
        'GDPR Excellence Award',
        'Crypto Security Innovation Award',
      ],
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '250',
        bestRating: '5',
        worstRating: '1',
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Digital Inheritance Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Multi-signature Cryptocurrency Inheritance',
              description: 'Advanced cryptographic inheritance for Bitcoin, Ethereum, DeFi, and 100+ cryptocurrencies with multi-signature security',
              category: 'Cryptocurrency Services',
              additionalType: 'https://schema.org/FinancialService',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'GDPR-Compliant Digital Asset Vault',
              description: 'Military-grade encrypted storage for passwords, documents, and digital accounts with full GDPR compliance',
              category: 'Digital Security Services',
              additionalType: 'https://schema.org/SecurityService',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Zero-Knowledge Emergency Access',
              description: 'Time-locked emergency access system with customizable waiting periods and zero-knowledge architecture',
              category: 'Emergency Services',
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Legal Template Generation',
              description: 'Attorney-reviewed digital will templates with legal validity in 15+ countries',
              category: 'Legal Services',
              additionalType: 'https://schema.org/LegalService',
            },
          },
        ],
      },
      hasCredential: [
        {
          '@type': 'EducationalOccupationalCredential',
          name: 'GDPR Data Protection Officer Certification',
          credentialCategory: 'Professional Certification',
          recognizedBy: {
            '@type': 'Organization',
            name: 'European Data Protection Board',
          },
        },
        {
          '@type': 'EducationalOccupationalCredential',
          name: 'ISO 27001 Information Security Management',
          credentialCategory: 'Security Certification',
          recognizedBy: {
            '@type': 'Organization',
            name: 'International Organization for Standardization',
          },
        },
      ],
      operatingSystem: ['GDPR Compliance Framework', 'ISO 27001 Security Standards', 'Zero-Knowledge Architecture'],
      serviceType: 'Digital Inheritance and Estate Planning',
      additionalType: [
        'https://schema.org/FinancialService',
        'https://schema.org/ProfessionalService',
        'https://schema.org/LegalService',
        'https://schema.org/SecurityService',
      ],
    };
  };

  const schema = generateOrganizationSchema();

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema, null, 2),
      }}
    />
  );
}