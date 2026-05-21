import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Bot, Shield, Zap, Settings, TrendingUp, AlertTriangle } from 'lucide-react';
import { AIAgentStatus, ChainSelector, CHAINS } from '../../components/growth';
import { VaultService } from '../../services/vault';

/**
 * AI Agent Page
 * Full AI agent collaboration interface
 */

const STRATEGIES = {
  conservative: {
    name: 'Conservative',
    description: 'Lower risk with steady, consistent returns. Best for wealth preservation.',
    targetAPY: '5-15%',
    riskLevel: 1,
    color: '#4CAF50',
    details: [
      'Focus on stablecoin yields',
      'Minimal exposure to volatile assets',
      'Daily rebalancing',
      'Maximum 10% drawdown protection'
    ]
  },
  balanced: {
    name: 'Balanced',
    description: 'Moderate risk/reward balance. Good for long-term growth.',
    targetAPY: '15-30%',
    riskLevel: 2,
    color: '#FF9800',
    details: [
      'Mix of stable and growth assets',
      'Weekly rebalancing',
      'Market timing strategies',
      'Maximum 25% drawdown protection'
    ]
  },
  aggressive: {
    name: 'Aggressive',
    description: 'Higher risk for higher potential returns. For experienced users.',
    targetAPY: '30-60%',
    riskLevel: 3,
    color: '#F44336',
    details: [
      'Active trading strategies',
      'Leverage up to 2x',
      'Memecoin exposure',
      'Maximum 50% drawdown protection'
    ]
  }
};

export default function AgentPage() {
  const location = useLocation();
  const isSetup = location.pathname.includes('/setup');
  const [selectedChain, setSelectedChain] = useState('solana');
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [step, setStep] = useState(1);
  const user = VaultService.user;

  if (selectedChain !== 'solana') {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        padding: '2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          textAlign: 'center',
          maxWidth: '400px'
        }}>
          <Bot size={64} style={{ color: 'var(--color-text-subtle)', marginBottom: '1.5rem' }} />
          <h2 style={{ color: 'var(--color-text)', marginBottom: '0.5rem' }}>Coming to Base Soon</h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
            AI Agent collaboration is currently only available on Solana. 
            Base support is coming soon.
          </p>
          <button
            onClick={() => setSelectedChain('solana')}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'linear-gradient(135deg, #9945FF, #14F195)',
              border: 'none',
              borderRadius: '10px',
              color: 'var(--color-text)',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Switch to Solana
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      padding: '2rem'
    }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <Link 
            to="/grow" 
            style={{ 
              color: 'var(--color-text-muted)', 
              textDecoration: 'none',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              marginBottom: '1rem'
            }}
          >
            <ArrowLeft size={16} />
            Back to Growth Hub
          </Link>
          
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div>
              <h1 style={{ 
                margin: 0, 
                color: 'var(--color-text)', 
                fontSize: '2rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}>
                <Bot size={28} style={{ color: '#9945FF' }} />
                AI Agent Collaboration
              </h1>
              <p style={{ 
                margin: '0.5rem 0 0', 
                color: 'var(--color-text-muted)'
              }}>
                Partner with DEFAIza for intelligent joint trading
              </p>
            </div>
            
            <ChainSelector 
              selectedChain={selectedChain}
              onChainChange={setSelectedChain}
              compact
            />
          </div>
        </div>

        {isSetup ? (
          // Setup Flow
          <div>
            {/* Progress Steps */}
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '1rem',
              marginBottom: '2rem'
            }}>
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: step >= s ? 'linear-gradient(135deg, #9945FF, #14F195)' : 'var(--color-surface)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: step >= s ? '#fff' : 'var(--color-text-muted)',
                    fontWeight: 600,
                    fontSize: '0.9rem'
                  }}>
                    {s}
                  </div>
                  <span style={{ 
                    color: step >= s ? '#fff' : 'var(--color-text-muted)',
                    fontSize: '0.85rem'
                  }}>
                    {s === 1 ? 'Strategy' : s === 2 ? 'Capital' : 'Confirm'}
                  </span>
                  {s < 3 && (
                    <div style={{
                      width: '40px',
                      height: '2px',
                      background: step > s ? '#9945FF' : 'var(--color-surface)'
                    }} />
                  )}
                </div>
              ))}
            </div>

            {step === 1 && (
              <div>
                <h2 style={{ color: 'var(--color-text)', fontSize: '1.5rem', marginBottom: '1rem', textAlign: 'center' }}>
                  Choose Your Trading Strategy
                </h2>
                <p style={{ 
                  color: 'var(--color-text-muted)', 
                  textAlign: 'center',
                  marginBottom: '2rem'
                }}>
                  Select a risk profile that matches your investment goals
                </p>

                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                  gap: '1rem'
                }}>
                  {Object.entries(STRATEGIES).map(([key, strategy]) => (
                    <div
                      key={key}
                      onClick={() => setSelectedStrategy(key)}
                      style={{
                        padding: '1.5rem',
                        background: selectedStrategy === key 
                          ? `${strategy.color}15` 
                          : 'var(--color-surface)',
                        borderRadius: '16px',
                        border: selectedStrategy === key 
                          ? `2px solid ${strategy.color}` 
                          : '2px solid var(--color-border)',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: '1rem'
                      }}>
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: `${strategy.color}20`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <Shield size={20} style={{ color: strategy.color }} />
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {[1, 2, 3].map((level) => (
                            <div
                              key={level}
                              style={{
                                width: '8px',
                                height: '20px',
                                borderRadius: '2px',
                                background: level <= strategy.riskLevel 
                                  ? strategy.color 
                                  : 'var(--color-surface)'
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <h3 style={{ color: 'var(--color-text)', margin: '0 0 0.5rem', fontSize: '1.1rem' }}>
                        {strategy.name}
                      </h3>
                      <p style={{ 
                        color: 'var(--color-text-muted)', 
                        fontSize: '0.85rem',
                        marginBottom: '1rem',
                        lineHeight: 1.5
                      }}>
                        {strategy.description}
                      </p>

                      <div style={{
                        padding: '0.75rem',
                        background: 'var(--color-surface)',
                        borderRadius: '8px',
                        marginBottom: '1rem'
                      }}>
                        <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                          Target APY
                        </div>
                        <div style={{ color: strategy.color, fontWeight: 600, fontSize: '1.25rem' }}>
                          {strategy.targetAPY}
                        </div>
                      </div>

                      <ul style={{ 
                        margin: 0, 
                        padding: '0 0 0 1rem',
                        color: 'var(--color-text-muted)',
                        fontSize: '0.8rem'
                      }}>
                        {strategy.details.map((detail, idx) => (
                          <li key={idx} style={{ marginBottom: '0.25rem' }}>{detail}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'center',
                  marginTop: '2rem'
                }}>
                  <button
                    onClick={() => selectedStrategy && setStep(2)}
                    disabled={!selectedStrategy}
                    style={{
                      padding: '1rem 3rem',
                      background: selectedStrategy 
                        ? 'linear-gradient(135deg, #9945FF, #14F195)'
                        : 'var(--color-surface)',
                      border: 'none',
                      borderRadius: '12px',
                      color: selectedStrategy ? '#fff' : 'var(--color-text-subtle)',
                      fontWeight: 600,
                      cursor: selectedStrategy ? 'pointer' : 'not-allowed',
                      fontSize: '1rem'
                    }}
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div style={{ maxWidth: '500px', margin: '0 auto' }}>
                <h2 style={{ color: 'var(--color-text)', fontSize: '1.5rem', marginBottom: '2rem', textAlign: 'center' }}>
                  Set Initial Capital
                </h2>

                <div style={{
                  padding: '1.5rem',
                  background: 'var(--color-surface)',
                  borderRadius: '16px',
                  border: '1px solid var(--color-border)',
                  marginBottom: '1.5rem'
                }}>
                  <label style={{ 
                    display: 'block', 
                    color: 'var(--color-text-muted)', 
                    fontSize: '0.85rem',
                    marginBottom: '0.5rem'
                  }}>
                    Amount to allocate to joint account
                  </label>
                  <input
                    type="number"
                    placeholder="0.00"
                    style={{
                      width: '100%',
                      padding: '1rem',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '10px',
                      color: 'var(--color-text)',
                      fontSize: '1.5rem',
                      outline: 'none'
                    }}
                  />
                  <div style={{ 
                    color: 'var(--color-text-muted)', 
                    fontSize: '0.8rem',
                    marginTop: '0.5rem'
                  }}>
                    Available: 0 SOL
                  </div>
                </div>

                <div style={{
                  padding: '1rem',
                  background: 'rgba(255,193,7,0.1)',
                  borderRadius: '10px',
                  border: '1px solid rgba(255,193,7,0.2)',
                  display: 'flex',
                  gap: '0.75rem',
                  marginBottom: '2rem'
                }}>
                  <AlertTriangle size={20} style={{ color: '#FFC107', flexShrink: 0 }} />
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                    Only allocate funds you can afford to risk. AI trading carries inherent risks.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button
                    onClick={() => setStep(1)}
                    style={{
                      flex: 1,
                      padding: '1rem',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '12px',
                      color: 'var(--color-text)',
                      fontWeight: 500,
                      cursor: 'pointer'
                    }}
                  >
                    Back
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    style={{
                      flex: 2,
                      padding: '1rem',
                      background: 'linear-gradient(135deg, #9945FF, #14F195)',
                      border: 'none',
                      borderRadius: '12px',
                      color: 'var(--color-text)',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div style={{ maxWidth: '500px', margin: '0 auto', textAlign: 'center' }}>
                <div style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '20px',
                  background: 'linear-gradient(135deg, #9945FF, #14F195)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.5rem'
                }}>
                  <Zap size={40} style={{ color: 'var(--color-text)' }} />
                </div>

                <h2 style={{ color: 'var(--color-text)', fontSize: '1.5rem', marginBottom: '0.5rem' }}>
                  Ready to Activate DEFAIza
                </h2>
                <p style={{ 
                  color: 'var(--color-text-muted)', 
                  marginBottom: '2rem'
                }}>
                  Review your settings and confirm to start AI collaboration
                </p>

                <div style={{
                  padding: '1.5rem',
                  background: 'var(--color-surface)',
                  borderRadius: '16px',
                  border: '1px solid var(--color-border)',
                  textAlign: 'left',
                  marginBottom: '2rem'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    paddingBottom: '1rem',
                    borderBottom: '1px solid var(--color-border)',
                    marginBottom: '1rem'
                  }}>
                    <span style={{ color: 'var(--color-text-muted)' }}>Strategy</span>
                    <span style={{ color: STRATEGIES[selectedStrategy]?.color, fontWeight: 600 }}>
                      {STRATEGIES[selectedStrategy]?.name}
                    </span>
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    paddingBottom: '1rem',
                    borderBottom: '1px solid var(--color-border)',
                    marginBottom: '1rem'
                  }}>
                    <span style={{ color: 'var(--color-text-muted)' }}>Target APY</span>
                    <span style={{ color: 'var(--color-text)', fontWeight: 600 }}>
                      {STRATEGIES[selectedStrategy]?.targetAPY}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-muted)' }}>Chain</span>
                    <span style={{ color: 'var(--color-text)', fontWeight: 600 }}>Solana</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button
                    onClick={() => setStep(2)}
                    style={{
                      flex: 1,
                      padding: '1rem',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '12px',
                      color: 'var(--color-text)',
                      fontWeight: 500,
                      cursor: 'pointer'
                    }}
                  >
                    Back
                  </button>
                  <button
                    style={{
                      flex: 2,
                      padding: '1rem',
                      background: 'linear-gradient(135deg, #9945FF, #14F195)',
                      border: 'none',
                      borderRadius: '12px',
                      color: 'var(--color-text)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <Bot size={20} />
                    Activate DEFAIza
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          // Agent Status View
          <AIAgentStatus 
            walletAddress={user?.wallets?.[0]?.address}
            onSetupAgent={() => window.location.href = '/grow/agent/setup'}
            onManageAgent={() => console.log('Manage agent')}
          />
        )}
      </div>
    </div>
  );
}
