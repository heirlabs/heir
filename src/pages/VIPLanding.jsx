import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowRight, 
  CheckCircle, 
  Shield, 
  Sparkles, 
  Users,
  Trophy,
  Crown,
  Briefcase,
  TrendingUp,
  Star,
  Zap,
  Gift
} from 'lucide-react';

const benefits = [
  {
    icon: Crown,
    title: 'Priority Access',
    description: 'Skip the waitlist and get immediate access to new features before anyone else.',
    color: '#cfb53b'
  },
  {
    icon: Users,
    title: 'White-Glove Onboarding',
    description: 'Personal concierge service to help you and your clients get started seamlessly.',
    color: '#3b82f6'
  },
  {
    icon: TrendingUp,
    title: 'Revenue Share',
    description: 'Earn competitive commissions on every client you bring to the platform.',
    color: '#22c55e'
  },
  {
    icon: Shield,
    title: 'Enterprise Security',
    description: 'Enhanced security features and dedicated infrastructure for your practice.',
    color: '#8b5cf6'
  },
  {
    icon: Briefcase,
    title: 'Professional Tools',
    description: 'Advanced dashboard, client management, and reporting features.',
    color: '#f59e0b'
  },
  {
    icon: Star,
    title: 'Featured Partner',
    description: 'Get listed in our professional directory and receive qualified referrals.',
    color: '#ec4899'
  }
];

const testimonials = [
  {
    quote: "HEIR transformed how I approach digital asset planning with my high-net-worth clients.",
    author: "Estate Planning Attorney",
    firm: "Top 50 Law Firm"
  },
  {
    quote: "The platform pays for itself with the first client. The ROI is incredible.",
    author: "Wealth Advisor",
    firm: "Private Wealth Management"
  }
];

export default function VIPLanding() {
  const navigate = useNavigate();

  const fadeUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 }
  };

  const styles = {
    page: {
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'var(--font-sans)',
      position: 'relative',
      overflow: 'hidden'
    },
    gradient: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: '100vh',
      background: 'radial-gradient(ellipse at 50% 0%, rgba(207,181,59,0.15) 0%, transparent 60%)',
      pointerEvents: 'none'
    },
    header: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 100,
      padding: '1rem 2rem',
      background: 'var(--color-bg-secondary)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--color-border)'
    },
    headerInner: {
      maxWidth: '1200px',
      margin: '0 auto',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    brand: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.6rem',
      textDecoration: 'none',
      color: 'var(--color-text)'
    },
    brandText: {
      fontWeight: 700,
      fontSize: '1.2rem',
      letterSpacing: '0.15em'
    },
    primaryButton: {
      background: 'var(--color-accent)',
      color: 'black',
      border: 'none',
      padding: '0.7rem 1.4rem',
      borderRadius: '10px',
      fontWeight: 600,
      fontSize: '0.95rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    hero: {
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      textAlign: 'center',
      padding: '8rem 2rem 4rem',
      position: 'relative',
      zIndex: 1
    },
    badge: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem',
      background: 'rgba(207,181,59,0.15)',
      border: '1px solid rgba(207,181,59,0.3)',
      padding: '0.5rem 1rem',
      borderRadius: '999px',
      fontSize: '0.85rem',
      color: 'var(--color-accent)',
      marginBottom: '1.5rem'
    },
    title: {
      fontSize: 'clamp(2.5rem, 6vw, 4rem)',
      fontWeight: 800,
      lineHeight: 1.1,
      marginBottom: '1.5rem',
      fontFamily: 'var(--font-serif)'
    },
    titleAccent: {
      display: 'block',
      background: 'linear-gradient(135deg, #cfb53b 0%, #f5e6a3 50%, #cfb53b 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text'
    },
    subtitle: {
      fontSize: '1.2rem',
      color: 'var(--color-text-muted)',
      maxWidth: '600px',
      lineHeight: 1.6,
      marginBottom: '2rem'
    },
    section: {
      padding: '5rem 2rem',
      position: 'relative',
      zIndex: 1
    },
    sectionInner: {
      maxWidth: '1100px',
      margin: '0 auto'
    },
    sectionTitle: {
      fontSize: 'clamp(2rem, 4vw, 2.8rem)',
      fontWeight: 700,
      textAlign: 'center',
      marginBottom: '1rem',
      fontFamily: 'var(--font-serif)'
    },
    sectionSubtitle: {
      fontSize: '1.1rem',
      color: 'var(--color-text-muted)',
      textAlign: 'center',
      maxWidth: '600px',
      margin: '0 auto 3rem'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
      gap: '1.5rem'
    },
    card: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '16px',
      padding: '1.5rem'
    },
    testimonialCard: {
      background: 'rgba(207,181,59,0.05)',
      border: '1px solid rgba(207,181,59,0.2)',
      borderRadius: '16px',
      padding: '2rem',
      textAlign: 'center'
    },
    ctaSection: {
      background: 'linear-gradient(135deg, rgba(207,181,59,0.1) 0%, rgba(0,0,0,0.8) 100%)',
      border: '1px solid rgba(207,181,59,0.2)',
      borderRadius: '24px',
      padding: '3rem 2rem',
      textAlign: 'center',
      maxWidth: '800px',
      margin: '0 auto'
    },
    footer: {
      padding: '2rem',
      borderTop: '1px solid var(--color-border)',
      textAlign: 'center',
      color: 'var(--color-text-muted)',
      fontSize: '0.85rem'
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.gradient} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <a href="/" style={styles.brand}>
            <img src="/assets/logo-geometric.png" alt="HEIR" style={{ height: '36px', width: '36px' }} />
            <span style={styles.brandText}>HEIR</span>
          </a>
          <button
            onClick={() => navigate('/early')}
            style={{ ...styles.primaryButton, cursor: 'pointer' }}
          >
            Get Early Access
            <ArrowRight size={16} />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section style={styles.hero}>
        <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ duration: 0.6 }}>
          <div style={styles.badge}>
            <Crown size={16} />
            VIP Partner Program
          </div>

          <h1 style={styles.title}>
            For
            <span style={styles.titleAccent}>Professionals</span>
          </h1>

          <p style={styles.subtitle}>
            Estate attorneys, wealth advisors, and financial planners — partner with HEIR 
            to offer cutting-edge digital inheritance solutions to your clients.
          </p>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/early')}
              style={{ ...styles.primaryButton, cursor: 'pointer', padding: '1rem 2rem', fontSize: '1rem' }}
            >
              Apply for VIP Access
              <ArrowRight size={18} />
            </button>
            <button
              onClick={() => document.getElementById('benefits')?.scrollIntoView({ behavior: 'smooth' })}
              style={{
                background: 'var(--color-surface)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)',
                padding: '1rem 2rem',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '1rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              Learn More
              <ArrowRight size={18} style={{ transform: 'rotate(90deg)' }} />
            </button>
          </div>
        </motion.div>
      </section>

      {/* Benefits */}
      <section id="benefits" style={{ ...styles.section, background: 'rgba(0,0,0,0.4)' }}>
        <div style={styles.sectionInner}>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <h2 style={styles.sectionTitle}>VIP Partner Benefits</h2>
            <p style={styles.sectionSubtitle}>
              Everything you need to serve your clients and grow your practice.
            </p>
          </motion.div>

          <div style={styles.grid}>
            {benefits.map((benefit, i) => (
              <motion.div
                key={benefit.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                transition={{ delay: i * 0.1 }}
                style={styles.card}
              >
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: `${benefit.color}22`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem'
                }}>
                  <benefit.icon size={24} color={benefit.color} />
                </div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{benefit.title}</h3>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                  {benefit.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section style={styles.section}>
        <div style={styles.sectionInner}>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <h2 style={styles.sectionTitle}>Trusted by Professionals</h2>
            <p style={styles.sectionSubtitle}>
              Join a growing network of forward-thinking advisors.
            </p>
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {testimonials.map((t, i) => (
              <motion.div
                key={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                transition={{ delay: i * 0.1 }}
                style={styles.testimonialCard}
              >
                <p style={{ fontSize: '1.1rem', fontStyle: 'italic', marginBottom: '1.5rem', lineHeight: 1.6 }}>
                  "{t.quote}"
                </p>
                <div style={{ fontWeight: 600 }}>{t.author}</div>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>{t.firm}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={styles.section}>
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
          style={styles.ctaSection}
        >
          <Sparkles size={32} color="#cfb53b" style={{ marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '2rem', marginBottom: '1rem', fontFamily: 'var(--font-serif)' }}>
            Ready to Partner with HEIR?
          </h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', maxWidth: '500px', margin: '0 auto 2rem' }}>
            Join our VIP program and get exclusive access to tools, training, and support 
            designed for professionals.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/early')}
              style={{ ...styles.primaryButton, cursor: 'pointer', padding: '1rem 2rem', fontSize: '1rem' }}
            >
              Get Early Access
              <ArrowRight size={18} />
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '2rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              <CheckCircle size={16} color="#22c55e" />
              No upfront cost
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              <CheckCircle size={16} color="#22c55e" />
              Priority support
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              <CheckCircle size={16} color="#22c55e" />
              Revenue share
            </div>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer style={styles.footer}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
          <img src="/assets/logo-geometric.png" alt="" style={{ width: '20px', height: '20px', opacity: 0.6 }} />
          <span>© 2026 Heir Protocol</span>
        </div>
        <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center' }}>
          <a href="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</a>
          <a href="/terms" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</a>
          <a href="/early" style={{ color: 'inherit', textDecoration: 'none' }}>Early Access</a>
        </div>
      </footer>
    </div>
  );
}
