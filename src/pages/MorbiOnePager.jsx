import React from 'react';
import { Brain, TrendingUp, Zap, Database, Shield, FileText, CheckCircle } from 'lucide-react';

export default function MorbiOnePager() {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="morbi-onepager-container" style={{ 
      minHeight: '100vh', 
      background: 'white', 
      color: '#1a1a1a',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    }}>
      <style>{`
        @media print {
          @page { size: A4; margin: 0; }
          body { margin: 0; padding: 0; -webkit-print-color-adjust: exact; }
          .no-print { display: none !important; }
          .page-content { padding: 40px !important; height: 100vh; }
        }
        .metric-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
        }
        .growth-item {
          display: flex;
          gap: 12px;
          margin-bottom: 16px;
        }
      `}</style>

      {/* Floating Print Button */}
      <div className="no-print" style={{
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 100
      }}>
        <button 
          onClick={handlePrint}
          style={{
            background: '#000',
            color: '#fff',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}
        >
          <FileText size={18} /> Save as PDF
        </button>
      </div>

      <div className="page-content" style={{ 
        maxWidth: '210mm', 
        margin: '0 auto', 
        padding: '60px',
        background: 'white'
      }}>
        {/* Header */}
        <header style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'flex-start',
          marginBottom: '40px',
          borderBottom: '2px solid #000',
          paddingBottom: '20px'
        }}>
          <div>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '12px',
              marginBottom: '8px'
            }}>
              <Brain size={32} color="#000" />
              <h1 style={{ margin: 0, fontSize: '32px', fontWeight: 800, letterSpacing: '-0.5px' }}>
                MORBI 1.1.1
              </h1>
            </div>
            <p style={{ margin: 0, fontSize: '16px', color: '#666', fontWeight: 500 }}>
              The AI Financial Architect
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '14px', fontWeight: 700 }}>HEIR.ES INTELLIGENCE</div>
            <div style={{ fontSize: '14px', color: '#666' }}>February 2026 Report</div>
          </div>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
          
          {/* Left Column: Current State */}
          <section>
            <h2 style={{ 
              fontSize: '18px', 
              fontWeight: 800, 
              textTransform: 'uppercase', 
              letterSpacing: '1px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Shield size={20} /> Capabilities Today
            </h2>
            
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Certified Mastery</h3>
              <p style={{ fontSize: '14px', lineHeight: '1.5', color: '#444', marginBottom: '16px' }}>
                Morbi 1.1.1 demonstrates professional-grade competence, surpassing human passing rates in rigorous financial certifications.
              </p>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="metric-card">
                  <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>CFA Level 2</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#16a34a' }}>91.8%</div>
                  <div style={{ fontSize: '11px', fontWeight: 600 }}>PASSED</div>
                </div>
                <div className="metric-card">
                  <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>CPA REG</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#16a34a' }}>100%</div>
                  <div style={{ fontSize: '11px', fontWeight: 600 }}>PERFECT SCORE</div>
                </div>
                <div className="metric-card">
                  <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>CPA AUD</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#16a34a' }}>100%</div>
                  <div style={{ fontSize: '11px', fontWeight: 600 }}>PERFECT SCORE</div>
                </div>
                <div className="metric-card">
                  <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>CFA Level 1</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#16a34a' }}>99.4%</div>
                  <div style={{ fontSize: '11px', fontWeight: 600 }}>PASSED</div>
                </div>
                <div className="metric-card">
                  <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>SOA Exam P</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#16a34a' }}>97.8%</div>
                  <div style={{ fontSize: '11px', fontWeight: 600 }}>PASSED</div>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>Core Architecture</h3>
              <ul style={{ padding: 0, margin: 0, listStyle: 'none' }}>
                {[
                  'Based on Mistral-Small (22B) with specialized fine-tuning',
                  'QLoRA Training (r=64, alpha=128) on curated datasets',
                  'Actuarial Logic: Validated against SOA Exam P standards',
                  'Specialized in Ethics, Tax Law, and Financial Analysis',
                  'Zero-shot reasoning for complex inheritance scenarios'
                ].map((item, i) => (
                  <li key={i} style={{ 
                    fontSize: '14px', 
                    marginBottom: '8px', 
                    paddingLeft: '20px', 
                    position: 'relative',
                    color: '#444'
                  }}>
                    <span style={{ position: 'absolute', left: 0, top: '4px', width: '6px', height: '6px', background: '#000', borderRadius: '50%' }}></span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Right Column: Future Growth */}
          <section>
            <h2 style={{ 
              fontSize: '18px', 
              fontWeight: 800, 
              textTransform: 'uppercase', 
              letterSpacing: '1px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: '#2563eb'
            }}>
              <TrendingUp size={20} /> H200 Evolution (3-6 Months)
            </h2>

            <div style={{ 
              background: '#eff6ff', 
              border: '1px solid #dbeafe', 
              borderRadius: '8px', 
              padding: '16px', 
              marginBottom: '24px' 
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Zap size={16} color="#2563eb" />
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#2563eb', textTransform: 'uppercase' }}>Hardware Acceleration</span>
              </div>
              <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.4', color: '#1e40af' }}>
                Transitioning to NVIDIA H200 infrastructure (141GB HBM3e) unlocks massive bandwidth (4.8TB/s) for handling entire legal corpuses in-context.
              </p>
            </div>

            <div className="growth-item">
              <Database size={20} color="#666" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: 700 }}>Total Context Mastery</h4>
                <p style={{ margin: 0, fontSize: '13px', color: '#666', lineHeight: '1.4' }}>
                  Expansion to &gt;1M token context window allows loading full client financial history, global tax codes, and case law simultaneously for "hallucination-free" advising.
                </p>
              </div>
            </div>

            <div className="growth-item">
              <Brain size={20} color="#666" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: 700 }}>Actuarial Realism</h4>
                <p style={{ margin: 0, fontSize: '13px', color: '#666', lineHeight: '1.4' }}>
                  Integration with Morbid X402 protocol for real-time risk pricing and life expectancy modeling, moving from static tables to dynamic, personalized predictions.
                </p>
              </div>
            </div>

            <div className="growth-item">
              <Zap size={20} color="#666" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: 700 }}>Real-Time Inference</h4>
                <p style={{ margin: 0, fontSize: '13px', color: '#666', lineHeight: '1.4' }}>
                  Sub-50ms latency enabling conversational voice interfaces and instant market reaction capabilities for active portfolio management.
                </p>
              </div>
            </div>

            <div style={{ marginTop: '24px', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: 700 }}>Target Benchmarks</h4>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '11px', background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px', fontWeight: 600 }}>CFA Level 3: 95%+</span>
                <span style={{ fontSize: '11px', background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px', fontWeight: 600 }}>Multi-Jurisdictional Law</span>
                <span style={{ fontSize: '11px', background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px', fontWeight: 600 }}>Live Market Alpha</span>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer style={{ 
          marginTop: '60px', 
          borderTop: '2px solid #000', 
          paddingTop: '16px', 
          display: 'flex', 
          justifyContent: 'space-between',
          fontSize: '12px',
          color: '#666'
        }}>
          <div>Generated by HEIR.ES Platform</div>
          <div>CONFIDENTIAL - INTERNAL USE ONLY</div>
        </footer>
      </div>
    </div>
  );
}
