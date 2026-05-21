/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: process.env.SITE_URL || 'https://heir.es',
  generateRobotsTxt: true,
  generateIndexSitemap: true,
  exclude: ['/api/*', '/admin/*', '/_next/*', '/private/*'],
  
  // Generate separate sitemaps for different content types
  additionalPaths: async (config) => {
    const { getSitemapUrls } = require('./lib/routing');
    const sitemapUrls = getSitemapUrls();
    
    return sitemapUrls.map(url => ({
      loc: url.loc.replace('https://heir.es', ''), // Remove domain for sitemap
      changefreq: url.changefreq,
      priority: url.priority,
      lastmod: url.lastmod,
      alternateRefs: url.alternates || [],
    }));
  },
  
  // Robots.txt configuration
  robotsTxtOptions: {
    policies: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin/', '/_next/', '/private/'],
      },
      {
        userAgent: 'GPTBot',
        disallow: '/',
      },
      {
        userAgent: 'ChatGPT-User',
        disallow: '/',
      },
      {
        userAgent: 'CCBot',
        disallow: '/',
      },
    ],
    additionalSitemaps: [
      'https://heir.es/sitemap-images.xml',
      'https://heir.es/sitemap-videos.xml',
    ],
  },
  
  // Transform URLs for internationalization and SEO optimization
  transform: async (config, path) => {
    const { parseSlug } = require('./lib/routing');
    
    // Default priority and frequency for different page types
    let priority = 0.7;
    let changefreq = 'weekly';
    
    if (path === '/') {
      priority = 1.0;
      changefreq = 'daily';
    } else if (path.startsWith('/blog/')) {
      priority = 0.6;
      changefreq = 'weekly';
    } else {
      // Check if this is a dynamic keyword-country page
      const pathSegments = path.split('/');
      if (pathSegments.length === 3) {
        const slug = pathSegments[2];
        const parsedSlug = parseSlug(slug);
        
        if (parsedSlug && parsedSlug.keywordData) {
          // Set priority based on keyword intent and search volume
          if (parsedSlug.keywordData.intent === 'high' && parsedSlug.keywordData.searchVolume > 3000) {
            priority = 1.0;
          } else if (parsedSlug.keywordData.intent === 'high' || parsedSlug.keywordData.searchVolume > 2000) {
            priority = 0.8;
          } else if (parsedSlug.keywordData.intent === 'medium') {
            priority = 0.6;
          } else {
            priority = 0.4;
          }
          
          changefreq = 'daily'; // High-frequency updates for landing pages
        }
      }
    }
    
    return {
      loc: path,
      changefreq,
      priority,
      lastmod: config.autoLastmod ? new Date().toISOString() : undefined,
    };
  },
  
  // Custom sitemap formatting
  sitemapSize: 5000,
  autoLastmod: false, // We'll control this manually for better cache control
  
  // Generate hreflang for international pages
  alternateRefs: [
    {
      href: 'https://heir.es/en',
      hreflang: 'en',
    },
    {
      href: 'https://heir.es/es',
      hreflang: 'es',
    },
    {
      href: 'https://heir.es/de',
      hreflang: 'de',
    },
    {
      href: 'https://heir.es/fr',
      hreflang: 'fr',
    },
    {
      href: 'https://heir.es/it',
      hreflang: 'it',
    },
    {
      href: 'https://heir.es/nl',
      hreflang: 'nl',
    },
    {
      href: 'https://heir.es/pt',
      hreflang: 'pt',
    },
    {
      href: 'https://heir.es/ja',
      hreflang: 'ja',
    },
    {
      href: 'https://heir.es/ko',
      hreflang: 'ko',
    },
    {
      href: 'https://heir.es/ar',
      hreflang: 'ar',
    },
    {
      href: 'https://heir.es',
      hreflang: 'x-default',
    },
  ],
};