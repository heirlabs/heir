import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { Loader, Lock, X, Sparkles } from 'lucide-react';
import { API } from '../config';

// Initialize Stripe
let stripePromise = null;

const fetchStripeConfig = async () => {
  try {
    const res = await fetch(`${API.URL}/api/payments/config`);
    const { publishableKey } = await res.json();
    if (publishableKey && !stripePromise) {
      stripePromise = loadStripe(publishableKey);
    }
  } catch (err) {
    console.error("Failed to load Stripe config", err);
  }
};

// Start loading config immediately
fetchStripeConfig();

const CheckoutForm = ({ amount, priceDisplay, username, onSuccess, onError }) => {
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
    setMessage(null);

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
      setMessage("Payment successful!");
      if (onSuccess) onSuccess(paymentIntent);
    } else {
      setMessage("Unexpected payment state. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      <button
        disabled={isLoading || !stripe || !elements}
        type="submit"
        style={{
          width: '100%',
          marginTop: '1rem',
          padding: '0.875rem 1.5rem',
          background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
          border: 'none',
          borderRadius: '8px',
          color: '#000',
          fontSize: '1rem',
          fontWeight: 600,
          cursor: isLoading || !stripe || !elements ? 'not-allowed' : 'pointer',
          opacity: isLoading || !stripe || !elements ? 0.7 : 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          transition: 'all 0.2s ease'
        }}
      >
        {isLoading ? (
          <>
            <Loader size={18} style={{ animation: 'spin 1s linear infinite' }} />
            Processing...
          </>
        ) : (
          <>
            <Lock size={16} />
            Pay {priceDisplay} for @{username}
          </>
        )}
      </button>
      {message && (
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem',
          borderRadius: '8px',
          background: message.includes('successful') ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
          border: `1px solid ${message.includes('successful') ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          color: message.includes('successful') ? '#22c55e' : '#ef4444',
          fontSize: '0.875rem',
          textAlign: 'center'
        }}>
          {message}
        </div>
      )}
    </form>
  );
};

const PremiumUsernamePayment = ({
  username,
  clientSecret,
  price,
  priceDisplay,
  category,
  onSuccess,
  onCancel
}) => {
  const [error, setError] = useState(null);

  const appearance = {
    theme: 'night',
    variables: {
      colorPrimary: '#cfb53b',
      colorBackground: 'var(--color-bg-secondary)',
      colorText: 'var(--color-text)',
      colorDanger: '#ef4444',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      borderRadius: '8px',
    },
    rules: {
      '.Input': {
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)'
      },
      '.Input:focus': {
        border: '1px solid #cfb53b',
        boxShadow: '0 0 0 1px #cfb53b'
      }
    }
  };

  const options = {
    clientSecret,
    appearance,
    paymentMethodOrder: ['apple_pay', 'google_pay', 'card'],
  };

  const handleSuccess = (paymentIntent) => {
    if (onSuccess) {
      onSuccess(paymentIntent.id);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.8)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem'
    }}>
      <div style={{
        background: 'var(--color-bg-secondary)',
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        maxWidth: '440px',
        width: '100%',
        maxHeight: '90vh',
        overflow: 'auto'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={20} color="#cfb53b" />
            <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>Premium Username</span>
          </div>
          <button
            onClick={onCancel}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '0.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Username Preview */}
        <div style={{
          padding: '1.5rem',
          textAlign: 'center',
          borderBottom: '1px solid var(--color-border)'
        }}>
          <div style={{
            display: 'inline-block',
            padding: '0.5rem 1rem',
            background: 'rgba(207,181,59,0.1)',
            border: '1px solid rgba(207,181,59,0.3)',
            borderRadius: '8px',
            marginBottom: '0.75rem'
          }}>
            <span style={{
              color: '#cfb53b',
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              {category}
            </span>
          </div>
          <div style={{
            fontSize: '1.75rem',
            fontWeight: 700,
            color: 'var(--color-text)',
            marginBottom: '0.25rem'
          }}>
            @{username}
          </div>
          <div style={{
            fontSize: '2rem',
            fontWeight: 700,
            color: '#cfb53b'
          }}>
            {priceDisplay}
          </div>
        </div>

        {/* Payment Form */}
        <div style={{ padding: '1.5rem' }}>
          {clientSecret && stripePromise ? (
            <Elements options={options} stripe={stripePromise}>
              <CheckoutForm
                amount={price / 100}
                priceDisplay={priceDisplay}
                username={username}
                onSuccess={handleSuccess}
                onError={(err) => setError(err)}
              />
            </Elements>
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <Loader size={32} style={{ margin: '0 auto', color: '#cfb53b', animation: 'spin 1s linear infinite' }} />
              <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>
                Initializing secure payment...
              </p>
            </div>
          )}

          {error && (
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              fontSize: '0.875rem',
              textAlign: 'center'
            }}>
              {error}
            </div>
          )}

          <button
            onClick={onCancel}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-muted)',
              marginTop: '1rem',
              width: '100%',
              cursor: 'pointer',
              fontSize: '0.875rem',
              padding: '0.5rem'
            }}
          >
            Cancel
          </button>

          <p style={{
            marginTop: '1rem',
            fontSize: '0.75rem',
            color: 'var(--color-text-subtle)',
            textAlign: 'center'
          }}>
            Payments are processed securely by Stripe.
            Your username will be claimed immediately after payment.
          </p>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default PremiumUsernamePayment;
