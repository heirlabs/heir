import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { Loader, Lock } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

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

const CheckoutForm = ({ amount, onSuccess, onError }) => {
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
        // Return URL is handled by not redirecting if we can avoid it, 
        // or we handle the redirect status
        return_url: window.location.href,
      },
      redirect: 'if_required' 
    });

    if (error) {
      setMessage(error.message);
      if (onError) onError(error.message);
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      setMessage("Payment successful!");
      if (onSuccess) onSuccess(paymentIntent);
    } else {
      setMessage("Unexpected state.");
    }

    setIsLoading(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      <button 
        disabled={isLoading || !stripe || !elements} 
        id="submit"
        className="btn btn-primary"
        style={{ width: '100%', marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
      >
        {isLoading ? <Loader className="animate-spin" size={20} /> : <Lock size={16} />}
        {isLoading ? "Processing..." : `Pay $${amount.toFixed(2)}`}
      </button>
      {message && <div id="payment-message" style={{ marginTop: '1rem', color: message.includes('success') ? '#4caf50' : '#ff4444', fontSize: '0.9rem' }}>{message}</div>}
    </form>
  );
};

const StripePayment = ({ amount, email, metadata, onSuccess, onCancel }) => {
  const [clientSecret, setClientSecret] = useState("");

  useEffect(() => {
    // Create PaymentIntent as soon as the page loads
    const createIntent = async () => {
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
            amountUSD: amount,
            email,
            metadata
          }),
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error("Create intent failed:", response.status, errorText);
          return;
        }
        
        const data = await response.json();
        setClientSecret(data.clientSecret);
      } catch (err) {
        console.error("Create intent failed", err);
      }
    };
    
    createIntent();
  }, [amount, email]);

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
    paymentMethodOrder: ['apple_pay', 'google_pay', 'card'],
  };

  return (
    <div className="stripe-payment-container" style={{ padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
      {clientSecret && stripePromise ? (
        <Elements options={options} stripe={stripePromise}>
          <CheckoutForm 
            amount={amount} 
            onSuccess={onSuccess} 
            onError={(err) => console.error(err)}
          />
        </Elements>
      ) : (
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <Loader className="animate-spin" style={{ margin: '0 auto', color: '#cfb53b' }} />
          <p style={{ marginTop: '1rem', opacity: 0.7 }}>Initializing secure payment...</p>
        </div>
      )}
      
      <button 
        onClick={onCancel}
        style={{ 
          background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.5)', 
          marginTop: '1rem', width: '100%', cursor: 'pointer', fontSize: '0.9rem' 
        }}
      >
        Cancel Payment
      </button>
    </div>
  );
};

export default StripePayment;

