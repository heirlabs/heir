import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertTriangle, BarChart3, Clock, Cpu, RefreshCw } from 'lucide-react';
import SEO from '../components/SEO';
import { normalizeMorbiBaseUrl } from '../utils/morbiUrl';
import monitoring from '../services/monitoring';

const DEFAULT_MORBI_URL = 'https://morbi.heir.es';

function formatNumber(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);
}

function formatFloat(n, digits = 2) {
  if (typeof n !== 'number' || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
}

function formatSeconds(s) {
  if (typeof s !== 'number' || Number.isNaN(s)) return '—';
  if (s < 60) return `${Math.round(s)}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  return `${formatFloat(s / 3600, 1)}h`;
}

async function fetchJson(url, { timeoutMs = 8000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: ctrl.signal
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`${res.status} ${res.statusText}${text ? ` — ${text.slice(0, 200)}` : ''}`);
    }
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export default function StatusH200() {
  const navigate = useNavigate();

  const baseUrl = useMemo(
    () => normalizeMorbiBaseUrl(import.meta.env.VITE_MORBI_URL || DEFAULT_MORBI_URL),
    []
  );

  const [health, setHealth] = useState(null);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const load = useCallback(async () => {
    if (!baseUrl) return;
    setLoading(true);
    setError(null);
    try {
      const [h, s] = await Promise.all([
        fetchJson(`${baseUrl}/healthz`),
        fetchJson(`${baseUrl}/status`)
      ]);
      setHealth(h);
      setStatus(s);
      setLastUpdatedAt(new Date());
    } catch (e) {
      const err = e instanceof Error ? e : new Error(e?.message || String(e));
      setError(err.message);
      console.error('[StatusH200] load failed:', err.message, err);
      try {
        monitoring?.captureError?.(err, { source: 'StatusH200', endpoint: 'healthz/status', baseUrl });
      } catch (_) { /* monitoring must not break UI */ }
    } finally {
      setLoading(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [autoRefresh, load]);

  const recent = status?.recent || [];
  const rates60 = status?.rates?.last_60s || null;
  const latency = status?.latency_ms || null;

  return (
    <div style={{ background: 'var(--color-bg)', color: 'var(--color-text)', minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
      <SEO
        title="H200 Status | HEIR"
        description="Live usage and token metrics for the H200 Morbi endpoint."
        path="/status-h200"
      />

      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2rem 4rem', borderBottom: '1px solid var(--color-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }} onClick={() => navigate('/')}>
          <img src="/assets/logo-geometric.png" alt="Heir" style={{ height: '30px' }} />
          <span style={{ fontSize: '1.2rem', fontWeight: 'bold', letterSpacing: '2px' }}>HEIR</span>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => navigate('/morbi')}
            style={{
              background: 'transparent',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
              padding: '0.55rem 0.9rem',
              borderRadius: '10px',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            Chat with Morbi
          </button>
          <button
            type="button"
            onClick={() => setAutoRefresh(v => !v)}
            style={{
              background: 'transparent',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
              padding: '0.55rem 0.9rem',
              borderRadius: '10px',
              cursor: 'pointer',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <Activity size={16} />
            {autoRefresh ? 'Auto: on' : 'Auto: off'}
          </button>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            style={{
              background: 'var(--color-accent)',
              color: 'black',
              border: 'none',
              padding: '0.55rem 0.9rem',
              borderRadius: '10px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: 700,
              opacity: loading ? 0.7 : 1,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '3rem 4rem' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '2.4rem', fontWeight: 800, margin: 0 }}>H200 Status</h1>
            <p style={{ marginTop: '0.6rem', opacity: 0.75, lineHeight: 1.5 }}>
              Live usage and token metrics for the Morbi endpoint.
            </p>
          </div>
          <div style={{ textAlign: 'right', opacity: 0.8 }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>Endpoint</div>
            <div style={{ fontSize: '0.95rem' }}>
              <a href={baseUrl} style={{ color: 'var(--color-accent)', textDecoration: 'none' }}>{baseUrl}</a>
            </div>
            <div style={{ marginTop: '0.4rem', fontSize: '0.85rem', opacity: 0.8 }}>
              Last update: {lastUpdatedAt ? lastUpdatedAt.toLocaleTimeString() : '—'}
            </div>
          </div>
        </div>

        {error && (
          <div style={{
            marginTop: '1.5rem',
            padding: '1rem 1.1rem',
            borderRadius: '14px',
            border: '1px solid rgba(239,68,68,0.35)',
            background: 'rgba(239,68,68,0.08)',
            display: 'flex',
            gap: '0.75rem',
            alignItems: 'flex-start'
          }}>
            <AlertTriangle size={18} style={{ marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 800, marginBottom: '0.25rem' }}>Endpoint unreachable</div>
              <div style={{ opacity: 0.85, fontSize: '0.95rem', wordBreak: 'break-word' }}>{error}</div>
              <div style={{ opacity: 0.75, marginTop: '0.5rem', fontSize: '0.9rem' }}>
                This will show metrics once `morbi.heir.es` is online (Cloudflare tunnel up) or `VITE_MORBI_URL` points at a reachable endpoint.
              </div>
            </div>
          </div>
        )}

        <div style={{ marginTop: '2rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          <StatCard
            icon={<BarChart3 size={18} color="var(--color-accent)" />}
            title="Tokens (total)"
            value={formatNumber(status?.tokens?.total)}
            sub={`${formatNumber(status?.tokens?.prompt_total)} prompt • ${formatNumber(status?.tokens?.completion_total)} completion`}
          />
          <StatCard
            icon={<Activity size={18} color="var(--color-accent)" />}
            title="Requests"
            value={`${formatNumber(status?.requests?.active)} active`}
            sub={`${formatNumber(status?.requests?.total)} total • ${formatNumber(status?.requests?.errors_total)} errors`}
          />
          <StatCard
            icon={<Clock size={18} color="var(--color-accent)" />}
            title="Rate (last 60s)"
            value={`${formatFloat(rates60?.tokens_per_min || 0, 0)} tpm`}
            sub={`${formatFloat(rates60?.requests_per_min || 0, 1)} rpm`}
          />
          <StatCard
            icon={<Cpu size={18} color="var(--color-accent)" />}
            title="Latency"
            value={`${formatNumber(latency?.p50)}ms p50`}
            sub={`${formatNumber(latency?.p95)}ms p95 • ${formatNumber(latency?.last)}ms last`}
          />
        </div>

        <div style={{ marginTop: '1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1rem' }}>
          <InfoCard title="Model">
            <Row label="Model ID" value={status?.model?.id} />
            <Row label="Base" value={status?.model?.base_model} />
            <Row label="Adapter" value={health?.adapter || status?.model?.adapter} />
            <Row label="Loaded" value={health?.loaded ? 'yes' : 'no'} />
            <Row label="Uptime" value={formatSeconds(status?.uptime_s)} />
          </InfoCard>

          <InfoCard title="GPU">
            <Row label="GPU" value={health?.gpu_name} />
            <Row label="VRAM total" value={health?.vram_total_mb != null ? `${formatNumber(health?.vram_total_mb)} MB` : '—'} />
            <Row label="VRAM allocated" value={health?.vram_allocated_mb != null ? `${formatNumber(health?.vram_allocated_mb)} MB` : '—'} />
          </InfoCard>
        </div>

        <div style={{ marginTop: '1.25rem' }}>
          <InfoCard title="Recent requests (last 25)">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--color-border)' }}>
                    <th style={{ padding: '0.65rem 0.6rem', opacity: 0.7, fontWeight: 700 }}>When</th>
                    <th style={{ padding: '0.65rem 0.6rem', opacity: 0.7, fontWeight: 700 }}>OK</th>
                    <th style={{ padding: '0.65rem 0.6rem', opacity: 0.7, fontWeight: 700 }}>Tokens</th>
                    <th style={{ padding: '0.65rem 0.6rem', opacity: 0.7, fontWeight: 700 }}>Latency</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: '0.85rem 0.6rem', opacity: 0.7 }}>
                        No requests yet.
                      </td>
                    </tr>
                  ) : (
                    [...recent].reverse().map((e, idx) => {
                      const ageS = status?.now_s ? Math.max(0, status.now_s - (e.ts_s || 0)) : null;
                      return (
                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                          <td style={{ padding: '0.6rem', opacity: 0.85 }}>{ageS == null ? '—' : `${Math.round(ageS)}s ago`}</td>
                          <td style={{ padding: '0.6rem', fontWeight: 800, color: e.ok ? 'var(--color-success)' : 'rgba(239,68,68,0.9)' }}>
                            {e.ok ? 'yes' : 'no'}
                          </td>
                          <td style={{ padding: '0.6rem' }}>{formatNumber(e.total_tokens)}</td>
                          <td style={{ padding: '0.6rem' }}>{formatNumber(e.latency_ms)}ms</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </InfoCard>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, sub }) {
  return (
    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 16, padding: '1rem 1.1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          {icon}
          <div style={{ fontWeight: 800, opacity: 0.9 }}>{title}</div>
        </div>
      </div>
      <div style={{ marginTop: '0.8rem', fontSize: '1.8rem', fontWeight: 900 }}>{value}</div>
      <div style={{ marginTop: '0.35rem', opacity: 0.7, fontSize: '0.95rem' }}>{sub}</div>
    </div>
  );
}

function InfoCard({ title, children }) {
  return (
    <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 16, padding: '1rem 1.1rem' }}>
      <div style={{ fontWeight: 900, marginBottom: '0.75rem' }}>{title}</div>
      {children}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '0.45rem 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <div style={{ opacity: 0.7, fontWeight: 700 }}>{label}</div>
      <div style={{ textAlign: 'right', maxWidth: '70%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {value || '—'}
      </div>
    </div>
  );
}

