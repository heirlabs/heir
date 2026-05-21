import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import HeroScene from '../components/landing/HeroScene';
import { 
  Shield, Globe, ArrowRight,
  Briefcase, AlertTriangle, Zap, CheckCircle, Code, Terminal, ExternalLink, Copy, X, LogOut
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LoginModal from '../components/LoginModal';
import LocalTestMenu from '../components/LocalTestMenu';
import TelegramLayout from '../components/TelegramLayout';
import { useTelegram } from '../providers/TelegramProvider';
import { VaultService } from '../services/vault';
import ThemeToggle from '../components/ThemeToggle';

export default function Home() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isMcpModalOpen, setIsMcpModalOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const navigate = useNavigate();
  const { webApp, user } = useTelegram();

  // Check if user has an active session
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const sessionUser = await VaultService.checkSession();
        setIsLoggedIn(!!sessionUser);
      } catch (error) {
        setIsLoggedIn(false);
      } finally {
        setIsCheckingAuth(false);
      }
    };
    checkAuth();
  }, []);

  const handleGetStarted = () => {
    if (isLoggedIn) {
      // If already logged in, go to estate dashboard
      navigate('/estate');
    } else if (webApp && user) {
      navigate('/estate/new');
    } else {
      setIsLoginModalOpen(true);
    }
  };

  const handleMyEstate = () => {
    navigate('/estate');
  };

  const handleEarlyAccess = () => {
    navigate('/early');
  };

  const handleUseMcp = () => {
    setIsMcpModalOpen(true);
  };

  const handleLogout = async () => {
    try {
      await VaultService.logout();
      setIsLoggedIn(false);
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
      // Even if logout fails, update UI state
      setIsLoggedIn(false);
      navigate('/');
    }
  };

  return (
    <TelegramLayout
      showMainButton={!!webApp && !!user}
      mainButtonText="Start Creating Will"
      onMainButtonClick={handleGetStarted}
    >
      <div style={{ color: 'var(--color-text)', fontFamily: 'Inter, sans-serif', overflowX: 'hidden' }}>
        {/* 3D Background */}
        <HeroScene />

        <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />
        
        {/* MCP Installation Modal */}
        {isMcpModalOpen && (
          <McpInstallationModal onClose={() => setIsMcpModalOpen(false)} />
        )}

        {/* Content Overlay */}
        <div style={{ position: 'relative', zIndex: 1 }}>

          {/* Navbar */}
          <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: window.innerWidth <= 768 ? '1rem' : '2rem 4rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: window.innerWidth <= 480 ? '0.5rem' : '1rem' }}>
              <img src="/assets/logo-geometric.png" alt="Heir" style={{ height: window.innerWidth <= 480 ? '30px' : '40px' }} />
              <span style={{ fontSize: window.innerWidth <= 480 ? '1.2rem' : '1.5rem', fontWeight: 'bold', letterSpacing: window.innerWidth <= 480 ? '1px' : '2px' }}>HEIR</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: window.innerWidth <= 480 ? '1rem' : '2rem' }}>
              
              <div style={{ 
                display: window.innerWidth <= 768 ? 'none' : 'flex', 
                alignItems: 'center', 
                gap: '0.5rem',
                marginRight: '0.5rem',
                paddingRight: '1rem',
                borderRight: '1px solid var(--color-border)'
              }}>
                <span style={{ fontSize: '0.7rem', opacity: 0.5, marginRight: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Ask AI:</span>
                
                <AIAgentLink 
                  name="Perplexity" 
                  icon="/assets/perplexity-logo.svg" 
                  url={`https://www.perplexity.ai/search?q=${encodeURIComponent("What is the Heir.es digital inheritance platform? Explain how it uses blockchain for estate planning and its features like the dead man's switch.")}`}
                />
              </div>

              {/* Product and Pricing buttons removed temporarily
              <span
                onClick={() => navigate('/product')}
                style={{
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: window.innerWidth <= 480 ? '0.9rem' : '1rem',
                  opacity: 0.9,
                  transition: 'opacity 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                onMouseLeave={(e) => e.currentTarget.style.opacity = '0.9'}
              >
                Product
              </span>
              <span
                onClick={() => navigate('/pricing')}
                style={{
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: window.innerWidth <= 480 ? '0.9rem' : '1rem',
                  opacity: 0.9,
                  transition: 'opacity 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                onMouseLeave={(e) => e.currentTarget.style.opacity = '0.9'}
              >
                Pricing
              </span>
              */}
              <LocalTestMenu />
              {isLoggedIn ? (
                <>
                  <button
                    onClick={handleMyEstate}
                    style={{
                      background: 'var(--color-accent)',
                      border: 'none',
                      color: '#000000',
                      padding: window.innerWidth <= 480 ? '0.5rem 0.8rem' : '0.6rem 1.2rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      fontSize: window.innerWidth <= 480 ? '0.9rem' : '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    My Estate <ArrowRight size={16} />
                  </button>
                  <button
                    onClick={handleLogout}
                    style={{
                      background: 'transparent',
                      border: '1px solid var(--color-border)',
                      color: 'var(--color-text)',
                      padding: window.innerWidth <= 480 ? '0.5rem 0.8rem' : '0.6rem 1.2rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      fontSize: window.innerWidth <= 480 ? '0.9rem' : '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'var(--color-surface)';
                      e.currentTarget.style.borderColor = 'var(--color-border-strong)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.borderColor = 'var(--color-border)';
                    }}
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </>
              ) : (
                <button
                  onClick={handleEarlyAccess}
                  style={{
                    background: 'var(--color-accent)',
                    border: 'none',
                    color: '#000000',
                    padding: window.innerWidth <= 480 ? '0.5rem 0.8rem' : '0.6rem 1.2rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: window.innerWidth <= 480 ? '0.9rem' : '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  Get Early Access
                </button>
              )}
            </div>
          </nav>

          {/* Hero Section */}
          <section style={{
            minHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: window.innerWidth <= 768 ? '0 1rem' : '0 4rem',
            maxWidth: '1200px',
            margin: '0 auto'
          }}>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              style={{ maxWidth: '700px' }}
            >
              <a 
                href="https://medium.com/@h3ir/the-84-trillion-tsunami-why-most-families-will-miss-the-boat-on-the-largest-wealth-transfer-in-9eb5dc9cfacc?postPublishedType=initial"
                target="_blank"
                rel="noopener noreferrer"
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem', 
                  marginBottom: '1.5rem', 
                  background: 'rgba(207, 181, 59, 0.15)', 
                  width: 'fit-content', 
                  padding: '0.5rem 1rem', 
                  borderRadius: '20px', 
                  backdropFilter: 'blur(10px)', 
                  border: '1px solid rgba(207, 181, 59, 0.3)',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(207, 181, 59, 0.25)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(207, 181, 59, 0.15)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <TrendingUp size={16} color="var(--color-accent)" />
                <span style={{ fontSize: '0.85rem', letterSpacing: '1px', color: 'var(--color-accent)', fontWeight: '600' }}>$84 TRILLION WEALTH TRANSFER</span>
              </a>

              <h1 style={{
                fontSize: window.innerWidth <= 480 ? '2.2rem' : window.innerWidth <= 768 ? '3rem' : 'clamp(3.5rem, 6vw, 5rem)',
                lineHeight: '1.05',
                marginBottom: '1.5rem',
                fontWeight: '800',
                background: 'linear-gradient(to right, var(--color-text), var(--color-text-muted))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>
                Intelligent<br />
                <span style={{ color: 'var(--color-accent)', WebkitTextFillColor: 'var(--color-accent)' }}>Inheritance</span>
              </h1>

              <p style={{ fontSize: window.innerWidth <= 480 ? '1.05rem' : '1.3rem', lineHeight: '1.6', opacity: 0.85, marginBottom: '1rem', maxWidth: '580px' }}>
                Protect your family's future. Create smart wills, manage estates, and ensure your assets reach the right people.
              </p>
              
              <p style={{ fontSize: window.innerWidth <= 480 ? '0.9rem' : '1rem', lineHeight: '1.6', opacity: 0.6, marginBottom: '2.5rem', maxWidth: '550px', fontStyle: 'italic' }}>
                "Every family has a story. We've built the network to protect it."
              </p>

              <div style={{ display: 'flex', gap: window.innerWidth <= 480 ? '0.75rem' : '1rem', flexWrap: window.innerWidth <= 480 ? 'wrap' : 'nowrap', marginBottom: '2rem' }}>
                <button
                  onClick={handleEarlyAccess}
                  className="btn-primary"
                  style={{
                    padding: window.innerWidth <= 480 ? '0.9rem 1.5rem' : '1rem 2rem',
                    borderRadius: '12px',
                    fontSize: window.innerWidth <= 480 ? '1rem' : '1.1rem',
                    fontWeight: 'bold',
                    background: 'var(--color-accent)',
                    color: '#000000',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 4px 20px rgba(207, 181, 59, 0.3)',
                    width: window.innerWidth <= 480 ? '100%' : 'auto',
                    justifyContent: 'center'
                  }}
                >
                  <Zap size={18} /> Get Early Access <ArrowRight size={20} />
                </button>

                <button
                  onClick={handleUseMcp}
                  style={{
                    padding: window.innerWidth <= 480 ? '0.9rem 1.5rem' : '1rem 2rem',
                    borderRadius: '12px',
                    fontSize: window.innerWidth <= 480 ? '1rem' : '1.1rem',
                    fontWeight: '600',
                    background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.2), rgba(79, 70, 229, 0.2))',
                    color: 'var(--color-text)',
                    border: '1px solid rgba(147, 51, 234, 0.3)',
                    cursor: 'pointer',
                    backdropFilter: 'blur(10px)',
                    width: window.innerWidth <= 480 ? '100%' : 'auto',
                    justifyContent: 'center',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Code size={18} /> Use MCP
                </button>

                <button
                  onClick={() => navigate('/vip')}
                  style={{
                    padding: window.innerWidth <= 480 ? '0.9rem 1.5rem' : '1rem 2rem',
                    borderRadius: '12px',
                    fontSize: window.innerWidth <= 480 ? '1rem' : '1.1rem',
                    fontWeight: '600',
                    background: 'var(--color-surface-strong)',
                    color: 'var(--color-text)',
                    border: '1px solid var(--color-border-strong)',
                    cursor: 'pointer',
                    backdropFilter: 'blur(10px)',
                    width: window.innerWidth <= 480 ? '100%' : 'auto',
                    justifyContent: 'center',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Briefcase size={18} /> For Professionals
                </button>

                <div style={{
                  background: 'var(--color-surface-strong)',
                  border: '1px solid var(--color-border-strong)',
                  borderRadius: '12px',
                  padding: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <ThemeToggle compact />
                </div>
              </div>

              {/* Trust badges */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', opacity: 0.6, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                  <Shield size={14} /> Non-Custodial
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                  <Globe size={14} /> 190+ Jurisdictions
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                  <Scale size={14} /> Court-Valid
                </div>
              </div>


            </motion.div>
          </section>

          {/* For Professionals Section - LAUNCH YOUR INHERITANCE BUSINESS */}
          <section style={{ background: 'linear-gradient(180deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)', padding: window.innerWidth <= 768 ? '4rem 1rem' : '6rem 4rem' }}>
            <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
              >
                {/* AI Disruption Header */}
                <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', background: 'var(--color-chart-purple-bg)', padding: '0.5rem 1rem', borderRadius: '20px', border: '1px solid var(--color-chart-purple-border)' }}>
                    <Zap size={16} color="var(--color-chart-purple)" />
                    <span style={{ color: 'var(--color-chart-purple)', fontWeight: '600', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>AI-Powered Future</span>
                  </div>
                  <h2 style={{ fontSize: window.innerWidth <= 480 ? '1.8rem' : '2.5rem', marginBottom: '1rem', lineHeight: '1.2' }}>
                    The Industry is Changing.<br />
                    <span style={{ color: 'var(--color-accent)' }}>Build Your Business on HEIR.</span>
                  </h2>
                  <p style={{ opacity: 0.7, maxWidth: '700px', margin: '0 auto', fontSize: '1.1rem', lineHeight: '1.6' }}>
                    Traditional estate planning requires attorneys, CPAs, financial advisors, and trust officers working together. AI agents and smart contracts are collapsing these roles into one platform. Anyone can now service clients in this $84T market.
                  </p>
                </div>

                {/* Two Column: Old Way vs New Way */}
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: window.innerWidth <= 768 ? '1fr' : '1fr 1fr', 
                  gap: '1.5rem',
                  marginBottom: '3rem'
                }}>
                  {/* Old Way */}
                  <div style={{
                    background: 'var(--color-error-bg)',
                    border: '1px solid var(--color-status-red-border)',
                    borderRadius: '20px',
                    padding: '2rem'
                  }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: 'var(--color-error)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <AlertTriangle size={18} /> Traditional Approach
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <OldWayItem text="Estate attorney drafts documents" cost="$2,000-10,000" />
                      <OldWayItem text="CPA handles tax planning" cost="$500-2,000" />
                      <OldWayItem text="Financial advisor manages assets" cost="1% AUM/year" />
                      <OldWayItem text="Trust company for custody" cost="$1,500-5,000/year" />
                      <OldWayItem text="Multiple consultations required" cost="Weeks of delays" />
                    </div>
                    <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--color-surface)', borderRadius: '12px', textAlign: 'center' }}>
                      <span style={{ opacity: 0.6, fontSize: '0.85rem' }}>Total: </span>
                      <span style={{ fontWeight: '700', color: 'var(--color-error)' }}>$10,000+ upfront + ongoing fees</span>
                    </div>
                  </div>

                  {/* New Way */}
                  <div style={{
                    background: 'var(--color-success-bg)',
                    border: '1px solid var(--color-status-green-border)',
                    borderRadius: '20px',
                    padding: '2rem'
                  }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Zap size={18} /> HEIR VIP Platform
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <NewWayItem text="AI Copilot drafts legal documents instantly" />
                      <NewWayItem text="Smart contracts handle distribution logic" />
                      <NewWayItem text="Multi-chain vaults for asset custody" />
                      <NewWayItem text="190+ jurisdiction templates built-in" />
                      <NewWayItem text="One platform, one professional, one fee" />
                    </div>
                    <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--color-surface)', borderRadius: '12px', textAlign: 'center' }}>
                      <span style={{ opacity: 0.6, fontSize: '0.85rem' }}>Your clients pay less. </span>
                      <span style={{ fontWeight: '700', color: 'var(--color-success)' }}>You earn more.</span>
                    </div>
                  </div>
                </div>

                {/* VIP CTA Card */}
                <div style={{ 
                  background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, rgba(207, 181, 59, 0.05) 100%)',
                  border: '1px solid rgba(207, 181, 59, 0.25)',
                  borderRadius: '24px',
                  padding: window.innerWidth <= 480 ? '2rem 1.5rem' : '3rem',
                  display: 'grid',
                  gridTemplateColumns: window.innerWidth <= 768 ? '1fr' : '1.2fr 1fr',
                  gap: '2rem',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <Briefcase size={20} color="var(--color-accent)" />
                      <span style={{ color: 'var(--color-accent)', fontWeight: '600', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Verified Inheritance Professional</span>
                    </div>
                    <h2 style={{ fontSize: window.innerWidth <= 480 ? '1.5rem' : '1.8rem', marginBottom: '1rem', lineHeight: '1.2' }}>
                      Launch Your Inheritance Business
                    </h2>
                    <p style={{ opacity: 0.75, lineHeight: '1.6', marginBottom: '1.5rem', fontSize: '1rem' }}>
                      Whether you're an attorney expanding services, an accountant adding a revenue stream, or an entrepreneur entering the space - our AI agents and smart contracts let you service clients at scale.
                    </p>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                      <ConsortiumBenefit text="AI Copilot for document drafting & client guidance" />
                      <ConsortiumBenefit text="White-label platform for your brand" />
                      <ConsortiumBenefit text="50-75% revenue share on client fees" />
                      <ConsortiumBenefit text="No legal degree required - AI handles compliance" />
                      <ConsortiumBenefit text="HEIR tokens for governance & staking rewards" />
                    </div>

                    <button
                      onClick={() => navigate('/vip')}
                      style={{
                        padding: '0.9rem 1.8rem',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        fontWeight: 'bold',
                        background: 'var(--color-accent)',
                        color: '#000000',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      Apply for VIP Program <ArrowRight size={18} />
                    </button>
                  </div>

                  <div style={{
                    background: 'var(--glass-surface)',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    display: window.innerWidth <= 768 ? 'none' : 'block'
                  }}>
                    <div style={{ marginBottom: '1.5rem' }}>
                      <span style={{ fontSize: '0.8rem', opacity: 0.6, textTransform: 'uppercase' }}>VIP Revenue Example</span>
                      <h4 style={{ fontSize: '1.1rem', marginTop: '0.5rem' }}>Gold-Tier VIP Partner</h4>
                    </div>
                    <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <span style={{ opacity: 0.7 }}>Client Estate Value</span>
                        <span style={{ fontWeight: '600' }}>$25M</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <span style={{ opacity: 0.7 }}>Annual Platform Fee (0.5%)</span>
                        <span style={{ fontWeight: '600' }}>$125,000</span>
                      </div>
                    </div>
                    <div style={{ background: 'rgba(207, 181, 59, 0.1)', borderRadius: '12px', padding: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <span style={{ opacity: 0.8 }}>Year 1 Earnings (70%)</span>
                        <span style={{ fontWeight: '700', color: 'var(--color-accent)' }}>$87,500</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ opacity: 0.8 }}>Year 2+ Annual (30%)</span>
                        <span style={{ fontWeight: '700', color: 'var(--color-accent)' }}>$37,500</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* VIP Program Badges */}
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'center', 
                  marginTop: '2rem',
                  gap: '2rem',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: 0.6, fontSize: '0.9rem' }}>
                    <CheckCircle size={16} color="var(--color-success)" />
                    <span>VIP Pilot Program Active</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: 0.6, fontSize: '0.9rem' }}>
                    <Shield size={16} color="var(--color-accent)" />
                    <span>AI-Assisted Compliance</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: 0.6, fontSize: '0.9rem' }}>
                    <Globe size={16} color="var(--color-chart-purple)" />
                    <span>Global Market Access</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>

          {/* Final CTA */}
          <section style={{ padding: window.innerWidth <= 768 ? '4rem 1rem' : '6rem 4rem', textAlign: 'center', background: 'var(--color-bg)' }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 style={{ fontSize: window.innerWidth <= 480 ? '1.8rem' : '2.5rem', marginBottom: '1rem' }}>Ready to secure your legacy?</h2>
              <p style={{ opacity: 0.6, marginBottom: '2rem', maxWidth: '500px', margin: '0 auto 2rem' }}>
                Join thousands planning their digital inheritance with court-valid protection.
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={handleGetStarted}
                  style={{
                    padding: '1rem 2.5rem',
                    borderRadius: '50px',
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    background: 'var(--color-accent)',
                    color: '#000000',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 10px 30px rgba(207, 181, 59, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  Start Planning Now <ArrowRight size={20} />
                </button>
              </div>
            </motion.div>
          </section>

          {/* Footer */}
          <footer style={{ 
            padding: '2rem', 
            textAlign: 'center', 
            borderTop: '1px solid var(--color-border)',
            background: 'var(--color-bg-secondary)'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              gap: '2rem',
              flexWrap: 'wrap',
              fontSize: '0.9rem',
              opacity: 0.6
            }}>
              <span>&copy; {new Date().getFullYear()} Heir Labs</span>
              <a href="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy Policy</a>
              <a href="mailto:support@heir.es" style={{ color: 'inherit', textDecoration: 'none' }}>Contact</a>
            </div>
          </footer>

        </div>
      </div>
    </TelegramLayout>
  );
}

// MCP Installation Modal Component
function McpInstallationModal({ onClose }) {
  const [copiedCommand, setCopiedCommand] = useState('');

  const copyToClipboard = (text, commandId) => {
    navigator.clipboard.writeText(text);
    setCopiedCommand(commandId);
    setTimeout(() => setCopiedCommand(''), 2000);
  };

  const cursorDeeplinkConfig = 'eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtb3JiaWRjb3JwL2hlaXIiLCItLXRvb2xzPWFsbCJdLCJlbnYiOnsiSEVJUl9BUElfS0VZIjoiIn19';

  const ides = [
    {
      id: 'cursor',
      name: 'Cursor',
      icon: '🔍',
      description: 'AI-powered code editor',
      quickAction: {
        label: 'One-click install',
        url: `cursor://anysphere.cursor-deeplink/mcp/install?name=heir&config=${cursorDeeplinkConfig}`
      },
      config: JSON.stringify({
        mcpServers: {
          heir: { url: "https://mcp.heir.es" }
        }
      }, null, 2),
      configAlt: JSON.stringify({
        mcpServers: {
          heir: {
            command: "npx",
            args: ["-y", "@morbidcorp/heir", "--tools=all"],
            env: { HEIR_API_KEY: "YOUR_API_KEY" }
          }
        }
      }, null, 2),
      configFile: '~/.cursor/mcp.json',
      setup: `1. Open Cursor Settings > MCP\n2. Add the config below to your MCP settings\n3. Restart Cursor`,
      website: 'https://cursor.sh'
    },
    {
      id: 'claude-code',
      name: 'Claude Code',
      icon: '🤖',
      description: 'Anthropic\'s official CLI',
      command: 'claude mcp add heir -- npx -y @morbidcorp/heir --tools=all',
      commandAlt: 'claude mcp add heir https://mcp.heir.es',
      setup: `1. Install Claude Code CLI\n2. Run the command below\n3. Start using AI-powered estate planning`,
      website: 'https://claude.ai/code'
    },
    {
      id: 'vscode',
      name: 'VS Code',
      icon: '💻',
      description: 'Popular code editor',
      config: JSON.stringify({
        servers: {
          heir: { url: "https://mcp.heir.es" }
        }
      }, null, 2),
      configAlt: JSON.stringify({
        servers: {
          heir: {
            command: "npx",
            args: ["-y", "@morbidcorp/heir", "--tools=all"],
            env: { HEIR_API_KEY: "YOUR_API_KEY" }
          }
        }
      }, null, 2),
      configFile: '.vscode/mcp.json',
      setup: `1. Create .vscode/mcp.json in your project\n2. Add the config below\n3. Reload VS Code`,
      website: 'https://code.visualstudio.com'
    },
    {
      id: 'zed',
      name: 'Zed',
      icon: '⚡',
      description: 'High-performance editor',
      config: JSON.stringify({
        context_servers: {
          heir: {
            command: { path: "npx", args: ["-y", "@morbidcorp/heir", "--tools=all"] },
            settings: {}
          }
        }
      }, null, 2),
      configFile: 'settings.json',
      setup: `1. Open Zed > Settings\n2. Add the context server config below\n3. Restart Zed`,
      website: 'https://zed.dev'
    }
  ];

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'var(--color-shadow-strong)',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, var(--color-bg-secondary) 0%, var(--color-bg) 100%)',
        border: '1px solid rgba(207, 181, 59, 0.3)',
        borderRadius: '20px',
        padding: '2rem',
        maxWidth: '900px',
        width: '100%',
        maxHeight: '80vh',
        overflowY: 'auto',
        position: 'relative'
      }}>
        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            background: 'var(--color-surface)',
            border: 'none',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--color-text)'
          }}
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: '1rem', 
            marginBottom: '1rem' 
          }}>
            <Code size={32} color="var(--color-accent)" />
            <h2 style={{ 
              fontSize: '2rem', 
              fontWeight: 'bold', 
              margin: 0, 
              background: 'linear-gradient(135deg, var(--color-accent), var(--color-chart-purple))',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Use HEIR MCP Tools
            </h2>
          </div>
          <p style={{
            color: 'var(--color-text-muted)',
            fontSize: '1.1rem',
            margin: 0,
            maxWidth: '600px',
            marginX: 'auto'
          }}>
            Install HEIR's Model Context Protocol (MCP) tools in your favorite IDE to get AI-powered estate planning assistance directly in your development environment.
          </p>
        </div>

        {/* IDE Grid */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: window.innerWidth <= 768 ? '1fr' : 'repeat(2, 1fr)', 
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          {ides.map(ide => (
            <div
              key={ide.id}
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                padding: '1.5rem',
                transition: 'all 0.2s'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                <span style={{ fontSize: '2rem' }}>{ide.icon}</span>
                <div>
                  <h3 style={{
                    margin: 0,
                    fontSize: '1.3rem',
                    fontWeight: 'bold',
                    color: 'var(--color-accent)'
                  }}>
                    {ide.name}
                  </h3>
                  <p style={{
                    margin: 0,
                    color: 'var(--color-text-muted)',
                    fontSize: '0.9rem'
                  }}>
                    {ide.description}
                  </p>
                </div>
              </div>

              {/* Quick action deeplink button */}
              {ide.quickAction && (
                <a
                  href={ide.quickAction.url}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'linear-gradient(135deg, var(--color-accent), var(--color-chart-purple))',
                    color: '#000',
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    marginBottom: '1rem',
                    cursor: 'pointer'
                  }}
                >
                  {ide.quickAction.label}
                </a>
              )}

              {/* CLI Command (for Claude Code) */}
              {ide.command && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--color-text-muted)', margin: '0 0 0.25rem 0' }}>
                    Local (npx):
                  </h4>
                  <div style={{
                    background: 'var(--glass-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    fontFamily: 'Monaco, monospace',
                    fontSize: '0.8rem',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <code style={{ color: 'var(--color-success)', wordBreak: 'break-all' }}>
                      {ide.command}
                    </code>
                    <button
                      onClick={() => copyToClipboard(ide.command, ide.id)}
                      style={{
                        position: 'absolute',
                        right: '0.5rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: copiedCommand === ide.id ? 'var(--color-success)' : 'var(--color-surface)',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '0.25rem',
                        cursor: 'pointer',
                        color: 'var(--color-text)',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      {copiedCommand === ide.id ? <CheckCircle size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              )}

              {/* Remote command alt (for Claude Code) */}
              {ide.commandAlt && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--color-text-muted)', margin: '0 0 0.25rem 0' }}>
                    Remote (no install):
                  </h4>
                  <div style={{
                    background: 'var(--glass-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    fontFamily: 'Monaco, monospace',
                    fontSize: '0.8rem',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <code style={{ color: 'var(--color-success)', wordBreak: 'break-all' }}>
                      {ide.commandAlt}
                    </code>
                    <button
                      onClick={() => copyToClipboard(ide.commandAlt, `${ide.id}-alt`)}
                      style={{
                        position: 'absolute',
                        right: '0.5rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: copiedCommand === `${ide.id}-alt` ? 'var(--color-success)' : 'var(--color-surface)',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '0.25rem',
                        cursor: 'pointer',
                        color: 'var(--color-text)',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      {copiedCommand === `${ide.id}-alt` ? <CheckCircle size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              )}

              {/* JSON Config block (for Cursor, VS Code, Zed) */}
              {ide.config && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--color-text-muted)', margin: '0 0 0.25rem 0' }}>
                    Remote config ({ide.configFile}):
                  </h4>
                  <div style={{
                    background: 'var(--glass-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    fontFamily: 'Monaco, monospace',
                    fontSize: '0.75rem',
                    position: 'relative',
                    overflow: 'auto',
                    maxHeight: '120px'
                  }}>
                    <pre style={{ margin: 0, color: 'var(--color-success)', whiteSpace: 'pre' }}>
                      {ide.config}
                    </pre>
                    <button
                      onClick={() => copyToClipboard(ide.config, `${ide.id}-config`)}
                      style={{
                        position: 'absolute',
                        right: '0.5rem',
                        top: '0.5rem',
                        background: copiedCommand === `${ide.id}-config` ? 'var(--color-success)' : 'var(--color-surface)',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '0.25rem',
                        cursor: 'pointer',
                        color: 'var(--color-text)',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      {copiedCommand === `${ide.id}-config` ? <CheckCircle size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              )}

              {/* Alt JSON Config (local npx version) */}
              {ide.configAlt && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--color-text-muted)', margin: '0 0 0.25rem 0' }}>
                    Local config ({ide.configFile}):
                  </h4>
                  <div style={{
                    background: 'var(--glass-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    fontFamily: 'Monaco, monospace',
                    fontSize: '0.75rem',
                    position: 'relative',
                    overflow: 'auto',
                    maxHeight: '150px'
                  }}>
                    <pre style={{ margin: 0, color: 'var(--color-text-muted)', whiteSpace: 'pre' }}>
                      {ide.configAlt}
                    </pre>
                    <button
                      onClick={() => copyToClipboard(ide.configAlt, `${ide.id}-configalt`)}
                      style={{
                        position: 'absolute',
                        right: '0.5rem',
                        top: '0.5rem',
                        background: copiedCommand === `${ide.id}-configalt` ? 'var(--color-success)' : 'var(--color-surface)',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '0.25rem',
                        cursor: 'pointer',
                        color: 'var(--color-text)',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      {copiedCommand === `${ide.id}-configalt` ? <CheckCircle size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              )}

              {/* Setup steps */}
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  color: 'var(--color-text-muted)',
                  margin: '0 0 0.25rem 0'
                }}>
                  Setup Steps:
                </h4>
                <pre style={{
                  fontSize: '0.8rem',
                  color: 'var(--color-text-muted)',
                  lineHeight: '1.4',
                  margin: 0,
                  whiteSpace: 'pre-wrap'
                }}>
                  {ide.setup}
                </pre>
              </div>

              {/* Website link */}
              <a
                href={ide.website}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: 'var(--color-accent)',
                  textDecoration: 'none',
                  fontSize: '0.9rem',
                  fontWeight: '500'
                }}
              >
                Get {ide.name} <ExternalLink size={14} />
              </a>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{
          textAlign: 'center',
          padding: '1.5rem',
          background: 'var(--glass-surface)',
          borderRadius: '12px',
          border: '1px solid var(--glass-border)'
        }}>
          <h3 style={{
            fontSize: '1.1rem',
            fontWeight: '600',
            color: 'var(--color-accent)',
            margin: '0 0 0.5rem 0'
          }}>
            What you get with HEIR MCP Tools
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: window.innerWidth <= 768 ? '1fr' : 'repeat(3, 1fr)',
            gap: '1rem',
            fontSize: '0.9rem',
            color: 'var(--color-text-muted)'
          }}>
            <div>✨ AI-powered legal document generation</div>
            <div>⚖️ 255+ jurisdiction legal framework analysis</div>
            <div>🔗 Multi-blockchain smart contract creation</div>
            <div>🔐 Secure document vault management</div>
            <div>📊 AI actuarial analysis and modeling</div>
            <div>🤖 Legal Swarm agent orchestration</div>
          </div>
        </div>
      </div>
    </div>
  );
}


function AIAgentLink({ name, icon, url }) {
  return (
    <a 
      href={url} 
      target="_blank" 
      rel="noopener noreferrer" 
      title={`Ask ${name} about Heir`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '32px',
        height: '32px',
        borderRadius: '50%',
        background: 'var(--color-surface)',
        transition: 'all 0.2s ease',
        border: '1px solid var(--color-border)',
        textDecoration: 'none'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'scale(1.1)';
        e.currentTarget.style.background = 'var(--color-border-strong)';
        e.currentTarget.style.borderColor = 'var(--color-accent)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
        e.currentTarget.style.background = 'var(--color-surface)';
        e.currentTarget.style.borderColor = 'var(--color-border)';
      }}
    >
      <img 
        src={icon} 
        alt={name} 
        style={{ 
          width: '20px', 
          height: '20px', 
          objectFit: 'contain',
        }} 
      />
    </a>
  );
}


function ConsortiumBenefit({ text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <CheckCircle size={16} color="var(--color-success)" />
      <span style={{ fontSize: '0.95rem' }}>{text}</span>
    </div>
  );
}

function OldWayItem({ text, cost }) {
  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'space-between', 
      alignItems: 'center',
      padding: '0.6rem 0',
      borderBottom: '1px solid var(--color-border)'
    }}>
      <span style={{ opacity: 0.8, fontSize: '0.9rem' }}>{text}</span>
      <span style={{ color: 'var(--color-error)', fontSize: '0.85rem', fontWeight: '500' }}>{cost}</span>
    </div>
  );
}

function NewWayItem({ text }) {
  return (
    <div style={{ 
      display: 'flex', 
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.6rem 0',
      borderBottom: '1px solid var(--color-border)'
    }}>
      <CheckCircle size={14} color="var(--color-success)" />
      <span style={{ opacity: 0.9, fontSize: '0.9rem' }}>{text}</span>
    </div>
  );
}
