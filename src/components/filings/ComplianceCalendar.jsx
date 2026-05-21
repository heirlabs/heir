import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, ChevronLeft, ChevronRight, Clock, AlertTriangle,
  Bell, Check, FileText, Building2, RefreshCw, Filter,
  MapPin, DollarSign, ExternalLink, Plus
} from 'lucide-react';

/**
 * Compliance Calendar Component
 * 
 * Tracks and displays:
 * - Annual report due dates
 * - Franchise tax deadlines
 * - Registered agent renewals
 * - Publication requirements
 * - Corporate compliance deadlines
 */

// Sample compliance events (in production, these would come from API)
const SAMPLE_EVENTS = [
  {
    id: '1',
    type: 'annual_report',
    entityName: 'Acme Holdings LLC',
    state: 'DE',
    dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days
    fee: 300,
    status: 'upcoming',
    description: 'Delaware Annual Report'
  },
  {
    id: '2',
    type: 'franchise_tax',
    entityName: 'Tech Ventures Corp',
    state: 'TX',
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
    fee: 0,
    status: 'upcoming',
    description: 'Texas Franchise Tax Report'
  },
  {
    id: '3',
    type: 'registered_agent',
    entityName: 'Global Trade LLC',
    state: 'NV',
    dueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
    fee: 150,
    status: 'upcoming',
    description: 'Registered Agent Renewal'
  }
];

// Event type configuration
const EVENT_TYPES = {
  annual_report: {
    label: 'Annual Report',
    icon: FileText,
    color: '#3b82f6',
    bgColor: 'rgba(59, 130, 246, 0.1)'
  },
  franchise_tax: {
    label: 'Franchise Tax',
    icon: DollarSign,
    color: '#f59e0b',
    bgColor: 'rgba(245, 158, 11, 0.1)'
  },
  registered_agent: {
    label: 'Registered Agent',
    icon: Building2,
    color: '#8b5cf6',
    bgColor: 'rgba(139, 92, 246, 0.1)'
  },
  publication: {
    label: 'Publication',
    icon: FileText,
    color: '#22c55e',
    bgColor: 'rgba(34, 197, 94, 0.1)'
  },
  confirmation_statement: {
    label: 'Confirmation Statement',
    icon: Check,
    color: '#ec4899',
    bgColor: 'rgba(236, 72, 153, 0.1)'
  }
};

// Days of week
const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Months
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function ComplianceCalendar({ events = [], onEventClick, onAddReminder }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar', 'list'
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [filter, setFilter] = useState('all');

  // Use sample events if none provided
  const allEvents = events.length > 0 ? events : SAMPLE_EVENTS;

  // Filter events
  const filteredEvents = useMemo(() => {
    if (filter === 'all') return allEvents;
    return allEvents.filter(e => e.type === filter);
  }, [allEvents, filter]);

  // Get calendar grid data
  const calendarData = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const startPadding = firstDay.getDay();
    const daysInMonth = lastDay.getDate();
    
    const days = [];
    
    // Previous month padding
    const prevMonth = new Date(year, month, 0);
    for (let i = startPadding - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonth.getDate() - i),
        isCurrentMonth: false
      });
    }
    
    // Current month
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const dayEvents = filteredEvents.filter(e => {
        const eventDate = new Date(e.dueDate);
        return eventDate.toDateString() === date.toDateString();
      });
      days.push({
        date,
        isCurrentMonth: true,
        events: dayEvents
      });
    }
    
    // Next month padding
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false
      });
    }
    
    return days;
  }, [currentDate, filteredEvents]);

  // Get upcoming events
  const upcomingEvents = useMemo(() => {
    const now = new Date();
    return filteredEvents
      .filter(e => new Date(e.dueDate) >= now)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);
  }, [filteredEvents]);

  // Get overdue events
  const overdueEvents = useMemo(() => {
    const now = new Date();
    return filteredEvents.filter(e => 
      new Date(e.dueDate) < now && e.status !== 'completed'
    );
  }, [filteredEvents]);

  // Navigate months
  const navigateMonth = (direction) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
  };

  // Format date
  const formatDate = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diff = Math.ceil((d - now) / (1000 * 60 * 60 * 24));
    
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    if (diff < 0) return `${Math.abs(diff)} days overdue`;
    if (diff <= 7) return `${diff} days`;
    if (diff <= 30) return `${Math.ceil(diff / 7)} weeks`;
    return d.toLocaleDateString();
  };

  // Get urgency level
  const getUrgency = (dueDate) => {
    const d = new Date(dueDate);
    const now = new Date();
    const diff = Math.ceil((d - now) / (1000 * 60 * 60 * 24));
    
    if (diff < 0) return 'overdue';
    if (diff <= 7) return 'urgent';
    if (diff <= 30) return 'warning';
    return 'normal';
  };

  const urgencyColors = {
    overdue: '#ef4444',
    urgent: '#f59e0b',
    warning: '#3b82f6',
    normal: 'var(--color-text-muted)'
  };

  const styles = {
    container: {
      background: 'var(--color-surface)',
      borderRadius: '20px',
      border: '1px solid var(--color-border)',
      overflow: 'hidden'
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '1.25rem 1.5rem',
      borderBottom: '1px solid var(--color-border)'
    },
    title: {
      fontSize: '1.1rem',
      fontWeight: '600',
      color: 'var(--color-text)',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    controls: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    navButton: {
      background: 'var(--color-surface)',
      border: 'none',
      borderRadius: '8px',
      padding: '0.5rem',
      cursor: 'pointer',
      color: 'var(--color-text-muted)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'all 0.2s ease'
    },
    viewToggle: {
      display: 'flex',
      background: 'var(--color-surface)',
      borderRadius: '8px',
      padding: '2px'
    },
    viewButton: {
      padding: '0.375rem 0.75rem',
      borderRadius: '6px',
      border: 'none',
      background: 'transparent',
      color: 'var(--color-text-muted)',
      fontSize: '0.8rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease'
    },
    viewButtonActive: {
      background: 'rgba(207, 181, 59, 0.2)',
      color: '#cfb53b'
    },
    filterBar: {
      display: 'flex',
      gap: '0.5rem',
      padding: '0.75rem 1.5rem',
      borderBottom: '1px solid var(--color-border)',
      overflowX: 'auto'
    },
    filterChip: {
      padding: '0.375rem 0.75rem',
      borderRadius: '100px',
      border: '1px solid var(--color-border)',
      background: 'transparent',
      color: 'var(--color-text-muted)',
      fontSize: '0.8rem',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      transition: 'all 0.2s ease'
    },
    filterChipActive: {
      background: 'rgba(207, 181, 59, 0.1)',
      borderColor: '#cfb53b',
      color: '#cfb53b'
    },
    alertBanner: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      padding: '0.875rem 1.5rem',
      background: 'rgba(239, 68, 68, 0.1)',
      borderBottom: '1px solid rgba(239, 68, 68, 0.2)'
    },
    calendarGrid: {
      padding: '1rem 1.5rem'
    },
    weekHeader: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7, 1fr)',
      gap: '0.5rem',
      marginBottom: '0.75rem'
    },
    weekDay: {
      textAlign: 'center',
      fontSize: '0.75rem',
      fontWeight: '500',
      color: 'var(--color-text-subtle)',
      padding: '0.5rem'
    },
    daysGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7, 1fr)',
      gap: '0.5rem'
    },
    dayCell: {
      aspectRatio: '1',
      borderRadius: '8px',
      padding: '0.375rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      position: 'relative',
      overflow: 'hidden'
    },
    dayNumber: {
      fontSize: '0.85rem',
      fontWeight: '500'
    },
    eventDot: {
      width: '6px',
      height: '6px',
      borderRadius: '50%',
      margin: '1px'
    },
    eventList: {
      padding: '1rem 1.5rem'
    },
    eventCard: {
      background: 'var(--color-surface)',
      borderRadius: '12px',
      padding: '1rem',
      marginBottom: '0.75rem',
      display: 'flex',
      gap: '1rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      border: '1px solid var(--color-border)'
    },
    eventIcon: {
      width: '44px',
      height: '44px',
      borderRadius: '10px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    },
    eventInfo: {
      flex: 1,
      minWidth: 0
    },
    eventTitle: {
      fontWeight: '500',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      marginBottom: '0.25rem'
    },
    eventMeta: {
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      fontSize: '0.8rem',
      color: 'var(--color-text-muted)'
    },
    eventDue: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.25rem'
    },
    actionButton: {
      background: 'rgba(207, 181, 59, 0.1)',
      border: '1px solid rgba(207, 181, 59, 0.3)',
      borderRadius: '8px',
      padding: '0.5rem 0.75rem',
      color: '#cfb53b',
      fontSize: '0.8rem',
      fontWeight: '500',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '0.375rem',
      transition: 'all 0.2s ease'
    },
    emptyState: {
      textAlign: 'center',
      padding: '2rem',
      color: 'var(--color-text-muted)'
    }
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.title}>
          <Calendar size={20} color="#cfb53b" />
          Compliance Calendar
        </div>
        <div style={styles.controls}>
          <button
            style={styles.navButton}
            onClick={() => navigateMonth(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <span style={{ color: 'var(--color-text)', fontWeight: '500', minWidth: '140px', textAlign: 'center' }}>
            {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
          </span>
          <button
            style={styles.navButton}
            onClick={() => navigateMonth(1)}
          >
            <ChevronRight size={18} />
          </button>
          
          <div style={styles.viewToggle}>
            <button
              style={{
                ...styles.viewButton,
                ...(viewMode === 'calendar' ? styles.viewButtonActive : {})
              }}
              onClick={() => setViewMode('calendar')}
            >
              Calendar
            </button>
            <button
              style={{
                ...styles.viewButton,
                ...(viewMode === 'list' ? styles.viewButtonActive : {})
              }}
              onClick={() => setViewMode('list')}
            >
              List
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={styles.filterBar}>
        <button
          style={{
            ...styles.filterChip,
            ...(filter === 'all' ? styles.filterChipActive : {})
          }}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        {Object.entries(EVENT_TYPES).map(([key, config]) => (
          <button
            key={key}
            style={{
              ...styles.filterChip,
              ...(filter === key ? styles.filterChipActive : {})
            }}
            onClick={() => setFilter(key)}
          >
            {config.label}
          </button>
        ))}
      </div>

      {/* Overdue Alert */}
      {overdueEvents.length > 0 && (
        <div style={styles.alertBanner}>
          <AlertTriangle size={20} color="#ef4444" />
          <span style={{ color: '#fca5a5', fontSize: '0.9rem' }}>
            {overdueEvents.length} overdue item{overdueEvents.length > 1 ? 's' : ''} require attention
          </span>
        </div>
      )}

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div style={styles.calendarGrid}>
          <div style={styles.weekHeader}>
            {DAYS_OF_WEEK.map(day => (
              <div key={day} style={styles.weekDay}>{day}</div>
            ))}
          </div>
          <div style={styles.daysGrid}>
            {calendarData.map((day, idx) => {
              const isToday = day.date.toDateString() === new Date().toDateString();
              const hasEvents = day.events?.length > 0;
              
              return (
                <motion.div
                  key={idx}
                  style={{
                    ...styles.dayCell,
                    background: isToday 
                      ? 'rgba(207, 181, 59, 0.1)' 
                      : hasEvents 
                        ? 'var(--color-surface)'
                        : 'transparent',
                    border: isToday ? '1px solid rgba(207, 181, 59, 0.3)' : 'none',
                    opacity: day.isCurrentMonth ? 1 : 0.3
                  }}
                  whileHover={{ background: 'var(--color-surface)' }}
                  onClick={() => hasEvents && setSelectedEvent(day.events[0])}
                >
                  <div style={{
                    ...styles.dayNumber,
                    color: isToday ? '#cfb53b' : 'var(--color-text)'
                  }}>
                    {day.date.getDate()}
                  </div>
                  {hasEvents && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: '4px' }}>
                      {day.events.slice(0, 3).map((event, i) => {
                        const config = EVENT_TYPES[event.type] || EVENT_TYPES.annual_report;
                        return (
                          <div
                            key={i}
                            style={{
                              ...styles.eventDot,
                              background: config.color
                            }}
                          />
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div style={styles.eventList}>
          {filteredEvents.length === 0 ? (
            <div style={styles.emptyState}>
              <Calendar size={40} color="var(--color-text-subtle)" style={{ marginBottom: '1rem' }} />
              <p>No compliance events found</p>
            </div>
          ) : (
            <AnimatePresence>
              {filteredEvents.map((event) => {
                const config = EVENT_TYPES[event.type] || EVENT_TYPES.annual_report;
                const Icon = config.icon;
                const urgency = getUrgency(event.dueDate);
                
                return (
                  <motion.div
                    key={event.id}
                    style={styles.eventCard}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ borderColor: 'rgba(207, 181, 59, 0.3)' }}
                    onClick={() => onEventClick?.(event)}
                  >
                    <div style={{ ...styles.eventIcon, background: config.bgColor }}>
                      <Icon size={22} color={config.color} />
                    </div>
                    <div style={styles.eventInfo}>
                      <div style={styles.eventTitle}>{event.entityName}</div>
                      <div style={styles.eventMeta}>
                        <span style={styles.eventDue}>
                          <Clock size={14} color={urgencyColors[urgency]} />
                          <span style={{ color: urgencyColors[urgency] }}>
                            {formatDate(event.dueDate)}
                          </span>
                        </span>
                        <span>
                          <MapPin size={14} style={{ marginRight: '4px', opacity: 0.5 }} />
                          {event.state}
                        </span>
                        {event.fee > 0 && (
                          <span>
                            <DollarSign size={14} style={{ marginRight: '2px', opacity: 0.5 }} />
                            ${event.fee}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)', marginTop: '0.25rem' }}>
                        {event.description}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <button
                        style={styles.actionButton}
                        onClick={(e) => { e.stopPropagation(); /* File action */ }}
                      >
                        <FileText size={14} />
                        File Now
                      </button>
                      <button
                        style={{ ...styles.actionButton, background: 'transparent', borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
                        onClick={(e) => { e.stopPropagation(); onAddReminder?.(event); }}
                      >
                        <Bell size={14} />
                        Remind
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      )}

      {/* Upcoming Events Summary */}
      {viewMode === 'calendar' && upcomingEvents.length > 0 && (
        <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.75rem' }}>
            Upcoming Deadlines
          </div>
          {upcomingEvents.slice(0, 3).map((event) => {
            const config = EVENT_TYPES[event.type] || EVENT_TYPES.annual_report;
            const urgency = getUrgency(event.dueDate);
            
            return (
              <div
                key={event.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.5rem 0',
                  cursor: 'pointer'
                }}
                onClick={() => onEventClick?.(event)}
              >
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: config.color
                }} />
                <span style={{ flex: 1, fontSize: '0.85rem', color: 'var(--color-text)' }}>
                  {event.entityName} - {event.description}
                </span>
                <span style={{ fontSize: '0.8rem', color: urgencyColors[urgency] }}>
                  {formatDate(event.dueDate)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ComplianceCalendar;
