import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Globe, ArrowRight, ArrowLeftRight, Check, X,
  AlertTriangle, Info, MapPin, ChevronDown, Star
} from 'lucide-react';
import JurisdictionManager from '../../services/compliance/jurisdiction-manager';

const manager = new JurisdictionManager();

const DIFF_COLORS = { major: '#ef4444', moderate: '#f97316', minor: '#eab308', none: '#22c55e' };

function JurisdictionPicker({ label, value, onChange, exclude }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const jurisdictions = useMemo(() => {
    const all = manager.getSupportedJurisdictions();
    let filtered = exclude ? all.filter(j => j.code !== exclude) : all;
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(j => j.name.toLowerCase().includes(q) || j.code.toLowerCase().includes(q));
    }
    return filtered;
  }, [exclude, search]);

  const selected = jurisdictions.find(j => j.code === value) || manager.getSupportedJurisdictions().find(j => j.code === value);

  const grouped = useMemo(() => {
    const groups = {};
    for (const j of jurisdictions) {
      const region = j.region || 'Other';
      if (!groups[region]) groups[region] = [];
      groups[region].push(j);
    }
    return groups;
  }, [jurisdictions]);

  return (
    <div style={{ position: 'relative', flex: 1 }}>
      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginBottom: '0.375rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </div>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '0.5rem',
          background: 'var(--color-surface)', border: '1px solid var(--color-border)',
          borderRadius: '10px', padding: '0.75rem 1rem', cursor: 'pointer',
          color: selected ? 'var(--color-text)' : 'var(--color-text-muted)',
          fontSize: '0.9rem'
        }}
      >
        <MapPin size={16} color="#cfb53b" />
        <span style={{ flex: 1 }}>{selected?.name || 'Select jurisdiction...'}</span>
        <ChevronDown size={16} color="var(--color-text-subtle)" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>

      {open && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '0.25rem',
            background: 'var(--color-surface)', border: '1px solid var(--color-border)',
            borderRadius: '12px', zIndex: 100, maxHeight: '400px', overflow: 'auto',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
          }}
        >
          <div style={{ padding: '0.5rem', position: 'sticky', top: 0, background: 'var(--color-surface)', zIndex: 1 }}>
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              style={{
                width: '100%', background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--color-border)', borderRadius: '8px',
                padding: '0.5rem 0.75rem', color: 'var(--color-text)',
                fontSize: '0.85rem', outline: 'none'
              }}
            />
          </div>
          <div style={{ padding: '0 0.5rem 0.5rem' }}>
            {Object.entries(grouped).map(([region, items]) => (
              <div key={region}>
                <div style={{ fontSize: '0.7rem', color: 'var(--color-text-subtle)', padding: '0.5rem 0.5rem 0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {region}
                </div>
                {items.map(j => (
                  <div
                    key={j.code}
                    onClick={() => { onChange(j.code); setOpen(false); setSearch(''); }}
                    style={{
                      padding: '0.5rem 0.75rem', borderRadius: '6px', cursor: 'pointer',
                      background: value === j.code ? 'rgba(207,181,59,0.1)' : 'transparent',
                      color: value === j.code ? '#cfb53b' : 'var(--color-text)',
                      fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
                      marginBottom: '0.125rem'
                    }}
                  >
                    <span style={{ flex: 1 }}>{j.name}</span>
                    {j.hasEstateTax && <span style={{ fontSize: '0.65rem', color: '#ef4444' }}>Tax</span>}
                    {j.communityProperty && <span style={{ fontSize: '0.65rem', color: '#818cf8' }}>CP</span>}
                    {j.forcedHeirship && <span style={{ fontSize: '0.65rem', color: '#f97316' }}>FH</span>}
                    {value === j.code && <Check size={14} />}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function ComparisonRow({ category, valueA, valueB, difference }) {
  const diffColor = DIFF_COLORS[difference] || DIFF_COLORS.none;
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '200px 1fr 40px 1fr',
      gap: '1rem', alignItems: 'center',
      padding: '0.75rem 1rem', borderBottom: '1px solid var(--color-border)'
    }}>
      <div style={{ fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text)' }}>
        {category}
      </div>
      <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
        {valueA}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {difference !== 'none' ? (
          <span style={{
            width: 8, height: 8, borderRadius: '50%',
            background: diffColor, display: 'block'
          }} />
        ) : (
          <Check size={14} color="#22c55e" />
        )}
      </div>
      <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
        {valueB}
      </div>
    </div>
  );
}

export default function JurisdictionComparison({ defaultJurisdictionA, defaultJurisdictionB }) {
  const [jurisdictionA, setJurisdictionA] = useState(defaultJurisdictionA || 'CA');
  const [jurisdictionB, setJurisdictionB] = useState(defaultJurisdictionB || 'NY');

  const comparison = useMemo(() => {
    if (!jurisdictionA || !jurisdictionB || jurisdictionA === jurisdictionB) return null;
    return manager.compareJurisdictions(jurisdictionA, jurisdictionB);
  }, [jurisdictionA, jurisdictionB]);

  const deadlinesA = useMemo(() => manager.getDeadlines(jurisdictionA, 'estate'), [jurisdictionA]);
  const deadlinesB = useMemo(() => manager.getDeadlines(jurisdictionB, 'estate'), [jurisdictionB]);

  const swapJurisdictions = () => {
    setJurisdictionA(jurisdictionB);
    setJurisdictionB(jurisdictionA);
  };

  const styles = {
    container: { maxWidth: '1000px', margin: '0 auto', padding: '1.5rem' },
    title: {
      fontSize: '1.3rem', fontWeight: '700', color: 'var(--color-text)',
      display: 'flex', alignItems: 'center', gap: '0.75rem',
      marginBottom: '1.5rem'
    },
    pickerRow: {
      display: 'flex', gap: '0.75rem', alignItems: 'flex-end',
      marginBottom: '1.5rem'
    },
    swapBtn: {
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      width: 40, height: 40, borderRadius: '10px', cursor: 'pointer',
      background: 'rgba(207,181,59,0.1)', border: '1px solid rgba(207,181,59,0.3)',
      color: '#cfb53b', marginBottom: '0.125rem'
    },
    card: {
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '16px', overflow: 'hidden', marginBottom: '1.5rem'
    },
    cardHeader: {
      display: 'grid', gridTemplateColumns: '200px 1fr 40px 1fr',
      gap: '1rem', padding: '0.75rem 1rem',
      background: 'rgba(207,181,59,0.05)',
      borderBottom: '1px solid var(--color-border)',
      fontSize: '0.8rem', fontWeight: '600', color: '#cfb53b'
    },
    recommendation: {
      background: 'rgba(207,181,59,0.05)', border: '1px solid rgba(207,181,59,0.2)',
      borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem'
    },
    deadlineCard: {
      background: 'var(--color-surface)', border: '1px solid var(--color-border)',
      borderRadius: '16px', padding: '1.25rem'
    },
    legend: {
      display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap'
    },
    legendItem: (color) => ({
      display: 'flex', alignItems: 'center', gap: '0.375rem',
      fontSize: '0.75rem', color: 'var(--color-text-muted)'
    })
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>
        <ArrowLeftRight size={24} color="#cfb53b" />
        Jurisdiction Comparison
      </h2>

      <div style={styles.pickerRow}>
        <JurisdictionPicker label="Jurisdiction A" value={jurisdictionA} onChange={setJurisdictionA} exclude={jurisdictionB} />
        <button style={styles.swapBtn} onClick={swapJurisdictions} title="Swap">
          <ArrowLeftRight size={18} />
        </button>
        <JurisdictionPicker label="Jurisdiction B" value={jurisdictionB} onChange={setJurisdictionB} exclude={jurisdictionA} />
      </div>

      {comparison && (
        <>
          <div style={styles.legend}>
            {Object.entries(DIFF_COLORS).map(([key, color]) => (
              <div key={key} style={styles.legendItem(color)}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
                {key.charAt(0).toUpperCase() + key.slice(1)} difference
              </div>
            ))}
          </div>

          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <div>Category</div>
              <div>{comparison.jurisdictionA.name}</div>
              <div style={{ textAlign: 'center' }}>Diff</div>
              <div>{comparison.jurisdictionB.name}</div>
            </div>
            {comparison.categories.map(cat => (
              <ComparisonRow
                key={cat.category}
                category={cat.category}
                valueA={cat.jurisdictionA}
                valueB={cat.jurisdictionB}
                difference={cat.difference}
              />
            ))}
          </div>

          {comparison.recommendation && (
            <div style={styles.recommendation}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <Star size={18} color="#cfb53b" />
                <span style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--color-text)' }}>Recommendation</span>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--color-text)', marginBottom: '0.5rem', lineHeight: 1.6 }}>
                {comparison.recommendation.summary}
              </p>
              {comparison.recommendation.factors.length > 0 && (
                <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                  {comparison.recommendation.factors.map((factor, i) => (
                    <li key={i} style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>
                      {factor}
                    </li>
                  ))}
                </ul>
              )}
              <div style={{
                marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--color-text-subtle)',
                fontStyle: 'italic', display: 'flex', alignItems: 'flex-start', gap: '0.375rem'
              }}>
                <Info size={12} style={{ flexShrink: 0, marginTop: '0.125rem' }} />
                {comparison.recommendation.disclaimer}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={styles.deadlineCard}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--color-text)', marginBottom: '0.75rem' }}>
                {comparison.jurisdictionA.name} Deadlines
              </h4>
              {deadlinesA.map(dl => (
                <div key={dl.type} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)'
                }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text)' }}>{dl.label}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    {dl.months ? `${dl.months} months` : `${dl.days} days`}
                  </span>
                </div>
              ))}
            </div>
            <div style={styles.deadlineCard}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--color-text)', marginBottom: '0.75rem' }}>
                {comparison.jurisdictionB.name} Deadlines
              </h4>
              {deadlinesB.map(dl => (
                <div key={dl.type} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)'
                }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text)' }}>{dl.label}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    {dl.months ? `${dl.months} months` : `${dl.days} days`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', textAlign: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)' }}>
              {comparison.totalDifferences} total differences found ({comparison.majorDifferences} major)
            </span>
          </div>
        </>
      )}

      {jurisdictionA === jurisdictionB && jurisdictionA && (
        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
          <Info size={32} color="var(--color-text-subtle)" style={{ margin: '0 auto 0.75rem' }} />
          <p>Select two different jurisdictions to compare.</p>
        </div>
      )}
    </div>
  );
}
