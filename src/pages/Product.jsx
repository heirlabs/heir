import React, { useState } from 'react';
import { 
  Shield, Zap, Globe, Lock, Clock, FileText, Users, ArrowRight, Check, 
  TrendingUp, Building, Brain, MessageCircle, Eye, Activity, CheckCircle,
  Briefcase, Scale, Heart, AlertTriangle, LineChart, Box,
  UserCheck, MessagesSquare, Puzzle, Code, Webhook, Package, Terminal,
  Award, Mic, Layers, Copy
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import LoginModal from '../components/LoginModal';

export default function Product() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const navigate = useNavigate();

  const products = [
    {
      id: 'smart-contracts',
      icon: <Lock size={40} />,
      title: 'Smart Contract Builder',
      subtitle: 'Trustless Inheritance on Blockchain',
      description: 'Deploy non-custodial inheritance smart contracts on EVM, Solana, or TON. Your assets stay in your control until the exact moment they need to transfer.',
      features: [
        '11 inheritance templates (Common Law, Islamic, Civil Law...)',
        'Multi-chain: Ethereum, Solana, TON',
        'Dead Man\'s Switch with Proof of Life',
        'Trail of Bits security validation',
        'Automated beneficiary distribution',
        'Multi-signature support'
      ],
      cta: 'Build Contract',
      route: '/estate/new',
      color: '#cfb53b',
      badge: 'Most Popular'
    },
    {
      id: 'legal-docs',
      icon: <FileText size={40} />,
      title: 'Legal Document Generator',
      subtitle: 'Court-Valid Estate Documents',
      description: 'Generate legally binding wills, trusts, power of attorney, and healthcare directives with AI assistance. E-signature ready via OpenSign.',
      features: [
        'Wills & Last Testaments',
        'Revocable & Irrevocable Trusts',
        'Power of Attorney (POA)',
        'Healthcare Directives',
        '190+ jurisdictions supported',
        'E-signature integration'
      ],
      cta: 'Create Document',
      route: '/legal-documents/new',
      color: '#22c55e',
      badge: null
    },
    {
      id: 'founder-advisory',
      icon: <TrendingUp size={40} />,
      title: 'Founder Tax Advisory',
      subtitle: 'Optimize Startup Equity',
      description: 'AI-powered tax planning for startup founders. Maximize QSBS benefits, navigate 83(b) elections, and implement trust strategies before your exit.',
      features: [
        'QSBS eligibility checker ($10M+ exclusion)',
        '83(b) election guidance & deadlines',
        'IGT/GRAT trust strategies',
        'Valuation timing windows',
        'Estimated tax savings calculator',
        'Implementation roadmap'
      ],
      cta: 'Start Planning',
      route: '/founder/builder',
      color: '#8b5cf6',
      badge: 'For Founders'
    }
  ];

  const capabilities = [
    {
      icon: <MessageCircle size={28} />,
      title: 'AI Interview System',
      description: 'Natural language conversations that guide you through complex estate planning decisions. No legal jargon required.'
    },
    {
      icon: <Globe size={28} />,
      title: 'Multi-Chain Support',
      description: 'Deploy on Ethereum, Solana, TON, and other major networks. Unified estate planning across all your digital assets.'
    },
    {
      icon: <Scale size={28} />,
      title: '190+ Jurisdictions',
      description: 'Templates compliant with Common Law, Civil Law, Islamic (Fara\'id), Jewish (Halacha), and customary inheritance systems.'
    },
    {
      icon: <Shield size={28} />,
      title: 'Trail of Bits Security',
      description: 'Every contract analyzed using industry-standard security patterns. Vulnerability scanning, entry point analysis, and recommendations.'
    },
    {
      icon: <Activity size={28} />,
      title: 'Dead Man\'s Switch',
      description: 'Configurable Proof of Life check-ins. If you stop responding, your assets automatically transfer to your heirs.'
    },
    {
      icon: <Eye size={28} />,
      title: 'Privacy Preserved',
      description: 'Beneficiary details encrypted. Only hashes stored on-chain until execution. Your family\'s information stays private.'
    }
  ];

  const interactiveTools = [
    {
      id: 'actuarial',
      icon: <LineChart size={32} />,
      title: 'Actuarial Analysis',
      description: 'AI-powered life expectancy and risk assessment. Optimize your check-in frequency and planning timeline.',
      route: '/actuarial',
      color: '#8b5cf6',
      badge: 'AI-Powered'
    },
    {
      id: 'elysium',
      icon: <Box size={32} />,
      title: 'Elysium Experience',
      description: 'Immersive 3D legacy planning environment. Visualize your estate and plan your digital afterlife.',
      route: '/elysium',
      color: '#f59e0b',
      badge: '3D Interactive'
    }
  ];

  const platformEcosystem = [
    {
      id: 'beneficiary-portal',
      icon: <UserCheck size={32} />,
      title: 'Beneficiary Portal',
      description: 'Dedicated dashboard for heirs to view pending inheritances, verify identity, and claim assets securely.',
      route: '/beneficiary/dashboard',
      color: '#06b6d4'
    },
    {
      id: 'community-hub',
      icon: <MessagesSquare size={32} />,
      title: 'Community Hub',
      description: 'Connect with other users, join forums, find verified advisors, and share experiences in estate planning.',
      route: '/community',
      color: '#ec4899'
    },
    {
      id: 'integrations',
      icon: <Puzzle size={32} />,
      title: 'Integrations Marketplace',
      description: 'Connect third-party services: exchanges, wallets, tax software, and more. Extend your estate with plugins.',
      route: '/integrations/marketplace',
      color: '#10b981'
    }
  ];

  const developerFeatures = [
    {
      icon: <Code size={24} />,
      title: 'RESTful API',
      description: 'Full access to contract generation, deployment, and monitoring via documented REST endpoints.'
    },
    {
      icon: <Webhook size={24} />,
      title: 'Webhooks',
      description: 'Real-time notifications for Proof of Life events, transfers, and contract state changes.'
    },
    {
      icon: <Package size={24} />,
      title: 'Multi-Chain SDK',
      description: 'TypeScript/JavaScript SDK with support for EVM chains, Solana, and TON networks.'
    }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'
    }}>
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />
      
      {/* Navigation */}
      <nav style={{
        padding: '1.5rem 2rem',
        backdropFilter: 'blur(10px)',
        background: 'rgba(0,0,0,0.5)',
        borderBottom: '1px solid var(--color-border)',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div 
            onClick={() => navigate('/')}
            style={{ 
              fontSize: '1.5rem', 
              fontWeight: 'bold', 
              color: '#cfb53b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <img src="/assets/logo-geometric.png" alt="Heir" style={{ height: '32px' }} />
            HEIR
          </div>
          <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
            <span 
              onClick={() => navigate('/product')}
              style={{ cursor: 'pointer', color: '#cfb53b', fontWeight: '500' }}
            >
              Product
            </span>
            <span 
              onClick={() => navigate('/pricing')}
              style={{ cursor: 'pointer', fontWeight: '500' }}
            >
              Pricing
            </span>
            <button
              onClick={() => setIsLoginModalOpen(true)}
              style={{
                padding: '0.6rem 1.5rem',
                background: '#cfb53b',
                color: '#000',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section style={{ padding: '5rem 2rem 4rem', textAlign: 'center' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          style={{ maxWidth: '900px', margin: '0 auto' }}
        >
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: 'rgba(139, 92, 246, 0.15)',
            borderRadius: '20px',
            marginBottom: '1.5rem',
            color: '#a78bfa',
            fontSize: '0.9rem',
            fontWeight: '600',
            border: '1px solid rgba(139, 92, 246, 0.3)'
          }}>
            <Brain size={16} />
            AI-Powered Estate Planning
          </div>
          
          <h1 style={{
            fontSize: 'clamp(2.5rem, 5vw, 4rem)',
            marginBottom: '1.5rem',
            lineHeight: 1.1,
            background: 'linear-gradient(135deg, #fff 0%, #cfb53b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Three Powerful Tools.<br />
            <span style={{ color: '#cfb53b', WebkitTextFillColor: '#cfb53b' }}>One Platform.</span>
          </h1>
          <p style={{ 
            fontSize: '1.25rem', 
            marginBottom: '1rem', 
            color: 'var(--color-text-muted)',
            maxWidth: '700px',
            margin: '0 auto 1rem'
          }}>
            Smart contracts, legal documents, and founder tax strategies - all powered by AI that replaces the need for multiple expensive professionals.
          </p>
          <p style={{ 
            fontSize: '1rem', 
            marginBottom: '2.5rem', 
            color: 'var(--color-text-muted)',
            maxWidth: '600px',
            margin: '0 auto 2.5rem'
          }}>
            Build your inheritance plan in 30 minutes, not 3 weeks.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => setIsLoginModalOpen(true)}
              style={{
                padding: '1rem 2rem',
                background: '#cfb53b',
                color: '#000',
                border: 'none',
                borderRadius: '12px',
                fontSize: '1.1rem',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              Start Free <ArrowRight size={20} />
            </button>
            <button
              onClick={() => navigate('/community/advisors/apply')}
              style={{
                padding: '1rem 2rem',
                background: 'transparent',
                color: '#cfb53b',
                border: '2px solid rgba(207, 181, 59, 0.5)',
                borderRadius: '12px',
                fontSize: '1.1rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <Briefcase size={18} /> For Professionals
            </button>
          </div>
        </motion.div>
      </section>

      {/* Products Showcase */}
      <section style={{ padding: '4rem 2rem', background: 'var(--color-surface)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Choose Your Tool</h2>
            <p style={{ color: 'var(--color-text-muted)', maxWidth: '600px', margin: '0 auto' }}>
              Each product works standalone or together as part of your comprehensive estate plan.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
            gap: '2rem'
          }}>
            {products.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.15 }}
                viewport={{ once: true }}
                style={{
                  background: 'var(--color-surface)',
                  borderRadius: '24px',
                  border: `1px solid var(--color-border)`,
                  padding: '2rem',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'transform 0.3s, border-color 0.3s',
                  cursor: 'pointer'
                }}
                whileHover={{ 
                  y: -8,
                  borderColor: `${product.color}40`
                }}
                onClick={() => navigate(product.route)}
              >
                {product.badge && (
                  <div style={{
                    position: 'absolute',
                    top: '1rem',
                    right: '1rem',
                    background: product.color,
                    color: '#000',
                    padding: '0.3rem 0.8rem',
                    borderRadius: '12px',
                    fontSize: '0.75rem',
                    fontWeight: 'bold'
                  }}>
                    {product.badge}
                  </div>
                )}

                <div style={{
                  width: '70px',
                  height: '70px',
                  borderRadius: '20px',
                  background: `${product.color}15`,
                  border: `1px solid ${product.color}30`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.5rem',
                  color: product.color
                }}>
                  {product.icon}
                </div>

                <h3 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{product.title}</h3>
                <p style={{ color: product.color, fontSize: '0.9rem', marginBottom: '1rem', fontWeight: '500' }}>
                  {product.subtitle}
                </p>
                <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
                  {product.description}
                </p>

                <div style={{ marginBottom: '1.5rem' }}>
                  {product.features.map((feature, fidx) => (
                    <div key={fidx} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.5rem',
                      fontSize: '0.9rem'
                    }}>
                      <CheckCircle size={14} color="#22c55e" />
                      <span style={{ opacity: 0.85 }}>{feature}</span>
                    </div>
                  ))}
                </div>

                <button
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    background: product.color,
                    color: '#000',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    fontSize: '1rem'
                  }}
                >
                  {product.cta} <ArrowRight size={18} />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Tools Section */}
      <section style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span style={{ 
              color: '#22c55e', 
              textTransform: 'uppercase', 
              letterSpacing: '2px', 
              fontWeight: 'bold',
              fontSize: '0.85rem'
            }}>
              Interactive Tools
            </span>
            <h2 style={{ fontSize: '2.5rem', marginTop: '1rem' }}>
              Free Tools to Get Started
            </h2>
            <p style={{ color: 'var(--color-text-muted)', maxWidth: '600px', margin: '1rem auto 0' }}>
              Explore your options with our free calculators and planning tools before committing.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.5rem'
          }}>
            {interactiveTools.map((tool, idx) => (
              <motion.div
                key={tool.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
                onClick={() => navigate(tool.route)}
                style={{
                  padding: '2rem',
                  background: 'var(--color-surface)',
                  borderRadius: '20px',
                  border: '1px solid var(--color-border)',
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'transform 0.2s, border-color 0.3s'
                }}
                whileHover={{ 
                  y: -4,
                  borderColor: `${tool.color}40`
                }}
              >
                {tool.badge && (
                  <div style={{
                    position: 'absolute',
                    top: '1rem',
                    right: '1rem',
                    background: `${tool.color}20`,
                    color: tool.color,
                    padding: '0.25rem 0.6rem',
                    borderRadius: '8px',
                    fontSize: '0.7rem',
                    fontWeight: 'bold',
                    border: `1px solid ${tool.color}30`
                  }}>
                    {tool.badge}
                  </div>
                )}
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '16px',
                  background: `${tool.color}15`,
                  border: `1px solid ${tool.color}30`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.25rem',
                  color: tool.color
                }}>
                  {tool.icon}
                </div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{tool.title}</h3>
                <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.6, fontSize: '0.95rem' }}>
                  {tool.description}
                </p>
                <div style={{
                  marginTop: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: tool.color,
                  fontWeight: '600',
                  fontSize: '0.9rem'
                }}>
                  Try Now <ArrowRight size={16} />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Capabilities */}
      <section style={{ padding: '5rem 2rem', background: 'var(--color-surface)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span style={{ 
              color: '#cfb53b', 
              textTransform: 'uppercase', 
              letterSpacing: '2px', 
              fontWeight: 'bold',
              fontSize: '0.85rem'
            }}>
              Platform Capabilities
            </span>
            <h2 style={{ fontSize: '2.5rem', marginTop: '1rem' }}>
              Enterprise-Grade Infrastructure
            </h2>
            <p style={{ color: 'var(--color-text-muted)', maxWidth: '600px', margin: '1rem auto 0' }}>
              Built on battle-tested technology trusted by professionals worldwide.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
            gap: '1.5rem'
          }}>
            {capabilities.map((cap, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
                style={{
                  padding: '2rem',
                  background: 'var(--color-surface)',
                  borderRadius: '20px',
                  border: '1px solid var(--color-border)',
                  transition: 'transform 0.2s'
                }}
                whileHover={{ transform: 'translateY(-4px)' }}
              >
                <div style={{ color: '#cfb53b', marginBottom: '1rem' }}>
                  {cap.icon}
                </div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>{cap.title}</h3>
                <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.6 }}>{cap.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Ecosystem Section */}
      <section style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span style={{ 
              color: '#ec4899', 
              textTransform: 'uppercase', 
              letterSpacing: '2px', 
              fontWeight: 'bold',
              fontSize: '0.85rem'
            }}>
              Platform Ecosystem
            </span>
            <h2 style={{ fontSize: '2.5rem', marginTop: '1rem' }}>
              A Complete Estate Platform
            </h2>
            <p style={{ color: 'var(--color-text-muted)', maxWidth: '600px', margin: '1rem auto 0' }}>
              Beyond contracts - connect with beneficiaries, advisors, and third-party services.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.5rem'
          }}>
            {platformEcosystem.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
                onClick={() => navigate(item.route)}
                style={{
                  padding: '2rem',
                  background: 'var(--color-surface)',
                  borderRadius: '20px',
                  border: '1px solid var(--color-border)',
                  cursor: 'pointer',
                  transition: 'transform 0.2s, border-color 0.3s'
                }}
                whileHover={{ 
                  y: -4,
                  borderColor: `${item.color}40`
                }}
              >
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '16px',
                  background: `${item.color}15`,
                  border: `1px solid ${item.color}30`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.25rem',
                  color: item.color
                }}>
                  {item.icon}
                </div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{item.title}</h3>
                <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.6, fontSize: '0.95rem' }}>
                  {item.description}
                </p>
                <div style={{
                  marginTop: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: item.color,
                  fontWeight: '600',
                  fontSize: '0.9rem'
                }}>
                  Explore <ArrowRight size={16} />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* For Professionals Section */}
      <section style={{ padding: '5rem 2rem', background: 'var(--color-surface)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span style={{ 
              color: '#cfb53b', 
              textTransform: 'uppercase', 
              letterSpacing: '2px', 
              fontWeight: 'bold',
              fontSize: '0.85rem'
            }}>
              For Professionals
            </span>
            <h2 style={{ fontSize: '2.5rem', marginTop: '1rem' }}>
              Build Your Business on HEIR
            </h2>
            <p style={{ color: 'var(--color-text-muted)', maxWidth: '700px', margin: '1rem auto 0' }}>
              AI is collapsing the need for multiple professionals. Whether you're an attorney, CPA, or entrepreneur - 
              our platform lets you service clients at scale.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '1.5rem',
            marginBottom: '3rem'
          }}>
            {/* VIP Certification Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0 }}
              viewport={{ once: true }}
              style={{
                padding: '2rem',
                background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, rgba(207, 181, 59, 0.03) 100%)',
                borderRadius: '20px',
                border: '1px solid rgba(207, 181, 59, 0.2)'
              }}
            >
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: 'rgba(207, 181, 59, 0.15)',
                border: '1px solid rgba(207, 181, 59, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
                color: '#cfb53b'
              }}>
                <Award size={28} />
              </div>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: '#cfb53b' }}>VIP Certification</h3>
              <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.6, fontSize: '0.95rem', marginBottom: '1rem' }}>
                Complete our training program and earn Verified Inheritance Professional certification. 
                Unlock 50-75% revenue share and premium client referrals.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <BenefitItem text="Online certification program" />
                <BenefitItem text="Verified badge on profile" />
                <BenefitItem text="Priority client matching" />
              </div>
            </motion.div>

            {/* AI Copilot Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              viewport={{ once: true }}
              style={{
                padding: '2rem',
                background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(139, 92, 246, 0.03) 100%)',
                borderRadius: '20px',
                border: '1px solid rgba(139, 92, 246, 0.2)'
              }}
            >
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: 'rgba(139, 92, 246, 0.15)',
                border: '1px solid rgba(139, 92, 246, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
                color: '#8b5cf6'
              }}>
                <Mic size={28} />
              </div>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: '#8b5cf6' }}>AI Copilot</h3>
              <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.6, fontSize: '0.95rem', marginBottom: '1rem' }}>
                Voice-enabled AI assistant for document drafting, client consultations, and compliance checks. 
                Speak naturally and let AI handle the paperwork.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <BenefitItem text="Voice input & dictation" />
                <BenefitItem text="Smart document drafting" />
                <BenefitItem text="Real-time compliance guidance" />
              </div>
            </motion.div>

            {/* White-Label Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              viewport={{ once: true }}
              style={{
                padding: '2rem',
                background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(34, 197, 94, 0.03) 100%)',
                borderRadius: '20px',
                border: '1px solid rgba(34, 197, 94, 0.2)'
              }}
            >
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: 'rgba(34, 197, 94, 0.15)',
                border: '1px solid rgba(34, 197, 94, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
                color: '#22c55e'
              }}>
                <Layers size={28} />
              </div>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: '#22c55e' }}>White-Label Platform</h3>
              <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.6, fontSize: '0.95rem', marginBottom: '1rem' }}>
                Launch your own branded inheritance platform. Custom domain, your logo, your pricing. 
                Full HEIR infrastructure, your brand.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <BenefitItem text="Custom branding & domain" />
                <BenefitItem text="Set your own pricing" />
                <BenefitItem text="Dedicated support channel" />
              </div>
            </motion.div>
          </div>

          {/* Stats and CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            style={{
              background: 'var(--color-surface)',
              borderRadius: '20px',
              padding: '2rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '2rem'
            }}
          >
            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
              <StatBox label="Revenue Share" value="50-75%" color="#cfb53b" />
              <StatBox label="Jurisdictions" value="190+" color="#22c55e" />
              <StatBox label="Time Saved" value="10x" color="#8b5cf6" />
              <StatBox label="Cost Reduction" value="50%" color="#f59e0b" />
            </div>
            <button
              onClick={() => navigate('/community/advisors/apply')}
              style={{
                padding: '1rem 2rem',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: 'bold',
                background: '#cfb53b',
                color: 'black',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                whiteSpace: 'nowrap'
              }}
            >
              Apply for VIP Program <ArrowRight size={18} />
            </button>
          </motion.div>
        </div>
      </section>

      {/* For Developers Section */}
      <section style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span style={{ 
              color: '#06b6d4', 
              textTransform: 'uppercase', 
              letterSpacing: '2px', 
              fontWeight: 'bold',
              fontSize: '0.85rem'
            }}>
              For Developers
            </span>
            <h2 style={{ fontSize: '2.5rem', marginTop: '1rem' }}>
              Build on HEIR
            </h2>
            <p style={{ color: 'var(--color-text-muted)', maxWidth: '600px', margin: '1rem auto 0' }}>
              Integrate inheritance functionality into your applications with our developer-friendly APIs and SDKs.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
            gap: '2rem',
            alignItems: 'start'
          }}>
            {/* API Features */}
            <div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {developerFeatures.map((feature, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    viewport={{ once: true }}
                    style={{
                      display: 'flex',
                      gap: '1rem',
                      padding: '1.5rem',
                      background: 'var(--color-surface)',
                      borderRadius: '16px',
                      border: '1px solid var(--color-border)'
                    }}
                  >
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '12px',
                      background: 'rgba(6, 182, 212, 0.15)',
                      border: '1px solid rgba(6, 182, 212, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#06b6d4',
                      flexShrink: 0
                    }}>
                      {feature.icon}
                    </div>
                    <div>
                      <h4 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>{feature.title}</h4>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                        {feature.description}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <button
                onClick={() => navigate('/developers')}
                style={{
                  marginTop: '2rem',
                  padding: '1rem 2rem',
                  background: '#06b6d4',
                  color: '#000',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Terminal size={18} /> View Developer Docs
              </button>
            </div>

            {/* Code Example */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              style={{
                background: 'rgba(0,0,0,0.5)',
                borderRadius: '16px',
                border: '1px solid rgba(6, 182, 212, 0.2)',
                overflow: 'hidden'
              }}
            >
              <div style={{
                padding: '0.75rem 1rem',
                background: 'rgba(6, 182, 212, 0.1)',
                borderBottom: '1px solid rgba(6, 182, 212, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <span style={{ 
                  color: '#06b6d4', 
                  fontSize: '0.85rem', 
                  fontWeight: '600',
                  fontFamily: 'monospace'
                }}>
                  Generate Inheritance Contract
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`const heir = require('@heir/sdk');

// Initialize client
const client = new heir.Client({
  apiKey: process.env.HEIR_API_KEY
});

// Generate a new inheritance contract
const contract = await client.contracts.create({
  chain: 'ethereum',
  template: 'common_law',
  beneficiaries: [
    { address: '0x...', share: 50 },
    { address: '0x...', share: 50 }
  ],
  proofOfLife: {
    interval: '30d',
    gracePeriod: '7d'
  }
});

console.log('Contract deployed:', contract.address);`);
                  }}
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(6, 182, 212, 0.3)',
                    borderRadius: '6px',
                    padding: '0.25rem 0.5rem',
                    color: '#06b6d4',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.75rem'
                  }}
                >
                  <Copy size={12} /> Copy
                </button>
              </div>
              <pre style={{
                padding: '1.5rem',
                margin: 0,
                fontSize: '0.85rem',
                lineHeight: 1.6,
                color: 'var(--color-text-muted)',
                fontFamily: 'Monaco, Menlo, monospace',
                overflow: 'auto'
              }}>
                <code>{`const heir = require('@heir/sdk');

// Initialize client
const client = new heir.Client({
  apiKey: process.env.HEIR_API_KEY
});

// Generate a new inheritance contract
const contract = await client.contracts.create({
  chain: 'ethereum',
  template: 'common_law',
  beneficiaries: [
    { address: '0x...', share: 50 },
    { address: '0x...', share: 50 }
  ],
  proofOfLife: {
    interval: '30d',
    gracePeriod: '7d'
  }
});

console.log('Contract deployed:', contract.address);`}</code>
              </pre>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section style={{
        padding: '5rem 2rem',
        textAlign: 'center',
        background: 'linear-gradient(180deg, transparent 0%, rgba(207, 181, 59, 0.05) 100%)'
      }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ maxWidth: '700px', margin: '0 auto' }}
        >
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
            Ready to Secure Your Legacy?
          </h2>
          <p style={{
            fontSize: '1.1rem',
            marginBottom: '2rem',
            color: 'var(--color-text-muted)'
          }}>
            Start with any product - they all work together seamlessly.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => setIsLoginModalOpen(true)}
              style={{
                padding: '1.2rem 2.5rem',
                background: '#cfb53b',
                color: '#000',
                border: 'none',
                borderRadius: '50px',
                fontSize: '1.1rem',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 10px 40px rgba(207, 181, 59, 0.2)'
              }}
            >
              Start Free <ArrowRight size={22} />
            </button>
          </div>
          <p style={{ marginTop: '1rem', opacity: 0.5, fontSize: '0.9rem' }}>
            No credit card required. Drafts are always free.
          </p>
        </motion.div>
      </section>

      {/* Footer */}
      <footer style={{
        padding: '2rem',
        borderTop: '1px solid var(--color-border)',
        textAlign: 'center',
        color: 'var(--color-text-muted)'
      }}>
        <p>&copy; 2026 HEIR Platform. All rights reserved.</p>
      </footer>
    </div>
  );
}

function BenefitItem({ text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <CheckCircle size={16} color="#22c55e" />
      <span style={{ fontSize: '0.95rem' }}>{text}</span>
    </div>
  );
}

function StatBox({ label, value, color }) {
  return (
    <div style={{
      background: 'var(--color-surface)',
      borderRadius: '16px',
      padding: '1.25rem',
      textAlign: 'center'
    }}>
      <div style={{ fontSize: '1.75rem', fontWeight: '800', color, marginBottom: '0.25rem' }}>
        {value}
      </div>
      <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>{label}</div>
    </div>
  );
}
