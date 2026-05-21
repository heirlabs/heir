'use client';

import { useTranslations } from 'next-intl';
import { countries, type CountryData } from '@/lib/countries';

interface SchemaFAQProps {
  locale: string;
  countryCode?: string;
  keyword?: string;
  customQuestions?: Array<{
    question: string;
    answer: string;
  }>;
}

interface FAQSchema {
  '@context': string;
  '@type': string;
  mainEntity: Array<{
    '@type': string;
    name: string;
    acceptedAnswer: {
      '@type': string;
      text: string;
    };
  }>;
}

export default function SchemaFAQ({ 
  locale, 
  countryCode = 'us', 
  keyword,
  customQuestions = []
}: SchemaFAQProps) {
  const t = useTranslations('faq');

  const getCountryData = (code: string): CountryData | undefined => {
    return countries.find(country => country.code === code);
  };

  const generateKeywordSpecificFAQs = (keyword: string | undefined, country: CountryData | undefined) => {
    const baseUrl = `https://heir.es/${locale}`;
    const currency = country?.currency || '€';
    const countryName = country?.name[locale] || 'your country';
    
    const baseFAQs = [
      {
        question: t('general.q1', { 
          defaultValue: 'What is digital inheritance and why do I need it?' 
        }),
        answer: t('general.a1', {
          defaultValue: `Digital inheritance is the process of transferring your digital assets, cryptocurrency, and online accounts to beneficiaries after death. With ${country?.statistics.unprotectedAssets || 84}% of digital assets going unprotected in ${countryName}, having a secure inheritance plan is crucial for protecting your family's financial future.`
        }),
      },
      {
        question: t('security.q1', {
          defaultValue: 'How secure is Heir compared to competitors like Trust & Will or LegalZoom?'
        }),
        answer: t('security.a1', {
          defaultValue: 'Heir uses military-grade zero-knowledge encryption and multi-signature security that competitors lack. Unlike Trust & Will and LegalZoom, we offer native cryptocurrency support, GDPR compliance, and European data residency for maximum security and privacy protection.'
        }),
      },
      {
        question: t('pricing.q1', {
          defaultValue: `How much does Heir cost compared to other solutions?`
        }),
        answer: t('pricing.a1', {
          pricing: `${currency}${country?.price.min}-${currency}${country?.price.max}`,
          competitors: country?.competitors.main.join(', ') || 'traditional competitors',
          defaultValue: `Heir plans start from ${currency}${country?.price.min || 49}/month, offering significantly more features than competitors. While Trust & Will charges ${currency}199+ and LegalZoom charges ${currency}99+ for basic wills, Heir provides complete digital asset protection, cryptocurrency inheritance, and GDPR compliance at a lower cost.`
        }),
      }
    ];

    // Keyword-specific FAQs
    const keywordFAQs: Record<string, Array<{ question: string; answer: string }>> = {
      'crypto inheritance': [
        {
          question: 'How does cryptocurrency inheritance work with Heir?',
          answer: 'Heir supports inheritance for Bitcoin, Ethereum, DeFi tokens, and 100+ cryptocurrencies using multi-signature technology. Your crypto assets are protected with hardware-grade security and can be safely transferred to beneficiaries through time-locked smart contracts, ensuring no single point of failure.',
        },
        {
          question: 'Can I inherit Bitcoin and other cryptocurrencies legally?',
          answer: `Yes, cryptocurrency inheritance is legal in ${countryName}. Heir ensures all crypto transfers comply with local regulations and tax requirements. Our platform generates legally valid documentation that courts and exchanges recognize for asset recovery.`,
        },
        {
          question: 'What happens to my DeFi assets and staking rewards?',
          answer: 'Heir protects all DeFi positions including staking rewards, liquidity pool tokens, and governance tokens. Our smart contract inheritance system can maintain or liquidate DeFi positions according to your instructions, preserving value for beneficiaries.',
        },
      ],
      'digital will': [
        {
          question: `Are digital wills legally valid in ${countryName}?`,
          answer: `${country?.legalFramework.digitalWillsRecognized ? 'Yes' : 'Digital wills have limited recognition'}, digital wills created with Heir are ${country?.legalFramework.digitalWillsRecognized ? 'fully legally valid' : 'designed to complement traditional wills'} in ${countryName}. Our attorney-reviewed templates ensure compliance with local laws and can be submitted to probate courts.`,
        },
        {
          question: 'How is a digital will different from a traditional will?',
          answer: 'Digital wills cover online accounts, cryptocurrencies, and digital assets that traditional wills often miss. Heir\'s digital wills include password vaults, multi-signature crypto inheritance, and automated beneficiary notifications - features impossible with paper-based wills.',
        },
        {
          question: 'Can I update my digital will online?',
          answer: 'Yes, Heir allows instant digital will updates with full version control and legal documentation. Changes are cryptographically signed, time-stamped, and stored securely with beneficiary notifications sent automatically.',
        },
      ],
      'estate planning': [
        {
          question: 'What digital assets should I include in my estate plan?',
          answer: 'Include all cryptocurrency wallets, online accounts, digital files, domain names, NFTs, subscription services, and cloud storage. Heir helps identify and catalog all digital assets with their current values for comprehensive estate planning.',
        },
        {
          question: 'How do I choose beneficiaries for my digital assets?',
          answer: 'Consider technical expertise, trustworthiness, and geographic location when selecting beneficiaries. Heir allows multiple beneficiaries with different access levels and waiting periods, ensuring the right people get the right assets.',
        },
        {
          question: 'When should I update my digital estate plan?',
          answer: 'Update your plan after major life events (marriage, children, divorce), significant asset changes, or annually. Heir sends automatic reminders and makes updates simple with our intuitive dashboard.',
        },
      ],
      'bitcoin inheritance': [
        {
          question: 'How do I safely pass Bitcoin to my family?',
          answer: 'Heir uses multi-signature wallets and time-locked inheritance to safely transfer Bitcoin. Your family receives access through a secure process that requires multiple keys and identity verification, preventing theft while ensuring access.',
        },
        {
          question: 'What if I forget my Bitcoin wallet password?',
          answer: 'Heir\'s recovery system uses cryptographic key sharding and social recovery methods. Even if you forget passwords, your beneficiaries can still access Bitcoin through our secure recovery process without exposing private keys.',
        },
        {
          question: 'Are Bitcoin inheritance taxes handled automatically?',
          answer: `Heir provides tax calculation tools for Bitcoin inheritance in ${countryName}, including capital gains tracking and stepped-up basis calculations. We integrate with tax software and provide documentation for accountants.`,
        },
      ]
    };

    // Select relevant FAQs based on keyword
    let relevantFAQs = baseFAQs;
    
    if (keyword) {
      const keywordLower = keyword.toLowerCase();
      for (const [key, faqs] of Object.entries(keywordFAQs)) {
        if (keywordLower.includes(key.toLowerCase()) || key.toLowerCase().includes(keywordLower)) {
          relevantFAQs = [...baseFAQs, ...faqs];
          break;
        }
      }
    }

    return relevantFAQs;
  };

  const generateFAQSchema = (): FAQSchema => {
    const country = getCountryData(countryCode);
    const faqs = customQuestions.length > 0 ? customQuestions : generateKeywordSpecificFAQs(keyword, country);
    
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    };
  };

  const schema = generateFAQSchema();

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema, null, 2),
      }}
    />
  );
}