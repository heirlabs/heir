import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, Zap, Crown, Rocket, Loader2, AlertTriangle, Package, CreditCard, ExternalLink } from 'lucide-react';
import { API } from '../../config';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    period: 'forever',
    icon: Zap,
    color: 'from-gray-500 to-gray-600',
    features: [
      '1,000 tokens per day',
      'Daily reset at midnight UTC',
      'Conversation memory (50 messages)',
      'All models available',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 19,
    period: '/month',
    icon: Crown,
    color: 'from-emerald-500 to-teal-500',
    popular: true,
    features: [
      '100,000 tokens per month',
      'Monthly billing cycle reset',
      'Conversation memory (50 messages)',
      'All models available',
      'Priority inference',
    ],
  },
  {
    id: 'max',
    name: 'Max',
    price: 199,
    period: '/month',
    icon: Rocket,
    color: 'from-purple-500 to-pink-500',
    features: [
      '1,000,000 tokens per month',
      'Monthly billing cycle reset',
      'Conversation memory (50 messages)',
      'All models available',
      'Priority inference',
      'Early access to new models',
    ],
  },
];

export default function MorbiBilling() {
  const [searchParams] = useSearchParams();
  const [wallet, setWallet] = useState(null);
  const [creditPacks, setCreditPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(null);
  const [creditPackLoading, setCreditPackLoading] = useState(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const fetchWallet = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`${API.URL}/api/morbi/wallet`, { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json.success) {
      setWallet(json.data);
    }
    setLoading(false);
  }, []);

  const fetchCreditPacks = useCallback(async () => {
    const res = await fetch(`${API.URL}/api/morbi/credit-packs`);
    if (!res.ok) return;
    const json = await res.json();
    if (json.success) {
      setCreditPacks(json.data);
    }
  }, []);

  useEffect(() => {
    const checkoutParam = searchParams.get('checkout');
    const creditsParam = searchParams.get('credits');

    if (checkoutParam === 'success') {
      setSuccessMessage('Subscription activated! Your upgraded Morbi plan is now active.');
      setTimeout(() => setSuccessMessage(null), 6000);
    } else if (creditsParam === 'success') {
      setSuccessMessage('Credit pack purchased! Your bonus tokens have been added.');
      setTimeout(() => setSuccessMessage(null), 6000);
    }

    fetchWallet().catch(e => setError(e.message));
    fetchCreditPacks().catch(() => {});
  }, [fetchWallet, fetchCreditPacks, searchParams]);

  const handleUpgrade = async (planId) => {
    if (planId === 'free') return;
    setCheckoutLoading(planId);
    setError(null);
    const res = await fetch(`${API.URL}/api/morbi/checkout`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: planId })
    });
    const json = await res.json();
    setCheckoutLoading(null);
    if (json.success && json.data?.checkoutUrl) {
      window.location.href = json.data.checkoutUrl;
    } else {
      setError(json.error || 'Failed to create checkout session');
    }
  };

  const handleBuyCredits = async (packId) => {
    setCreditPackLoading(packId);
    setError(null);
    const res = await fetch(`${API.URL}/api/morbi/credits/checkout`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packType: packId })
    });
    const json = await res.json();
    setCreditPackLoading(null);
    if (json.success && json.data?.checkoutUrl) {
      window.location.href = json.data.checkoutUrl;
    } else {
      setError(json.error || 'Failed to create checkout session');
    }
  };

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    setError(null);
    const res = await fetch(`${API.URL}/api/morbi/portal`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const json = await res.json();
    setPortalLoading(false);
    if (json.success && json.data?.portalUrl) {
      window.location.href = json.data.portalUrl;
    } else {
      setError(json.error || 'Failed to open billing portal');
    }
  };

  const currentPlan = wallet?.plan || 'free';

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {successMessage && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="dev-alert dev-alert-success mb-6"
        >
          <CheckCircle size={20} style={{ color: 'var(--dev-success)' }} />
          <div>
            <p className="font-medium">{successMessage}</p>
          </div>
        </motion.div>
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="dev-alert dev-alert-error mb-6"
        >
          <AlertTriangle size={20} />
          <p>{error}</p>
        </motion.div>
      )}

      <div className="mb-8">
        <h1 className="dev-page-title">Billing</h1>
        <p className="dev-page-subtitle">Manage your Morbi subscription, buy token packs, and monitor usage</p>
      </div>

      {/* Current plan & balance summary */}
      <div className="dev-card mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm mb-1" style={{ color: 'var(--dev-text-muted)' }}>Current Plan</p>
            {loading ? (
              <div className="dev-skeleton h-8 w-32" />
            ) : (
              <p className="text-2xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
                Morbi {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-sm mb-1" style={{ color: 'var(--dev-text-muted)' }}>Plan Tokens Remaining</p>
            {loading ? (
              <div className="dev-skeleton h-8 w-24 ml-auto" />
            ) : (
              <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
                {(wallet?.tokensRemaining ?? 0).toLocaleString()}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-sm mb-1" style={{ color: 'var(--dev-text-muted)' }}>Bonus Tokens</p>
            {loading ? (
              <div className="dev-skeleton h-8 w-24 ml-auto" />
            ) : (
              <p className="text-2xl font-bold" style={{ color: (wallet?.bonusTokens || 0) > 0 ? 'var(--dev-accent, #10b981)' : 'var(--color-text)' }}>
                {(wallet?.bonusTokens ?? 0).toLocaleString()}
              </p>
            )}
          </div>
          {wallet?.nextReset && (
            <div className="text-right">
              <p className="text-sm mb-1" style={{ color: 'var(--dev-text-muted)' }}>
                {currentPlan === 'free' ? 'Daily Reset' : 'Period Ends'}
              </p>
              <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
                {new Date(wallet.nextReset).toLocaleDateString('en-US', {
                  month: 'short', day: 'numeric', year: 'numeric'
                })}
              </p>
            </div>
          )}
        </div>

        {/* Subscription management for paid plans */}
        {wallet?.hasSubscription && (
          <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--dev-border, #333)' }}>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <CreditCard size={16} style={{ color: 'var(--dev-text-muted)' }} />
                <span className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
                  {wallet.cancelAtPeriodEnd
                    ? 'Cancels at end of period'
                    : 'Active subscription'}
                  {wallet.currentPeriodEnd && (
                    <> &middot; Renews {new Date(wallet.currentPeriodEnd).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</>
                  )}
                </span>
              </div>
              <button
                className="dev-btn dev-btn-ghost text-sm"
                onClick={handleManageSubscription}
                disabled={portalLoading}
              >
                {portalLoading ? (
                  <><Loader2 size={14} className="animate-spin" /> Opening...</>
                ) : (
                  <><ExternalLink size={14} /> Manage Subscription</>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {PLANS.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          const isUpgrade = PLANS.findIndex(p => p.id === plan.id) > PLANS.findIndex(p => p.id === currentPlan);
          const PlanIcon = plan.icon;

          return (
            <div
              key={plan.id}
              className={`dev-card relative ${isCurrent ? 'dev-plan-current' : ''}`}
              style={plan.popular ? { border: '2px solid var(--dev-accent)' } : undefined}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-semibold rounded-full">
                  Most Popular
                </span>
              )}

              <div className={`w-12 h-12 mb-4 rounded-xl flex items-center justify-center bg-gradient-to-br ${plan.color}`}>
                <PlanIcon size={24} className="text-white" />
              </div>

              <h3 className="text-xl font-bold mb-1" style={{ color: 'var(--color-text)' }}>{plan.name}</h3>
              <p className="mb-4">
                <span className="text-3xl font-bold" style={{ color: 'var(--color-text)' }}>
                  ${plan.price}
                </span>
                <span className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>
                  {plan.period}
                </span>
              </p>

              <ul className="space-y-2 mb-6">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle size={16} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--dev-success)' }} />
                    <span style={{ color: 'var(--dev-text-secondary)' }}>{f}</span>
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <button className="dev-btn dev-btn-secondary w-full" disabled>
                  Current Plan
                </button>
              ) : isUpgrade ? (
                <button
                  className="dev-btn dev-btn-primary w-full"
                  onClick={() => handleUpgrade(plan.id)}
                  disabled={!!checkoutLoading}
                >
                  {checkoutLoading === plan.id ? (
                    <><Loader2 size={16} className="animate-spin" /> Processing...</>
                  ) : (
                    `Upgrade to ${plan.name}`
                  )}
                </button>
              ) : (
                <button className="dev-btn dev-btn-ghost w-full" disabled>
                  Downgrade
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Credit Packs */}
      <div id="credits" className="mb-8">
        <div className="mb-4">
          <h2 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>
            <Package size={20} className="inline-block mr-2 align-text-bottom" />
            Token Packs
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--dev-text-secondary)' }}>
            Buy bonus tokens that never expire and work alongside any plan. Plan tokens are consumed first; bonus tokens kick in when your plan allowance runs out.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {creditPacks.map((pack) => {
            const perThousand = ((pack.priceUSD / pack.tokens) * 1000).toFixed(2);
            return (
              <div
                key={pack.id}
                className="dev-card relative"
                style={pack.popular ? { border: '2px solid var(--dev-accent)' } : undefined}
              >
                {pack.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-semibold rounded-full whitespace-nowrap">
                    Best Value
                  </span>
                )}
                <div className="mb-3">
                  <h3 className="font-bold text-lg" style={{ color: 'var(--color-text)' }}>{pack.name}</h3>
                  <p className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>
                    {pack.tokens.toLocaleString()} tokens
                  </p>
                </div>
                <p className="mb-1">
                  <span className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>${pack.priceUSD}</span>
                  <span className="text-xs ml-1" style={{ color: 'var(--dev-text-muted)' }}>one-time</span>
                </p>
                <p className="text-xs mb-4" style={{ color: 'var(--dev-text-muted)' }}>
                  ${perThousand}/1k tokens
                  {pack.savings && (
                    <span className="ml-1 px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: 'var(--dev-success-bg, rgba(16,185,129,0.1))', color: 'var(--dev-success, #10b981)' }}>
                      {pack.savings}
                    </span>
                  )}
                </p>
                <button
                  className="dev-btn dev-btn-primary w-full text-sm"
                  onClick={() => handleBuyCredits(pack.id)}
                  disabled={!!creditPackLoading}
                >
                  {creditPackLoading === pack.id ? (
                    <><Loader2 size={14} className="animate-spin" /> Processing...</>
                  ) : (
                    'Buy Now'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feature comparison */}
      <div className="dev-card mb-8">
        <h2 className="dev-card-title mb-6">Plan Comparison</h2>
        <div className="overflow-x-auto">
          <table className="dev-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th className="text-center">Free</th>
                <th className="text-center">Pro</th>
                <th className="text-center">Max</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Token Allowance</td>
                <td className="text-center">1,000/day</td>
                <td className="text-center">100,000/mo</td>
                <td className="text-center">1,000,000/mo</td>
              </tr>
              <tr>
                <td>Reset Cycle</td>
                <td className="text-center">Daily (midnight UTC)</td>
                <td className="text-center">Monthly</td>
                <td className="text-center">Monthly</td>
              </tr>
              <tr>
                <td>Conversation Memory</td>
                <td className="text-center">50 messages</td>
                <td className="text-center">50 messages</td>
                <td className="text-center">50 messages</td>
              </tr>
              <tr>
                <td>Models</td>
                <td className="text-center">All</td>
                <td className="text-center">All</td>
                <td className="text-center">All + Early Access</td>
              </tr>
              <tr>
                <td>Priority Inference</td>
                <td className="text-center">—</td>
                <td className="text-center"><CheckCircle size={18} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
                <td className="text-center"><CheckCircle size={18} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
              </tr>
              <tr>
                <td>Bonus Token Packs</td>
                <td className="text-center"><CheckCircle size={18} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
                <td className="text-center"><CheckCircle size={18} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
                <td className="text-center"><CheckCircle size={18} style={{ color: 'var(--dev-success)' }} className="mx-auto" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ */}
      <div className="dev-card">
        <h2 className="dev-card-title mb-6">Frequently Asked Questions</h2>
        <div className="space-y-6">
          <div>
            <h3 className="font-medium mb-2" style={{ color: 'var(--color-text)' }}>What are tokens?</h3>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              Tokens are the unit of text processing for Morbi. Roughly 1 token equals 4 characters of English text.
              A typical chat message uses 50-500 tokens; the response may use more depending on length.
            </p>
          </div>
          <div>
            <h3 className="font-medium mb-2" style={{ color: 'var(--color-text)' }}>What are bonus tokens?</h3>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              Bonus tokens are purchased via one-time token packs. They never expire and are not affected by plan
              resets. Your plan allowance is consumed first; bonus tokens are only used when your plan tokens run out.
            </p>
          </div>
          <div>
            <h3 className="font-medium mb-2" style={{ color: 'var(--color-text)' }}>When does my allowance reset?</h3>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              Free plan resets daily at midnight UTC. Pro and Max plans reset on your monthly billing date.
              Bonus tokens are never reset.
            </p>
          </div>
          <div>
            <h3 className="font-medium mb-2" style={{ color: 'var(--color-text)' }}>What happens if I hit my plan limit?</h3>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              If you have bonus tokens, they will be used automatically. If you have no bonus tokens remaining,
              chat requests will return a "throttled" response until your plan resets or you purchase more tokens.
            </p>
          </div>
          <div>
            <h3 className="font-medium mb-2" style={{ color: 'var(--color-text)' }}>Can I cancel anytime?</h3>
            <p className="text-sm" style={{ color: 'var(--dev-text-secondary)' }}>
              Yes. Use the "Manage Subscription" button above to cancel via Stripe. Your subscription continues
              until the end of the billing period, then you are downgraded to Free. Bonus tokens are kept.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
