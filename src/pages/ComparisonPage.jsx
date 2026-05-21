import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import SEO from '../components/SEO';
import { competitors } from '../data/competitors';
import { Check, X, ArrowRight, Shield, Zap, Globe, Smartphone } from 'lucide-react';

const ComparisonPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const competitor = competitors.find(c => c.slug === slug);

  if (!competitor) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
        <div className="text-center">
          <h1 className="text-4xl mb-4">Comparison Not Found</h1>
          <Link to="/" className="text-[#d4af37] border border-[#d4af37] px-6 py-2 rounded hover:bg-[#d4af37] hover:text-black transition-colors">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const faqs = [
    {
      question: `Is Heir better than ${competitor.name}?`,
      answer: `Heir offers significant advantages over ${competitor.name} including lower pricing, faster setup, and native crypto support. See the comparison table above for details.`
    },
    {
      question: `Can I switch from ${competitor.name} to Heir?`,
      answer: `Yes! You can easily switch from ${competitor.name} to Heir. Our setup takes only 5 minutes and you can import your existing beneficiary information.`
    },
    {
      question: `How much cheaper is Heir vs ${competitor.name}?`,
      answer: `Heir starts at €49 compared to ${competitor.name}'s pricing. That's significant savings while getting more features like crypto support and smart contracts.`
    }
  ];

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Compare', path: '/compare' },
    { name: `vs ${competitor.name}`, path: `/${slug}` }
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <SEO 
        title={`Heir vs ${competitor.name} - Detailed Comparison | Intelligent Inheritance`}
        description={`Compare Heir to ${competitor.name}. See why Heir is the better choice for digital inheritance with lower prices, faster setup, and native crypto support.`}
        path={`/${slug}`}
        faqs={faqs}
        breadcrumbs={breadcrumbs}
      />

      {/* Hero Section */}
      <section className="pt-24 pb-16" style={{ background: 'var(--color-bg-secondary)' }}>
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <span className="inline-block px-4 py-1 bg-[#d4af37]/20 text-[#d4af37] rounded-full text-sm mb-6">
              Comparison
            </span>
            <h1 className="text-4xl md:text-6xl font-serif mb-6">
              Heir <span className="text-[#d4af37]">vs</span> {competitor.name}
            </h1>
            <p className="text-xl mb-8 max-w-2xl mx-auto" style={{ color: 'var(--color-text-muted)' }}>
              {competitor.description}
            </p>
            <button 
              onClick={() => navigate('/estate/new')}
              className="bg-[#d4af37] text-black px-8 py-3 rounded text-lg font-bold hover:bg-yellow-500 transition-colors inline-flex items-center gap-2"
            >
              Switch to Heir <ArrowRight size={20} />
            </button>
          </motion.div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-serif text-center mb-12">Feature Comparison</h2>
          <div className="overflow-x-auto">
            <table className="w-full max-w-4xl mx-auto">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                  <th className="p-4 text-left">Feature</th>
                  <th className="p-4 text-center bg-[#d4af37]/10">
                    <div className="flex items-center justify-center gap-2">
                      <img src="/assets/logo-geometric.png" alt="Heir" className="w-6 h-6" />
                      Heir
                    </div>
                  </th>
                  <th className="p-4 text-center" style={{ color: 'var(--color-text-muted)' }}>{competitor.name}</th>
                </tr>
              </thead>
              <tbody>
                {competitor.heirAdvantages.map((row, index) => (
                  <motion.tr 
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="border-b" style={{ borderColor: 'var(--color-border)' }}
                  >
                    <td className="p-4 font-medium">{row.feature}</td>
                    <td className="p-4 text-center bg-[#d4af37]/5">
                      <span className={`inline-flex items-center gap-1 ${row.winner === 'heir' ? 'text-[#d4af37] font-bold' : ''}`}>
                        {row.winner === 'heir' && <Check className="w-4 h-4" />}
                        {row.heir}
                      </span>
                    </td>
                    <td className="p-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
                      <span className={`inline-flex items-center gap-1 ${row.winner === 'competitor' ? 'text-green-400' : ''}`}>
                        {row.winner === 'competitor' && <Check className="w-4 h-4" />}
                        {row.competitor}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Why Switch Section */}
      <section className="py-16" style={{ background: 'var(--color-surface)' }}>
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-serif text-center mb-12">Why Switch to Heir?</h2>
          <div className="grid md:grid-cols-4 gap-8 max-w-5xl mx-auto">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-[#d4af37]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-[#d4af37]" />
              </div>
              <h3 className="text-xl font-bold mb-2">5-Minute Setup</h3>
              <p style={{ color: 'var(--color-text-muted)' }}>Get protected in minutes, not hours</p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-[#d4af37]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-[#d4af37]" />
              </div>
              <h3 className="text-xl font-bold mb-2">Crypto Native</h3>
              <p style={{ color: 'var(--color-text-muted)' }}>Built for Bitcoin, ETH, NFTs, DeFi</p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-[#d4af37]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Globe className="w-8 h-8 text-[#d4af37]" />
              </div>
              <h3 className="text-xl font-bold mb-2">Global Coverage</h3>
              <p style={{ color: 'var(--color-text-muted)' }}>195+ countries, 29 languages</p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-[#d4af37]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Smartphone className="w-8 h-8 text-[#d4af37]" />
              </div>
              <h3 className="text-xl font-bold mb-2">Mobile First</h3>
              <p style={{ color: 'var(--color-text-muted)' }}>Works perfectly on any device</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-3xl font-serif text-center mb-12">Frequently Asked Questions</h2>
          <div className="space-y-6">
            {faqs.map((faq, index) => (
              <motion.div 
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="rounded-lg p-6" style={{ border: '1px solid var(--color-border)' }}
              >
                <h3 className="text-xl font-bold mb-3">{faq.question}</h3>
                <p style={{ color: 'var(--color-text-muted)' }}>{faq.answer}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16" style={{ background: 'var(--color-bg-secondary)' }}>
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-serif mb-6">
            Ready to switch from {competitor.name}?
          </h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto" style={{ color: 'var(--color-text-muted)' }}>
            Join thousands who've already made the switch. Setup takes just 5 minutes.
          </p>
          <button 
            onClick={() => navigate('/estate/new')}
            className="bg-[#d4af37] text-black px-8 py-4 rounded text-lg font-bold hover:bg-yellow-500 transition-colors"
          >
            Start Your Free Trial
          </button>
        </div>
      </section>

      {/* Other Comparisons */}
      <section className="py-16 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-serif text-center mb-8">Other Comparisons</h2>
          <div className="flex flex-wrap justify-center gap-4">
            {competitors
              .filter(c => c.slug !== slug)
              .map(c => (
                <Link
                  key={c.slug}
                  to={`/${c.slug}`}
                  className="px-4 py-2 rounded hover:border-[#d4af37] hover:text-[#d4af37] transition-colors" style={{ border: '1px solid var(--color-border)' }}
                >
                  Heir vs {c.name}
                </Link>
              ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ComparisonPage;

