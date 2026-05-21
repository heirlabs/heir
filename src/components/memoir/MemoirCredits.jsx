import React, { useEffect, useState } from 'react';
import { CreditCard, RefreshCw } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const MemoirCredits = () => {
  const [wallet, setWallet] = useState(null);
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCredits = async () => {
    try {
      setLoading(true);
      const [walletRes, packsRes] = await Promise.all([
        fetch(`${API.URL}/api/memoir/credits/wallet`, { credentials: 'include' }),
        fetch(`${API.URL}/api/memoir/credits/packs`, { credentials: 'include' }),
      ]);
      const walletData = await walletRes.json();
      const packData = await packsRes.json();
      if (walletRes.ok) {
        setWallet(walletData);
      }
      if (packsRes.ok) {
        setPacks(packData.packs || []);
      }
      if (!walletRes.ok) {
        setError(walletData.error || 'Failed to load credits');
      }
    } catch (err) {
      setError(err.message || 'Failed to load credits');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCredits();
    
    // Check URL params for payment success and auto-refresh
    const params = new URLSearchParams(window.location.search);
    if (params.get('credits') === 'success') {
      setSuccess('Payment successful! Your credits have been added.');
      // Refresh credits after successful payment
      setTimeout(() => {
        loadCredits();
      }, 1000);
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
      
      // Clean up URL
      const url = new URL(window.location);
      url.searchParams.delete('credits');
      window.history.replaceState({}, '', url);
    }
  }, []);

  const handlePurchase = async (packType) => {
    try {
      setPurchasing(true);
      setError('');
      const headers = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/memoir/credits/purchase`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({ packType }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to start purchase');
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch (err) {
      setError(err.message || 'Failed to start purchase');
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.card}>
        <p style={styles.muted}>Loading Memoir credits…</p>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.headerTitle}>
          <CreditCard size={18} />
          <h3 style={styles.title}>Memoir Credits</h3>
        </div>
        <button type="button" onClick={loadCredits} style={styles.refresh}>
          <RefreshCw size={14} />
        </button>
      </div>

      {error && <p style={styles.error}>{error}</p>}
      {success && <p style={styles.success}>{success}</p>}

      <div style={styles.balanceGrid}>
        <div>
          <p style={styles.label}>Storage</p>
          <p style={styles.value}>{wallet?.balances?.storage ?? 0} GB</p>
          {wallet?.maxBalances?.storage && (
            <div style={styles.statusBar}>
              <div 
                style={{
                  ...styles.statusBarFill,
                  width: `${Math.min(100, ((wallet.balances?.storage ?? 0) / wallet.maxBalances.storage) * 100)}%`
                }}
              />
            </div>
          )}
        </div>
        <div>
          <p style={styles.label}>AI Ops</p>
          <p style={styles.value}>{wallet?.balances?.inference ?? 0}</p>
          {wallet?.maxBalances?.inference && (
            <div style={styles.statusBar}>
              <div 
                style={{
                  ...styles.statusBarFill,
                  width: `${Math.min(100, ((wallet.balances?.inference ?? 0) / wallet.maxBalances.inference) * 100)}%`
                }}
              />
            </div>
          )}
        </div>
        <div>
          <p style={styles.label}>Voice</p>
          <p style={styles.value}>{wallet?.balances?.voice ?? 0}K</p>
          {wallet?.maxBalances?.voice && (
            <div style={styles.statusBar}>
              <div 
                style={{
                  ...styles.statusBarFill,
                  width: `${Math.min(100, ((wallet.balances?.voice ?? 0) / wallet.maxBalances.voice) * 100)}%`
                }}
              />
            </div>
          )}
        </div>
        <div>
          <p style={styles.label}>Chat</p>
          <p style={styles.value}>
            {wallet?.balances?.chat === -1 ? '∞' : (wallet?.balances?.chat ?? 0)}
          </p>
          {wallet?.maxBalances?.chat && wallet?.balances?.chat !== -1 && (
            <div style={styles.statusBar}>
              <div 
                style={{
                  ...styles.statusBarFill,
                  width: `${Math.min(100, ((wallet.balances?.chat ?? 0) / wallet.maxBalances.chat) * 100)}%`
                }}
              />
            </div>
          )}
        </div>
      </div>

      <p style={styles.muted}>
        Memoir uses credits for storage, media inference, voice synthesis, and avatar generation.
      </p>

      <div style={styles.packGrid}>
        {packs.map((pack) => (
          <div key={pack.id} style={styles.packCard}>
            <div style={styles.packHeader}>
              <span style={styles.packName}>{pack.name}</span>
              <span style={styles.packPrice}>${pack.priceUSD}</span>
            </div>
            <ul style={styles.packList}>
              {Object.entries(pack.credits).map(([key, value]) => (
                <li key={key}>
                  {value === -1 ? 'Unlimited' : value}{' '}
                  {key.replace('_', ' ')}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => handlePurchase(pack.id)}
              disabled={purchasing}
              style={styles.buyButton}
            >
              {purchasing ? 'Redirecting…' : 'Buy Credits'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const styles = {
  card: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  title: {
    margin: 0,
    fontSize: '1rem',
  },
  refresh: {
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: '8px',
    padding: '0.4rem',
    cursor: 'pointer',
    color: 'var(--color-text)',
  },
  balanceGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '0.75rem',
  },
  label: {
    margin: 0,
    fontSize: '0.75rem',
    opacity: 0.7,
  },
  value: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 600,
  },
  muted: {
    margin: 0,
    fontSize: '0.8rem',
    opacity: 0.6,
  },
  packGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '0.75rem',
  },
  packCard: {
    background: 'var(--color-surface)',
    borderRadius: '10px',
    padding: '0.75rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  packHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  packName: {
    fontWeight: 600,
    fontSize: '0.9rem',
  },
  packPrice: {
    color: '#cfb53b',
    fontWeight: 700,
  },
  packList: {
    margin: 0,
    paddingLeft: '1rem',
    fontSize: '0.75rem',
    opacity: 0.75,
  },
  buyButton: {
    background: 'linear-gradient(135deg, #b29345 0%, #cfb53b 100%)',
    border: 'none',
    borderRadius: '8px',
    padding: '0.5rem',
    fontWeight: 600,
    color: '#0a0a0a',
    cursor: 'pointer',
  },
  error: {
    margin: 0,
    color: '#ff6b6b',
    fontSize: '0.85rem',
  },
  success: {
    margin: 0,
    color: '#4caf50',
    fontSize: '0.85rem',
    fontWeight: 500,
  },
  statusBar: {
    width: '100%',
    height: '4px',
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '2px',
    marginTop: '4px',
    overflow: 'hidden',
  },
  statusBarFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #cfb53b 0%, #b29345 100%)',
    borderRadius: '2px',
    transition: 'width 0.3s ease',
  },
};

export default MemoirCredits;
