'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';

interface TrustBadgesProps {
  locale: string;
  country?: string;
}

export default function TrustBadges({ locale, country }: TrustBadgesProps) {
  const t = useTranslations('trust');
  
  const badges = [
    {
      id: 'gdpr',
      icon: '🇪🇺',
      title: t('badges.gdpr.title'),
      description: t('badges.gdpr.description'),
      show: ['de', 'fr', 'es', 'it', 'nl', 'ch'].includes(country || ''),
    },
    {
      id: 'encryption',
      icon: '🔐',
      title: t('badges.encryption.title'),
      description: t('badges.encryption.description'),
      show: true,
    },
    {
      id: 'iso27001',
      icon: '🏆',
      title: t('badges.iso.title'),
      description: t('badges.iso.description'),
      show: true,
    },
    {
      id: 'legal',
      icon: '⚖️',
      title: t('badges.legal.title'),
      description: t('badges.legal.description'),
      show: true,
    },
    {
      id: 'uptime',
      icon: '🟢',
      title: t('badges.uptime.title'),
      description: t('badges.uptime.description'),
      show: true,
    },
    {
      id: 'support',
      icon: '💬',
      title: t('badges.support.title'),
      description: t('badges.support.description'),
      show: true,
    },
  ].filter(badge => badge.show);

  const testimonials = [
    {
      id: 1,
      name: t('testimonials.1.name'),
      role: t('testimonials.1.role'),
      content: t('testimonials.1.content'),
      avatar: '/images/testimonials/avatar1.jpg',
      rating: 5,
    },
    {
      id: 2,
      name: t('testimonials.2.name'),
      role: t('testimonials.2.role'),
      content: t('testimonials.2.content'),
      avatar: '/images/testimonials/avatar2.jpg',
      rating: 5,
    },
    {
      id: 3,
      name: t('testimonials.3.name'),
      role: t('testimonials.3.role'),
      content: t('testimonials.3.content'),
      avatar: '/images/testimonials/avatar3.jpg',
      rating: 5,
    },
  ];

  const certifications = [
    {
      name: 'SOC 2',
      logo: '/images/certifications/soc2.png',
      alt: 'SOC 2 Type II Certified',
    },
    {
      name: 'ISO 27001',
      logo: '/images/certifications/iso27001.png',
      alt: 'ISO 27001 Information Security Management',
    },
    {
      name: 'GDPR',
      logo: '/images/certifications/gdpr.png',
      alt: 'GDPR Compliant',
      show: ['de', 'fr', 'es', 'it', 'nl', 'ch'].includes(country || ''),
    },
    {
      name: 'TrustArc',
      logo: '/images/certifications/trustarc.png',
      alt: 'TrustArc Privacy Certification',
    },
  ].filter(cert => cert.show !== false);

  return (
    <section className="py-16 bg-white dark:bg-gray-900">
      <div className="container mx-auto px-4">
        {/* Trust Badges */}
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-8">
            {t('title')}
          </h2>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 mb-12">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className="group bg-gray-50 dark:bg-gray-800 rounded-lg p-6 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-300 hover:shadow-lg"
              >
                <div className="text-3xl mb-3 group-hover:scale-110 transition-transform duration-300">
                  {badge.icon}
                </div>
                <h3 className="font-semibold text-sm mb-2 text-gray-900 dark:text-white">
                  {badge.title}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {badge.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Certifications */}
        <div className="text-center mb-16">
          <h3 className="text-xl font-semibold mb-8 text-gray-700 dark:text-gray-300">
            {t('certifications.title')}
          </h3>
          <div className="flex items-center justify-center space-x-8 opacity-60 hover:opacity-100 transition-opacity">
            {certifications.map((cert) => (
              <div key={cert.name} className="relative">
                <Image
                  src={cert.logo}
                  alt={cert.alt}
                  width={80}
                  height={60}
                  className="grayscale hover:grayscale-0 transition-all duration-300"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Customer Testimonials */}
        <div className="mb-16">
          <h3 className="text-2xl font-bold text-center mb-12">
            {t('testimonials.title')}
          </h3>
          
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial) => (
              <div
                key={testimonial.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border border-gray-100 dark:border-gray-700"
              >
                <div className="flex items-center mb-4">
                  <Image
                    src={testimonial.avatar}
                    alt={testimonial.name}
                    width={48}
                    height={48}
                    className="rounded-full mr-4"
                  />
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {testimonial.name}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {testimonial.role}
                    </div>
                  </div>
                </div>
                
                <div className="flex mb-3">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <span key={i} className="text-yellow-400">★</span>
                  ))}
                </div>
                
                <p className="text-gray-700 dark:text-gray-300 text-sm italic">
                  "{testimonial.content}"
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white text-center">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <div className="text-3xl font-bold mb-2">250+</div>
              <div className="text-blue-100 text-sm">{t('stats.customers')}</div>
            </div>
            <div>
              <div className="text-3xl font-bold mb-2">€50M+</div>
              <div className="text-blue-100 text-sm">{t('stats.protected')}</div>
            </div>
            <div>
              <div className="text-3xl font-bold mb-2">99.9%</div>
              <div className="text-blue-100 text-sm">{t('stats.uptime')}</div>
            </div>
            <div>
              <div className="text-3xl font-bold mb-2">24/7</div>
              <div className="text-blue-100 text-sm">{t('stats.support')}</div>
            </div>
          </div>
        </div>

        {/* Security Details */}
        <div className="mt-16 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h3 className="text-2xl font-bold mb-6">
              {t('security.title')}
            </h3>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-green-600 dark:text-green-400 text-xs">✓</span>
                </div>
                <div>
                  <div className="font-medium">{t('security.features.encryption.title')}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {t('security.features.encryption.description')}
                  </div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-green-600 dark:text-green-400 text-xs">✓</span>
                </div>
                <div>
                  <div className="font-medium">{t('security.features.multisig.title')}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {t('security.features.multisig.description')}
                  </div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-green-600 dark:text-green-400 text-xs">✓</span>
                </div>
                <div>
                  <div className="font-medium">{t('security.features.audit.title')}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {t('security.features.audit.description')}
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="relative">
            <Image
              src="/images/security-dashboard.png"
              alt="Security Dashboard"
              width={500}
              height={400}
              className="rounded-lg shadow-lg"
            />
            <div className="absolute -top-4 -right-4 bg-green-600 text-white rounded-full p-3">
              <span className="text-xl">🔒</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}