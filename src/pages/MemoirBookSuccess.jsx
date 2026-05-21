import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Package, Truck, Clock, Mail } from 'lucide-react';
import { API } from '../config';
import { CsrfService } from '../services/csrf';

const MemoirBookSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState(null);

  useEffect(() => {
    const sessionId = searchParams.get('memoir_session');
    if (sessionId) {
      loadOrder(sessionId);
    } else {
      setLoading(false);
    }
  }, [searchParams]);

  const loadOrder = async (sessionId) => {
    try {
      const response = await fetch(`${API.MEMOIR_BOOK_ORDER}/${sessionId}`, { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        setOrder(data.order);
      } else {
        setError('Unable to load order details. Your order was still processed — check your email for confirmation.');
      }
    } catch {
      setError('Network error loading order details. Your order was still processed — check your email for confirmation.');
    }
    setLoading(false);
  };

  const resendConfirmation = async () => {
    if (!order?._id) return;
    setResending(true);
    setResendStatus(null);
    const headers = await CsrfService.getHeaders().catch(() => ({}));
    const response = await fetch(`${API.MEMOIR_BOOK_ORDER}/${order._id}/resend-confirmation`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...headers }
    }).catch(() => null);
    if (response?.ok) {
      const data = await response.json();
      setResendStatus(data.confirmationEmail?.sentAt
        ? `Resent to ${order.email}`
        : 'Could not resend — please contact support@heir.es.');
      if (data.confirmationEmail) {
        setOrder({ ...order, confirmationEmail: data.confirmationEmail });
      }
    } else {
      setResendStatus('Could not resend — please contact support@heir.es.');
    }
    setResending(false);
  };

  const statusSteps = [
    { key: 'confirmed', label: 'Order Confirmed', icon: <CheckCircle size={20} />, done: true },
    { key: 'generating', label: 'Generating Your Book', icon: <Clock size={20} />, done: order?.pdfStatus === 'generated' },
    { key: 'printing', label: 'Printing & Binding', icon: <Package size={20} />, done: ['shipped', 'in_production'].includes(order?.luluStatus) },
    { key: 'shipped', label: 'Shipped', icon: <Truck size={20} />, done: order?.luluStatus === 'shipped' }
  ];

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.checkIcon}>
          <CheckCircle size={48} color="#cfb53b" />
        </div>

        <h1 style={styles.title}>Your Book is on its Way!</h1>
        <p style={styles.subtitle}>
          Thank you for preserving your legacy. We're now generating your personalized book and will have it printed and shipped to you.
        </p>

        {error && (
          <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 12, padding: '1rem', marginBottom: '1.5rem', textAlign: 'left' }}>
            <p style={{ color: '#f87171', fontSize: '0.85rem', margin: 0 }}>{error}</p>
          </div>
        )}

        {!loading && !order && !error && (
          <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 12, padding: '1rem', marginBottom: '1.5rem', textAlign: 'left' }}>
            <p style={{ color: '#f87171', fontSize: '0.9rem', margin: 0 }}>
              We couldn't find your order yet. If Stripe just confirmed payment, this can take a few seconds — please refresh in a moment. Your card was either fully charged or not charged at all; we'll always send confirmation to your email when an order succeeds.
            </p>
          </div>
        )}

        {order && (
          <div style={styles.orderCard}>
            <h3 style={styles.orderTitle}>Order Details</h3>
            <div style={styles.orderRow}>
              <span style={styles.orderLabel}>Order ID</span>
              <span style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{order._id}</span>
            </div>
            {(() => {
              const soft = order.productSnapshot?.softcoverQuantity || 0;
              const hard = order.productSnapshot?.hardcoverQuantity || 0;
              if (soft + hard > 0) {
                return (
                  <>
                    {soft > 0 && <div style={styles.orderRow}><span style={styles.orderLabel}>Softcover</span><span>{soft} {soft === 1 ? 'copy' : 'copies'}</span></div>}
                    {hard > 0 && <div style={styles.orderRow}><span style={styles.orderLabel}>Hardcover</span><span>{hard} {hard === 1 ? 'copy' : 'copies'}</span></div>}
                  </>
                );
              }
              return (
                <>
                  <div style={styles.orderRow}>
                    <span style={styles.orderLabel}>Edition</span>
                    <span>{order.productSnapshot?.bookType === 'hardcover' ? 'Hardcover' : 'Softcover'}</span>
                  </div>
                  <div style={styles.orderRow}>
                    <span style={styles.orderLabel}>Quantity</span>
                    <span>{order.productSnapshot?.quantity || 1}</span>
                  </div>
                </>
              );
            })()}
            {order.amountPaid && (
              <div style={styles.orderRow}>
                <span style={styles.orderLabel}>Total</span>
                <span>${(order.amountPaid / 100).toFixed(2)}</span>
              </div>
            )}
            <div style={styles.orderRow}>
              <span style={styles.orderLabel}>Confirmation email</span>
              <span style={{ color: order.confirmationEmail?.sentAt ? '#34d399' : '#cfb53b' }}>
                {order.confirmationEmail?.sentAt
                  ? `Sent to ${order.email}`
                  : order.confirmationEmail?.lastError
                    ? 'Send failed — we are retrying'
                    : 'Queued'}
              </span>
            </div>
            <div style={styles.orderRow}>
              <span style={styles.orderLabel}>PDF status</span>
              <span style={{ color: order.pdfStatus === 'failed' ? '#f87171' : 'inherit' }}>
                {order.pdfStatus === 'generated' ? 'Generated' : order.pdfStatus === 'failed' ? 'Failed — support will follow up' : 'Generating…'}
              </span>
            </div>
          </div>
        )}

        <div style={styles.timeline}>
          {statusSteps.map((step, i) => (
            <div key={step.key} style={styles.timelineStep}>
              <div style={{
                ...styles.timelineIcon,
                background: step.done ? 'rgba(207,181,59,0.2)' : 'var(--color-surface)',
                color: step.done ? '#cfb53b' : 'var(--color-text-muted)'
              }}>
                {step.icon}
              </div>
              <span style={{
                ...styles.timelineLabel,
                color: step.done ? '#cfb53b' : 'var(--color-text-muted)'
              }}>
                {step.label}
              </span>
              {i < statusSteps.length - 1 && (
                <div style={{
                  ...styles.timelineLine,
                  background: step.done ? '#cfb53b' : 'var(--color-border)'
                }} />
              )}
            </div>
          ))}
        </div>

        <p style={styles.emailNote}>
          We'll send you an email with tracking information once your book ships.
        </p>

        {order && (
          <div style={{ marginBottom: '1.25rem' }}>
            <button
              type="button"
              onClick={resendConfirmation}
              disabled={resending}
              style={{ ...styles.trackButton, opacity: resending ? 0.6 : 1, display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Mail size={14} />
              {resending ? 'Resending confirmation…' : 'Resend confirmation email'}
            </button>
            {resendStatus && (
              <p style={{ ...styles.emailNote, marginTop: '0.5rem' }}>{resendStatus}</p>
            )}
          </div>
        )}

        <div style={styles.actions}>
          {order && (
            <button
              type="button"
              style={styles.trackButton}
              onClick={() => navigate(`/book/status/${order._id}`)}
            >
              Track Order
            </button>
          )}
          <button
            type="button"
            style={styles.dashboardButton}
            onClick={() => navigate('/dashboard?section=memoir')}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: '100vh',
    background: '#000',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem'
  },
  container: {
    maxWidth: 520,
    width: '100%',
    textAlign: 'center'
  },
  checkIcon: {
    marginBottom: '1.5rem'
  },
  title: {
    fontSize: '1.8rem',
    fontWeight: 700,
    margin: '0 0 0.75rem'
  },
  subtitle: {
    color: 'rgba(235,235,245,0.60)',
    lineHeight: 1.6,
    margin: '0 0 2rem'
  },
  orderCard: {
    background: 'rgba(120,120,128,0.20)',
    borderRadius: 12,
    padding: '1.25rem',
    marginBottom: '2rem',
    textAlign: 'left'
  },
  orderTitle: {
    margin: '0 0 0.75rem',
    fontSize: '0.95rem',
    color: '#cfb53b'
  },
  orderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.4rem 0',
    fontSize: '0.9rem',
    borderBottom: '1px solid rgba(84,84,88,0.35)'
  },
  orderLabel: {
    color: 'rgba(235,235,245,0.60)'
  },
  timeline: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '2rem',
    padding: '0 0.5rem',
    position: 'relative'
  },
  timelineStep: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
    flex: 1,
    position: 'relative'
  },
  timelineIcon: {
    width: 40,
    height: 40,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  timelineLabel: {
    fontSize: '0.75rem',
    textAlign: 'center',
    maxWidth: 80
  },
  timelineLine: {
    position: 'absolute',
    top: 20,
    left: '60%',
    width: '80%',
    height: 2,
    zIndex: 0
  },
  emailNote: {
    fontSize: '0.85rem',
    color: 'rgba(235,235,245,0.45)',
    marginBottom: '2rem'
  },
  actions: {
    display: 'flex',
    gap: '1rem',
    justifyContent: 'center',
    flexWrap: 'wrap'
  },
  trackButton: {
    background: 'rgba(207,181,59,0.15)',
    border: '1px solid rgba(207,181,59,0.35)',
    color: '#cfb53b',
    padding: '0.7rem 1.5rem',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: '0.9rem'
  },
  dashboardButton: {
    background: 'rgba(120,120,128,0.20)',
    border: '1px solid rgba(84,84,88,0.65)',
    color: '#fff',
    padding: '0.7rem 1.5rem',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: '0.9rem'
  }
};

export default MemoirBookSuccess;
