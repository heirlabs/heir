import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TrendingUp, Lock, Sparkles, ArrowRight, Zap, Bot, LayoutGrid, Wallet } from 'lucide-react';
import ChainSelector from './ChainSelector';

/**
 * WealthGrowthCard - Entry point CTA for transitioning from "Secure Wealth" to "Grow Wealth"
 * 
 * Shows after user has set up their estate/trust and is ready to explore growth options.
 * Features:
 * - Multi-chain support (Solana/Base)
 * - Staking preview
 * - AI Agent collaboration teaser
 * - Link to full growth dashboard
 */
export default function WealthGrowthCard({ 
  hasEstate = false, 
  estateValue = 0,
  onGetStarted 
}) {
  const navigate = useNavigate();
  const [selectedChain, setSelectedChain] = useState('solana');
  const [isHovered, setIsHovered] = useState(false);

  // Sample growth stats (would come from DeFAI API)
  const growthStats = {
    solana: {
      stakingAPY: '0.75%',
      aiAgentROI: '+12.3%',
      totalStaked: '2.4M',
      activeAgents: 847
    },
    base: {
      stakingAPY: '0.65%',
      aiAgentROI: 'Coming Soon',
      totalStaked: '120K',
      activeAgents: 0
    }
  };

  const stats = growthStats[selectedChain];

  const features = [
    {
      icon: <Wallet size={20} />,
      title: 'Staking Rewards',
      description: `Earn ${stats.stakingAPY} APY on your $HEIR tokens`,
      available: true
    },
    {
      icon: <Bot size={20} />,
      title: 'AI Agent Trading',
      description: selectedChain === 'solana' ? 'Collaborate with DEFAIza for joint trading' : 'Coming soon to Base',
      available: selectedChain === 'solana'
    },
    {
      icon: <LayoutGrid size={20} />,
      title: 'Element Workspace',
      description: 'Build custom DeFi dashboards',
      available: selectedChain === 'solana'
    }
  ];

  if (!hasEstate) {
    // Locked state - user needs to create estate first
    return (
      <div style={{
        background: 'linear-gradient(135deg, rgba(207,181,59,0.05) 0%, rgba(30,30,30,1) 100%)',
        borderRadius: '16px',
        border: '1px solid rgba(207,181,59,0.2)',
        padding: '2rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at top right, rgba(207,181,59,0.1), transparent 60%)',
          pointerEvents: 'none'
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.75rem',
            marginBottom: '1rem'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'rgba(207,181,59,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Lock size={24} style={{ color: '#cfb53b' }} />
            </div>
            <div>
              <h3 style={{ 
                margin: 0, 
                color: 'var(--color-text)', 
                fontSize: '1.25rem',
                fontWeight: 600
              }}>
                Unlock Wealth Growth
              </h3>
              <p style={{ 
                margin: 0, 
                color: 'var(--color-text-muted)', 
                fontSize: '0.875rem' 
              }}>
                Create your estate first to access growth features
              </p>
            </div>
          </div>

          <p style={{ 
            color: 'var(--color-text)', 
            fontSize: '0.95rem',
            lineHeight: 1.6,
            marginBottom: '1.5rem'
          }}>
            After securing your wealth with an inheritance plan, you can grow it with 
            AI-powered trading, staking rewards, and DeFi elements.
          </p>

          <Link
            to="/estate/new"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1.5rem',
              background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
              color: '#000',
              borderRadius: '10px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
              transition: 'all 0.2s ease'
            }}
          >
            Create Estate First
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    );
  }

  // Unlocked state - show growth options
  return (
    <div 
      style={{
        background: 'linear-gradient(135deg, rgba(20,241,149,0.08) 0%, rgba(153,69,255,0.08) 100%)',
        borderRadius: '16px',
        border: '1px solid rgba(20,241,149,0.2)',
        padding: '2rem',
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        transform: isHovered ? 'translateY(-2px)' : 'none',
        boxShadow: isHovered ? '0 20px 40px rgba(20,241,149,0.1)' : 'none'
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'radial-gradient(circle at top right, rgba(20,241,149,0.15), transparent 60%)',
        pointerEvents: 'none'
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.75rem'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(20,241,149,0.2), rgba(153,69,255,0.2))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <TrendingUp size={24} style={{ color: '#14F195' }} />
            </div>
            <div>
              <h3 style={{ 
                margin: 0, 
                color: 'var(--color-text)', 
                fontSize: '1.25rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                Grow Your Estate
                <Sparkles size={16} style={{ color: '#14F195' }} />
              </h3>
              <p style={{ 
                margin: 0, 
                color: 'var(--color-text-muted)', 
                fontSize: '0.875rem' 
              }}>
                Your estate is secured. Now make it grow.
              </p>
            </div>
          </div>
          
          <ChainSelector
            selectedChain={selectedChain}
            onChainChange={setSelectedChain}
            compact
          />
        </div>

        {/* Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}>
          <StatBox 
            label="Staking APY" 
            value={stats.stakingAPY} 
            highlight 
          />
          <StatBox 
            label="AI Agent ROI" 
            value={stats.aiAgentROI}
            comingSoon={selectedChain === 'base'}
          />
          <StatBox 
            label="Total Staked" 
            value={`$${stats.totalStaked}`} 
          />
        </div>

        {/* Features */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          marginBottom: '1.5rem'
        }}>
          {features.map((feature, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem',
                background: 'var(--color-surface)',
                borderRadius: '10px',
                opacity: feature.available ? 1 : 0.5
              }}
            >
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: feature.available ? 'rgba(20,241,149,0.1)' : 'var(--color-surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: feature.available ? '#14F195' : 'var(--color-text-muted)'
              }}>
                {feature.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ 
                  color: 'var(--color-text)', 
                  fontWeight: 500,
                  fontSize: '0.9rem'
                }}>
                  {feature.title}
                </div>
                <div style={{ 
                  color: 'var(--color-text-muted)', 
                  fontSize: '0.8rem' 
                }}>
                  {feature.description}
                </div>
              </div>
              {!feature.available && (
                <span style={{
                  fontSize: '0.7rem',
                  padding: '2px 8px',
                  background: 'var(--color-surface)',
                  borderRadius: '4px',
                  color: 'var(--color-text-muted)'
                }}>
                  Soon
                </span>
              )}
            </div>
          ))}
        </div>

        {/* CTA */}
        <button
          onClick={() => navigate('/grow')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            padding: '1rem',
            background: 'linear-gradient(135deg, #14F195 0%, #9945FF 100%)',
            color: '#000',
            border: 'none',
            borderRadius: '12px',
            fontWeight: 600,
            fontSize: '1rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <Zap size={20} />
          Start Growing
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

function StatBox({ label, value, highlight = false, comingSoon = false }) {
  return (
    <div style={{
      padding: '1rem',
      background: highlight ? 'rgba(20,241,149,0.1)' : 'var(--color-surface)',
      borderRadius: '10px',
      border: highlight ? '1px solid rgba(20,241,149,0.2)' : '1px solid var(--color-border)'
    }}>
      <div style={{ 
        color: 'var(--color-text-muted)', 
        fontSize: '0.75rem',
        marginBottom: '0.25rem',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
      }}>
        {label}
      </div>
      <div style={{ 
        color: highlight ? '#14F195' : '#fff',
        fontSize: '1.25rem',
        fontWeight: 600,
        opacity: comingSoon ? 0.5 : 1
      }}>
        {value}
      </div>
    </div>
  );
}
