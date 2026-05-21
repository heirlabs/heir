import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

/**
 * PlanCard - Subscription tier display card
 * @param {string} name - Plan name
 * @param {number} price - Monthly price
 * @param {string} description - Plan description
 * @param {array} features - List of features
 * @param {boolean} featured - Highlight as popular/recommended
 * @param {boolean} current - Is this the user's current plan
 * @param {function} onSelect - Callback when plan is selected
 */
export default function PlanCard({
  name,
  price,
  description,
  features = [],
  featured = false,
  current = false,
  disabled = false,
  onSelect,
  loading = false
}) {
  const MotionDiv = motion.div;
  const handleSelect = () => {
    if (!disabled && !current) {
      onSelect?.();
    }
  };

  if (loading) {
    return (
      <div className="dev-plan-card">
        <div className="dev-skeleton h-6 w-24 mx-auto mb-4" />
        <div className="dev-skeleton h-12 w-32 mx-auto mb-2" />
        <div className="dev-skeleton h-4 w-48 mx-auto mb-6" />
        <div className="space-y-3 mb-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="dev-skeleton h-4 w-full" />
          ))}
        </div>
        <div className="dev-skeleton h-10 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <MotionDiv 
      className={`dev-plan-card ${featured ? 'featured' : ''} ${current ? 'dev-plan-current' : ''}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -4 }}
    >
      {featured && !current && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-semibold px-3 py-1 rounded-full">
          Most Popular
        </span>
      )}

      {current && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-white text-xs font-semibold px-3 py-1 rounded-full" style={{ background: 'var(--dev-success)' }}>
          Current Plan
        </span>
      )}

      <h3 className="dev-plan-name">{name}</h3>
      
      <div className="dev-plan-price">
        {price === 0 ? (
          'Free'
        ) : price === -1 ? (
          'Custom'
        ) : (
          <>
            ${price}
            <span>/mo</span>
          </>
        )}
      </div>
      
      <p className="dev-plan-description">{description}</p>

      <div className="dev-plan-features">
        {features.map((feature, index) => (
          <div key={index} className="dev-plan-feature">
            <Check size={20} style={{ color: 'var(--dev-success)' }} className="flex-shrink-0" />
            <span>{feature}</span>
          </div>
        ))}
      </div>

      <button
        onClick={handleSelect}
        disabled={disabled || current}
        className={`w-full dev-btn ${
          current 
            ? 'dev-btn-secondary cursor-default'
            : featured 
            ? 'dev-btn-primary' 
            : 'dev-btn-secondary'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {current 
          ? 'Current Plan' 
          : price === -1 
          ? 'Contact Sales'
          : price === 0
          ? 'Get Started'
          : 'Upgrade'
        }
      </button>
    </MotionDiv>
  );
}

/**
 * PlanSelector - Grid of plan cards
 */
export function PlanSelector({ currentPlan, onSelectPlan, loading }) {
  const plans = [
    {
      name: 'Free',
      price: 0,
      description: 'For trying out the API',
      features: [
        '100 requests per day',
        '1 API key',
        'Basic contract generation',
        'Community support',
        'Public endpoints only'
      ]
    },
    {
      name: 'Developer',
      price: 29,
      description: 'For individual developers',
      features: [
        '10,000 requests per month',
        '5 API keys',
        'All contract templates',
        'Webhook subscriptions',
        'Email support',
        '99.9% uptime SLA'
      ]
    },
    {
      name: 'Partner',
      price: 199,
      description: 'For businesses & integrators',
      featured: true,
      features: [
        '100,000 requests per month',
        'Unlimited API keys',
        'Embeddable wizard',
        'White-label options',
        'Priority support',
        'Custom webhooks',
        'Usage analytics'
      ]
    },
    {
      name: 'Enterprise',
      price: -1,
      description: 'For large organizations',
      features: [
        'Unlimited requests',
        'Dedicated infrastructure',
        'Custom integrations',
        'SLA guarantees',
        'Dedicated support',
        'On-premise deployment',
        'Custom contracts'
      ]
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {plans.map((plan) => (
        <PlanCard
          key={plan.name}
          {...plan}
          current={currentPlan?.toLowerCase() === plan.name.toLowerCase()}
          loading={loading}
          onSelect={() => onSelectPlan?.(plan)}
        />
      ))}
    </div>
  );
}

