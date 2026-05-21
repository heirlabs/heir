import React, { useState, useEffect } from 'react';
import { 
  Eye, Shield, TrendingUp, Clock, Users, DollarSign, 
  CheckCircle, AlertCircle, Calendar, Activity, BarChart3,
  FileText, ChevronRight, RefreshCw, Globe
} from 'lucide-react';
import { FounderService } from '../../services/founder';
import { VaultService } from '../../services/vault';
import SpaceIdNamespaceCard from '../trust/SpaceIdNamespaceCard';
import { rateLimitedApiCall, pollingRateLimiter } from '../../utils/rateLimit';

const TrustMonitor = ({ 
  contractAddress, 
  network, 
  trustType,
  trustName = '',
  existingSpaceIdDomain = null,
  walletConnected = false,
  currentChainId = null,
  onSwitchChain,
  onConnectWallet
}) => {
  const [trustStatus, setTrustStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeView, setActiveView] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [spaceIdDomain, setSpaceIdDomain] = useState(existingSpaceIdDomain);

  useEffect(() => {
    if (contractAddress) {
      fetchTrustStatus();
      // Auto-refresh every 2 minutes (reduced from 30s to prevent rate limiting)
      const interval = setInterval(fetchTrustStatus, 120000);
      return () => clearInterval(interval);
    }
  }, [contractAddress, network]);

  const fetchTrustStatus = async () => {
    const cacheKey = `trust-monitor-${contractAddress}-${network}`;
    
    try {
      setRefreshing(true);
      
      const status = await rateLimitedApiCall(
        cacheKey,
        () => FounderService.monitorTrustContract(contractAddress, network),
        pollingRateLimiter
      );
      
      setTrustStatus(status);
    } catch (error) {
      console.error('Error fetching trust status:', error);
      
      // If rate limited, don't show as error to user
      if (error.message?.includes('Rate limited')) {
        console.log('Trust monitor polling rate limited, will retry later');
        return;
      }
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const formatCurrency = (value) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(2)}M`;
    }
    return `$${(value / 1000).toFixed(0)}K`;
  };

  const formatPercentage = (value) => {
    return `${value.toFixed(1)}%`;
  };

  if (isLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: '4rem',
        color: 'var(--color-text)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <Activity size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
          <p>Loading trust status...</p>
        </div>
      </div>
    );
  }

  if (!trustStatus) {
    return (
      <div style={{
        background: 'rgba(255,100,100,0.1)',
        border: '1px solid rgba(255,100,100,0.3)',
        borderRadius: '12px',
        padding: '2rem',
        textAlign: 'center'
      }}>
        <AlertCircle size={32} color="#ff6b6b" style={{ marginBottom: '1rem' }} />
        <h3 style={{ color: 'var(--color-text)', marginBottom: '0.5rem' }}>No Trust Data Available</h3>
        <p style={{ color: 'var(--color-text-muted)' }}>Unable to fetch trust contract status</p>
      </div>
    );
  }

  return (
    <div style={{ color: 'var(--color-text)' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '2rem',
        paddingBottom: '1rem',
        borderBottom: '1px solid var(--color-border)'
      }}>
        <div>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={28} color="#cfb53b" />
            {trustType} Trust Monitor
          </h2>
          <p style={{ margin: '0.5rem 0 0 0', opacity: 0.6, fontSize: '0.9rem' }}>
            Contract: {contractAddress.substring(0, 6)}...{contractAddress.substring(38)}
          </p>
        </div>
        <button
          onClick={fetchTrustStatus}
          disabled={refreshing}
          style={{
            background: 'transparent',
            border: '1px solid var(--color-border)',
            color: 'var(--color-text)',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            cursor: refreshing ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            opacity: refreshing ? 0.5 : 1
          }}
        >
          <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Key Metrics */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        {/* Total Value */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(76, 175, 80, 0.1), rgba(76, 175, 80, 0.05))',
          border: '1px solid rgba(76, 175, 80, 0.3)',
          borderRadius: '12px',
          padding: '1.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Total Trust Value</p>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0.5rem 0', color: '#4caf50' }}>
                {formatCurrency(trustStatus.totalValue)}
              </p>
              <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>
                <TrendingUp size={14} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} />
                +12.5% this month
              </p>
            </div>
            <DollarSign size={24} color="#4caf50" />
          </div>
        </div>

        {/* Vesting Progress */}
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '1.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Vesting Progress</p>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0.5rem 0' }}>
                {formatPercentage(trustStatus.vestingProgress.percentageVested)}
              </p>
              <div style={{
                width: '100%',
                height: '8px',
                background: 'var(--color-surface)',
                borderRadius: '4px',
                overflow: 'hidden',
                marginTop: '0.5rem'
              }}>
                <div style={{
                  width: `${trustStatus.vestingProgress.percentageVested}%`,
                  height: '100%',
                  background: '#cfb53b',
                  transition: 'width 0.3s ease'
                }} />
              </div>
            </div>
            <Clock size={24} color="#cfb53b" style={{ marginLeft: '1rem' }} />
          </div>
        </div>

        {/* QSBS Status */}
        <div style={{
          background: trustStatus.qsbsStatus.eligible 
            ? 'rgba(207, 181, 59, 0.05)' 
            : 'rgba(255, 100, 100, 0.05)',
          border: `1px solid ${trustStatus.qsbsStatus.eligible 
            ? 'rgba(207, 181, 59, 0.3)' 
            : 'rgba(255, 100, 100, 0.3)'}`,
          borderRadius: '12px',
          padding: '1.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>QSBS Status</p>
              <p style={{ 
                fontSize: '1.5rem', 
                fontWeight: 'bold', 
                margin: '0.5rem 0',
                color: trustStatus.qsbsStatus.eligible ? '#cfb53b' : '#ff6b6b'
              }}>
                {trustStatus.qsbsStatus.eligible ? 'Eligible' : 'Not Eligible'}
              </p>
              {trustStatus.qsbsStatus.eligible && (
                <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>
                  {trustStatus.qsbsStatus.daysRemaining} days until qualified
                </p>
              )}
            </div>
            {trustStatus.qsbsStatus.eligible ? (
              <CheckCircle size={24} color="#cfb53b" />
            ) : (
              <AlertCircle size={24} color="#ff6b6b" />
            )}
          </div>
        </div>

        {/* Loan Status */}
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '1.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Loan Balance</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0.5rem 0' }}>
                {formatCurrency(trustStatus.loanStatus.principal - trustStatus.loanStatus.paid)}
              </p>
              <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>
                {formatPercentage((trustStatus.loanStatus.paid / trustStatus.loanStatus.principal) * 100)} paid
              </p>
            </div>
            <FileText size={24} style={{ color: 'var(--color-text-muted)' }} />
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{
        display: 'flex',
        gap: '1rem',
        marginBottom: '1.5rem',
        borderBottom: '1px solid var(--color-border)',
        paddingBottom: '0.5rem',
        flexWrap: 'wrap'
      }}>
        {['overview', 'namespace', 'beneficiaries', 'distributions', 'activity'].map(view => (
          <button
            key={view}
            onClick={() => setActiveView(view)}
            style={{
              background: activeView === view ? 'rgba(207, 181, 59, 0.1)' : 'transparent',
              border: 'none',
              color: activeView === view ? '#cfb53b' : 'var(--color-text-muted)',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              cursor: 'pointer',
              textTransform: 'capitalize',
              fontWeight: activeView === view ? 'bold' : 'normal',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            {view === 'namespace' && <Globe size={14} />}
            {view}
            {view === 'namespace' && spaceIdDomain && (
              <span style={{
                background: '#4caf50',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                marginLeft: '0.25rem'
              }} />
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeView === 'overview' && (
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '12px',
          border: '1px solid var(--color-border)',
          padding: '1.5rem'
        }}>
          <h3 style={{ marginTop: 0 }}>Trust Overview</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
            <div>
              <h4 style={{ opacity: 0.6, fontSize: '0.9rem', marginBottom: '1rem' }}>Vesting Details</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ opacity: 0.6 }}>Total Vesting:</span>
                  <span>{formatCurrency(trustStatus.vestingProgress.totalVesting)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ opacity: 0.6 }}>Vested Amount:</span>
                  <span>{formatCurrency(trustStatus.vestingProgress.vestedAmount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ opacity: 0.6 }}>Distributed:</span>
                  <span>{formatCurrency(trustStatus.vestingProgress.distributed)}</span>
                </div>
              </div>
            </div>
            <div>
              <h4 style={{ opacity: 0.6, fontSize: '0.9rem', marginBottom: '1rem' }}>Loan Details</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ opacity: 0.6 }}>Principal:</span>
                  <span>{formatCurrency(trustStatus.loanStatus.principal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ opacity: 0.6 }}>Interest Rate:</span>
                  <span>{trustStatus.loanStatus.interestRate}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ opacity: 0.6 }}>Next Payment:</span>
                  <span>{new Date(trustStatus.loanStatus.nextPaymentDue).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Namespace Tab - SPACE ID Domain */}
      {activeView === 'namespace' && (
        <SpaceIdNamespaceCard
          contractAddress={contractAddress}
          network={network}
          trustName={trustName}
          existingDomain={spaceIdDomain}
          walletConnected={walletConnected}
          currentChainId={currentChainId}
          onSwitchChain={onSwitchChain}
          onConnect={onConnectWallet}
          onDomainAttached={(domainData) => {
            setSpaceIdDomain(domainData);
            // Persist to backend via parent callback if provided
          }}
        />
      )}

      {activeView === 'beneficiaries' && (
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '12px',
          border: '1px solid var(--color-border)',
          padding: '1.5rem'
        }}>
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={20} />
            Beneficiaries
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {trustStatus.beneficiaries.map((beneficiary, index) => (
              <div key={index} style={{
                background: 'rgba(0,0,0,0.2)',
                borderRadius: '8px',
                padding: '1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <p style={{ margin: 0, fontWeight: 'bold' }}>{beneficiary.name}</p>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', opacity: 0.6, fontFamily: 'monospace' }}>
                    {beneficiary.address.substring(0, 10)}...{beneficiary.address.substring(32)}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: 0, fontWeight: 'bold', fontSize: '1.25rem' }}>
                    {beneficiary.percentage}%
                  </p>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', opacity: 0.6 }}>
                    Received: {formatCurrency(beneficiary.distributed)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeView === 'distributions' && (
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '12px',
          border: '1px solid var(--color-border)',
          padding: '1.5rem'
        }}>
          <h3 style={{ marginTop: 0 }}>Distribution History</h3>
          {trustStatus.distributions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {trustStatus.distributions.map((dist, index) => (
                <div key={index} style={{
                  background: 'rgba(0,0,0,0.2)',
                  borderRadius: '8px',
                  padding: '1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.6 }}>
                      {new Date(dist.date).toLocaleDateString()}
                    </p>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem' }}>
                      To: {dist.beneficiary.substring(0, 8)}...
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ margin: 0, fontWeight: 'bold', color: '#4caf50' }}>
                      {formatCurrency(dist.amount)}
                    </p>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', opacity: 0.6 }}>
                      {dist.token}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ opacity: 0.6, textAlign: 'center', padding: '2rem' }}>
              No distributions yet
            </p>
          )}
        </div>
      )}

      {activeView === 'activity' && (
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '12px',
          border: '1px solid var(--color-border)',
          padding: '1.5rem'
        }}>
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={20} />
            Recent Activity
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ padding: '0.75rem', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem' }}>Trust established</span>
                <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>30 days ago</span>
              </div>
            </div>
            <div style={{ padding: '0.75rem', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem' }}>Assets transferred</span>
                <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>28 days ago</span>
              </div>
            </div>
            <div style={{ padding: '0.75rem', background: 'rgba(0,0,0,0.2)', borderRadius: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem' }}>First vesting milestone</span>
                <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>15 days ago</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default TrustMonitor;