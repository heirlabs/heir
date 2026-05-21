export interface CountryData {
  code: string;
  name: Record<string, string>;
  currency: string;
  price: {
    basic: number;
    premium: number;
    family: number;
    min: number;
    max: number;
  };
  supportedLocales: Record<string, boolean>;
  statistics: {
    unprotectedAssets: number;
    averageLoss: number;
    recoveryRate: number;
    cryptoAdoption: number;
  };
  legalFramework: {
    digitalWillsRecognized: boolean;
    cryptoRegulated: boolean;
    gdprCompliant: boolean;
    dataRetention: string;
  };
  competitors: {
    main: string[];
    pricing: Record<string, number>;
  };
  marketSize: {
    population: number;
    digitalUsers: number;
    cryptoUsers: number;
  };
}

// 15 target countries from SEOMaster.md Phase 2
export const countries: CountryData[] = [
  // Primary English Markets
  {
    code: 'us',
    name: {
      en: 'United States',
      es: 'Estados Unidos',
      de: 'Vereinigte Staaten',
      fr: 'États-Unis',
      it: 'Stati Uniti',
      nl: 'Verenigde Staten',
      pt: 'Estados Unidos',
      ja: 'アメリカ合衆国',
      ko: '미국',
      ar: 'الولايات المتحدة',
    },
    currency: '$',
    price: {
      basic: 49,
      premium: 79,
      family: 129,
      min: 49,
      max: 129,
    },
    supportedLocales: {
      en: true,
      es: true,
      de: false,
      fr: false,
      it: false,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 84,
      averageLoss: 15000,
      recoveryRate: 12,
      cryptoAdoption: 16,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: false,
      dataRetention: 'State-specific',
    },
    competitors: {
      main: ['Trust & Will', 'LegalZoom', 'Quicken WillMaker'],
      pricing: {
        'Trust & Will': 199,
        'LegalZoom': 99,
        'Quicken WillMaker': 109,
      },
    },
    marketSize: {
      population: 331000000,
      digitalUsers: 285000000,
      cryptoUsers: 53000000,
    },
  },
  {
    code: 'uk',
    name: {
      en: 'United Kingdom',
      es: 'Reino Unido',
      de: 'Vereinigtes Königreich',
      fr: 'Royaume-Uni',
      it: 'Regno Unito',
      nl: 'Verenigd Koninkrijk',
      pt: 'Reino Unido',
      ja: 'イギリス',
      ko: '영국',
      ar: 'المملكة المتحدة',
    },
    currency: '£',
    price: {
      basic: 42,
      premium: 69,
      family: 112,
      min: 42,
      max: 112,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: false,
      it: false,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 79,
      averageLoss: 12000,
      recoveryRate: 15,
      cryptoAdoption: 12,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: true, // Post-Brexit data protection
      dataRetention: 'UK GDPR',
    },
    competitors: {
      main: ['Aftertrust', 'Co-op Legal Services', 'Which? Wills'],
      pricing: {
        'Aftertrust': 149,
        'Co-op Legal Services': 199,
        'Which? Wills': 89,
      },
    },
    marketSize: {
      population: 67000000,
      digitalUsers: 61000000,
      cryptoUsers: 8000000,
    },
  },
  {
    code: 'ca',
    name: {
      en: 'Canada',
      es: 'Canadá',
      de: 'Kanada',
      fr: 'Canada',
      it: 'Canada',
      nl: 'Canada',
      pt: 'Canadá',
      ja: 'カナダ',
      ko: '캐나다',
      ar: 'كندا',
    },
    currency: 'C$',
    price: {
      basic: 65,
      premium: 105,
      family: 169,
      min: 65,
      max: 169,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: true,
      it: false,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 82,
      averageLoss: 18000,
      recoveryRate: 14,
      cryptoAdoption: 13,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: false,
      dataRetention: 'Provincial',
    },
    competitors: {
      main: ['Willful', 'Epilogue', 'LegalWills'],
      pricing: {
        'Willful': 149,
        'Epilogue': 159,
        'LegalWills': 39,
      },
    },
    marketSize: {
      population: 38000000,
      digitalUsers: 33000000,
      cryptoUsers: 5000000,
    },
  },
  {
    code: 'au',
    name: {
      en: 'Australia',
      es: 'Australia',
      de: 'Australien',
      fr: 'Australie',
      it: 'Australia',
      nl: 'Australië',
      pt: 'Austrália',
      ja: 'オーストラリア',
      ko: '호주',
      ar: 'أستراليا',
    },
    currency: 'A$',
    price: {
      basic: 72,
      premium: 119,
      family: 189,
      min: 72,
      max: 189,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: false,
      it: false,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 87,
      averageLoss: 22000,
      recoveryRate: 8,
      cryptoAdoption: 17,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: false,
      dataRetention: 'Australian Privacy Principles',
    },
    competitors: {
      main: ['Gathered Here', 'Safewill', 'Legal123'],
      pricing: {
        'Gathered Here': 169,
        'Safewill': 129,
        'Legal123': 99,
      },
    },
    marketSize: {
      population: 26000000,
      digitalUsers: 22000000,
      cryptoUsers: 4400000,
    },
  },

  // European Markets (GDPR Advantage)
  {
    code: 'de',
    name: {
      en: 'Germany',
      es: 'Alemania',
      de: 'Deutschland',
      fr: 'Allemagne',
      it: 'Germania',
      nl: 'Duitsland',
      pt: 'Alemanha',
      ja: 'ドイツ',
      ko: '독일',
      ar: 'ألمانيا',
    },
    currency: '€',
    price: {
      basic: 49,
      premium: 79,
      family: 129,
      min: 49,
      max: 129,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: true,
      fr: false,
      it: false,
      nl: true,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 76,
      averageLoss: 18500,
      recoveryRate: 18,
      cryptoAdoption: 14,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: true,
      dataRetention: 'EU GDPR',
    },
    competitors: {
      main: ['Afilio', 'TestamentVollstreckung24', 'SmartLaw'],
      pricing: {
        'Afilio': 129,
        'TestamentVollstreckung24': 199,
        'SmartLaw': 89,
      },
    },
    marketSize: {
      population: 83000000,
      digitalUsers: 77000000,
      cryptoUsers: 11600000,
    },
  },
  {
    code: 'fr',
    name: {
      en: 'France',
      es: 'Francia',
      de: 'Frankreich',
      fr: 'France',
      it: 'Francia',
      nl: 'Frankrijk',
      pt: 'França',
      ja: 'フランス',
      ko: '프랑스',
      ar: 'فرنسا',
    },
    currency: '€',
    price: {
      basic: 49,
      premium: 79,
      family: 129,
      min: 49,
      max: 129,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: true,
      it: false,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 81,
      averageLoss: 16200,
      recoveryRate: 13,
      cryptoAdoption: 8,
    },
    legalFramework: {
      digitalWillsRecognized: false, // Traditional notary system
      cryptoRegulated: true,
      gdprCompliant: true,
      dataRetention: 'EU GDPR',
    },
    competitors: {
      main: ['Testamento.fr', 'NotairePlus', 'LegalStart'],
      pricing: {
        'Testamento.fr': 149,
        'NotairePlus': 299,
        'LegalStart': 99,
      },
    },
    marketSize: {
      population: 68000000,
      digitalUsers: 59000000,
      cryptoUsers: 5400000,
    },
  },
  {
    code: 'es',
    name: {
      en: 'Spain',
      es: 'España',
      de: 'Spanien',
      fr: 'Espagne',
      it: 'Spagna',
      nl: 'Spanje',
      pt: 'Espanha',
      ja: 'スペイン',
      ko: '스페인',
      ar: 'إسبانيا',
    },
    currency: '€',
    price: {
      basic: 49,
      premium: 79,
      family: 129,
      min: 49,
      max: 129,
    },
    supportedLocales: {
      en: true,
      es: true,
      de: false,
      fr: false,
      it: false,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 83,
      averageLoss: 14800,
      recoveryRate: 11,
      cryptoAdoption: 10,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: true,
      dataRetention: 'EU GDPR',
    },
    competitors: {
      main: ['Testamenta', 'LegalToday', 'MiTestamento'],
      pricing: {
        'Testamenta': 89,
        'LegalToday': 129,
        'MiTestamento': 49,
      },
    },
    marketSize: {
      population: 47000000,
      digitalUsers: 42000000,
      cryptoUsers: 4700000,
    },
  },
  {
    code: 'it',
    name: {
      en: 'Italy',
      es: 'Italia',
      de: 'Italien',
      fr: 'Italie',
      it: 'Italia',
      nl: 'Italië',
      pt: 'Itália',
      ja: 'イタリア',
      ko: '이탈리아',
      ar: 'إيطاليا',
    },
    currency: '€',
    price: {
      basic: 49,
      premium: 79,
      family: 129,
      min: 49,
      max: 129,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: false,
      it: true,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 85,
      averageLoss: 13900,
      recoveryRate: 9,
      cryptoAdoption: 7,
    },
    legalFramework: {
      digitalWillsRecognized: false, // Traditional system
      cryptoRegulated: true,
      gdprCompliant: true,
      dataRetention: 'EU GDPR',
    },
    competitors: {
      main: ['TestamentoOnline', 'NotaioFacile', 'LegalDesk'],
      pricing: {
        'TestamentoOnline': 79,
        'NotaioFacile': 199,
        'LegalDesk': 119,
      },
    },
    marketSize: {
      population: 59000000,
      digitalUsers: 50000000,
      cryptoUsers: 4100000,
    },
  },
  {
    code: 'nl',
    name: {
      en: 'Netherlands',
      es: 'Países Bajos',
      de: 'Niederlande',
      fr: 'Pays-Bas',
      it: 'Paesi Bassi',
      nl: 'Nederland',
      pt: 'Países Baixos',
      ja: 'オランダ',
      ko: '네덜란드',
      ar: 'هولندا',
    },
    currency: '€',
    price: {
      basic: 49,
      premium: 79,
      family: 129,
      min: 49,
      max: 129,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: true,
      fr: false,
      it: false,
      nl: true,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 72,
      averageLoss: 21000,
      recoveryRate: 22,
      cryptoAdoption: 19,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: true,
      dataRetention: 'EU GDPR',
    },
    competitors: {
      main: ['Testament.nl', 'NotarisKantoor', 'LegalThings'],
      pricing: {
        'Testament.nl': 149,
        'NotarisKantoor': 299,
        'LegalThings': 89,
      },
    },
    marketSize: {
      population: 17500000,
      digitalUsers: 16800000,
      cryptoUsers: 3300000,
    },
  },
  {
    code: 'ch',
    name: {
      en: 'Switzerland',
      es: 'Suiza',
      de: 'Schweiz',
      fr: 'Suisse',
      it: 'Svizzera',
      nl: 'Zwitserland',
      pt: 'Suíça',
      ja: 'スイス',
      ko: '스위스',
      ar: 'سويسرا',
    },
    currency: 'CHF',
    price: {
      basic: 55,
      premium: 89,
      family: 145,
      min: 55,
      max: 145,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: true,
      fr: true,
      it: true,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 69,
      averageLoss: 32000,
      recoveryRate: 28,
      cryptoAdoption: 25,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: false, // Swiss data protection law
      dataRetention: 'Swiss DPA',
    },
    competitors: {
      main: ['TestamentSchweiz', 'NotariatCH', 'LegalCH'],
      pricing: {
        'TestamentSchweiz': 199,
        'NotariatCH': 399,
        'LegalCH': 149,
      },
    },
    marketSize: {
      population: 8700000,
      digitalUsers: 8200000,
      cryptoUsers: 2200000,
    },
  },

  // Asian Markets
  {
    code: 'sg',
    name: {
      en: 'Singapore',
      es: 'Singapur',
      de: 'Singapur',
      fr: 'Singapour',
      it: 'Singapore',
      nl: 'Singapore',
      pt: 'Singapura',
      ja: 'シンガポール',
      ko: '싱가포르',
      ar: 'سنغافورة',
    },
    currency: 'S$',
    price: {
      basic: 69,
      premium: 112,
      family: 179,
      min: 69,
      max: 179,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: false,
      it: false,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 78,
      averageLoss: 28000,
      recoveryRate: 19,
      cryptoAdoption: 22,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: false,
      dataRetention: 'PDPA Singapore',
    },
    competitors: {
      main: ['DirectAsia Insurance', 'Great Eastern', 'OCBC Will'],
      pricing: {
        'DirectAsia Insurance': 199,
        'Great Eastern': 299,
        'OCBC Will': 149,
      },
    },
    marketSize: {
      population: 5900000,
      digitalUsers: 5400000,
      cryptoUsers: 1300000,
    },
  },
  {
    code: 'jp',
    name: {
      en: 'Japan',
      es: 'Japón',
      de: 'Japan',
      fr: 'Japon',
      it: 'Giappone',
      nl: 'Japan',
      pt: 'Japão',
      ja: '日本',
      ko: '일본',
      ar: 'اليابان',
    },
    currency: '¥',
    price: {
      basic: 7350, // ~49 EUR
      premium: 11850, // ~79 EUR
      family: 19350, // ~129 EUR
      min: 7350,
      max: 19350,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: false,
      it: false,
      nl: false,
      pt: false,
      ja: true,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 91,
      averageLoss: 2200000, // ~15k EUR
      recoveryRate: 5,
      cryptoAdoption: 4,
    },
    legalFramework: {
      digitalWillsRecognized: false, // Traditional system
      cryptoRegulated: true,
      gdprCompliant: false,
      dataRetention: 'Japanese Privacy Law',
    },
    competitors: {
      main: ['LegalForce', 'Bengo4.com', 'CreatedBy'],
      pricing: {
        'LegalForce': 29800, // ~199 EUR
        'Bengo4.com': 14800, // ~99 EUR
        'CreatedBy': 19800, // ~132 EUR
      },
    },
    marketSize: {
      population: 125000000,
      digitalUsers: 102000000,
      cryptoUsers: 5000000,
    },
  },
  {
    code: 'kr',
    name: {
      en: 'South Korea',
      es: 'Corea del Sur',
      de: 'Südkorea',
      fr: 'Corée du Sud',
      it: 'Corea del Sud',
      nl: 'Zuid-Korea',
      pt: 'Coreia do Sul',
      ja: '韓国',
      ko: '대한민국',
      ar: 'كوريا الجنوبية',
    },
    currency: '₩',
    price: {
      basic: 65100, // ~49 EUR
      premium: 104900, // ~79 EUR
      family: 171300, // ~129 EUR
      min: 65100,
      max: 171300,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: false,
      it: false,
      nl: false,
      pt: false,
      ja: false,
      ko: true,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 88,
      averageLoss: 19900000, // ~15k EUR
      recoveryRate: 7,
      cryptoAdoption: 15,
    },
    legalFramework: {
      digitalWillsRecognized: false, // Family-centric traditional system
      cryptoRegulated: true,
      gdprCompliant: false,
      dataRetention: 'K-PIPA',
    },
    competitors: {
      main: ['LawTalk', 'LegalInsight', 'WillMaker Korea'],
      pricing: {
        'LawTalk': 264700, // ~199 EUR
        'LegalInsight': 131600, // ~99 EUR
        'WillMaker Korea': 172900, // ~130 EUR
      },
    },
    marketSize: {
      population: 52000000,
      digitalUsers: 47000000,
      cryptoUsers: 7800000,
    },
  },

  // Emerging Markets
  {
    code: 'ae',
    name: {
      en: 'United Arab Emirates',
      es: 'Emiratos Árabes Unidos',
      de: 'Vereinigte Arabische Emirate',
      fr: 'Émirats Arabes Unis',
      it: 'Emirati Arabi Uniti',
      nl: 'Verenigde Arabische Emiraten',
      pt: 'Emirados Árabes Unidos',
      ja: 'アラブ首長国連邦',
      ko: '아랍에미리트',
      ar: 'الإمارات العربية المتحدة',
    },
    currency: 'AED',
    price: {
      basic: 180, // ~49 EUR
      premium: 290, // ~79 EUR
      family: 475, // ~129 EUR
      min: 180,
      max: 475,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: false,
      it: false,
      nl: false,
      pt: false,
      ja: false,
      ko: false,
      ar: true,
    },
    statistics: {
      unprotectedAssets: 89,
      averageLoss: 55000, // ~15k EUR
      recoveryRate: 6,
      cryptoAdoption: 31,
    },
    legalFramework: {
      digitalWillsRecognized: true,
      cryptoRegulated: true,
      gdprCompliant: false,
      dataRetention: 'UAE DPL',
    },
    competitors: {
      main: ['Emirates Islamic', 'ADCB Will', 'LegalAdvice.ae'],
      pricing: {
        'Emirates Islamic': 730, // ~199 EUR
        'ADCB Will': 365, // ~99 EUR
        'LegalAdvice.ae': 550, // ~150 EUR
      },
    },
    marketSize: {
      population: 10000000,
      digitalUsers: 9700000,
      cryptoUsers: 3100000,
    },
  },
  {
    code: 'br',
    name: {
      en: 'Brazil',
      es: 'Brasil',
      de: 'Brasilien',
      fr: 'Brésil',
      it: 'Brasile',
      nl: 'Brazilië',
      pt: 'Brasil',
      ja: 'ブラジル',
      ko: '브라질',
      ar: 'البرازيل',
    },
    currency: 'R$',
    price: {
      basic: 260, // ~49 EUR
      premium: 420, // ~79 EUR
      family: 685, // ~129 EUR
      min: 260,
      max: 685,
    },
    supportedLocales: {
      en: true,
      es: false,
      de: false,
      fr: false,
      it: false,
      nl: false,
      pt: true,
      ja: false,
      ko: false,
      ar: false,
    },
    statistics: {
      unprotectedAssets: 92,
      averageLoss: 79500, // ~15k EUR
      recoveryRate: 3,
      cryptoAdoption: 11,
    },
    legalFramework: {
      digitalWillsRecognized: false, // Civil law system
      cryptoRegulated: true,
      gdprCompliant: false,
      dataRetention: 'LGPD Brazil',
    },
    competitors: {
      main: ['Testamento Legal', 'JusBrasil', 'LegalZoom Brasil'],
      pricing: {
        'Testamento Legal': 199, // ~37 EUR
        'JusBrasil': 299, // ~56 EUR
        'LegalZoom Brasil': 399, // ~75 EUR
      },
    },
    marketSize: {
      population: 215000000,
      digitalUsers: 165000000,
      cryptoUsers: 23650000,
    },
  },
];

export default countries;