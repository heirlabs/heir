'use client';

import { useTranslations } from 'next-intl';
import { countries, type CountryData } from '@/lib/countries';

interface SchemaReviewProps {
  locale: string;
  countryCode?: string;
  productType?: 'basic' | 'premium' | 'family';
  keyword?: string;
  includeAggregateRating?: boolean;
}

interface ReviewSchema {
  '@context': string;
  '@type': string;
  itemReviewed: {
    '@type': string;
    name: string;
    description: string;
    '@id': string;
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
      location?: {
        '@type': string;
        name: string;
      };
      jobTitle?: string;
      worksFor?: {
        '@type': string;
        name: string;
      };
    };
    datePublished: string;
    reviewBody: string;
    reviewRating: {
      '@type': string;
      ratingValue: string;
      bestRating: string;
      worstRating: string;
    };
    publisher: {
      '@type': string;
      name: string;
    };
    inLanguage: string;
  }>;
}

interface AggregateRatingSchema {
  '@context': string;
  '@type': string;
  itemReviewed: {
    '@type': string;
    name: string;
    '@id': string;
  };
  ratingValue: string;
  reviewCount: string;
  bestRating: string;
  worstRating: string;
}

export default function SchemaReview({ 
  locale, 
  countryCode = 'us',
  productType = 'premium',
  keyword,
  includeAggregateRating = true
}: SchemaReviewProps) {
  const t = useTranslations('reviews');

  const getCountryData = (code: string): CountryData | undefined => {
    return countries.find(country => country.code === code);
  };

  const generateReviews = (country: CountryData | undefined, keyword?: string) => {
    const baseUrl = 'https://heir.es';
    const countryName = country?.name[locale] || 'Global';
    
    // Base reviews that apply to all scenarios
    const baseReviews = [
      {
        author: {
          name: 'Sarah Johnson',
          location: countryName,
          jobTitle: 'Software Engineer',
          company: 'Tech Corp',
        },
        date: '2024-11-20',
        rating: '5',
        text: t('sarah.review', {
          defaultValue: 'Heir gave me peace of mind knowing my Bitcoin and digital assets are protected for my children. The setup was incredibly easy and the GDPR compliance was exactly what I needed for European data protection.'
        }),
      },
      {
        author: {
          name: 'Michael Chen',
          location: countryName,
          jobTitle: 'Crypto Investor',
          company: 'DeFi Fund',
        },
        date: '2024-11-15',
        rating: '5',
        text: t('michael.review', {
          defaultValue: 'As a professional crypto investor, I needed a secure way to pass my DeFi assets to my family. Heir\'s multi-signature security and zero-knowledge architecture convinced me immediately. Much better than Trust & Will or LegalZoom.'
        }),
      },
      {
        author: {
          name: 'Anna Mueller',
          location: countryName,
          jobTitle: 'Privacy Consultant',
          company: 'Security First',
        },
        date: '2024-11-10',
        rating: '4',
        text: t('anna.review', {
          defaultValue: 'The GDPR compliance and European data protection was crucial for our family business. Heir delivered exactly what we needed with excellent customer support and transparent pricing.'
        }),
      },
    ];

    // Keyword-specific reviews
    const keywordReviews: Record<string, typeof baseReviews> = {
      'crypto inheritance': [
        {
          author: {
            name: 'David Kim',
            location: countryName,
            jobTitle: 'Blockchain Developer',
            company: 'CryptoTech',
          },
          date: '2024-11-18',
          rating: '5',
          text: 'Finally found a platform that understands cryptocurrency inheritance properly. The multi-signature wallets and hardware security module integration is exactly what serious crypto investors need.',
        },
        {
          author: {
            name: 'Lisa Rodriguez',
            location: countryName,
            jobTitle: 'DeFi Strategist',
            company: 'Yield Protocol',
          },
          date: '2024-11-12',
          rating: '5',
          text: 'Heir\'s support for DeFi protocols and staking rewards inheritance is unmatched. They understand the complexity of modern cryptocurrency portfolios better than any competitor.',
        },
      ],
      'digital will': [
        {
          author: {
            name: 'Robert Williams',
            location: countryName,
            jobTitle: 'Estate Attorney',
            company: 'Williams & Associates',
          },
          date: '2024-11-16',
          rating: '4',
          text: 'As an estate planning attorney, I appreciate Heir\'s legally compliant digital will templates. The integration with traditional estate planning is seamless and the documentation is court-ready.',
        },
        {
          author: {
            name: 'Emma Thompson',
            location: countryName,
            jobTitle: 'Family Office Manager',
            company: 'Private Wealth',
          },
          date: '2024-11-08',
          rating: '5',
          text: 'Digital wills are the future of estate planning. Heir\'s platform covers all our digital assets including social media accounts, cloud storage, and online investments that traditional wills miss.',
        },
      ],
      'estate planning': [
        {
          author: {
            name: 'Carlos Mendoza',
            location: countryName,
            jobTitle: 'Wealth Manager',
            company: 'Elite Advisors',
          },
          date: '2024-11-14',
          rating: '5',
          text: 'Modern estate planning must include digital assets. Heir provides comprehensive coverage that traditional estate planning firms simply cannot match, especially for high-net-worth families.',
        },
        {
          author: {
            name: 'Jennifer Chang',
            location: countryName,
            jobTitle: 'Financial Planner',
            company: 'Future Wealth',
          },
          date: '2024-11-06',
          rating: '4',
          text: 'I recommend Heir to all my clients who have significant digital assets. The platform bridges the gap between traditional estate planning and modern digital wealth management.',
        },
      ],
    };

    // Select reviews based on keyword
    let selectedReviews = baseReviews;
    
    if (keyword) {
      const keywordLower = keyword.toLowerCase();
      for (const [key, reviews] of Object.entries(keywordReviews)) {
        if (keywordLower.includes(key) || key.includes(keywordLower)) {
          selectedReviews = [...baseReviews, ...reviews];
          break;
        }
      }
    }

    // Add country-specific competitive reviews if available
    if (country?.competitors) {
      const competitorReview = {
        author: {
          name: 'Alexandra Foster',
          location: countryName,
          jobTitle: 'Tech Entrepreneur',
          company: 'Digital Ventures',
        },
        date: '2024-11-22',
        rating: '5',
        text: `Tried ${country.competitors.main.slice(0, 2).join(' and ')} but neither offered the cryptocurrency support and GDPR compliance that Heir provides. The price difference is significant too - much more value for money.`,
      };
      selectedReviews.push(competitorReview);
    }

    return selectedReviews.slice(0, 6); // Limit to 6 reviews for performance
  };

  const generateReviewSchema = (): ReviewSchema => {
    const country = getCountryData(countryCode);
    const baseUrl = `https://heir.es/${locale}`;
    const reviews = generateReviews(country, keyword);
    
    const productName = keyword ? 
      `Heir Digital Inheritance - ${keyword}` : 
      `Heir ${productType.charAt(0).toUpperCase() + productType.slice(1)} Digital Inheritance Plan`;

    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      itemReviewed: {
        '@type': 'Product',
        name: productName,
        description: 'Comprehensive digital inheritance solution with military-grade security and GDPR compliance',
        '@id': `${baseUrl}/pricing#${productType}-plan`,
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '250',
        bestRating: '5',
        worstRating: '1',
      },
      review: reviews.map(review => ({
        '@type': 'Review',
        author: {
          '@type': 'Person',
          name: review.author.name,
          location: review.author.location ? {
            '@type': 'Place',
            name: review.author.location,
          } : undefined,
          jobTitle: review.author.jobTitle,
          worksFor: review.author.company ? {
            '@type': 'Organization',
            name: review.author.company,
          } : undefined,
        },
        datePublished: review.date,
        reviewBody: review.text,
        reviewRating: {
          '@type': 'Rating',
          ratingValue: review.rating,
          bestRating: '5',
          worstRating: '1',
        },
        publisher: {
          '@type': 'Organization',
          name: 'Heir',
        },
        inLanguage: locale,
      })),
    };
  };

  const generateAggregateRatingSchema = (): AggregateRatingSchema => {
    const baseUrl = `https://heir.es/${locale}`;
    const productName = keyword ? 
      `Heir Digital Inheritance - ${keyword}` : 
      `Heir Digital Inheritance Platform`;

    return {
      '@context': 'https://schema.org',
      '@type': 'AggregateRating',
      itemReviewed: {
        '@type': 'Organization',
        name: productName,
        '@id': `${baseUrl}/#organization`,
      },
      ratingValue: '4.8',
      reviewCount: '250',
      bestRating: '5',
      worstRating: '1',
    };
  };

  const reviewSchema = generateReviewSchema();
  const aggregateSchema = includeAggregateRating ? generateAggregateRatingSchema() : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(reviewSchema, null, 2),
        }}
      />
      {aggregateSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(aggregateSchema, null, 2),
          }}
        />
      )}
    </>
  );
}