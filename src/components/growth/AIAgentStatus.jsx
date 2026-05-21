import React, { useState, useEffect } from 'react';
import { Bot, Activity, TrendingUp, TrendingDown, Shield, Zap, Settings, ArrowRight } from 'lucide-react';
import ChainSelector, { CHAINS } from './ChainSelector';

/**
 * AIAgentStatus - Shows DEFAIza AI agent collaboration status
 * 
 * Displays:
 * - AI agent connection status
 * - Joint account performance
 * - Current trading strategy
 * - Recent AI actions
 */

const STRATEGIES = {
  conservative: {
    name: 'Conservative',
    description: 'Lower risk, steady returns',
    targetAPY: '5-15%',
    riskLevel: 1,
    color: '#4CAF50'
  },
  balanced: {
    name: 'Balanced',
    description: 'Moderate risk/reward',
    targetAPY: '15-30%',
    riskLevel: 2,
    color: '#FF9800'
  },
  aggressive: {
    name: 'Aggressive',
    description: 'Higher risk, higher potential',
    targetAPY: '30-60%',
    riskLevel: 3,
    color: '#F44336'
  }
};

export default function AIAgentStatus({ 
  walletAddress,
  onSetupAgent,
  onManageAgent
}) {
  const [selectedChain, setSelectedChain] = useState('solana');
  const [agentStatus, setAgentStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const chain = CHAINS[selectedChain];

  useEffect(() => {
    const fetchAgentStatus = async () => {
      setLoading(true);
      await new Promise(r => setTimeout(r, 500));

      // Mock data - would come from DeFAI backend
      setAgentStatus({
        solana: {
          connected: true,
          agentName: 'DEFAIza',
          strategy: 'balanced',
          jointAccountValue: 45000,
          totalProfit: 3420,
          profitPercent: 8.2,
          lastAction: {
            type: 'trade',
            description: 'Rebalanced portfolio',
            timestamp: new Date(Date.now() - 3600000).toISOString()
          },
          recentActions: [
            { type: 'trade', description: 'Bought 1000 HEIR at $0.042', time: '2h ago', profit: 120 },
            { type: 'stake', description: 'Added to staking pool', time: '6h ago', profit: 0 },
            { type: 'trade', description: 'Sold 500 HEIR at $0.048', time: '1d ago', profit: 340 }
          ]
        },
        base: {
          connected: false,
          agentName: null,
          strategy: null
        }
      });
      setLoading(false);
    };

    fetchAgentStatus();
  }, [walletAddress, selectedChain]);

  const currentAgent = agentStatus?.[selectedChain];
  const strategy = currentAgent?.strategy ? STRATEGIES[currentAgent.strategy] : null;

  if (loading) {
    return (
      <div style={{
        padding: '1.5rem',
        background: 'var(--color-surface)',
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        minHeight: '200px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ 
          width: '40px', 
          height: '40px', 
          border: '3px solid rgba(153,69,255,0.3)',
          borderTopColor: '#9945FF',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
      </div>
    );
  }

  // Not connected - show setup CTA
  if (!currentAgent?.connected) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, rgba(153,69,255,0.08), rgba(20,241,149,0.08))',
        borderRadius: '16px',
        border: '1px solid rgba(153,69,255,0.2)',
        padding: '2rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          top: '-50%',
          right: '-20%',
          width: '300px',
          height: '300px',
          background: 'radial-gradient(circle, rgba(153,69,255,0.15), transparent 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '1.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #9945FF, #14F195)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Bot size={28} style={{ color: '#fff' }} />
              </div>
              <div>
                <h3 style={{ margin: 0, color: 'var(--color-text)', fontSize: '1.2rem', fontWeight: 600 }}>
                  AI Agent Collaboration
                </h3>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                  Partner with DEFAIza for intelligent trading
                </p>
              </div>
            </div>
            <ChainSelector selectedChain={selectedChain} onChainChange={setSelectedChain} compact />
          </div>

          {selectedChain === 'base' ? (
            <div style={{
              padding: '1.5rem',
              background: 'rgba(0,82,255,0.1)',
              borderRadius: '12px',
              textAlign: 'center'
            }}>
              <Bot size={32} style={{ color: '#0052FF', marginBottom: '0.75rem', opacity: 0.5 }} />
              <p style={{ color: 'var(--color-text)', marginBottom: 0 }}>
                AI Agent collaboration coming soon to Base
              </p>
            </div>
          ) : (
            <>
              <p style={{ 
                color: 'var(--color-text)', 
                fontSize: '0.95rem',
                lineHeight: 1.6,
                marginBottom: '1.5rem'
              }}>
                Agentic Symbiosis allows you to collaborate with an AI agent for joint trading.
                Set your risk tolerance and let DEFAIza help grow your portfolio.
              </p>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '0.75rem',
                marginBottom: '1.5rem'
              }}>
                {Object.entries(STRATEGIES).map(([key, strat]) => (
                  <div
                    key={key}
                    style={{
                      padding: '0.75rem',
                      background: 'var(--color-surface)',
                      borderRadius: '10px',
                      border: '1px solid var(--color-border)',
                      textAlign: 'center'
                    }}
                  >
                    <div style={{ 
                      color: strat.color, 
                      fontWeight: 600,
                      fontSize: '0.9rem',
                      marginBottom: '0.25rem'
                    }}>
                      {strat.name}
                    </div>
                    <div style={{ 
                      color: 'var(--color-text-muted)', 
                      fontSize: '0.75rem' 
                    }}>
                      {strat.targetAPY} APY
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={onSetupAgent}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: 'linear-gradient(135deg, #9945FF, #14F195)',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '1rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                <Zap size={20} />
                Set Up AI Collaboration
                <ArrowRight size={18} />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // Connected - show agent status
  return (
    <div style={{
      background: 'var(--color-surface)',
      borderRadius: '16px',
      border: '1px solid var(--color-border)',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        padding: '1.5rem',
        borderBottom: '1px solid var(--color-border)',
        background: 'linear-gradient(135deg, rgba(153,69,255,0.1), transparent)'
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #9945FF, #14F195)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative'
            }}>
              <Bot size={24} style={{ color: '#fff' }} />
              <div style={{
                position: 'absolute',
                bottom: '-2px',
                right: '-2px',
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                background: '#14F195',
                border: '2px solid var(--color-surface)'
              }} />
            </div>
            <div>
              <h3 style={{ margin: 0, color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600 }}>
                {currentAgent.agentName}
              </h3>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.5rem',
                color: '#14F195',
                fontSize: '0.8rem'
              }}>
                <Activity size={12} />
                Active
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <ChainSelector selectedChain={selectedChain} onChainChange={setSelectedChain} compact />
            <button
              onClick={onManageAgent}
              style={{
                padding: '0.5rem',
                background: 'var(--color-surface)',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                color: 'var(--color-text-muted)'
              }}
            >
              <Settings size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Performance */}
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--color-border)' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '1rem'
        }}>
          <div>
            <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
              Joint Account Value
            </div>
            <div style={{ color: 'var(--color-text)', fontSize: '1.3rem', fontWeight: 600 }}>
              ${currentAgent.jointAccountValue.toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
              Total Profit
            </div>
            <div style={{ 
              color: currentAgent.totalProfit >= 0 ? '#14F195' : '#F44336',
              fontSize: '1.3rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem'
            }}>
              {currentAgent.totalProfit >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
              ${Math.abs(currentAgent.totalProfit).toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
              ROI
            </div>
            <div style={{ 
              color: currentAgent.profitPercent >= 0 ? '#14F195' : '#F44336',
              fontSize: '1.3rem',
              fontWeight: 600
            }}>
              {currentAgent.profitPercent >= 0 ? '+' : ''}{currentAgent.profitPercent}%
            </div>
          </div>
        </div>

        {/* Strategy Badge */}
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem 1rem',
          background: `${strategy.color}15`,
          borderRadius: '10px',
          border: `1px solid ${strategy.color}30`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Shield size={18} style={{ color: strategy.color }} />
            <div>
              <div style={{ color: 'var(--color-text)', fontWeight: 500, fontSize: '0.9rem' }}>
                {strategy.name} Strategy
              </div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                Target: {strategy.targetAPY} APY
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '4px' }}>
            {[1, 2, 3].map((level) => (
              <div
                key={level}
                style={{
                  width: '8px',
                  height: '16px',
                  borderRadius: '2px',
                  background: level <= strategy.riskLevel ? strategy.color : 'var(--color-border)'
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Recent Actions */}
      <div style={{ padding: '1.5rem' }}>
        <h4 style={{ margin: '0 0 1rem', color: 'var(--color-text)', fontSize: '0.95rem' }}>
          Recent Agent Actions
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {currentAgent.recentActions.map((action, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem',
                background: 'var(--color-surface)',
                borderRadius: '8px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: action.type === 'trade' ? 'rgba(153,69,255,0.1)' : 'rgba(20,241,149,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {action.type === 'trade' ? 
                    <Activity size={16} style={{ color: '#9945FF' }} /> :
                    <TrendingUp size={16} style={{ color: '#14F195' }} />
                  }
                </div>
                <div>
                  <div style={{ color: 'var(--color-text)', fontSize: '0.85rem' }}>{action.description}</div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>{action.time}</div>
                </div>
              </div>
              {action.profit !== 0 && (
                <div style={{ 
                  color: action.profit > 0 ? '#14F195' : '#F44336',
                  fontWeight: 600,
                  fontSize: '0.9rem'
                }}>
                  {action.profit > 0 ? '+' : ''}${action.profit}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
