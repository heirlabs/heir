import { motion } from 'framer-motion';
import { CreditCard, ExternalLink, BarChart3 } from 'lucide-react';

/**
 * BillingCard - Current subscription and billing overview
 * @param {object} subscription - Current subscription data
 * @param {function} onManage - Open Stripe customer portal
 * @param {function} onUpgrade - Navigate to upgrade page
 */
export default function BillingCard({
  subscription,
  onManage,
  onUpgrade,
  loading = false
}) {
  const MotionDiv = motion.div;
  const {
    plan = 'free',
    status = 'active',
    usage = {},
    limits = {},
    currentPeriodEnd,
    paymentMethod
  } = subscription || {};

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const usagePercentage = limits.requestsPerMonth 
    ? Math.min(100, (usage.currentMonth / limits.requestsPerMonth) * 100)
    : 0;

  const planPrices = {
    free: 0,
    developer: 29,
    partner: 199,
    enterprise: 'Custom'
  };

  const planColors = {
    free: 'from-green-500 to-emerald-500',
    developer: 'from-blue-500 to-cyan-500',
    partner: 'from-purple-500 to-indigo-500',
    enterprise: 'from-amber-500 to-orange-500'
  };

  if (loading) {
    return (
      <div className="dev-card">
        <div className="flex justify-between mb-6">
          <div className="dev-skeleton h-8 w-48" />
          <div className="dev-skeleton h-8 w-32" />
        </div>
        <div className="space-y-4">
          <div className="dev-skeleton h-4 w-full" />
          <div className="dev-skeleton h-4 w-3/4" />
          <div className="dev-skeleton h-8 w-full rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <MotionDiv 
      className="dev-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className={`text-2xl font-bold bg-gradient-to-r ${planColors[plan]} bg-clip-text text-transparent`}>
              {plan.charAt(0).toUpperCase() + plan.slice(1)} Plan
            </span>
            <span className={`dev-badge ${
              status === 'active' ? 'dev-badge-success' : 
              status === 'past_due' ? 'dev-badge-warning' : 
              'dev-badge-error'
            }`}>
              {status}
            </span>
          </div>
          <p style={{ color: 'var(--dev-text-secondary)' }}>
            {typeof planPrices[plan] === 'number' 
              ? planPrices[plan] === 0 
                ? 'Free forever'
                : `$${planPrices[plan]}/month`
              : planPrices[plan]
            }
          </p>
        </div>

        <div className="flex gap-2">
          {plan !== 'free' && (
            <button onClick={onManage} className="dev-btn dev-btn-secondary">
              <CreditCard size={16} />
              Manage Billing
              <ExternalLink size={12} />
            </button>
          )}
          {plan !== 'enterprise' && (
            <button onClick={onUpgrade} className="dev-btn dev-btn-primary">
              Upgrade Plan
            </button>
          )}
        </div>
      </div>

      {/* Usage section */}
      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span style={{ color: 'var(--dev-text-secondary)' }}>API Requests This Month</span>
            <span className="font-medium" style={{ color: 'var(--color-text)' }}>
              {(usage.currentMonth || 0).toLocaleString()} / {
                limits.requestsPerMonth === -1 
                  ? 'Unlimited' 
                  : (limits.requestsPerMonth || 0).toLocaleString()
              }
            </span>
          </div>
          
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--dev-card-border)' }}>
            <motion.div
              className={`h-full bg-gradient-to-r ${
                usagePercentage > 90 ? 'from-red-500 to-pink-500' :
                usagePercentage > 70 ? 'from-yellow-500 to-orange-500' :
                'from-indigo-500 to-purple-500'
              }`}
              initial={{ width: 0 }}
              animate={{ width: `${usagePercentage}%` }}
              transition={{ duration: 0.5, delay: 0.2 }}
            />
          </div>
          
          {usagePercentage > 80 && (
            <p className="text-xs mt-2" style={{ color: 'var(--dev-warning)' }}>
              ⚠️ You've used {usagePercentage.toFixed(0)}% of your monthly quota
            </p>
          )}
        </div>

        {/* Additional limits */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4" style={{ borderTop: '1px solid var(--color-border)' }}>
          <div>
            <p className="text-xs mb-1" style={{ color: 'var(--dev-text-muted)' }}>API Keys</p>
            <p className="font-medium">
              {limits.apiKeys === -1 ? 'Unlimited' : limits.apiKeys}
            </p>
          </div>
          <div>
            <p className="text-xs mb-1" style={{ color: 'var(--dev-text-muted)' }}>Webhooks</p>
            <p className="font-medium">
              {limits.webhooks === -1 ? 'Unlimited' : limits.webhooks === 0 ? 'Not included' : limits.webhooks}
            </p>
          </div>
          <div>
            <p className="text-xs mb-1" style={{ color: 'var(--dev-text-muted)' }}>Embed</p>
            <p className="font-medium">
              {limits.embed ? 'Included' : 'Not included'}
            </p>
          </div>
          <div>
            <p className="text-xs mb-1" style={{ color: 'var(--dev-text-muted)' }}>Next Billing</p>
            <p className="font-medium">
              {plan === 'free' ? 'N/A' : formatDate(currentPeriodEnd)}
            </p>
          </div>
        </div>
      </div>

      {/* Payment method */}
      {paymentMethod && plan !== 'free' && (
        <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--color-border)' }}>
          <div className="flex items-center gap-3 text-sm">
            <CreditCard size={20} style={{ color: 'var(--dev-text-muted)' }} />
            <span style={{ color: 'var(--dev-text-secondary)' }}>
              {paymentMethod.brand} •••• {paymentMethod.last4}
            </span>
            <span style={{ color: 'var(--dev-text-muted)' }}>
              Expires {paymentMethod.expMonth}/{paymentMethod.expYear}
            </span>
          </div>
        </div>
      )}
    </MotionDiv>
  );
}

/**
 * InvoiceHistory - List of past invoices
 */
export function InvoiceHistory({ invoices = [], loading }) {
  if (loading) {
    return (
      <div className="dev-card">
        <div className="dev-skeleton h-6 w-32 mb-4" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="dev-skeleton h-12 w-full mb-2" />
        ))}
      </div>
    );
  }

  return (
    <div className="dev-card">
      <h3 className="dev-card-title mb-4">Invoice History</h3>
      
      {invoices.length === 0 ? (
        <p className="text-center py-4" style={{ color: 'var(--dev-text-muted)' }}>No invoices yet</p>
      ) : (
        <div className="space-y-2">
          {invoices.map((invoice) => (
            <div 
              key={invoice.id}
              className="flex items-center justify-between py-3 px-4 rounded-lg"
              style={{ background: 'var(--dev-accent-bg)' }}
            >
              <div>
                <p className="font-medium">{invoice.description || 'Subscription'}</p>
                <p className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>
                  {new Date(invoice.date).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-medium">${(invoice.amount / 100).toFixed(2)}</span>
                <span className={`dev-badge ${
                  invoice.status === 'paid' ? 'dev-badge-success' : 'dev-badge-warning'
                }`}>
                  {invoice.status}
                </span>
                {invoice.invoicePdf && (
                  <a 
                    href={invoice.invoicePdf}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dev-btn dev-btn-ghost dev-btn-sm"
                  >
                    PDF
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

