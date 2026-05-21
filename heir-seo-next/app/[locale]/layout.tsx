import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { Metadata } from 'next';
import { SUPPORTED_LOCALES } from '@/lib/routing';

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: { locale: string };
}

export async function generateMetadata({ 
  params: { locale } 
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'metadata' });
  
  // Generate languages object dynamically
  const languages: Record<string, string> = {
    'x-default': 'https://heir.es'
  };
  
  SUPPORTED_LOCALES.forEach(loc => {
    languages[loc] = `https://heir.es/${loc}`;
  });
  
  return {
    title: t('title'),
    description: t('description'),
    keywords: [
      'digital inheritance',
      'crypto estate planning', 
      'digital will',
      'digital assets',
      'cryptocurrency inheritance',
      'blockchain will',
      'estate planning',
      'digital legacy'
    ],
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: `https://heir.es/${locale}`,
      siteName: 'Heir Digital Inheritance',
      locale: locale,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description'),
      creator: '@heir_digital',
      site: '@heir_digital',
    },
    alternates: {
      canonical: `https://heir.es/${locale}`,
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
    verification: {
      google: 'your-google-verification-code',
    },
    other: {
      'content-language': locale,
    }
  };
}

export default async function LocaleLayout({
  children,
  params: { locale },
}: LocaleLayoutProps) {
  if (!SUPPORTED_LOCALES.includes(locale as any)) {
    notFound();
  }

  let messages;
  try {
    messages = await getMessages();
  } catch (error) {
    notFound();
  }

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <head>
        {/* Preconnect to external domains for performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://www.google-analytics.com" />
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        
        {/* DNS prefetch for faster loading */}
        <link rel="dns-prefetch" href="https://heir.es" />
        
        {/* Enhanced hreflang tags with proper locale mapping */}
        <link rel="alternate" hrefLang="x-default" href="https://heir.es" />
        {SUPPORTED_LOCALES.map(loc => (
          <link
            key={loc}
            rel="alternate"
            hrefLang={loc}
            href={`https://heir.es/${loc}`}
          />
        ))}
        
        {/* Favicon and app icons */}
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        
        {/* Theme color for mobile browsers */}
        <meta name="theme-color" content="#2563eb" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        
        {/* Additional meta tags for better SEO */}
        <meta name="format-detection" content="telephone=no" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
      </head>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <div id="app" className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
            {children}
          </div>
        </NextIntlClientProvider>
        
        {/* Performance and analytics scripts */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Critical CSS loading optimization
              (function() {
                var link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = '/styles/critical.css';
                link.onload = function() {
                  this.onload = null;
                  this.rel = 'stylesheet';
                };
                document.head.appendChild(link);
              })();
            `
          }}
        />
      </body>
    </html>
  );
}