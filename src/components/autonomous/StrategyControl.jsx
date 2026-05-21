import React, { useState, useEffect, useCallback } from 'react';
import { TrendingUp, Pause, Play, Settings, ChevronRight, BarChart3, Shield, Zap, Target } from 'lucide-react';

const RISK_LEVELS = [
  { id: 'conservative', label: 'Conservative', color: '#14F195', description: 'Capital preservation focus' },
  { id: 'balanced', label: 'Balanced', color: '#00D2FF', description: 'Growth with risk management' },
  { id: 'growth', label: 'Growth', color: '#9945FF', description: 'Aggressive growth strategy' },
];

const STRATEGY_ICONS = {
  conservative: Shield,
  balanced: BarChart3,
  growth: TrendingUp,
  defensive: Shield,
  custom: Settings,
};

export default function StrategyControl({
  estateId,
  strategyEngine,
  onStrategyChange,
}) {
  const [activeStrategy, setActiveStrategy] = useState(null);
  const [availableStrategies, setAvailableStrategies] = useState([]);
  const [selectedRisk, setSelectedRisk] = useState('balanced');
  const [conditionEval, setConditionEval] = useState(null);
  const [performanceMetrics, setPerformanceMetrics] = useState(null);
  const [showStrategyPicker, setShowStrategyPicker] = useState(false);

  const loadData = useCallback(() => {
    const active = strategyEngine.getActiveStrategy(estateId);
    setActiveStrategy(active);

    const strategies = strategyEngine.getAvailableStrategies();
    setAvailableStrategies(strategies);

    const perfHistory = strategyEngine.getPerformanceHistory(estateId);
    if (perfHistory.length > 0) {
      setPerformanceMetrics(perfHistory[perfHistory.length - 1]);
    }

    if (active?.strategy?.id) {
      const riskMatch = RISK_LEVELS.find(r => r.id === active.strategy.id);
      if (riskMatch) setSelectedRisk(riskMatch.id);
    }
  }, [estateId, strategyEngine]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleEvaluateConditions = (marketData) => {
    const sampleMarketData = marketData || {
      prices: Array.from({ length: 60 }, (_, i) => 100 + Math.sin(i / 10) * 10 + (i * 0.2)),
      volumes: Array.from({ length: 60 }, () => 1000000 + Math.random() * 500000),
      timestamps: Array.from({ length: 60 }, (_, i) => Date.now() - (60 - i) * 3600000),
    };

    const evaluation = strategyEngine.evaluateConditions(sampleMarketData);
    setConditionEval(evaluation);
    return evaluation;
  };

  const handleSelectStrategy = (strategyId) => {
    const evaluation = conditionEval || handleEvaluateConditions();
    const riskProfile = { riskTolerance: selectedRisk };
    const selection = strategyEngine.selectStrategy(evaluation, riskProfile);
    const result = strategyEngine.activateStrategy(estateId, selection);

    setActiveStrategy(result.strategy);
    setShowStrategyPicker(false);
    onStrategyChange?.(result.strategy);
  };

  const handlePause = () => {
    const result = strategyEngine.pauseStrategy(estateId);
    if (result.success) setActiveStrategy(result.strategy);
  };

  const handleResume = () => {
    const result = strategyEngine.resumeStrategy(estateId);
    if (result.success) setActiveStrategy(result.strategy);
  };

  const isActive = activeStrategy?.status === 'active';
  const isPaused = activeStrategy?.status === 'paused';
  const StratIcon = activeStrategy?.strategy
    ? (STRATEGY_ICONS[activeStrategy.strategy.id] || Target)
    : Target;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={{ ...styles.iconBox, background: '#9945FF20' }}>
            <TrendingUp size={22} style={{ color: '#9945FF' }} />
          </div>
          <div>
            <h2 style={styles.title}>Strategy Control</h2>
            <p style={styles.subtitle}>Configure and manage automation strategies</p>
          </div>
        </div>
      </div>

      {activeStrategy?.strategy && (
        <div style={styles.activeCard}>
          <div style={styles.activeCardHeader}>
            <div style={styles.activeCardLeft}>
              <div style={{
                ...styles.strategyIcon,
                background: isActive ? '#14F19520' : '#FFB80020',
              }}>
                <StratIcon size={20} style={{ color: isActive ? '#14F195' : '#FFB800' }} />
              </div>
              <div>
                <div style={styles.activeStrategyName}>{activeStrategy.strategy.name}</div>
                <div style={styles.activeStrategyDesc}>{activeStrategy.strategy.description}</div>
              </div>
            </div>
            <div style={styles.activeCardActions}>
              {isActive ? (
                <button onClick={handlePause} style={styles.pauseBtn}>
                  <Pause size={16} /> Pause
                </button>
              ) : isPaused ? (
                <button onClick={handleResume} style={styles.resumeBtn}>
                  <Play size={16} /> Resume
                </button>
              ) : null}
              <button onClick={() => setShowStrategyPicker(!showStrategyPicker)} style={styles.changeBtn}>
                <Settings size={16} /> Change
              </button>
            </div>
          </div>

          <div style={styles.allocationGrid}>
            {Object.entries(activeStrategy.strategy.allocations).map(([key, value]) => (
              <div key={key} style={styles.allocationItem}>
                <div style={styles.allocLabel}>{key.replace(/([A-Z])/g, ' $1').trim()}</div>
                <div style={styles.allocBarContainer}>
                  <div style={{
                    ...styles.allocBar,
                    width: `${value * 100}%`,
                    background: key === 'stablecoins' ? '#14F195' : key === 'blueChip' ? '#00D2FF' : '#9945FF',
                  }} />
                </div>
                <div style={styles.allocValue}>{(value * 100).toFixed(0)}%</div>
              </div>
            ))}
          </div>

          <div style={styles.metricsRow}>
            <div style={styles.metricItem}>
              <span style={styles.metricItemLabel}>Max Drawdown</span>
              <span style={styles.metricItemValue}>{(activeStrategy.strategy.maxDrawdown * 100).toFixed(0)}%</span>
            </div>
            <div style={styles.metricItem}>
              <span style={styles.metricItemLabel}>Confidence</span>
              <span style={styles.metricItemValue}>{(activeStrategy.confidence * 100).toFixed(0)}%</span>
            </div>
            <div style={styles.metricItem}>
              <span style={styles.metricItemLabel}>Status</span>
              <span style={{
                ...styles.metricItemValue,
                color: isActive ? '#14F195' : '#FFB800',
              }}>{activeStrategy.status}</span>
            </div>
          </div>
        </div>
      )}

      {!activeStrategy?.strategy && (
        <div style={styles.emptyState}>
          <Target size={48} style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }} />
          <p style={styles.emptyTitle}>No Active Strategy</p>
          <p style={styles.emptyDesc}>Select a risk profile and activate a strategy to begin autonomous management</p>
          <button onClick={() => setShowStrategyPicker(true)} style={styles.activateBtn}>
            <Zap size={18} /> Activate Strategy
          </button>
        </div>
      )}

      <div style={styles.riskSection}>
        <h3 style={styles.sectionTitle}>Risk Profile</h3>
        <div style={styles.riskSlider}>
          {RISK_LEVELS.map((level) => (
            <button
              key={level.id}
              onClick={() => setSelectedRisk(level.id)}
              style={{
                ...styles.riskOption,
                borderColor: selectedRisk === level.id ? level.color : 'var(--color-border)',
                background: selectedRisk === level.id ? `${level.color}10` : 'transparent',
              }}
            >
              <div style={{ ...styles.riskDot, background: level.color }} />
              <div>
                <div style={{
                  ...styles.riskLabel,
                  color: selectedRisk === level.id ? 'var(--color-text)' : 'var(--color-text-muted)',
                }}>{level.label}</div>
                <div style={styles.riskDesc}>{level.description}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {showStrategyPicker && (
        <div style={styles.pickerSection}>
          <h3 style={styles.sectionTitle}>Available Strategies</h3>
          <div style={styles.strategyList}>
            {availableStrategies.map((strategy) => {
              const Icon = STRATEGY_ICONS[strategy.id] || Target;
              return (
                <button
                  key={strategy.id}
                  onClick={() => handleSelectStrategy(strategy.id)}
                  style={styles.strategyOption}
                >
                  <Icon size={20} style={{ color: '#9945FF' }} />
                  <div style={styles.strategyOptionContent}>
                    <div style={styles.strategyOptionName}>{strategy.name}</div>
                    <div style={styles.strategyOptionDesc}>{strategy.description}</div>
                    <div style={styles.strategyOptionAllocations}>
                      {Object.entries(strategy.allocations).map(([k, v]) => (
                        <span key={k} style={styles.allocTag}>
                          {k}: {(v * 100).toFixed(0)}%
                        </span>
                      ))}
                    </div>
                  </div>
                  <ChevronRight size={18} style={{ color: 'var(--color-text-muted)' }} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {conditionEval && (
        <div style={styles.conditionsSection}>
          <h3 style={styles.sectionTitle}>Market Conditions</h3>
          <div style={styles.conditionTags}>
            {conditionEval.conditions.length === 0 ? (
              <span style={styles.conditionTag}>Neutral</span>
            ) : (
              conditionEval.conditions.map(c => (
                <span key={c} style={{
                  ...styles.conditionTag,
                  background: c === 'bullish' || c === 'recovery' ? '#14F19520' :
                    c === 'crash' ? '#FF444420' :
                    c === 'bearish' ? '#FF444415' :
                    c === 'volatile' ? '#FFB80020' : '#00D2FF20',
                  color: c === 'bullish' || c === 'recovery' ? '#14F195' :
                    c === 'crash' || c === 'bearish' ? '#FF4444' :
                    c === 'volatile' ? '#FFB800' : '#00D2FF',
                }}>{c}</span>
              ))
            )}
          </div>
          <div style={styles.conditionMetrics}>
            <div style={styles.condMetric}>
              <span style={styles.condMetricLabel}>RSI</span>
              <span style={styles.condMetricValue}>{conditionEval.metrics.rsi.toFixed(1)}</span>
            </div>
            <div style={styles.condMetric}>
              <span style={styles.condMetricLabel}>Momentum</span>
              <span style={styles.condMetricValue}>{(conditionEval.metrics.momentum * 100).toFixed(2)}%</span>
            </div>
            <div style={styles.condMetric}>
              <span style={styles.condMetricLabel}>Volatility</span>
              <span style={styles.condMetricValue}>{(conditionEval.metrics.volatility * 100).toFixed(2)}%</span>
            </div>
          </div>
        </div>
      )}

      {performanceMetrics && (
        <div style={styles.perfSection}>
          <h3 style={styles.sectionTitle}>Performance Snapshot</h3>
          <div style={styles.perfGrid}>
            <div style={styles.perfItem}>
              <span style={styles.perfLabel}>Return</span>
              <span style={{
                ...styles.perfValue,
                color: performanceMetrics.portfolioReturn >= 0 ? '#14F195' : '#FF4444',
              }}>
                {(performanceMetrics.portfolioReturn * 100).toFixed(2)}%
              </span>
            </div>
            <div style={styles.perfItem}>
              <span style={styles.perfLabel}>Alpha</span>
              <span style={{
                ...styles.perfValue,
                color: performanceMetrics.alpha >= 0 ? '#14F195' : '#FF4444',
              }}>
                {(performanceMetrics.alpha * 100).toFixed(2)}%
              </span>
            </div>
            <div style={styles.perfItem}>
              <span style={styles.perfLabel}>Sharpe</span>
              <span style={styles.perfValue}>{performanceMetrics.sharpeRatio.toFixed(2)}</span>
            </div>
            <div style={styles.perfItem}>
              <span style={styles.perfLabel}>Max DD</span>
              <span style={{ ...styles.perfValue, color: '#FF4444' }}>
                -{(performanceMetrics.maxDrawdown * 100).toFixed(2)}%
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    background: 'var(--color-surface)',
    borderRadius: '16px',
    border: '1px solid var(--color-border)',
    overflow: 'hidden',
  },
  header: {
    padding: '1.5rem',
    borderBottom: '1px solid var(--color-border)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '1rem' },
  iconBox: {
    width: '44px', height: '44px', borderRadius: '12px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  title: { margin: 0, color: 'var(--color-text)', fontSize: '1.2rem', fontWeight: 600 },
  subtitle: { margin: 0, color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  activeCard: {
    margin: '1.5rem',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    overflow: 'hidden',
  },
  activeCardHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '1.25rem',
  },
  activeCardLeft: { display: 'flex', alignItems: 'center', gap: '1rem' },
  activeCardActions: { display: 'flex', gap: '0.5rem' },
  strategyIcon: {
    width: '40px', height: '40px', borderRadius: '10px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  activeStrategyName: { color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600 },
  activeStrategyDesc: { color: 'var(--color-text-muted)', fontSize: '0.8rem', marginTop: '0.15rem' },
  pauseBtn: {
    display: 'flex', alignItems: 'center', gap: '0.4rem',
    padding: '0.5rem 1rem', border: '1px solid #FFB80040',
    borderRadius: '8px', background: '#FFB80015', color: '#FFB800',
    fontWeight: 500, fontSize: '0.85rem', cursor: 'pointer',
  },
  resumeBtn: {
    display: 'flex', alignItems: 'center', gap: '0.4rem',
    padding: '0.5rem 1rem', border: '1px solid #14F19540',
    borderRadius: '8px', background: '#14F19515', color: '#14F195',
    fontWeight: 500, fontSize: '0.85rem', cursor: 'pointer',
  },
  changeBtn: {
    display: 'flex', alignItems: 'center', gap: '0.4rem',
    padding: '0.5rem 1rem', border: '1px solid var(--color-border)',
    borderRadius: '8px', background: 'transparent', color: 'var(--color-text-muted)',
    fontWeight: 500, fontSize: '0.85rem', cursor: 'pointer',
  },
  allocationGrid: {
    padding: '0 1.25rem 1.25rem',
    display: 'flex', flexDirection: 'column', gap: '0.625rem',
  },
  allocationItem: {
    display: 'flex', alignItems: 'center', gap: '0.75rem',
  },
  allocLabel: {
    width: '90px', fontSize: '0.8rem', color: 'var(--color-text-muted)',
    textTransform: 'capitalize',
  },
  allocBarContainer: {
    flex: 1, height: '8px', background: 'var(--color-bg)',
    borderRadius: '4px', overflow: 'hidden',
  },
  allocBar: {
    height: '100%', borderRadius: '4px', transition: 'width 0.5s ease',
  },
  allocValue: {
    width: '36px', textAlign: 'right', fontSize: '0.85rem',
    fontWeight: 600, color: 'var(--color-text)',
  },
  metricsRow: {
    display: 'flex', borderTop: '1px solid var(--color-border)',
  },
  metricItem: {
    flex: 1, padding: '0.875rem 1.25rem', textAlign: 'center',
    borderRight: '1px solid var(--color-border)',
    display: 'flex', flexDirection: 'column', gap: '0.25rem',
  },
  metricItemLabel: { fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' },
  metricItemValue: { fontSize: '1rem', fontWeight: 600, color: 'var(--color-text)' },
  emptyState: {
    textAlign: 'center', padding: '3rem 1.5rem',
  },
  emptyTitle: { color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600, margin: '0 0 0.5rem' },
  emptyDesc: { color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: '0 0 1.5rem' },
  activateBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
    padding: '0.875rem 2rem', border: 'none', borderRadius: '12px',
    background: '#9945FF', color: '#fff', fontWeight: 600,
    fontSize: '1rem', cursor: 'pointer',
  },
  riskSection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  sectionTitle: {
    margin: '0 0 1rem', color: 'var(--color-text)', fontSize: '1rem', fontWeight: 600,
  },
  riskSlider: { display: 'flex', gap: '0.75rem' },
  riskOption: {
    flex: 1, display: 'flex', alignItems: 'center', gap: '0.75rem',
    padding: '1rem', border: '1px solid var(--color-border)',
    borderRadius: '10px', cursor: 'pointer', background: 'transparent',
    textAlign: 'left', transition: 'all 0.2s',
  },
  riskDot: { width: '10px', height: '10px', borderRadius: '50%', flexShrink: 0 },
  riskLabel: { fontSize: '0.9rem', fontWeight: 600 },
  riskDesc: { fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginTop: '0.15rem' },
  pickerSection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  strategyList: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  strategyOption: {
    display: 'flex', alignItems: 'center', gap: '1rem',
    padding: '1rem', border: '1px solid var(--color-border)',
    borderRadius: '10px', cursor: 'pointer', background: 'transparent',
    width: '100%', textAlign: 'left', transition: 'border-color 0.2s',
  },
  strategyOptionContent: { flex: 1 },
  strategyOptionName: { fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' },
  strategyOptionDesc: { fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.15rem' },
  strategyOptionAllocations: { display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' },
  allocTag: {
    padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem',
    background: 'var(--color-bg)', color: 'var(--color-text-muted)',
  },
  conditionsSection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  conditionTags: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' },
  conditionTag: {
    padding: '0.3rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem',
    fontWeight: 500, textTransform: 'capitalize',
  },
  conditionMetrics: { display: 'flex', gap: '1.5rem' },
  condMetric: { display: 'flex', flexDirection: 'column', gap: '0.2rem' },
  condMetricLabel: { fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' },
  condMetricValue: { fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' },
  perfSection: { padding: '1.5rem', borderTop: '1px solid var(--color-border)' },
  perfGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' },
  perfItem: { display: 'flex', flexDirection: 'column', gap: '0.25rem', textAlign: 'center' },
  perfLabel: { fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' },
  perfValue: { fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text)' },
};
