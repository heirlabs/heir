'use client';

import { useTranslations } from 'next-intl';
import SchemaOrganization from './SchemaOrganization';
import SchemaProduct from './SchemaProduct';
import SchemaFAQ from './SchemaFAQ';
import SchemaHowTo from './SchemaHowTo';
import SchemaLocalBusiness from './SchemaLocalBusiness';
import SchemaBreadcrumb from './SchemaBreadcrumb';
import SchemaReview from './SchemaReview';

interface AllSchemasProps {
  locale: string;
  countryCode?: string;
  keyword?: string;
  pageType?: 'home' | 'pricing' | 'features' | 'landing' | 'comparison';
  productType?: 'basic' | 'premium' | 'family';
  customFAQs?: Array<{
    question: string;
    answer: string;
  }>;
  customBreadcrumbs?: Array<{
    name: string;
    url: string;
    position: number;
  }>;
  pageTitle?: string;
  showLocalBusiness?: boolean;
  howToProcess?: 'setup' | 'inheritance' | 'crypto';
}

export default function AllSchemas({
  locale,
  countryCode = 'us',
  keyword,
  pageType = 'home',
  productType = 'premium',
  customFAQs,
  customBreadcrumbs,
  pageTitle,
  showLocalBusiness = true,
  howToProcess = 'setup',
}: AllSchemasProps) {
  const t = useTranslations('schema');

  const getSchemaConfig = () => {
    const baseConfig = {
      locale,
      countryCode,
      keyword,
      productType,
    };

    switch (pageType) {
      case 'home':
        return {
          ...baseConfig,
          includeAll: true,
          howToProcess: 'setup',
        };
      
      case 'pricing':
        return {
          ...baseConfig,
          includeProduct: true,
          includeReview: true,
          howToProcess: undefined,
        };
      
      case 'features':
        return {
          ...baseConfig,
          includeHowTo: true,
          howToProcess: 'setup',
        };
      
      case 'landing':
        return {
          ...baseConfig,
          includeAll: true,
          howToProcess: keyword?.toLowerCase().includes('crypto') ? 'crypto' : 'setup',
        };
      
      case 'comparison':
        return {
          ...baseConfig,
          includeProduct: true,
          includeReview: true,
          includeFAQ: true,
          howToProcess: undefined,
        };
      
      default:
        return baseConfig;
    }
  };

  const config = getSchemaConfig();

  return (
    <>
      {/* Always include Organization schema */}
      <SchemaOrganization locale={locale} />

      {/* Product schema for pricing and product pages */}
      {(pageType === 'pricing' || pageType === 'landing' || pageType === 'comparison' || config.includeProduct) && (
        <SchemaProduct
          locale={locale}
          countryCode={countryCode}
          keyword={keyword}
          productType={productType}
        />
      )}

      {/* FAQ schema for home, landing, and comparison pages */}
      {(pageType === 'home' || pageType === 'landing' || pageType === 'comparison' || config.includeFAQ) && (
        <SchemaFAQ
          locale={locale}
          countryCode={countryCode}
          keyword={keyword}
          customQuestions={customFAQs}
        />
      )}

      {/* HowTo schema for process-related pages */}
      {(pageType === 'home' || pageType === 'features' || pageType === 'landing' || config.includeHowTo) && config.howToProcess && (
        <SchemaHowTo
          locale={locale}
          keyword={keyword}
          process={config.howToProcess}
        />
      )}

      {/* Local Business schema for geo-targeted pages */}
      {showLocalBusiness && countryCode && (
        <SchemaLocalBusiness
          locale={locale}
          countryCode={countryCode}
        />
      )}

      {/* Breadcrumb schema for navigation */}
      <SchemaBreadcrumb
        locale={locale}
        customBreadcrumbs={customBreadcrumbs}
        pageTitle={pageTitle}
      />

      {/* Review and Rating schema for trust signals */}
      {(pageType === 'pricing' || pageType === 'landing' || pageType === 'comparison' || config.includeReview) && (
        <SchemaReview
          locale={locale}
          countryCode={countryCode}
          keyword={keyword}
          productType={productType}
          includeAggregateRating={true}
        />
      )}
    </>
  );
}