import React, { useState } from 'react';
import {
  Zap, Shield, Target, Package, Hammer, Crown,
  Users, Trophy, ChevronRight, Check, AlertCircle
} from 'lucide-react';
import { API } from '../../config';

const PowerupSelector = ({ token, squad, subscription, onUpdate }) => {
  const [selected, setSelected] = useState(
    subscription?.activePowerups?.map(p => p.type) || []
  );
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const powerups = [
    {
      id: 'squad_accelerator',
      name: 'Squad Accelerator',
      icon: <Zap size={24} />,
      color: '#f59e0b',
      description: 'Supercharge your squad\'s point earning',
      features: [
        '2X Points Multiplier on all activities',
        'Streak Insurance - never lose streaks',
        'Priority access to special events'
      ],
      stats: {
        multiplier: '2X',
        protection: '100%',
        access: 'VIP'
      }
    },
    {
      id: 'squad_arsenal',
      name: 'Squad Arsenal',
      icon: <Package size={24} />,
      color: '#8b5cf6',
      description: 'Build your ultimate item collection',
      features: [
        '3 Daily item drops',
        'Item crafting system',
        '+50 inventory slots'
      ],
      stats: {
        dailyDrops: 3,
        craftingTier: 'Max',
        storage: '+50'
      }
    },
    {
      id: 'elite_status',
      name: 'Elite Status',
      icon: <Crown size={24} />,
      color: '#ffd700',
      description: 'Exclusive perks for elite squads',
      features: [
        '+10 member slots',
        'Custom animated badge',
        'Exclusive weekly challenges (500+ pts)'
      ],
      stats: {
        slots: '+10',
        badge: 'Custom',
        challenges: '500+'
      }
    }
  ];

  const handleToggle = (powerupId) => {
    if (!subscription?.isActive) return;
    
    if (selected.includes(powerupId)) {
      setSelected(selected.filter(id => id !== powerupId));
    } else {
      if (selected.length >= 3) {
        alert('Maximum 3 powerups can be active at once');
        return;
      }
      setSelected([...selected, powerupId]);
    }
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      alert('Select at least 1 powerup');
      return;
    }
    
    setSaving(true);
    
    try {
      const res = await fetch(`${API.URL}/api/squad/${squad.id}/subscription/powerups`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ powerups: selected })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setShowConfirm(true);
        setTimeout(() => setShowConfirm(false), 3000);
        if (onUpdate) onUpdate();
      } else {
        alert(data.error || 'Failed to update powerups');
      }
    } catch (error) {
      console.error('Error updating powerups:', error);
      alert('Failed to update powerups');
    } finally {
      setSaving(false);
    }
  };

  if (!subscription?.isActive) {
    return (
      <div style={styles.container}>
        <div style={styles.lockedCard}>
          <AlertCircle size={24} color="#fbbf24" />
          <h3 style={styles.lockedTitle}>Premium Required</h3>
          <p style={styles.lockedText}>
            Upgrade to Squad Premium to activate powerups
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Select Your Powerups</h3>
        <p style={styles.subtitle}>
          Choose up to 3 powerups to activate • {selected.length}/3 selected
        </p>
      </div>
      
      <div style={styles.powerupsGrid}>
        {powerups.map(powerup => {
          const isSelected = selected.includes(powerup.id);
          const isActive = subscription?.activePowerups?.some(p => p.type === powerup.id);
          
          return (
            <div
              key={powerup.id}
              style={{
                ...styles.powerupCard,
                ...(isSelected ? styles.powerupCardSelected : {}),
                borderColor: isSelected ? powerup.color : 'var(--color-border)'
              }}
              onClick={() => handleToggle(powerup.id)}
            >
              {isSelected && (
                <div style={styles.selectedBadge}>
                  <Check size={14} />
                </div>
              )}
              
              <div style={{
                ...styles.powerupIcon,
                background: `${powerup.color}20`,
                color: powerup.color
              }}>
                {powerup.icon}
              </div>
              
              <h4 style={styles.powerupName}>{powerup.name}</h4>
              <p style={styles.powerupDesc}>{powerup.description}</p>
              
              <div style={styles.features}>
                {powerup.features.map((feature, i) => (
                  <div key={i} style={styles.feature}>
                    <Check size={12} color={powerup.color} />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
              
              <div style={styles.stats}>
                {Object.entries(powerup.stats).map(([key, value]) => (
                  <div key={key} style={styles.stat}>
                    <span style={styles.statValue}>{value}</span>
                    <span style={styles.statLabel}>
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                  </div>
                ))}
              </div>
              
              {isActive && !isSelected && (
                <div style={styles.activeTag}>Currently Active</div>
              )}
            </div>
          );
        })}
      </div>
      
      {selected.length > 0 && (
        <div style={styles.actions}>
          <button
            onClick={handleSave}
            disabled={saving}
            style={styles.saveBtn}
          >
            {saving ? 'Saving...' : 'Activate Powerups'}
            <ChevronRight size={16} />
          </button>
          
          {showConfirm && (
            <div style={styles.confirmMessage}>
              <Check size={16} color="#22c55e" />
              Powerups activated successfully!
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    marginBottom: '1.5rem'
  },
  header: {
    marginBottom: '1rem'
  },
  title: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 600,
    color: 'var(--color-text)'
  },
  subtitle: {
    margin: '0.25rem 0 0',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem'
  },
  powerupsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '1rem'
  },
  powerupCard: {
    position: 'relative',
    padding: '1.25rem',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  powerupCardSelected: {
    background: 'var(--color-surface)',
    borderWidth: '2px'
  },
  selectedBadge: {
    position: 'absolute',
    top: '0.75rem',
    right: '0.75rem',
    width: '24px',
    height: '24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#22c55e',
    borderRadius: '50%',
    color: '#fff'
  },
  powerupIcon: {
    width: '48px',
    height: '48px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '12px',
    marginBottom: '0.75rem'
  },
  powerupName: {
    margin: '0 0 0.5rem',
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--color-text)'
  },
  powerupDesc: {
    margin: '0 0 1rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem'
  },
  features: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
    marginBottom: '1rem'
  },
  feature: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.8rem',
    color: 'var(--color-text)'
  },
  stats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.5rem',
    paddingTop: '0.75rem',
    borderTop: '1px solid var(--color-border)'
  },
  stat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center'
  },
  statValue: {
    fontSize: '0.95rem',
    fontWeight: 700,
    color: '#cfb53b'
  },
  statLabel: {
    fontSize: '0.6rem',
    color: 'var(--color-text-subtle)',
    textTransform: 'uppercase'
  },
  activeTag: {
    position: 'absolute',
    top: '0.75rem',
    left: '0.75rem',
    padding: '0.25rem 0.5rem',
    background: 'rgba(34, 197, 94, 0.2)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: '4px',
    color: '#22c55e',
    fontSize: '0.65rem',
    fontWeight: 600,
    textTransform: 'uppercase'
  },
  actions: {
    marginTop: '1.5rem'
  },
  saveBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.875rem',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
    border: 'none',
    borderRadius: '8px',
    color: '#000',
    fontSize: '0.95rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  confirmMessage: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    marginTop: '1rem',
    padding: '0.75rem',
    background: 'rgba(34, 197, 94, 0.1)',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    borderRadius: '8px',
    color: '#22c55e',
    fontSize: '0.85rem'
  },
  lockedCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '2rem',
    background: 'var(--color-surface)',
    borderRadius: '12px',
    textAlign: 'center'
  },
  lockedTitle: {
    margin: '0.75rem 0 0.5rem',
    color: 'var(--color-text)',
    fontSize: '1rem'
  },
  lockedText: {
    margin: 0,
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem'
  }
};

export default PowerupSelector;