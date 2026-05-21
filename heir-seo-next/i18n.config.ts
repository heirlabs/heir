import { notFound } from 'next/navigation';
import { getRequestConfig } from 'next-intl/server';
import { SupportedLocale } from '@/types';

// Supported locales for the application
export const locales: SupportedLocale[] = ['en', 'es', 'de', 'fr', 'it', 'nl', 'pt', 'ja', 'ko', 'ar'];

// Default locale
export const defaultLocale: SupportedLocale = 'en';

// Locale to country mapping for country-specific content
export const localeCountryMapping: Record<SupportedLocale, string[]> = {
  en: ['us', 'uk', 'ca', 'au', 'sg'],
  es: ['es'],
  de: ['de', 'ch'],
  fr: ['fr', 'ca', 'ch'],
  it: ['it', 'ch'],
  nl: ['nl'],
  pt: ['br'],
  ja: ['jp'],
  ko: ['kr'],
  ar: ['ae'],
};

// RTL languages
export const rtlLocales: SupportedLocale[] = ['ar'];

// Locale display names
export const localeNames: Record<SupportedLocale, string> = {
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
  nl: 'Nederlands',
  pt: 'Português',
  ja: '日本語',
  ko: '한국어',
  ar: 'العربية',
};

// Currency mapping per locale
export const localeCurrency: Record<SupportedLocale, string> = {
  en: '$',
  es: '€',
  de: '€',
  fr: '€',
  it: '€',
  nl: '€',
  pt: 'R$',
  ja: '¥',
  ko: '₩',
  ar: 'AED',
};

// Number formatting per locale
export const localeNumberFormat: Record<SupportedLocale, Intl.NumberFormatOptions> = {
  en: { style: 'currency', currency: 'USD' },
  es: { style: 'currency', currency: 'EUR' },
  de: { style: 'currency', currency: 'EUR' },
  fr: { style: 'currency', currency: 'EUR' },
  it: { style: 'currency', currency: 'EUR' },
  nl: { style: 'currency', currency: 'EUR' },
  pt: { style: 'currency', currency: 'BRL' },
  ja: { style: 'currency', currency: 'JPY' },
  ko: { style: 'currency', currency: 'KRW' },
  ar: { style: 'currency', currency: 'AED' },
};

// Date formatting per locale
export const localeDateFormat: Record<SupportedLocale, Intl.DateTimeFormatOptions> = {
  en: { year: 'numeric', month: 'long', day: 'numeric' },
  es: { year: 'numeric', month: 'long', day: 'numeric' },
  de: { year: 'numeric', month: 'long', day: 'numeric' },
  fr: { year: 'numeric', month: 'long', day: 'numeric' },
  it: { year: 'numeric', month: 'long', day: 'numeric' },
  nl: { year: 'numeric', month: 'long', day: 'numeric' },
  pt: { year: 'numeric', month: 'long', day: 'numeric' },
  ja: { year: 'numeric', month: 'long', day: 'numeric' },
  ko: { year: 'numeric', month: 'long', day: 'numeric' },
  ar: { year: 'numeric', month: 'long', day: 'numeric' },
};

// Time zones per locale
export const localeTimezone: Record<SupportedLocale, string> = {
  en: 'America/New_York',
  es: 'Europe/Madrid',
  de: 'Europe/Berlin',
  fr: 'Europe/Paris',
  it: 'Europe/Rome',
  nl: 'Europe/Amsterdam',
  pt: 'America/Sao_Paulo',
  ja: 'Asia/Tokyo',
  ko: 'Asia/Seoul',
  ar: 'Asia/Dubai',
};

// Helper function to validate locale
export function isValidLocale(locale: string): locale is SupportedLocale {
  return locales.includes(locale as SupportedLocale);
}

// Helper function to get closest supported locale
export function getClosestLocale(requestedLocale: string): SupportedLocale {
  // Direct match
  if (isValidLocale(requestedLocale)) {
    return requestedLocale;
  }

  // Language code match (e.g., 'en-US' -> 'en')
  const languageCode = requestedLocale.split('-')[0];
  if (isValidLocale(languageCode)) {
    return languageCode;
  }

  // Fallback to default
  return defaultLocale;
}

// Helper function to get locale direction
export function getLocaleDirection(locale: SupportedLocale): 'ltr' | 'rtl' {
  return rtlLocales.includes(locale) ? 'rtl' : 'ltr';
}

// Helper function to format currency
export function formatCurrency(
  amount: number,
  locale: SupportedLocale,
  options?: Intl.NumberFormatOptions
): string {
  const formatOptions = { ...localeNumberFormat[locale], ...options };
  return new Intl.NumberFormat(locale, formatOptions).format(amount);
}

// Helper function to format date
export function formatDate(
  date: Date,
  locale: SupportedLocale,
  options?: Intl.DateTimeFormatOptions
): string {
  const formatOptions = { ...localeDateFormat[locale], ...options };
  return new Intl.DateTimeFormat(locale, formatOptions).format(date);
}

// Helper function to generate alternate URLs for SEO
export function generateAlternateUrls(
  baseUrl: string,
  path: string,
  excludeLocale?: SupportedLocale
): Record<SupportedLocale, string> {
  const alternates: Partial<Record<SupportedLocale, string>> = {};

  for (const locale of locales) {
    if (locale !== excludeLocale) {
      alternates[locale] = `${baseUrl}/${locale}${path}`;
    }
  }

  return alternates as Record<SupportedLocale, string>;
}

// Main configuration for next-intl
export default getRequestConfig(async ({ locale }) => {
  // Validate that the incoming `locale` parameter is valid
  if (!locales.includes(locale as SupportedLocale)) {
    notFound();
  }

  try {
    // Import messages for the locale
    const messages = (await import(`./messages/${locale}.json`)).default;
    
    return {
      messages,
      formats: {
        dateTime: localeDateFormat[locale as SupportedLocale],
        number: localeNumberFormat[locale as SupportedLocale],
      },
      defaultTranslationValues: {
        // Common formatting values
        important: (chunks) => `<strong>${chunks}</strong>`,
        code: (chunks) => `<code>${chunks}</code>`,
        em: (chunks) => `<em>${chunks}</em>`,
        br: () => '<br/>',
        
        // Brand-specific values
        brandName: 'Heir',
        websiteUrl: 'https://heir.es',
        supportEmail: 'support@heir.es',
        
        // Dynamic values that can be overridden
        currency: localeCurrency[locale as SupportedLocale],
        timezone: localeTimezone[locale as SupportedLocale],
      },
      timeZone: localeTimezone[locale as SupportedLocale],
      now: new Date(),
    };
  } catch (error) {
    console.error(`Failed to load messages for locale ${locale}:`, error);
    notFound();
  }
});

// Configuration for static generation
export const config = {
  locales,
  defaultLocale,
  localePrefix: 'always', // Always include locale in URL
  domains: [
    {
      domain: 'heir.es',
      defaultLocale: 'es',
      locales: ['es', 'en'],
    },
    {
      domain: 'heir.com',
      defaultLocale: 'en', 
      locales: ['en'],
    },
  ],
} as const;

// Export types for TypeScript inference
export type Config = typeof config;
export type LocalePrefix = Config['localePrefix'];
export type Domains = Config['domains'];
export type Domain = Domains[number];