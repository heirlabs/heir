import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Shield, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

const RISK_COLORS = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444', critical: '#dc2626' };

function riskLevel(score) {
  if (score >= 80) return { label: 'Low Risk', color: RISK_COLORS.low };
  if (score >= 60) return { label: 'Moderate', color: RISK_COLORS.medium };
  if (score >= 40) return { label: 'Elevated', color: RISK_COLORS.high };
  return { label: 'Critical', color: RISK_COLORS.critical };
}

function RiskGauge({ score }) {
  const { label, color } = riskLevel(score);
  const circumference = 2 * Math.PI * 70;
  const offset = circumference - (score / 100) * circumference * 0.75;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <svg width="180" height="130" viewBox="0 0 180 130">
        <path
          d="M 20 110 A 70 70 0 0 1 160 110"
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 20 110 A 70 70 0 0 1 160 110"
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${circumference * 0.75}`}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
        />
        <text x="90" y="85" textAnchor="middle" fill="#f3f4f6" fontSize="32" fontWeight="700">{score}</text>
        <text x="90" y="108" textAnchor="middle" fill={color} fontSize="13" fontWeight="500">{label}</text>
      </svg>
    </div>
  );
}

function VolatilityHeatmap({ data }) {
  if (!data || data.length === 0) return null;

  const getColor = (val) => {
    if (val < 0.2) return '#22c55e';
    if (val < 0.4) return '#84cc16';
    if (val < 0.6) return '#f59e0b';
    if (val < 0.8) return '#f97316';
    return '#ef4444';
  };

  const gridCols = Math.min(7, data.length);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${gridCols}, 1fr)`, gap: 3 }}>
      {data.map((cell, i) => (
        <div
          key={i}
          title={`${cell.label || `Period ${i + 1}`}: ${(cell.value * 100).toFixed(1)}%`}
          style={{
            width: '100%',
            aspectRatio: '1',
            borderRadius: 4,
            background: getColor(cell.value),
            opacity: 0.7 + cell.value * 0.3,
            minWidth: 20,
            minHeight: 20,
          }}
        />
      ))}
    </div>
  );
}

export default function RiskPanel({ riskData }) {
  const riskScore = riskData?.score ?? 75;
  const complianceScore = riskData?.compliance?.score ?? 85;

  const riskFactors = useMemo(() => {
    if (riskData?.factors && Array.isArray(riskData.factors)) return riskData.factors;
    return [
      { name: 'Portfolio Concentration', value: 35, fill: RISK_COLORS.medium },
      { name: 'Smart Contract Risk', value: 22, fill: RISK_COLORS.low },
      { name: 'Market Volatility', value: 55, fill: RISK_COLORS.high },
      { name: 'Regulatory Exposure', value: 18, fill: RISK_COLORS.low },
      { name: 'Liquidity Risk', value: 42, fill: RISK_COLORS.medium },
      { name: 'Counterparty Risk', value: 28, fill: RISK_COLORS.medium },
    ];
  }, [riskData]);

  const volatilityData = useMemo(() => {
    if (riskData?.volatility && Array.isArray(riskData.volatility)) return riskData.volatility;
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const weeks = 4;
    const cells = [];
    for (let w = 0; w < weeks; w++) {
      for (let d = 0; d < 7; d++) {
        cells.push({ label: `Week ${w + 1} ${days[d]}`, value: Math.random() * 0.8 + 0.1 });
      }
    }
    return cells;
  }, [riskData]);

  const complianceItems = useMemo(() => {
    if (riskData?.compliance?.items) return riskData.compliance.items;
    return [
      { label: 'KYC Verification', status: 'complete' },
      { label: 'AML Screening', status: 'complete' },
      { label: 'Tax Reporting', status: 'pending' },
      { label: 'Regulatory Filing', status: 'action_needed' },
    ];
  }, [riskData]);

  const securityEvents = useMemo(() => {
    if (riskData?.securityEvents) return riskData.securityEvents;
    return [
      { timestamp: Date.now() - 3600000, type: 'info', message: 'Routine security scan completed' },
      { timestamp: Date.now() - 86400000, type: 'warning', message: 'Unusual login pattern detected' },
      { timestamp: Date.now() - 172800000, type: 'info', message: 'Smart contract audit passed' },
    ];
  }, [riskData]);

  const statusIcon = (status) => {
    if (status === 'complete') return <CheckCircle size={14} color="#22c55e" />;
    if (status === 'pending') return <Clock size={14} color="#f59e0b" />;
    return <AlertTriangle size={14} color="#ef4444" />;
  };

  const eventColor = (type) => {
    if (type === 'warning') return '#f59e0b';
    if (type === 'error') return '#ef4444';
    return '#6b7280';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20 }}>
        <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ fontSize: 14, color: '#9ca3af', marginBottom: 12, fontWeight: 500 }}>Overall Risk Score</div>
          <RiskGauge score={riskScore} />
        </div>

        <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 20 }}>
          <div style={{ fontSize: 14, color: '#9ca3af', marginBottom: 12, fontWeight: 500 }}>Risk Factors</div>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskFactors} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#9ca3af', fontSize: 11 }} width={130} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f3f4f6', fontSize: 13 }} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
                  {riskFactors.map((entry, i) => (
                    <Cell key={i} fill={entry.fill || (entry.value > 50 ? RISK_COLORS.high : entry.value > 30 ? RISK_COLORS.medium : RISK_COLORS.low)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 20 }}>
          <div style={{ fontSize: 14, color: '#9ca3af', marginBottom: 12, fontWeight: 500 }}>Volatility Heatmap</div>
          <VolatilityHeatmap data={volatilityData} />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 11, color: '#6b7280' }}>
            <span>Low volatility</span>
            <div style={{ display: 'flex', gap: 3 }}>
              {['#22c55e', '#84cc16', '#f59e0b', '#f97316', '#ef4444'].map(c => (
                <span key={c} style={{ width: 12, height: 12, borderRadius: 2, background: c, opacity: 0.7 }} />
              ))}
            </div>
            <span>High volatility</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontSize: 14, color: '#9ca3af', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Shield size={14} />
                Compliance
              </div>
              <span style={{ fontSize: 20, fontWeight: 700, color: riskLevel(complianceScore).color }}>{complianceScore}%</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {complianceItems.map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span style={{ color: '#d1d5db' }}>{item.label}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {statusIcon(item.status)}
                    <span style={{ color: item.status === 'complete' ? '#22c55e' : item.status === 'pending' ? '#f59e0b' : '#ef4444', fontSize: 12 }}>
                      {item.status === 'complete' ? 'Done' : item.status === 'pending' ? 'Pending' : 'Action Needed'}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 16 }}>
            <div style={{ fontSize: 14, color: '#9ca3af', fontWeight: 500, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={14} />
              Security Events
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {securityEvents.map((evt, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: eventColor(evt.type), marginTop: 5, flexShrink: 0 }} />
                  <div>
                    <div style={{ color: '#d1d5db' }}>{evt.message}</div>
                    <div style={{ color: '#6b7280', fontSize: 11 }}>
                      {new Date(evt.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
