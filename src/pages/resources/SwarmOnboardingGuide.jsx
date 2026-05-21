import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * SwarmOnboardingGuide - Help page explaining how to use the Wealth Advisor Swarm
 */
const SwarmOnboardingGuide = () => {
  const navigate = useNavigate();

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        <button 
          onClick={() => navigate(-1)} 
          style={styles.backButton}
        >
          ← Back
        </button>
        
        <h1 style={styles.title}>Wealth Advisor Swarm</h1>
        <p style={styles.subtitle}>Your AI-powered estate planning team</p>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>What is the Swarm?</h2>
          <p style={styles.paragraph}>
            The HEIR Wealth Advisor Swarm is a team of 15 specialized AI agents that work together 
            to help you with estate planning, wealth transfer, and inheritance decisions. Each agent 
            has deep expertise in a specific area, from tax planning to international succession law.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Meet Your Advisors</h2>
          
          <div style={styles.agentGrid}>
            <AgentCard 
              name="Lead Wealth Advisor" 
              role="Your primary contact who coordinates the team"
              color="#4F46E5"
            />
            <AgentCard 
              name="Estate Attorney" 
              role="Wills, trusts, probate, and legal documents"
              color="#7C3AED"
            />
            <AgentCard 
              name="Tax Specialist" 
              role="Estate tax, gift tax, and tax-efficient strategies"
              color="#2563EB"
            />
            <AgentCard 
              name="Trust Officer" 
              role="Trust administration and trustee duties"
              color="#0891B2"
            />
            <AgentCard 
              name="Wealth Manager" 
              role="Overall wealth preservation and liquidity"
              color="#059669"
            />
            <AgentCard 
              name="Portfolio Manager" 
              role="Investment allocation and risk management"
              color="#65A30D"
            />
            <AgentCard 
              name="Family Strategist" 
              role="Multi-generational planning and heir preparation"
              color="#CA8A04"
            />
            <AgentCard 
              name="Business Succession" 
              role="Business ownership transitions"
              color="#EA580C"
            />
            <AgentCard 
              name="Philanthropy Advisor" 
              role="Charitable giving and foundations"
              color="#DC2626"
            />
            <AgentCard 
              name="Private Banker" 
              role="Banking, credit, and liquidity solutions"
              color="#DB2777"
            />
            <AgentCard 
              name="Islamic Scholar" 
              role="Sharia-compliant inheritance (Faraid)"
              color="#9333EA"
            />
            <AgentCard 
              name="Digital Assets" 
              role="Cryptocurrency and NFT inheritance"
              color="#6366F1"
            />
            <AgentCard 
              name="Insurance Specialist" 
              role="Life insurance and estate liquidity"
              color="#14B8A6"
            />
            <AgentCard 
              name="Real Estate" 
              role="Property succession and 1031 exchanges"
              color="#F59E0B"
            />
            <AgentCard 
              name="Cross-Border" 
              role="International estates and tax treaties"
              color="#EF4444"
            />
          </div>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>How It Works</h2>
          
          <div style={styles.steps}>
            <Step number={1} title="Start a Session">
              Click "Start Consultation" to begin. This activates your Lead Wealth Advisor 
              who will guide the conversation.
            </Step>
            
            <Step number={2} title="Ask Your Questions">
              Type your questions about estate planning, taxes, trusts, or any wealth transfer topic. 
              The Lead Advisor will either answer directly or delegate to a specialist.
            </Step>
            
            <Step number={3} title="Automatic Delegation">
              When a specialist is needed, you'll see them become active in the law firm view. 
              They'll join the conversation with their expertise.
            </Step>
            
            <Step number={4} title="End Session">
              When you're done, end the session to see a summary of topics covered and 
              specialists consulted.
            </Step>
          </div>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Credit System</h2>
          
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Operation</th>
                <th style={styles.th}>Credits</th>
                <th style={styles.th}>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={styles.td}>Message</td>
                <td style={styles.td}>1</td>
                <td style={styles.td}>Each message to/from an agent</td>
              </tr>
              <tr>
                <td style={styles.td}>Delegation</td>
                <td style={styles.td}>2</td>
                <td style={styles.td}>When one agent hands off to another</td>
              </tr>
              <tr>
                <td style={styles.td}>Contract Generation</td>
                <td style={styles.td}>5</td>
                <td style={styles.td}>Creating an inheritance smart contract</td>
              </tr>
              <tr>
                <td style={styles.td}>Legal Document</td>
                <td style={styles.td}>5</td>
                <td style={styles.td}>Generating a will, trust, or POA</td>
              </tr>
              <tr>
                <td style={styles.td}>Distribution Calc</td>
                <td style={styles.td}>2</td>
                <td style={styles.td}>Calculating inheritance shares</td>
              </tr>
            </tbody>
          </table>

          <div style={styles.pricingInfo}>
            <h3>Credit Packs</h3>
            <ul>
              <li><strong>Starter:</strong> 50 credits for $9.99 (~5 sessions)</li>
              <li><strong>Standard:</strong> 120 credits for $19.99 (~12 sessions)</li>
              <li><strong>Pro:</strong> 300 credits for $39.99 (~30 sessions)</li>
              <li><strong>Unlimited:</strong> $99/month for unlimited consultations</li>
            </ul>
          </div>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Important Disclaimer</h2>
          <div style={styles.disclaimer}>
            <p>
              The Wealth Advisor Swarm provides <strong>educational guidance only</strong>. 
              Our AI advisors are designed to help you understand concepts and explore options, 
              but they cannot replace licensed professionals.
            </p>
            <p>
              Always consult with a licensed attorney, CPA, or financial advisor before making 
              legal, tax, or investment decisions. Laws vary by jurisdiction, and your specific 
              situation requires professional evaluation.
            </p>
          </div>
        </section>

        <div style={styles.cta}>
          <button 
            onClick={() => navigate('/swarm')}
            style={styles.ctaButton}
          >
            Open Law Firm
          </button>
        </div>
      </div>
    </div>
  );
};

const AgentCard = ({ name, role, color }) => (
  <div style={{ ...styles.agentCard, borderLeftColor: color }}>
    <div style={{ ...styles.agentDot, background: color }} />
    <div>
      <div style={styles.agentName}>{name}</div>
      <div style={styles.agentRole}>{role}</div>
    </div>
  </div>
);

const Step = ({ number, title, children }) => (
  <div style={styles.step}>
    <div style={styles.stepNumber}>{number}</div>
    <div style={styles.stepContent}>
      <h3 style={styles.stepTitle}>{title}</h3>
      <p style={styles.stepText}>{children}</p>
    </div>
  </div>
);

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(180deg, #0f0f1a 0%, #1a1a2e 100%)',
    color: 'var(--color-text)',
    padding: '40px 20px',
  },
  content: {
    maxWidth: 900,
    margin: '0 auto',
  },
  backButton: {
    padding: '8px 16px',
    background: 'transparent',
    border: '1px solid var(--color-border)',
    borderRadius: 6,
    color: 'var(--color-text)',
    fontSize: 14,
    cursor: 'pointer',
    marginBottom: 32,
  },
  title: {
    fontSize: 36,
    fontWeight: 700,
    marginBottom: 8,
    color: '#f59e0b',
  },
  subtitle: {
    fontSize: 18,
    color: 'var(--color-text-muted)',
    marginBottom: 48,
  },
  section: {
    marginBottom: 48,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 600,
    marginBottom: 20,
    paddingBottom: 12,
    borderBottom: '2px solid var(--color-border)',
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 1.7,
    color: 'var(--color-text-muted)',
  },
  agentGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
    gap: 16,
  },
  agentCard: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    background: 'var(--color-surface)',
    borderRadius: 8,
    borderLeft: '4px solid',
  },
  agentDot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    flexShrink: 0,
  },
  agentName: {
    fontSize: 14,
    fontWeight: 600,
  },
  agentRole: {
    fontSize: 12,
    color: 'var(--color-text-muted)',
    marginTop: 2,
  },
  steps: {
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
  step: {
    display: 'flex',
    gap: 20,
  },
  stepNumber: {
    width: 40,
    height: 40,
    borderRadius: '50%',
    background: '#f59e0b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    fontSize: 18,
    flexShrink: 0,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: 600,
    marginBottom: 8,
  },
  stepText: {
    fontSize: 15,
    lineHeight: 1.6,
    color: 'var(--color-text-muted)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginBottom: 24,
  },
  th: {
    textAlign: 'left',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    fontSize: 14,
    fontWeight: 600,
  },
  td: {
    padding: '12px 16px',
    borderBottom: '1px solid var(--color-border)',
    fontSize: 14,
  },
  pricingInfo: {
    background: 'rgba(245,158,11,0.1)',
    border: '1px solid rgba(245,158,11,0.3)',
    borderRadius: 8,
    padding: 20,
  },
  disclaimer: {
    background: 'rgba(239,68,68,0.1)',
    border: '1px solid rgba(239,68,68,0.3)',
    borderRadius: 8,
    padding: 20,
    lineHeight: 1.7,
  },
  cta: {
    textAlign: 'center',
    marginTop: 48,
  },
  ctaButton: {
    padding: '16px 32px',
    background: 'linear-gradient(135deg, #f59e0b, #d97706)',
    border: 'none',
    borderRadius: 8,
    color: 'var(--color-text)',
    fontSize: 16,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'transform 0.2s',
  },
};

export default SwarmOnboardingGuide;
