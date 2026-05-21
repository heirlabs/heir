import { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { initializePerformanceOptimizations } from '@/lib/performance';
import { Suspense } from 'react';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://heir.es'),
  title: {
    default: 'Heir - Digital Inheritance & Crypto Estate Planning | €49 Setup',
    template: '%s | Heir Digital Inheritance',
  },
  description: 'Secure your digital assets, crypto, and online accounts for your family. European GDPR-compliant digital estate planning starting at €49. 5-minute setup.',
  keywords: [
    'digital inheritance',
    'crypto inheritance',
    'digital estate planning',
    'digital will',
    'cryptocurrency estate',
    'digital asset protection',
    'online will maker',
    'digital legacy',
    'GDPR compliant estate planning',
    'European digital will service'
  ],
  authors: [{ name: 'Heir Digital Inheritance' }],
  creator: 'Heir.es',
  publisher: 'Heir Digital Inheritance Platform',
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
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://heir.es',
    siteName: 'Heir Digital Inheritance',
    title: 'Heir - Digital Inheritance & Crypto Estate Planning',
    description: 'Secure your digital assets, crypto, and online accounts for your family. GDPR-compliant digital estate planning starting at €49.',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Heir Digital Inheritance Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Heir - Digital Inheritance & Crypto Estate Planning',
    description: 'Secure your digital assets for your family. GDPR-compliant estate planning starting at €49.',
    images: ['/images/twitter-image.jpg'],
    creator: '@HeirDigital',
  },
  verification: {
    google: 'your-google-verification-code',
    yandex: 'your-yandex-verification-code',
    bing: 'your-bing-verification-code',
  },
  alternates: {
    canonical: 'https://heir.es',
    languages: {
      'en-US': 'https://heir.es/en',
      'es-ES': 'https://heir.es/es',
      'de-DE': 'https://heir.es/de',
      'fr-FR': 'https://heir.es/fr',
      'it-IT': 'https://heir.es/it',
      'nl-NL': 'https://heir.es/nl',
      'pt-BR': 'https://heir.es/pt',
      'ja-JP': 'https://heir.es/ja',
      'ko-KR': 'https://heir.es/ko',
      'ar-AE': 'https://heir.es/ar',
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
};

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Heir Digital Inheritance',
  url: 'https://heir.es',
  logo: 'https://heir.es/images/logo.png',
  sameAs: [
    'https://twitter.com/HeirDigital',
    'https://linkedin.com/company/heir-digital',
    'https://github.com/heir-digital',
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+34-900-000-000',
    contactType: 'Customer Service',
    email: 'support@heir.es',
    availableLanguage: ['English', 'Spanish', 'German', 'French'],
  },
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Calle de Alcalá 123',
    addressLocality: 'Madrid',
    postalCode: '28009',
    addressCountry: 'ES',
  },
  foundingDate: '2024',
  description: 'Digital inheritance and cryptocurrency estate planning platform compliant with European GDPR regulations.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Critical resource hints */}
        <link rel="preconnect" href="https://fonts.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://www.google-analytics.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="anonymous" />
        
        {/* DNS prefetch for performance */}
        <link rel="dns-prefetch" href="//vercel.app" />
        <link rel="dns-prefetch" href="//heir.es" />
        
        {/* Preload critical resources */}
        <link rel="preload" href="/fonts/inter-var.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/_next/static/css/app/layout.css" as="style" />
        <link rel="preload" href="/_next/static/chunks/main.js" as="script" />
        
        {/* PWA manifest and icons */}
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        
        {/* Structured data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        
        {/* Critical above-the-fold CSS - Inlined for LCP optimization */}
        <style dangerouslySetInnerHTML={{
          __html: `
            /* Critical CSS for immediate render */
            :root {
              --color-primary: #2563eb;
              --color-secondary: #64748b;
              --color-accent: #10b981;
              --color-background: #ffffff;
              --color-surface: #f8fafc;
              --color-text: #1e293b;
              --color-text-muted: #64748b;
              --font-size-base: 16px;
              --font-size-lg: 18px;
              --font-size-xl: 20px;
              --font-size-2xl: 24px;
              --font-size-3xl: 30px;
              --font-size-4xl: 36px;
              --line-height-tight: 1.25;
              --line-height-normal: 1.5;
              --line-height-relaxed: 1.75;
              --spacing-xs: 0.25rem;
              --spacing-sm: 0.5rem;
              --spacing-md: 1rem;
              --spacing-lg: 1.5rem;
              --spacing-xl: 2rem;
              --spacing-2xl: 3rem;
              --radius-sm: 0.375rem;
              --radius-md: 0.5rem;
              --radius-lg: 0.75rem;
              --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
              --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
              --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
            }
            
            @media (prefers-color-scheme: dark) {
              :root {
                --color-background: #0f172a;
                --color-surface: #1e293b;
                --color-text: #f1f5f9;
                --color-text-muted: #94a3b8;
              }
            }
            
            * {
              box-sizing: border-box;
              margin: 0;
              padding: 0;
            }
            
            html {
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              font-size: var(--font-size-base);
              line-height: var(--line-height-normal);
              -webkit-font-smoothing: antialiased;
              -moz-osx-font-smoothing: grayscale;
              text-rendering: optimizeLegibility;
              scroll-behavior: smooth;
            }
            
            body {
              background-color: var(--color-background);
              color: var(--color-text);
              min-height: 100vh;
              overflow-x: hidden;
            }
            
            /* Critical layout components */
            .container {
              max-width: 1200px;
              margin: 0 auto;
              padding: 0 var(--spacing-md);
            }
            
            .hero {
              min-height: 60vh;
              display: flex;
              align-items: center;
              justify-content: center;
              background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%);
              color: white;
              text-align: center;
            }
            
            .hero h1 {
              font-size: var(--font-size-4xl);
              font-weight: 700;
              line-height: var(--line-height-tight);
              margin-bottom: var(--spacing-lg);
            }
            
            .hero p {
              font-size: var(--font-size-xl);
              line-height: var(--line-height-relaxed);
              opacity: 0.9;
              max-width: 600px;
              margin: 0 auto var(--spacing-xl);
            }
            
            .btn {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              padding: var(--spacing-md) var(--spacing-xl);
              background-color: var(--color-accent);
              color: white;
              text-decoration: none;
              border-radius: var(--radius-md);
              font-weight: 600;
              font-size: var(--font-size-lg);
              transition: all 0.2s ease;
              border: none;
              cursor: pointer;
            }
            
            .btn:hover {
              background-color: #059669;
              transform: translateY(-1px);
              box-shadow: var(--shadow-lg);
            }
            
            /* Loading states */
            .skeleton {
              background: linear-gradient(90deg, #f0f0f0 25%, transparent 37%, #f0f0f0 63%);
              background-size: 400% 100%;
              animation: skeleton-loading 1.4s ease-in-out infinite;
            }
            
            @keyframes skeleton-loading {
              0% { background-position: 100% 50%; }
              100% { background-position: 0 50%; }
            }
            
            /* Focus states for accessibility */
            .btn:focus-visible,
            input:focus-visible,
            textarea:focus-visible,
            select:focus-visible {
              outline: 2px solid var(--color-primary);
              outline-offset: 2px;
            }
            
            /* Responsive typography */
            @media (max-width: 768px) {
              :root {
                --font-size-base: 14px;
                --font-size-4xl: 28px;
                --font-size-xl: 18px;
                --spacing-md: 0.75rem;
                --spacing-lg: 1rem;
                --spacing-xl: 1.5rem;
              }
              
              .container {
                padding: 0 var(--spacing-md);
              }
              
              .hero {
                min-height: 50vh;
                padding: var(--spacing-xl) 0;
              }
              
              .hero h1 {
                font-size: var(--font-size-4xl);
                margin-bottom: var(--spacing-md);
              }
              
              .hero p {
                font-size: var(--font-size-lg);
                margin-bottom: var(--spacing-lg);
              }
            }
            
            /* Print styles */
            @media print {
              .hero { background: white !important; color: black !important; }
              .btn { background: white !important; border: 1px solid black !important; color: black !important; }
            }
          `
        }} />
      </head>
      <body className="antialiased bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        {children}
        
        {/* Performance optimizations */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Initialize performance monitoring
              (function() {
                if (typeof window !== 'undefined') {
                  // Import and initialize performance utilities
                  import('/lib/performance.js').then(({ initializePerformanceOptimizations }) => {
                    initializePerformanceOptimizations();
                  }).catch(console.error);
                }
              })();
            `
          }}
        />
        
        {/* Analytics components wrapped in Suspense for better performance */}
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
        
        <Suspense fallback={null}>
          <SpeedInsights />
        </Suspense>
      </body>
    </html>
  );
}