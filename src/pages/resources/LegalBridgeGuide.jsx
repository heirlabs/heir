import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft, ShieldCheck, PenTool, Scale } from 'lucide-react';

export default function LegalBridgeGuide() {
  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'var(--color-bg)', 
      color: 'var(--color-text)', 
      fontFamily: 'Inter, sans-serif',
      padding: '2rem'
    }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        
        <Link to="/estate" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', textDecoration: 'none', marginBottom: '2rem' }}>
          <ArrowLeft size={18} /> Back to Dashboard
        </Link>

        <header style={{ marginBottom: '3rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <div style={{ background: 'rgba(76, 175, 80, 0.1)', padding: '1rem', borderRadius: '50%' }}>
              <FileText size={32} color="#4caf50" />
            </div>
            <h1 style={{ fontSize: '2.5rem', margin: 0, color: 'var(--color-text)' }}>Legal Bridge Guide</h1>
          </div>
          <p style={{ fontSize: '1.2rem', lineHeight: '1.6', color: 'var(--color-text-muted)' }}>
            Bridging the gap between blockchain execution and real-world legal validity.
          </p>
        </header>

        <section style={{ marginBottom: '3rem' }}>
          <h2 style={{ color: '#cfb53b', marginBottom: '1rem' }}>The "Code is Law" Fallacy</h2>
          <p style={{ lineHeight: '1.8', marginBottom: '1rem' }}>
            While smart contracts are immutable and self-executing, physical courts do not automatically recognize them as valid Wills. 
            Without a legal document linking your identity to your wallet address, your digital assets could be frozen, taxed incorrectly, or distributed according to state intestacy laws—ignoring your smart contract entirely.
          </p>
        </section>

        <section style={{ marginBottom: '3rem' }}>
          <h2 style={{ color: 'var(--color-text)', marginBottom: '1.5rem' }}>The Solution: Intelligent Inheritance Memorandum</h2>
          <div style={{ background: 'var(--color-surface)', padding: '2rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
            <p style={{ marginBottom: '1rem' }}>
              Heir Protocol generates a <strong>"Digital Will Supplement"</strong> (Memorandum of Wishes) for you. This document serves three critical purposes:
            </p>
            <ul style={{ paddingLeft: '1.5rem', lineHeight: '1.8' }}>
              <li><strong>Identity Proof:</strong> It formally declares that Wallet Address <code>0x...</code> belongs to you.</li>
              <li><strong>Intent:</strong> It explicitly states your desire for the smart contract logic to govern the distribution.</li>
              <li><strong>Inventory:</strong> It provides a snapshot of assets for your executor.</li>
            </ul>
          </div>
        </section>

        <section style={{ marginBottom: '3rem' }}>
          <h2 style={{ color: 'var(--color-text)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <PenTool size={24} color="#cfb53b" /> Execution Steps
          </h2>
          <p style={{ marginBottom: '1.5rem' }}>To make your plan legally robust, follow these steps after deploying your contract:</p>
          
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            <Step number="1" title="Download & Print" desc="Download the PDF generated in the 'Review' step. Print physical copies." />
            <Step number="2" title="Sign & Witness" desc="Sign the document in the presence of two independent witnesses (who are not beneficiaries). Check local laws for witness requirements." />
            <Step number="3" title="Notarize (Recommended)" desc="For maximum security, have a Notary Public verify your signature. In Civil Law countries (France, Germany, Brazil, etc.), this is often MANDATORY." />
            <Step number="4" title="Store Securely" desc="Place the physical document with your traditional Will, or give copies to your Executor and key beneficiaries." />
          </div>
        </section>

        <section>
          <h2 style={{ color: 'var(--color-text)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Scale size={24} color="#cfb53b" /> Jurisdiction Specifics
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div style={{ background: 'var(--color-surface)', padding: '1.5rem', borderRadius: '8px' }}>
              <h3 style={{ color: 'var(--color-text-muted)', fontSize: '1rem', marginBottom: '0.5rem' }}>Common Law (USA, UK, Canada)</h3>
              <p style={{ fontSize: '0.9rem', lineHeight: '1.5' }}>
                Generally flexible. A signed document referencing the smart contract acts as a valid Codicil or Memorandum of Wishes.
              </p>
            </div>
            <div style={{ background: 'var(--color-surface)', padding: '1.5rem', borderRadius: '8px' }}>
              <h3 style={{ color: 'var(--color-text-muted)', fontSize: '1rem', marginBottom: '0.5rem' }}>Civil Law (EU, LatAm)</h3>
              <p style={{ fontSize: '0.9rem', lineHeight: '1.5' }}>
                Strict formalities. You usually <strong>MUST</strong> use a Notary for the document to be binding. The smart contract is seen as the <em>method</em> of delivery, but the Notarial Deed is the <em>title</em>.
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}

function Step({ number, title, desc }) {
  return (
    <div style={{ display: 'flex', gap: '1rem' }}>
      <div style={{ 
        width: '32px', height: '32px', borderRadius: '50%', 
        background: '#cfb53b', color: '#000', fontWeight: 'bold',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0
      }}>
        {number}
      </div>
      <div>
        <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{title}</h4>
        <p style={{ color: 'var(--color-text-muted)', lineHeight: '1.5', fontSize: '0.95rem' }}>{desc}</p>
      </div>
    </div>
  );
}

