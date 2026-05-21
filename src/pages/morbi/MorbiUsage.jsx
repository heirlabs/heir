import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Zap, Clock, TrendingUp, RefreshCw } from 'lucide-react';
import { API } from '../../config';

function StatCard({ label, value, subtext, icon: Icon, color, loading }) {
  const colors = {
    emerald: 'from-emerald-500 to-teal-500',
    blue: 'from-blue-500 to-indigo-500',
    amber: 'from-amber-500 to-orange-500',
    purple: 'from-purple-500 to-pink-500',
  };

  return (
    <div className="dev-card">
      <div className="flex items-start justify-between mb-3">
        <p className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>{label}</p>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br ${colors[color] || colors.emerald}`}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
      {loading ? (
        <div className="dev-skeleton h-8 w-24" />
      ) : (
        <>
          <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {subtext && (
            <p className="text-xs mt-1" style={{ color: 'var(--dev-text-muted)' }}>{subtext}</p>
          )}
        </>
      )}
    </div>
  );
}

function UsageBar({ used, limit, label, plan }) {
  const pct = limit ? Math.min(100, (used / limit) * 100) : 0;
  const barColor = pct > 90 ? 'var(--dev-error)' : pct > 70 ? 'var(--dev-warning)' : 'linear-gradient(90deg, #10b981, #14b8a6)';

  return (
    <div className="dev-card">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-medium" style={{ color: 'var(--color-text)' }}>{label}</h3>
        <span className="text-xs px-2 py-1 rounded-full font-medium" style={{
          background: 'var(--dev-accent-bg)',
          color: 'var(--dev-accent)'
        }}>
          {plan.charAt(0).toUpperCase() + plan.slice(1)} plan
        </span>
      </div>
      <div className="flex items-baseline gap-2 mb-3">
        <span className="text-3xl font-bold" style={{ color: 'var(--color-text)' }}>
          {used.toLocaleString()}
        </span>
        <span className="text-sm" style={{ color: 'var(--dev-text-muted)' }}>
          / {limit ? limit.toLocaleString() : '∞'} tokens
        </span>
      </div>
      {limit > 0 && (
        <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--dev-card-border)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, background: barColor }}
          />
        </div>
      )}
      <p className="text-xs mt-2" style={{ color: 'var(--dev-text-muted)' }}>
        {limit ? `${Math.round(pct)}% used` : 'Unlimited'}
      </p>
    </div>
  );
}

function DailyChart({ data, loading }) {
  if (loading) {
    return (
      <div className="dev-card">
        <h3 className="dev-card-title mb-4">Daily Token Usage (30 days)</h3>
        <div className="dev-skeleton h-48 w-full" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="dev-card">
        <h3 className="dev-card-title mb-4">Daily Token Usage (30 days)</h3>
        <div className="text-center py-12">
          <BarChart3 size={48} style={{ color: 'var(--dev-text-muted)', margin: '0 auto' }} />
          <p className="mt-4" style={{ color: 'var(--dev-text-muted)' }}>No usage data yet. Start chatting with Morbi!</p>
        </div>
      </div>
    );
  }

  const maxTokens = Math.max(...data.map(d => d.tokens), 1);

  return (
    <div className="dev-card">
      <h3 className="dev-card-title mb-4">Daily Token Usage (30 days)</h3>
      <div className="flex items-end gap-1" style={{ height: '200px' }}>
        {data.map((day, i) => {
          const height = Math.max(4, (day.tokens / maxTokens) * 180);
          const dateLabel = new Date(day.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          return (
            <div key={day.date} className="flex-1 flex flex-col items-center justify-end group relative" style={{ minWidth: 0 }}>
              <div
                className="w-full rounded-t transition-all duration-300 group-hover:opacity-80"
                style={{
                  height: `${height}px`,
                  background: 'linear-gradient(180deg, #10b981, #14b8a6)',
                  minWidth: '4px',
                  maxWidth: '24px',
                  margin: '0 auto'
                }}
              />
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}>
                {dateLabel}: {day.tokens.toLocaleString()} tokens
              </div>
              {(i === 0 || i === data.length - 1 || i === Math.floor(data.length / 2)) && (
                <span className="text-[10px] mt-1 truncate" style={{ color: 'var(--dev-text-muted)', maxWidth: '100%' }}>
                  {dateLabel}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MorbiUsage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUsage = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API.URL}/api/morbi/usage?limit=100`, { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        throw new Error(json.error || 'Failed to fetch usage');
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  const wallet = data?.wallet;
  const summary = data?.summary;
  const plan = wallet?.plan || 'free';
  const limit = wallet?.limit || 0;
  const used = plan === 'free' ? (summary?.tokensUsedToday || 0) : (summary?.tokensUsedThisMonth || 0);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
        <div>
          <h1 className="dev-page-title">Usage</h1>
          <p className="dev-page-subtitle">Monitor your Morbi token consumption</p>
        </div>
        <button onClick={fetchUsage} className="dev-btn dev-btn-secondary" disabled={loading}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="dev-alert dev-alert-error mb-6">
          <p>{error}</p>
        </div>
      )}

      <div className="dev-grid dev-grid-4 mb-8">
        <StatCard
          label="Tokens Today"
          value={summary?.tokensUsedToday || 0}
          icon={Zap}
          color="emerald"
          loading={loading}
        />
        <StatCard
          label="Tokens This Month"
          value={summary?.tokensUsedThisMonth || 0}
          icon={TrendingUp}
          color="blue"
          loading={loading}
        />
        <StatCard
          label="Last 7 Days"
          value={summary?.last7dTokens || 0}
          subtext={`${summary?.last7dRequests || 0} requests`}
          icon={BarChart3}
          color="purple"
          loading={loading}
        />
        <StatCard
          label="All Time"
          value={summary?.totalTokensUsed || 0}
          subtext={`${summary?.totalRequests || 0} requests`}
          icon={Clock}
          color="amber"
          loading={loading}
        />
      </div>

      <div className="mb-8">
        <UsageBar
          used={used}
          limit={limit}
          label={plan === 'free' ? 'Daily Usage' : 'Monthly Usage'}
          plan={plan}
        />
      </div>

      <div className="mb-8">
        <DailyChart data={data?.dailyUsage} loading={loading} />
      </div>

      {/* Recent Transactions */}
      <div className="dev-card">
        <h3 className="dev-card-title mb-4">Recent Activity</h3>
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map(i => <div key={i} className="dev-skeleton h-12 w-full" />)}
          </div>
        ) : !data?.transactions?.length ? (
          <p className="text-center py-8" style={{ color: 'var(--dev-text-muted)' }}>No transactions yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="dev-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th className="text-right">Tokens</th>
                  <th className="text-right">Remaining</th>
                  <th>Plan</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map(tx => (
                  <tr key={tx.id}>
                    <td>
                      <span className="inline-flex items-center gap-1.5">
                        {tx.type === 'usage' && <Zap size={14} style={{ color: 'var(--dev-accent)' }} />}
                        {tx.type === 'reset_daily' && <RefreshCw size={14} style={{ color: 'var(--dev-success)' }} />}
                        {tx.type === 'reset_monthly' && <RefreshCw size={14} style={{ color: 'var(--dev-success)' }} />}
                        {tx.type === 'subscription' && <CreditCard size={14} style={{ color: 'var(--dev-warning)' }} />}
                        <span className="capitalize">{tx.type.replace('_', ' ')}</span>
                      </span>
                    </td>
                    <td className="text-right font-mono">
                      {tx.type === 'usage' ? `-${tx.tokens.toLocaleString()}` : tx.tokens === 0 ? '—' : `+${tx.tokens.toLocaleString()}`}
                    </td>
                    <td className="text-right font-mono" style={{ color: 'var(--dev-text-muted)' }}>
                      {tx.tokensRemaining != null ? tx.tokensRemaining.toLocaleString() : '—'}
                    </td>
                    <td>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{
                        background: 'var(--dev-accent-bg)',
                        color: 'var(--dev-text-secondary)'
                      }}>
                        {tx.plan}
                      </span>
                    </td>
                    <td style={{ color: 'var(--dev-text-muted)' }}>
                      {new Date(tx.createdAt).toLocaleString('en-US', {
                        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
