import React from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';

// Load Stripe with publishable key
const STRIPE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
if (!STRIPE_KEY) {
  console.error('VITE_STRIPE_PUBLISHABLE_KEY is not set. Stripe will not function.');
}
const stripePromise = STRIPE_KEY ? loadStripe(STRIPE_KEY) : Promise.resolve(null);

const stripeOptions = {
  appearance: {
    theme: 'night',
    variables: {
      colorPrimary: '#cfb53b',
      colorBackground: 'rgba(255, 255, 255, 0.03)',
      colorText: '#ffffff',
      colorDanger: '#ef4444',
      fontFamily: '"Instrument Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      spacingUnit: '4px',
      borderRadius: '10px',
    },
  },
};

function StripeProvider({ children }) {
  return (
    <Elements stripe={stripePromise} options={stripeOptions}>
      {children}
    </Elements>
  );
}

export default StripeProvider;