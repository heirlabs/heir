import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { countries, keywords } from '../src/data/seo-master-data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = 'https://heir.es';

const staticRoutes = [
  { path: '', priority: '1.0', changefreq: 'daily' },
  { path: '/product', priority: '0.9', changefreq: 'weekly' },
  { path: '/pricing', priority: '0.9', changefreq: 'weekly' },
  { path: '/whitepaper', priority: '0.8', changefreq: 'monthly' },
  { path: '/elysium', priority: '0.7', changefreq: 'monthly' },
  { path: '/dataroom', priority: '0.6', changefreq: 'monthly' },
  { path: '/heir-vs-trust-and-will', priority: '0.9', changefreq: 'weekly' },
  { path: '/heir-vs-legalzoom', priority: '0.9', changefreq: 'weekly' },
  { path: '/heir-vs-quicken-willmaker', priority: '0.9', changefreq: 'weekly' },
  { path: '/heir-vs-fabric', priority: '0.9', changefreq: 'weekly' },
  { path: '/heir-vs-aftertrust', priority: '0.9', changefreq: 'weekly' }
];

const generateMainSitemap = () => {
  let urls = '';
  staticRoutes.forEach(route => {
    urls += `
  <url>
    <loc>${BASE_URL}${route.path}</loc>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
};

const generateLandingPageSitemap = (keywordBatch, batchIndex) => {
  let urls = '';
  let count = 0;

  keywordBatch.forEach(keyword => {
    countries.forEach(country => {
      const slug = `${keyword}-${country.code}`;
      urls += `
  <url>
    <loc>${BASE_URL}/${slug}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}/${keyword}-us" />
  </url>`;
      count++;
    });
  });

  console.log(`Sitemap batch ${batchIndex}: ${count} URLs`);

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>`;
};

const generateSitemapIndex = (sitemapFiles) => {
  const sitemaps = sitemapFiles.map(file => `
  <sitemap>
    <loc>${BASE_URL}/${file}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
  </sitemap>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps}
</sitemapindex>`;
};

const generateAllSitemaps = () => {
  const outputDir = path.join(__dirname, '../public');
  const sitemapFiles = [];

  console.log(`Generating sitemaps for ${countries.length} countries and ${keywords.length} keywords...`);

  const mainSitemap = generateMainSitemap();
  fs.writeFileSync(path.join(outputDir, 'sitemap-main.xml'), mainSitemap);
  sitemapFiles.push('sitemap-main.xml');
  console.log('Generated sitemap-main.xml');

  const BATCH_SIZE = 10;
  for (let i = 0; i < keywords.length; i += BATCH_SIZE) {
    const batch = keywords.slice(i, i + BATCH_SIZE);
    const batchIndex = Math.floor(i / BATCH_SIZE) + 1;
    const filename = `sitemap-landing-${batchIndex}.xml`;
    
    const sitemap = generateLandingPageSitemap(batch, batchIndex);
    fs.writeFileSync(path.join(outputDir, filename), sitemap);
    sitemapFiles.push(filename);
  }

  const sitemapIndex = generateSitemapIndex(sitemapFiles);
  fs.writeFileSync(path.join(outputDir, 'sitemap.xml'), sitemapIndex);
  
  console.log(`Generated ${sitemapFiles.length} sitemaps`);
  console.log('Sitemap index: sitemap.xml');
  console.log(`Total landing pages: ${keywords.length * countries.length}`);
};

generateAllSitemaps();
