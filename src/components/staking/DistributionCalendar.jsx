import React, { useState, useMemo } from 'react';
import { Calendar, Clock, CheckCircle, Lock, AlertCircle, ChevronLeft, ChevronRight, User } from 'lucide-react';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_COLORS = {
  pending: '#FFD700',
  approved: '#0052FF',
  executed: '#14F195',
  cancelled: '#FF6B6B',
  failed: '#FF6B6B',
};

function formatAmount(value) {
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toFixed(2);
}

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

export default function DistributionCalendar({ distributionController, estateId }) {
  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth());
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [selectedDate, setSelectedDate] = useState(null);
  const [view, setView] = useState('calendar');

  const schedule = useMemo(() => {
    if (!distributionController || !estateId) {
      return { distributions: [], upcoming: [], summary: { total: 0, pending: 0, executed: 0 } };
    }
    return distributionController.getDistributionSchedule(estateId);
  }, [distributionController, estateId]);

  const distributionsByDate = useMemo(() => {
    const map = new Map();

    for (const dist of schedule.distributions) {
      if (dist.unlockSchedule) {
        for (const unlock of dist.unlockSchedule) {
          const date = new Date(unlock.unlockTime * 1000);
          const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
          const existing = map.get(key) || [];
          existing.push({
            ...dist,
            unlockEntry: unlock,
            calendarDate: date,
          });
          map.set(key, existing);
        }
      }

      if (dist.conditions) {
        for (const condition of dist.conditions) {
          let timestamp = null;
          if (condition.type === 'time_locked' && condition.unlockTime) {
            timestamp = condition.unlockTime;
          } else if (condition.type === 'age_based' && condition.ageUnlockTime) {
            timestamp = condition.ageUnlockTime;
          }

          if (timestamp) {
            const date = new Date(timestamp * 1000);
            const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
            const existing = map.get(key) || [];
            const alreadyAdded = existing.some(e => e.id === dist.id);
            if (!alreadyAdded) {
              existing.push({ ...dist, calendarDate: date });
              map.set(key, existing);
            }
          }
        }
      }

      if (dist.executedAt) {
        const date = new Date(dist.executedAt * 1000);
        const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
        const existing = map.get(key) || [];
        const alreadyAdded = existing.some(e => e.id === dist.id);
        if (!alreadyAdded) {
          existing.push({ ...dist, calendarDate: date });
          map.set(key, existing);
        }
      }
    }

    return map;
  }, [schedule]);

  const selectedDateDistributions = useMemo(() => {
    if (!selectedDate) return [];
    const key = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;
    return distributionsByDate.get(key) || [];
  }, [selectedDate, distributionsByDate]);

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);

  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

  const navigateMonth = (delta) => {
    let newMonth = currentMonth + delta;
    let newYear = currentYear;
    if (newMonth > 11) { newMonth = 0; newYear++; }
    if (newMonth < 0) { newMonth = 11; newYear--; }
    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
  };

  const today = new Date();
  const isToday = (day) =>
    day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();

  const getDateEvents = (day) => {
    const key = `${currentYear}-${currentMonth}-${day}`;
    return distributionsByDate.get(key) || [];
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <Calendar size={20} style={{ color: '#9945FF' }} />
          <h3 style={styles.title}>Distribution Calendar</h3>
        </div>
        <div style={styles.viewToggle}>
          <button
            onClick={() => setView('calendar')}
            style={{ ...styles.viewBtn, ...(view === 'calendar' ? styles.viewBtnActive : {}) }}
          >
            Calendar
          </button>
          <button
            onClick={() => setView('list')}
            style={{ ...styles.viewBtn, ...(view === 'list' ? styles.viewBtnActive : {}) }}
          >
            List
          </button>
        </div>
      </div>

      <div style={styles.summaryBar}>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Total</span>
          <span style={styles.summaryValue}>{schedule.summary.total}</span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Pending</span>
          <span style={{ ...styles.summaryValue, color: STATUS_COLORS.pending }}>{schedule.summary.pending}</span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Executed</span>
          <span style={{ ...styles.summaryValue, color: STATUS_COLORS.executed }}>{schedule.summary.executed}</span>
        </div>
        <div style={styles.summaryItem}>
          <span style={styles.summaryLabel}>Pending Value</span>
          <span style={styles.summaryValue}>{formatAmount(schedule.summary.totalPendingAmount)} HEIR</span>
        </div>
      </div>

      {view === 'calendar' && (
        <div style={styles.calendarSection}>
          <div style={styles.monthNav}>
            <button onClick={() => navigateMonth(-1)} style={styles.navButton}>
              <ChevronLeft size={20} />
            </button>
            <span style={styles.monthLabel}>
              {MONTHS[currentMonth]} {currentYear}
            </span>
            <button onClick={() => navigateMonth(1)} style={styles.navButton}>
              <ChevronRight size={20} />
            </button>
          </div>

          <div style={styles.dayHeaders}>
            {DAYS.map(day => (
              <div key={day} style={styles.dayHeader}>{day}</div>
            ))}
          </div>

          <div style={styles.calendarGrid}>
            {calendarDays.map((day, idx) => {
              if (day === null) return <div key={`empty-${idx}`} style={styles.emptyDay} />;

              const events = getDateEvents(day);
              const hasEvents = events.length > 0;
              const isSelected = selectedDate &&
                selectedDate.getDate() === day &&
                selectedDate.getMonth() === currentMonth &&
                selectedDate.getFullYear() === currentYear;

              return (
                <div
                  key={day}
                  onClick={() => setSelectedDate(new Date(currentYear, currentMonth, day))}
                  style={{
                    ...styles.calendarDay,
                    ...(isToday(day) ? styles.todayDay : {}),
                    ...(isSelected ? styles.selectedDay : {}),
                    cursor: hasEvents ? 'pointer' : 'default',
                  }}
                >
                  <span style={styles.dayNumber}>{day}</span>
                  {hasEvents && (
                    <div style={styles.eventDots}>
                      {events.slice(0, 3).map((ev, i) => (
                        <div
                          key={i}
                          style={{
                            ...styles.eventDot,
                            background: STATUS_COLORS[ev.status] || '#666',
                          }}
                        />
                      ))}
                      {events.length > 3 && (
                        <span style={styles.moreEvents}>+{events.length - 3}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {selectedDate && selectedDateDistributions.length > 0 && (
            <div style={styles.selectedDatePanel}>
              <h4 style={styles.panelTitle}>
                {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </h4>
              {selectedDateDistributions.map((dist, idx) => (
                <div key={idx} style={styles.eventCard}>
                  <div style={styles.eventHeader}>
                    <div style={{ ...styles.statusDot, background: STATUS_COLORS[dist.status] }} />
                    <span style={styles.eventBeneficiary}>
                      <User size={14} style={{ marginRight: '0.25rem' }} />
                      {dist.beneficiary.name}
                    </span>
                    <span style={styles.eventAmount}>{formatAmount(dist.amount)} {dist.asset}</span>
                  </div>
                  <div style={styles.eventDetails}>
                    <span style={styles.eventStatus}>{dist.status.toUpperCase()}</span>
                    {dist.conditionsMet !== undefined && (
                      <span style={{ color: dist.conditionsMet ? '#14F195' : '#FFD700', fontSize: '0.8rem' }}>
                        {dist.conditionsMet ? (
                          <><CheckCircle size={12} /> Conditions met</>
                        ) : (
                          <><Lock size={12} /> Conditions pending</>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'list' && (
        <div style={styles.listSection}>
          {schedule.upcoming.length > 0 && (
            <>
              <h4 style={styles.listSectionTitle}>Upcoming Distributions</h4>
              {schedule.upcoming.map((item, idx) => (
                <div key={idx} style={styles.listItem}>
                  <div style={styles.listItemLeft}>
                    <Clock size={16} style={{ color: '#FFD700' }} />
                    <div>
                      <div style={styles.listItemName}>{item.beneficiary.name}</div>
                      <div style={styles.listItemDate}>
                        {new Date(item.unlockTime * 1000).toLocaleDateString('en-US', {
                          month: 'short', day: 'numeric', year: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>
                  <div style={styles.listItemAmount}>{formatAmount(item.amount)} HEIR</div>
                </div>
              ))}
            </>
          )}

          <h4 style={styles.listSectionTitle}>All Distributions</h4>
          {schedule.distributions.length === 0 ? (
            <p style={styles.noData}>No distributions scheduled</p>
          ) : (
            schedule.distributions.map((dist, idx) => (
              <div key={idx} style={styles.listItem}>
                <div style={styles.listItemLeft}>
                  <div style={{ ...styles.statusDot, background: STATUS_COLORS[dist.status] }} />
                  <div>
                    <div style={styles.listItemName}>{dist.beneficiary.name}</div>
                    <div style={styles.listItemDate}>
                      {dist.status === 'executed'
                        ? `Executed ${new Date(dist.executedAt * 1000).toLocaleDateString()}`
                        : `Created ${new Date(dist.createdAt * 1000).toLocaleDateString()}`}
                    </div>
                  </div>
                </div>
                <div style={styles.listItemRight}>
                  <div style={styles.listItemAmount}>{formatAmount(dist.amount)} {dist.asset}</div>
                  <span style={{ ...styles.listItemStatus, color: STATUS_COLORS[dist.status] }}>
                    {dist.status}
                  </span>
                </div>
              </div>
            ))
          )}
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
    padding: '1.25rem 1.5rem',
    borderBottom: '1px solid var(--color-border)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  title: { margin: 0, color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600 },
  viewToggle: { display: 'flex', background: 'var(--color-border)', borderRadius: '8px', padding: '3px' },
  viewBtn: {
    padding: '0.35rem 1rem',
    background: 'transparent',
    border: 'none',
    borderRadius: '6px',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem',
    cursor: 'pointer',
    fontWeight: 500,
  },
  viewBtnActive: { background: 'var(--color-surface)', color: 'var(--color-text)' },
  summaryBar: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '1px',
    background: 'var(--color-border)',
    borderBottom: '1px solid var(--color-border)',
  },
  summaryItem: { padding: '1rem', background: 'var(--color-surface)', textAlign: 'center' },
  summaryLabel: { display: 'block', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' },
  summaryValue: { color: 'var(--color-text)', fontSize: '1.2rem', fontWeight: 700 },
  calendarSection: { padding: '1.5rem' },
  monthNav: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.25rem',
  },
  navButton: {
    background: 'none',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.5rem',
    cursor: 'pointer',
    color: 'var(--color-text)',
    display: 'flex',
    alignItems: 'center',
  },
  monthLabel: { color: 'var(--color-text)', fontWeight: 600, fontSize: '1.1rem' },
  dayHeaders: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '4px',
    marginBottom: '8px',
  },
  dayHeader: {
    textAlign: 'center',
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem',
    fontWeight: 600,
    padding: '0.5rem',
    textTransform: 'uppercase',
  },
  calendarGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '4px',
  },
  emptyDay: { minHeight: '60px' },
  calendarDay: {
    minHeight: '60px',
    padding: '0.5rem',
    borderRadius: '8px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
    transition: 'all 0.15s',
  },
  todayDay: {
    background: 'rgba(153, 69, 255, 0.1)',
    border: '1px solid rgba(153, 69, 255, 0.3)',
  },
  selectedDay: {
    background: 'rgba(153, 69, 255, 0.2)',
    border: '1px solid rgba(153, 69, 255, 0.5)',
  },
  dayNumber: { color: 'var(--color-text)', fontSize: '0.85rem', fontWeight: 500 },
  eventDots: { display: 'flex', gap: '3px', alignItems: 'center' },
  eventDot: { width: '6px', height: '6px', borderRadius: '50%' },
  moreEvents: { color: 'var(--color-text-muted)', fontSize: '0.6rem' },
  selectedDatePanel: {
    marginTop: '1.5rem',
    padding: '1.25rem',
    background: 'rgba(153, 69, 255, 0.05)',
    borderRadius: '12px',
    border: '1px solid rgba(153, 69, 255, 0.15)',
  },
  panelTitle: { margin: '0 0 1rem', color: 'var(--color-text)', fontSize: '0.95rem', fontWeight: 600 },
  eventCard: {
    padding: '0.875rem 1rem',
    background: 'var(--color-surface)',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    marginBottom: '0.5rem',
  },
  eventHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '0.5rem',
  },
  statusDot: { width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0 },
  eventBeneficiary: {
    flex: 1,
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
  },
  eventAmount: { color: 'var(--color-text)', fontWeight: 600, fontSize: '0.95rem' },
  eventDetails: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: '1.75rem',
  },
  eventStatus: { color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.05em' },
  listSection: { padding: '1.5rem' },
  listSectionTitle: {
    margin: '0 0 1rem',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    fontWeight: 600,
  },
  listItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.25rem',
    borderBottom: '1px solid var(--color-border)',
  },
  listItemLeft: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  listItemName: { color: 'var(--color-text)', fontWeight: 500, fontSize: '0.9rem' },
  listItemDate: { color: 'var(--color-text-muted)', fontSize: '0.8rem' },
  listItemRight: { textAlign: 'right' },
  listItemAmount: { color: 'var(--color-text)', fontWeight: 600, fontSize: '0.95rem' },
  listItemStatus: { fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase' },
  noData: { color: 'var(--color-text-muted)', textAlign: 'center', padding: '2rem' },
};
