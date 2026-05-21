import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const keywords = [
  {
    slug_base: "emergency-digital-will-creation",
    keyword: "emergency digital will creation",
    title_template: "Emergency Digital Will Creation in {country} | Instant Setup",
    description_template: "Create a legally secure digital will in minutes. {adjective} emergency inheritance planning for crypto and digital assets.",
    features: ["Instant Setup", "Legal Compliance", "Crypto Support"]
  },
  {
    slug_base: "urgent-crypto-inheritance-setup",
    keyword: "urgent crypto inheritance setup",
    title_template: "Urgent Crypto Inheritance Setup {country} | Secure Now",
    description_template: "Secure your crypto assets immediately. The fastest way to set up {adjective} inheritance for Bitcoin and Ethereum in {country}.",
    features: ["Wallet Integration", "Multi-sig Support", "No KYC Required"]
  },
  {
    slug_base: "immediate-digital-estate-planning",
    keyword: "immediate digital estate planning",
    title_template: "Immediate Digital Estate Planning {country} | Start Today",
    description_template: "Don't wait. secure your digital legacy today with our {adjective} estate planning tools designed for {country} residents.",
    features: ["Asset Catalog", "Beneficiary Alerts", "Cloud Backup"]
  },
  {
    slug_base: "today-digital-legacy-service",
    keyword: "today digital legacy service",
    title_template: "Digital Legacy Service {country} | Protect Assets Today",
    description_template: "Ensure your online presence is managed according to your wishes. {adjective} digital legacy service available now in {country}.",
    features: ["Social Media Plan", "Email Access", "Subscription Management"]
  },
  {
    slug_base: "now-online-will-maker",
    keyword: "now online will maker",
    title_template: "Online Will Maker {country} | Create Will Now",
    description_template: "Make your will online right now. Fast, easy, and {adjective} specifically for {country} laws and digital assets.",
    features: ["Valid in Minutes", "Easy Updates", "Secure Storage"]
  },
  {
    slug_base: "instant-digital-asset-transfer",
    keyword: "instant digital asset transfer",
    title_template: "Instant Digital Asset Transfer {country} | Automated",
    description_template: "Set up automated, instant transfer of your digital assets to beneficiaries. The most {adjective} solution in {country}.",
    features: ["Smart Contracts", "Automated Exec", "Death Verification"]
  },
  {
    slug_base: "quick-inheritance-planning-online",
    keyword: "quick inheritance planning online",
    title_template: "Quick Inheritance Planning Online {country} | Fast & Easy",
    description_template: "Planning your inheritance doesn't have to be slow. Use our {adjective} online tool for quick results in {country}.",
    features: ["5-Minute Process", "Guided Steps", "Export to PDF"]
  },
  {
    slug_base: "fast-digital-executor-service",
    keyword: "fast digital executor service",
    title_template: "Fast Digital Executor Service {country} | Reliable",
    description_template: "Appoint a digital executor instantly. Ensure your {country} assets are handled fast with our {adjective} service.",
    features: ["Executor Tools", "Access Management", "Legal Guidelines"]
  },
  {
    slug_base: "same-day-crypto-will-setup",
    keyword: "same day crypto will setup",
    title_template: "Same Day Crypto Will Setup {country} | Bitcoin & Altcoins",
    description_template: "Get your crypto will done today. Support for all major chains. {adjective} and secure for {country} investors.",
    features: ["Chain Agnostic", "Private Keys Safe", "DeFi Compatible"]
  },
  {
    slug_base: "urgent-password-inheritance-vault",
    keyword: "urgent password inheritance vault",
    title_template: "Urgent Password Inheritance Vault {country} | Secure Access",
    description_template: "Securely pass on your passwords. Our {adjective} vault ensures your loved ones in {country} can access what they need.",
    features: ["Zero Knowledge", "Time-lock", "Emergency Access"]
  }
];

const countries = [
  { code: "us", name: "USA", currency: "$", price: "49", adjective: "US-compliant", lang: "en" },
  { code: "uk", name: "UK", currency: "£", price: "39", adjective: "GDPR-compliant", lang: "en" },
  { code: "de", name: "Germany", currency: "€", price: "49", adjective: "German-law compliant", lang: "de" },
  { code: "fr", name: "France", currency: "€", price: "49", adjective: "French-law compliant", lang: "fr" },
  { code: "es", name: "Spain", currency: "€", price: "49", adjective: "Spanish-law compliant", lang: "es" },
  { code: "it", name: "Italy", currency: "€", price: "49", adjective: "Italian-law compliant", lang: "it" },
  { code: "nl", name: "Netherlands", currency: "€", price: "49", adjective: "Dutch-law compliant", lang: "nl" },
  { code: "ca", name: "Canada", currency: "CA$", price: "69", adjective: "Canadian-law compliant", lang: "en" },
  { code: "au", name: "Australia", currency: "AU$", price: "79", adjective: "Australian-law compliant", lang: "en" },
  { code: "jp", name: "Japan", currency: "¥", price: "7500", adjective: "Japanese-law compliant", lang: "ja" }
];

// Dictionary for simulating translation API for supported languages
// In a real production environment with budget, replace this with calls to Google/DeepL API
const TRANSLATIONS = {
  de: {
    "Emergency Digital Will Creation in {country} | Instant Setup": "Notfall-Testament digital erstellen in {country} | Sofortige Einrichtung",
    "Create a legally secure digital will in minutes. {adjective} emergency inheritance planning for crypto and digital assets.": "Erstellen Sie in Minuten ein rechtssicheres digitales Testament. {adjective} Notfall-Erbschaftsplanung für Krypto und digitale Assets.",
    "Urgent Crypto Inheritance Setup {country} | Secure Now": "Dringende Krypto-Erbschaftseinrichtung {country} | Jetzt sichern",
    "Secure your crypto assets immediately. The fastest way to set up {adjective} inheritance for Bitcoin and Ethereum in {country}.": "Sichern Sie Ihre Krypto-Assets sofort. Der schnellste Weg zur Einrichtung einer {adjective} Erbschaft für Bitcoin und Ethereum in {country}.",
    // ... add more as needed for completeness, or default to English with localized country name
  },
  fr: {
    "Emergency Digital Will Creation in {country} | Instant Setup": "Création de testament numérique d'urgence en {country} | Configuration instantanée",
    "Create a legally secure digital will in minutes. {adjective} emergency inheritance planning for crypto and digital assets.": "Créez un testament numérique juridiquement sûr en quelques minutes. Planification successorale d'urgence {adjective} pour la crypto et les actifs numériques.",
  },
  es: {
    "Emergency Digital Will Creation in {country} | Instant Setup": "Creación de testamento digital de emergencia en {country} | Configuración instantánea",
    "Create a legally secure digital will in minutes. {adjective} emergency inheritance planning for crypto and digital assets.": "Crea un testamento digital legalmente seguro en minutos. Planificación de herencia de emergencia {adjective} para cripto y activos digitales.",
  },
  it: {
    "Emergency Digital Will Creation in {country} | Instant Setup": "Creazione di testamento digitale di emergenza in {country} | Configurazione immediata",
  },
  nl: {
    "Emergency Digital Will Creation in {country} | Instant Setup": "Nood Digitale Testament Creatie in {country} | Directe Setup",
  },
  ja: {
    "Emergency Digital Will Creation in {country} | Instant Setup": "{country}での緊急デジタル遺言作成 | 即時セットアップ",
    "Create a legally secure digital will in minutes. {adjective} emergency inheritance planning for crypto and digital assets.": "数分で法的に安全なデジタル遺言を作成します。暗号資産とデジタル資産のための{adjective}緊急相続計画。",
  }
};

const translate = (text, lang, replacements = {}) => {
  let translatedText = text;
  
  // Look up translation if available
  if (lang !== 'en' && TRANSLATIONS[lang] && TRANSLATIONS[lang][text]) {
    translatedText = TRANSLATIONS[lang][text];
  }

  // Perform replacements
  Object.keys(replacements).forEach(key => {
    // Handle country name localization separately if needed, for now use English name
    // In a real app, we'd have a country name dictionary too
    translatedText = translatedText.replace(new RegExp(`{${key}}`, 'g'), replacements[key]);
  });

  return translatedText;
};

const generateData = () => {
  const pages = [];

  keywords.forEach(kw => {
    countries.forEach(country => {
      const slug = `${kw.slug_base}-${country.code}`;
      
      const replacements = {
        country: country.name,
        adjective: country.adjective
      };

      const title = translate(kw.title_template, country.lang, replacements);
      const description = translate(kw.description_template, country.lang, replacements);

      pages.push({
        slug: slug,
        keyword: kw.keyword,
        country: country.code,
        lang: country.lang,
        title: title,
        description: description,
        features: kw.features, // potentially localized features
        price: `${country.currency}${country.price}`
      });
    });
  });

  // Ensure directory exists
  const outputDir = path.join(__dirname, '../src/data');
  if (!fs.existsSync(outputDir)){
      fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputPath = path.join(outputDir, 'landingPages.json');
  fs.writeFileSync(outputPath, JSON.stringify(pages, null, 2));
  console.log(`Generated ${pages.length} landing pages in ${outputPath}`);
};

generateData();
