import React, { useEffect, useMemo } from 'react';
import { Clock, AlertTriangle, Calendar, Target, Zap, Info, Shield, DollarSign } from 'lucide-react';
import { FounderService } from '../../services/founder';

const TimingWindows = ({ formData, updateFormData }) => {
  const timingWindows = useMemo(() => {
    if (!formData) return [];
    return FounderService.calculateTimingWindows(formData);
  }, [formData]);

  useEffect(() => {
    if (!timingWindows.length) return;
    updateFormData({ timingWindows });
  }, [timingWindows, updateFormData]);

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'CRITICAL': return '#ff6b6b';
      case 'HIGH': return '#ffa500';
      case 'MEDIUM': return '#cfb53b';
      default: return 'var(--color-text-muted)';
    }
  };

  const getWindowIcon = (type) => {
    switch (type) {
      case '83B_ELECTION': return <AlertTriangle size={20} />;
      case 'PRE_FUNDING': return <Target size={20} />;
      case 'QSBS_HOLDING': return <Clock size={20} />;
      case 'DOWN_ROUND': return <Zap size={20} />;
      default: return <Calendar size={20} />;
    }
  };

  return (
    <div>
      <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Clock size={24} color="#cfb53b" />
        Critical Timing Windows
      </h3>

      {timingWindows.length === 0 ? (
        <div style={{
          background: 'rgba(76, 175, 80, 0.05)',
          border: '1px solid rgba(76, 175, 80, 0.2)',
          borderRadius: '12px',
          padding: '2rem',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>
            ✓ No urgent deadlines detected
          </p>
          <p style={{ fontSize: '0.9rem', opacity: 0.6 }}>
            You have flexibility in timing your estate planning strategies.
          </p>
        </div>
      ) : (
        <>
          {/* Timeline View */}
          <div style={{
            background: 'var(--color-surface)',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
            padding: '2rem',
            marginBottom: '2rem',
            position: 'relative'
          }}>
            <div style={{
              position: 'absolute',
              left: '3rem',
              top: '4rem',
              bottom: '2rem',
              width: '2px',
              background: 'rgba(207, 181, 59, 0.2)'
            }} />
            
            {timingWindows.map((window, index) => (
              <div key={index} style={{
                display: 'flex',
                gap: '1.5rem',
                marginBottom: index === timingWindows.length - 1 ? 0 : '2rem',
                position: 'relative'
              }}>
                {/* Timeline Node */}
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: getUrgencyColor(window.urgency) + '20',
                  border: `2px solid ${getUrgencyColor(window.urgency)}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  position: 'relative',
                  zIndex: 1
                }}>
                  {getWindowIcon(window.type)}
                </div>

                {/* Window Details */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h4 style={{ margin: 0 }}>{window.action}</h4>
                      <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                        <span style={{
                          fontSize: '0.75rem',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '12px',
                          background: getUrgencyColor(window.urgency) + '20',
                          color: getUrgencyColor(window.urgency),
                          fontWeight: 'bold'
                        }}>
                          {window.urgency}
                        </span>
                        <span style={{ fontSize: '0.85rem', opacity: 0.6 }}>
                          {window.deadline.toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: 0, color: getUrgencyColor(window.urgency) }}>
                        {window.daysRemaining}
                      </p>
                      <p style={{ fontSize: '0.75rem', opacity: 0.5, margin: 0 }}>days left</p>
                    </div>
                  </div>
                  
                  <p style={{ margin: '0.75rem 0', fontSize: '0.9rem', opacity: 0.8 }}>
                    {window.consequence}
                  </p>

                  {window.cost > 0 && (
                    <p style={{ fontSize: '0.85rem', opacity: 0.6 }}>
                      Estimated cost: ${window.cost.toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Action Items */}
          <div style={{
            background: 'var(--color-surface)',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
            padding: '1.5rem'
          }}>
            <h4 style={{ marginTop: 0, marginBottom: '1rem' }}>Required Documents</h4>
            {timingWindows.map((window, index) => (
              window.documents && window.documents.length > 0 && (
                <div key={index} style={{ marginBottom: '1.5rem' }}>
                  <p style={{ fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                    For {window.action}:
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    {window.documents.map((doc, i) => (
                      <div key={i} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontSize: '0.85rem',
                        padding: '0.5rem',
                        background: 'var(--color-surface)',
                        borderRadius: '6px'
                      }}>
                        <div style={{
                          width: '6px',
                          height: '6px',
                          borderRadius: '50%',
                          background: '#cfb53b'
                        }} />
                        {doc}
                      </div>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        </>
      )}

      {/* Planning Priority Inputs */}
      <div style={{
        marginTop: '2rem',
        background: 'var(--color-surface)',
        borderRadius: '12px',
        border: '1px solid var(--color-border)',
        padding: '1.5rem'
      }}>
        <h4 style={{ marginTop: 0, marginBottom: '1rem' }}>Your Priorities</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[
            { key: 'taxOptimizationPriority', label: 'Tax Optimization', icon: <DollarSign size={16} /> },
            { key: 'controlRetentionPriority', label: 'Maintain Control', icon: <Target size={16} /> },
            { key: 'assetProtectionPriority', label: 'Asset Protection', icon: <Shield size={16} /> }
          ].map(priority => (
            <div key={priority.key} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.75rem',
              background: 'var(--color-surface)',
              borderRadius: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {priority.icon}
                <span>{priority.label}</span>
              </div>
              <select
                value={formData[priority.key] || 'medium'}
                onChange={(e) => updateFormData({ [priority.key]: e.target.value })}
                style={{
                  padding: '0.5rem 1rem',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '6px',
                  color: 'var(--color-text)',
                  fontSize: '0.9rem'
                }}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Info Box */}
      <div style={{
        marginTop: '2rem',
        background: 'rgba(207, 181, 59, 0.05)',
        border: '1px solid rgba(207, 181, 59, 0.2)',
        borderRadius: '12px',
        padding: '1rem'
      }}>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Info size={20} color="#cfb53b" style={{ flexShrink: 0, marginTop: '0.25rem' }} />
          <div>
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.6' }}>
              <strong>Time is Money:</strong> Each timing window represents an opportunity to save significant taxes. 
              Missing these deadlines can cost millions. We recommend starting with the most urgent items first.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimingWindows;