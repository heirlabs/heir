import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, ArrowRight, Package, Truck, CheckCircle, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';
import BookPreview3D from '../book/BookPreview3D';
import { useNavigate } from 'react-router-dom';

/**
 * BookTab — 6th tab in the Memoir dashboard.
 * Shows the "Create Your Legacy Book" CTA, in-progress sessions, and past orders.
 */
const BookTab = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = await CsrfService.getHeaders().catch(() => ({}));
      const [ordersRes, sessionsRes] = await Promise.all([
        fetch(`${API.MEMOIR_BOOK_ORDERS}`, {
          credentials: 'include',
          headers,
        }),
        fetch(`${API.MEMOIR_BOOK_SESSIONS}`, {
          credentials: 'include',
          headers,
        }),
      ]);

      const [ordersData, sessionsData] = await Promise.all([
        ordersRes.ok ? ordersRes.json() : ordersRes.json().catch(() => ({})),
        sessionsRes.ok ? sessionsRes.json() : sessionsRes.json().catch(() => ({}))
      ]);

      if (!ordersRes.ok || !sessionsRes.ok) {
        const message = ordersData.error || sessionsData.error || 'Unable to load your memoir books right now.';
        setOrders(ordersRes.ok ? (ordersData.orders || []) : []);
        setSessions(sessionsRes.ok ? (sessionsData.sessions || []) : []);
        setError(message);
        return;
      }

      setOrders(ordersData.orders || []);
      setSessions(sessionsData.sessions || []);
    } catch (err) {
      console.error('Failed to load book data:', err);
      setError('Unable to load your books. Please try refreshing the page.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const inProgressSessions = sessions.filter(s => !s.completedAt);
  const hasInProgress = inProgressSessions.length > 0;

  const handleStart = () => {
    navigate('/book?prepopulate=true');
  };

  const handleResume = (sessionId) => {
    navigate(`/book?session=${sessionId}`);
  };

  const getSessionProgress = (session) => {
    const completed = session.completedSteps?.length || 0;
    const total = Math.max(1, session.totalSteps || 1);
    return Math.round((completed / total) * 100);
  };

  const formatDisplayDate = (value, fallback = 'Recently') => {
    if (!value) return fallback;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return fallback;
    return parsed.toLocaleDateString();
  };

  const getOrderStatusIcon = (order) => {
    if (order.luluStatus === 'shipped') return <Truck size={18} />;
    if (order.luluStatus === 'in_production' || order.luluStatus === 'created' || order.luluStatus === 'production_ready') return <Package size={18} />;
    if (order.pdfStatus === 'generating') return <RefreshCw size={18} style={{ animation: 'spin 2s linear infinite' }} />;
    if (order.pdfStatus === 'failed') return <AlertCircle size={18} />;
    if (order.shippedAt) return <CheckCircle size={18} />;
    return <Clock size={18} />;
  };

  const getOrderStatusLabel = (order) => {
    if (order.shippedAt && order.trackingNumber) return 'Shipped';
    if (order.luluStatus === 'in_production') return 'Printing';
    if (order.luluStatus === 'production_ready') return 'Queued for Print';
    if (order.luluStatus === 'created') return 'Submitted to Printer';
    if (order.pdfStatus === 'generating') return 'Generating PDF';
    if (order.pdfStatus === 'generated') return 'PDF Ready';
    if (order.pdfStatus === 'failed') return 'Generation Failed';
    if (order.pdfStatus === 'pending') return 'Processing';
    return 'Confirmed';
  };

  const getOrderStatusColor = (order) => {
    if (order.shippedAt) return '#4ade80';
    if (order.pdfStatus === 'failed') return '#f87171';
    if (order.pdfStatus === 'generating') return '#fbbf24';
    return '#cfb53b';
  };

  return (
    <section style={styles.container}>
      {/* Hero CTA Card */}
      <div style={styles.heroCard}>
        <div style={styles.heroContent}>
          <div style={styles.heroText}>
            <h2 style={styles.heroTitle}>Create Your Legacy Book</h2>
            <p style={styles.heroDescription}>
              Transform your memories, stories, and wisdom into a beautifully printed book.
              Walk through a guided interview and receive a personalized hardcover or softcover
              book shipped directly to your door.
            </p>
            <div style={styles.priceRow}>
              <span style={styles.priceTag}>Softcover and hardcover options</span>
              <span style={styles.priceDivider}>|</span>
              <span style={styles.priceTag}>Final pricing shown at checkout</span>
            </div>
            <div style={styles.heroActions}>
              {hasInProgress ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleResume(inProgressSessions[0].sessionId)}
                    style={styles.primaryButton}
                  >
                    Resume Your Book
                    <ArrowRight size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={handleStart}
                    style={styles.secondaryButton}
                  >
                    Start New
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStart}
                  style={styles.primaryButton}
                >
                  Start Your Book
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
          <div style={styles.heroPreview}>
            <BookPreview3D
              coverDesign={{ colorTheme: 'gold', titleText: 'My Life, My Legacy' }}
              personalInfo={{}}
              size="medium"
            />
          </div>
        </div>
      </div>

      {/* In-Progress Sessions */}
      {inProgressSessions.length > 0 && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>In Progress</h3>
          <div style={styles.sessionGrid}>
            {inProgressSessions.map((session) => {
              const progress = getSessionProgress(session);
              return (
                <div key={session.sessionId} style={styles.sessionCard}>
                  <div style={styles.sessionHeader}>
                    <BookOpen size={18} style={{ color: '#cfb53b' }} />
                    <div style={{ flex: 1 }}>
                      <p style={styles.sessionName}>
                        {session.coverDesign?.titleText || 'My Life, My Legacy'}
                      </p>
                      <p style={styles.sessionMeta}>
                        Started {formatDisplayDate(session.createdAt || session.startedAt || session.lastActiveAt)}
                      </p>
                    </div>
                  </div>
                  <div style={styles.progressBarOuter}>
                    <div style={{ ...styles.progressBarInner, width: `${progress}%` }} />
                  </div>
                  <div style={styles.sessionFooter}>
                    <span style={styles.progressLabel}>{progress}% complete</span>
                    <button
                      type="button"
                      onClick={() => handleResume(session.sessionId)}
                      style={styles.resumeButton}
                    >
                      Continue
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Past Orders */}
      {orders.length > 0 && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>Your Books</h3>
          <div style={styles.orderGrid}>
            {orders.map((order) => (
              <div key={order._id} style={styles.orderCard}>
                <div style={styles.orderHeader}>
                  <div style={{ ...styles.orderStatusIcon, color: getOrderStatusColor(order) }}>
                    {getOrderStatusIcon(order)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={styles.orderTitle}>
                      {(() => {
                        const soft = order.productSnapshot?.softcoverQuantity || 0;
                        const hard = order.productSnapshot?.hardcoverQuantity || 0;
                        if (soft > 0 && hard > 0) return `${soft} softcover + ${hard} hardcover`;
                        if (hard > 0) return `${hard} hardcover`;
                        if (soft > 0) return `${soft} softcover`;
                        return order.productSnapshot?.bookType === 'hardcover' ? 'Hardcover Edition' : 'Softcover Edition';
                      })()}
                    </p>
                    <p style={styles.orderMeta}>
                      Ordered {formatDisplayDate(order.createdAt)}
                    </p>
                  </div>
                  <span style={{
                    ...styles.orderBadge,
                    background: `${getOrderStatusColor(order)}22`,
                    color: getOrderStatusColor(order),
                  }}>
                    {getOrderStatusLabel(order)}
                  </span>
                </div>

                {order.trackingNumber && (
                  <div style={styles.trackingRow}>
                    <Truck size={14} style={{ opacity: 0.7 }} />
                    <span style={styles.trackingLabel}>Tracking:</span>
                    {order.trackingUrl ? (
                      <a
                        href={order.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={styles.trackingLink}
                      >
                        {order.trackingNumber}
                      </a>
                    ) : (
                      <span style={styles.trackingNumber}>{order.trackingNumber}</span>
                    )}
                  </div>
                )}

                <div style={styles.orderFooter}>
                  <span style={styles.orderPrice}>
                    ${(order.amountPaid / 100).toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/book/status/${order._id}`)}
                    style={styles.detailsButton}
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div style={{
          background: 'rgba(248,113,113,0.08)',
          border: '1px solid rgba(248,113,113,0.25)',
          borderRadius: 12,
          padding: '1rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem'
        }}>
          <AlertCircle size={18} style={{ color: '#f87171', flexShrink: 0 }} />
          <span style={{ fontSize: '0.9rem', color: '#f87171' }}>{error}</span>
          <button
            type="button"
            onClick={loadData}
            style={{
              marginLeft: 'auto',
              background: 'rgba(248,113,113,0.15)',
              border: '1px solid rgba(248,113,113,0.3)',
              color: '#f87171',
              padding: '0.35rem 0.8rem',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: '0.8rem',
              fontWeight: 600
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty state when no orders and no sessions */}
      {!loading && !error && orders.length === 0 && inProgressSessions.length === 0 && (
        <div style={styles.features}>
          <div style={styles.featureCard}>
            <BookOpen size={24} style={{ color: '#cfb53b' }} />
            <h4 style={styles.featureTitle}>Guided Interview</h4>
            <p style={styles.featureDescription}>
              Answer thoughtful prompts about your life, stories, and legacy at your own pace.
            </p>
          </div>
          <div style={styles.featureCard}>
            <Package size={24} style={{ color: '#cfb53b' }} />
            <h4 style={styles.featureTitle}>Professional Print</h4>
            <p style={styles.featureDescription}>
              Your answers become a beautifully typeset book, printed on premium paper.
            </p>
          </div>
          <div style={styles.featureCard}>
            <Truck size={24} style={{ color: '#cfb53b' }} />
            <h4 style={styles.featureTitle}>Shipped to You</h4>
            <p style={styles.featureDescription}>
              Receive your finished book at home, ready to share with family.
            </p>
          </div>
        </div>
      )}

      {loading && (
        <div style={styles.loadingRow}>
          <RefreshCw size={18} style={{ animation: 'spin 2s linear infinite', opacity: 0.5 }} />
          <span style={{ opacity: 0.5 }}>Loading your books...</span>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </section>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem',
  },
  heroCard: {
    background: 'linear-gradient(135deg, rgba(207,181,59,0.08) 0%, rgba(207,181,59,0.02) 100%)',
    border: '1px solid rgba(207,181,59,0.2)',
    borderRadius: '16px',
    padding: '2rem',
    overflow: 'hidden',
  },
  heroContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '2rem',
    flexWrap: 'wrap',
  },
  heroText: {
    flex: 1,
    minWidth: 280,
  },
  heroTitle: {
    margin: '0 0 0.75rem',
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#cfb53b',
  },
  heroDescription: {
    margin: '0 0 1rem',
    fontSize: '0.95rem',
    lineHeight: 1.6,
    opacity: 0.8,
  },
  priceRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1.5rem',
    flexWrap: 'wrap',
  },
  priceTag: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: 'rgba(235,235,245,0.8)',
  },
  priceDivider: {
    opacity: 0.3,
  },
  heroActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  primaryButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    borderRadius: '12px',
    border: 'none',
    background: 'linear-gradient(135deg, #cfb53b, #b89a2f)',
    color: '#1a1a1a',
    fontWeight: 600,
    fontSize: '0.95rem',
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  secondaryButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    borderRadius: '12px',
    border: '1px solid rgba(207,181,59,0.35)',
    background: 'transparent',
    color: '#cfb53b',
    fontWeight: 600,
    fontSize: '0.95rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  heroPreview: {
    flexShrink: 0,
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  sectionTitle: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 600,
    opacity: 0.9,
  },
  sessionGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '1rem',
  },
  sessionCard: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  sessionHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.75rem',
  },
  sessionName: {
    margin: 0,
    fontWeight: 600,
    fontSize: '0.95rem',
  },
  sessionMeta: {
    margin: 0,
    fontSize: '0.8rem',
    opacity: 0.6,
  },
  progressBarOuter: {
    height: 4,
    borderRadius: 2,
    background: 'rgba(120,120,128,0.2)',
    overflow: 'hidden',
  },
  progressBarInner: {
    height: '100%',
    borderRadius: 2,
    background: 'linear-gradient(90deg, #cfb53b, #e8d44d)',
    transition: 'width 0.3s ease',
  },
  sessionFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: '0.8rem',
    opacity: 0.6,
  },
  resumeButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.4rem 0.8rem',
    borderRadius: '8px',
    border: '1px solid rgba(207,181,59,0.35)',
    background: 'transparent',
    color: '#cfb53b',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  orderGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
    gap: '1rem',
  },
  orderCard: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  orderHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.75rem',
  },
  orderStatusIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: '50%',
    background: 'rgba(207,181,59,0.1)',
    flexShrink: 0,
  },
  orderTitle: {
    margin: 0,
    fontWeight: 600,
    fontSize: '0.95rem',
  },
  orderMeta: {
    margin: 0,
    fontSize: '0.8rem',
    opacity: 0.6,
  },
  orderBadge: {
    padding: '0.2rem 0.6rem',
    borderRadius: '999px',
    fontSize: '0.75rem',
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  trackingRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0.75rem',
    borderRadius: '8px',
    background: 'rgba(74,222,128,0.08)',
    fontSize: '0.85rem',
  },
  trackingLabel: {
    opacity: 0.7,
    fontSize: '0.8rem',
  },
  trackingLink: {
    color: '#4ade80',
    textDecoration: 'none',
    fontWeight: 600,
    fontSize: '0.85rem',
  },
  trackingNumber: {
    fontWeight: 600,
    fontSize: '0.85rem',
  },
  orderFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '0.5rem',
    borderTop: '1px solid rgba(120,120,128,0.15)',
  },
  orderPrice: {
    fontWeight: 600,
    fontSize: '1rem',
  },
  detailsButton: {
    padding: '0.4rem 0.8rem',
    borderRadius: '8px',
    border: '1px solid var(--color-border)',
    background: 'transparent',
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  features: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem',
  },
  featureCard: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    textAlign: 'center',
    alignItems: 'center',
  },
  featureTitle: {
    margin: 0,
    fontSize: '0.95rem',
    fontWeight: 600,
  },
  featureDescription: {
    margin: 0,
    fontSize: '0.85rem',
    opacity: 0.7,
    lineHeight: 1.5,
  },
  loadingRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.75rem',
    padding: '2rem',
    fontSize: '0.9rem',
  },
};

export default BookTab;
