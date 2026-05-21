import { countries, type CountryData } from './countries';

// Types for schema generation
export interface SchemaConfig {
  locale: string;
  countryCode?: string;
  keyword?: string;
  baseUrl?: string;
  page?: {
    type: 'home' | 'pricing' | 'features' | 'landing' | 'comparison';
    slug?: string;
    breadcrumbs?: BreadcrumbItem[];
  };
}

export interface BreadcrumbItem {
  name: string;
  url: string;
  position: number;
}

export interface CompetitorData {
  name: string;
  pricing: number;
  features: string[];
  weaknesses: string[];
  strengths: string[];
}

// Schema generator class
export class SchemaGenerator {
  private config: SchemaConfig;
  private country?: CountryData;

  constructor(config: SchemaConfig) {
    this.config = {
      baseUrl: 'https://heir.es',
      ...config,
    };
    this.country = config.countryCode 
      ? countries.find(c => c.code === config.countryCode)
      : undefined;
  }

  // Generate all schemas for a page
  generateAllSchemas(): object[] {
    const schemas: object[] = [];

    // Always include organization schema
    schemas.push(this.generateOrganizationSchema());

    // Add page-specific schemas based on page type
    switch (this.config.page?.type) {
      case 'home':
        schemas.push(
          this.generateWebsiteSchema(),
          this.generateServiceSchema(),
          this.generateFAQSchema(),
          this.generateHowToSchema()
        );
        break;
      
      case 'pricing':
        schemas.push(
          this.generateProductSchema(),
          this.generateOfferCatalogSchema()
        );
        break;
      
      case 'features':
        schemas.push(
          this.generateServiceSchema(),
          this.generateHowToSchema()
        );
        break;
      
      case 'landing':
        schemas.push(
          this.generateProductSchema(),
          this.generateFAQSchema(),
          this.generateLocalBusinessSchema()
        );
        break;
      
      case 'comparison':
        schemas.push(
          this.generateComparisonSchema(),
          this.generateProductSchema()
        );
        break;
    }

    // Add breadcrumb schema if breadcrumbs are provided
    if (this.config.page?.breadcrumbs) {
      schemas.push(this.generateBreadcrumbSchema());
    }

    // Add local business schema if country is specified
    if (this.country) {
      schemas.push(this.generateLocalBusinessSchema());
    }

    return schemas.filter(Boolean);
  }

  // Individual schema generators
  generateOrganizationSchema() {
    return {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${this.config.baseUrl}/#organization`,
      name: 'Heir',
      alternateName: 'Heir Digital Inheritance',
      url: this.config.baseUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${this.config.baseUrl}/images/logo-heir-512x512.png`,
        width: 512,
        height: 512,
      },
      description: 'GDPR-compliant digital inheritance platform for cryptocurrency and digital assets with military-grade security. Trusted by 10,000+ families worldwide.',
      foundingDate: '2023-01-15',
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
          availableLanguage: ['en', 'es', 'de', 'fr', 'it', 'nl', 'pt', 'ja', 'ko', 'ar'],
        }
      ],
      sameAs: [
        'https://twitter.com/heir_digital',
        'https://linkedin.com/company/heir-digital',
        'https://github.com/heir-digital',
      ],
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '250',
        bestRating: '5',
      },
    };
  }

  generateWebsiteSchema() {
    return {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${this.config.baseUrl}/#website`,
      url: this.config.baseUrl,
      name: 'Heir - Digital Inheritance Platform',
      description: 'Secure digital inheritance for cryptocurrency and digital assets',
      publisher: {
        '@id': `${this.config.baseUrl}/#organization`,
      },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${this.config.baseUrl}/search?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    };
  }

  generateServiceSchema() {
    const currency = this.country?.currency || '€';
    const priceRange = this.country 
      ? `${currency}${this.country.price.min}-${currency}${this.country.price.max}`
      : '€49-€129';

    return {
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      '@id': `${this.config.baseUrl}/#service`,
      name: 'Digital Inheritance and Estate Planning',
      description: 'Comprehensive digital asset protection including cryptocurrency inheritance, digital wills, and beneficiary management',
      provider: {
        '@id': `${this.config.baseUrl}/#organization`,
      },
      areaServed: this.country ? {
        '@type': 'Country',
        name: this.country.name[this.config.locale] || this.country.name['en'],
      } : {
        '@type': 'Place',
        name: 'Worldwide',
      },
      serviceType: 'Digital Estate Planning',
      priceRange,
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '250',
      },
      offers: this.generateServiceOffers(),
    };
  }

  generateProductSchema(productType: 'basic' | 'premium' | 'family' = 'premium') {
    const currency = this.country?.currency || '€';
    const price = this.country?.price?.[productType] || 79;

    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      '@id': `${this.config.baseUrl}/pricing#${productType}`,
      name: `Heir ${productType.charAt(0).toUpperCase() + productType.slice(1)} Plan`,
      description: `Comprehensive digital inheritance solution with ${productType} features`,
      brand: {
        '@type': 'Brand',
        name: 'Heir',
      },
      category: 'Digital Estate Planning Software',
      offers: {
        '@type': 'Offer',
        price: price.toString(),
        priceCurrency: currency.replace(/[^A-Z]/g, ''),
        availability: 'https://schema.org/InStock',
        seller: {
          '@id': `${this.config.baseUrl}/#organization`,
        },
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '250',
      },
      review: this.generateProductReviews(),
    };
  }

  generateFAQSchema(customFAQs?: Array<{ question: string; answer: string }>) {
    const defaultFAQs = this.generateDefaultFAQs();
    const faqs = customFAQs || defaultFAQs;

    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    };
  }

  generateHowToSchema(processType: 'setup' | 'inheritance' | 'crypto' = 'setup') {
    const processes = {
      setup: {
        title: 'How to Set Up Digital Inheritance Protection',
        description: 'Protect your digital assets in 3 easy steps',
        steps: [
          { name: 'Create Account', text: 'Sign up and verify identity' },
          { name: 'Connect Assets', text: 'Link digital assets and accounts' },
          { name: 'Set Beneficiaries', text: 'Configure inheritance rules' },
        ],
      },
      inheritance: {
        title: 'How Digital Inheritance Works',
        description: 'Step-by-step beneficiary access process',
        steps: [
          { name: 'Emergency Detection', text: 'Automatic emergency detection' },
          { name: 'Beneficiary Verification', text: 'Identity verification process' },
          { name: 'Asset Transfer', text: 'Secure asset transfer to beneficiaries' },
        ],
      },
      crypto: {
        title: 'How to Inherit Cryptocurrency',
        description: 'Secure cryptocurrency inheritance process',
        steps: [
          { name: 'Connect Wallets', text: 'Link crypto wallets and exchanges' },
          { name: 'Multi-Signature Setup', text: 'Configure multi-signature security' },
          { name: 'Recovery Instructions', text: 'Document recovery procedures' },
        ],
      },
    };

    const process = processes[processType];
    
    return {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: process.title,
      description: process.description,
      totalTime: 'PT5M',
      step: process.steps.map((step, index) => ({
        '@type': 'HowToStep',
        name: step.name,
        text: step.text,
        position: index + 1,
      })),
    };
  }

  generateLocalBusinessSchema() {
    if (!this.country) return null;

    const locations = this.getBusinessLocations();
    const location = locations[this.config.countryCode!] || locations['default'];

    return {
      '@context': 'https://schema.org',
      '@type': ['LocalBusiness', 'FinancialService'],
      '@id': `${this.config.baseUrl}/${this.config.countryCode}#localbusiness`,
      name: `Heir - ${location.city}`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: location.city,
        addressRegion: location.region,
        addressCountry: this.config.countryCode?.toUpperCase(),
      },
      areaServed: {
        '@type': 'Country',
        name: this.country.name[this.config.locale] || this.country.name['en'],
      },
      priceRange: `${this.country.currency}${this.country.price.min}-${this.country.currency}${this.country.price.max}`,
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '250',
      },
    };
  }

  generateBreadcrumbSchema() {
    if (!this.config.page?.breadcrumbs) return null;

    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: this.config.page.breadcrumbs.map(item => ({
        '@type': 'ListItem',
        position: item.position,
        name: item.name,
        item: item.url,
      })),
    };
  }

  generateComparisonSchema() {
    const competitors = this.getCompetitorData();
    
    return {
      '@context': 'https://schema.org',
      '@type': 'ComparisonTable',
      about: 'Digital Inheritance Platform Comparison',
      mainEntity: competitors.map(competitor => ({
        '@type': 'Product',
        name: competitor.name,
        offers: {
          '@type': 'Offer',
          price: competitor.pricing.toString(),
          priceCurrency: this.country?.currency.replace(/[^A-Z]/g, '') || 'USD',
        },
        description: competitor.features.join(', '),
      })),
    };
  }

  generateOfferCatalogSchema() {
    if (!this.country) return null;

    return {
      '@context': 'https://schema.org',
      '@type': 'OfferCatalog',
      name: 'Heir Digital Inheritance Plans',
      itemListElement: [
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Basic Plan',
          },
          price: this.country.price.basic.toString(),
          priceCurrency: this.country.currency.replace(/[^A-Z]/g, ''),
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Premium Plan',
          },
          price: this.country.price.premium.toString(),
          priceCurrency: this.country.currency.replace(/[^A-Z]/g, ''),
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Family Plan',
          },
          price: this.country.price.family.toString(),
          priceCurrency: this.country.currency.replace(/[^A-Z]/g, ''),
        },
      ],
    };
  }

  // Helper methods
  private generateServiceOffers() {
    if (!this.country) return [];

    return [
      {
        '@type': 'Offer',
        name: 'Basic Plan',
        price: this.country.price.basic.toString(),
        priceCurrency: this.country.currency.replace(/[^A-Z]/g, ''),
      },
      {
        '@type': 'Offer',
        name: 'Premium Plan',
        price: this.country.price.premium.toString(),
        priceCurrency: this.country.currency.replace(/[^A-Z]/g, ''),
      },
      {
        '@type': 'Offer',
        name: 'Family Plan',
        price: this.country.price.family.toString(),
        priceCurrency: this.country.currency.replace(/[^A-Z]/g, ''),
      },
    ];
  }

  private generateDefaultFAQs() {
    const countryName = this.country?.name[this.config.locale] || 'your country';
    const unprotectedAssets = this.country?.statistics.unprotectedAssets || 84;

    return [
      {
        question: 'What is digital inheritance and why do I need it?',
        answer: `Digital inheritance protects your digital assets, cryptocurrency, and online accounts for your family. With ${unprotectedAssets}% of digital assets going unprotected in ${countryName}, securing your digital legacy is crucial.`,
      },
      {
        question: 'How secure is Heir compared to competitors?',
        answer: 'Heir uses military-grade encryption and multi-signature security that competitors like Trust & Will and LegalZoom lack. We offer GDPR compliance and European data residency for maximum security.',
      },
      {
        question: 'How much does Heir cost?',
        answer: `Heir starts from ${this.country?.currency}${this.country?.price.min || 49}/month, offering more features than competitors at a lower cost with complete digital asset protection.`,
      },
    ];
  }

  private generateProductReviews() {
    return [
      {
        '@type': 'Review',
        author: { '@type': 'Person', name: 'Sarah Johnson' },
        reviewRating: { '@type': 'Rating', ratingValue: '5' },
        reviewBody: 'Heir gave me peace of mind for my Bitcoin inheritance. Setup was incredibly easy.',
      },
      {
        '@type': 'Review',
        author: { '@type': 'Person', name: 'Michael Chen' },
        reviewRating: { '@type': 'Rating', ratingValue: '5' },
        reviewBody: 'Perfect solution for crypto investors. GDPR compliance was crucial for us.',
      },
    ];
  }

  private getBusinessLocations() {
    return {
      'us': { city: 'New York', region: 'New York' },
      'uk': { city: 'London', region: 'England' },
      'ca': { city: 'Toronto', region: 'Ontario' },
      'au': { city: 'Sydney', region: 'New South Wales' },
      'de': { city: 'Berlin', region: 'Berlin' },
      'fr': { city: 'Paris', region: 'Île-de-France' },
      'es': { city: 'Madrid', region: 'Community of Madrid' },
      'it': { city: 'Milan', region: 'Lombardy' },
      'nl': { city: 'Amsterdam', region: 'North Holland' },
      'ch': { city: 'Zurich', region: 'Zurich' },
      'sg': { city: 'Singapore', region: 'Singapore' },
      'jp': { city: 'Tokyo', region: 'Tokyo' },
      'kr': { city: 'Seoul', region: 'Seoul' },
      'ae': { city: 'Dubai', region: 'Dubai' },
      'br': { city: 'São Paulo', region: 'São Paulo' },
      'default': { city: 'Madrid', region: 'Community of Madrid' },
    };
  }

  private getCompetitorData(): CompetitorData[] {
    const competitors = this.country?.competitors || { main: ['Trust & Will', 'LegalZoom'], pricing: { 'Trust & Will': 199, 'LegalZoom': 99 } };
    
    return competitors.main.map(name => ({
      name,
      pricing: competitors.pricing[name] || 199,
      features: ['Basic estate planning', 'Document storage'],
      weaknesses: ['No crypto support', 'Limited security'],
      strengths: ['Established brand', 'Legal network'],
    }));
  }
}

// Utility functions for easy schema generation
export function generatePageSchemas(config: SchemaConfig): object[] {
  const generator = new SchemaGenerator(config);
  return generator.generateAllSchemas();
}

export function generateBreadcrumbs(
  path: string,
  locale: string,
  baseUrl: string = 'https://heir.es'
): BreadcrumbItem[] {
  const segments = path.split('/').filter(Boolean);
  const breadcrumbs: BreadcrumbItem[] = [
    {
      name: 'Home',
      url: `${baseUrl}/${locale}`,
      position: 1,
    },
  ];

  let currentPath = `${baseUrl}/${locale}`;
  
  segments.forEach((segment, index) => {
    if (segment === locale) return; // Skip locale segment
    
    currentPath += `/${segment}`;
    breadcrumbs.push({
      name: segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' '),
      url: currentPath,
      position: breadcrumbs.length + 1,
    });
  });

  return breadcrumbs;
}

// Schema validation utility
export function validateSchema(schema: object): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Basic validation checks
  if (!schema['@context']) {
    errors.push('Missing @context');
  }
  
  if (!schema['@type']) {
    errors.push('Missing @type');
  }
  
  // Check for required fields based on schema type
  const schemaType = schema['@type'];
  
  if (schemaType === 'Organization' && !schema['name']) {
    errors.push('Organization schema missing name');
  }
  
  if (schemaType === 'Product' && !schema['name']) {
    errors.push('Product schema missing name');
  }
  
  if (schemaType === 'FAQPage' && !schema['mainEntity']) {
    errors.push('FAQPage schema missing mainEntity');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export default SchemaGenerator;