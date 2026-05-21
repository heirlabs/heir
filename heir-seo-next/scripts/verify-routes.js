#!/usr/bin/env node

// Since we're working with TypeScript files, we'll use a simple import approach
const path = require('path');
const fs = require('fs');

// Read and evaluate the TypeScript files manually for this script
console.log('📦 Loading keywords and countries data...');

let keywords, countries;

try {
  // Read the TypeScript files as text and extract data
  const keywordsContent = fs.readFileSync(path.join(__dirname, '../lib/keywords.ts'), 'utf8');
  const countriesContent = fs.readFileSync(path.join(__dirname, '../lib/countries.ts'), 'utf8');
  
  // Extract keywords array (simple regex approach)
  const keywordsMatch = keywordsContent.match(/export const keywords[^=]*=\s*(\[[\s\S]*?\]);/);
  const countriesMatch = countriesContent.match(/export const countries[^=]*=\s*(\[[\s\S]*?\]);/);
  
  if (keywordsMatch && countriesMatch) {
    // Evaluate the arrays (this is safe since we control the content)
    keywords = eval(keywordsMatch[1]);
    countries = eval(countriesMatch[1]);
    console.log(`✅ Loaded ${keywords.length} keywords and ${countries.length} countries`);
  } else {
    throw new Error('Could not parse keywords or countries data');
  }
} catch (error) {
  console.error('❌ Error loading data:', error.message);
  console.log('💡 For this script to work, you need to build the project first or use ts-node');
  process.exit(1);
}

console.log('🚀 Verifying Heir SEO Next Dynamic Routing System\n');

// Test 1: Basic slug parsing
console.log('📝 Test 1: Slug Parsing');
const testSlugs = [
  'emergency-digital-will-creation-us',
  'urgent-crypto-inheritance-setup-de',
  'what-happens-to-crypto-when-die-jp',
  'invalid-slug',
  'blockchain-will-smart-contract-ch'
];

testSlugs.forEach(slug => {
  const parsed = parseSlug(slug);
  if (parsed) {
    console.log(`✅ ${slug} → ${parsed.keyword} + ${parsed.country}`);
  } else {
    console.log(`❌ ${slug} → FAILED TO PARSE`);
  }
});

// Test 2: Route generation
console.log('\n🔄 Test 2: Route Generation');
const allRoutes = getAllRoutes();
console.log(`📊 Total routes generated: ${allRoutes.length}`);

// Count by locale
const routesByLocale = SUPPORTED_LOCALES.reduce((acc, locale) => {
  acc[locale] = allRoutes.filter(route => route.locale === locale).length;
  return acc;
}, {});

console.log('📈 Routes by locale:');
Object.entries(routesByLocale).forEach(([locale, count]) => {
  console.log(`   ${locale}: ${count} routes`);
});

// Test 3: Static params generation
console.log('\n⚡ Test 3: Static Params Generation');
const allParams = generateAllStaticParams();
const isrParams = generateISRStaticParams();

console.log(`📦 All static params: ${allParams.length}`);
console.log(`🚀 ISR pre-built params: ${isrParams.length}`);
console.log(`📉 ISR optimization: ${((1 - isrParams.length / allParams.length) * 100).toFixed(1)}% lazy-loaded`);

// Test 4: Route validation
console.log('\n✅ Test 4: Route Validation');
const testRoutes = [
  { locale: 'en', slug: 'emergency-digital-will-creation-us' },
  { locale: 'es', slug: 'urgent-crypto-inheritance-setup-es' },
  { locale: 'de', slug: 'blockchain-will-smart-contract-de' },
  { locale: 'fr', slug: 'invalid-keyword-fr' }, // Should fail
  { locale: 'invalid', slug: 'emergency-digital-will-creation-us' }, // Should fail
];

testRoutes.forEach(route => {
  const isValid = validateRouteParams(route);
  const status = isValid ? '✅' : '❌';
  console.log(`${status} ${route.locale}/${route.slug} → ${isValid ? 'VALID' : 'INVALID'}`);
});

// Test 5: Coverage analysis
console.log('\n📊 Test 5: Coverage Analysis');

// Keywords coverage
console.log(`🎯 Keywords: ${keywords.length} total`);
const keywordsWithRoutes = new Set(allRoutes.map(r => r.keyword));
console.log(`📈 Keywords with routes: ${keywordsWithRoutes.size}/${keywords.length}`);

// Countries coverage
console.log(`🌍 Countries: ${countries.length} total`);
const countriesWithRoutes = new Set(allRoutes.map(r => r.country));
console.log(`📈 Countries with routes: ${countriesWithRoutes.size}/${countries.length}`);

// Locale coverage per country
console.log('\n🗣️ Locale Coverage by Country:');
countries.slice(0, 5).forEach(country => {
  const supportedLocales = Object.entries(country.supportedLocales)
    .filter(([, supported]) => supported)
    .map(([locale]) => locale);
  
  console.log(`   ${country.code}: ${supportedLocales.join(', ')} (${supportedLocales.length} locales)`);
});

// Test 6: SEO Priority Distribution
console.log('\n🎯 Test 6: SEO Priority Distribution');
const priorityDistribution = allRoutes.reduce((acc, route) => {
  const keyword = route.keywordData;
  let priority = 'low';
  
  if (keyword.intent === 'high' && keyword.searchVolume > 3000) {
    priority = 'highest';
  } else if (keyword.intent === 'high' || keyword.searchVolume > 2000) {
    priority = 'high';
  } else if (keyword.intent === 'medium') {
    priority = 'medium';
  }
  
  acc[priority] = (acc[priority] || 0) + 1;
  return acc;
}, {});

console.log('📊 SEO Priority Distribution:');
Object.entries(priorityDistribution).forEach(([priority, count]) => {
  const percentage = ((count / allRoutes.length) * 100).toFixed(1);
  console.log(`   ${priority}: ${count} routes (${percentage}%)`);
});

// Test 7: Market Analysis
console.log('\n💰 Test 7: Market Analysis');
const marketAnalysis = countries.reduce((acc, country) => {
  const routeCount = allRoutes.filter(r => r.country === country.code).length;
  const totalUsers = country.marketSize.digitalUsers;
  const cryptoUsers = country.marketSize.cryptoUsers;
  const cryptoPercentage = ((cryptoUsers / totalUsers) * 100).toFixed(1);
  
  acc.push({
    country: country.code,
    routes: routeCount,
    digitalUsers: totalUsers,
    cryptoAdoption: cryptoPercentage + '%',
    avgPrice: country.price.basic
  });
  
  return acc;
}, []);

// Sort by crypto adoption
marketAnalysis.sort((a, b) => parseFloat(b.cryptoAdoption) - parseFloat(a.cryptoAdoption));

console.log('🚀 Top Markets by Crypto Adoption:');
marketAnalysis.slice(0, 8).forEach(market => {
  console.log(`   ${market.country}: ${market.cryptoAdoption} adoption, ${market.routes} routes, ${market.avgPrice} avg price`);
});

// Test 8: Performance Estimates
console.log('\n⚡ Test 8: Performance Estimates');
const totalRoutes = allParams.length;
const preBuiltRoutes = isrParams.length;
const buildTimeEstimate = Math.ceil(preBuiltRoutes * 2); // 2 seconds per route
const memoryEstimate = Math.ceil(totalRoutes * 0.5); // 0.5 MB per route

console.log(`🔨 Build time estimate: ${buildTimeEstimate} seconds (${Math.ceil(buildTimeEstimate / 60)} minutes)`);
console.log(`💾 Memory estimate: ${memoryEstimate} MB`);
console.log(`🚀 ISR fallback routes: ${totalRoutes - preBuiltRoutes} (built on-demand)`);

// Summary
console.log('\n📋 SUMMARY');
console.log('════════════════════════════════════');
console.log(`✅ Total Routes: ${totalRoutes}`);
console.log(`🚀 Pre-built (ISR): ${preBuiltRoutes}`);
console.log(`⚡ On-demand: ${totalRoutes - preBuiltRoutes}`);
console.log(`🎯 Keywords: ${keywords.length}`);
console.log(`🌍 Countries: ${countries.length}`);
console.log(`🗣️ Locales: ${SUPPORTED_LOCALES.length}`);
console.log(`📈 SEO Coverage: ${((keywordsWithRoutes.size / keywords.length) * 100).toFixed(1)}%`);
console.log('════════════════════════════════════');

// Test specific high-value routes
console.log('\n🎯 High-Value Routes Sample:');
const highValueRoutes = allRoutes.filter(route => 
  route.keywordData.intent === 'high' && 
  route.keywordData.searchVolume > 3000
).slice(0, 10);

highValueRoutes.forEach(route => {
  const keyword = route.keywordData.title.en;
  const country = route.countryData.name.en;
  console.log(`   ${route.locale}/${route.slug} → "${keyword}" in ${country} (${route.keywordData.searchVolume} vol)`);
});

console.log('\n🎉 Route verification complete!');
console.log('💡 Run "npm run build" to test the actual route generation');
console.log('🔧 Run "npm run sitemap" to generate sitemaps');