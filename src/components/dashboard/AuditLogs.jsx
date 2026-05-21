import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Search, Filter, Download, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { API } from '../../config';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterAction, setFilterAction] = useState('');

  useEffect(() => {
    fetchLogs();
  }, [page, filterAction]);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const skip = (page - 1) * 50;
      const queryParams = new URLSearchParams({
        limit: 50,
        skip,
        ...(filterAction && { action: filterAction })
      });

      // Use API Key or Session auth (assuming session here for dashboard)
      const response = await fetch(`${API.URL}/api/v1/audit-logs?${queryParams}`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          // If we had a token, we'd add it here. For session auth, credentials: 'include' is key.
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch audit logs');
      }

      const result = await response.json();
      if (result.success) {
        setLogs(result.data);
        setTotalPages(Math.ceil(result.pagination.total / result.pagination.limit));
      } else {
        throw new Error(result.error?.message || 'Unknown error');
      }
    } catch (err) {
      console.error('Error fetching logs:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return <CheckCircle size={16} className="text-green-500" />;
      case 'failure': return <XCircle size={16} className="text-red-500" />;
      case 'warning': return <AlertTriangle size={16} className="text-yellow-500" />;
      default: return <Activity size={16} className="text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'bg-green-500/10 text-green-500';
      case 'failure': return 'bg-red-500/10 text-red-500';
      case 'warning': return 'bg-yellow-500/10 text-yellow-500';
      default: return 'bg-gray-500/10 text-gray-500';
    }
  };

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Audit Logs</h2>
        <p style={{ opacity: 0.7 }}>Track all sensitive actions performed within your organization.</p>
      </div>

      {/* Filters */}
      <div style={{ 
        background: 'var(--color-surface)', 
        padding: '1.5rem', 
        borderRadius: '16px', 
        marginBottom: '2rem',
        border: '1px solid var(--color-border)',
        display: 'flex',
        gap: '1rem',
        alignItems: 'center'
      }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
          <input 
            type="text" 
            placeholder="Filter by action (e.g. contract.create)..." 
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 1rem 0.75rem 2.5rem',
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              color: 'var(--color-text)',
              outline: 'none'
            }}
          />
        </div>
        <button style={{ 
          background: 'var(--color-bg)', 
          border: '1px solid var(--color-border)', 
          padding: '0.75rem 1rem', 
          borderRadius: '8px',
          color: 'var(--color-text)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <Filter size={18} /> Filters
        </button>
        <button style={{ 
          background: 'var(--color-accent)', 
          border: 'none', 
          padding: '0.75rem 1rem', 
          borderRadius: '8px',
          color: '#000',
          fontWeight: '600',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <Download size={18} /> Export CSV
        </button>
      </div>

      {/* Logs Table */}
      <div style={{ 
        background: 'var(--color-surface)', 
        borderRadius: '16px', 
        border: '1px solid var(--color-border)',
        overflow: 'hidden' 
      }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', opacity: 0.7 }}>Loading logs...</div>
        ) : error ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-error)' }}>{error}</div>
        ) : logs.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', opacity: 0.7 }}>No logs found matching your criteria.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'rgba(255,255,255,0.02)' }}>
                <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '600', fontSize: '0.9rem' }}>Status</th>
                <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '600', fontSize: '0.9rem' }}>Action</th>
                <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '600', fontSize: '0.9rem' }}>Actor</th>
                <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '600', fontSize: '0.9rem' }}>Resource</th>
                <th style={{ padding: '1rem', textAlign: 'left', opacity: 0.6, fontWeight: '600', fontSize: '0.9rem' }}>IP Address</th>
                <th style={{ padding: '1rem', textAlign: 'right', opacity: 0.6, fontWeight: '600', fontSize: '0.9rem' }}>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id} style={{ borderBottom: '1px solid var(--color-border)', transition: 'background 0.2s' }}>
                  <td style={{ padding: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {getStatusIcon(log.status)}
                      <span style={{ fontSize: '0.9rem', textTransform: 'capitalize' }}>{log.status}</span>
                    </div>
                  </td>
                  <td style={{ padding: '1rem', fontWeight: '500' }}>{log.action}</td>
                  <td style={{ padding: '1rem', fontSize: '0.9rem', opacity: 0.8 }}>{log.actor?.email || 'System'}</td>
                  <td style={{ padding: '1rem', fontSize: '0.9rem', opacity: 0.8, fontFamily: 'monospace' }}>
                    {log.resource?.type}:{log.resource?.id?.slice(-6) || '...'}
                  </td>
                  <td style={{ padding: '1rem', fontSize: '0.9rem', opacity: 0.8, fontFamily: 'monospace' }}>{log.actor?.ipAddress}</td>
                  <td style={{ padding: '1rem', textAlign: 'right', fontSize: '0.9rem', opacity: 0.8 }}>
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '2rem' }}>
        <button 
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page === 1}
          style={{ 
            background: 'transparent', 
            border: '1px solid var(--color-border)', 
            padding: '0.5rem 1rem', 
            borderRadius: '8px', 
            color: 'var(--color-text)',
            opacity: page === 1 ? 0.5 : 1,
            cursor: page === 1 ? 'not-allowed' : 'pointer'
          }}
        >
          Previous
        </button>
        <span style={{ display: 'flex', alignItems: 'center', opacity: 0.7 }}>
          Page {page} of {totalPages}
        </span>
        <button 
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
          style={{ 
            background: 'transparent', 
            border: '1px solid var(--color-border)', 
            padding: '0.5rem 1rem', 
            borderRadius: '8px', 
            color: 'var(--color-text)',
            opacity: page === totalPages ? 0.5 : 1,
            cursor: page === totalPages ? 'not-allowed' : 'pointer'
          }}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default AuditLogs;
