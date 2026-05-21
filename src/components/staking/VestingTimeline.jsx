import React, { useState, useMemo } from 'react';
import { Clock, CheckCircle, Lock, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

const SCHEDULE_COLORS = {
  linear: '#14F195',
  cliff: '#9945FF',
  graded: '#0052FF',
  milestone: '#FFD700',
};

const SCHEDULE_LABELS = {
  linear: 'Linear',
  cliff: 'Cliff',
  graded: 'Graded',
  milestone: 'Milestone',
};

function formatDate(timestamp) {
  return new Date(timestamp * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatAmount(value) {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toFixed(2);
}

function timeRemaining(targetTimestamp) {
  const now = Math.floor(Date.now() / 1000);
  const diff = targetTimestamp - now;
  if (diff <= 0) return 'Complete';
  const days = Math.floor(diff / 86400);
  if (days > 30) return `${Math.floor(days / 30)} months`;
  return `${days} days`;
}

export default function VestingTimeline({ vestingProgram, beneficiaryAddress, estateId, onClaim }) {
  const [expandedSchedule, setExpandedSchedule] = useState(null);

  const schedules = useMemo(() => {
    if (!vestingProgram) return [];

    if (beneficiaryAddress) {
      return vestingProgram.getVestingSchedule({ address: beneficiaryAddress });
    }
    if (estateId) {
      return vestingProgram.getSchedulesByEstate(estateId);
    }
    return [];
  }, [vestingProgram, beneficiaryAddress, estateId]);

  const vestingStatus = useMemo(() => {
    if (!vestingProgram || !beneficiaryAddress) return null;
    return vestingProgram.getVestedAmount({ address: beneficiaryAddress });
  }, [vestingProgram, beneficiaryAddress]);

  if (schedules.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <Clock size={20} style={{ color: 'var(--color-text-muted)' }} />
          <h3 style={styles.title}>Vesting Timeline</h3>
        </div>
        <div style={styles.emptyState}>
          <Lock size={40} style={{ color: 'var(--color-text-subtle)' }} />
          <p style={{ color: 'var(--color-text-muted)', margin: '1rem 0 0' }}>No vesting schedules found</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Clock size={20} style={{ color: '#9945FF' }} />
        <h3 style={styles.title}>Vesting Timeline</h3>
        {vestingStatus && (
          <div style={styles.headerStats}>
            <span style={styles.headerStat}>
              Vested: <strong style={{ color: '#14F195' }}>{formatAmount(vestingStatus.totalVested)}</strong>
            </span>
            <span style={styles.headerStat}>
              Claimable: <strong style={{ color: '#FFD700' }}>{formatAmount(vestingStatus.totalClaimable)}</strong>
            </span>
          </div>
        )}
      </div>

      <div style={styles.timelineContainer}>
        {schedules.map((schedule, index) => {
          const now = Math.floor(Date.now() / 1000);
          const progress = schedule.progress !== undefined
            ? schedule.progress
            : schedule.totalAmount > 0
              ? ((schedule.currentVested || 0) / schedule.totalAmount) * 100
              : 0;

          const clampedProgress = Math.min(100, Math.max(0, progress));
          const color = SCHEDULE_COLORS[schedule.type] || '#666';
          const isExpanded = expandedSchedule === schedule.id;
          const isActive = schedule.status === 'active';
          const isComplete = clampedProgress >= 100;

          return (
            <div key={schedule.id} style={styles.timelineItem}>
              <div style={styles.timelineLine}>
                <div
                  style={{
                    ...styles.timelineDot,
                    background: isComplete ? '#14F195' : isActive ? color : 'var(--color-border)',
                    boxShadow: isActive ? `0 0 8px ${color}40` : 'none',
                  }}
                >
                  {isComplete ? <CheckCircle size={14} style={{ color: '#000' }} /> : null}
                </div>
                {index < schedules.length - 1 && (
                  <div style={{ ...styles.timelineConnector, background: `${color}30` }} />
                )}
              </div>

              <div style={{ ...styles.scheduleCard, borderColor: isActive ? `${color}40` : 'var(--color-border)' }}>
                <div
                  style={styles.scheduleHeader}
                  onClick={() => setExpandedSchedule(isExpanded ? null : schedule.id)}
                >
                  <div style={styles.scheduleInfo}>
                    <span style={{ ...styles.typeBadge, background: `${color}20`, color }}>
                      {SCHEDULE_LABELS[schedule.type] || schedule.type}
                    </span>
                    <span style={styles.beneficiaryName}>
                      {schedule.beneficiaryName || schedule.beneficiary?.slice(0, 8) + '...'}
                    </span>
                    <span style={styles.scheduleAmount}>{formatAmount(schedule.totalAmount)} HEIR</span>
                  </div>
                  <div style={styles.scheduleRight}>
                    <span style={styles.progressText}>{clampedProgress.toFixed(0)}%</span>
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </div>

                <div style={styles.progressBarContainer}>
                  <div style={{ ...styles.progressBar, width: `${clampedProgress}%`, background: color }} />
                </div>

                <div style={styles.scheduleDates}>
                  <span style={styles.dateLabel}>
                    Start: {formatDate(schedule.startTime)}
                  </span>
                  {schedule.endTime && (
                    <span style={styles.dateLabel}>
                      End: {formatDate(schedule.endTime)} ({timeRemaining(schedule.endTime)})
                    </span>
                  )}
                </div>

                {isExpanded && (
                  <div style={styles.expandedContent}>
                    {schedule.type === 'cliff' && schedule.cliffEnd && (
                      <div style={styles.detailRow}>
                        <span style={styles.detailLabel}>Cliff Period</span>
                        <span style={styles.detailValue}>
                          {now < schedule.cliffEnd ? (
                            <span style={{ color: '#FF6B6B' }}>
                              <Lock size={14} style={{ marginRight: '0.25rem', verticalAlign: 'middle' }} />
                              Locked until {formatDate(schedule.cliffEnd)}
                            </span>
                          ) : (
                            <span style={{ color: '#14F195' }}>Cliff passed</span>
                          )}
                        </span>
                      </div>
                    )}

                    {schedule.type === 'graded' && (
                      <>
                        <div style={styles.detailRow}>
                          <span style={styles.detailLabel}>Intervals</span>
                          <span style={styles.detailValue}>{schedule.intervals} periods</span>
                        </div>
                        <div style={styles.detailRow}>
                          <span style={styles.detailLabel}>Per Interval</span>
                          <span style={styles.detailValue}>{formatAmount(schedule.amountPerInterval)} HEIR</span>
                        </div>
                      </>
                    )}

                    {schedule.type === 'milestone' && schedule.milestones && (
                      <div style={styles.milestoneList}>
                        {schedule.milestones.map((ms, mi) => (
                          <div key={mi} style={styles.milestoneItem}>
                            <div style={{
                              ...styles.milestoneDot,
                              background: ms.completedAt ? '#14F195' : 'var(--color-border)',
                            }}>
                              {ms.completedAt && <CheckCircle size={10} style={{ color: '#000' }} />}
                            </div>
                            <div style={styles.milestoneContent}>
                              <span style={styles.milestoneName}>{ms.name}</span>
                              <span style={styles.milestonePercent}>{ms.percentUnlock}%</span>
                            </div>
                            {ms.completedAt && (
                              <span style={styles.milestoneDate}>{formatDate(ms.completedAt)}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={styles.detailRow}>
                      <span style={styles.detailLabel}>Claimed</span>
                      <span style={styles.detailValue}>{formatAmount(schedule.claimedAmount || 0)} HEIR</span>
                    </div>

                    <div style={styles.detailRow}>
                      <span style={styles.detailLabel}>Claimable Now</span>
                      <span style={{ ...styles.detailValue, color: '#14F195', fontWeight: 600 }}>
                        {formatAmount(schedule.currentClaimable || Math.max(0, (schedule.currentVested || 0) - (schedule.claimedAmount || 0)))} HEIR
                      </span>
                    </div>

                    {isActive && (schedule.currentClaimable > 0 || (schedule.currentVested || 0) > (schedule.claimedAmount || 0)) && (
                      <button
                        onClick={() => onClaim?.(schedule)}
                        style={styles.claimButton}
                      >
                        Claim Vested Tokens
                      </button>
                    )}

                    {schedule.status === 'revoked' && (
                      <div style={styles.revokedBanner}>
                        <AlertCircle size={16} />
                        Schedule revoked on {formatDate(schedule.revokedAt)}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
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
    padding: '1.25rem 1.5rem',
    borderBottom: '1px solid var(--color-border)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  title: { margin: 0, color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600, flex: 1 },
  headerStats: { display: 'flex', gap: '1.5rem' },
  headerStat: { color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  emptyState: { textAlign: 'center', padding: '3rem 1rem' },
  timelineContainer: { padding: '1.5rem' },
  timelineItem: { display: 'flex', gap: '1rem', marginBottom: '1.5rem' },
  timelineLine: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '24px', flexShrink: 0 },
  timelineDot: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  timelineConnector: { width: '2px', flex: 1, marginTop: '4px' },
  scheduleCard: {
    flex: 1,
    border: '1px solid',
    borderRadius: '12px',
    overflow: 'hidden',
  },
  scheduleHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.25rem',
    cursor: 'pointer',
  },
  scheduleInfo: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  typeBadge: { padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 },
  beneficiaryName: { color: 'var(--color-text)', fontWeight: 500, fontSize: '0.9rem' },
  scheduleAmount: { color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  scheduleRight: { display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--color-text-muted)' },
  progressText: { fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text)' },
  progressBarContainer: {
    height: '4px',
    background: 'var(--color-border)',
    margin: '0 1.25rem',
  },
  progressBar: { height: '100%', borderRadius: '2px', transition: 'width 0.3s ease' },
  scheduleDates: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.75rem 1.25rem',
  },
  dateLabel: { color: 'var(--color-text-muted)', fontSize: '0.8rem' },
  expandedContent: { padding: '0 1.25rem 1.25rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.5rem 0',
    borderBottom: '1px solid var(--color-border)',
  },
  detailLabel: { color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  detailValue: { color: 'var(--color-text)', fontSize: '0.85rem' },
  milestoneList: { margin: '0.75rem 0' },
  milestoneItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.5rem 0',
  },
  milestoneDot: {
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  milestoneContent: { flex: 1, display: 'flex', justifyContent: 'space-between' },
  milestoneName: { color: 'var(--color-text)', fontSize: '0.85rem' },
  milestonePercent: { color: 'var(--color-text-muted)', fontSize: '0.85rem' },
  milestoneDate: { color: '#14F195', fontSize: '0.8rem' },
  claimButton: {
    width: '100%',
    marginTop: '1rem',
    padding: '0.75rem',
    background: '#14F195',
    border: 'none',
    borderRadius: '10px',
    color: '#000',
    fontWeight: 600,
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  revokedBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    background: '#FF6B6B20',
    color: '#FF6B6B',
    borderRadius: '8px',
    marginTop: '1rem',
    fontSize: '0.85rem',
  },
};
