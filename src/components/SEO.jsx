import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';

const SEO = ({ 
  title, 
  description, 
  name = 'Heir', 
  type = 'website',
  path = '',
  image = '/assets/logo-geometric.png',
  schema
}) => {
  const { t, i18n } = useTranslation();
  const siteUrl = window.location.origin;
  const currentUrl = `${siteUrl}${path}`;
  
  const metaTitle = title || t('seo.defaultTitle');
  const metaDescription = description || t('seo.defaultDescription');

  // Default ProfessionalService schema if none provided
  const defaultSchema = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "name": "Heir Intelligent Inheritance",
    "description": metaDescription,
    "url": siteUrl,
    "priceRange": "$$",
    "logo": `${siteUrl}/assets/logo-geometric.png`,
    "sameAs": [
      // Add social links here if available
    ]
  };

  const finalSchema = schema || defaultSchema;

  return (
    <Helmet>
      {/* Standard metadata */}
      <title>{metaTitle}</title>
      <meta name="description" content={metaDescription} />
      <html lang={i18n.language} />
      <link rel="canonical" href={currentUrl} />

      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={metaTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:image" content={`${siteUrl}${image}`} />
      <meta property="og:url" content={currentUrl} />
      <meta property="og:site_name" content={name} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={metaTitle} />
      <meta name="twitter:description" content={metaDescription} />
      <meta name="twitter:image" content={`${siteUrl}${image}`} />

      {/* Schema.org JSON-LD */}
      <script type="application/ld+json">
        {JSON.stringify(finalSchema)}
      </script>
    </Helmet>
  );
};

export default SEO;


