import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { API } from '../../config';
import '../../styles/filings.css';
import {
  CreditCard, DollarSign, Zap, Clock, Check, AlertCircle,
  Shield, Info, ChevronDown, ChevronUp, Lock
} from 'lucide-react';

// Priority options with pricing
const PRIORITY_OPTIONS = [
  {
    id: 'standard',
    name: 'Standard Processing',
    description: 'Normal processing time',
    timeline: '5-10 business days',
    extraFee: 0
  },
  {
    id: 'rush',
    name: 'Rush Processing',
    description: 'Expedited handling',
    timeline: '2-3 business days',
    extraFee: 49
  },
  {
    id: '24hour',
    name: '24-Hour Processing',
    description: 'Priority handling',
    timeline: '1 business day',
    extraFee: 99
  },
  {
    id: 'same_day',
    name: 'Same Day Processing',
    description: 'Fastest available',
    timeline: 'Same business day',
    extraFee: 199
  }
];

function PaymentStep({ fees, options, paymentComplete, onOptionsChange, onPaymentComplete, errors, filingId }) {
  const stripe = useStripe();
  const elements = useElements();
  
  const [selectedPriority, setSelectedPriority] = useState(options?.priority || 'standard');
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [clientSecret, setClientSecret] = useState(null);
  const [paymentError, setPaymentError] = useState(null);
  const [cardComplete, setCardComplete] = useState(false);

  const hasError = (field) => errors?.some(e => e.field === field);

  // Calculate total with priority fee
  const priorityFee = PRIORITY_OPTIONS.find(p => p.id === selectedPriority)?.extraFee || 0;
  const totalFees = (fees?.stateFee || 0) + (fees?.serviceFee || 0) + priorityFee;

  const handlePriorityChange = (priorityId) => {
    setSelectedPriority(priorityId);
    onOptionsChange({ 
      ...options, 
      priority: priorityId,
      expedited: priorityId !== 'standard'
    });
  };

  // Create payment intent when component mounts or total changes
  useEffect(() => {
    if (totalFees > 0 && filingId && !clientSecret && !paymentComplete) {
      createPaymentIntent();
    }
  }, [totalFees, filingId, paymentComplete]);

  const createPaymentIntent = async () => {
    try {
      const response = await fetch(`${API.URL}/api/stripe-filings/create-payment-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filingId,
          amount: totalFees,
          currency: 'usd'
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setClientSecret(data.clientSecret);
      } else {
        setPaymentError(data.error || 'Failed to create payment intent');
      }
    } catch (error) {
      console.error('Error creating payment intent:', error);
      setPaymentError('Failed to initialize payment');
    }
  };

  const handleCardChange = (event) => {
    setCardComplete(event.complete);
    setPaymentError(event.error ? event.error.message : null);
  };

  const handlePayment = async () => {
    if (!stripe || !elements || !clientSecret) {
      setPaymentError('Payment system not ready');
      return;
    }

    setIsProcessing(true);
    setPaymentError(null);

    const cardElement = elements.getElement(CardElement);

    try {
      // Confirm the payment with 3D Secure support
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
        },
      });

      if (error) {
        console.error('Payment failed:', error);
        setPaymentError(error.message);
      } else if (paymentIntent.status === 'succeeded') {
        // Payment succeeded
        onPaymentComplete(paymentIntent.id);
        
        // Confirm with backend
        await fetch(`${API.URL}/api/stripe-filings/confirm-payment`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            paymentIntentId: paymentIntent.id
          }),
        });
      }
    } catch (err) {
      console.error('Payment error:', err);
      setPaymentError('Payment failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  // Compute resolved colors for Stripe CardElement (iframes can't access CSS custom properties)
  const stripeTextColor = typeof window !== 'undefined'
    ? getComputedStyle(document.documentElement).getPropertyValue('--color-text').trim() || '#374151'
    : '#374151';
  const stripePlaceholderColor = typeof window !== 'undefined'
    ? getComputedStyle(document.documentElement).getPropertyValue('--color-text-subtle').trim() || '#6b7280'
    : '#6b7280';

  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column',
      gap: '1.5rem'
    },
    section: {
      background: 'var(--color-surface)',
      borderRadius: '16px',
      border: '1px solid var(--color-border)',
      overflow: 'hidden'
    },
    sectionHeader: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '1rem 1.25rem',
      borderBottom: '1px solid var(--color-border)'
    },
    sectionTitle: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      fontSize: '1rem',
      fontWeight: '600',
      color: 'var(--color-text)'
    },
    sectionContent: {
      padding: '1.25rem'
    },
    feeRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0.75rem 0',
      borderBottom: '1px solid var(--color-border)'
    },
    feeLabel: {
      fontSize: '0.95rem',
      color: 'var(--color-text-muted)'
    },
    feeValue: {
      fontSize: '0.95rem',
      color: 'var(--color-text)',
      fontWeight: '500'
    },
    totalRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '1rem 0',
      marginTop: '0.5rem',
      borderTop: '1px solid var(--color-border)'
    },
    totalLabel: {
      fontSize: '1.1rem',
      fontWeight: '600',
      color: 'var(--color-text)'
    },
    totalValue: {
      fontSize: '1.5rem',
      fontWeight: '700',
      color: '#cfb53b'
    },
    priorityGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '0.75rem'
    },
    priorityCard: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '1rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease'
    },
    priorityCardSelected: {
      background: 'rgba(207, 181, 59, 0.1)',
      borderColor: '#cfb53b'
    },
    priorityHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '0.5rem'
    },
    priorityName: {
      fontWeight: '600',
      color: 'var(--color-text)',
      fontSize: '0.95rem'
    },
    priorityFee: {
      color: '#cfb53b',
      fontWeight: '600',
      fontSize: '0.9rem'
    },
    priorityDesc: {
      fontSize: '0.8rem',
      color: 'var(--color-text-muted)',
      marginBottom: '0.5rem'
    },
    priorityTimeline: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.375rem',
      fontSize: '0.8rem',
      color: 'var(--color-text-muted)'
    },
    paymentForm: {
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem'
    },
    inputGroup: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.375rem'
    },
    inputRow: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '1rem'
    },
    label: {
      fontSize: '0.85rem',
      fontWeight: '500',
      color: 'var(--color-text)'
    },
    input: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '10px',
      padding: '0.875rem 1rem',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      outline: 'none',
      transition: 'border-color 0.2s ease'
    },
    payButton: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.5rem',
      background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
      border: 'none',
      borderRadius: '12px',
      padding: '1rem',
      color: '#0a0a0a',
      fontSize: '1rem',
      fontWeight: '600',
      cursor: 'pointer',
      marginTop: '1rem',
      transition: 'all 0.2s ease'
    },
    payButtonDisabled: {
      opacity: 0.5,
      cursor: 'not-allowed'
    },
    successBanner: {
      background: 'rgba(34, 197, 94, 0.1)',
      border: '1px solid rgba(34, 197, 94, 0.3)',
      borderRadius: '12px',
      padding: '1.25rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem'
    },
    successIcon: {
      width: '48px',
      height: '48px',
      borderRadius: '50%',
      background: 'rgba(34, 197, 94, 0.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    securityNote: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      fontSize: '0.8rem',
      color: 'var(--color-text-muted)',
      marginTop: '1rem'
    },
    infoBox: {
      background: 'rgba(59, 130, 246, 0.1)',
      border: '1px solid rgba(59, 130, 246, 0.3)',
      borderRadius: '12px',
      padding: '1rem',
      display: 'flex',
      gap: '0.75rem',
      marginBottom: '1rem'
    },
    stripeElementWrapper: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '10px',
      padding: '0.875rem 1rem',
      transition: 'border-color 0.2s ease'
    },
    errorMessage: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      color: '#ef4444',
      fontSize: '0.9rem',
      marginTop: '0.5rem'
    }
  };

  if (paymentComplete) {
    return (
      <div style={styles.container}>
        <motion.div 
          style={styles.successBanner}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div style={styles.successIcon}>
            <Check size={24} color="#22c55e" />
          </div>
          <div>
            <div style={{ fontWeight: '600', color: '#86efac', marginBottom: '0.25rem' }}>
              Payment Successful
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
              Your payment of {formatCurrency(totalFees)} has been processed. Continue to review and submit your filing.
            </div>
          </div>
        </motion.div>

        <div style={styles.section}>
          <div style={styles.sectionContent}>
            <div style={styles.feeRow}>
              <span style={styles.feeLabel}>State Filing Fee</span>
              <span style={styles.feeValue}>{formatCurrency(fees?.stateFee)}</span>
            </div>
            <div style={styles.feeRow}>
              <span style={styles.feeLabel}>Service Fee</span>
              <span style={styles.feeValue}>{formatCurrency(fees?.serviceFee)}</span>
            </div>
            {priorityFee > 0 && (
              <div style={styles.feeRow}>
                <span style={styles.feeLabel}>Priority Processing</span>
                <span style={styles.feeValue}>{formatCurrency(priorityFee)}</span>
              </div>
            )}
            <div style={styles.totalRow}>
              <span style={styles.totalLabel}>Total Paid</span>
              <span style={styles.totalValue}>{formatCurrency(totalFees)}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Info Box */}
      {totalFees === 0 && (
        <div style={styles.infoBox}>
          <Info size={20} color="#3b82f6" style={{ flexShrink: 0 }} />
          <div style={{ fontSize: '0.9rem', color: 'var(--color-text)' }}>
            No payment is required for this filing. You can proceed to the next step.
          </div>
        </div>
      )}

      {/* Fee Breakdown */}
      <div style={styles.section}>
        <div 
          style={styles.sectionHeader}
          onClick={() => setShowBreakdown(!showBreakdown)}
          role="button"
        >
          <div style={styles.sectionTitle}>
            <DollarSign size={20} color="#cfb53b" />
            Fee Breakdown
          </div>
          {showBreakdown ? <ChevronUp size={20} color="var(--color-text-muted)" /> : <ChevronDown size={20} color="var(--color-text-muted)" />}
        </div>
        
        {showBreakdown && (
          <div style={styles.sectionContent}>
            <div style={styles.feeRow}>
              <span style={styles.feeLabel}>State Filing Fee</span>
              <span style={styles.feeValue}>{formatCurrency(fees?.stateFee)}</span>
            </div>
            <div style={styles.feeRow}>
              <span style={styles.feeLabel}>Service Fee</span>
              <span style={styles.feeValue}>{formatCurrency(fees?.serviceFee)}</span>
            </div>
            {priorityFee > 0 && (
              <div style={styles.feeRow}>
                <span style={styles.feeLabel}>Priority Processing</span>
                <span style={styles.feeValue}>{formatCurrency(priorityFee)}</span>
              </div>
            )}
            <div style={styles.totalRow}>
              <span style={styles.totalLabel}>Total</span>
              <span style={styles.totalValue}>{formatCurrency(totalFees)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Processing Speed */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionTitle}>
            <Zap size={20} color="#cfb53b" />
            Processing Speed
          </div>
        </div>
        <div style={styles.sectionContent}>
          <div style={styles.priorityGrid}>
            {PRIORITY_OPTIONS.map((priority) => (
              <motion.div
                key={priority.id}
                style={{
                  ...styles.priorityCard,
                  ...(selectedPriority === priority.id ? styles.priorityCardSelected : {})
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handlePriorityChange(priority.id)}
              >
                <div style={styles.priorityHeader}>
                  <span style={styles.priorityName}>{priority.name}</span>
                  {priority.extraFee > 0 ? (
                    <span style={styles.priorityFee}>+{formatCurrency(priority.extraFee)}</span>
                  ) : (
                    <span style={{ color: '#22c55e', fontSize: '0.8rem', fontWeight: '500' }}>Included</span>
                  )}
                </div>
                <div style={styles.priorityDesc}>{priority.description}</div>
                <div style={styles.priorityTimeline}>
                  <Clock size={14} />
                  {priority.timeline}
                </div>
                {selectedPriority === priority.id && (
                  <Check size={16} color="#cfb53b" style={{ position: 'absolute', top: '0.75rem', right: '0.75rem' }} />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Payment Form */}
      {totalFees > 0 && (
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <div style={styles.sectionTitle}>
              <CreditCard size={20} color="#cfb53b" />
              Payment Details
            </div>
          </div>
          <div style={styles.sectionContent}>
            <div style={styles.paymentForm}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Card Details</label>
                <div style={styles.stripeElementWrapper}>
                  <CardElement
                    options={{
                      style: {
                        base: {
                          fontSize: '16px',
                          color: stripeTextColor,
                          '::placeholder': {
                            color: stripePlaceholderColor,
                          },
                          iconColor: '#cfb53b',
                        },
                        invalid: {
                          color: '#ef4444',
                          iconColor: '#ef4444',
                        },
                      },
                      hidePostalCode: true,
                    }}
                    onChange={handleCardChange}
                  />
                </div>
              </div>

              {paymentError && (
                <div style={styles.errorMessage}>
                  <AlertCircle size={16} />
                  {paymentError}
                </div>
              )}

              <button
                style={{
                  ...styles.payButton,
                  ...(!stripe || !cardComplete || isProcessing ? styles.payButtonDisabled : {})
                }}
                onClick={handlePayment}
                disabled={!stripe || !cardComplete || isProcessing}
              >
                {isProcessing ? (
                  <>Processing...</>
                ) : (
                  <>
                    <Lock size={18} />
                    Pay {formatCurrency(totalFees)}
                  </>
                )}
              </button>

              <div style={styles.securityNote}>
                <Shield size={14} />
                Your payment is secured with 256-bit SSL encryption and 3D Secure
              </div>
            </div>
          </div>
        </div>
      )}

      {hasError('payment') && (
        <motion.div 
          style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '12px',
            padding: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <AlertCircle size={20} color="#ef4444" />
          <span style={{ color: '#fca5a5' }}>
            Please complete payment before continuing.
          </span>
        </motion.div>
      )}
    </div>
  );
}

export default PaymentStep;
