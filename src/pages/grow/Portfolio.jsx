import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, TrendingUp, Wallet, Bot, PieChart, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { ChainSelector, CHAINS } from '../../components/growth';
import { defaiService } from '../../services/defaiIntegration';
import { VaultService } from '../../services/vault';

/**
 * Portfolio Page
 * Unified view of all positions across Solana and Base
 */
export default function PortfolioPage() {
  const [positions, setPositions] = useState(null);
  const [loading, setLoading] = useState(true);
  const user = VaultService.user;

  useEffect(() => {
    const fetchPositions = async () => {
      setLoading(true);
      try {
        if (user?.wallets?.[0]?.address) {
          const data = await defaiService.getPositions(user.wallets[0].address);
          setPositions(data.positions);
        }
      } catch (error) {
        console.error('Error fetching positions:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPositions();
  }, [user]);

  const totalValue = positions ? 
    (positions.solana?.staking?.stakedAmount || 0) + 
    (positions.base?.staking?.stakedAmount || 0) +
    (positions.solana?.aiAgent?.jointAccountValue || 0) : 0;

  const totalRewards = positions ?
    (positions.solana?.staking?.pendingRewards || 0) +
    (positions.base?.staking?.pendingRewards || 0) +
    (positions.solana?.aiAgent?.totalProfit || 0) : 0;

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
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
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
          
          <h1 style={{ 
            margin: 0, 
            color: 'var(--color-text)', 
            fontSize: '2rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <PieChart size={28} style={{ color: '#00D4FF' }} />
            Unified Portfolio
          </h1>
          <p style={{ 
            margin: '0.5rem 0 0', 
            color: 'var(--color-text-muted)'
          }}>
            All your positions across Solana and Base in one view
          </p>
        </div>

        {/* Summary Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          <SummaryCard 
            label="Total Value Locked"
            value={`${defaiService.formatAmount(totalValue)} HEIR`}
            subValue={`~$${(totalValue * 0.00004).toLocaleString()}`}
            color="#14F195"
          />
          <SummaryCard 
            label="Total Rewards"
            value={`+${defaiService.formatAmount(totalRewards)} HEIR`}
            subValue="Across all chains"
            color="#9945FF"
            positive
          />
          <SummaryCard 
            label="Active Chains"
            value="2"
            subValue="Solana, Base"
            color="#00D4FF"
          />
        </div>

        {/* Chain Breakdown */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
          gap: '1.5rem'
        }}>
          {/* Solana Positions */}
          <ChainCard 
            chain={CHAINS.solana}
            positions={positions?.solana}
          />

          {/* Base Positions */}
          <ChainCard 
            chain={CHAINS.base}
            positions={positions?.base}
          />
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

function SummaryCard({ label, value, subValue, color, positive }) {
  return (
    <div style={{
      padding: '1.5rem',
      background: 'var(--color-surface)',
      borderRadius: '16px',
      border: '1px solid var(--color-border)'
    }}>
      <div style={{ 
        color: 'var(--color-text-muted)', 
        fontSize: '0.85rem',
        marginBottom: '0.5rem'
      }}>
        {label}
      </div>
      <div style={{ 
        color: positive ? '#14F195' : '#fff', 
        fontSize: '1.75rem',
        fontWeight: 700,
        marginBottom: '0.25rem'
      }}>
        {value}
      </div>
      <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
        {subValue}
      </div>
    </div>
  );
}

function ChainCard({ chain, positions }) {
  const hasPositions = positions?.staking?.stakedAmount > 0 || positions?.aiAgent?.connected;

  return (
    <div style={{
      background: 'var(--color-surface)',
      borderRadius: '16px',
      border: '1px solid var(--color-border)',
      overflow: 'hidden'
    }}>
      {/* Chain Header */}
      <div style={{
        padding: '1.25rem',
        background: `linear-gradient(135deg, ${chain.color}10, transparent)`,
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem'
      }}>
        <span style={{ fontSize: '1.5rem' }}>{chain.logo}</span>
        <div>
          <div style={{ color: 'var(--color-text)', fontWeight: 600 }}>{chain.name}</div>
          <div style={{ 
            color: chain.status === 'production' ? '#14F195' : 'var(--color-text-muted)',
            fontSize: '0.75rem'
          }}>
            {chain.status === 'production' ? 'Live' : 'Beta'}
          </div>
        </div>
      </div>

      <div style={{ padding: '1.25rem' }}>
        {!hasPositions ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '2rem',
            color: 'var(--color-text-muted)'
          }}>
            No active positions on {chain.name}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Staking Position */}
            {positions?.staking?.stakedAmount > 0 && (
              <PositionRow 
                icon={<Wallet size={18} />}
                label="Staking"
                value={`${(positions.staking.stakedAmount / 1000000).toFixed(1)}M HEIR`}
                subValue={`${positions.staking.tier} Tier • ${positions.staking.apy}% APY`}
                reward={`+${positions.staking.pendingRewards.toFixed(2)}`}
                color="#14F195"
              />
            )}

            {/* AI Agent Position */}
            {positions?.aiAgent?.connected && (
              <PositionRow 
                icon={<Bot size={18} />}
                label="AI Agent"
                value={`$${positions.aiAgent.jointAccountValue.toLocaleString()}`}
                subValue={`${positions.aiAgent.strategy} strategy`}
                reward={`+$${positions.aiAgent.totalProfit.toLocaleString()}`}
                positive={positions.aiAgent.totalProfit >= 0}
                color="#9945FF"
              />
            )}

            {/* Estate */}
            {positions?.estate?.hasEstate && (
              <PositionRow 
                icon={<TrendingUp size={18} />}
                label="Estate"
                value={`$${positions.estate.estateValue.toLocaleString()}`}
                subValue={`${positions.estate.beneficiaries} beneficiaries`}
                color="#00D4FF"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function PositionRow({ icon, label, value, subValue, reward, positive = true, color }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '1rem',
      background: 'var(--color-surface)',
      borderRadius: '10px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '8px',
          background: `${color}15`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: color
        }}>
          {icon}
        </div>
        <div>
          <div style={{ color: 'var(--color-text)', fontWeight: 500 }}>{label}</div>
          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>{subValue}</div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ color: 'var(--color-text)', fontWeight: 600 }}>{value}</div>
        {reward && (
          <div style={{ 
            color: positive ? '#14F195' : '#F44336', 
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '0.25rem'
          }}>
            {positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {reward}
          </div>
        )}
      </div>
    </div>
  );
}
