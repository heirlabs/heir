/**
 * LifeExpectancyCard Component
 * 
 * Displays life expectancy estimates with visual indicators
 * and breakdown of influencing factors.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Info,
  ChevronRight
} from 'lucide-react';

const LifeExpectancyCard = ({ data, title, compact = false }) => {
  if (!data) return null;

  const {
    currentAge,
    estimatedYears,
    estimatedLifespan,
    confidenceInterval,
    percentileRank,
    factors = [],
    dataQuality
  } = data;

  // Calculate progress for visual representation
  const expectedTotal = estimatedLifespan || (currentAge + estimatedYears);
  const progress = currentAge / expectedTotal;
  const remaining = 1 - progress;

  // Data quality indicator
  const qualityColors = {
    comprehensive: '#10b981',
    detailed: '#3b82f6',
    basic: '#f59e0b',
    minimal: '#ef4444'
  };

  const getFactorIcon = (impact) => {
    if (impact > 0) return <TrendingUp size={14} color="#10b981" />;
    if (impact < 0) return <TrendingDown size={14} color="#ef4444" />;
    return <Minus size={14} color="#6b7280" />;
  };

  if (compact) {
    return (
      <div style={styles.compactCard}>
        <div style={styles.compactMain}>
          <div style={styles.compactStat}>
            <Clock size={16} color="#6366f1" />
            <span style={styles.compactValue}>{Math.round(estimatedYears)}</span>
            <span style={styles.compactLabel}>years remaining</span>
          </div>
          <div style={styles.compactDivider} />
          <div style={styles.compactStat}>
            <span style={styles.compactValue}>{Math.round(estimatedLifespan)}</span>
            <span style={styles.compactLabel}>expected lifespan</span>
          </div>
        </div>
        {confidenceInterval && (
          <div style={styles.compactConfidence}>
            95% confidence: {Math.round(confidenceInterval.low)} - {Math.round(confidenceInterval.high)} years
          </div>
        )}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={styles.card}
    >
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          {title && <h4 style={styles.title}>{title}</h4>}
          <div style={{
            ...styles.qualityBadge,
            background: `${qualityColors[dataQuality]}20`,
            color: qualityColors[dataQuality]
          }}>
            {dataQuality} data
          </div>
        </div>
        <div style={styles.ageCircle}>
          <span style={styles.ageValue}>{currentAge}</span>
          <span style={styles.ageLabel}>current age</span>
        </div>
      </div>

      {/* Main Stats */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <Clock size={24} color="#6366f1" />
          <div style={styles.statContent}>
            <span style={styles.statValue}>{Math.round(estimatedYears)}</span>
            <span style={styles.statLabel}>years remaining</span>
          </div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.lifespanIcon}>🎂</div>
          <div style={styles.statContent}>
            <span style={styles.statValue}>{Math.round(estimatedLifespan)}</span>
            <span style={styles.statLabel}>expected lifespan</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={styles.progressContainer}>
        <div style={styles.progressLabels}>
          <span>Birth</span>
          <span>Now ({currentAge})</span>
          <span>Est. ({Math.round(estimatedLifespan)})</span>
        </div>
        <div style={styles.progressBar}>
          <div 
            style={{
              ...styles.progressLived,
              width: `${progress * 100}%`
            }}
          />
          <div 
            style={{
              ...styles.progressMarker,
              left: `${progress * 100}%`
            }}
          />
        </div>
        <div style={styles.progressPercent}>
          <span>{Math.round(progress * 100)}% lived</span>
          <span>{Math.round(remaining * 100)}% remaining</span>
        </div>
      </div>

      {/* Confidence Interval */}
      {confidenceInterval && (
        <div style={styles.confidenceSection}>
          <div style={styles.confidenceHeader}>
            <Info size={14} color="#9ca3af" />
            <span>95% Confidence Interval</span>
          </div>
          <div style={styles.confidenceRange}>
            <span style={styles.confidenceBound}>{Math.round(confidenceInterval.low)} yrs</span>
            <div style={styles.confidenceBar}>
              <div style={styles.confidenceIndicator} />
            </div>
            <span style={styles.confidenceBound}>{Math.round(confidenceInterval.high)} yrs</span>
          </div>
        </div>
      )}

      {/* Percentile Rank */}
      {percentileRank && (
        <div style={styles.percentileSection}>
          <span style={styles.percentileText}>
            Better than <strong>{percentileRank}%</strong> of peers with similar demographics
          </span>
        </div>
      )}

      {/* Factors */}
      {factors.length > 0 && (
        <div style={styles.factorsSection}>
          <h5 style={styles.factorsTitle}>Key Factors</h5>
          <div style={styles.factorsList}>
            {factors.slice(0, 5).map((factor, index) => (
              <div key={index} style={styles.factorItem}>
                {getFactorIcon(factor.impact)}
                <span style={styles.factorName}>{factor.factor}</span>
                <span style={{
                  ...styles.factorImpact,
                  color: factor.impact > 0 ? '#10b981' : factor.impact < 0 ? '#ef4444' : '#6b7280'
                }}>
                  {factor.impact > 0 ? '+' : ''}{factor.impact.toFixed(1)} yrs
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

const styles = {
  card: {
    background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)',
    borderRadius: '16px',
    padding: '24px',
    border: '1px solid rgba(99, 102, 241, 0.2)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '20px'
  },
  headerLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  title: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#f9fafb',
    margin: 0
  },
  qualityBadge: {
    display: 'inline-flex',
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: '500',
    textTransform: 'capitalize'
  },
  ageCircle: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    background: 'rgba(99, 102, 241, 0.2)',
    border: '2px solid #6366f1'
  },
  ageValue: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#f9fafb'
  },
  ageLabel: {
    fontSize: '9px',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    marginBottom: '20px'
  },
  statCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
    background: 'rgba(0, 0, 0, 0.2)',
    borderRadius: '12px'
  },
  lifespanIcon: {
    fontSize: '24px'
  },
  statContent: {
    display: 'flex',
    flexDirection: 'column'
  },
  statValue: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#f9fafb'
  },
  statLabel: {
    fontSize: '12px',
    color: '#9ca3af'
  },
  progressContainer: {
    marginBottom: '20px'
  },
  progressLabels: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '11px',
    color: '#6b7280',
    marginBottom: '6px'
  },
  progressBar: {
    position: 'relative',
    height: '8px',
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '4px',
    overflow: 'visible'
  },
  progressLived: {
    height: '100%',
    background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
    borderRadius: '4px'
  },
  progressMarker: {
    position: 'absolute',
    top: '-4px',
    width: '16px',
    height: '16px',
    background: '#f9fafb',
    borderRadius: '50%',
    border: '3px solid #6366f1',
    transform: 'translateX(-50%)'
  },
  progressPercent: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '11px',
    color: '#9ca3af',
    marginTop: '8px'
  },
  confidenceSection: {
    padding: '12px 16px',
    background: 'rgba(0, 0, 0, 0.2)',
    borderRadius: '8px',
    marginBottom: '12px'
  },
  confidenceHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: '#9ca3af',
    marginBottom: '8px'
  },
  confidenceRange: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  confidenceBound: {
    fontSize: '13px',
    color: '#d1d5db',
    fontWeight: '500',
    minWidth: '50px'
  },
  confidenceBar: {
    flex: 1,
    height: '6px',
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '3px',
    position: 'relative'
  },
  confidenceIndicator: {
    position: 'absolute',
    left: '30%',
    right: '30%',
    height: '100%',
    background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
    borderRadius: '3px'
  },
  percentileSection: {
    padding: '12px 16px',
    background: 'rgba(16, 185, 129, 0.1)',
    borderRadius: '8px',
    marginBottom: '12px',
    textAlign: 'center'
  },
  percentileText: {
    fontSize: '13px',
    color: '#10b981'
  },
  factorsSection: {
    marginTop: '16px'
  },
  factorsTitle: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#9ca3af',
    margin: '0 0 12px 0',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  factorsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  factorItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    background: 'rgba(0, 0, 0, 0.2)',
    borderRadius: '6px'
  },
  factorName: {
    flex: 1,
    fontSize: '13px',
    color: '#d1d5db'
  },
  factorImpact: {
    fontSize: '13px',
    fontWeight: '600'
  },
  // Compact styles
  compactCard: {
    background: 'rgba(0, 0, 0, 0.2)',
    borderRadius: '8px',
    padding: '12px 16px'
  },
  compactMain: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px'
  },
  compactStat: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  compactValue: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#f9fafb'
  },
  compactLabel: {
    fontSize: '12px',
    color: '#9ca3af'
  },
  compactDivider: {
    width: '1px',
    height: '24px',
    background: 'rgba(255, 255, 255, 0.1)'
  },
  compactConfidence: {
    marginTop: '8px',
    fontSize: '11px',
    color: '#6b7280'
  }
};

export default LifeExpectancyCard;

