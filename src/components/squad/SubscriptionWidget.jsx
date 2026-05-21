import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Crown, Star, Zap, Shield, Package, Users, ChevronRight,
  Check, X, AlertCircle, CreditCard, Calendar, Globe
} from 'lucide-react';
import { API } from '../../config';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const SubscriptionWidget = ({ token, squad, onUpdate }) => {
  const [subscription, setSubscription] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCheckout, setShowCheckout] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchSubscription();
    fetchPricing();
  }, [squad?.id]);

  const fetchSubscription = async () => {
    if (!squad?.id) return;
    
    try {
      const res = await fetch(`${API.URL}/api/squad/${squad.id}/subscription`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setSubscription(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPricing = async () => {
    if (!squad?.id) return;
    
    try {
      const res = await fetch(`${API.URL}/api/squad/${squad.id}/subscription/pricing`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setPricing(data.data || data);
      }
    } catch (error) {
      console.error('Failed to fetch pricing:', error);
      // Fallback to USD
      setPricing({
        currency: 'USD',
        displayAmount: '$1',
        symbol: '$'
      });
    }
  };

  const handleUpgrade = async () => {
    setProcessing(true);
    
    try {
      const res = await fetch(`${API.URL}/api/squad/${squad.id}/subscription/checkout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await res.json();
      
      if (res.ok && data.data?.url) {
        // Redirect to Stripe checkout
        window.location.href = data.data.url;
      } else {
        alert(data.error || 'Failed to create checkout session');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout');
    } finally {
      setProcessing(false);
    }
  };

  const handleManageBilling = async () => {
    setProcessing(true);
    
    try {
      const res = await fetch(`${API.URL}/api/squad/${squad.id}/subscription/portal`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await res.json();
      
      if (res.ok && data.data?.url) {
        window.location.href = data.data.url;
      } else {
        alert(data.error || 'Failed to open billing portal');
      }
    } catch (error) {
      console.error('Portal error:', error);
      alert('Failed to open billing portal');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingPulse}></div>
      </div>
    );
  }

  const isActive = subscription?.isActive;
  const isPremium = subscription?.subscriptionType === 'premium';

  // Show upgrade prompt for free squads
  if (!isPremium) {
    return (
      <div style={styles.container}>
        <div style={styles.upgradeCard}>
          <div style={styles.upgradeHeader}>
            <Crown size={24} color="#ffd700" />
            <div>
              <h3 style={styles.upgradeTitle}>Upgrade to Squad Premium</h3>
              <p style={styles.upgradePrice}>
                {pricing ? `${pricing.displayAmount}/month` : '$1/month'}
              </p>
            </div>
          </div>
          
          <div style={styles.features}>
            <div style={styles.feature}>
              <Zap size={16} color="#cfb53b" />
              <span>2X Points Multiplier</span>
            </div>
            <div style={styles.feature}>
              <Shield size={16} color="#cfb53b" />
              <span>Streak Insurance</span>
            </div>
            <div style={styles.feature}>
              <Package size={16} color="#cfb53b" />
              <span>Daily Item Drops</span>
            </div>
            <div style={styles.feature}>
              <Users size={16} color="#cfb53b" />
              <span>+10 Member Slots</span>
            </div>
            <div style={styles.feature}>
              <Star size={16} color="#cfb53b" />
              <span>Exclusive Challenges</span>
            </div>
            <div style={styles.feature}>
              <Crown size={16} color="#cfb53b" />
              <span>Custom Squad Badge</span>
            </div>
          </div>
          
          <button
            onClick={handleUpgrade}
            disabled={processing}
            style={styles.upgradeBtn}
          >
            {processing ? 'Processing...' : 'Upgrade Now'}
            <ChevronRight size={16} />
          </button>
          
          <p style={styles.disclaimer}>
            {pricing?.country && (
              <span style={styles.location}>
                <Globe size={12} />
                Pricing for {pricing.country}
              </span>
            )}
            Cancel anytime. No hidden fees.
          </p>
        </div>
      </div>
    );
  }

  // Show premium status
  return (
    <div style={styles.container}>
      <div style={styles.premiumCard}>
        <div style={styles.premiumHeader}>
          <div style={styles.premiumBadge}>
            <Crown size={20} />
            <span>PREMIUM</span>
          </div>
          <div style={styles.status}>
            {isActive ? (
              <span style={styles.activeStatus}>
                <Check size={14} /> Active
              </span>
            ) : (
              <span style={styles.inactiveStatus}>
                <X size={14} /> Inactive
              </span>
            )}
          </div>
        </div>
        
        <div style={styles.subscriptionInfo}>
          <div style={styles.infoRow}>
            <CreditCard size={14} />
            <span>{subscription.paymentMethod?.brand || 'Card'} ****{subscription.paymentMethod?.last4 || '****'}</span>
          </div>
          <div style={styles.infoRow}>
            <Calendar size={14} />
            <span>
              {subscription.cancelAtPeriodEnd ? 'Cancels' : 'Renews'} {
                new Date(subscription.currentPeriodEnd).toLocaleDateString()
              }
            </span>
          </div>
        </div>
        
        {subscription.activePowerups?.length > 0 && (
          <div style={styles.powerupsSection}>
            <h4 style={styles.sectionTitle}>Active Powerups</h4>
            <div style={styles.powerupsList}>
              {subscription.activePowerups.map((powerup, i) => (
                <div key={i} style={styles.powerupChip}>
                  {getPowerupIcon(powerup.type)}
                  <span>{getPowerupName(powerup.type)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div style={styles.featuresGrid}>
          <div style={styles.featureCard}>
            <span style={styles.featureValue}>
              {subscription.features?.pointsMultiplier || 1}X
            </span>
            <span style={styles.featureLabel}>Points</span>
          </div>
          <div style={styles.featureCard}>
            <span style={styles.featureValue}>
              +{subscription.features?.extraMemberSlots || 0}
            </span>
            <span style={styles.featureLabel}>Slots</span>
          </div>
          <div style={styles.featureCard}>
            <span style={styles.featureValue}>
              {subscription.features?.dailyItemDrops || 0}
            </span>
            <span style={styles.featureLabel}>Daily Items</span>
          </div>
        </div>
        
        <button
          onClick={handleManageBilling}
          disabled={processing}
          style={styles.manageBtn}
        >
          <CreditCard size={16} />
          {processing ? 'Loading...' : 'Manage Billing'}
        </button>
        
        {subscription.cancelAtPeriodEnd && (
          <div style={styles.cancelNotice}>
            <AlertCircle size={14} />
            <span>Your subscription will end on {
              new Date(subscription.currentPeriodEnd).toLocaleDateString()
            }</span>
          </div>
        )}
      </div>
    </div>
  );
};

const getPowerupIcon = (type) => {
  const icons = {
    squad_accelerator: <Zap size={14} />,
    squad_arsenal: <Package size={14} />,
    elite_status: <Crown size={14} />
  };
  return icons[type] || <Star size={14} />;
};

const getPowerupName = (type) => {
  const names = {
    squad_accelerator: 'Accelerator',
    squad_arsenal: 'Arsenal',
    elite_status: 'Elite Status'
  };
  return names[type] || type;
};

const styles = {
  container: {
    marginBottom: '1rem'
  },
  loadingPulse: {
    height: '200px',
    borderRadius: '12px',
    background: 'var(--color-surface)',
    animation: 'pulse 1.5s infinite'
  },
  upgradeCard: {
    background: 'linear-gradient(135deg, rgba(207,181,59,0.1) 0%, rgba(207,181,59,0.05) 100%)',
    border: '1px solid rgba(207,181,59,0.3)',
    borderRadius: '12px',
    padding: '1.25rem'
  },
  upgradeHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1rem'
  },
  upgradeTitle: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--color-text)'
  },
  upgradePrice: {
    margin: 0,
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#cfb53b'
  },
  features: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  feature: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: 'var(--color-text)',
    fontSize: '0.85rem'
  },
  upgradeBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.875rem',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
    border: 'none',
    borderRadius: '8px',
    color: '#000',
    fontSize: '0.95rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'transform 0.2s'
  },
  disclaimer: {
    margin: '0.75rem 0 0',
    color: 'var(--color-text-subtle)',
    fontSize: '0.75rem',
    textAlign: 'center'
  },
  location: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    marginRight: '0.5rem'
  },
  premiumCard: {
    background: 'var(--color-surface)',
    border: '2px solid #cfb53b',
    borderRadius: '12px',
    padding: '1.25rem'
  },
  premiumHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  premiumBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: '#ffd700',
    fontSize: '0.9rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  status: {
    display: 'flex',
    alignItems: 'center'
  },
  activeStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    color: '#22c55e',
    fontSize: '0.8rem'
  },
  inactiveStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    color: '#ef4444',
    fontSize: '0.8rem'
  },
  subscriptionInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  infoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem'
  },
  powerupsSection: {
    marginBottom: '1rem'
  },
  sectionTitle: {
    margin: '0 0 0.5rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem',
    fontWeight: 600,
    textTransform: 'uppercase'
  },
  powerupsList: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap'
  },
  powerupChip: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.35rem 0.6rem',
    background: 'rgba(207,181,59,0.2)',
    border: '1px solid rgba(207,181,59,0.3)',
    borderRadius: '6px',
    color: '#cfb53b',
    fontSize: '0.8rem',
    fontWeight: 500
  },
  featuresGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  featureCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    borderRadius: '8px'
  },
  featureValue: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#cfb53b'
  },
  featureLabel: {
    fontSize: '0.65rem',
    color: 'var(--color-text-subtle)',
    textTransform: 'uppercase'
  },
  manageBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  cancelNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginTop: '0.75rem',
    padding: '0.75rem',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '6px',
    color: '#ef4444',
    fontSize: '0.8rem'
  }
};

export default SubscriptionWidget;