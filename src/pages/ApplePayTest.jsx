import React, { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { Loader, CreditCard, CheckCircle, XCircle } from 'lucide-react';
import { API } from '../config';
import { CsrfService } from '../services/csrf';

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

const ApplePayCheckoutForm = ({ onSuccess, onError }) => {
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
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      setMessage("Apple Pay test successful!");
      if (onSuccess) onSuccess(paymentIntent);
    } else {
      setMessage("Unexpected payment state.");
    }

    setIsLoading(false);
  };

  return (
    <div className="apple-pay-form">
      <form onSubmit={handleSubmit} style={{ marginBottom: '2rem' }}>
        <PaymentElement />
        <button 
          disabled={isLoading || !stripe || !elements} 
          className="apple-pay-button"
          style={{ 
            width: '100%', 
            marginTop: '1.5rem',
            background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
            color: '#000',
            border: 'none',
            padding: '1rem 2rem',
            borderRadius: '12px',
            fontSize: '1rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            opacity: isLoading || !stripe || !elements ? 0.6 : 1,
            transition: 'all 0.3s ease'
          }}
        >
          {isLoading ? (
            <Loader className="animate-spin" size={20} />
          ) : (
            <CreditCard size={20} />
          )}
          {isLoading ? "Processing..." : "Pay €0.10 Test Charge"}
        </button>
      </form>
      
      {message && (
        <div 
          className="payment-message"
          style={{ 
            marginTop: '1rem', 
            padding: '1rem',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: message.includes('success') ? 'rgba(76, 175, 80, 0.1)' : 'rgba(244, 67, 54, 0.1)',
            border: `1px solid ${message.includes('success') ? '#4caf50' : '#f44336'}`,
            color: message.includes('success') ? '#4caf50' : '#f44336'
          }}
        >
          {message.includes('success') ? (
            <CheckCircle size={20} />
          ) : (
            <XCircle size={20} />
          )}
          {message}
        </div>
      )}
    </div>
  );
};

const ApplePayTest = () => {
  const [clientSecret, setClientSecret] = useState("");
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [isCreatingIntent, setIsCreatingIntent] = useState(false);

  const createTestPayment = async () => {
    setIsCreatingIntent(true);
    setPaymentStatus(null);
    
    try {
      const csrfHeaders = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/payments/create-intent`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...csrfHeaders
        },
        credentials: 'include',
        body: JSON.stringify({ 
          amountUSD: 0.11, // €0.10 is approximately $0.11
          email: 'applepay-test@heir.es',
          metadata: {
            test: true,
            service: 'apple_pay_test',
            description: 'Apple Pay integration test'
          }
        }),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Create intent failed:", response.status, errorText);
        setPaymentStatus({ type: 'error', message: 'Failed to create payment intent' });
        return;
      }
      
      const data = await response.json();
      setClientSecret(data.clientSecret);
    } catch (err) {
      console.error("Create intent failed", err);
      setPaymentStatus({ type: 'error', message: 'Network error creating payment' });
    } finally {
      setIsCreatingIntent(false);
    }
  };

  const handlePaymentSuccess = (paymentIntent) => {
    console.log('Apple Pay test successful:', paymentIntent);
    setPaymentStatus({ 
      type: 'success', 
      message: `Apple Pay test completed successfully! Payment ID: ${paymentIntent.id}` 
    });
  };

  const handlePaymentError = (error) => {
    console.error('Apple Pay test failed:', error);
    setPaymentStatus({ 
      type: 'error', 
      message: error 
    });
  };

  const appearance = {
    theme: 'night',
    variables: {
      colorPrimary: '#cfb53b',
      colorBackground: '#2a2a2a',
      colorText: '#ffffff',
    },
  };

  const options = {
    clientSecret,
    appearance,
    paymentMethodOrder: ['apple_pay', 'card'], // Prioritize Apple Pay
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      {/* Header */}
      <div style={{
        padding: '2rem',
        borderBottom: '1px solid var(--color-border)',
        textAlign: 'center'
      }}>
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 700,
          margin: 0,
          background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          color: 'transparent'
        }}>
          Apple Pay Test
        </h1>
        <p style={{
          fontSize: '1.1rem',
          margin: '1rem 0 0 0',
          opacity: 0.8
        }}>
          Test Apple Pay integration with a €0.10 charge
        </p>
      </div>

      {/* Content */}
      <div style={{
        maxWidth: '600px',
        margin: '0 auto',
        padding: '3rem 2rem'
      }}>
        {/* Instructions */}
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '2rem',
          marginBottom: '2rem'
        }}>
          <h3 style={{ margin: '0 0 1rem 0', color: '#cfb53b' }}>Test Instructions</h3>
          <ul style={{ margin: 0, paddingLeft: '1.5rem', lineHeight: 1.6 }}>
            <li>This will create a real €0.10 test charge</li>
            <li>Use Stripe test cards or Apple Pay in test mode</li>
            <li>Apple Pay will appear as the first payment option if available</li>
            <li>The charge will be processed through our Stripe integration</li>
          </ul>
        </div>

        {/* Create Payment Button */}
        {!clientSecret && (
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <button
              onClick={createTestPayment}
              disabled={isCreatingIntent}
              style={{
                background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
                color: '#000',
                border: 'none',
                padding: '1rem 2rem',
                borderRadius: '12px',
                fontSize: '1.1rem',
                fontWeight: 600,
                cursor: isCreatingIntent ? 'not-allowed' : 'pointer',
                opacity: isCreatingIntent ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                margin: '0 auto',
                transition: 'all 0.3s ease'
              }}
            >
              {isCreatingIntent ? (
                <Loader className="animate-spin" size={20} />
              ) : (
                <CreditCard size={20} />
              )}
              {isCreatingIntent ? 'Creating Payment...' : 'Initialize Apple Pay Test'}
            </button>
          </div>
        )}

        {/* Payment Form */}
        {clientSecret && stripePromise && (
          <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '2rem'
        }}>
            <h3 style={{ margin: '0 0 1.5rem 0', color: '#cfb53b' }}>Complete Test Payment</h3>
            <Elements options={options} stripe={stripePromise}>
              <ApplePayCheckoutForm 
                onSuccess={handlePaymentSuccess} 
                onError={handlePaymentError}
              />
            </Elements>
          </div>
        )}

        {/* Status Messages */}
        {paymentStatus && (
          <div style={{
            marginTop: '2rem',
            padding: '1.5rem',
            borderRadius: '12px',
            background: paymentStatus.type === 'success' 
              ? 'rgba(76, 175, 80, 0.1)' 
              : 'rgba(244, 67, 54, 0.1)',
            border: paymentStatus.type === 'success' 
              ? '1px solid #4caf50' 
              : '1px solid #f44336',
            color: paymentStatus.type === 'success' ? '#4caf50' : '#f44336'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {paymentStatus.type === 'success' ? (
                <CheckCircle size={24} />
              ) : (
                <XCircle size={24} />
              )}
              <div>
                <h4 style={{ margin: '0 0 0.5rem 0' }}>
                  {paymentStatus.type === 'success' ? 'Test Successful!' : 'Test Failed'}
                </h4>
                <p style={{ margin: 0, opacity: 0.9 }}>{paymentStatus.message}</p>
              </div>
            </div>
          </div>
        )}

        {/* Reset Button */}
        {clientSecret && (
          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <button
              onClick={() => {
                setClientSecret("");
                setPaymentStatus(null);
              }}
              style={{
                background: 'transparent',
                color: 'var(--color-text-muted)',
                border: '1px solid var(--color-border)',
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                fontSize: '0.9rem',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              Start New Test
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApplePayTest;