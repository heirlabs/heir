import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle } from 'lucide-react';
import BillingCard, { InvoiceHistory } from '../../components/developers/BillingCard';
import { PlanSelector } from '../../components/developers/PlanCard';
import { API } from '../../config';

export default function Billing() {
  const [searchParams] = useSearchParams();
  const [subscription, setSubscription] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingPlan, setProcessingPlan] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    // Check for successful checkout
    if (searchParams.get('success') === 'true') {
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 5000);
    }
    
    fetchBillingData();
  }, [searchParams]);

  const fetchBillingData = async () => {
    try {
      setLoading(true);
      
      const [subRes, invoicesRes] = await Promise.all([
        fetch(`${API.URL}/api/v1/billing/subscription`, { credentials: 'include' }),
        fetch(`${API.URL}/api/v1/billing/invoices`, { credentials: 'include' })
      ]);

      const [subData, invoicesData] = await Promise.all([
        subRes.json(),
        invoicesRes.json()
      ]);

      if (subData.success) {
        setSubscription(subData.data);
      }
      if (invoicesData.success) {
        setInvoices(invoicesData.data);
      }
    } catch (error) {
      console.error('Error fetching billing data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = async (plan) => {
    if (plan.id === 'enterprise') {
      // Handle enterprise contact
      window.location.href = '/contact?plan=enterprise';
      return;
    }

    if (plan.id === 'free') {
      // Already on free, do nothing
      return;
    }

    try {
      setProcessingPlan(plan.id);
      
      const response = await fetch(`${API.URL}/api/v1/billing/checkout`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: plan.id })
      });

      const data = await response.json();

      if (data.success && data.data.url) {
        // Redirect to Stripe Checkout
        window.location.href = data.data.url;
      } else {
        alert(data.error?.message || 'Failed to create checkout session');
      }
    } catch (error) {
      console.error('Error creating checkout:', error);
      alert('An error occurred. Please try again.');
    } finally {
      setProcessingPlan(null);
    }
  };

  const handleManageBilling = async () => {
    try {
      const response = await fetch(`${API.URL}/api/v1/billing/portal`, {
        method: 'POST',
        credentials: 'include'
      });

      const data = await response.json();

      if (data.success && data.data.url) {
        window.location.href = data.data.url;
      } else {
        alert(data.error?.message || 'Failed to open billing portal');
      }
    } catch (error) {
      console.error('Error opening billing portal:', error);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Success message */}
      {showSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="dev-alert dev-alert-success mb-6"
        >
          <CheckCircle size={20} style={{ color: 'var(--dev-success)' }} />
          <div>
            <p className="font-medium">Subscription activated!</p>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              Your new plan is now active. Enjoy your upgraded features!
            </p>
          </div>
        </motion.div>
      )}

      {/* Header */}
      <div className="mb-8">
        <h1 className="dev-page-title">Billing & Subscription</h1>
        <p className="dev-page-subtitle">
          Manage your subscription and payment methods
        </p>
      </div>

      {/* Current Subscription */}
      <div className="mb-8">
        <BillingCard
          subscription={subscription}
          onManage={handleManageBilling}
          onUpgrade={() => document.getElementById('plans').scrollIntoView({ behavior: 'smooth' })}
          loading={loading}
        />
      </div>

      {/* Plan Selection */}
      <div id="plans" className="mb-8">
        <h2 className="text-xl font-semibold mb-6">Available Plans</h2>
        <PlanSelector
          currentPlan={subscription?.plan}
          onSelectPlan={handleSelectPlan}
          loading={loading}
        />
      </div>

      {/* Feature Comparison */}
      <div className="dev-card mb-8">
        <h2 className="dev-card-title mb-6">Feature Comparison</h2>
        <div className="overflow-x-auto">
          <table className="dev-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th className="text-center">Free</th>
                <th className="text-center">Developer</th>
                <th className="text-center">Partner</th>
                <th className="text-center">Enterprise</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Monthly Requests</td>
                <td className="text-center">3,000</td>
                <td className="text-center">10,000</td>
                <td className="text-center">100,000</td>
                <td className="text-center">Unlimited</td>
              </tr>
              <tr>
                <td>Daily Rate Limit</td>
                <td className="text-center">100</td>
                <td className="text-center">500</td>
                <td className="text-center">5,000</td>
                <td className="text-center">Unlimited</td>
              </tr>
              <tr>
                <td>API Keys</td>
                <td className="text-center">1</td>
                <td className="text-center">5</td>
                <td className="text-center">Unlimited</td>
                <td className="text-center">Unlimited</td>
              </tr>
              <tr>
                <td>Webhooks</td>
                <td className="text-center">—</td>
                <td className="text-center">5</td>
                <td className="text-center">Unlimited</td>
                <td className="text-center">Unlimited</td>
              </tr>
              <tr>
                <td>Embeddable Wizard</td>
                <td className="text-center">—</td>
                <td className="text-center">—</td>
                <td className="text-center"><CheckCircle size={20} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
                <td className="text-center"><CheckCircle size={20} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
              </tr>
              <tr>
                <td>Custom Branding</td>
                <td className="text-center">—</td>
                <td className="text-center">—</td>
                <td className="text-center"><CheckCircle size={20} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
                <td className="text-center"><CheckCircle size={20} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
              </tr>
              <tr>
                <td>Priority Support</td>
                <td className="text-center">—</td>
                <td className="text-center">—</td>
                <td className="text-center"><CheckCircle size={20} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
                <td className="text-center"><CheckCircle size={20} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
              </tr>
              <tr>
                <td>SLA Guarantee</td>
                <td className="text-center">—</td>
                <td className="text-center">99.9%</td>
                <td className="text-center">99.95%</td>
                <td className="text-center">99.99%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice History */}
      <InvoiceHistory invoices={invoices} loading={loading} />

      {/* FAQ */}
      <div className="dev-card mt-8">
        <h2 className="dev-card-title mb-6">Frequently Asked Questions</h2>
        <div className="space-y-6">
          <div>
            <h3 className="font-medium mb-2">Can I change plans at any time?</h3>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              Yes, you can upgrade or downgrade your plan at any time. When upgrading, 
              you'll be charged the prorated difference. When downgrading, the change 
              takes effect at the end of your billing period.
            </p>
          </div>
          <div>
            <h3 className="font-medium mb-2">What happens if I exceed my limits?</h3>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              When you reach your monthly request limit, additional API calls will 
              return a 429 error. We recommend upgrading your plan before reaching 
              the limit to ensure uninterrupted service.
            </p>
          </div>
          <div>
            <h3 className="font-medium mb-2">Do you offer refunds?</h3>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              We offer a 7-day money-back guarantee for first-time subscribers. 
              Contact support within 7 days of your first payment for a full refund.
            </p>
          </div>
          <div>
            <h3 className="font-medium mb-2">How do I cancel my subscription?</h3>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              You can cancel your subscription at any time from the billing portal. 
              Your access will continue until the end of your current billing period.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

