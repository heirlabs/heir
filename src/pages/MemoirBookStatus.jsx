import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Package, Truck, CheckCircle, Clock, ExternalLink, ArrowLeft } from 'lucide-react';
import { API } from '../config';

const STATUS_LABELS = {
  not_submitted: 'Processing',
  created: 'Order Created',
  unpaid: 'Payment Pending',
  production_ready: 'Ready for Printing',
  in_production: 'Printing & Binding',
  shipped: 'Shipped',
  rejected: 'Issue with Order',
  canceled: 'Canceled'
};

const MemoirBookStatus = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (orderId) loadOrder();
  }, [orderId]);

  const loadOrder = async () => {
    try {
      const response = await fetch(`${API.MEMOIR_BOOK_ORDER}/${orderId}`, { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        setOrder(data.order);
      } else if (response.status === 404) {
        setError(null); // let the "not found" UI handle it
      } else {
        setError('Unable to load order details. Please try again later.');
      }
    } catch {
      setError('Network error. Please check your connection and try again.');
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.spinner} />
      </div>
    );
  }

  if (!order) {
    return (
      <div style={styles.page}>
        <div style={styles.container}>
          <h2>{error ? 'Error Loading Order' : 'Order Not Found'}</h2>
          <p style={styles.muted}>
            {error || "We couldn't find this order. Please check the URL or contact support."}
          </p>
          {error && (
            <button
              type="button"
              style={{ ...styles.backButton, marginRight: '0.75rem' }}
              onClick={() => { setLoading(true); setError(null); loadOrder(); }}
              disabled={loading}
            >
              {loading ? 'Retrying...' : 'Retry'}
            </button>
          )}
          <button type="button" style={styles.backButton} onClick={() => navigate('/dashboard?section=memoir')}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const getStatusIcon = (status) => {
    if (status === 'shipped') return <Truck size={24} color="#4ade80" />;
    if (status === 'in_production') return <Package size={24} color="#cfb53b" />;
    if (['rejected', 'canceled'].includes(status)) return <Clock size={24} color="#f87171" />;
    return <Clock size={24} color="#cfb53b" />;
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <button type="button" style={styles.backLink} onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>

        <div style={styles.header}>
          {getStatusIcon(order.luluStatus)}
          <div>
            <h2 style={styles.title}>{STATUS_LABELS[order.luluStatus] || order.luluStatus}</h2>
            <p style={styles.muted}>Order ID: {order._id}</p>
          </div>
        </div>

        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Book Details</h3>
          <div style={styles.row}>
            <span style={styles.label}>Edition</span>
            <span>{order.productSnapshot?.bookType === 'hardcover' ? 'Hardcover' : 'Softcover'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Pages</span>
            <span>{order.pageCount || order.productSnapshot?.pageCount || '~64'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Quantity</span>
            <span>{order.productSnapshot?.quantity || 1}</span>
          </div>
          {order.amountPaid && (
            <div style={styles.row}>
              <span style={styles.label}>Amount Paid</span>
              <span>${(order.amountPaid / 100).toFixed(2)}</span>
            </div>
          )}
        </div>

        {order.trackingNumber && (
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Tracking</h3>
            <div style={styles.row}>
              <span style={styles.label}>Tracking Number</span>
              <span>{order.trackingNumber}</span>
            </div>
            {order.trackingUrl && (
              <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" style={styles.trackLink}>
                Track Package <ExternalLink size={14} />
              </a>
            )}
          </div>
        )}

        {order.shippingAddressSnapshot?.name && (
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Shipping To</h3>
            <p style={styles.address}>
              {order.shippingAddressSnapshot.name}<br />
              {order.shippingAddressSnapshot.street1}<br />
              {order.shippingAddressSnapshot.street2 && <>{order.shippingAddressSnapshot.street2}<br /></>}
              {order.shippingAddressSnapshot.city}, {order.shippingAddressSnapshot.stateProvince} {order.shippingAddressSnapshot.postalCode}<br />
              {order.shippingAddressSnapshot.countryCode}
            </p>
          </div>
        )}

        {order.luluStatusHistory?.length > 0 && (
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Status History</h3>
            {order.luluStatusHistory.map((entry, i) => (
              <div key={i} style={styles.historyRow}>
                <span style={styles.historyDot} />
                <div>
                  <span style={styles.historyStatus}>{STATUS_LABELS[entry.status] || entry.status}</span>
                  <span style={styles.historyDate}>
                    {new Date(entry.timestamp).toLocaleDateString()} {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={styles.pdfStatus}>
          <span style={styles.label}>PDF Generation:</span>
          <span style={{
            color: order.pdfStatus === 'generated' ? '#4ade80'
              : order.pdfStatus === 'failed' ? '#f87171'
              : '#cfb53b'
          }}>
            {order.pdfStatus === 'generated' ? 'Complete' :
             order.pdfStatus === 'generating' ? 'In Progress...' :
             order.pdfStatus === 'failed' ? 'Failed' : 'Pending'}
          </span>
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
    padding: '2rem',
    display: 'flex',
    justifyContent: 'center'
  },
  container: {
    maxWidth: 560,
    width: '100%'
  },
  backLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    background: 'none',
    border: 'none',
    color: 'rgba(235,235,245,0.60)',
    cursor: 'pointer',
    fontSize: '0.85rem',
    marginBottom: '1.5rem',
    padding: 0
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '2rem'
  },
  title: {
    margin: 0,
    fontSize: '1.4rem'
  },
  muted: {
    margin: 0,
    color: 'rgba(235,235,245,0.45)',
    fontSize: '0.85rem'
  },
  card: {
    background: 'rgba(120,120,128,0.20)',
    borderRadius: 12,
    padding: '1.25rem',
    marginBottom: '1rem'
  },
  cardTitle: {
    margin: '0 0 0.75rem',
    fontSize: '0.9rem',
    color: '#cfb53b'
  },
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.4rem 0',
    fontSize: '0.9rem',
    borderBottom: '1px solid rgba(84,84,88,0.25)'
  },
  label: {
    color: 'rgba(235,235,245,0.60)'
  },
  address: {
    fontSize: '0.9rem',
    lineHeight: 1.6,
    margin: 0
  },
  trackLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    color: '#cfb53b',
    fontSize: '0.9rem',
    marginTop: '0.75rem',
    textDecoration: 'none'
  },
  historyRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.75rem',
    padding: '0.5rem 0'
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: '#cfb53b',
    marginTop: 6,
    flexShrink: 0
  },
  historyStatus: {
    display: 'block',
    fontSize: '0.85rem'
  },
  historyDate: {
    display: 'block',
    fontSize: '0.75rem',
    color: 'rgba(235,235,245,0.45)'
  },
  pdfStatus: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '1rem',
    background: 'rgba(120,120,128,0.10)',
    borderRadius: 8,
    fontSize: '0.85rem',
    marginTop: '1rem'
  },
  spinner: {
    width: 40,
    height: 40,
    border: '3px solid rgba(207,181,59,0.2)',
    borderTop: '3px solid #cfb53b',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    margin: '40vh auto'
  },
  backButton: {
    background: 'rgba(120,120,128,0.20)',
    border: '1px solid rgba(84,84,88,0.65)',
    color: '#fff',
    padding: '0.7rem 1.5rem',
    borderRadius: 8,
    cursor: 'pointer',
    marginTop: '1rem'
  }
};

export default MemoirBookStatus;
