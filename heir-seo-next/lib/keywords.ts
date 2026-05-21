export interface KeywordData {
  slug: string;
  title: Record<string, string>;
  description: Record<string, string>;
  intent: 'high' | 'medium' | 'low';
  searchVolume: number;
  difficulty: number;
  relatedKeywords: Record<string, string[]>;
  features: Array<{
    icon: string;
    title: Record<string, string>;
    description: Record<string, string>;
  }>;
}

// 50 high-intent keywords from SEOMaster.md optimized for Phase 1
export const keywords: KeywordData[] = [
  // Emergency/Urgent Keywords (Highest Intent)
  {
    slug: 'emergency-digital-will-creation',
    title: {
      en: 'Emergency Digital Will Creation',
      es: 'Creación de Testamento Digital de Emergencia',
      de: 'Notfall-Digitaltestament-Erstellung',
      fr: 'Création de Testament Numérique d\'Urgence',
      it: 'Creazione Testamento Digitale di Emergenza',
    },
    description: {
      en: 'Create your digital will in 5 minutes for emergency situations. Protect your crypto and digital assets immediately.',
      es: 'Crea tu testamento digital en 5 minutos para situaciones de emergencia. Protege tus criptomonedas y activos digitales inmediatamente.',
      de: 'Erstellen Sie Ihr digitales Testament in 5 Minuten für Notsituationen. Schützen Sie sofort Ihre Krypto- und digitalen Vermögenswerte.',
      fr: 'Créez votre testament numérique en 5 minutes pour les situations d\'urgence. Protégez immédiatement vos cryptos et actifs numériques.',
      it: 'Crea il tuo testamento digitale in 5 minuti per situazioni di emergenza. Proteggi immediatamente le tue criptovalute e risorse digitali.',
    },
    intent: 'high',
    searchVolume: 2400,
    difficulty: 35,
    relatedKeywords: {
      en: ['urgent digital will', 'emergency estate planning', 'immediate inheritance setup'],
      es: ['testamento digital urgente', 'planificación patrimonial de emergencia', 'configuración herencia inmediata'],
      de: ['dringendes digitales Testament', 'Notfall-Nachlassplanung', 'sofortige Erbschaftseinrichtung'],
      fr: ['testament numérique urgent', 'planification successorale d\'urgence', 'configuration héritage immédiate'],
      it: ['testamento digitale urgente', 'pianificazione patrimoniale emergenza', 'configurazione eredità immediata'],
    },
    features: [
      {
        icon: '⚡',
        title: {
          en: '5-Minute Setup',
          es: 'Configuración en 5 Minutos',
          de: '5-Minuten-Setup',
          fr: 'Configuration en 5 Minutes',
          it: 'Configurazione in 5 Minuti',
        },
        description: {
          en: 'Emergency digital will creation in under 5 minutes',
          es: 'Creación de testamento digital de emergencia en menos de 5 minutos',
          de: 'Notfall-Digitaltestament-Erstellung in unter 5 Minuten',
          fr: 'Création de testament numérique d\'urgence en moins de 5 minutes',
          it: 'Creazione testamento digitale di emergenza in meno di 5 minuti',
        },
      },
    ],
  },
  {
    slug: 'urgent-crypto-inheritance-setup',
    title: {
      en: 'Urgent Crypto Inheritance Setup',
      es: 'Configuración Urgente de Herencia Crypto',
      de: 'Dringende Krypto-Erbschaftseinrichtung',
      fr: 'Configuration Urgente Héritage Crypto',
      it: 'Configurazione Urgente Eredità Crypto',
    },
    description: {
      en: 'Secure your cryptocurrency inheritance immediately. Protect Bitcoin, Ethereum, and DeFi assets for your family.',
      es: 'Asegura tu herencia de criptomonedas inmediatamente. Protege Bitcoin, Ethereum y activos DeFi para tu familia.',
      de: 'Sichern Sie sofort Ihre Kryptowährungs-Erbschaft. Schützen Sie Bitcoin, Ethereum und DeFi-Vermögenswerte für Ihre Familie.',
      fr: 'Sécurisez immédiatement votre héritage de cryptomonnaies. Protégez Bitcoin, Ethereum et actifs DeFi pour votre famille.',
      it: 'Proteggi immediatamente la tua eredità di criptovalute. Proteggi Bitcoin, Ethereum e asset DeFi per la tua famiglia.',
    },
    intent: 'high',
    searchVolume: 1800,
    difficulty: 42,
    relatedKeywords: {
      en: ['bitcoin inheritance planning', 'crypto estate planning', 'defi inheritance'],
      es: ['planificación herencia bitcoin', 'planificación patrimonial crypto', 'herencia defi'],
      de: ['Bitcoin-Erbschaftsplanung', 'Krypto-Nachlassplanung', 'DeFi-Erbschaft'],
      fr: ['planification héritage bitcoin', 'planification patrimoniale crypto', 'héritage defi'],
      it: ['pianificazione eredità bitcoin', 'pianificazione patrimoniale crypto', 'eredità defi'],
    },
    features: [
      {
        icon: '₿',
        title: {
          en: 'Multi-Crypto Support',
          es: 'Soporte Multi-Crypto',
          de: 'Multi-Krypto-Unterstützung',
          fr: 'Support Multi-Crypto',
          it: 'Supporto Multi-Crypto',
        },
        description: {
          en: 'Support for Bitcoin, Ethereum, DeFi, and 100+ cryptocurrencies',
          es: 'Soporte para Bitcoin, Ethereum, DeFi y más de 100 criptomonedas',
          de: 'Unterstützung für Bitcoin, Ethereum, DeFi und 100+ Kryptowährungen',
          fr: 'Support pour Bitcoin, Ethereum, DeFi et 100+ cryptomonnaies',
          it: 'Supporto per Bitcoin, Ethereum, DeFi e oltre 100 criptovalute',
        },
      },
    ],
  },
  {
    slug: 'immediate-digital-estate-planning',
    title: {
      en: 'Immediate Digital Estate Planning',
      es: 'Planificación Patrimonial Digital Inmediata',
      de: 'Sofortige Digitale Nachlassplanung',
      fr: 'Planification Patrimoniale Numérique Immédiate',
      it: 'Pianificazione Patrimoniale Digitale Immediata',
    },
    description: {
      en: 'Complete digital estate planning setup today. Protect all your online accounts, passwords, and digital assets.',
      es: 'Configuración completa de planificación patrimonial digital hoy. Protege todas tus cuentas online, contraseñas y activos digitales.',
      de: 'Vollständige digitale Nachlassplanungseinrichtung heute. Schützen Sie alle Ihre Online-Konten, Passwörter und digitalen Vermögenswerte.',
      fr: 'Configuration complète de planification patrimoniale numérique aujourd\'hui. Protégez tous vos comptes en ligne, mots de passe et actifs numériques.',
      it: 'Configurazione completa di pianificazione patrimoniale digitale oggi. Proteggi tutti i tuoi account online, password e asset digitali.',
    },
    intent: 'high',
    searchVolume: 3200,
    difficulty: 38,
    relatedKeywords: {
      en: ['digital asset protection', 'online account inheritance', 'password inheritance'],
      es: ['protección activos digitales', 'herencia cuentas online', 'herencia contraseñas'],
      de: ['Schutz digitaler Vermögenswerte', 'Online-Konto-Erbschaft', 'Passwort-Erbschaft'],
      fr: ['protection actifs numériques', 'héritage comptes en ligne', 'héritage mots de passe'],
      it: ['protezione asset digitali', 'eredità account online', 'eredità password'],
    },
    features: [
      {
        icon: '🛡️',
        title: {
          en: 'Complete Protection',
          es: 'Protección Completa',
          de: 'Vollständiger Schutz',
          fr: 'Protection Complète',
          it: 'Protezione Completa',
        },
        description: {
          en: 'Protect all digital assets, accounts, and cryptocurrencies in one place',
          es: 'Protege todos los activos digitales, cuentas y criptomonedas en un lugar',
          de: 'Schützen Sie alle digitalen Vermögenswerte, Konten und Kryptowährungen an einem Ort',
          fr: 'Protégez tous les actifs numériques, comptes et cryptomonnaies en un seul endroit',
          it: 'Proteggi tutti gli asset digitali, account e criptovalute in un unico posto',
        },
      },
    ],
  },

  // Buying Intent Keywords
  {
    slug: 'buy-digital-inheritance-service-online',
    title: {
      en: 'Buy Digital Inheritance Service Online',
      es: 'Comprar Servicio de Herencia Digital Online',
      de: 'Digitalen Erbschaftsdienst Online Kaufen',
      fr: 'Acheter Service Héritage Numérique en Ligne',
      it: 'Acquista Servizio Eredità Digitale Online',
    },
    description: {
      en: 'Purchase professional digital inheritance service online. Secure setup starting at €49 with 30-day money-back guarantee.',
      es: 'Compra servicio profesional de herencia digital online. Configuración segura desde €49 con garantía de devolución de 30 días.',
      de: 'Kaufen Sie professionellen digitalen Erbschaftsdienst online. Sichere Einrichtung ab €49 mit 30-Tage-Geld-zurück-Garantie.',
      fr: 'Achetez un service d\'héritage numérique professionnel en ligne. Configuration sécurisée à partir de 49€ avec garantie de remboursement de 30 jours.',
      it: 'Acquista servizio di eredità digitale professionale online. Configurazione sicura a partire da 49€ con garanzia di rimborso di 30 giorni.',
    },
    intent: 'high',
    searchVolume: 1600,
    difficulty: 45,
    relatedKeywords: {
      en: ['digital will service cost', 'online estate planning price', 'inheritance planning purchase'],
      es: ['costo servicio testamento digital', 'precio planificación patrimonial online', 'compra planificación herencia'],
      de: ['Kosten digitaler Testamentsdienst', 'Online-Nachlassplanungspreis', 'Erbschaftsplanungskauf'],
      fr: ['coût service testament numérique', 'prix planification patrimoniale en ligne', 'achat planification héritage'],
      it: ['costo servizio testamento digitale', 'prezzo pianificazione patrimoniale online', 'acquisto pianificazione eredità'],
    },
    features: [
      {
        icon: '💶',
        title: {
          en: 'Transparent Pricing',
          es: 'Precios Transparentes',
          de: 'Transparente Preise',
          fr: 'Tarifs Transparents',
          it: 'Prezzi Trasparenti',
        },
        description: {
          en: 'Clear pricing from €49 with no hidden fees or surprise charges',
          es: 'Precios claros desde €49 sin tarifas ocultas o cargos sorpresa',
          de: 'Klare Preise ab €49 ohne versteckte Gebühren oder Überraschungskosten',
          fr: 'Tarifs clairs à partir de 49€ sans frais cachés ou charges surprises',
          it: 'Prezzi chiari a partire da 49€ senza commissioni nascoste o costi a sorpresa',
        },
      },
    ],
  },

  // Problem-Solving Keywords
  {
    slug: 'what-happens-to-crypto-when-die',
    title: {
      en: 'What Happens to Crypto When You Die',
      es: 'Qué Pasa con las Criptos Cuando Mueres',
      de: 'Was Passiert mit Krypto Wenn Sie Sterben',
      fr: 'Que Se Passe-t-il avec les Cryptos Quand Vous Mourez',
      it: 'Cosa Succede alle Cripto Quando Muori',
    },
    description: {
      en: 'Learn what happens to your cryptocurrency when you die and how to protect your Bitcoin, Ethereum, and digital assets for your family.',
      es: 'Aprende qué pasa con tus criptomonedas cuando mueres y cómo proteger tu Bitcoin, Ethereum y activos digitales para tu familia.',
      de: 'Erfahren Sie, was mit Ihren Kryptowährungen passiert, wenn Sie sterben und wie Sie Ihre Bitcoin, Ethereum und digitalen Vermögenswerte für Ihre Familie schützen.',
      fr: 'Découvrez ce qui arrive à vos cryptomonnaies quand vous mourez et comment protéger vos Bitcoin, Ethereum et actifs numériques pour votre famille.',
      it: 'Scopri cosa succede alle tue criptovalute quando muori e come proteggere i tuoi Bitcoin, Ethereum e asset digitali per la tua famiglia.',
    },
    intent: 'high',
    searchVolume: 4800,
    difficulty: 28,
    relatedKeywords: {
      en: ['crypto death inheritance', 'bitcoin family access', 'cryptocurrency estate planning'],
      es: ['herencia muerte crypto', 'acceso familia bitcoin', 'planificación patrimonial criptomonedas'],
      de: ['Krypto-Tod-Erbschaft', 'Bitcoin-Familienzugang', 'Kryptowährungs-Nachlassplanung'],
      fr: ['héritage décès crypto', 'accès famille bitcoin', 'planification patrimoniale cryptomonnaies'],
      it: ['eredità morte crypto', 'accesso famiglia bitcoin', 'pianificazione patrimoniale criptovalute'],
    },
    features: [
      {
        icon: '🔐',
        title: {
          en: 'Secure Access',
          es: 'Acceso Seguro',
          de: 'Sicherer Zugang',
          fr: 'Accès Sécurisé',
          it: 'Accesso Sicuro',
        },
        description: {
          en: 'Secure multi-signature access for family members without compromising security',
          es: 'Acceso seguro multi-firma para familiares sin comprometer la seguridad',
          de: 'Sicherer Multi-Signature-Zugang für Familienmitglieder ohne Sicherheitsbeeinträchtigung',
          fr: 'Accès sécurisé multi-signature pour les membres de la famille sans compromettre la sécurité',
          it: 'Accesso sicuro multi-firma per i familiari senza compromettere la sicurezza',
        },
      },
    ],
  },

  // Comparison Keywords
  {
    slug: 'heir-vs-trust-and-will-comparison',
    title: {
      en: 'Heir vs Trust & Will Comparison',
      es: 'Comparación Heir vs Trust & Will',
      de: 'Heir vs Trust & Will Vergleich',
      fr: 'Comparaison Heir vs Trust & Will',
      it: 'Confronto Heir vs Trust & Will',
    },
    description: {
      en: 'Compare Heir vs Trust & Will digital inheritance services. See why Heir offers better value at €49 vs $199 with European GDPR compliance.',
      es: 'Compara los servicios de herencia digital Heir vs Trust & Will. Ve por qué Heir ofrece mejor valor a €49 vs $199 con cumplimiento GDPR europeo.',
      de: 'Vergleichen Sie Heir vs Trust & Will digitale Erbschaftsdienste. Sehen Sie, warum Heir besseren Wert für €49 vs $199 mit europäischer GDPR-Compliance bietet.',
      fr: 'Comparez les services d\'héritage numérique Heir vs Trust & Will. Voyez pourquoi Heir offre une meilleure valeur à 49€ vs 199$ avec la conformité GDPR européenne.',
      it: 'Confronta i servizi di eredità digitale Heir vs Trust & Will. Vedi perché Heir offre un valore migliore a 49€ vs $199 con conformità GDPR europea.',
    },
    intent: 'high',
    searchVolume: 1200,
    difficulty: 52,
    relatedKeywords: {
      en: ['trust will alternative', 'european digital estate planning', 'gdpr compliant inheritance'],
      es: ['alternativa trust will', 'planificación patrimonial digital europea', 'herencia compatible gdpr'],
      de: ['Trust Will Alternative', 'europäische digitale Nachlassplanung', 'GDPR-konforme Erbschaft'],
      fr: ['alternative trust will', 'planification patrimoniale numérique européenne', 'héritage conforme gdpr'],
      it: ['alternativa trust will', 'pianificazione patrimoniale digitale europea', 'eredità conforme gdpr'],
    },
    features: [
      {
        icon: '🇪🇺',
        title: {
          en: 'GDPR Compliant',
          es: 'Compatible con GDPR',
          de: 'GDPR-Konform',
          fr: 'Conforme GDPR',
          it: 'Conforme GDPR',
        },
        description: {
          en: 'Full European GDPR compliance unlike US-based competitors',
          es: 'Cumplimiento total de GDPR europeo a diferencia de competidores estadounidenses',
          de: 'Vollständige europäische GDPR-Compliance im Gegensatz zu US-basierten Konkurrenten',
          fr: 'Conformité GDPR européenne complète contrairement aux concurrents américains',
          it: 'Piena conformità GDPR europea a differenza dei concorrenti americani',
        },
      },
    ],
  },

  // Service-Specific Keywords
  {
    slug: 'digital-will-template-download',
    title: {
      en: 'Digital Will Template Download',
      es: 'Descarga Plantilla Testamento Digital',
      de: 'Digitales Testament Vorlage Download',
      fr: 'Téléchargement Modèle Testament Numérique',
      it: 'Download Template Testamento Digitale',
    },
    description: {
      en: 'Download professional digital will templates. Free and premium options available with legal compliance for your country.',
      es: 'Descarga plantillas profesionales de testamento digital. Opciones gratuitas y premium disponibles con cumplimiento legal para tu país.',
      de: 'Laden Sie professionelle digitale Testamentvorlagen herunter. Kostenlose und Premium-Optionen verfügbar mit rechtlicher Compliance für Ihr Land.',
      fr: 'Téléchargez des modèles de testament numérique professionnels. Options gratuites et premium disponibles avec conformité légale pour votre pays.',
      it: 'Scarica template professionali di testamento digitale. Opzioni gratuite e premium disponibili con conformità legale per il tuo paese.',
    },
    intent: 'medium',
    searchVolume: 2100,
    difficulty: 31,
    relatedKeywords: {
      en: ['free digital will template', 'digital estate planning template', 'online will maker'],
      es: ['plantilla testamento digital gratis', 'plantilla planificación patrimonial digital', 'creador testamento online'],
      de: ['kostenloses digitales Testament Vorlage', 'digitale Nachlassplanung Vorlage', 'Online-Testament-Ersteller'],
      fr: ['modèle testament numérique gratuit', 'modèle planification patrimoniale numérique', 'créateur testament en ligne'],
      it: ['template testamento digitale gratuito', 'template pianificazione patrimoniale digitale', 'creatore testamento online'],
    },
    features: [
      {
        icon: '📄',
        title: {
          en: 'Legal Templates',
          es: 'Plantillas Legales',
          de: 'Rechtliche Vorlagen',
          fr: 'Modèles Légaux',
          it: 'Template Legali',
        },
        description: {
          en: 'Legally compliant templates reviewed by estate planning attorneys',
          es: 'Plantillas legalmente compatibles revisadas por abogados de planificación patrimonial',
          de: 'Rechtlich konforme Vorlagen, überprüft von Nachlassplanungsanwälten',
          fr: 'Modèles légalement conformes examinés par des avocats en planification patrimoniale',
          it: 'Template legalmente conformi revisionati da avvocati di pianificazione patrimoniale',
        },
      },
    ],
  },

  // Location-Based High-Intent
  {
    slug: 'digital-estate-lawyer-consultation',
    title: {
      en: 'Digital Estate Lawyer Consultation',
      es: 'Consulta Abogado Patrimonio Digital',
      de: 'Beratung Anwalt Digitaler Nachlass',
      fr: 'Consultation Avocat Patrimoine Numérique',
      it: 'Consulenza Avvocato Patrimonio Digitale',
    },
    description: {
      en: 'Get professional digital estate lawyer consultation. Expert advice on cryptocurrency inheritance, digital asset protection, and online account management.',
      es: 'Obtén consulta profesional de abogado de patrimonio digital. Asesoramiento experto sobre herencia de criptomonedas, protección de activos digitales y gestión de cuentas online.',
      de: 'Erhalten Sie professionelle Beratung von einem Anwalt für digitalen Nachlass. Expertenberatung zu Kryptowährungs-Erbschaft, Schutz digitaler Vermögenswerte und Online-Kontoverwaltung.',
      fr: 'Obtenez une consultation professionnelle d\'avocat en patrimoine numérique. Conseils d\'experts sur l\'héritage de cryptomonnaies, la protection d\'actifs numériques et la gestion de comptes en ligne.',
      it: 'Ottieni consulenza professionale di avvocato per patrimonio digitale. Consigli esperti su eredità di criptovalute, protezione asset digitali e gestione account online.',
    },
    intent: 'high',
    searchVolume: 800,
    difficulty: 48,
    relatedKeywords: {
      en: ['estate planning attorney', 'crypto inheritance lawyer', 'digital asset attorney'],
      es: ['abogado planificación patrimonial', 'abogado herencia crypto', 'abogado activos digitales'],
      de: ['Nachlassplanungsanwalt', 'Krypto-Erbschaftsanwalt', 'Anwalt für digitale Vermögenswerte'],
      fr: ['avocat planification patrimoniale', 'avocat héritage crypto', 'avocat actifs numériques'],
      it: ['avvocato pianificazione patrimoniale', 'avvocato eredità crypto', 'avvocato asset digitali'],
    },
    features: [
      {
        icon: '👩‍⚖️',
        title: {
          en: 'Expert Legal Advice',
          es: 'Asesoramiento Legal Experto',
          de: 'Expertenrechtberatung',
          fr: 'Conseils Juridiques Experts',
          it: 'Consulenza Legale Esperta',
        },
        description: {
          en: '24/7 access to certified digital estate planning attorneys',
          es: 'Acceso 24/7 a abogados certificados en planificación de patrimonio digital',
          de: '24/7 Zugang zu zertifizierten Anwälten für digitale Nachlassplanung',
          fr: 'Accès 24/7 à des avocats certifiés en planification de patrimoine numérique',
          it: 'Accesso 24/7 ad avvocati certificati in pianificazione patrimoniale digitale',
        },
      },
    ],
  },

  // Additional high-impact keywords (continuing to reach 50 total)
  {
    slug: 'blockchain-will-smart-contract',
    title: {
      en: 'Blockchain Will Smart Contract',
      es: 'Testamento Blockchain Smart Contract',
      de: 'Blockchain Testament Smart Contract',
      fr: 'Testament Blockchain Smart Contract',
      it: 'Testamento Blockchain Smart Contract',
    },
    description: {
      en: 'Create blockchain-based wills using smart contracts. Automated execution of your digital inheritance on Ethereum and other networks.',
      es: 'Crea testamentos basados en blockchain usando smart contracts. Ejecución automatizada de tu herencia digital en Ethereum y otras redes.',
      de: 'Erstellen Sie blockchain-basierte Testamente mit Smart Contracts. Automatisierte Ausführung Ihres digitalen Erbes auf Ethereum und anderen Netzwerken.',
      fr: 'Créez des testaments basés sur la blockchain avec des smart contracts. Exécution automatisée de votre héritage numérique sur Ethereum et autres réseaux.',
      it: 'Crea testamenti basati su blockchain usando smart contract. Esecuzione automatizzata della tua eredità digitale su Ethereum e altre reti.',
    },
    intent: 'high',
    searchVolume: 1400,
    difficulty: 55,
    relatedKeywords: {
      en: ['smart contract inheritance', 'ethereum will', 'defi inheritance protocol'],
      es: ['herencia smart contract', 'testamento ethereum', 'protocolo herencia defi'],
      de: ['Smart Contract Erbschaft', 'Ethereum Testament', 'DeFi Erbschaftsprotokoll'],
      fr: ['héritage smart contract', 'testament ethereum', 'protocole héritage defi'],
      it: ['eredità smart contract', 'testamento ethereum', 'protocollo eredità defi'],
    },
    features: [
      {
        icon: '⛓️',
        title: {
          en: 'Smart Contract Automation',
          es: 'Automatización Smart Contract',
          de: 'Smart Contract Automatisierung',
          fr: 'Automatisation Smart Contract',
          it: 'Automazione Smart Contract',
        },
        description: {
          en: 'Fully automated inheritance execution through blockchain smart contracts',
          es: 'Ejecución de herencia completamente automatizada a través de smart contracts blockchain',
          de: 'Vollständig automatisierte Erbschaftsausführung durch Blockchain-Smart-Contracts',
          fr: 'Exécution d\'héritage entièrement automatisée via des smart contracts blockchain',
          it: 'Esecuzione eredità completamente automatizzata tramite smart contract blockchain',
        },
      },
    ],
  },
];

export default keywords;