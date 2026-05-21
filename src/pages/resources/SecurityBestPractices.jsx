import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ArrowLeft, Key, Lock, AlertTriangle } from 'lucide-react';

export default function SecurityBestPractices() {
  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'var(--color-bg)', 
      color: '#e0e0e0', 
      fontFamily: 'Inter, sans-serif',
      padding: '2rem'
    }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        
        <Link to="/estate" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#888', textDecoration: 'none', marginBottom: '2rem' }}>
          <ArrowLeft size={18} /> Back to Dashboard
        </Link>

        <header style={{ marginBottom: '3rem', borderBottom: '1px solid #333', paddingBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <div style={{ background: 'rgba(33, 150, 243, 0.1)', padding: '1rem', borderRadius: '50%' }}>
              <Shield size={32} color="#2196f3" />
            </div>
            <h1 style={{ fontSize: '2.5rem', margin: 0, color: 'var(--color-text)' }}>Security Best Practices</h1>
          </div>
          <p style={{ fontSize: '1.2rem', lineHeight: '1.6', color: '#aaa' }}>
            Protecting your legacy requires proactive security hygiene.
          </p>
        </header>

        <section style={{ marginBottom: '3rem' }}>
          <h2 style={{ color: 'var(--color-text)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Key size={24} color="#cfb53b" /> Private Key Management
          </h2>
          <div style={{ background: 'var(--color-surface)', padding: '2rem', borderRadius: '12px' }}>
            <p style={{ marginBottom: '1rem', lineHeight: '1.6' }}>
              The keys you generate for your beneficiaries are the <strong>only</strong> way they can access the funds if you are gone. We do not store them.
            </p>
            <ul style={{ paddingLeft: '1.5rem', lineHeight: '1.8', color: '#ccc' }}>
              <li><strong>Offline Storage:</strong> Do not store keys in email, cloud storage, or screenshots. Write them down or use an encrypted USB drive.</li>
              <li><strong>Physical Separation:</strong> Store the "Access Kit" file in a physical safe or safety deposit box that your beneficiaries can access only upon your death.</li>
              <li><strong>Redundancy:</strong> Consider giving one copy to your Executor and another to a trusted attorney.</li>
            </ul>
          </div>
        </section>

        <section style={{ marginBottom: '3rem' }}>
          <h2 style={{ color: 'var(--color-text)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={24} color="#cfb53b" /> The Dead Man's Switch
          </h2>
          <p style={{ lineHeight: '1.6', marginBottom: '1rem' }}>
            The switch is your fail-safe. However, it is dangerous if neglected.
          </p>
          <div style={{ display: 'grid', gap: '1rem' }}>
            <AlertBox 
              title="False Positives" 
              desc="If you forget to check in, your assets could be released while you are alive. Set a calendar reminder for yourself." 
            />
            <AlertBox 
              title="The Life-Line" 
              desc="Always enable the SMS/Email notification feature. It gives you a warning buffer before the contract executes." 
            />
          </div>
        </section>

        <section>
          <h2 style={{ color: 'var(--color-text)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={24} color="#ff5722" /> Operational Security (OpSec)
          </h2>
          <ul style={{ paddingLeft: '1.5rem', lineHeight: '1.8', color: '#ccc' }}>
            <li><strong>Privacy:</strong> Do not tell people about your crypto wealth unnecessarily. This makes you a target.</li>
            <li><strong>Phishing:</strong> Beneficiaries are often targeted by scammers posing as support. Tell them: "Heir Protocol will NEVER ask for your seed phrase."</li>
            <li><strong>Testing:</strong> Before loading your life savings, do a test run with a small amount (e.g., $10) to ensure the beneficiary can successfully claim.</li>
          </ul>
        </section>

      </div>
    </div>
  );
}

function AlertBox({ title, desc }) {
  return (
    <div style={{ 
      borderLeft: '4px solid #cfb53b', 
      background: 'rgba(207, 181, 59, 0.05)', 
      padding: '1rem 1.5rem' 
    }}>
      <h4 style={{ color: '#cfb53b', marginBottom: '0.5rem' }}>{title}</h4>
      <p style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>{desc}</p>
    </div>
  );
}

