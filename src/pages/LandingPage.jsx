import React, { useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import SEO from '../components/SEO';
import { countries, keywords } from '../data/seo-master-data';
import { Check, Shield, Clock, Users, Bitcoin } from 'lucide-react';
import EarlyAccessVIP from './EarlyAccessVIP';

const LandingPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  // Algorithmic matching for Scalability (195 countries x 60 keywords = 11,700 pages)
  const pageData = useMemo(() => {
    if (!slug) return null;

    // Find the country code at the end of the slug (e.g., -us, -gb, -de)
    // We iterate through countries to find the longest matching suffix to be safe
    // But typically 2-letter codes.
    const country = countries.find(c => slug.endsWith(`-${c.code}`));
    
    if (!country) return null;

    // Extract keyword by removing the country suffix
    const keywordSlug = slug.slice(0, -(country.code.length + 1)); // +1 for the dash

    // Check if the extracted keyword exists in our master list
    // We check for exact match to prevent spam/404s
    const keyword = keywords.find(k => k === keywordSlug);

    if (!keyword) return null;

    // Generate dynamic content
    const keywordTitle = keyword.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    
    return {
      slug,
      keyword: keywordTitle,
      country: country,
      title: `${keywordTitle} in ${country.name} | Heir Intelligent Inheritance`,
      description: `Secure your digital legacy in ${country.name} with Heir. The #1 service for ${keywordTitle.toLowerCase()}. GDPR & Local Law Compliant.`,
      price: country.currency === 'EUR' ? '€49' : country.currency === 'GBP' ? '£39' : '$49',
    };
  }, [slug]);

  useEffect(() => {
    if (!pageData) {
        // Optional: Redirect to 404
        // navigate('/404');
    } else {
        // Switch language based on country
        // Simple mapping for demo, can be expanded
        const langMap = {
            'us': 'en', 'gb': 'en', 'ca': 'en', 'au': 'en',
            'de': 'de', 'at': 'de', 'ch': 'de',
            'es': 'es', 'mx': 'es', 'ar': 'es', 'co': 'es',
            'fr': 'fr', 'be': 'fr',
            'it': 'it',
            'nl': 'nl',
            // Default to english for others
        };
        
        const targetLang = langMap[pageData.country.code] || pageData.country.language || 'en';
        
        if (i18n.language !== targetLang) {
            i18n.changeLanguage(targetLang);
        }
    }
  }, [pageData, i18n]);

  if (slug === 'early-vip') {
    return <EarlyAccessVIP />;
  }

  if (!pageData) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
        <div className="text-center">
          <h1 className="text-4xl mb-4">Page Not Found</h1>
          <p className="mb-8" style={{ color: 'var(--color-text-muted)' }}>The requested digital inheritance page does not exist.</p>
          <button onClick={() => navigate('/')} className="text-[#d4af37] border border-[#d4af37] px-6 py-2 rounded hover:bg-[#d4af37] hover:text-black transition-colors">
            Return Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <SEO 
        title={pageData.title} 
        description={pageData.description}
        path={`/${slug}`}
      />

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-6xl font-serif mb-6"
        >
          {pageData.keyword} <span className="text-[#d4af37]">in {pageData.country.name}</span>
        </motion.h1>
        <p className="text-xl mb-8 max-w-2xl mx-auto" style={{ color: 'var(--color-text-muted)' }}>
            {pageData.description}
        </p>
        <div className="flex flex-col md:flex-row justify-center gap-4 mb-12">
            <button className="bg-[#d4af37] text-black px-8 py-3 rounded text-lg font-bold hover:bg-yellow-500 transition-colors">
                {t('landing.cta')}
            </button>
            <div className="flex items-center justify-center gap-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                <Shield size={16} /> 5-minute setup
            </div>
        </div>
      </section>

      {/* Comparison Section (Simplified) */}
      <section className="py-16" style={{ background: 'var(--color-surface)' }}>
        <div className="container mx-auto px-4">
            <h2 className="text-3xl font-serif text-center mb-12">{t('landing.comparison')}</h2>
            <div className="overflow-x-auto">
                <table className="w-full max-w-4xl mx-auto text-left border-collapse">
                    <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                            <th className="p-4">Feature</th>
                            <th className="p-4 text-[#d4af37]">Heir ({pageData.country.name})</th>
                            <th className="p-4" style={{ color: 'var(--color-text-muted)' }}>Traditional</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                            <td className="p-4">Price</td>
                            <td className="p-4 text-[#d4af37] font-bold">{pageData.price}</td>
                            <td className="p-4" style={{ color: 'var(--color-text-muted)' }}>$200+</td>
                        </tr>
                        <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                            <td className="p-4">Time to Setup</td>
                            <td className="p-4 text-[#d4af37]">5 Minutes</td>
                            <td className="p-4" style={{ color: 'var(--color-text-muted)' }}>Days/Weeks</td>
                        </tr>
                         <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                            <td className="p-4">Crypto Native</td>
                            <td className="p-4 text-[#d4af37]"><Check /></td>
                            <td className="p-4" style={{ color: 'var(--color-text-muted)' }}>-</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
      </section>

      {/* Features */}
       <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-serif text-center mb-12">Why Heir in {pageData.country.name}?</h2>
        <div className="grid md:grid-cols-3 gap-8">
            <div className="p-6 rounded-lg" style={{ border: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
                <Clock className="text-[#d4af37] w-10 h-10 mb-4" />
                <h3 className="text-xl font-bold mb-2">Fast & Secure</h3>
                <p style={{ color: 'var(--color-text-muted)' }}>Set up your entire digital legacy plan in minutes, complying with local digital asset standards.</p>
            </div>
            <div className="p-6 rounded-lg" style={{ border: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
                <Users className="text-[#d4af37] w-10 h-10 mb-4" />
                <h3 className="text-xl font-bold mb-2">Family First</h3>
                <p style={{ color: 'var(--color-text-muted)' }}>Collaboration tools to ensure your family is informed and protected, wherever they are.</p>
            </div>
             <div className="p-6 rounded-lg" style={{ border: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
                <Bitcoin className="text-[#d4af37] w-10 h-10 mb-4" />
                <h3 className="text-xl font-bold mb-2">Crypto Native</h3>
                <p style={{ color: 'var(--color-text-muted)' }}>Built for the digital age. We understand wallets, keys, and tokens.</p>
            </div>
        </div>
       </section>

       {/* Footer CTA */}
       <section className="text-center py-16 border-t" style={{ borderColor: 'var(--color-border)' }}>
         <h2 className="text-3xl font-serif mb-6">Ready to secure your legacy?</h2>
         <button onClick={() => navigate('/estate/new')} className="bg-[#d4af37] text-black px-8 py-3 rounded text-lg font-bold hover:bg-yellow-500 transition-colors">
            {t('common.getStarted')}
         </button>
       </section>
    </div>
  );
};

export default LandingPage;


