'use client';

import { usePathname } from 'next/navigation';

interface SchemaBreadcrumbProps {
  locale: string;
  customBreadcrumbs?: Array<{
    name: string;
    url: string;
    position: number;
  }>;
  pageTitle?: string;
}

interface BreadcrumbSchema {
  '@context': string;
  '@type': string;
  itemListElement: Array<{
    '@type': string;
    position: number;
    name: string;
    item: string;
  }>;
}

export default function SchemaBreadcrumb({ 
  locale, 
  customBreadcrumbs,
  pageTitle 
}: SchemaBreadcrumbProps) {
  const pathname = usePathname();

  const generateBreadcrumbNames = (segment: string, locale: string): string => {
    const segmentMappings: Record<string, Record<string, string>> = {
      'pricing': {
        'en': 'Pricing',
        'es': 'Precios',
        'de': 'Preise',
        'fr': 'Tarifs',
        'it': 'Prezzi',
        'nl': 'Prijzen',
        'pt': 'Preços',
        'ja': '料金',
        'ko': '가격',
        'ar': 'الأسعار',
      },
      'features': {
        'en': 'Features',
        'es': 'Características',
        'de': 'Funktionen',
        'fr': 'Fonctionnalités',
        'it': 'Caratteristiche',
        'nl': 'Functies',
        'pt': 'Recursos',
        'ja': '機能',
        'ko': '기능',
        'ar': 'المميزات',
      },
      'about': {
        'en': 'About',
        'es': 'Acerca de',
        'de': 'Über uns',
        'fr': 'À propos',
        'it': 'Chi siamo',
        'nl': 'Over ons',
        'pt': 'Sobre',
        'ja': 'について',
        'ko': '회사소개',
        'ar': 'حول',
      },
      'contact': {
        'en': 'Contact',
        'es': 'Contacto',
        'de': 'Kontakt',
        'fr': 'Contact',
        'it': 'Contatto',
        'nl': 'Contact',
        'pt': 'Contato',
        'ja': 'お問い合わせ',
        'ko': '연락처',
        'ar': 'اتصال',
      },
      'blog': {
        'en': 'Blog',
        'es': 'Blog',
        'de': 'Blog',
        'fr': 'Blog',
        'it': 'Blog',
        'nl': 'Blog',
        'pt': 'Blog',
        'ja': 'ブログ',
        'ko': '블로그',
        'ar': 'المدونة',
      },
      'crypto-inheritance': {
        'en': 'Crypto Inheritance',
        'es': 'Herencia Cripto',
        'de': 'Krypto-Vererbung',
        'fr': 'Héritage Crypto',
        'it': 'Eredità Cripto',
        'nl': 'Crypto Erfenis',
        'pt': 'Herança Cripto',
        'ja': '仮想通貨相続',
        'ko': '암호화폐 상속',
        'ar': 'وراثة العملة المشفرة',
      },
      'digital-will': {
        'en': 'Digital Will',
        'es': 'Testamento Digital',
        'de': 'Digitales Testament',
        'fr': 'Testament Numérique',
        'it': 'Testamento Digitale',
        'nl': 'Digitaal Testament',
        'pt': 'Testamento Digital',
        'ja': 'デジタル遺言',
        'ko': '디지털 유언',
        'ar': 'الوصية الرقمية',
      },
    };

    return segmentMappings[segment]?.[locale] || 
           segment.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const generateHomeName = (locale: string): string => {
    const homeNames: Record<string, string> = {
      'en': 'Home',
      'es': 'Inicio',
      'de': 'Startseite',
      'fr': 'Accueil',
      'it': 'Home',
      'nl': 'Home',
      'pt': 'Início',
      'ja': 'ホーム',
      'ko': '홈',
      'ar': 'الرئيسية',
    };
    return homeNames[locale] || 'Home';
  };

  const generateBreadcrumbs = () => {
    const baseUrl = 'https://heir.es';
    
    // If custom breadcrumbs are provided, use them
    if (customBreadcrumbs) {
      return customBreadcrumbs.map(breadcrumb => ({
        '@type': 'ListItem',
        position: breadcrumb.position,
        name: breadcrumb.name,
        item: breadcrumb.url,
      }));
    }

    // Generate breadcrumbs from pathname
    const segments = pathname.split('/').filter(segment => segment && segment !== locale);
    const breadcrumbs = [];

    // Always start with home
    breadcrumbs.push({
      '@type': 'ListItem',
      position: 1,
      name: generateHomeName(locale),
      item: `${baseUrl}/${locale}`,
    });

    // Build breadcrumbs from URL segments
    let currentPath = `${baseUrl}/${locale}`;
    
    segments.forEach((segment, index) => {
      currentPath += `/${segment}`;
      
      // Skip adding current page if it's the last segment and we have a pageTitle
      const isLastSegment = index === segments.length - 1;
      if (isLastSegment && pageTitle) {
        breadcrumbs.push({
          '@type': 'ListItem',
          position: breadcrumbs.length + 1,
          name: pageTitle,
          item: currentPath,
        });
      } else {
        breadcrumbs.push({
          '@type': 'ListItem',
          position: breadcrumbs.length + 1,
          name: generateBreadcrumbNames(segment, locale),
          item: currentPath,
        });
      }
    });

    return breadcrumbs;
  };

  const generateBreadcrumbSchema = (): BreadcrumbSchema => {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: generateBreadcrumbs(),
    };
  };

  const schema = generateBreadcrumbSchema();

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema, null, 2),
      }}
    />
  );
}