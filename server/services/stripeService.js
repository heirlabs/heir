import Stripe from 'stripe';
import dotenv from 'dotenv';

dotenv.config();

class StripeService {
  constructor() {
    if (process.env.STRIPE_SECRET_KEY) {
      this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    } else {
      console.warn('STRIPE_SECRET_KEY not found. Stripe service will be disabled.');
      this.stripe = null;
    }
  }

  /**
   * Create a PaymentIntent for gas fees
   * @param {number} amountUSD - Amount in USD
   * @param {string} email - User email for receipt
   * @param {Object} metadata - Additional info (contract type, network)
   */
  async createPaymentIntent(amountUSD, email, metadata = {}) {
    if (!this.stripe) throw new Error('Stripe not configured');

    try {
      // Amount in cents
      const amount = Math.round(amountUSD * 100);
      
      // Enforce minimum charge - allow small amounts for Apple Pay testing
      if (amount < 50 && !metadata.test) {
        throw new Error('Minimum payment amount is $0.50');
      }

      const paymentIntent = await this.stripe.paymentIntents.create({
        amount,
        currency: 'usd',
        receipt_email: email,
        metadata: {
          ...metadata,
          service: 'heir_contract_deployment'
        },
        automatic_payment_methods: {
          enabled: true,
        },
      });

      return {
        clientSecret: paymentIntent.client_secret,
        paymentId: paymentIntent.id
      };
    } catch (error) {
      console.error('Stripe createPaymentIntent failed:', error);
      throw error;
    }
  }

  /**
   * Verify a payment was successful
   * @param {string} paymentId 
   */
  async verifyPayment(paymentId) {
    if (!this.stripe) return false;

    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentId);
      return paymentIntent.status === 'succeeded';
    } catch (error) {
      console.error('Stripe verification failed:', error);
      return false;
    }
  }
}

export default new StripeService();
