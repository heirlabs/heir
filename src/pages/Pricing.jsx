import React, { useState } from 'react';
import { Check, X, ArrowRight, Zap, Shield, CreditCard, Percent, Repeat, Coins, Code, HelpCircle, FileText, Rocket, Settings } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import LoginModal from '../components/LoginModal';

export default function Pricing() {
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState('monthly');
  const navigate = useNavigate();

  // Payment options for deployment
  const paymentOptions = [
    {
      id: 'per-contract',
      name: 'Pay Per Contract',
      icon: FileText,
      price: 'From $199',
      description: 'One-time fee per deployment',
      details: 'Simple flat-rate pricing based on contract complexity. No ongoing fees.',
      bestFor: 'Single estate setup',
      color: '#cfb53b'
    },
    {
      id: 'percentage',
      name: 'Estate Percentage',
      icon: Percent,
      price: '0.1% - 0.5%',
      description: 'Scales with your estate value',
      details: 'Lower percentage for larger estates. Min $99, max $4,999.',
      bestFor: 'High-value estates',
      color: '#22c55e'
    },
    {
      id: 'subscription',
      name: 'Subscription',
      icon: Repeat,
      price: 'From $49/mo',
      description: 'Includes deployments + API',
      details: 'Best value for ongoing updates, monitoring, and API access.',
      bestFor: 'Professionals & frequent updates',
      color: '#6366f1',
      popular: true
    },
    {
      id: 'credits',
      name: 'Credit Packs',
      icon: CreditCard,
      price: 'From $499',
      description: 'Pre-purchase deployment credits',
      details: 'Buy 5 get 1 free. Credits never expire.',
      bestFor: 'Agencies & advisors',
      color: '#f59e0b'
    },
    {
      id: 'heir-token',
      name: 'Pay with HEIR',
      icon: Coins,
      price: '20% Off',
      description: 'Use HEIR tokens for any payment',
      details: 'Apply to any payment method above for instant savings.',
      bestFor: 'Token holders',
      color: '#ec4899'
    }
  ];

  // Subscription tiers (includes API access)
  const subscriptionTiers = [
    {
      name: 'Starter',
      monthlyPrice: '$49',
      annualPrice: '$470',
      deployments: '3 contracts/month',
      apiLimit: '1,000 requests/day',
      features: [
        'Unlimited drafts',
        '3 contract deployments/month',
        'API access (1K req/day)',
        'Basic monitoring',
        'Email support',
        'Standard templates'
      ],
      notIncluded: [
        'White-label',
        'Webhooks',
        'Priority support'
      ]
    },
    {
      name: 'Professional',
      monthlyPrice: '$149',
      annualPrice: '$1,430',
      deployments: '10 contracts/month',
      apiLimit: '10,000 requests/day',
      features: [
        'Everything in Starter',
        '10 contract deployments/month',
        'API access (10K req/day)',
        'Advanced monitoring & alerts',
        'Webhook integrations',
        'White-label portal',
        'Priority support',
        'All templates'
      ],
      notIncluded: [],
      popular: true
    },
    {
      name: 'Enterprise',
      monthlyPrice: 'Custom',
      annualPrice: 'Custom',
      deployments: 'Unlimited',
      apiLimit: 'Unlimited',
      features: [
        'Everything in Professional',
        'Unlimited deployments',
        'Unlimited API access',
        'Dedicated account manager',
        'Custom SLA',
        'On-premise option',
        'Custom integrations',
        '24/7 phone support'
      ],
      notIncluded: [],
      isCustom: true
    }
  ];

  // FAQ items
  const faqItems = [
    {
      question: 'Is it really free to create drafts?',
      answer: 'Yes! You can create, save, and edit unlimited estate plan drafts completely free. You only pay when you\'re ready to deploy your smart contract to the blockchain.'
    },
    {
      question: 'How do I choose which payment method is right for me?',
      answer: 'If you\'re setting up a single estate, pay-per-contract is simplest. For high-value estates, percentage-based can be more cost-effective. Professionals and those needing API access should consider subscriptions. Agencies deploying for clients benefit from credit packs.'
    },
    {
      question: 'What\'s included with API access?',
      answer: 'All subscription plans include API access with rate limits based on your tier. Free users get 100 requests/day. You can generate contracts programmatically, embed our wizard, set up webhooks, and integrate with your existing systems.'
    },
    {
      question: 'Can I switch payment methods later?',
      answer: 'Absolutely. Each deployment is independent—you can pay per contract once, then switch to a subscription later. Credit packs can be used anytime regardless of subscription status.'
    },
    {
      question: 'What happens to my drafts if I cancel?',
      answer: 'Your drafts are yours forever. Even without a subscription, you can access and edit your saved drafts. You\'ll just need to choose a payment method when you\'re ready to deploy.'
    },
    {
      question: 'How do HEIR token discounts work?',
      answer: 'Hold HEIR tokens in your connected wallet to unlock 20% off any payment. This applies to per-contract fees, percentage-based payments, subscriptions, and credit packs.'
    }
  ];

  const [openFaq, setOpenFaq] = useState(null);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)'
    }}>
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />

      {/* Navigation */}
      <nav style={{
        padding: '1.5rem 2rem',
        backdropFilter: 'blur(10px)',
        background: 'rgba(0,0,0,0.5)',
        borderBottom: '1px solid var(--color-border)',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div
            onClick={() => navigate('/')}
            style={{
              fontSize: '1.5rem',
              fontWeight: 'bold',
              color: '#cfb53b',
              cursor: 'pointer'
            }}
          >
            HEIR
          </div>
          <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
            <span onClick={() => navigate('/product')} style={{ cursor: 'pointer' }}>Product</span>
            <span onClick={() => navigate('/pricing')} style={{ cursor: 'pointer', color: '#cfb53b' }}>Pricing</span>
            <button
              onClick={() => setIsLoginModalOpen(true)}
              style={{
                padding: '0.5rem 1.5rem',
                background: '#cfb53b',
                color: '#000',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section - "Start Free" */}
      <section style={{ padding: '6rem 2rem 4rem', textAlign: 'center' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: 'rgba(34, 197, 94, 0.2)',
            borderRadius: '20px',
            marginBottom: '1.5rem',
            color: '#22c55e',
            fontSize: '0.9rem',
            fontWeight: '600'
          }}>
            <Check size={16} />
            Drafts are always free
          </div>
          
          <h1 style={{
            fontSize: '3.5rem',
            marginBottom: '1.5rem',
            background: 'linear-gradient(135deg, #cfb53b 0%, #fff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            lineHeight: 1.2
          }}>
            Start Free.<br />Pay When You Deploy.
          </h1>
          <p style={{
            fontSize: '1.3rem',
            color: 'var(--color-text-muted)',
            maxWidth: '600px',
            margin: '0 auto 2rem'
          }}>
            Create unlimited estate plan drafts at no cost. Choose how you pay only when you're ready to deploy your smart contract.
          </p>
          
          <button
            onClick={() => setIsLoginModalOpen(true)}
            style={{
              padding: '1rem 2.5rem',
              background: '#cfb53b',
              color: '#000',
              border: 'none',
              borderRadius: '12px',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            Create Your First Draft <ArrowRight size={20} />
          </button>
        </motion.div>
      </section>

      {/* How It Works */}
      <section style={{ padding: '3rem 2rem', background: 'var(--color-surface)' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '1.5rem', textAlign: 'center', marginBottom: '2rem', color: 'var(--color-text)' }}>
            How It Works
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '2rem',
            textAlign: 'center'
          }}>
            {[
              { step: '1', icon: FileText, title: 'Draft', desc: 'Create your estate plan using our guided wizard. Save anytime—it\'s free.' },
              { step: '2', icon: Settings, title: 'Customize', desc: 'Add beneficiaries, set conditions, configure your dead man\'s switch.' },
              { step: '3', icon: Rocket, title: 'Deploy', desc: 'Choose your payment method and deploy to the blockchain.' }
            ].map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                style={{ position: 'relative' }}
              >
                <div style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  background: 'rgba(207, 181, 59, 0.1)',
                  border: '2px solid #cfb53b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1rem',
                  color: '#cfb53b'
                }}>
                  <item.icon size={24} />
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{item.title}</h3>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Payment Options */}
      <section style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{
            fontSize: '2.5rem',
            textAlign: 'center',
            marginBottom: '1rem'
          }}>
            Choose How You Pay
          </h2>
          <p style={{
            textAlign: 'center',
            color: 'var(--color-text-muted)',
            marginBottom: '3rem',
            maxWidth: '600px',
            margin: '0 auto 3rem'
          }}>
            When you're ready to deploy, pick the payment method that works best for your situation.
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1.5rem'
          }}>
            {paymentOptions.map((option, idx) => (
              <motion.div
                key={option.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                style={{
                  padding: '1.5rem',
                  background: option.popular ? `rgba(${option.color === '#6366f1' ? '99, 102, 241' : '255, 255, 255'}, 0.1)` : 'var(--color-surface)',
                  borderRadius: '16px',
                  border: option.popular ? `2px solid ${option.color}` : '1px solid var(--color-border)',
                  position: 'relative',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  cursor: 'pointer'
                }}
                whileHover={{ 
                  transform: 'translateY(-4px)',
                  boxShadow: `0 10px 40px rgba(0,0,0,0.3)`
                }}
                onClick={() => setIsLoginModalOpen(true)}
              >
                {option.popular && (
                  <div style={{
                    position: 'absolute',
                    top: '-12px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: option.color,
                    color: 'var(--color-text)',
                    padding: '0.2rem 0.8rem',
                    borderRadius: '12px',
                    fontSize: '0.7rem',
                    fontWeight: 'bold',
                    textTransform: 'uppercase'
                  }}>
                    Best Value
                  </div>
                )}

                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: `${option.color}20`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem'
                }}>
                  <option.icon size={24} color={option.color} />
                </div>

                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>
                  {option.name}
                </h3>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: option.color, marginBottom: '0.5rem' }}>
                  {option.price}
                </div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                  {option.description}
                </p>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginBottom: '1rem' }}>
                  {option.details}
                </p>
                <div style={{
                  padding: '0.4rem 0.8rem',
                  background: 'var(--color-surface)',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  color: 'var(--color-text-muted)'
                }}>
                  Best for: {option.bestFor}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Subscription Plans */}
      <section style={{ padding: '5rem 2rem', background: 'var(--color-surface)' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: 'rgba(99, 102, 241, 0.2)',
            borderRadius: '20px',
            marginBottom: '1rem',
            color: '#818cf8',
            fontSize: '0.85rem'
          }}>
            <Code size={16} />
            API Access Included
          </div>
          
          <h2 style={{
            fontSize: '2.5rem',
            marginBottom: '1rem'
          }}>
            Subscription Plans
          </h2>
          <p style={{
            color: 'var(--color-text-muted)',
            marginBottom: '1.5rem',
            maxWidth: '600px'
          }}>
            For professionals, developers, and those who need ongoing access. Every plan includes API access.
          </p>

          {/* Billing Toggle */}
          <div style={{
            display: 'flex',
            gap: '0.5rem',
            marginBottom: '2.5rem'
          }}>
            <button
              onClick={() => setBillingCycle('monthly')}
              style={{
                padding: '0.5rem 1.25rem',
                background: billingCycle === 'monthly' ? '#6366f1' : 'transparent',
                color: billingCycle === 'monthly' ? 'var(--color-text)' : 'var(--color-text-muted)',
                border: '1px solid rgba(99, 102, 241, 0.5)',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '0.9rem'
              }}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('annual')}
              style={{
                padding: '0.5rem 1.25rem',
                background: billingCycle === 'annual' ? '#6366f1' : 'transparent',
                color: billingCycle === 'annual' ? 'var(--color-text)' : 'var(--color-text-muted)',
                border: '1px solid rgba(99, 102, 241, 0.5)',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '0.9rem'
              }}
            >
              Annual <span style={{ color: '#22c55e', marginLeft: '0.25rem' }}>Save 20%</span>
            </button>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.5rem'
          }}>
            {subscriptionTiers.map((tier, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                style={{
                  padding: '2rem',
                  background: tier.popular ? 'rgba(99, 102, 241, 0.1)' : 'var(--color-surface)',
                  borderRadius: '16px',
                  border: tier.popular ? '2px solid #6366f1' : '1px solid var(--color-border)',
                  position: 'relative'
                }}
              >
                {tier.popular && (
                  <div style={{
                    position: 'absolute',
                    top: '-12px',
                    right: '20px',
                    background: '#6366f1',
                    color: 'var(--color-text)',
                    padding: '0.2rem 0.8rem',
                    borderRadius: '12px',
                    fontSize: '0.75rem',
                    fontWeight: 'bold'
                  }}>
                    MOST POPULAR
                  </div>
                )}

                <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
                  {tier.name}
                </h3>
                <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#6366f1', marginBottom: '0.25rem' }}>
                  {billingCycle === 'monthly' ? tier.monthlyPrice : tier.annualPrice}
                  {!tier.isCustom && (
                    <span style={{ fontSize: '1rem', color: 'var(--color-text-muted)' }}>
                      /{billingCycle === 'monthly' ? 'mo' : 'yr'}
                    </span>
                  )}
                </div>
                
                <div style={{
                  display: 'flex',
                  gap: '1rem',
                  marginBottom: '1.5rem',
                  paddingBottom: '1rem',
                  borderBottom: '1px solid var(--color-border)'
                }}>
                  <div style={{ fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--color-text-muted)' }}>Deployments:</span>
                    <div style={{ fontWeight: '600' }}>{tier.deployments}</div>
                  </div>
                  <div style={{ fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--color-text-muted)' }}>API:</span>
                    <div style={{ fontWeight: '600' }}>{tier.apiLimit}</div>
                  </div>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  {tier.features.map((feature, fidx) => (
                    <div
                      key={fidx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginBottom: '0.6rem',
                        fontSize: '0.9rem'
                      }}
                    >
                      <Check size={14} color="#22c55e" />
                      <span>{feature}</span>
                    </div>
                  ))}
                  {tier.notIncluded.map((feature, nidx) => (
                    <div
                      key={nidx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginBottom: '0.6rem',
                        opacity: 0.5,
                        fontSize: '0.9rem'
                      }}
                    >
                      <X size={14} color="#ef4444" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => tier.isCustom ? window.location.href = 'mailto:sales@heir.es' : setIsLoginModalOpen(true)}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    background: tier.popular ? '#6366f1' : tier.isCustom ? 'transparent' : 'transparent',
                    color: tier.popular ? '#fff' : '#6366f1',
                    border: tier.popular ? 'none' : '1px solid #6366f1',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    fontSize: '0.95rem'
                  }}
                >
                  {tier.isCustom ? 'Contact Sales' : 'Start Free Trial'}
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Developer API Section */}
      <section style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <div style={{
            padding: '2.5rem',
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(99, 102, 241, 0.05) 100%)',
            borderRadius: '20px',
            border: '1px solid rgba(99, 102, 241, 0.2)'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '2rem', flexWrap: 'wrap' }}>
              <div style={{ flex: '1', minWidth: '280px' }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.4rem 0.8rem',
                  background: 'rgba(99, 102, 241, 0.2)',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  color: '#818cf8',
                  fontSize: '0.8rem'
                }}>
                  <Code size={14} />
                  FOR DEVELOPERS
                </div>
                <h3 style={{ fontSize: '1.8rem', marginBottom: '1rem' }}>Build on HEIR</h3>
                <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
                  Access our headless API to generate contracts programmatically, embed our wizard, 
                  and integrate inheritance planning into your applications.
                </p>
                <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <Check size={16} color="#22c55e" />
                    <span style={{ fontSize: '0.9rem' }}>Free tier: 100 requests/day</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <Check size={16} color="#22c55e" />
                    <span style={{ fontSize: '0.9rem' }}>All subscriptions include API access</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Check size={16} color="#22c55e" />
                    <span style={{ fontSize: '0.9rem' }}>OpenAPI spec & SDKs available</span>
                  </div>
                </div>
                <a 
                  href="https://docs.heir.es" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 1.5rem',
                    background: '#6366f1',
                    color: 'var(--color-text)',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    textDecoration: 'none',
                    fontSize: '0.9rem'
                  }}
                >
                  View API Docs <ArrowRight size={16} />
                </a>
              </div>
              
              <div style={{ 
                flex: '0 0 280px',
                background: 'var(--color-surface)',
                borderRadius: '12px',
                padding: '1.5rem',
                fontFamily: 'monospace',
                fontSize: '0.8rem'
              }}>
                <div style={{ color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}># Generate a contract</div>
                <div style={{ color: '#22c55e' }}>curl</div>
                <div style={{ color: 'var(--color-text-muted)', paddingLeft: '1rem' }}>
                  -X POST api.heir.es/v1/generate \<br />
                  -H "Authorization: Bearer $KEY" \<br />
                  -d '&#123;"blockchain": "evm"&#125;'
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HEIR Token Discount */}
      <section style={{ padding: '4rem 2rem', background: 'var(--color-surface)' }}>
        <div style={{ maxWidth: '700px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: 'linear-gradient(135deg, #cfb53b 0%, #f59e0b 100%)',
            borderRadius: '20px',
            marginBottom: '1rem',
            color: '#000',
            fontWeight: 'bold',
            fontSize: '0.85rem'
          }}>
            <Coins size={16} />
            HEIR TOKEN HOLDERS
          </div>
          <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>
            Save 20% on Everything
          </h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>
            Hold HEIR tokens in your connected wallet and automatically receive 20% off 
            any payment method—per-contract, percentage, subscriptions, or credit packs.
          </p>
          <button
            onClick={() => setIsLoginModalOpen(true)}
            style={{
              padding: '0.875rem 2rem',
              background: 'transparent',
              color: '#cfb53b',
              border: '2px solid #cfb53b',
              borderRadius: '10px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Connect Wallet to Check Eligibility
          </button>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '700px', margin: '0 auto' }}>
          <h2 style={{
            fontSize: '2rem',
            textAlign: 'center',
            marginBottom: '2.5rem'
          }}>
            Frequently Asked Questions
          </h2>

          {faqItems.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              style={{
                marginBottom: '1rem',
                background: 'var(--color-surface)',
                borderRadius: '12px',
                overflow: 'hidden'
              }}
            >
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                style={{
                  width: '100%',
                  padding: '1.25rem',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--color-text)',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '1rem',
                  fontWeight: '500'
                }}
              >
                {item.question}
                <HelpCircle 
                  size={18} 
                  style={{ 
                    transform: openFaq === idx ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.2s',
                    opacity: 0.5
                  }} 
                />
              </button>
              {openFaq === idx && (
                <div style={{
                  padding: '0 1.25rem 1.25rem',
                  color: 'var(--color-text-muted)',
                  lineHeight: 1.6
                }}>
                  {item.answer}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section style={{
        padding: '5rem 2rem',
        textAlign: 'center',
        background: 'linear-gradient(180deg, transparent 0%, rgba(207, 181, 59, 0.05) 100%)'
      }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
        >
          <h2 style={{
            fontSize: '2.5rem',
            marginBottom: '1rem'
          }}>
            Ready to Secure Your Legacy?
          </h2>
          <p style={{
            fontSize: '1.1rem',
            marginBottom: '2rem',
            color: 'var(--color-text-muted)'
          }}>
            Start building your estate plan today—completely free.
          </p>
          <button
            onClick={() => setIsLoginModalOpen(true)}
            style={{
              padding: '1.2rem 3rem',
              background: '#cfb53b',
              color: '#000',
              border: 'none',
              borderRadius: '12px',
              fontSize: '1.1rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            Create Free Draft <ArrowRight size={22} />
          </button>
          <p style={{
            marginTop: '1rem',
            color: 'var(--color-text-muted)',
            fontSize: '0.9rem'
          }}>
            No credit card required
          </p>
        </motion.div>
      </section>

      {/* Footer */}
      <footer style={{
        padding: '2rem',
        borderTop: '1px solid var(--color-border)',
        textAlign: 'center',
        color: 'var(--color-text-muted)'
      }}>
        <p>&copy; 2024 HEIR Protocol. All rights reserved.</p>
      </footer>
    </div>
  );
}
