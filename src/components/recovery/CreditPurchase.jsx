import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import {
  Coins, Check, Loader, Lock, Sparkles, Zap, Crown, AlertCircle
} from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

let stripePromise = null;

const fetchStripeConfig = async () => {
  try {
    const res = await fetch(`${API.URL}/api/payments/config`);
    const { publishableKey } = await res.json();
    if (publishableKey && !stripePromise) {
      stripePromise = loadStripe(publishableKey);
    }
  } catch (err) {
    console.error('Failed to load Stripe config', err);
  }
};

fetchStripeConfig();

const CREDIT_PACKAGES = [
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 10,
    price: 9.99,
    description: 'Perfect for a single estate',
    features: ['10 searches', '5 notifications', 'Basic support'],
    icon: Zap
  },
  {
    id: 'standard',
    name: 'Standard Pack',
    credits: 50,
    price: 39.99,
    description: 'Most popular choice',
    popular: true,
    features: ['50 searches', '25 notifications', '15 documents', 'Priority support'],
    icon: Sparkles
  },
  {
    id: 'professional',
    name: 'Professional Pack',
    credits: 200,
    price: 129.99,
    description: 'Best value for professionals',
    features: ['200 searches', 'Unlimited notifications', 'Unlimited documents', 'Dedicated support'],
    icon: Crown
  }
];

const styles = {
  container: {
    padding: '1.5rem'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '0.5rem'
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  subtitle: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    marginBottom: '1.5rem'
  },
  balanceCard: {
    background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.15) 0%, rgba(184, 134, 11, 0.1) 100%)',
    border: '1px solid rgba(207, 181, 59, 0.3)',
    borderRadius: '16px',
    padding: '1.5rem',
    marginBottom: '1.5rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  balanceLabel: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)'
  },
  balanceAmount: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#cfb53b'
  },
  packagesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem'
  },
  packageCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '1.5rem',
    position: 'relative',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  packageCardSelected: {
    background: 'rgba(207, 181, 59, 0.1)',
    borderColor: '#cfb53b'
  },
  popularBadge: {
    position: 'absolute',
    top: '-10px',
    right: '1rem',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    color: '#000',
    padding: '0.35rem 0.75rem',
    borderRadius: '12px',
    fontSize: '0.7rem',
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  packageHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1rem'
  },
  packageIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  packageName: {
    fontSize: '1.1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  packageCredits: {
    fontSize: '0.85rem',
    color: '#cfb53b'
  },
  packagePrice: {
    fontSize: '1.75rem',
    fontWeight: '700',
    color: 'var(--color-text)',
    marginBottom: '0.5rem'
  },
  packageDesc: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
    marginBottom: '1rem'
  },
  featureList: {
    listStyle: 'none',
    padding: 0,
    margin: 0
  },
  featureItem: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
    padding: '0.35rem 0',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  selectButton: {
    width: '100%',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    fontWeight: '500',
    cursor: 'pointer',
    marginTop: '1rem'
  },
  selectButtonSelected: {
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    borderColor: '#cfb53b',
    color: '#000'
  },
  paymentSection: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '1.5rem'
  },
  paymentTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    marginBottom: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  loadingContainer: {
    textAlign: 'center',
    padding: '2rem'
  },
  error: {
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    padding: '1rem',
    marginBottom: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    color: '#ef4444',
    fontSize: '0.9rem'
  },
  success: {
    background: 'rgba(34, 197, 94, 0.1)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: '12px',
    padding: '2rem',
    textAlign: 'center'
  },
  successIcon: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    background: 'rgba(34, 197, 94, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1rem'
  },
  successTitle: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: '#22c55e',
    marginBottom: '0.5rem'
  },
  successText: {
    fontSize: '0.9rem',
    color: 'var(--color-text-muted)'
  }
};

function CheckoutForm({ amount, packageId, onSuccess, onError }) {
  const stripe = useStripe();
  const elements = useElements();
  const [message, setMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.href,
      },
      redirect: 'if_required'
    });

    if (error) {
      setMessage(error.message);
      if (onError) onError(error.message);
      setIsLoading(false);
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      // Confirm the payment on the backend to add credits
      try {
        const csrfHeaders = await CsrfService.getHeaders();
        const confirmResponse = await fetch(`${API.URL}/api/recovery/credits/confirm`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...csrfHeaders
          },
          credentials: 'include',
          body: JSON.stringify({
            paymentId: paymentIntent.id,
            packageId
          })
        });

        if (!confirmResponse.ok) {
          throw new Error('Failed to confirm credits');
        }

        const confirmData = await confirmResponse.json();
        setMessage('Payment successful!');
        if (onSuccess) onSuccess(paymentIntent, confirmData);
      } catch (err) {
        setMessage('Payment succeeded but credit confirmation failed. Contact support.');
        if (onError) onError(err.message);
      }
      setIsLoading(false);
    } else {
      setMessage('Unexpected state.');
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      <motion.button
        type="submit"
        disabled={isLoading || !stripe || !elements}
        style={{
          width: '100%',
          background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
          border: 'none',
          borderRadius: '8px',
          padding: '1rem',
          color: '#000',
          fontSize: '1rem',
          fontWeight: '600',
          cursor: 'pointer',
          marginTop: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          opacity: isLoading ? 0.7 : 1
        }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {isLoading ? (
          <>
            <Loader size={20} className="animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <Lock size={16} />
            Pay ${amount.toFixed(2)}
          </>
        )}
      </motion.button>
      {message && (
        <div style={{ marginTop: '1rem', color: message.includes('success') ? '#22c55e' : '#ef4444', fontSize: '0.9rem' }}>
          {message}
        </div>
      )}
    </form>
  );
}

function CreditPurchase({ currentBalance = 0, onPurchaseComplete }) {
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [clientSecret, setClientSecret] = useState('');
  const [isCreatingIntent, setIsCreatingIntent] = useState(false);
  const [purchaseComplete, setPurchaseComplete] = useState(false);
  const [error, setError] = useState(null);

  const handlePackageSelect = async (pkg) => {
    setSelectedPackage(pkg);
    setError(null);
    setIsCreatingIntent(true);

    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/recovery/credits/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...csrfHeaders
        },
        credentials: 'include',
        body: JSON.stringify({
          packageId: pkg.id,
          amount: pkg.price
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create payment');
      }

      const data = await response.json();
      setClientSecret(data.clientSecret);
    } catch (err) {
      setError(err.message || 'Failed to initialize payment');
    } finally {
      setIsCreatingIntent(false);
    }
  };

  const handlePaymentSuccess = (paymentIntent) => {
    setPurchaseComplete(true);
    if (onPurchaseComplete) {
      onPurchaseComplete(selectedPackage.credits);
    }
  };

  const appearance = {
    theme: 'night',
    variables: {
      colorPrimary: '#cfb53b',
      colorBackground: 'var(--color-bg-secondary)',
      colorText: 'var(--color-text)',
    },
  };

  const options = {
    clientSecret,
    appearance,
  };

  if (purchaseComplete) {
    return (
      <div style={styles.container}>
        <motion.div
          style={styles.success}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <div style={styles.successIcon}>
            <Check size={32} color="#22c55e" />
          </div>
          <div style={styles.successTitle}>Purchase Complete!</div>
          <div style={styles.successText}>
            {selectedPackage?.credits} credits have been added to your account.
            <br />
            Your new balance is {currentBalance + selectedPackage?.credits} credits.
          </div>
          <motion.button
            style={{
              ...styles.selectButton,
              marginTop: '1.5rem',
              maxWidth: '200px',
              margin: '1.5rem auto 0'
            }}
            whileHover={{ scale: 1.02, background: 'var(--color-border)' }}
            onClick={() => {
              setPurchaseComplete(false);
              setSelectedPackage(null);
              setClientSecret('');
            }}
          >
            Buy More Credits
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Coins size={24} color="#cfb53b" />
        <h2 style={styles.title}>Recovery Credits</h2>
      </div>
      <p style={styles.subtitle}>
        Credits are used for asset searches, notifications, document generation, and AI assistance.
      </p>

      {/* Current Balance */}
      <div style={styles.balanceCard}>
        <div>
          <div style={styles.balanceLabel}>Current Balance</div>
          <div style={styles.balanceAmount}>{currentBalance} credits</div>
        </div>
        <Coins size={48} color="#cfb53b" style={{ opacity: 0.5 }} />
      </div>

      {error && (
        <div style={styles.error}>
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {/* Packages */}
      {!selectedPackage && (
        <div style={styles.packagesGrid}>
          {CREDIT_PACKAGES.map((pkg) => {
            const Icon = pkg.icon;
            return (
              <motion.div
                key={pkg.id}
                style={styles.packageCard}
                whileHover={{ scale: 1.02, borderColor: 'rgba(207, 181, 59, 0.5)' }}
              >
                {pkg.popular && <div style={styles.popularBadge}>Most Popular</div>}

                <div style={styles.packageHeader}>
                  <div style={{
                    ...styles.packageIcon,
                    background: pkg.popular
                      ? 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)'
                      : 'var(--color-surface)'
                  }}>
                    <Icon size={24} color={pkg.popular ? '#000' : '#cfb53b'} />
                  </div>
                  <div>
                    <div style={styles.packageName}>{pkg.name}</div>
                    <div style={styles.packageCredits}>{pkg.credits} credits</div>
                  </div>
                </div>

                <div style={styles.packagePrice}>${pkg.price}</div>
                <div style={styles.packageDesc}>{pkg.description}</div>

                <ul style={styles.featureList}>
                  {pkg.features.map((feature, idx) => (
                    <li key={idx} style={styles.featureItem}>
                      <Check size={14} color="#22c55e" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <motion.button
                  style={{
                    ...styles.selectButton,
                    ...(pkg.popular ? styles.selectButtonSelected : {})
                  }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handlePackageSelect(pkg)}
                >
                  Select {pkg.name}
                </motion.button>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Payment Form */}
      {selectedPackage && (
        <div style={styles.paymentSection}>
          <div style={styles.paymentTitle}>
            <Lock size={18} />
            Secure Payment
          </div>

          <div style={{
            background: 'rgba(207, 181, 59, 0.1)',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <div style={{ fontSize: '0.9rem', color: 'var(--color-text)', fontWeight: '500' }}>
                {selectedPackage.name}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                {selectedPackage.credits} credits
              </div>
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#cfb53b' }}>
              ${selectedPackage.price}
            </div>
          </div>

          {isCreatingIntent && (
            <div style={styles.loadingContainer}>
              <Loader size={32} className="animate-spin" color="#cfb53b" />
              <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>
                Initializing secure payment...
              </p>
            </div>
          )}

          {clientSecret && stripePromise && !isCreatingIntent && (
            <Elements options={options} stripe={stripePromise}>
              <CheckoutForm
                amount={selectedPackage.price}
                packageId={selectedPackage.id}
                onSuccess={handlePaymentSuccess}
                onError={(err) => setError(err)}
              />
            </Elements>
          )}

          <motion.button
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-muted)',
              marginTop: '1rem',
              cursor: 'pointer',
              width: '100%',
              padding: '0.5rem',
              fontSize: '0.85rem'
            }}
            whileHover={{ color: 'var(--color-text)' }}
            onClick={() => {
              setSelectedPackage(null);
              setClientSecret('');
              setError(null);
            }}
          >
            Choose a different package
          </motion.button>
        </div>
      )}
    </div>
  );
}

export default CreditPurchase;
