import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Clock, Users, QrCode, Navigation, ChevronRight, Trophy, Sparkles } from 'lucide-react';
import { API } from '../config';

const EventsCalendar = ({ token }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(null);
  const [showQRScanner, setShowQRScanner] = useState(null);
  const [qrInput, setQrInput] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchEvents();
  }, [token]);

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${API.URL}/api/rewards/events`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
      }
    } catch (err) {
      console.error('Failed to fetch events:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (eventId, method, qrCode = null, location = null) => {
    setCheckingIn(eventId);
    setError('');
    setSuccess('');

    try {
      const body = { method };
      if (qrCode) body.qrCode = qrCode;
      if (location) body.location = location;

      const res = await fetch(`${API.URL}/api/rewards/events/${eventId}/checkin`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(`Checked in! +${data.pointsAwarded} points${data.squadBonus ? ` (+${data.squadBonus} squad bonus)` : ''}`);
        setShowQRScanner(null);
        setQrInput('');
        fetchEvents();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Check-in failed');
      }
    } catch (err) {
      setError('Check-in failed. Please try again.');
    } finally {
      setCheckingIn(null);
    }
  };

  const handleGPSCheckIn = async (eventId) => {
    if (!navigator.geolocation) {
      setError('GPS not available on this device');
      return;
    }

    setCheckingIn(eventId);
    setError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        handleCheckIn(eventId, 'gps', null, {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      (err) => {
        setError('Could not get your location. Please enable GPS.');
        setCheckingIn(null);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleQRSubmit = (eventId) => {
    if (!qrInput.trim()) {
      setError('Please enter the QR code');
      return;
    }
    handleCheckIn(eventId, 'qr', qrInput.trim());
  };

  const getEventTypeInfo = (type) => {
    const types = {
      meetup: { emoji: '🤝', label: 'Meetup', color: '#22c55e' },
      workshop: { emoji: '🎓', label: 'Workshop', color: '#3b82f6' },
      conference: { emoji: '🎤', label: 'Conference', color: '#8b5cf6' },
      hackathon: { emoji: '💻', label: 'Hackathon', color: '#f59e0b' },
      launch: { emoji: '🚀', label: 'Launch Party', color: '#ec4899' }
    };
    return types[type] || { emoji: '📅', label: type, color: '#cfb53b' };
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const isEventActive = (event) => {
    const now = new Date();
    const start = new Date(new Date(event.date).getTime() - 30 * 60 * 1000);
    const end = new Date(event.endDate);
    return now >= start && now <= end && event.status !== 'cancelled';
  };

  const isUpcoming = (event) => {
    return new Date(event.date) > new Date();
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingPulse}></div>
      </div>
    );
  }

  const upcomingEvents = events.filter(e => isUpcoming(e) || isEventActive(e));
  const pastEvents = events.filter(e => !isUpcoming(e) && !isEventActive(e));

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <Calendar size={18} color="#cfb53b" />
        <span style={styles.headerTitle}>Events</span>
        {upcomingEvents.length > 0 && (
          <span style={styles.badge}>{upcomingEvents.length} upcoming</span>
        )}
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div style={styles.successBanner}>
          <Trophy size={14} />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div style={styles.errorBanner}>
          <span>{error}</span>
          <button onClick={() => setError('')} style={styles.dismissBtn}>×</button>
        </div>
      )}

      {/* Upcoming Events */}
      {upcomingEvents.length === 0 ? (
        <div style={styles.emptyState}>
          <Calendar size={28} style={{ opacity: 0.4 }} />
          <p>No upcoming events</p>
          <span style={styles.emptySubtext}>Check back soon for meetups and workshops!</span>
        </div>
      ) : (
        <div style={styles.eventsList}>
          {upcomingEvents.map(event => {
            const typeInfo = getEventTypeInfo(event.type);
            const active = isEventActive(event);
            const checkedIn = event.userCheckedIn;

            return (
              <div key={event._id} style={{
                ...styles.eventCard,
                ...(active && styles.activeEventCard)
              }}>
                {/* Event Header */}
                <div style={styles.eventHeader}>
                  <span style={styles.eventEmoji}>{typeInfo.emoji}</span>
                  <div style={styles.eventMeta}>
                    <span style={{ ...styles.eventType, color: typeInfo.color }}>
                      {typeInfo.label}
                    </span>
                    <span style={styles.eventPoints}>+{event.points} pts</span>
                  </div>
                </div>

                {/* Event Title */}
                <h3 style={styles.eventTitle}>{event.name}</h3>

                {/* Event Details */}
                <div style={styles.eventDetails}>
                  <div style={styles.detailRow}>
                    <Clock size={14} />
                    <span>{formatDate(event.date)} • {formatTime(event.date)}</span>
                  </div>
                  <div style={styles.detailRow}>
                    <MapPin size={14} />
                    <span>{event.location?.name || 'TBA'}</span>
                  </div>
                  {event.attendees && (
                    <div style={styles.detailRow}>
                      <Users size={14} />
                      <span>
                        {event.attendees.length} attending
                        {event.maxAttendees > 0 && ` / ${event.maxAttendees} max`}
                      </span>
                    </div>
                  )}
                </div>

                {/* Squad Bonus Indicator */}
                {event.squadBonus?.enabled && (
                  <div style={styles.squadBonusTag}>
                    <Sparkles size={12} />
                    <span>+{event.squadBonus.bonusPercent}% squad bonus (need {event.squadBonus.minMembers}+ members)</span>
                  </div>
                )}

                {/* Check-In Section */}
                {active && !checkedIn && (
                  <div style={styles.checkInSection}>
                    {showQRScanner === event._id ? (
                      <div style={styles.qrInputContainer}>
                        <input
                          type="text"
                          value={qrInput}
                          onChange={(e) => setQrInput(e.target.value.toUpperCase())}
                          placeholder="Enter QR code..."
                          style={styles.qrInput}
                        />
                        <div style={styles.qrButtons}>
                          <button
                            onClick={() => { setShowQRScanner(null); setQrInput(''); }}
                            style={styles.cancelBtn}
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleQRSubmit(event._id)}
                            disabled={checkingIn === event._id}
                            style={styles.submitBtn}
                          >
                            {checkingIn === event._id ? 'Checking...' : 'Submit'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={styles.checkInButtons}>
                        <button
                          onClick={() => setShowQRScanner(event._id)}
                          disabled={checkingIn === event._id}
                          style={styles.qrBtn}
                        >
                          <QrCode size={16} />
                          <span>QR Code</span>
                        </button>
                        {event.location?.coordinates?.lat && (
                          <button
                            onClick={() => handleGPSCheckIn(event._id)}
                            disabled={checkingIn === event._id}
                            style={styles.gpsBtn}
                          >
                            <Navigation size={16} />
                            <span>{checkingIn === event._id ? 'Locating...' : 'GPS'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Already Checked In */}
                {checkedIn && (
                  <div style={styles.checkedInBadge}>
                    <Trophy size={14} />
                    <span>Checked in!</span>
                  </div>
                )}

                {/* Upcoming Indicator */}
                {!active && !checkedIn && (
                  <div style={styles.upcomingBadge}>
                    <Clock size={14} />
                    <span>Check-in opens {formatDate(event.date)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Past Events Summary */}
      {pastEvents.length > 0 && (
        <div style={styles.pastSection}>
          <span style={styles.pastLabel}>
            {pastEvents.filter(e => e.userCheckedIn).length} / {pastEvents.length} past events attended
          </span>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
};

const styles = {
  container: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1rem'
  },
  loadingPulse: {
    height: '150px',
    borderRadius: '8px',
    background: 'var(--color-surface-strong)',
    animation: 'pulse 1.5s infinite'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  headerTitle: {
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--color-text)'
  },
  badge: {
    marginLeft: 'auto',
    padding: '0.2rem 0.5rem',
    borderRadius: '10px',
    background: 'rgba(207,181,59,0.2)',
    color: '#cfb53b',
    fontSize: '0.7rem',
    fontWeight: 600
  },
  successBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: '8px',
    color: '#22c55e',
    fontSize: '0.85rem',
    marginBottom: '1rem'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.75rem',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    color: '#ef4444',
    fontSize: '0.85rem',
    marginBottom: '1rem'
  },
  dismissBtn: {
    background: 'none',
    border: 'none',
    color: '#ef4444',
    fontSize: '1.2rem',
    cursor: 'pointer',
    padding: '0 0.25rem'
  },
  emptyState: {
    textAlign: 'center',
    padding: '2rem 1rem',
    color: 'var(--color-text-muted)'
  },
  emptySubtext: {
    fontSize: '0.8rem',
    opacity: 0.7
  },
  eventsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  eventCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    padding: '1rem'
  },
  activeEventCard: {
    borderColor: 'rgba(207,181,59,0.4)',
    background: 'linear-gradient(135deg, rgba(207,181,59,0.1) 0%, rgba(0,0,0,0.3) 100%)'
  },
  eventHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.5rem'
  },
  eventEmoji: {
    fontSize: '1.25rem'
  },
  eventMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flex: 1
  },
  eventType: {
    fontSize: '0.75rem',
    fontWeight: 600,
    textTransform: 'uppercase'
  },
  eventPoints: {
    marginLeft: 'auto',
    padding: '0.15rem 0.4rem',
    borderRadius: '6px',
    background: 'rgba(207,181,59,0.2)',
    color: '#cfb53b',
    fontSize: '0.7rem',
    fontWeight: 600
  },
  eventTitle: {
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--color-text)',
    margin: '0 0 0.75rem 0'
  },
  eventDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem'
  },
  detailRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)'
  },
  squadBonusTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.35rem 0.6rem',
    marginTop: '0.75rem',
    borderRadius: '6px',
    background: 'rgba(139, 92, 246, 0.15)',
    border: '1px solid rgba(139, 92, 246, 0.3)',
    color: '#a78bfa',
    fontSize: '0.7rem',
    fontWeight: 500
  },
  checkInSection: {
    marginTop: '1rem',
    paddingTop: '1rem',
    borderTop: '1px solid var(--color-border)'
  },
  checkInButtons: {
    display: 'flex',
    gap: '0.5rem'
  },
  qrBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    padding: '0.6rem',
    background: 'rgba(207,181,59,0.2)',
    border: '1px solid rgba(207,181,59,0.4)',
    borderRadius: '8px',
    color: '#cfb53b',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  gpsBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    padding: '0.6rem',
    background: 'rgba(34, 197, 94, 0.2)',
    border: '1px solid rgba(34, 197, 94, 0.4)',
    borderRadius: '8px',
    color: '#22c55e',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  qrInputContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  qrInput: {
    width: '100%',
    padding: '0.6rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border-strong)',
    borderRadius: '6px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    letterSpacing: '2px',
    textAlign: 'center'
  },
  qrButtons: {
    display: 'flex',
    gap: '0.5rem'
  },
  cancelBtn: {
    flex: 1,
    padding: '0.5rem',
    background: 'var(--color-surface-strong)',
    border: '1px solid var(--color-border-strong)',
    borderRadius: '6px',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  submitBtn: {
    flex: 1,
    padding: '0.5rem',
    background: '#cfb53b',
    border: 'none',
    borderRadius: '6px',
    color: '#000',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  checkedInBadge: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    marginTop: '1rem',
    padding: '0.5rem',
    background: 'rgba(34, 197, 94, 0.15)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: '8px',
    color: '#22c55e',
    fontSize: '0.85rem',
    fontWeight: 500
  },
  upcomingBadge: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    marginTop: '1rem',
    padding: '0.5rem',
    background: 'var(--color-surface)',
    borderRadius: '8px',
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem'
  },
  pastSection: {
    marginTop: '1rem',
    paddingTop: '0.75rem',
    borderTop: '1px solid var(--color-border)',
    textAlign: 'center'
  },
  pastLabel: {
    fontSize: '0.75rem',
    color: 'var(--color-text-subtle)'
  }
};

export default EventsCalendar;
