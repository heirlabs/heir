import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Search,
  RefreshCw,
  LogOut,
  Activity,
  Database,
  Globe,
  Copy,
  Check,
  FileText,
  X,
  ExternalLink,
  Download,
  Users,
  AlertTriangle,
  Eye,
  Clock,
  Folder,
  BarChart3,
} from 'lucide-react';
import { API } from '../config';
import { GovAuthService } from '../services/govAuth';

const GOLD = '#cfb53b';

// Dev mode: bypass auth in development (dashboard still uses real API data)
const DEV_MODE = import.meta.env.DEV && import.meta.env.VITE_GOV_DEV_BYPASS !== 'false';

const shortAddr = (s) => {
  if (!s) return '';
  const str = String(s);
  if (str.length <= 14) return str;
  return `${str.slice(0, 6)}...${str.slice(-4)}`;
};

export default function GovDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');

  const [trusts, setTrusts] = useState([]);
  const [trustsTotal, setTrustsTotal] = useState(0);
  const [trustsLoading, setTrustsLoading] = useState(true);
  const [trustsError, setTrustsError] = useState('');

  const [txs, setTxs] = useState([]);
  const [txsLoading, setTxsLoading] = useState(true);
  const [txsError, setTxsError] = useState('');

  // On-chain transaction monitor state
  const [selectedTrust, setSelectedTrust] = useState('');
  const [onchainTxs, setOnchainTxs] = useState([]);
  const [onchainLoading, setOnchainLoading] = useState(false);
  const [onchainError, setOnchainError] = useState('');

  // Draft Trusts state
  const [drafts, setDrafts] = useState([]);
  const [draftsTotal, setDraftsTotal] = useState(0);
  const [draftsLoading, setDraftsLoading] = useState(true);
  const [draftsError, setDraftsError] = useState('');
  const [draftsNetwork, setDraftsNetwork] = useState('');
  const [draftsFromDate, setDraftsFromDate] = useState('');
  const [draftsToDate, setDraftsToDate] = useState('');
  const [draftsPage, setDraftsPage] = useState(1);
  const draftsLimit = 15;

  // Beneficiaries state
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [beneficiariesTotal, setBeneficiariesTotal] = useState(0);
  const [beneficiariesLoading, setBeneficiariesLoading] = useState(false);
  const [beneficiariesError, setBeneficiariesError] = useState('');
  const [beneficiariesPage, setBeneficiariesPage] = useState(1);
  const beneficiariesLimit = 25;

  // Alerts state
  const [alerts, setAlerts] = useState([]);
  const [alertsTotal, setAlertsTotal] = useState(0);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [alertsError, setAlertsError] = useState('');
  const [alertsSummary, setAlertsSummary] = useState(null);
  const [alertsStatus, setAlertsStatus] = useState('');
  const [alertsSeverity, setAlertsSeverity] = useState('');
  const [alertsPage, setAlertsPage] = useState(1);
  const alertsLimit = 25;

  // KYC/Users state
  const [kycUsers, setKycUsers] = useState([]);
  const [kycUsersTotal, setKycUsersTotal] = useState(0);
  const [kycUsersLoading, setKycUsersLoading] = useState(false);
  const [kycUsersError, setKycUsersError] = useState('');
  const [kycStatusFilter, setKycStatusFilter] = useState('');
  const [kycPage, setKycPage] = useState(1);
  const kycLimit = 25;

  // Threshold Reports state
  const [thresholdReport, setThresholdReport] = useState(null);
  const [thresholdLoading, setThresholdLoading] = useState(false);
  const [thresholdError, setThresholdError] = useState('');
  const [thresholdValue, setThresholdValue] = useState('10000');
  const [thresholdGroupBy, setThresholdGroupBy] = useState('daily');

  // Audit Trail state
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLogsTotal, setAuditLogsTotal] = useState(0);
  const [auditLogsLoading, setAuditLogsLoading] = useState(false);
  const [auditLogsError, setAuditLogsError] = useState('');
  const [auditEntityType, setAuditEntityType] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const auditLimit = 50;

  // Documents state
  const [documents, setDocuments] = useState([]);
  const [documentsTotal, setDocumentsTotal] = useState(0);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [documentsError, setDocumentsError] = useState('');
  const [documentsType, setDocumentsType] = useState('');
  const [documentsPage, setDocumentsPage] = useState(1);
  const documentsLimit = 25;

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [network, setNetwork] = useState('');
  const [type, setType] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const limit = 25;

  const [copied, setCopied] = useState(null);
  
  // Tab navigation state
  const [activeTab, setActiveTab] = useState('overview');

  // Detail modal state
  const [modalItem, setModalItem] = useState(null);
  const [modalType, setModalType] = useState(''); // 'trust', 'draft', 'transaction'

  const openModal = (item, type) => {
    setModalItem(item);
    setModalType(type);
  };

  const closeModal = () => {
    setModalItem(null);
    setModalType('');
  };

  const trustsQuery = useMemo(() => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (q.trim()) params.set('q', q.trim());
    if (status) params.set('status', status);
    if (network) params.set('network', network);
    if (type) params.set('type', type);
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    return params.toString();
  }, [q, status, network, type, fromDate, toDate, page]);

  const handleLogout = async () => {
    if (DEV_MODE) {
      navigate('/gov');
      return;
    }
    await GovAuthService.logout();
    navigate('/gov');
  };

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      setTimeout(() => setCopied(null), 1000);
    } catch {
      // ignore
    }
  };

  const exportToCSV = (data, filename, columns) => {
    if (!data || data.length === 0) return;
    
    const escapeCSV = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    
    const headers = columns.map(c => c.header).join(',');
    const rows = data.map(row => 
      columns.map(c => escapeCSV(c.accessor(row))).join(',')
    );
    
    const csv = [headers, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportTrusts = () => {
    exportToCSV(trusts, 'trusts_export', [
      { header: 'Created', accessor: t => t.createdAt ? new Date(t.createdAt).toISOString() : '' },
      { header: 'Network', accessor: t => t.network || '' },
      { header: 'Status', accessor: t => t.status || '' },
      { header: 'Type', accessor: t => t.type || '' },
      { header: 'Contract Address', accessor: t => t.contractAddress || '' },
      { header: 'Owner Address', accessor: t => t.userAddress || '' },
      { header: 'Deployment Tx', accessor: t => t.deploymentTx || '' },
    ]);
  };

  const exportDrafts = () => {
    exportToCSV(drafts, 'drafts_export', [
      { header: 'Draft ID', accessor: d => d.draftId || '' },
      { header: 'Name', accessor: d => d.name || 'Untitled' },
      { header: 'Network', accessor: d => d.network || '' },
      { header: 'Beneficiaries', accessor: d => d.beneficiaryCount ?? '' },
      { header: 'Assets', accessor: d => d.assetCount ?? '' },
      { header: 'Last Updated', accessor: d => d.lastUpdated ? new Date(d.lastUpdated).toISOString() : '' },
      { header: 'User Ref', accessor: d => d.userRef || '' },
    ]);
  };

  const fetchJson = async (url) => {
    const res = await fetch(url, {
      credentials: 'include',
      headers: DEV_MODE ? { 'x-gov-dev-bypass': 'true' } : undefined,
    });
    if (res.status === 401) {
      navigate('/gov');
      return null;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = data?.error || `Request failed (${res.status})`;
      throw new Error(message);
    }
    return data;
  };

  useEffect(() => {
    let mounted = true;
    const loadUser = async () => {
      if (DEV_MODE) {
        setUser({ email: 'DEV (auth bypass)' });
        return;
      }
      const u = await GovAuthService.checkSession();
      if (!mounted) return;
      if (!u) {
        navigate('/gov');
      } else {
        setUser(u);
      }
    };
    loadUser();
    return () => {
      mounted = false;
    };
  }, [navigate]);

  const loadOverview = async () => {
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const data = await fetchJson(`${API.URL}/api/gov/data/overview`);
      if (!data) return;
      setOverview(data);
    } catch (e) {
      setOverviewError(e.message || 'Failed to load overview');
    } finally {
      setOverviewLoading(false);
    }
  };

  const loadTrusts = async () => {
    setTrustsLoading(true);
    setTrustsError('');
    try {
      const data = await fetchJson(`${API.URL}/api/gov/data/trusts?${trustsQuery}`);
      if (!data) return;
      setTrusts(Array.isArray(data.trusts) ? data.trusts : []);
      setTrustsTotal(data.total || 0);
    } catch (e) {
      setTrustsError(e.message || 'Failed to load trusts');
    } finally {
      setTrustsLoading(false);
    }
  };

  const loadTxs = async () => {
    setTxsLoading(true);
    setTxsError('');
    try {
      const data = await fetchJson(`${API.URL}/api/gov/data/transactions?limit=25`);
      if (!data) return;
      setTxs(Array.isArray(data.transactions) ? data.transactions : []);
    } catch (e) {
      setTxsError(e.message || 'Failed to load transactions');
    } finally {
      setTxsLoading(false);
    }
  };

  const loadDrafts = async () => {
    setDraftsLoading(true);
    setDraftsError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(draftsPage));
      params.set('limit', String(draftsLimit));
      if (draftsNetwork) params.set('network', draftsNetwork);
      if (draftsFromDate) params.set('from', draftsFromDate);
      if (draftsToDate) params.set('to', draftsToDate);
      const data = await fetchJson(`${API.URL}/api/gov/data/drafts?${params.toString()}`);
      if (!data) return;
      setDrafts(Array.isArray(data.drafts) ? data.drafts : []);
      setDraftsTotal(data.total || 0);
    } catch (e) {
      setDraftsError(e.message || 'Failed to load drafts');
    } finally {
      setDraftsLoading(false);
    }
  };

  const loadOnchainTxs = async (contractAddress, networkName) => {
    if (!contractAddress || !networkName) return;
    setOnchainLoading(true);
    setOnchainError('');
    setOnchainTxs([]);
    try {
      const params = new URLSearchParams();
      params.set('contractAddress', contractAddress);
      params.set('network', networkName);
      params.set('limit', '20');
      const data = await fetchJson(`${API.URL}/api/gov/data/onchain/transactions?${params.toString()}`);
      if (!data) return;
      setOnchainTxs(Array.isArray(data.transactions) ? data.transactions : []);
    } catch (e) {
      setOnchainError(e.message || 'Failed to load on-chain transactions');
    } finally {
      setOnchainLoading(false);
    }
  };

  // Load beneficiaries data
  const loadBeneficiaries = async () => {
    setBeneficiariesLoading(true);
    setBeneficiariesError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(beneficiariesPage));
      params.set('limit', String(beneficiariesLimit));
      if (network) params.set('network', network);
      const data = await fetchJson(`${API.URL}/api/gov/data/beneficiaries?${params.toString()}`);
      if (!data) return;
      setBeneficiaries(Array.isArray(data.beneficiaries) ? data.beneficiaries : []);
      setBeneficiariesTotal(data.total || 0);
    } catch (e) {
      setBeneficiariesError(e.message || 'Failed to load beneficiaries');
    } finally {
      setBeneficiariesLoading(false);
    }
  };

  // Load alerts data
  const loadAlerts = async () => {
    setAlertsLoading(true);
    setAlertsError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(alertsPage));
      params.set('limit', String(alertsLimit));
      if (alertsStatus) params.set('status', alertsStatus);
      if (alertsSeverity) params.set('severity', alertsSeverity);
      const data = await fetchJson(`${API.URL}/api/gov/data/alerts?${params.toString()}`);
      if (!data) return;
      setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      setAlertsTotal(data.total || 0);
    } catch (e) {
      setAlertsError(e.message || 'Failed to load alerts');
    } finally {
      setAlertsLoading(false);
    }
  };

  // Load alerts summary
  const loadAlertsSummary = async () => {
    try {
      const data = await fetchJson(`${API.URL}/api/gov/data/alerts/summary`);
      if (!data) return;
      setAlertsSummary(data);
    } catch (e) {
      console.error('Failed to load alerts summary:', e);
    }
  };

  // Load KYC users
  const loadKycUsers = async () => {
    setKycUsersLoading(true);
    setKycUsersError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(kycPage));
      params.set('limit', String(kycLimit));
      if (kycStatusFilter) params.set('kycStatus', kycStatusFilter);
      const data = await fetchJson(`${API.URL}/api/gov/data/users?${params.toString()}`);
      if (!data) return;
      setKycUsers(Array.isArray(data.users) ? data.users : []);
      setKycUsersTotal(data.total || 0);
    } catch (e) {
      setKycUsersError(e.message || 'Failed to load KYC users');
    } finally {
      setKycUsersLoading(false);
    }
  };

  // Load threshold report
  const loadThresholdReport = async () => {
    setThresholdLoading(true);
    setThresholdError('');
    try {
      const params = new URLSearchParams();
      params.set('threshold', thresholdValue);
      params.set('groupBy', thresholdGroupBy);
      params.set('limit', '100');
      const data = await fetchJson(`${API.URL}/api/gov/data/threshold-report?${params.toString()}`);
      if (!data) return;
      setThresholdReport(data);
    } catch (e) {
      setThresholdError(e.message || 'Failed to load threshold report');
    } finally {
      setThresholdLoading(false);
    }
  };

  // Load audit logs
  const loadAuditLogs = async () => {
    setAuditLogsLoading(true);
    setAuditLogsError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(auditPage));
      params.set('limit', String(auditLimit));
      if (auditEntityType) params.set('entityType', auditEntityType);
      if (auditAction) params.set('action', auditAction);
      const data = await fetchJson(`${API.URL}/api/gov/data/audit?${params.toString()}`);
      if (!data) return;
      setAuditLogs(Array.isArray(data.logs) ? data.logs : []);
      setAuditLogsTotal(data.total || 0);
    } catch (e) {
      setAuditLogsError(e.message || 'Failed to load audit logs');
    } finally {
      setAuditLogsLoading(false);
    }
  };

  // Load documents
  const loadDocuments = async () => {
    setDocumentsLoading(true);
    setDocumentsError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(documentsPage));
      params.set('limit', String(documentsLimit));
      if (documentsType) params.set('documentType', documentsType);
      const data = await fetchJson(`${API.URL}/api/gov/data/documents?${params.toString()}`);
      if (!data) return;
      setDocuments(Array.isArray(data.documents) ? data.documents : []);
      setDocumentsTotal(data.total || 0);
    } catch (e) {
      setDocumentsError(e.message || 'Failed to load documents');
    } finally {
      setDocumentsLoading(false);
    }
  };

  // Update alert status
  const updateAlertStatus = async (alertId, action, notes = '') => {
    try {
      const res = await fetch(`${API.URL}/api/gov/data/alerts/${alertId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(DEV_MODE ? { 'x-gov-dev-bypass': 'true' } : {}),
        },
        body: JSON.stringify({ action, notes }),
      });
      if (!res.ok) throw new Error('Failed to update alert');
      loadAlerts();
      loadAlertsSummary();
    } catch (e) {
      console.error('Failed to update alert:', e);
    }
  };

  useEffect(() => {
    loadOverview();
    loadTxs();
    loadDrafts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load tab-specific data when tab changes
  useEffect(() => {
    if (activeTab === 'beneficiaries') loadBeneficiaries();
    if (activeTab === 'alerts') { loadAlerts(); loadAlertsSummary(); }
    if (activeTab === 'kyc') loadKycUsers();
    if (activeTab === 'threshold') loadThresholdReport();
    if (activeTab === 'audit') loadAuditLogs();
    if (activeTab === 'documents') loadDocuments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Reload data when filters change
  useEffect(() => {
    if (activeTab === 'beneficiaries') loadBeneficiaries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beneficiariesPage, network]);

  useEffect(() => {
    if (activeTab === 'alerts') loadAlerts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertsPage, alertsStatus, alertsSeverity]);

  useEffect(() => {
    if (activeTab === 'kyc') loadKycUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kycPage, kycStatusFilter]);

  useEffect(() => {
    if (activeTab === 'threshold') loadThresholdReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thresholdValue, thresholdGroupBy]);

  useEffect(() => {
    if (activeTab === 'audit') loadAuditLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auditPage, auditEntityType, auditAction]);

  useEffect(() => {
    if (activeTab === 'documents') loadDocuments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentsPage, documentsType]);

  useEffect(() => {
    loadTrusts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trustsQuery]);

  useEffect(() => {
    loadDrafts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftsNetwork, draftsFromDate, draftsToDate, draftsPage]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        color: 'var(--color-text)',
        padding: 'clamp(1rem, 3vw, 2rem)',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
      }}
    >
      <div style={{ maxWidth: '1300px', margin: '0 auto' }}>
        {/* Dev Mode Banner */}
        {DEV_MODE && (
          <div
            style={{
              background: 'rgba(207, 181, 59, 0.15)',
              border: '1px solid rgba(207, 181, 59, 0.3)',
              borderRadius: '12px',
              padding: '12px 16px',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '0.9rem',
              color: '#cfb53b',
            }}
          >
            <Shield size={18} />
            <span><strong>DEV MODE:</strong> Authentication bypassed (real API data)</span>
          </div>
        )}

        {/* Header */}
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '2.5rem',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                background: 'rgba(207, 181, 59, 0.12)',
                border: '1px solid rgba(207, 181, 59, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Shield size={20} color={GOLD} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.6rem', letterSpacing: '0.5px' }}>
                Regulator Dashboard
              </h1>
              <p style={{ margin: '6px 0 0', color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
                Monitoring view (MVP): deployed contracts as trusts + deployment feed
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {user?.email && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '14px',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  fontSize: '0.9rem',
                  opacity: 0.85,
                }}
              >
                {user.email}
              </div>
            )}
            <button onClick={() => { loadOverview(); loadTxs(); loadTrusts(); loadDrafts(); }} style={styles.iconBtn} title="Refresh">
              <RefreshCw size={16} />
            </button>
            <button onClick={handleLogout} style={{ ...styles.iconBtn, borderColor: 'rgba(255,107,107,0.25)', color: '#ff6b6b' }} title="Log out">
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Tab Navigation */}
        <nav style={{ display: 'flex', gap: '4px', marginBottom: '1.5rem', flexWrap: 'wrap', background: 'var(--color-surface)', padding: '6px', borderRadius: '14px', maxWidth: '100%' }}>
          {[
            { id: 'overview', label: 'Overview', icon: Activity },
            { id: 'explorer', label: 'Trusts', icon: Database },
            { id: 'beneficiaries', label: 'Beneficiaries', icon: Users },
            { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
            { id: 'kyc', label: 'KYC', icon: Eye },
            { id: 'threshold', label: 'Thresholds', icon: BarChart3 },
            { id: 'audit', label: 'Audit Trail', icon: Clock },
            { id: 'documents', label: 'Documents', icon: Folder },
            { id: 'monitor', label: 'Monitor', icon: Activity },
            { id: 'drafts', label: 'Drafts', icon: FileText },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  background: isActive ? 'rgba(207, 181, 59, 0.15)' : 'transparent',
                  border: isActive ? '1px solid rgba(207, 181, 59, 0.3)' : '1px solid transparent',
                  color: isActive ? GOLD : 'var(--color-text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.9rem',
                  fontWeight: isActive ? 600 : 400,
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Overview - Always visible as summary */}
        {activeTab === 'overview' && (
        <section style={{ marginBottom: '2.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Database size={18} color={GOLD} /> Overview
            </h2>
            {overviewError && <span style={{ color: '#ff6b6b', fontSize: '0.9rem' }}>{overviewError}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginTop: '14px' }}>
            <MetricCard label="Total Trusts" value={overviewLoading ? '—' : overview?.trustRegistry?.totalTrusts ?? '—'} />
            <MetricCard label="Active" value={overviewLoading ? '—' : overview?.trustRegistry?.activeTrusts ?? '—'} />
            <MetricCard label="Claimed" value={overviewLoading ? '—' : overview?.trustRegistry?.claimedTrusts ?? '—'} />
            <MetricCard label="Terminated" value={overviewLoading ? '—' : overview?.trustRegistry?.terminatedTrusts ?? '—'} />
          </div>

          {/* Status Distribution Chart */}
          {!overviewLoading && overview?.trustRegistry?.totalTrusts > 0 && (
            <StatusDistributionChart
              active={overview?.trustRegistry?.activeTrusts || 0}
              claimed={overview?.trustRegistry?.claimedTrusts || 0}
              terminated={overview?.trustRegistry?.terminatedTrusts || 0}
            />
          )}

          <div style={{ marginTop: '14px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.8, fontSize: '0.9rem' }}>
              <Globe size={16} color={GOLD} /> Networks
            </span>
            {(overview?.networks || []).map((n) => (
              <span key={n.network} style={styles.pill}>
                {n.network}: {n.count}
              </span>
            ))}
          </div>
        </section>
        )}

        {/* Trust Explorer + Transactions */}
        {(activeTab === 'overview' || activeTab === 'explorer' || activeTab === 'monitor') && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))', gap: '16px' }}>
          {(activeTab === 'overview' || activeTab === 'explorer') && (
          <section style={styles.panel}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Database size={18} color={GOLD} /> Trust Explorer
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ opacity: 0.65, fontSize: '0.9rem' }}>
                  {trustsTotal.toLocaleString()} total
                </span>
                {trusts.length > 0 && (
                  <button
                    onClick={exportTrusts}
                    style={{ ...styles.smallBtn, padding: '6px 10px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
                    title="Export to CSV"
                  >
                    <Download size={14} /> CSV
                  </button>
                )}
              </div>
            </div>

            {/* Filters */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '10px', marginTop: '12px' }}>
              <div style={{ position: 'relative' }}>
                <Search
                  size={16}
                  color="var(--color-text-muted)"
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search contract / owner / tx..."
                  style={{ ...styles.input, paddingLeft: '38px' }}
                />
              </div>
              <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} style={styles.select}>
                <option value="">All Status</option>
                <option value="active">active</option>
                <option value="claimed">claimed</option>
                <option value="terminated">terminated</option>
              </select>
              <select value={network} onChange={(e) => { setNetwork(e.target.value); setPage(1); }} style={styles.select}>
                <option value="">All Networks</option>
                {(overview?.networks || []).map((n) => (
                  <option key={n.network} value={n.network}>
                    {n.network}
                  </option>
                ))}
              </select>
              <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} style={styles.select}>
                <option value="">All Types</option>
                <option value="inheritance">inheritance</option>
                <option value="trust">trust</option>
                <option value="will">will</option>
                <option value="legacy">legacy</option>
              </select>
            </div>

            {/* Date Range Filters */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', opacity: 0.7 }}>Date Range:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
                style={styles.dateInput}
                placeholder="From"
              />
              <span style={{ opacity: 0.5 }}>→</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => { setToDate(e.target.value); setPage(1); }}
                style={styles.dateInput}
                placeholder="To"
              />
              {(fromDate || toDate) && (
                <button
                  onClick={() => { setFromDate(''); setToDate(''); setPage(1); }}
                  style={{ ...styles.smallBtn, padding: '6px 10px', fontSize: '0.8rem' }}
                >
                  Clear
                </button>
              )}
            </div>

            {trustsError && <div style={{ marginTop: '12px', color: '#ff6b6b', fontSize: '0.9rem' }}>{trustsError}</div>}

            {/* Table */}
            <div style={{ marginTop: '14px', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', opacity: 0.75 }}>
                    <th style={styles.th}>Created</th>
                    <th style={styles.th}>Network</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Type</th>
                    <th style={styles.th}>Contract</th>
                    <th style={styles.th}>Owner</th>
                    <th style={styles.th}>Tx</th>
                  </tr>
                </thead>
                <tbody>
                  {trustsLoading ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '16px 10px', opacity: 0.6 }}>
                        Loading trusts...
                      </td>
                    </tr>
                  ) : trusts.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '16px 10px', opacity: 0.6 }}>
                        No results.
                      </td>
                    </tr>
                  ) : (
                    trusts.map((t) => (
                      <tr 
                        key={t._id} 
                        style={{ borderTop: '1px solid var(--color-border)', cursor: 'pointer' }}
                        onClick={() => openModal(t, 'trust')}
                      >
                        <td style={styles.td}>{t.createdAt ? new Date(t.createdAt).toLocaleString() : '—'}</td>
                        <td style={styles.td}>{t.network || '—'}</td>
                        <td style={styles.td}>
                          <span style={styles.badge(t.status)}>{t.status || '—'}</span>
                        </td>
                        <td style={styles.td}>{t.type || '—'}</td>
                        <td style={{ ...styles.tdMono, color: GOLD }}>
                          <span style={styles.monoRow}>
                            {shortAddr(t.contractAddress)}
                            {t.contractAddress && (
                              <button onClick={(e) => { e.stopPropagation(); copy(t.contractAddress); }} style={styles.copyBtn} title="Copy">
                                {copied === t.contractAddress ? <Check size={14} /> : <Copy size={14} />}
                              </button>
                            )}
                          </span>
                        </td>
                        <td style={styles.tdMono}>
                          <span style={styles.monoRow}>
                            {shortAddr(t.userAddress)}
                            {t.userAddress && (
                              <button onClick={(e) => { e.stopPropagation(); copy(t.userAddress); }} style={styles.copyBtn} title="Copy">
                                {copied === t.userAddress ? <Check size={14} /> : <Copy size={14} />}
                              </button>
                            )}
                          </span>
                        </td>
                        <td style={styles.tdMono}>{t.deploymentTx ? shortAddr(t.deploymentTx) : '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || trustsLoading}
                style={{ ...styles.smallBtn, opacity: page <= 1 || trustsLoading ? 0.5 : 1 }}
              >
                Prev
              </button>
              <span style={{ opacity: 0.7, fontSize: '0.9rem' }}>
                Page {page}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={trustsLoading || page * limit >= trustsTotal}
                style={{
                  ...styles.smallBtn,
                  opacity: trustsLoading || page * limit >= trustsTotal ? 0.5 : 1,
                }}
              >
                Next
              </button>
            </div>
          </section>
          )}

          {(activeTab === 'overview' || activeTab === 'monitor') && (
          <section style={styles.panel}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Activity size={18} color={GOLD} /> Transaction Monitor
            </h2>

            {/* Trust selector for on-chain activity */}
            <div style={{ marginTop: '12px' }}>
              <label style={{ fontSize: '0.85rem', opacity: 0.7, marginBottom: '6px', display: 'block' }}>
                Select a trust to view on-chain activity:
              </label>
              <select
                value={selectedTrust}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedTrust(val);
                  if (val) {
                    const [addr, net] = val.split('|');
                    loadOnchainTxs(addr, net);
                  } else {
                    setOnchainTxs([]);
                    setOnchainError('');
                  }
                }}
                style={{ ...styles.select, marginBottom: '10px' }}
              >
                <option value="">— Select trust —</option>
                {trusts.map((t) => (
                  <option key={t._id} value={`${t.contractAddress}|${t.network}`}>
                    {shortAddr(t.contractAddress)} ({t.network})
                  </option>
                ))}
              </select>
            </div>

            {/* On-chain activity for selected trust */}
            {selectedTrust && (
              <div style={{ marginTop: '10px' }}>
                <div style={{ fontSize: '0.9rem', opacity: 0.8, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  On-chain Activity
                  {onchainLoading && <span style={{ opacity: 0.5 }}>(loading...)</span>}
                </div>
                {onchainError && <div style={{ color: '#ff6b6b', fontSize: '0.85rem', marginBottom: '8px' }}>{onchainError}</div>}
                {!onchainLoading && onchainTxs.length === 0 && !onchainError && (
                  <div style={{ opacity: 0.6, fontSize: '0.85rem' }}>No on-chain events found (or RPC not configured).</div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                  {onchainTxs.map((otx, idx) => (
                    <div key={otx.txHash + idx} style={{ ...styles.txRow, padding: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: GOLD }}>
                          {otx.explorerUrl ? (
                            <a href={otx.explorerUrl} target="_blank" rel="noopener noreferrer" style={{ color: GOLD, textDecoration: 'underline' }}>
                              {shortAddr(otx.txHash)}
                            </a>
                          ) : (
                            shortAddr(otx.txHash)
                          )}
                        </span>
                        <span style={{ fontSize: '0.75rem', opacity: 0.6 }}>
                          {otx.timestamp ? new Date(otx.timestamp).toLocaleString() : `Block ${otx.blockNumber}`}
                        </span>
                      </div>
                      <div style={{ marginTop: '4px', fontSize: '0.8rem', opacity: 0.85 }}>
                        <span style={{ ...styles.pill, padding: '3px 8px', fontSize: '0.75rem' }}>{otx.eventName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent deployments feed */}
            <div style={{ marginTop: selectedTrust ? '16px' : '12px', borderTop: selectedTrust ? '1px solid var(--color-border)' : 'none', paddingTop: selectedTrust ? '12px' : 0 }}>
              <div style={{ fontSize: '0.9rem', opacity: 0.8, marginBottom: '8px' }}>Recent Deployments</div>
              {txsError && <div style={{ color: '#ff6b6b', fontSize: '0.85rem', marginBottom: '8px' }}>{txsError}</div>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto' }}>
                {txsLoading ? (
                  <div style={{ opacity: 0.6 }}>Loading transactions...</div>
                ) : txs.length === 0 ? (
                  <div style={{ opacity: 0.6 }}>No transactions yet.</div>
                ) : (
                  txs.slice(0, 10).map((tx) => (
                    <div 
                      key={tx._id} 
                      style={{ ...styles.txRow, cursor: 'pointer' }}
                      onClick={() => openModal(tx, 'transaction')}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                        <div style={{ opacity: 0.9 }}>
                          <div style={{ fontSize: '0.9rem', marginBottom: '2px' }}>
                            {tx.network || '—'} • <span style={{ opacity: 0.8 }}>{tx.type || 'deployment'}</span>
                          </div>
                          <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: GOLD }}>
                            {tx.deploymentTx ? shortAddr(tx.deploymentTx) : '—'}
                          </div>
                        </div>
                        <span style={{ opacity: 0.6, fontSize: '0.8rem' }}>
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : ''}
                        </span>
                      </div>
                      <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'center' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: '0.85rem', opacity: 0.8 }}>
                          {shortAddr(tx.contractAddress)}
                        </span>
                        <span style={styles.badge(tx.status)}>{tx.status || '—'}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
          )}
        </div>
        )}

        {/* Draft Trusts Section */}
        {(activeTab === 'overview' || activeTab === 'drafts') && (
        <section style={{ ...styles.panel, marginTop: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
              <FileText size={18} color={GOLD} /> Draft Trusts (Vaults)
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ opacity: 0.65, fontSize: '0.9rem' }}>
                {draftsTotal.toLocaleString()} total
              </span>
              {drafts.length > 0 && (
                <button
                  onClick={exportDrafts}
                  style={{ ...styles.smallBtn, padding: '6px 10px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
                  title="Export to CSV"
                >
                  <Download size={14} /> CSV
                </button>
              )}
            </div>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={draftsNetwork}
              onChange={(e) => { setDraftsNetwork(e.target.value); setDraftsPage(1); }}
              style={{ ...styles.select, maxWidth: '200px' }}
            >
              <option value="">All Networks</option>
              {(overview?.networks || []).map((n) => (
                <option key={n.network} value={n.network}>{n.network}</option>
              ))}
            </select>
            <span style={{ fontSize: '0.85rem', opacity: 0.7, marginLeft: '10px' }}>Updated:</span>
            <input
              type="date"
              value={draftsFromDate}
              onChange={(e) => { setDraftsFromDate(e.target.value); setDraftsPage(1); }}
              style={styles.dateInput}
            />
            <span style={{ opacity: 0.5 }}>→</span>
            <input
              type="date"
              value={draftsToDate}
              onChange={(e) => { setDraftsToDate(e.target.value); setDraftsPage(1); }}
              style={styles.dateInput}
            />
            {(draftsFromDate || draftsToDate) && (
              <button
                onClick={() => { setDraftsFromDate(''); setDraftsToDate(''); setDraftsPage(1); }}
                style={{ ...styles.smallBtn, padding: '6px 10px', fontSize: '0.8rem' }}
              >
                Clear
              </button>
            )}
          </div>

          {draftsError && <div style={{ marginTop: '12px', color: '#ff6b6b', fontSize: '0.9rem' }}>{draftsError}</div>}

          {/* Table */}
          <div style={{ marginTop: '14px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', opacity: 0.75 }}>
                  <th style={styles.th}>Draft ID</th>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Network</th>
                  <th style={styles.th}>Beneficiaries</th>
                  <th style={styles.th}>Assets</th>
                  <th style={styles.th}>Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {draftsLoading ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '16px 10px', opacity: 0.6 }}>
                      Loading drafts...
                    </td>
                  </tr>
                ) : drafts.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '16px 10px', opacity: 0.6 }}>
                      No draft trusts found.
                    </td>
                  </tr>
                ) : (
                  drafts.map((d) => (
                    <tr 
                      key={d.draftId} 
                      style={{ borderTop: '1px solid var(--color-border)', cursor: 'pointer' }}
                      onClick={() => openModal(d, 'draft')}
                    >
                      <td style={{ ...styles.tdMono, color: GOLD }}>{shortAddr(d.draftId)}</td>
                      <td style={styles.td}>{d.name || 'Untitled'}</td>
                      <td style={styles.td}>{d.network || '—'}</td>
                      <td style={styles.td}>{d.beneficiaryCount ?? '—'}</td>
                      <td style={styles.td}>{d.assetCount ?? '—'}</td>
                      <td style={styles.td}>{d.lastUpdated ? new Date(d.lastUpdated).toLocaleString() : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
            <button
              onClick={() => setDraftsPage((p) => Math.max(1, p - 1))}
              disabled={draftsPage <= 1 || draftsLoading}
              style={{ ...styles.smallBtn, opacity: draftsPage <= 1 || draftsLoading ? 0.5 : 1 }}
            >
              Prev
            </button>
            <span style={{ opacity: 0.7, fontSize: '0.9rem' }}>
              Page {draftsPage}
            </span>
            <button
              onClick={() => setDraftsPage((p) => p + 1)}
              disabled={draftsLoading || draftsPage * draftsLimit >= draftsTotal}
              style={{
                ...styles.smallBtn,
                opacity: draftsLoading || draftsPage * draftsLimit >= draftsTotal ? 0.5 : 1,
              }}
            >
              Next
            </button>
          </div>
        </section>
        )}

        {/* Beneficiaries Tab */}
        {activeTab === 'beneficiaries' && (
          <section style={styles.panel}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Users size={18} color={GOLD} /> Beneficial Ownership Registry
              </h2>
              <span style={{ opacity: 0.65, fontSize: '0.9rem' }}>
                {beneficiariesTotal.toLocaleString()} total
              </span>
            </div>

            {beneficiariesError && <div style={{ marginTop: '12px', color: '#ff6b6b', fontSize: '0.9rem' }}>{beneficiariesError}</div>}

            <div style={{ marginTop: '14px', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', opacity: 0.75 }}>
                    <th style={styles.th}>Beneficiary Address</th>
                    <th style={styles.th}>Share %</th>
                    <th style={styles.th}>Trust Address</th>
                    <th style={styles.th}>Network</th>
                    <th style={styles.th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {beneficiariesLoading ? (
                    <tr><td colSpan={5} style={{ padding: '16px 10px', opacity: 0.6 }}>Loading beneficiaries...</td></tr>
                  ) : beneficiaries.length === 0 ? (
                    <tr><td colSpan={5} style={{ padding: '16px 10px', opacity: 0.6 }}>No beneficiaries found.</td></tr>
                  ) : (
                    beneficiaries.map((b, i) => (
                      <tr key={i} style={{ borderTop: '1px solid var(--color-border)' }}>
                        <td style={styles.tdMono}>{shortAddr(b.beneficiaryAddress)}</td>
                        <td style={styles.td}>{b.share}%</td>
                        <td style={{ ...styles.tdMono, color: GOLD }}>{shortAddr(b.trustAddress)}</td>
                        <td style={styles.td}>{b.network || '—'}</td>
                        <td style={styles.td}><span style={styles.badge(b.trustStatus)}>{b.trustStatus}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
              <button onClick={() => setBeneficiariesPage(p => Math.max(1, p - 1))} disabled={beneficiariesPage <= 1} style={{ ...styles.smallBtn, opacity: beneficiariesPage <= 1 ? 0.5 : 1 }}>Prev</button>
              <span style={{ opacity: 0.7, fontSize: '0.9rem' }}>Page {beneficiariesPage}</span>
              <button onClick={() => setBeneficiariesPage(p => p + 1)} disabled={beneficiariesPage * beneficiariesLimit >= beneficiariesTotal} style={{ ...styles.smallBtn, opacity: beneficiariesPage * beneficiariesLimit >= beneficiariesTotal ? 0.5 : 1 }}>Next</button>
            </div>
          </section>
        )}

        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
          <section style={styles.panel}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <AlertTriangle size={18} color={GOLD} /> Suspicious Activity Alerts
              </h2>
              <span style={{ opacity: 0.65, fontSize: '0.9rem' }}>
                {alertsTotal.toLocaleString()} total
              </span>
            </div>

            {/* Alerts Summary */}
            {alertsSummary && (
              <div style={{ display: 'flex', gap: '12px', marginTop: '14px', flexWrap: 'wrap' }}>
                <div style={{ ...styles.pill, background: 'rgba(239, 68, 68, 0.15)', borderColor: 'rgba(239, 68, 68, 0.3)', color: '#ef4444' }}>
                  Critical: {alertsSummary.bySeverity?.critical || 0}
                </div>
                <div style={{ ...styles.pill, background: 'rgba(249, 115, 22, 0.15)', borderColor: 'rgba(249, 115, 22, 0.3)', color: '#f97316' }}>
                  High: {alertsSummary.bySeverity?.high || 0}
                </div>
                <div style={{ ...styles.pill, background: 'rgba(234, 179, 8, 0.15)', borderColor: 'rgba(234, 179, 8, 0.3)', color: '#eab308' }}>
                  Medium: {alertsSummary.bySeverity?.medium || 0}
                </div>
                <div style={{ ...styles.pill, background: 'rgba(34, 197, 94, 0.15)', borderColor: 'rgba(34, 197, 94, 0.3)', color: '#22c55e' }}>
                  New: {alertsSummary.byStatus?.new || 0}
                </div>
              </div>
            )}

            {/* Filters */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
              <select value={alertsStatus} onChange={(e) => { setAlertsStatus(e.target.value); setAlertsPage(1); }} style={{ ...styles.select, maxWidth: '150px' }}>
                <option value="">All Status</option>
                <option value="new">New</option>
                <option value="reviewing">Reviewing</option>
                <option value="reviewed">Reviewed</option>
                <option value="escalated">Escalated</option>
                <option value="dismissed">Dismissed</option>
              </select>
              <select value={alertsSeverity} onChange={(e) => { setAlertsSeverity(e.target.value); setAlertsPage(1); }} style={{ ...styles.select, maxWidth: '150px' }}>
                <option value="">All Severity</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            {alertsError && <div style={{ marginTop: '12px', color: '#ff6b6b', fontSize: '0.9rem' }}>{alertsError}</div>}

            <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {alertsLoading ? (
                <div style={{ opacity: 0.6 }}>Loading alerts...</div>
              ) : alerts.length === 0 ? (
                <div style={{ opacity: 0.6 }}>No alerts found.</div>
              ) : (
                alerts.map((alert) => (
                  <div key={alert._id} style={{ ...styles.txRow, borderLeft: `4px solid ${alert.severity === 'critical' ? '#ef4444' : alert.severity === 'high' ? '#f97316' : alert.severity === 'medium' ? '#eab308' : '#22c55e'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 600, marginBottom: '4px' }}>{alert.title}</div>
                        <div style={{ fontSize: '0.85rem', opacity: 0.8, marginBottom: '6px' }}>{alert.description}</div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '0.8rem' }}>
                          <span style={styles.pill}>{alert.type}</span>
                          <span style={{ opacity: 0.6 }}>{alert.network}</span>
                          <span style={{ opacity: 0.6 }}>{alert.createdAt ? new Date(alert.createdAt).toLocaleString() : ''}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {alert.status === 'new' && (
                          <>
                            <button onClick={() => updateAlertStatus(alert._id, 'review')} style={{ ...styles.smallBtn, padding: '6px 10px', fontSize: '0.8rem' }}>Review</button>
                            <button onClick={() => updateAlertStatus(alert._id, 'dismiss')} style={{ ...styles.smallBtn, padding: '6px 10px', fontSize: '0.8rem' }}>Dismiss</button>
                          </>
                        )}
                        {alert.status === 'reviewed' && (
                          <button onClick={() => updateAlertStatus(alert._id, 'escalate')} style={{ ...styles.smallBtn, padding: '6px 10px', fontSize: '0.8rem', borderColor: 'rgba(239, 68, 68, 0.3)' }}>Escalate</button>
                        )}
                        <span style={styles.badge(alert.status === 'new' ? 'active' : alert.status === 'escalated' ? 'terminated' : 'claimed')}>{alert.status}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
              <button onClick={() => setAlertsPage(p => Math.max(1, p - 1))} disabled={alertsPage <= 1} style={{ ...styles.smallBtn, opacity: alertsPage <= 1 ? 0.5 : 1 }}>Prev</button>
              <span style={{ opacity: 0.7, fontSize: '0.9rem' }}>Page {alertsPage}</span>
              <button onClick={() => setAlertsPage(p => p + 1)} disabled={alertsPage * alertsLimit >= alertsTotal} style={{ ...styles.smallBtn, opacity: alertsPage * alertsLimit >= alertsTotal ? 0.5 : 1 }}>Next</button>
            </div>
          </section>
        )}

        {/* KYC Tab */}
        {activeTab === 'kyc' && (
          <section style={styles.panel}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Eye size={18} color={GOLD} /> KYC/AML Compliance
              </h2>
              <span style={{ opacity: 0.65, fontSize: '0.9rem' }}>
                {kycUsersTotal.toLocaleString()} users
              </span>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
              <select value={kycStatusFilter} onChange={(e) => { setKycStatusFilter(e.target.value); setKycPage(1); }} style={{ ...styles.select, maxWidth: '200px' }}>
                <option value="">All KYC Status</option>
                <option value="verified">Verified</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
                <option value="not_started">Not Started</option>
              </select>
            </div>

            {kycUsersError && <div style={{ marginTop: '12px', color: '#ff6b6b', fontSize: '0.9rem' }}>{kycUsersError}</div>}

            <div style={{ marginTop: '14px', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', opacity: 0.75 }}>
                    <th style={styles.th}>User (Masked)</th>
                    <th style={styles.th}>KYC Status</th>
                    <th style={styles.th}>KYC Level</th>
                    <th style={styles.th}>Wallets</th>
                    <th style={styles.th}>Verified At</th>
                    <th style={styles.th}>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {kycUsersLoading ? (
                    <tr><td colSpan={6} style={{ padding: '16px 10px', opacity: 0.6 }}>Loading users...</td></tr>
                  ) : kycUsers.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '16px 10px', opacity: 0.6 }}>No users found.</td></tr>
                  ) : (
                    kycUsers.map((u) => (
                      <tr key={u.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                        <td style={styles.td}>{u.emailMasked || '—'}</td>
                        <td style={styles.td}>
                          <span style={styles.badge(u.kycStatus === 'verified' ? 'active' : u.kycStatus === 'rejected' ? 'terminated' : 'claimed')}>
                            {u.kycStatus}
                          </span>
                        </td>
                        <td style={styles.td}>{u.kycLevel || '—'}</td>
                        <td style={styles.td}>{u.walletCount}</td>
                        <td style={styles.td}>{u.kycVerifiedAt ? new Date(u.kycVerifiedAt).toLocaleDateString() : '—'}</td>
                        <td style={styles.td}>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
              <button onClick={() => setKycPage(p => Math.max(1, p - 1))} disabled={kycPage <= 1} style={{ ...styles.smallBtn, opacity: kycPage <= 1 ? 0.5 : 1 }}>Prev</button>
              <span style={{ opacity: 0.7, fontSize: '0.9rem' }}>Page {kycPage}</span>
              <button onClick={() => setKycPage(p => p + 1)} disabled={kycPage * kycLimit >= kycUsersTotal} style={{ ...styles.smallBtn, opacity: kycPage * kycLimit >= kycUsersTotal ? 0.5 : 1 }}>Next</button>
            </div>
          </section>
        )}

        {/* Threshold Reports Tab */}
        {activeTab === 'threshold' && (
          <section style={styles.panel}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <BarChart3 size={18} color={GOLD} /> Threshold Reporting
              </h2>
              <span style={{ opacity: 0.65, fontSize: '0.9rem' }}>
                {thresholdReport?.total?.toLocaleString() || 0} transactions above threshold
              </span>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
              <label style={{ fontSize: '0.9rem', opacity: 0.8 }}>Threshold (USD):</label>
              <input
                type="number"
                value={thresholdValue}
                onChange={(e) => setThresholdValue(e.target.value)}
                style={{ ...styles.input, width: '120px' }}
                min="0"
                step="1000"
              />
              <select value={thresholdGroupBy} onChange={(e) => setThresholdGroupBy(e.target.value)} style={{ ...styles.select, maxWidth: '150px' }}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
              <button onClick={loadThresholdReport} style={{ ...styles.smallBtn, padding: '10px 14px' }}>
                <RefreshCw size={14} />
              </button>
            </div>

            {thresholdError && <div style={{ marginTop: '12px', color: '#ff6b6b', fontSize: '0.9rem' }}>{thresholdError}</div>}

            {/* Grouped Summary */}
            {thresholdReport?.grouped && thresholdReport.grouped.length > 0 && (
              <div style={{ marginTop: '16px', padding: '14px', background: 'var(--color-surface)', borderRadius: '12px' }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '10px' }}>Summary by {thresholdGroupBy}</div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {thresholdReport.grouped.slice(0, 12).map((g, i) => (
                    <div key={i} style={{ ...styles.pill, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '10px 14px' }}>
                      <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>{g.period}</span>
                      <span style={{ fontWeight: 600 }}>{g.count}</span>
                      <span style={{ fontSize: '0.7rem', opacity: 0.6 }}>${(g.totalValue || 0).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ marginTop: '14px', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', opacity: 0.75 }}>
                    <th style={styles.th}>Date</th>
                    <th style={styles.th}>Trust</th>
                    <th style={styles.th}>Owner</th>
                    <th style={styles.th}>Network</th>
                    <th style={styles.th}>Est. Value</th>
                    <th style={styles.th}>Beneficiaries</th>
                  </tr>
                </thead>
                <tbody>
                  {thresholdLoading ? (
                    <tr><td colSpan={6} style={{ padding: '16px 10px', opacity: 0.6 }}>Loading...</td></tr>
                  ) : !thresholdReport?.transactions?.length ? (
                    <tr><td colSpan={6} style={{ padding: '16px 10px', opacity: 0.6 }}>No transactions above threshold.</td></tr>
                  ) : (
                    thresholdReport.transactions.map((t, i) => (
                      <tr key={i} style={{ borderTop: '1px solid var(--color-border)' }}>
                        <td style={styles.td}>{t.date ? new Date(t.date).toLocaleDateString() : '—'}</td>
                        <td style={{ ...styles.tdMono, color: GOLD }}>{shortAddr(t.trustAddress)}</td>
                        <td style={styles.tdMono}>{shortAddr(t.ownerAddress)}</td>
                        <td style={styles.td}>{t.network}</td>
                        <td style={styles.td}>{t.estimatedValue ? `$${t.estimatedValue.toLocaleString()}` : '—'}</td>
                        <td style={styles.td}>{t.beneficiaryCount}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Audit Trail Tab */}
        {activeTab === 'audit' && (
          <section style={styles.panel}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Clock size={18} color={GOLD} /> Audit Trail
              </h2>
              <span style={{ opacity: 0.65, fontSize: '0.9rem' }}>
                {auditLogsTotal.toLocaleString()} logs
              </span>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
              <select value={auditEntityType} onChange={(e) => { setAuditEntityType(e.target.value); setAuditPage(1); }} style={{ ...styles.select, maxWidth: '150px' }}>
                <option value="">All Entities</option>
                <option value="trust">Trust</option>
                <option value="user">User</option>
                <option value="contract">Contract</option>
                <option value="vault">Vault</option>
                <option value="document">Document</option>
                <option value="beneficiary">Beneficiary</option>
              </select>
              <select value={auditAction} onChange={(e) => { setAuditAction(e.target.value); setAuditPage(1); }} style={{ ...styles.select, maxWidth: '150px' }}>
                <option value="">All Actions</option>
                <option value="create">Create</option>
                <option value="update">Update</option>
                <option value="delete">Delete</option>
                <option value="deploy">Deploy</option>
                <option value="claim">Claim</option>
                <option value="transfer">Transfer</option>
              </select>
            </div>

            {auditLogsError && <div style={{ marginTop: '12px', color: '#ff6b6b', fontSize: '0.9rem' }}>{auditLogsError}</div>}

            <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {auditLogsLoading ? (
                <div style={{ opacity: 0.6 }}>Loading audit logs...</div>
              ) : auditLogs.length === 0 ? (
                <div style={{ opacity: 0.6 }}>No audit logs found.</div>
              ) : (
                auditLogs.map((log) => (
                  <div key={log._id} style={{ ...styles.txRow, padding: '10px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ ...styles.pill, padding: '4px 8px', fontSize: '0.75rem' }}>{log.entityType}</span>
                        <span style={{ ...styles.pill, padding: '4px 8px', fontSize: '0.75rem', background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}>{log.action}</span>
                        <span style={{ fontFamily: 'monospace', fontSize: '0.85rem', opacity: 0.8 }}>{shortAddr(log.entityId)}</span>
                      </div>
                      <div style={{ fontSize: '0.8rem', opacity: 0.6 }}>
                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}
                        {log.actor?.email && <span style={{ marginLeft: '8px' }}>by {log.actor.email}</span>}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
              <button onClick={() => setAuditPage(p => Math.max(1, p - 1))} disabled={auditPage <= 1} style={{ ...styles.smallBtn, opacity: auditPage <= 1 ? 0.5 : 1 }}>Prev</button>
              <span style={{ opacity: 0.7, fontSize: '0.9rem' }}>Page {auditPage}</span>
              <button onClick={() => setAuditPage(p => p + 1)} disabled={auditPage * auditLimit >= auditLogsTotal} style={{ ...styles.smallBtn, opacity: auditPage * auditLimit >= auditLogsTotal ? 0.5 : 1 }}>Next</button>
            </div>
          </section>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <section style={styles.panel}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Folder size={18} color={GOLD} /> Document Repository
              </h2>
              <span style={{ opacity: 0.65, fontSize: '0.9rem' }}>
                {documentsTotal.toLocaleString()} documents
              </span>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
              <select value={documentsType} onChange={(e) => { setDocumentsType(e.target.value); setDocumentsPage(1); }} style={{ ...styles.select, maxWidth: '200px' }}>
                <option value="">All Types</option>
                <option value="trust_deed">Trust Deed</option>
                <option value="amendment">Amendment</option>
                <option value="kyc_doc">KYC Document</option>
                <option value="correspondence">Correspondence</option>
                <option value="court_order">Court Order</option>
                <option value="tax_document">Tax Document</option>
                <option value="regulatory_filing">Regulatory Filing</option>
                <option value="other">Other</option>
              </select>
            </div>

            {documentsError && <div style={{ marginTop: '12px', color: '#ff6b6b', fontSize: '0.9rem' }}>{documentsError}</div>}

            <div style={{ marginTop: '14px', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', opacity: 0.75 }}>
                    <th style={styles.th}>Filename</th>
                    <th style={styles.th}>Type</th>
                    <th style={styles.th}>Trust</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Uploaded</th>
                    <th style={styles.th}>Size</th>
                  </tr>
                </thead>
                <tbody>
                  {documentsLoading ? (
                    <tr><td colSpan={6} style={{ padding: '16px 10px', opacity: 0.6 }}>Loading documents...</td></tr>
                  ) : documents.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '16px 10px', opacity: 0.6 }}>No documents found.</td></tr>
                  ) : (
                    documents.map((doc) => (
                      <tr key={doc._id} style={{ borderTop: '1px solid var(--color-border)' }}>
                        <td style={styles.td}>{doc.originalFilename || doc.filename}</td>
                        <td style={styles.td}><span style={styles.pill}>{doc.documentType}</span></td>
                        <td style={{ ...styles.tdMono, color: GOLD }}>{shortAddr(doc.contractAddress)}</td>
                        <td style={styles.td}>
                          <span style={styles.badge(doc.status === 'verified' ? 'active' : doc.status === 'rejected' ? 'terminated' : 'claimed')}>
                            {doc.status}
                          </span>
                        </td>
                        <td style={styles.td}>{doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : '—'}</td>
                        <td style={styles.td}>{doc.size ? `${(doc.size / 1024).toFixed(1)} KB` : '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
              <button onClick={() => setDocumentsPage(p => Math.max(1, p - 1))} disabled={documentsPage <= 1} style={{ ...styles.smallBtn, opacity: documentsPage <= 1 ? 0.5 : 1 }}>Prev</button>
              <span style={{ opacity: 0.7, fontSize: '0.9rem' }}>Page {documentsPage}</span>
              <button onClick={() => setDocumentsPage(p => p + 1)} disabled={documentsPage * documentsLimit >= documentsTotal} style={{ ...styles.smallBtn, opacity: documentsPage * documentsLimit >= documentsTotal ? 0.5 : 1 }}>Next</button>
            </div>
          </section>
        )}

        {/* Detail Modal */}
        {modalItem && (
          <DetailModal
            item={modalItem}
            type={modalType}
            onClose={closeModal}
            onCopy={copy}
            copied={copied}
          />
        )}
      </div>
    </div>
  );
}

function DetailModal({ item, type, onClose, onCopy, copied }) {
  const [liveState, setLiveState] = useState(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');

  // Fetch live on-chain data for trusts
  useEffect(() => {
    if (type === 'trust' && item?._id) {
      setLiveLoading(true);
      setLiveError('');
      const fetchLive = async () => {
        try {
          const res = await fetch(`${API.URL}/api/gov/data/contract-state/${item._id}`, {
            credentials: 'include',
            headers: DEV_MODE ? { 'x-gov-dev-bypass': 'true' } : undefined,
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          setLiveState(data);
        } catch (err) {
          setLiveError(err.message || 'Failed to fetch live data');
        } finally {
          setLiveLoading(false);
        }
      };
      fetchLive();
    }
  }, [type, item?._id]);

  if (!item) return null;

  const getExplorerUrl = (network, address, isTx = false) => {
    const explorers = {
      ethereum: 'https://etherscan.io',
      polygon: 'https://polygonscan.com',
      base: 'https://basescan.org',
      arbitrum: 'https://arbiscan.io',
      optimism: 'https://optimistic.etherscan.io',
      sepolia: 'https://sepolia.etherscan.io',
      'base-sepolia': 'https://sepolia.basescan.org',
      solana: 'https://explorer.solana.com',
    };
    const base = explorers[String(network || '').toLowerCase()] || '';
    if (!base) return null;
    if (network?.toLowerCase() === 'solana') {
      return isTx ? `${base}/tx/${address}` : `${base}/address/${address}`;
    }
    return isTx ? `${base}/tx/${address}` : `${base}/address/${address}`;
  };

  const renderField = (label, value, isMono = false, copyable = false, linkUrl = null) => {
    if (value === null || value === undefined || value === '') return null;
    return (
      <div style={{ marginBottom: '12px' }}>
        <div style={{ fontSize: '0.8rem', opacity: 0.6, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {label}
        </div>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px',
          fontFamily: isMono ? 'monospace' : 'inherit',
          fontSize: isMono ? '0.85rem' : '0.95rem',
          wordBreak: 'break-all'
        }}>
          {linkUrl ? (
            <a href={linkUrl} target="_blank" rel="noopener noreferrer" style={{ color: GOLD, textDecoration: 'underline', display: 'flex', alignItems: 'center', gap: '4px' }}>
              {value} <ExternalLink size={14} />
            </a>
          ) : (
            <span>{value}</span>
          )}
          {copyable && (
            <button
              onClick={() => onCopy(value)}
              style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              padding: '4px 6px',
              cursor: 'pointer',
              color: 'var(--color-text)',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {copied === value ? <Check size={12} /> : <Copy size={12} />}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderStatusBadge = (value, isGood) => (
    <span
      style={{
        display: 'inline-block',
        padding: '4px 10px',
        borderRadius: '999px',
        fontSize: '0.8rem',
        fontWeight: 600,
        background: isGood ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
        color: isGood ? '#22c55e' : '#ef4444',
        border: `1px solid ${isGood ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
      }}
    >
      {value}
    </span>
  );

  const renderTrustDetails = () => (
    <>
      {renderField('Contract Address', item.contractAddress, true, true, getExplorerUrl(item.network, item.contractAddress))}
      {renderField('Owner Address', item.userAddress, true, true, getExplorerUrl(item.network, item.userAddress))}
      {renderField('Deployment Tx', item.deploymentTx, true, true, getExplorerUrl(item.network, item.deploymentTx, true))}
      {renderField('Network', item.network)}
      {renderField('Type', item.type)}
      {renderField('Status', item.status)}
      {renderField('Created', item.createdAt ? new Date(item.createdAt).toLocaleString() : null)}

      {/* Live On-Chain Data Section */}
      <div style={{ borderTop: '1px solid rgba(207, 181, 59, 0.3)', margin: '20px 0', paddingTop: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Activity size={16} color={GOLD} />
          <span style={{ fontSize: '0.95rem', fontWeight: 600, color: GOLD }}>Live On-Chain Data</span>
          {liveLoading && <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>(loading...)</span>}
        </div>

        {liveError && (
          <div style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '10px' }}>{liveError}</div>
        )}

        {liveState && (
          <>
            {/* Balance */}
            {liveState.balance && (
              <div style={{ marginBottom: '16px', padding: '12px', background: 'rgba(207, 181, 59, 0.08)', borderRadius: '12px', border: '1px solid rgba(207, 181, 59, 0.2)' }}>
                <div style={{ fontSize: '0.8rem', opacity: 0.7, marginBottom: '4px' }}>CONTRACT BALANCE</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: GOLD }}>
                  {liveState.balance.formatted} {liveState.balance.symbol}
                </div>
              </div>
            )}

            {/* On-Chain State */}
            {liveState.onChain && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginBottom: '16px' }}>
                {liveState.onChain.isActive !== undefined && (
                  <div style={{ padding: '10px', background: 'var(--color-surface)', borderRadius: '10px' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '4px' }}>IS ACTIVE</div>
                    {renderStatusBadge(liveState.onChain.isActive ? 'Yes' : 'No', liveState.onChain.isActive)}
                  </div>
                )}
                {liveState.onChain.isTerminated !== undefined && (
                  <div style={{ padding: '10px', background: 'var(--color-surface)', borderRadius: '10px' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '4px' }}>TERMINATED</div>
                    {renderStatusBadge(liveState.onChain.isTerminated ? 'Yes' : 'No', !liveState.onChain.isTerminated)}
                  </div>
                )}
                {liveState.onChain.isClaimable !== undefined && (
                  <div style={{ padding: '10px', background: 'var(--color-surface)', borderRadius: '10px' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '4px' }}>CLAIMABLE</div>
                    {renderStatusBadge(liveState.onChain.isClaimable ? 'Yes' : 'No', liveState.onChain.isClaimable)}
                  </div>
                )}
              </div>
            )}

            {/* Timer Info */}
            {liveState.onChain && (liveState.onChain.lockupPeriod || liveState.onChain.timeUntilClaimable || liveState.onChain.lastOwnerActivity) && (
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '0.85rem', opacity: 0.8, marginBottom: '8px' }}>Timer Information</div>
                <div style={{ background: 'var(--color-surface)', borderRadius: '10px', padding: '12px' }}>
                  {liveState.onChain.lockupPeriodFormatted && renderField('Lockup Period', liveState.onChain.lockupPeriodFormatted)}
                  {liveState.onChain.timeUntilClaimableFormatted && renderField('Time Until Claimable', liveState.onChain.timeUntilClaimableFormatted)}
                  {liveState.onChain.lastOwnerActivityFormatted && renderField('Last Owner Activity', liveState.onChain.lastOwnerActivityFormatted)}
                  {liveState.onChain.owner && renderField('Contract Owner', liveState.onChain.owner, true, true)}
                  {liveState.onChain.oracleAddress && liveState.onChain.oracleAddress !== '0x0000000000000000000000000000000000000000' && 
                    renderField('Oracle Address', liveState.onChain.oracleAddress, true, true)}
                </div>
              </div>
            )}

            {/* Beneficiaries from on-chain */}
            {liveState.onChain?.beneficiaryDetails && liveState.onChain.beneficiaryDetails.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '0.85rem', opacity: 0.8, marginBottom: '8px' }}>On-Chain Beneficiaries</div>
                <div style={{ background: 'var(--color-surface)', borderRadius: '10px', padding: '12px', maxHeight: '150px', overflowY: 'auto' }}>
                  {liveState.onChain.beneficiaryDetails.map((b, idx) => (
                    <div key={b.address || idx} style={{ marginBottom: '8px', paddingBottom: '8px', borderBottom: '1px solid var(--color-border)' }}>
                      <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', wordBreak: 'break-all' }}>{b.address}</div>
                      {b.nativeShare && (
                        <div style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '2px' }}>
                          Share: {(Number(b.nativeShare) / 100).toFixed(2)}% {b.hasClaimed ? '✓ Claimed' : ''}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Solana-specific info */}
            {liveState.onChain?.executable !== undefined && (
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '0.85rem', opacity: 0.8, marginBottom: '8px' }}>Solana Account Info</div>
                <div style={{ background: 'var(--color-surface)', borderRadius: '10px', padding: '12px' }}>
                  {renderField('Executable', liveState.onChain.executable ? 'Yes (Program)' : 'No (Account)')}
                  {renderField('Owner Program', liveState.onChain.owner, true)}
                  {renderField('Data Length', `${liveState.onChain.dataLength} bytes`)}
                </div>
              </div>
            )}

            {liveState.error && (
              <div style={{ fontSize: '0.85rem', color: '#ef4444', marginTop: '8px' }}>
                ⚠️ {liveState.error}
              </div>
            )}
          </>
        )}
      </div>

      {/* Contract Info from DB */}
      {item.contractInfo && (
        <>
          <div style={{ borderTop: '1px solid var(--color-border)', margin: '16px 0', paddingTop: '12px' }}>
            <div style={{ fontSize: '0.85rem', opacity: 0.8, marginBottom: '8px' }}>Stored Contract Metadata</div>
          </div>
          {renderField('Blockchain', item.contractInfo?.blockchain)}
          {renderField('Language', item.contractInfo?.language)}
          {renderField('Version', item.contractInfo?.version)}
          {renderField('Pattern', item.contractInfo?.pattern)}
          {item.contractInfo?.features && item.contractInfo.features.length > 0 && (
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '0.8rem', opacity: 0.6, marginBottom: '4px', textTransform: 'uppercase' }}>Features</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {item.contractInfo.features.map((f, i) => (
                  <span key={i} style={{ fontSize: '0.75rem', padding: '4px 8px', background: 'rgba(207, 181, 59, 0.1)', borderRadius: '6px', border: '1px solid rgba(207, 181, 59, 0.2)' }}>
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}
          {item.contractInfo?.distribution && (
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '0.8rem', opacity: 0.6, marginBottom: '4px', textTransform: 'uppercase' }}>Distribution (Stored)</div>
              <div style={{ fontSize: '0.85rem', fontFamily: 'monospace', background: 'var(--color-surface)', padding: '8px', borderRadius: '8px', maxHeight: '100px', overflowY: 'auto' }}>
                {Object.entries(item.contractInfo.distribution).map(([addr, pct]) => (
                  <div key={addr} style={{ marginBottom: '4px' }}>{addr.slice(0, 10)}...{addr.slice(-6)}: {pct}%</div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </>
  );

  const renderDraftDetails = () => (
    <>
      {renderField('Draft ID', item.draftId, true, true)}
      {renderField('Name', item.name || 'Untitled')}
      {renderField('Network', item.network)}
      {renderField('Beneficiary Count', item.beneficiaryCount)}
      {renderField('Asset Count', item.assetCount)}
      {renderField('Last Updated', item.lastUpdated ? new Date(item.lastUpdated).toLocaleString() : null)}
      {renderField('User Reference', item.userRef, true)}
    </>
  );

  const renderTransactionDetails = () => (
    <>
      {renderField('Transaction Hash', item.deploymentTx || item.txHash, true, true, getExplorerUrl(item.network, item.deploymentTx || item.txHash, true))}
      {renderField('Contract Address', item.contractAddress, true, true, getExplorerUrl(item.network, item.contractAddress))}
      {renderField('Owner Address', item.userAddress, true, true, getExplorerUrl(item.network, item.userAddress))}
      {renderField('Network', item.network)}
      {renderField('Type', item.type)}
      {renderField('Status', item.status)}
      {renderField('Created', item.createdAt ? new Date(item.createdAt).toLocaleString() : null)}
    </>
  );

  const titles = {
    trust: 'Trust Details',
    draft: 'Draft Details',
    transaction: 'Transaction Details',
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--color-bg-secondary)',
          border: '1px solid rgba(207, 181, 59, 0.25)',
          borderRadius: '20px',
          padding: '24px',
          maxWidth: '550px',
          width: '100%',
          maxHeight: '80vh',
          overflowY: 'auto',
          boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ margin: 0, fontSize: '1.2rem', color: GOLD }}>{titles[type] || 'Details'}</h3>
          <button
            onClick={onClose}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '10px',
              padding: '8px',
              cursor: 'pointer',
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {type === 'trust' && renderTrustDetails()}
        {type === 'draft' && renderDraftDetails()}
        {type === 'transaction' && renderTransactionDetails()}
      </div>
    </div>
  );
}

function MetricCard({ label, value }) {
  return (
    <div
      style={{
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
        borderRadius: '16px',
        padding: '16px',
      }}
    >
      <div style={{ opacity: 0.7, fontSize: '0.9rem', marginBottom: '8px' }}>{label}</div>
      <div style={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: '-0.3px' }}>{value}</div>
    </div>
  );
}

function StatusDistributionChart({ active, claimed, terminated }) {
  const total = active + claimed + terminated;
  if (total === 0) return null;
  
  const pctActive = Math.round((active / total) * 100);
  const pctClaimed = Math.round((claimed / total) * 100);
  const pctTerminated = Math.round((terminated / total) * 100);
  
  const segments = [
    { label: 'Active', value: active, pct: pctActive, color: '#4caf50' },
    { label: 'Claimed', value: claimed, pct: pctClaimed, color: GOLD },
    { label: 'Terminated', value: terminated, pct: pctTerminated, color: '#ff6b6b' },
  ].filter(s => s.value > 0);

  return (
    <div style={{ marginTop: '18px' }}>
      <div style={{ fontSize: '0.85rem', opacity: 0.7, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Activity size={14} color={GOLD} /> Status Distribution
      </div>
      
      {/* Stacked bar */}
      <div style={{ display: 'flex', height: '12px', borderRadius: '6px', overflow: 'hidden', background: 'var(--color-surface)' }}>
        {segments.map((seg, i) => (
          <div
            key={seg.label}
            style={{
              width: `${seg.pct}%`,
              background: seg.color,
              borderRight: i < segments.length - 1 ? '1px solid rgba(0,0,0,0.3)' : 'none',
              transition: 'width 0.3s ease',
            }}
            title={`${seg.label}: ${seg.value} (${seg.pct}%)`}
          />
        ))}
      </div>
      
      {/* Legend */}
      <div style={{ display: 'flex', gap: '16px', marginTop: '10px', flexWrap: 'wrap' }}>
        {segments.map(seg => (
          <div key={seg.label} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: seg.color }} />
            <span style={{ opacity: 0.8 }}>{seg.label}</span>
            <span style={{ opacity: 0.5 }}>({seg.pct}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  panel: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '18px',
    padding: '16px',
    boxShadow: '0 18px 45px rgba(0,0,0,0.35)',
  },
  pill: {
    padding: '6px 10px',
    borderRadius: '999px',
    fontSize: '0.85rem',
    background: 'rgba(207, 181, 59, 0.10)',
    border: '1px solid rgba(207, 181, 59, 0.22)',
    color: GOLD,
  },
  iconBtn: {
    width: '40px',
    height: '40px',
    borderRadius: '14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    width: '100%',
    padding: '12px 12px',
    borderRadius: '14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    outline: 'none',
    fontSize: '0.95rem',
  },
  select: {
    width: '100%',
    padding: '12px 12px',
    borderRadius: '14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    outline: 'none',
    fontSize: '0.95rem',
  },
  th: {
    padding: '10px 10px',
    fontWeight: 700,
    fontSize: '0.85rem',
  },
  td: {
    padding: '10px 10px',
    opacity: 0.9,
    whiteSpace: 'nowrap',
  },
  tdMono: {
    padding: '10px 10px',
    fontFamily: 'monospace',
    fontSize: '0.85rem',
    opacity: 0.9,
    whiteSpace: 'nowrap',
  },
  monoRow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
  },
  copyBtn: {
    width: '28px',
    height: '28px',
    borderRadius: '10px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtn: {
    padding: '10px 12px',
    borderRadius: '14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    cursor: 'pointer',
  },
  txRow: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '12px',
  },
  dateInput: {
    padding: '8px 12px',
    borderRadius: '10px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    outline: 'none',
    fontSize: '0.85rem',
    colorScheme: 'dark',
  },
  badge: (status) => {
    const normalized = String(status || '').toLowerCase();
    const map = {
      active: { bg: 'rgba(76,175,80,0.14)', border: 'rgba(76,175,80,0.28)', color: '#4caf50' },
      claimed: { bg: 'rgba(207,181,59,0.14)', border: 'rgba(207,181,59,0.30)', color: GOLD },
      terminated: { bg: 'rgba(255,107,107,0.12)', border: 'rgba(255,107,107,0.26)', color: '#ff6b6b' },
    };
    const c = map[normalized] || { bg: 'var(--color-surface)', border: 'var(--color-border)', color: 'var(--color-text-muted)' };
    return {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '6px 10px',
      borderRadius: '999px',
      border: `1px solid ${c.border}`,
      background: c.bg,
      color: c.color,
      fontSize: '0.8rem',
      textTransform: 'lowercase',
    };
  },
};


