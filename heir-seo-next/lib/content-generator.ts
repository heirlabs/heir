import { keywords, KeywordData } from './keywords';
import { countries, CountryData } from './countries';

/**
 * Dynamic content templates for landing pages
 */
export interface ContentTemplate {
  heroTitle: string;
  heroSubtitle: string;
  problemStatement: string;
  solutionDescription: string;
  ctaTitle: string;
  ctaSubtitle: string;
  metaTitle: string;
  metaDescription: string;
}

/**
 * FAQ item with dynamic content
 */
export interface DynamicFAQ {
  question: string;
  answer: string;
  category: 'general' | 'legal' | 'technical' | 'pricing' | 'security';
  priority: number;
}

/**
 * Feature with localized content
 */
export interface DynamicFeature {
  title: string;
  description: string;
  icon: string;
  benefits: string[];
  category: 'security' | 'legal' | 'usability' | 'technical' | 'support';
}

/**
 * Content variation templates based on keyword intent and country
 */
const CONTENT_TEMPLATES = {
  emergency: {
    heroTitle: {
      en: "Emergency {keyword} in {country} - Secure Your Digital Assets Today",
      es: "{keyword} de Emergencia en {country} - Protege tus Activos Digitales Hoy",
      de: "Notfall-{keyword} in {country} - Sichern Sie Ihre digitalen Vermögenswerte heute",
      fr: "{keyword} d'Urgence en {country} - Sécurisez vos Actifs Numériques Aujourd'hui",
      it: "{keyword} di Emergenza in {country} - Proteggi i tuoi Asset Digitali Oggi",
    },
    heroSubtitle: {
      en: "Don't let your {assetType} be lost forever. Complete setup in under 5 minutes.",
      es: "No permitas que tus {assetType} se pierdan para siempre. Configuración completa en menos de 5 minutos.",
      de: "Lassen Sie Ihre {assetType} nicht für immer verloren gehen. Vollständige Einrichtung in unter 5 Minuten.",
      fr: "Ne laissez pas vos {assetType} être perdus à jamais. Configuration complète en moins de 5 minutes.",
      it: "Non lasciare che i tuoi {assetType} vadano persi per sempre. Configurazione completa in meno di 5 minuti.",
    },
    urgencyIndicators: {
      en: ["⚡ 5-Minute Setup", "🔐 Immediate Protection", "📱 Available 24/7"],
      es: ["⚡ Configuración en 5 Minutos", "🔐 Protección Inmediata", "📱 Disponible 24/7"],
      de: ["⚡ 5-Minuten-Setup", "🔐 Sofortiger Schutz", "📱 Verfügbar 24/7"],
      fr: ["⚡ Configuration en 5 Minutes", "🔐 Protection Immédiate", "📱 Disponible 24/7"],
      it: ["⚡ Configurazione in 5 Minuti", "🔐 Protezione Immediata", "📱 Disponibile 24/7"],
    }
  },
  buying: {
    heroTitle: {
      en: "{keyword} - Starting at {currency}{price} in {country}",
      es: "{keyword} - Desde {currency}{price} en {country}",
      de: "{keyword} - Ab {currency}{price} in {country}",
      fr: "{keyword} - À partir de {currency}{price} en {country}",
      it: "{keyword} - A partire da {currency}{price} in {country}",
    },
    valuePropositions: {
      en: ["Best Value in {country}", "30-Day Money Back", "GDPR Compliant", "Local Support"],
      es: ["Mejor Valor en {country}", "Garantía de 30 Días", "Compatible GDPR", "Soporte Local"],
      de: ["Bester Wert in {country}", "30-Tage Geld-zurück", "GDPR-konform", "Lokaler Support"],
      fr: ["Meilleure Valeur en {country}", "Remboursé 30 Jours", "Conforme GDPR", "Support Local"],
      it: ["Miglior Valore in {country}", "Rimborso 30 Giorni", "Conforme GDPR", "Supporto Locale"],
    }
  },
  problem: {
    problemStatements: {
      high_crypto: {
        en: "In {country}, {statistic}% of cryptocurrency holders have no inheritance plan. With over {cryptoUsers} crypto users, that's {unprotectedUsers} people at risk of losing {avgLoss} {currency} in digital assets.",
        es: "En {country}, el {statistic}% de los poseedores de criptomonedas no tienen plan de herencia. Con más de {cryptoUsers} usuarios crypto, son {unprotectedUsers} personas en riesgo de perder {avgLoss} {currency} en activos digitales.",
      },
      traditional: {
        en: "Traditional estate planning in {country} doesn't cover digital assets. {statistic}% of families lose access to online accounts and passwords after a death.",
        es: "La planificación patrimonial tradicional en {country} no cubre activos digitales. El {statistic}% de las familias pierden acceso a cuentas online y contraseñas después de una muerte.",
      }
    }
  },
  solution: {
    mainBenefits: {
      security: {
        en: "Bank-grade encryption protects your digital inheritance with multi-signature security",
        es: "Encriptación de nivel bancario protege tu herencia digital con seguridad multi-firma",
        de: "Verschlüsselung auf Bankniveau schützt Ihr digitales Erbe mit Multi-Signatur-Sicherheit",
        fr: "Chiffrement de niveau bancaire protège votre héritage numérique avec sécurité multi-signature",
        it: "Crittografia di livello bancario protegge la tua eredità digitale con sicurezza multi-firma",
      },
      legal: {
        en: "Legally compliant with {country} inheritance laws and {legalFramework} data protection",
        es: "Legalmente compatible con las leyes de herencia de {country} y protección de datos {legalFramework}",
        de: "Rechtskonform mit {country} Erbschaftsgesetzen und {legalFramework} Datenschutz",
        fr: "Légalement conforme aux lois successorales de {country} et protection des données {legalFramework}",
        it: "Legalmente conforme alle leggi ereditarie di {country} e protezione dati {legalFramework}",
      }
    }
  }
};

/**
 * Generate dynamic FAQ content based on keyword and country
 */
export function generateDynamicFAQs(
  keywordData: KeywordData, 
  countryData: CountryData, 
  locale: string = 'en'
): DynamicFAQ[] {
  const faqs: DynamicFAQ[] = [];
  const keyword = keywordData.title[locale] || keywordData.title.en;
  const country = countryData.name[locale] || countryData.name.en;

  // General FAQs
  faqs.push({
    question: translate(locale, 'faq.general.what', { keyword, country }),
    answer: translate(locale, 'faq.general.what_answer', { 
      keyword, 
      country, 
      features: keywordData.features.slice(0, 3).map(f => f.title[locale] || f.title.en).join(', ')
    }),
    category: 'general',
    priority: 10
  });

  // Pricing FAQs
  faqs.push({
    question: translate(locale, 'faq.pricing.cost', { keyword, country }),
    answer: translate(locale, 'faq.pricing.cost_answer', { 
      currency: countryData.currency,
      basicPrice: countryData.price.basic,
      premiumPrice: countryData.price.premium,
      country
    }),
    category: 'pricing',
    priority: 9
  });

  // Legal FAQs based on country's legal framework
  if (countryData.legalFramework.digitalWillsRecognized) {
    faqs.push({
      question: translate(locale, 'faq.legal.recognized', { keyword, country }),
      answer: translate(locale, 'faq.legal.recognized_answer', { 
        country,
        framework: countryData.legalFramework.dataRetention
      }),
      category: 'legal',
      priority: 8
    });
  } else {
    faqs.push({
      question: translate(locale, 'faq.legal.not_recognized', { keyword, country }),
      answer: translate(locale, 'faq.legal.not_recognized_answer', { 
        country,
        alternative: 'digital asset documentation'
      }),
      category: 'legal',
      priority: 8
    });
  }

  // Crypto-specific FAQs
  if (keywordData.slug.includes('crypto') || keywordData.slug.includes('bitcoin')) {
    faqs.push({
      question: translate(locale, 'faq.crypto.security', { keyword }),
      answer: translate(locale, 'faq.crypto.security_answer', { keyword }),
      category: 'security',
      priority: 9
    });

    faqs.push({
      question: translate(locale, 'faq.crypto.wallets', { country }),
      answer: translate(locale, 'faq.crypto.wallets_answer', { 
        supportedWallets: 'MetaMask, Ledger, Trezor, Coinbase'
      }),
      category: 'technical',
      priority: 7
    });
  }

  // Emergency-specific FAQs
  if (keywordData.slug.includes('emergency') || keywordData.slug.includes('urgent')) {
    faqs.push({
      question: translate(locale, 'faq.emergency.setup_time'),
      answer: translate(locale, 'faq.emergency.setup_time_answer'),
      category: 'general',
      priority: 10
    });

    faqs.push({
      question: translate(locale, 'faq.emergency.immediate_protection'),
      answer: translate(locale, 'faq.emergency.immediate_protection_answer'),
      category: 'security',
      priority: 9
    });
  }

  // GDPR-specific FAQs for European countries
  if (countryData.legalFramework.gdprCompliant) {
    faqs.push({
      question: translate(locale, 'faq.gdpr.compliance', { country }),
      answer: translate(locale, 'faq.gdpr.compliance_answer', { 
        country,
        dataRetention: countryData.legalFramework.dataRetention
      }),
      category: 'legal',
      priority: 8
    });
  }

  // High crypto adoption countries get additional crypto FAQs
  if (countryData.statistics.cryptoAdoption > 15) {
    faqs.push({
      question: translate(locale, 'faq.crypto.adoption', { country, percentage: countryData.statistics.cryptoAdoption }),
      answer: translate(locale, 'faq.crypto.adoption_answer', { 
        country, 
        cryptoUsers: countryData.marketSize.cryptoUsers.toLocaleString() 
      }),
      category: 'general',
      priority: 6
    });
  }

  return faqs.sort((a, b) => b.priority - a.priority);
}

/**
 * Generate dynamic features based on keyword and country
 */
export function generateDynamicFeatures(
  keywordData: KeywordData, 
  countryData: CountryData, 
  locale: string = 'en'
): DynamicFeature[] {
  const features: DynamicFeature[] = [];
  const keyword = keywordData.title[locale] || keywordData.title.en;
  const country = countryData.name[locale] || countryData.name.en;

  // Base keyword features
  keywordData.features.forEach(feature => {
    features.push({
      title: feature.title[locale] || feature.title.en,
      description: feature.description[locale] || feature.description.en,
      icon: feature.icon,
      benefits: [
        translate(locale, 'features.benefit.easy'),
        translate(locale, 'features.benefit.secure'),
        translate(locale, 'features.benefit.compliant')
      ],
      category: 'usability'
    });
  });

  // Country-specific legal compliance feature
  features.push({
    title: translate(locale, 'features.legal.title', { country }),
    description: countryData.legalFramework.gdprCompliant 
      ? translate(locale, 'features.legal.gdpr_description', { country })
      : translate(locale, 'features.legal.local_description', { 
          country, 
          framework: countryData.legalFramework.dataRetention 
        }),
    icon: '⚖️',
    benefits: [
      translate(locale, 'features.legal.benefit.compliance'),
      translate(locale, 'features.legal.benefit.protection'),
      translate(locale, 'features.legal.benefit.support')
    ],
    category: 'legal'
  });

  // Multi-currency support based on country
  features.push({
    title: translate(locale, 'features.pricing.title', { currency: countryData.currency }),
    description: translate(locale, 'features.pricing.description', { 
      currency: countryData.currency,
      price: countryData.price.basic,
      country
    }),
    icon: '💰',
    benefits: [
      translate(locale, 'features.pricing.benefit.transparent'),
      translate(locale, 'features.pricing.benefit.competitive'),
      translate(locale, 'features.pricing.benefit.guarantee')
    ],
    category: 'pricing'
  });

  // Emergency setup feature for urgent keywords
  if (keywordData.slug.includes('emergency') || keywordData.slug.includes('urgent')) {
    features.push({
      title: translate(locale, 'features.emergency.title'),
      description: translate(locale, 'features.emergency.description'),
      icon: '⚡',
      benefits: [
        translate(locale, 'features.emergency.benefit.fast'),
        translate(locale, 'features.emergency.benefit.immediate'),
        translate(locale, 'features.emergency.benefit.support')
      ],
      category: 'usability'
    });
  }

  // Crypto-specific features
  if (keywordData.slug.includes('crypto') || keywordData.slug.includes('bitcoin')) {
    features.push({
      title: translate(locale, 'features.crypto.title'),
      description: translate(locale, 'features.crypto.description'),
      icon: '₿',
      benefits: [
        translate(locale, 'features.crypto.benefit.wallets'),
        translate(locale, 'features.crypto.benefit.defi'),
        translate(locale, 'features.crypto.benefit.security')
      ],
      category: 'technical'
    });
  }

  return features;
}

/**
 * Generate competitor comparison data
 */
export function generateCompetitorComparison(
  keywordData: KeywordData,
  countryData: CountryData,
  locale: string = 'en'
) {
  const competitors = Object.entries(countryData.competitors.pricing).map(([name, price]) => ({
    name,
    price,
    currency: countryData.currency,
    features: {
      gdprCompliant: countryData.legalFramework.gdprCompliant ? 'partial' : 'no',
      cryptoSupport: keywordData.slug.includes('crypto') ? 'basic' : 'no',
      emergencySetup: keywordData.slug.includes('emergency') ? 'no' : 'no',
      localSupport: name.includes(countryData.code.toUpperCase()) ? 'yes' : 'no',
    },
    rating: 3.5 + Math.random() * 1.0, // Simulated competitor ratings
  }));

  // Add Heir as the comparison baseline
  const heirFeatures = {
    name: 'Heir',
    price: countryData.price.basic,
    currency: countryData.currency,
    features: {
      gdprCompliant: countryData.legalFramework.gdprCompliant ? 'full' : 'compliant',
      cryptoSupport: keywordData.slug.includes('crypto') ? 'full' : 'supported',
      emergencySetup: keywordData.slug.includes('emergency') ? 'yes' : 'available',
      localSupport: 'yes',
    },
    rating: 4.8,
    isRecommended: true,
  };

  return {
    heir: heirFeatures,
    competitors: competitors.sort((a, b) => b.rating - a.rating),
    advantages: [
      translate(locale, 'comparison.advantage.price', { 
        savings: Math.round((Math.min(...competitors.map(c => c.price)) - heirFeatures.price) / heirFeatures.price * 100)
      }),
      translate(locale, 'comparison.advantage.features'),
      translate(locale, 'comparison.advantage.support', { country: countryData.name[locale] || countryData.name.en }),
    ]
  };
}

/**
 * Simple translation helper (in a real app, this would use a proper i18n library)
 */
function translate(locale: string, key: string, variables: Record<string, any> = {}): string {
  // This is a simplified translation system
  // In production, you'd use a proper i18n library like next-intl
  
  const translations: Record<string, Record<string, string>> = {
    en: {
      'faq.general.what': `What is ${variables.keyword} in ${variables.country}?`,
      'faq.general.what_answer': `${variables.keyword} in ${variables.country} is a comprehensive digital inheritance service that includes ${variables.features}. It ensures your digital assets are protected and accessible to your beneficiaries according to local laws.`,
      'faq.pricing.cost': `How much does ${variables.keyword} cost in ${variables.country}?`,
      'faq.pricing.cost_answer': `${variables.keyword} starts at ${variables.currency}${variables.basicPrice} for the basic plan, with premium plans at ${variables.currency}${variables.premiumPrice}. All plans include ${variables.country}-specific legal compliance and local support.`,
      'faq.legal.recognized': `Are digital wills legally recognized in ${variables.country}?`,
      'faq.legal.recognized_answer': `Yes, digital wills are legally recognized in ${variables.country} under the ${variables.framework} framework. Our service ensures full compliance with local inheritance laws.`,
      'faq.legal.not_recognized': `What about digital inheritance in ${variables.country} where digital wills aren't recognized?`,
      'faq.legal.not_recognized_answer': `In ${variables.country}, we provide ${variables.alternative} that works within the traditional legal framework while ensuring your digital assets are protected and transferable.`,
      'faq.crypto.security': `How secure is ${variables.keyword} for cryptocurrency?`,
      'faq.crypto.security_answer': `${variables.keyword} uses bank-grade encryption, multi-signature security, and cold storage integration to protect your cryptocurrency assets with the highest security standards.`,
      'faq.crypto.wallets': `Which crypto wallets are supported in ${variables.country}?`,
      'faq.crypto.wallets_answer': `We support all major wallets including ${variables.supportedWallets}, with specific integration for ${variables.country} users including local exchange compatibility.`,
      'faq.emergency.setup_time': 'How quickly can I set up emergency digital inheritance?',
      'faq.emergency.setup_time_answer': 'Emergency setup takes under 5 minutes. You can immediately secure your digital assets and create basic inheritance instructions that activate within 24 hours.',
      'faq.emergency.immediate_protection': 'Is my inheritance protected immediately after setup?',
      'faq.emergency.immediate_protection_answer': 'Yes, your digital assets are protected immediately with our emergency protocols. Full inheritance features activate within 24 hours of verification.',
      'faq.gdpr.compliance': `How does the service comply with GDPR in ${variables.country}?`,
      'faq.gdpr.compliance_answer': `We are fully GDPR compliant in ${variables.country}, with data retention policies aligned with ${variables.dataRetention}. Your data is encrypted, stored securely, and you maintain full control over your information.`,
      'faq.crypto.adoption': `Why is crypto inheritance important in ${variables.country} with ${variables.percentage}% adoption?`,
      'faq.crypto.adoption_answer': `With over ${variables.cryptoUsers} crypto users in ${variables.country}, proper inheritance planning is crucial. Most crypto assets are lost forever without proper succession planning.`,
      'features.benefit.easy': 'Easy to set up and use',
      'features.benefit.secure': 'Bank-grade security',
      'features.benefit.compliant': 'Legally compliant',
      'features.legal.title': `Legal Compliance in ${variables.country}`,
      'features.legal.gdpr_description': `Full GDPR compliance for ${variables.country} with European data protection standards.`,
      'features.legal.local_description': `Compliant with ${variables.country} laws under ${variables.framework} regulations.`,
      'features.legal.benefit.compliance': 'Full legal compliance',
      'features.legal.benefit.protection': 'Data protection',
      'features.legal.benefit.support': 'Legal support included',
      'features.pricing.title': `Transparent ${variables.currency} Pricing`,
      'features.pricing.description': `Clear pricing starting at ${variables.currency}${variables.price} in ${variables.country} with no hidden fees.`,
      'features.pricing.benefit.transparent': 'No hidden fees',
      'features.pricing.benefit.competitive': 'Competitive pricing',
      'features.pricing.benefit.guarantee': '30-day guarantee',
      'features.emergency.title': 'Emergency 5-Minute Setup',
      'features.emergency.description': 'Immediate protection for urgent situations with rapid deployment.',
      'features.emergency.benefit.fast': '5-minute setup',
      'features.emergency.benefit.immediate': 'Immediate protection',
      'features.emergency.benefit.support': '24/7 emergency support',
      'features.crypto.title': 'Complete Crypto Support',
      'features.crypto.description': 'Full support for Bitcoin, Ethereum, DeFi, and 100+ cryptocurrencies.',
      'features.crypto.benefit.wallets': 'All major wallets',
      'features.crypto.benefit.defi': 'DeFi protocol support',
      'features.crypto.benefit.security': 'Multi-sig security',
      'comparison.advantage.price': `Save ${variables.savings}% compared to competitors`,
      'comparison.advantage.features': 'Most comprehensive feature set',
      'comparison.advantage.support': `Local support in ${variables.country}`,
    },
    // Add other languages as needed
    es: {
      'faq.general.what': `¿Qué es ${variables.keyword} en ${variables.country}?`,
      // ... Spanish translations
    },
    // Add more languages...
  };

  let text = translations[locale]?.[key] || translations.en[key] || key;
  
  // Replace variables in the text
  Object.entries(variables).forEach(([variable, value]) => {
    text = text.replace(new RegExp(`\\$\\{${variable}\\}`, 'g'), String(value));
  });

  return text;
}

/**
 * Generate complete content for a landing page
 */
export function generatePageContent(
  keywordData: KeywordData,
  countryData: CountryData,
  locale: string = 'en'
) {
  const faqs = generateDynamicFAQs(keywordData, countryData, locale);
  const features = generateDynamicFeatures(keywordData, countryData, locale);
  const comparison = generateCompetitorComparison(keywordData, countryData, locale);

  return {
    faqs: faqs.slice(0, 8), // Limit to 8 most important FAQs
    features: features.slice(0, 6), // Limit to 6 features
    comparison,
    statistics: {
      unprotectedAssets: countryData.statistics.unprotectedAssets,
      averageLoss: countryData.statistics.averageLoss,
      recoveryRate: countryData.statistics.recoveryRate,
      cryptoAdoption: countryData.statistics.cryptoAdoption,
    },
    localizedContent: {
      keyword: keywordData.title[locale] || keywordData.title.en,
      country: countryData.name[locale] || countryData.name.en,
      currency: countryData.currency,
      pricing: countryData.price,
      legalFramework: countryData.legalFramework,
    }
  };
}