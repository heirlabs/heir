// =============================================================================
// CORE TYPE DEFINITIONS FOR HEIR SEO NEXT PROJECT
// =============================================================================

// Supported Locales
export type SupportedLocale = 
  | 'en' 
  | 'es' 
  | 'de' 
  | 'fr' 
  | 'it' 
  | 'nl' 
  | 'pt' 
  | 'ja' 
  | 'ko' 
  | 'ar';

// Currency Types  
export type Currency = '$' | '€' | '£' | 'C$' | 'A$' | 'CHF' | 'S$' | '¥' | '₩' | 'AED' | 'R$';

// Intent Levels for Keywords
export type KeywordIntent = 'high' | 'medium' | 'low';

// =============================================================================
// INTERNATIONALIZATION TYPES
// =============================================================================

export interface LocalizedContent {
  [key in SupportedLocale]?: string;
}

export interface I18nMessages {
  metadata: {
    title: string;
    description: string;
    keywords: string;
  };
  navigation: {
    home: string;
    features: string;
    pricing: string;
    about: string;
    contact: string;
    blog: string;
    docs: string;
    login: string;
    signup: string;
  };
  common: {
    loading: string;
    error: string;
    success: string;
    cancel: string;
    submit: string;
    continue: string;
    back: string;
    next: string;
    finish: string;
    save: string;
    edit: string;
    delete: string;
    confirm: string;
    learnMore: string;
    getStarted: string;
    freeTrial: string;
    contactSupport: string;
  };
  hero: {
    headline: string;
    subheadline: string;
    ctaPrimary: string;
    ctaSecondary: string;
    trustBadge: string;
    videoAlt: string;
  };
  features: {
    title: string;
    subtitle: string;
    cryptoInheritance: {
      title: string;
      description: string;
    };
    digitalAssets: {
      title: string;
      description: string;
    };
    secureVault: {
      title: string;
      description: string;
    };
    legalCompliance: {
      title: string;
      description: string;
    };
    emergencyAccess: {
      title: string;
      description: string;
    };
    multiSigSecurity: {
      title: string;
      description: string;
    };
  };
  pricing: {
    title: string;
    subtitle: string;
    basic: {
      name: string;
      description: string;
      features: string[];
    };
    premium: {
      name: string;
      description: string;
      features: string[];
    };
    family: {
      name: string;
      description: string;
      features: string[];
    };
    currency: string;
    billingMonthly: string;
    billingYearly: string;
    popularPlan: string;
    choosePlan: string;
    contactSales: string;
  };
  testimonials: {
    title: string;
    subtitle: string;
    testimonials: Array<{
      quote: string;
      author: string;
      role: string;
      company: string;
    }>;
  };
  footer: {
    company: {
      title: string;
      description: string;
    };
    links: {
      product: {
        title: string;
        features: string;
        pricing: string;
        security: string;
        integrations: string;
      };
      company: {
        title: string;
        about: string;
        blog: string;
        careers: string;
        press: string;
      };
      legal: {
        title: string;
        privacy: string;
        terms: string;
        cookies: string;
        compliance: string;
      };
      support: {
        title: string;
        help: string;
        contact: string;
        status: string;
        documentation: string;
      };
    };
    social: {
      twitter: string;
      linkedin: string;
      github: string;
      discord: string;
    };
    newsletter: {
      title: string;
      description: string;
      placeholder: string;
      subscribe: string;
    };
    copyright: string;
  };
  seo: {
    keywords: {
      primary: string[];
      secondary: string[];
      longtail: string[];
    };
    alternateUrls: {
      [key in SupportedLocale]?: string;
    };
  };
}

// =============================================================================
// KEYWORD & SEO DATA TYPES
// =============================================================================

export interface KeywordFeature {
  icon: string;
  title: LocalizedContent;
  description: LocalizedContent;
}

export interface KeywordData {
  slug: string;
  title: LocalizedContent;
  description: LocalizedContent;
  intent: KeywordIntent;
  searchVolume: number;
  difficulty: number;
  relatedKeywords: {
    [key in SupportedLocale]?: string[];
  };
  features: KeywordFeature[];
  competitorAnalysis?: {
    [competitor: string]: {
      ranking: number;
      domainAuthority: number;
      backlinks: number;
    };
  };
  targetCountries?: string[];
}

// =============================================================================
// COUNTRY & MARKET DATA TYPES
// =============================================================================

export interface CountryPricing {
  basic: number;
  premium: number;
  family: number;
  min: number;
  max: number;
}

export interface CountryStatistics {
  unprotectedAssets: number;
  averageLoss: number;
  recoveryRate: number;
  cryptoAdoption: number;
}

export interface LegalFramework {
  digitalWillsRecognized: boolean;
  cryptoRegulated: boolean;
  gdprCompliant: boolean;
  dataRetention: string;
}

export interface CompetitorData {
  main: string[];
  pricing: Record<string, number>;
}

export interface MarketSize {
  population: number;
  digitalUsers: number;
  cryptoUsers: number;
}

export interface LocaleSupport {
  [key in SupportedLocale]?: boolean;
}

export interface CountryData {
  code: string;
  name: LocalizedContent;
  currency: Currency;
  price: CountryPricing;
  supportedLocales: LocaleSupport;
  statistics: CountryStatistics;
  legalFramework: LegalFramework;
  competitors: CompetitorData;
  marketSize: MarketSize;
  timezone?: string;
  phoneCode?: string;
  flagEmoji?: string;
  continent?: 'NA' | 'EU' | 'AS' | 'OC' | 'SA' | 'AF';
  economicTier?: 'developed' | 'emerging' | 'developing';
}

// =============================================================================
// COMPONENT PROPS TYPES
// =============================================================================

export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

export interface SEOComponentProps extends BaseComponentProps {
  locale: SupportedLocale;
  country?: CountryData;
  keyword?: KeywordData;
}

export interface HeroSectionProps extends SEOComponentProps {
  title?: string;
  subtitle?: string;
  ctaPrimary?: string;
  ctaSecondary?: string;
  backgroundImage?: string;
  videoUrl?: string;
}

export interface PricingTableProps extends SEOComponentProps {
  plans: Array<{
    name: string;
    price: number;
    currency: Currency;
    features: string[];
    popular?: boolean;
    ctaText: string;
    ctaUrl: string;
  }>;
  billingPeriod?: 'monthly' | 'yearly';
}

export interface TrustBadgesProps extends BaseComponentProps {
  badges: Array<{
    name: string;
    logo: string;
    alt: string;
    url?: string;
  }>;
}

export interface CompetitorComparisonProps extends SEOComponentProps {
  competitors: Array<{
    name: string;
    logo?: string;
    features: Record<string, boolean | string>;
    pricing: number;
    rating?: number;
  }>;
  focusCompetitor?: string;
}

export interface SchemaMarkupProps extends SEOComponentProps {
  schemaType: 'Organization' | 'Product' | 'WebPage' | 'FAQPage' | 'Article';
  data: Record<string, any>;
}

// =============================================================================
// API & RESPONSE TYPES
// =============================================================================

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code: string;
    details?: Record<string, any>;
  };
  meta?: {
    timestamp: string;
    version: string;
    requestId: string;
  };
}

export interface SEOPageData {
  keyword: KeywordData;
  country: CountryData;
  locale: SupportedLocale;
  metadata: {
    title: string;
    description: string;
    keywords: string[];
    canonicalUrl: string;
    alternateUrls: Record<SupportedLocale, string>;
    ogImage?: string;
    structuredData: Record<string, any>;
  };
  content: {
    hero: HeroSectionProps;
    features: KeywordFeature[];
    pricing: PricingTableProps;
    competitors: CompetitorComparisonProps;
    testimonials: Array<{
      quote: string;
      author: string;
      role: string;
      company: string;
      avatar?: string;
    }>;
  };
}

export interface SitemapEntry {
  url: string;
  lastModified: string;
  changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority: number;
  alternateUrls?: Record<SupportedLocale, string>;
}

// =============================================================================
// UTILITY TYPES
// =============================================================================

export type LocaleParams = {
  locale: SupportedLocale;
};

export type LandingPageParams = LocaleParams & {
  keyword: string;
  country: string;
};

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

export type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// =============================================================================
// NEXT.JS SPECIFIC TYPES
// =============================================================================

export interface GenerateStaticParamsProps {
  params: LandingPageParams;
}

export interface PageProps<P = {}> {
  params: P;
  searchParams: Record<string, string | string[]>;
}

export interface LandingPageProps extends PageProps<LandingPageParams> {}

export interface LocaleLayoutProps extends PageProps<LocaleParams> {
  children: React.ReactNode;
}

// =============================================================================
// FORM & INPUT TYPES
// =============================================================================

export interface ContactFormData {
  name: string;
  email: string;
  company?: string;
  message: string;
  country?: string;
  locale: SupportedLocale;
  source?: string;
}

export interface NewsletterSubscriptionData {
  email: string;
  locale: SupportedLocale;
  interests?: string[];
}

// =============================================================================
// ANALYTICS & TRACKING TYPES
// =============================================================================

export interface PageViewEvent {
  page: string;
  locale: SupportedLocale;
  country?: string;
  keyword?: string;
  timestamp: Date;
  sessionId: string;
  userId?: string;
}

export interface ConversionEvent {
  type: 'signup' | 'purchase' | 'contact' | 'download';
  value?: number;
  currency?: Currency;
  locale: SupportedLocale;
  source: string;
  timestamp: Date;
}

// =============================================================================
// MODULE DECLARATIONS
// =============================================================================

declare module 'next-intl' {
  interface IntlMessages extends I18nMessages {}
}

declare module '*.svg' {
  const content: React.FunctionComponent<React.SVGAttributes<SVGElement>>;
  export default content;
}

declare module '*.png' {
  const content: string;
  export default content;
}

declare module '*.jpg' {
  const content: string;
  export default content;
}

declare module '*.jpeg' {
  const content: string;
  export default content;
}

declare module '*.webp' {
  const content: string;
  export default content;
}

declare module '*.avif' {
  const content: string;
  export default content;
}

// =============================================================================
// GLOBAL TYPE EXTENSIONS
// =============================================================================

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NEXT_PUBLIC_SITE_URL: string;
      NEXT_PUBLIC_GTM_ID: string;
      NEXT_PUBLIC_GA_ID: string;
      NEXT_PUBLIC_HOTJAR_ID: string;
      NEXT_PUBLIC_SENTRY_DSN: string;
      DATABASE_URL: string;
      NEXTAUTH_SECRET: string;
      NEXTAUTH_URL: string;
      SMTP_HOST: string;
      SMTP_PORT: string;
      SMTP_USER: string;
      SMTP_PASSWORD: string;
      MAILCHIMP_API_KEY: string;
      MAILCHIMP_AUDIENCE_ID: string;
    }
  }

  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
    hj?: (...args: any[]) => void;
    _hjSettings?: {
      hjid: number;
      hjsv: number;
    };
  }
}

// =============================================================================
// EXPORT ALL TYPES
// =============================================================================

export type * from './index.d.ts';