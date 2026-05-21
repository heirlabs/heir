import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  TrendingUp, Wallet, Bot, LayoutGrid, ArrowRight, 
  Shield, Sparkles, ChevronRight, ExternalLink,
  Zap, Lock, Check
} from 'lucide-react';
import { ChainSelector, StakingWidget, AIAgentStatus, CHAINS } from '../../components/growth';
import { defaiService } from '../../services/defaiIntegration';
import { VaultService } from '../../services/vault';

/**
 * Growth Landing Page
 * 
 * Main hub for wealth growth features after users have secured their estate.
 * Provides access to:
 * - Multi-chain staking
 * - AI agent collaboration
 * - Element workspace
 * - Portfolio overview
 */
export default function GrowthLanding() {
  const navigate = useNavigate();
  const [selectedChain, setSelectedChain] = useState('solana');
  const [hasEstate, setHasEstate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [positions, setPositions] = useState(null);
  const [platformStatus, setPlatformStatus] = useState(null);

  const user = VaultService.user;

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Check if user has estate
        if (user?.wallets?.length > 0) {
          const verification = await defaiService.verifyEstate(
            selectedChain, 
            user.wallets[0].address
          );
          setHasEstate(verification.hasEstate);
        }

        // Get platform status
        const status = await defaiService.getStatus();
        setPlatformStatus(status.integration);

        // Get positions if wallet connected
        if (user?.wallets?.length > 0) {
          const positionsData = await defaiService.getPositions(user.wallets[0].address);
          setPositions(positionsData.positions);
        }
      } catch (error) {
        console.error('Error loading growth data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [selectedChain, user]);

  const chain = CHAINS[selectedChain];

  const features = [
    {
      id: 'staking',
      title: 'Staking Rewards',
      description: 'Earn passive income with tiered APY rates on your $HEIR tokens',
      icon: <Wallet size={24} />,
      stats: positions?.[selectedChain]?.staking?.stakedAmount > 0 ? {
        label: 'Currently Staked',
        value: defaiService.formatAmount(positions[selectedChain].staking.stakedAmount) + ' HEIR'
      } : {
        label: 'Top APY',
        value: selectedChain === 'solana' ? '1.0%' : '0.85%'
      },
      available: true,
      action: () => navigate('/grow/staking'),
      color: '#14F195'
    },
    {
      id: 'ai-agent',
      title: 'AI Agent Trading',
      description: 'Partner with DEFAIza for intelligent joint trading strategies',
      icon: <Bot size={24} />,
      stats: positions?.solana?.aiAgent?.connected ? {
        label: 'ROI',
        value: `+${positions.solana.aiAgent.totalProfit / positions.solana.aiAgent.jointAccountValue * 100}%`
      } : {
        label: 'Target APY',
        value: '15-30%'
      },
      available: selectedChain === 'solana',
      action: () => navigate('/grow/agent'),
      color: '#9945FF'
    },
    {
      id: 'workspace',
      title: 'Element Workspace',
      description: 'Build custom DeFi dashboards with modular elements',
      icon: <LayoutGrid size={24} />,
      stats: {
        label: 'Elements',
        value: '100+'
      },
      available: selectedChain === 'solana',
      action: () => navigate('/grow/workspace'),
      color: '#FF6B6B'
    },
    {
      id: 'portfolio',
      title: 'Unified Portfolio',
      description: 'View all your positions across Solana and Base',
      icon: <TrendingUp size={24} />,
      stats: {
        label: 'Chains',
        value: '2'
      },
      available: true,
      action: () => navigate('/grow/portfolio'),
      color: '#00D4FF'
    }
  ];

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '3px solid rgba(20,241,149,0.3)',
          borderTopColor: '#14F195',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      padding: '2rem'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <Link 
            to="/estate" 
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
            ← Back to Estate Dashboard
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
                fontSize: '2.5rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}>
                Grow Your Estate
                <Sparkles size={28} style={{ color: '#14F195' }} />
              </h1>
              <p style={{ 
                margin: '0.5rem 0 0', 
                color: 'var(--color-text-muted)',
                fontSize: '1.1rem'
              }}>
                Your estate is secured. Now make it grow with AI-powered DeFi.
              </p>
            </div>
            
            <ChainSelector 
              selectedChain={selectedChain}
              onChainChange={setSelectedChain}
              showFeatures={false}
            />
          </div>
        </div>

        {/* Estate Requirement Check */}
        {!hasEstate && (
          <div style={{
            padding: '1.5rem',
            background: 'rgba(255,193,7,0.1)',
            border: '1px solid rgba(255,193,7,0.3)',
            borderRadius: '12px',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Lock size={24} style={{ color: '#FFC107' }} />
              <div>
                <div style={{ color: 'var(--color-text)', fontWeight: 600 }}>Estate Required</div>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                  Create an estate first to unlock all growth features
                </div>
              </div>
            </div>
            <Link
              to="/estate/new"
              style={{
                padding: '0.75rem 1.5rem',
                background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
                color: '#000',
                borderRadius: '10px',
                textDecoration: 'none',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              Create Estate
              <ArrowRight size={18} />
            </Link>
          </div>
        )}

        {/* Quick Stats */}
        {positions && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem',
            marginBottom: '2rem'
          }}>
            <StatCard 
              label="Total Staked"
              value={`${defaiService.formatAmount(
                (positions.solana?.staking?.stakedAmount || 0) + 
                (positions.base?.staking?.stakedAmount || 0)
              )} HEIR`}
              change="+2.4%"
              positive
            />
            <StatCard 
              label="Pending Rewards"
              value={`${defaiService.formatAmount(
                (positions.solana?.staking?.pendingRewards || 0) + 
                (positions.base?.staking?.pendingRewards || 0)
              )} HEIR`}
              change="+$127"
              positive
            />
            <StatCard 
              label="AI Agent Profit"
              value={`$${(positions.solana?.aiAgent?.totalProfit || 0).toLocaleString()}`}
              change={`+${positions.solana?.aiAgent?.profitPercent || 0}%`}
              positive={(positions.solana?.aiAgent?.totalProfit || 0) >= 0}
            />
          </div>
        )}

        {/* Feature Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          {features.map((feature) => (
            <FeatureCard 
              key={feature.id}
              {...feature}
              disabled={!feature.available}
            />
          ))}
        </div>

        {/* AI Agent Section (Solana only) */}
        {selectedChain === 'solana' && (
          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ 
              color: 'var(--color-text)', 
              fontSize: '1.5rem', 
              marginBottom: '1rem',
              fontWeight: 600
            }}>
              AI Collaboration
            </h2>
            <AIAgentStatus 
              walletAddress={user?.wallets?.[0]?.address}
              onSetupAgent={() => navigate('/grow/agent/setup')}
              onManageAgent={() => navigate('/grow/agent')}
            />
          </div>
        )}

        {/* Staking Preview */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '1rem'
          }}>
            <h2 style={{ color: 'var(--color-text)', fontSize: '1.5rem', margin: 0, fontWeight: 600 }}>
              Staking Overview
            </h2>
            <Link
              to="/grow/staking"
              style={{
                color: chain.color,
                textDecoration: 'none',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}
            >
              View All <ChevronRight size={16} />
            </Link>
          </div>
          <StakingWidget 
            walletAddress={user?.wallets?.[0]?.address}
            onStake={() => navigate('/grow/staking')}
            onUnstake={() => navigate('/grow/staking')}
          />
        </div>

        {/* Chain Comparison */}
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '16px',
          border: '1px solid var(--color-border)',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          <h2 style={{ color: 'var(--color-text)', fontSize: '1.25rem', margin: '0 0 1rem', fontWeight: 600 }}>
            Chain Comparison
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '0.5rem'
          }}>
            <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', fontWeight: 500 }}>Feature</div>
            <div style={{ color: '#9945FF', fontSize: '0.85rem', fontWeight: 500, textAlign: 'center' }}>Solana</div>
            <div style={{ color: '#0052FF', fontSize: '0.85rem', fontWeight: 500, textAlign: 'center' }}>Base</div>
            
            {[
              { name: 'Staking', solana: true, base: true },
              { name: 'Estate NFTs', solana: true, base: true },
              { name: 'AI Agent Trading', solana: true, base: false },
              { name: 'Element Workspace', solana: true, base: false },
              { name: 'Token Swap', solana: true, base: 'soon' },
            ].map((row, idx) => (
              <React.Fragment key={idx}>
                <div style={{ color: 'var(--color-text)', fontSize: '0.9rem', padding: '0.75rem 0', borderTop: '1px solid var(--color-border)' }}>
                  {row.name}
                </div>
                <div style={{ textAlign: 'center', padding: '0.75rem 0', borderTop: '1px solid var(--color-border)' }}>
                  {row.solana === true ? <Check size={18} style={{ color: '#14F195' }} /> : 
                   row.solana === 'soon' ? <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>Soon</span> : null}
                </div>
                <div style={{ textAlign: 'center', padding: '0.75rem 0', borderTop: '1px solid var(--color-border)' }}>
                  {row.base === true ? <Check size={18} style={{ color: '#14F195' }} /> : 
                   row.base === 'soon' ? <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>Soon</span> : 
                   <span style={{ color: 'var(--color-text-subtle)' }}>—</span>}
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* CTA Footer */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(20,241,149,0.1), rgba(153,69,255,0.1))',
          borderRadius: '16px',
          border: '1px solid rgba(20,241,149,0.2)',
          padding: '2rem',
          textAlign: 'center'
        }}>
          <h3 style={{ color: 'var(--color-text)', fontSize: '1.5rem', margin: '0 0 0.5rem' }}>
            Ready to grow your wealth?
          </h3>
          <p style={{ color: 'var(--color-text-muted)', margin: '0 0 1.5rem' }}>
            Start with staking or set up AI collaboration for automated growth
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/grow/staking')}
              style={{
                padding: '1rem 2rem',
                background: 'linear-gradient(135deg, #14F195, #00D4FF)',
                border: 'none',
                borderRadius: '12px',
                color: '#000',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <Wallet size={20} />
              Start Staking
            </button>
            {selectedChain === 'solana' && (
              <button
                onClick={() => navigate('/grow/agent')}
                style={{
                  padding: '1rem 2rem',
                  background: 'transparent',
                  border: '2px solid rgba(153,69,255,0.5)',
                  borderRadius: '12px',
                  color: 'var(--color-text)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Bot size={20} />
                Set Up AI Agent
              </button>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function StatCard({ label, value, change, positive }) {
  return (
    <div style={{
      padding: '1.25rem',
      background: 'var(--color-surface)',
      borderRadius: '12px',
      border: '1px solid var(--color-border)'
    }}>
      <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
        {label}
      </div>
      <div style={{ color: 'var(--color-text)', fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.25rem' }}>
        {value}
      </div>
      {change && (
        <div style={{ 
          color: positive ? '#14F195' : '#F44336', 
          fontSize: '0.85rem',
          fontWeight: 500
        }}>
          {change}
        </div>
      )}
    </div>
  );
}

function FeatureCard({ title, description, icon, stats, available, action, color, disabled }) {
  return (
    <div
      onClick={disabled ? undefined : action}
      style={{
        padding: '1.5rem',
        background: disabled ? 'var(--color-surface)' : 'var(--color-surface)',
        borderRadius: '16px',
        border: `1px solid ${disabled ? 'var(--color-surface)' : 'var(--color-surface)'}`,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'all 0.3s ease',
        position: 'relative',
        overflow: 'hidden'
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.currentTarget.style.transform = 'translateY(-4px)';
          e.currentTarget.style.boxShadow = `0 20px 40px ${color}20`;
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <div style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '150px',
        height: '150px',
        background: `radial-gradient(circle, ${color}15, transparent 70%)`,
        pointerEvents: 'none'
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          background: `${color}20`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: color,
          marginBottom: '1rem'
        }}>
          {icon}
        </div>

        <h3 style={{ margin: '0 0 0.5rem', color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600 }}>
          {title}
        </h3>
        <p style={{ 
          margin: '0 0 1rem', 
          color: 'var(--color-text-muted)', 
          fontSize: '0.9rem',
          lineHeight: 1.5
        }}>
          {description}
        </p>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: '1rem',
          borderTop: '1px solid var(--color-border)'
        }}>
          <div>
            <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>{stats.label}</div>
            <div style={{ color: 'var(--color-text)', fontWeight: 600 }}>{stats.value}</div>
          </div>
          {!disabled && (
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: `${color}20`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <ArrowRight size={16} style={{ color }} />
            </div>
          )}
          {disabled && (
            <span style={{
              fontSize: '0.75rem',
              padding: '4px 8px',
              background: 'var(--color-surface)',
              borderRadius: '4px',
              color: 'var(--color-text-muted)'
            }}>
              Coming Soon
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
