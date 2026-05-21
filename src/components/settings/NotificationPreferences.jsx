import React, { useState, useEffect } from 'react';
import { Bell, Mail, Phone, MessageCircle, Clock, Activity, Save, CheckCircle, AlertTriangle, X } from 'lucide-react';
import { API } from '../../config';

export default function NotificationPreferences({ contractAddress, network, onClose, onSave }) {
  const [preferences, setPreferences] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Form state
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [emailAddress, setEmailAddress] = useState('');
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [reminderSchedule, setReminderSchedule] = useState([30, 14, 7, 3, 1]);
  const [beneficiaryAlerts, setBeneficiaryAlerts] = useState(true);
  const [balanceAlerts, setBalanceAlerts] = useState(true);

  // Fetch preferences on mount
  useEffect(() => {
    fetchPreferences();
  }, [contractAddress]);

  const fetchPreferences = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API.NOTIFICATIONS_PREFERENCES}/${contractAddress}`, {
        credentials: 'include'
      });

      if (response.status === 401) {
        // Auth expired - redirect to login
        setError('Session expired. Please log in again.');
        onClose?.();
        window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname);
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to fetch preferences');
      }

      const data = await response.json();
      setPreferences(data);

      // Populate form
      setEmailEnabled(data.channels?.email?.enabled ?? true);
      setEmailAddress(data.channels?.email?.address ?? '');
      setSmsEnabled(data.channels?.sms?.enabled ?? false);
      setPhoneNumber(data.channels?.sms?.phone ?? '');
      setTelegramEnabled(data.channels?.telegram?.enabled ?? false);
      setRemindersEnabled(data.checkInReminders?.enabled ?? true);
      setReminderSchedule(data.checkInReminders?.schedule ?? [30, 14, 7, 3, 1]);
      setBeneficiaryAlerts(data.activityAlerts?.beneficiaryActivity ?? true);
      setBalanceAlerts(data.activityAlerts?.balanceChanges ?? true);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`${API.NOTIFICATIONS_PREFERENCES}/${contractAddress}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          network,
          channels: {
            email: {
              enabled: emailEnabled,
              address: emailAddress
            },
            sms: {
              enabled: smsEnabled,
              phone: phoneNumber
            },
            telegram: {
              enabled: telegramEnabled
            }
          },
          checkInReminders: {
            enabled: remindersEnabled,
            schedule: reminderSchedule
          },
          activityAlerts: {
            beneficiaryActivity: beneficiaryAlerts,
            balanceChanges: balanceAlerts,
            claimInitiated: true
          }
        })
      });

      if (response.status === 401) {
        setError('Session expired. Please log in again.');
        onClose?.();
        window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname);
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to save preferences');
      }

      setSuccess('Preferences saved successfully');
      onSave?.();

      // Clear success after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleReminderDay = (day) => {
    if (reminderSchedule.includes(day)) {
      setReminderSchedule(reminderSchedule.filter(d => d !== day));
    } else {
      setReminderSchedule([...reminderSchedule, day].sort((a, b) => b - a));
    }
  };

  if (isLoading) {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.8)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200
      }}>
        <div style={{
          background: 'var(--color-bg)',
          borderRadius: '16px',
          padding: '2rem',
          textAlign: 'center',
          color: 'var(--color-text)'
        }}>
          <div style={{ animation: 'spin 1s linear infinite' }}>
            <Bell size={32} />
          </div>
          <p style={{ marginTop: '1rem' }}>Loading preferences...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.8)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 200
    }} onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div style={{
        width: '90%',
        maxWidth: '600px',
        maxHeight: '90vh',
        overflowY: 'auto',
        background: 'var(--color-bg)',
        borderRadius: '16px',
        border: '1px solid var(--color-border)',
        padding: '2rem',
        color: 'var(--color-text)'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              background: 'rgba(207, 181, 59, 0.2)',
              padding: '0.75rem',
              borderRadius: '12px',
              color: '#cfb53b'
            }}>
              <Bell size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Notification Settings</h2>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Contract: {contractAddress.slice(0, 8)}...{contractAddress.slice(-6)}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '0.5rem'
            }}
          >
            <X size={24} />
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <AlertTriangle size={20} color="#ef4444" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div style={{
            background: 'rgba(34, 197, 94, 0.1)',
            border: '1px solid rgba(34, 197, 94, 0.3)',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <CheckCircle size={20} color="#22c55e" />
            <span>{success}</span>
          </div>
        )}

        {/* Check-In Reminders Section */}
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Clock size={20} color="#cfb53b" />
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Check-In Reminders</h3>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={remindersEnabled}
                onChange={(e) => setRemindersEnabled(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: '#cfb53b' }}
              />
              <span style={{ fontSize: '0.9rem' }}>Enabled</span>
            </label>
          </div>

          <p style={{ fontSize: '0.9rem', opacity: 0.7, marginBottom: '1rem' }}>
            Receive reminders before your Dead Man's Switch timer expires. Select when you want to be notified:
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {[30, 14, 7, 3, 1].map(day => (
              <button
                key={day}
                onClick={() => remindersEnabled && toggleReminderDay(day)}
                disabled={!remindersEnabled}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '20px',
                  border: reminderSchedule.includes(day) ? '2px solid #cfb53b' : '1px solid var(--color-border)',
                  background: reminderSchedule.includes(day) ? 'rgba(207, 181, 59, 0.2)' : 'transparent',
                  color: reminderSchedule.includes(day) ? '#cfb53b' : 'var(--color-text-muted)',
                  cursor: remindersEnabled ? 'pointer' : 'not-allowed',
                  opacity: remindersEnabled ? 1 : 0.5,
                  fontSize: '0.9rem'
                }}
              >
                {day} day{day !== 1 ? 's' : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Notification Channels Section */}
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '1.5rem'
        }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Activity size={20} color="#cfb53b" />
            Notification Channels
          </h3>

          {/* Email */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={emailEnabled}
                  onChange={(e) => setEmailEnabled(e.target.checked)}
                  style={{ width: '18px', height: '18px', accentColor: '#cfb53b' }}
                />
                <Mail size={18} />
                <span>Email</span>
              </label>
            </div>
            {emailEnabled && (
              <input
                type="email"
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                placeholder="your@email.com"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-surface)',
                  color: 'var(--color-text)',
                  fontSize: '1rem'
                }}
              />
            )}
          </div>

          {/* SMS */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={smsEnabled}
                  onChange={(e) => setSmsEnabled(e.target.checked)}
                  style={{ width: '18px', height: '18px', accentColor: '#cfb53b' }}
                />
                <Phone size={18} />
                <span>SMS</span>
                <span style={{ fontSize: '0.75rem', opacity: 0.6, marginLeft: '0.25rem' }}>(Coming Soon)</span>
              </label>
            </div>
            {smsEnabled && (
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 555 000 0000"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-surface)',
                  color: 'var(--color-text)',
                  fontSize: '1rem'
                }}
              />
            )}
          </div>

          {/* Telegram */}
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={telegramEnabled}
                onChange={(e) => setTelegramEnabled(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: '#cfb53b' }}
              />
              <MessageCircle size={18} />
              <span>Telegram</span>
              <span style={{ fontSize: '0.75rem', opacity: 0.6, marginLeft: '0.25rem' }}>(Coming Soon)</span>
            </label>
          </div>
        </div>

        {/* Activity Alerts Section */}
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '1.5rem'
        }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Activity size={20} color="#cfb53b" />
            Activity Alerts
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={beneficiaryAlerts}
                onChange={(e) => setBeneficiaryAlerts(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: '#cfb53b' }}
              />
              <span>Beneficiary activity (claims, views)</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={balanceAlerts}
                onChange={(e) => setBalanceAlerts(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: '#cfb53b' }}
              />
              <span>Balance changes</span>
            </label>
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={isSaving}
          style={{
            width: '100%',
            padding: '1rem',
            borderRadius: '12px',
            border: 'none',
            background: isSaving ? 'rgba(207, 181, 59, 0.5)' : 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
            color: 'black',
            fontWeight: 'bold',
            fontSize: '1rem',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
        >
          {isSaving ? (
            <>Saving...</>
          ) : (
            <>
              <Save size={18} />
              Save Preferences
            </>
          )}
        </button>
      </div>
    </div>
  );
}
