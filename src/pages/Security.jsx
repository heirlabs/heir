import React from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, Lock, Server, Database, Key, FileText, 
  CheckCircle, Globe, Activity, Users, EyeOff, Scale,
  Smartphone, Network
} from 'lucide-react';
import SEO from '../components/SEO';
import { useNavigate } from 'react-router-dom';

const Security = () => {
  const navigate = useNavigate();

  return (
    <div style={{ background: 'var(--color-bg)', color: 'var(--color-text)', minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
      <SEO 
        title="Security & Compliance | Heir" 
        description="Enterprise-grade security for your digital legacy. SOC 2 aligned, non-custodial, and privacy-first architecture."
        path="/security"
      />

      {/* Navbar Placeholder (matches Home.jsx style) */}
      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2rem 4rem', borderBottom: '1px solid var(--color-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }} onClick={() => navigate('/')}>
          <img src="/assets/logo-geometric.png" alt="Heir" style={{ height: '30px' }} />
          <span style={{ fontSize: '1.2rem', fontWeight: 'bold', letterSpacing: '2px' }}>HEIR</span>
        </div>
        <div style={{ display: 'flex', gap: '2rem' }}>
          <button onClick={() => navigate('/login')} style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer', fontWeight: '500' }}>Login</button>
          <button onClick={() => navigate('/estate/new')} style={{ background: 'var(--color-accent)', color: 'black', border: 'none', padding: '0.5rem 1.5rem', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}>Get Started</button>
        </div>
      </nav>

      {/* Hero Section */}
      <section style={{ padding: '6rem 4rem', textAlign: 'center', maxWidth: '1200px', margin: '0 auto' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div style={{ 
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem', 
            background: 'rgba(207, 181, 59, 0.1)', border: '1px solid var(--color-accent)', 
            padding: '0.5rem 1rem', borderRadius: '20px', marginBottom: '2rem', color: 'var(--color-accent)'
          }}>
            <Shield size={16} />
            <span style={{ fontSize: '0.9rem', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px' }}>Enterprise Security</span>
          </div>
          
          <h1 style={{ fontSize: '4rem', fontWeight: '800', marginBottom: '1.5rem', lineHeight: '1.1' }}>
            Security is our<br />
            <span style={{ color: 'var(--color-accent)' }}>Foundation.</span>
          </h1>
          
          <p style={{ fontSize: '1.25rem', opacity: 0.7, maxWidth: '700px', margin: '0 auto 3rem', lineHeight: '1.6' }}>
            We combine banking-grade infrastructure with blockchain sovereignty to ensure your legacy is preserved, protected, and private.
          </p>
        </motion.div>
      </section>

      {/* Core Security Pillars */}
      <section style={{ padding: '4rem', background: 'var(--color-surface)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>
          
          <SecurityCard 
            icon={<Lock size={32} color="var(--color-accent)" />}
            title="Non-Custodial Design"
            description="We never hold your private keys. Your assets remain under your cryptographic control until the moment of transfer. We cannot seize, freeze, or access your funds."
          />
          
          <SecurityCard 
            icon={<EyeOff size={32} color="var(--color-accent)" />}
            title="Zero-Knowledge Privacy"
            description="Beneficiary identities are encrypted client-side. Only cryptographic hashes are stored on-chain. Your family tree remains private until execution."
          />
          
          <SecurityCard 
            icon={<Server size={32} color="var(--color-accent)" />}
            title="SOC 2 Aligned Infrastructure"
            description="Our off-chain infrastructure follows strict SOC 2 Type II controls. Data is encrypted at rest (AES-256) and in transit (TLS 1.3)."
          />
          
        </div>
      </section>

      {/* Data Sovereignty Section */}
      <section style={{ padding: '6rem 4rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '2.5rem', marginBottom: '1.5rem', fontWeight: '700' }}>Your Data, Your Control.</h2>
            <p style={{ fontSize: '1.1rem', opacity: 0.7, marginBottom: '2rem', lineHeight: '1.6' }}>
              For enterprise partners and legal firms, data sovereignty is non-negotiable. We've built our platform to ensure client confidentiality is absolute.
            </p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <FeatureRow text="No Model Training on Customer Data" subtext="Your inputs are never used to train our AI models." />
              <FeatureRow text="Data Residency Options" subtext="EU, US, or Swiss hosting available for enterprise vaults." />
              <FeatureRow text="Granular Retention Policies" subtext="Set automated data purge schedules for closed estates." />
            </div>
          </div>
          
          <div style={{ 
            background: 'var(--color-surface)', border: '1px solid var(--color-border)', 
            borderRadius: '24px', padding: '2rem', position: 'relative'
          }}>
            <div style={{ position: 'absolute', top: -20, right: -20, background: 'var(--color-accent)', color: 'black', padding: '0.5rem 1rem', borderRadius: '12px', fontWeight: 'bold' }}>
              Enterprise
            </div>
            <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Database size={24} color="var(--color-accent)" /> Data Isolation
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ padding: '1rem', background: 'var(--color-bg)', borderRadius: '12px', border: '1px solid var(--color-border-strong)' }}>
                <div style={{ fontSize: '0.9rem', opacity: 0.6, marginBottom: '0.25rem' }}>Client A Vault</div>
                <div style={{ height: '8px', background: 'var(--color-success)', borderRadius: '4px', width: '100%' }}></div>
              </div>
              <div style={{ padding: '1rem', background: 'var(--color-bg)', borderRadius: '12px', border: '1px solid var(--color-border-strong)' }}>
                <div style={{ fontSize: '0.9rem', opacity: 0.6, marginBottom: '0.25rem' }}>Client B Vault</div>
                <div style={{ height: '8px', background: 'var(--color-chart-purple)', borderRadius: '4px', width: '100%' }}></div>
              </div>
              <div style={{ padding: '1rem', background: 'var(--color-bg)', borderRadius: '12px', border: '1px solid var(--color-border-strong)' }}>
                <div style={{ fontSize: '0.9rem', opacity: 0.6, marginBottom: '0.25rem' }}>System Data</div>
                <div style={{ height: '8px', background: 'var(--color-text-muted)', borderRadius: '4px', width: '100%' }}></div>
              </div>
            </div>
            <p style={{ marginTop: '1.5rem', fontSize: '0.9rem', opacity: 0.6, textAlign: 'center' }}>
              Logically and physically separated data stores.
            </p>
          </div>
        </div>
      </section>

      {/* Authentication Grid */}
      <section style={{ padding: '6rem 4rem', background: 'var(--color-bg-secondary)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '4rem', fontWeight: '700' }}>Bank-Grade Authentication</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
            <div style={{ background: 'var(--color-surface)', padding: '2rem', borderRadius: '20px', border: '1px solid var(--color-border)', textAlign: 'left' }}>
              <Key size={32} color="var(--color-accent)" style={{ marginBottom: '1.5rem' }} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>Enterprise SSO</h3>
              <p style={{ opacity: 0.7, lineHeight: '1.5' }}>
                Seamless integration with Okta, Azure AD, and Google Workspace via SAML 2.0 and OIDC. Enforce corporate access policies.
              </p>
            </div>
            
            <div style={{ background: 'var(--color-surface)', padding: '2rem', borderRadius: '20px', border: '1px solid var(--color-border)', textAlign: 'left' }}>
              <Smartphone size={32} color="var(--color-accent)" style={{ marginBottom: '1.5rem' }} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>Adaptive MFA</h3>
              <p style={{ opacity: 0.7, lineHeight: '1.5' }}>
                Hardware key support (YubiKey), biometric verification, and TOTP. Risk-based challenges for sensitive operations.
              </p>
            </div>
            
            <div style={{ background: 'var(--color-surface)', padding: '2rem', borderRadius: '20px', border: '1px solid var(--color-border)', textAlign: 'left' }}>
              <Network size={32} color="var(--color-accent)" style={{ marginBottom: '1.5rem' }} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>IP Allow-listing</h3>
              <p style={{ opacity: 0.7, lineHeight: '1.5' }}>
                Restrict access to your organization's VPN or office networks. Granular control for API keys and dashboard access.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Compliance & Audit */}
      <section style={{ padding: '6rem 4rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem', fontWeight: '700' }}>Complete Visibility</h2>
          <p style={{ fontSize: '1.2rem', opacity: 0.7 }}>Traceability for every action, decision, and transfer.</p>
        </div>

        <div style={{ 
          background: 'var(--color-surface)', borderRadius: '20px', border: '1px solid var(--color-border)',
          overflow: 'hidden'
        }}>
          <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={20} color="var(--color-accent)" /> Audit Log Preview
            </div>
            <div style={{ fontSize: '0.9rem', opacity: 0.6 }}>Real-time immutable records</div>
          </div>
          <div style={{ padding: '0' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
                <tr>
                  <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '500' }}>Timestamp</th>
                  <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '500' }}>Actor</th>
                  <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '500' }}>Action</th>
                  <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '500' }}>Resource</th>
                  <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '500' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                <AuditRow time="Oct 24, 14:32:01" actor="admin@firm.law" action="API Key Created" resource="Key: heir_pk_...8f9" status="Success" />
                <AuditRow time="Oct 24, 14:30:15" actor="system" action="Dead Man's Switch Check" resource="Vault: 0x71...9a2" status="Success" />
                <AuditRow time="Oct 24, 12:15:44" actor="user@client.com" action="Contract Deployment" resource="Smart Will (ETH)" status="Success" />
                <AuditRow time="Oct 24, 10:05:22" actor="192.168.1.55" action="Login Attempt" resource="Portal" status="Failed" />
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: 'var(--color-bg-secondary)', padding: '4rem', textAlign: 'center', borderTop: '1px solid var(--color-border)' }}>
        <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Ready to secure your practice?</h3>
        <p style={{ opacity: 0.7, marginBottom: '2rem' }}>Contact our security team for a detailed whitepaper or SOC 2 report.</p>
        <button onClick={() => window.location.href = 'mailto:security@heir.es'} style={{ 
          background: 'transparent', border: '1px solid var(--color-accent)', color: 'var(--color-accent)', 
          padding: '0.8rem 2rem', borderRadius: '8px', fontWeight: '600', cursor: 'pointer',
          display: 'inline-flex', alignItems: 'center', gap: '0.5rem'
        }}>
          <Shield size={18} /> Contact Security Team
        </button>
      </footer>
    </div>
  );
};

const SecurityCard = ({ icon, title, description }) => (
  <div style={{ 
    padding: '2rem', borderRadius: '20px', background: 'var(--color-bg)', 
    border: '1px solid var(--color-border)', transition: 'transform 0.2s',
    cursor: 'default'
  }}
  onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-5px)'}
  onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
  >
    <div style={{ marginBottom: '1.5rem' }}>{icon}</div>
    <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1rem' }}>{title}</h3>
    <p style={{ opacity: 0.7, lineHeight: '1.6' }}>{description}</p>
  </div>
);

const FeatureRow = ({ text, subtext }) => (
  <div style={{ display: 'flex', gap: '1rem' }}>
    <CheckCircle size={20} color="var(--color-success)" style={{ marginTop: '0.2rem', flexShrink: 0 }} />
    <div>
      <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{text}</div>
      <div style={{ fontSize: '0.9rem', opacity: 0.6 }}>{subtext}</div>
    </div>
  </div>
);

const AuditRow = ({ time, actor, action, resource, status }) => (
  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
    <td style={{ padding: '1rem', opacity: 0.8, fontFamily: 'monospace' }}>{time}</td>
    <td style={{ padding: '1rem', opacity: 0.8 }}>{actor}</td>
    <td style={{ padding: '1rem', fontWeight: '500' }}>{action}</td>
    <td style={{ padding: '1rem', opacity: 0.8, fontFamily: 'monospace' }}>{resource}</td>
    <td style={{ padding: '1rem' }}>
      <span style={{ 
        padding: '0.25rem 0.75rem', borderRadius: '12px', fontSize: '0.8rem', fontWeight: '600',
        background: status === 'Success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
        color: status === 'Success' ? '#10B981' : '#EF4444'
      }}>
        {status}
      </span>
    </td>
  </tr>
);

export default Security;
