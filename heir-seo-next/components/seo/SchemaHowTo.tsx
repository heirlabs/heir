'use client';

import { useTranslations } from 'next-intl';

interface SchemaHowToProps {
  locale: string;
  keyword?: string;
  process?: 'setup' | 'inheritance' | 'crypto' | 'custom';
  customSteps?: Array<{
    name: string;
    text: string;
    image?: string;
    video?: string;
  }>;
}

interface HowToSchema {
  '@context': string;
  '@type': string;
  name: string;
  description: string;
  image?: string;
  video?: {
    '@type': string;
    name: string;
    description: string;
    thumbnailUrl: string;
    uploadDate: string;
    contentUrl: string;
    embedUrl: string;
    duration: string;
  };
  totalTime: string;
  estimatedCost: {
    '@type': string;
    currency: string;
    value: string;
  };
  supply: Array<{
    '@type': string;
    name: string;
  }>;
  tool: Array<{
    '@type': string;
    name: string;
  }>;
  step: Array<{
    '@type': string;
    name: string;
    text: string;
    image?: string;
    video?: string;
    url?: string;
  }>;
  about: Array<{
    '@type': string;
    name: string;
  }>;
  author: {
    '@type': string;
    name: string;
    url: string;
  };
  datePublished: string;
  dateModified: string;
}

export default function SchemaHowTo({ 
  locale, 
  keyword,
  process = 'setup',
  customSteps = []
}: SchemaHowToProps) {
  const t = useTranslations('howto');

  const generateProcessSteps = (processType: string, keyword?: string) => {
    const baseUrl = `https://heir.es/${locale}`;

    switch (processType) {
      case 'setup':
        return {
          title: keyword ? 
            `How to Set Up ${keyword} with Heir` : 
            'How to Set Up Digital Inheritance Protection in 3 Easy Steps',
          description: keyword ?
            `Complete guide to protecting your ${keyword} with Heir's secure digital inheritance platform in just 5 minutes.` :
            'Protect your digital assets and cryptocurrency for your family with Heir\'s simple 3-step process. Complete setup in under 5 minutes.',
          duration: 'PT5M',
          steps: [
            {
              name: 'Create Your Secure Account',
              text: 'Sign up for Heir using your email and verify your identity with our GDPR-compliant process. Your account is protected with military-grade encryption and zero-knowledge architecture from the start.',
              image: `${baseUrl}/images/howto-signup-step.jpg`,
            },
            {
              name: 'Connect Your Digital Assets',
              text: keyword?.toLowerCase().includes('crypto') ?
                'Securely connect your cryptocurrency wallets, exchange accounts, and DeFi positions. Heir supports Bitcoin, Ethereum, and 100+ cryptocurrencies with multi-signature security.' :
                'Add your digital assets including online accounts, passwords, documents, and cryptocurrency. Use our automated discovery tool to find accounts you might have forgotten.',
              image: `${baseUrl}/images/howto-connect-assets-step.jpg`,
            },
            {
              name: 'Set Up Your Beneficiaries',
              text: 'Choose your beneficiaries and configure inheritance rules. Set time-locks, emergency contacts, and specific instructions. Your beneficiaries are verified and notified automatically when needed.',
              image: `${baseUrl}/images/howto-beneficiaries-step.jpg`,
            },
          ],
        };

      case 'inheritance':
        return {
          title: 'How Digital Inheritance Works with Heir',
          description: 'Step-by-step guide to how beneficiaries access digital assets through Heir\'s secure inheritance process.',
          duration: 'PT10M',
          steps: [
            {
              name: 'Emergency Detection',
              text: 'Heir automatically detects emergency situations through our dead man\'s switch system. Family members can also initiate the inheritance process with proper verification.',
              image: `${baseUrl}/images/howto-emergency-detection.jpg`,
            },
            {
              name: 'Beneficiary Verification',
              text: 'Beneficiaries receive secure notifications and must verify their identity using multiple factors including legal documents, biometric verification, and social recovery.',
              image: `${baseUrl}/images/howto-beneficiary-verification.jpg`,
            },
            {
              name: 'Asset Transfer',
              text: 'After the waiting period, assets are transferred securely to beneficiaries. Cryptocurrency uses multi-signature smart contracts while other assets use encrypted key sharing.',
              image: `${baseUrl}/images/howto-asset-transfer.jpg`,
            },
          ],
        };

      case 'crypto':
        return {
          title: 'How to Inherit Cryptocurrency Safely',
          description: 'Complete guide to cryptocurrency inheritance including Bitcoin, Ethereum, DeFi, and other digital assets.',
          duration: 'PT15M',
          steps: [
            {
              name: 'Connect Crypto Wallets',
              text: 'Link your hardware wallets, exchange accounts, and DeFi positions to Heir. We support Ledger, Trezor, MetaMask, and 100+ cryptocurrencies with read-only access for security.',
              image: `${baseUrl}/images/howto-crypto-wallets.jpg`,
            },
            {
              name: 'Configure Multi-Signature Security',
              text: 'Set up multi-signature inheritance with time-locks and multiple key holders. Your crypto remains under your control while ensuring secure beneficiary access.',
              image: `${baseUrl}/images/howto-multisig-setup.jpg`,
            },
            {
              name: 'Create Recovery Instructions',
              text: 'Document wallet passwords, seed phrases, and private keys using our encrypted storage. Add specific instructions for DeFi positions, staking, and yield farming.',
              image: `${baseUrl}/images/howto-crypto-recovery.jpg`,
            },
          ],
        };

      default:
        return {
          title: 'How to Use Heir Digital Inheritance',
          description: 'General guide to using Heir for digital asset protection and inheritance planning.',
          duration: 'PT5M',
          steps: customSteps.length > 0 ? customSteps.map((step, index) => ({
            name: step.name,
            text: step.text,
            image: step.image,
            video: step.video,
          })) : [
            {
              name: 'Get Started',
              text: 'Create your account and verify your identity.',
              image: `${baseUrl}/images/howto-general-start.jpg`,
            },
            {
              name: 'Add Assets',
              text: 'Connect your digital assets and accounts.',
              image: `${baseUrl}/images/howto-general-assets.jpg`,
            },
            {
              name: 'Configure Inheritance',
              text: 'Set up beneficiaries and inheritance rules.',
              image: `${baseUrl}/images/howto-general-inheritance.jpg`,
            },
          ],
        };
    }
  };

  const generateHowToSchema = (): HowToSchema => {
    const baseUrl = `https://heir.es/${locale}`;
    const processData = generateProcessSteps(process, keyword);
    
    return {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: processData.title,
      description: processData.description,
      image: `${baseUrl}/images/howto-${process}-hero.jpg`,
      video: {
        '@type': 'VideoObject',
        name: `${processData.title} - Video Tutorial`,
        description: `Watch our step-by-step video guide: ${processData.description}`,
        thumbnailUrl: `${baseUrl}/images/video-${process}-thumbnail.jpg`,
        uploadDate: '2024-11-01',
        contentUrl: `${baseUrl}/videos/howto-${process}-tutorial.mp4`,
        embedUrl: `${baseUrl}/embed/howto-${process}-tutorial`,
        duration: processData.duration,
      },
      totalTime: processData.duration,
      estimatedCost: {
        '@type': 'MonetaryAmount',
        currency: 'EUR',
        value: '49',
      },
      supply: [
        {
          '@type': 'Thing',
          name: 'Email Address',
        },
        {
          '@type': 'Thing',
          name: 'Government ID',
        },
        {
          '@type': 'Thing',
          name: 'Digital Asset Information',
        },
      ],
      tool: [
        {
          '@type': 'SoftwareApplication',
          name: 'Heir Digital Inheritance Platform',
        },
        {
          '@type': 'SoftwareApplication',
          name: 'Web Browser',
        },
        {
          '@type': 'SoftwareApplication',
          name: 'Mobile Device (optional)',
        },
      ],
      step: processData.steps.map((step, index) => ({
        '@type': 'HowToStep',
        name: step.name,
        text: step.text,
        image: step.image,
        video: step.video,
        url: `${baseUrl}/how-to/${process}#step-${index + 1}`,
      })),
      about: [
        {
          '@type': 'Thing',
          name: 'Digital Inheritance',
        },
        {
          '@type': 'Thing',
          name: 'Estate Planning',
        },
        {
          '@type': 'Thing',
          name: 'Cryptocurrency Security',
        },
        {
          '@type': 'Thing',
          name: 'Digital Asset Protection',
        },
      ],
      author: {
        '@type': 'Organization',
        name: 'Heir',
        url: baseUrl,
      },
      datePublished: '2024-11-01',
      dateModified: new Date().toISOString().split('T')[0],
    };
  };

  const schema = generateHowToSchema();

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema, null, 2),
      }}
    />
  );
}