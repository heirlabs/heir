import React, { useEffect, useMemo, useState } from 'react';
import { Shield, Brain, DollarSign, Clock, Target, AlertCircle, ChevronRight } from 'lucide-react';
import { FounderService } from '../../services/founder';

const TrustStrategy = ({ formData, updateFormData }) => {
  const [selectedStrategies, setSelectedStrategies] = useState([]);

  const strategies = useMemo(() => {
    if (!formData) return [];
    return FounderService.recommendTrustStrategies(formData);
  }, [formData]);

  useEffect(() => {
    if (!strategies.length) return;
    updateFormData({ recommendedTrusts: strategies });
  }, [strategies, updateFormData]);

  const toggleStrategy = (strategyType) => {
    setSelectedStrategies(prev => {
      const updated = prev.includes(strategyType)
        ? prev.filter(s => s !== strategyType)
        : [...prev, strategyType];
      updateFormData({ selectedStrategies: updated });
      return updated;
    });
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'CRITICAL': return '#ff6b6b';
      case 'HIGH': return '#ffa500';
      case 'MEDIUM': return '#cfb53b';
      default: return 'var(--color-text-muted)';
    }
  };

  const formatCurrency = (value) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    return `$${(value / 1000).toFixed(0)}K`;
  };

  return (
    <div>
      <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Brain size={24} color="#cfb53b" />
        Recommended Trust Strategies
      </h3>

      {/* Total Savings Summary */}
      {strategies.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(76, 175, 80, 0.1), rgba(76, 175, 80, 0.05))',
          border: '1px solid rgba(76, 175, 80, 0.3)',
          borderRadius: '16px',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2rem' }}>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Total Potential Savings</p>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0.25rem 0', color: '#4caf50' }}>
                {formatCurrency(strategies.reduce((sum, s) => sum + s.estimatedSavings, 0))}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Implementation Cost</p>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0.25rem 0' }}>
                {formatCurrency(strategies.reduce((sum, s) => sum + s.cost, 0))}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Return on Investment</p>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0.25rem 0', color: '#cfb53b' }}>
                {Math.round(strategies.reduce((sum, s) => sum + s.estimatedSavings, 0) / 
                  strategies.reduce((sum, s) => sum + s.cost, 1))}x
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Strategy Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {strategies.map((strategy, index) => (
          <div
            key={index}
            style={{
              background: selectedStrategies.includes(strategy.type) 
                ? 'rgba(207, 181, 59, 0.05)'
                : 'var(--color-surface)',
              border: selectedStrategies.includes(strategy.type)
                ? '2px solid rgba(207, 181, 59, 0.3)'
                : '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '1.5rem',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onClick={() => toggleStrategy(strategy.type)}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '8px',
                  background: 'rgba(207, 181, 59, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Shield size={20} color="#cfb53b" />
                </div>
                <div>
                  <h4 style={{ margin: 0 }}>{strategy.name}</h4>
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                    <span style={{
                      fontSize: '0.75rem',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '12px',
                      background: getPriorityColor(strategy.priority) + '20',
                      color: getPriorityColor(strategy.priority),
                      fontWeight: 'bold'
                    }}>
                      {strategy.priority}
                    </span>
                    <span style={{ fontSize: '0.85rem', opacity: 0.6, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Clock size={14} /> {strategy.timing}
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '0.8rem', opacity: 0.6, margin: 0 }}>Est. Savings</p>
                <p style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: '0.25rem 0', color: '#4caf50' }}>
                  {formatCurrency(strategy.estimatedSavings)}
                </p>
                <p style={{ fontSize: '0.75rem', opacity: 0.5, margin: 0 }}>
                  Cost: {formatCurrency(strategy.cost)}
                </p>
              </div>
            </div>

            {/* Description */}
            <p style={{ margin: '1rem 0', fontSize: '0.9rem', opacity: 0.8, lineHeight: '1.6' }}>
              {strategy.description}
            </p>

            {/* Benefits */}
            {strategy.benefits && strategy.benefits.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <p style={{ fontSize: '0.85rem', opacity: 0.6, marginBottom: '0.5rem' }}>Key Benefits:</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  {strategy.benefits.slice(0, 4).map((benefit, i) => (
                    <div key={i} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '0.85rem'
                    }}>
                      <ChevronRight size={14} color="#cfb53b" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Urgency Alert */}
            {strategy.urgency && (
              <div style={{
                marginTop: '1rem',
                padding: '0.75rem',
                background: 'rgba(255, 107, 107, 0.05)',
                border: '1px solid rgba(255, 107, 107, 0.2)',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <AlertCircle size={16} color="#ff6b6b" />
                <span style={{ fontSize: '0.85rem' }}>{strategy.urgency}</span>
              </div>
            )}

            {/* Selection Indicator */}
            <div style={{
              marginTop: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span style={{ fontSize: '0.85rem', opacity: 0.6 }}>
                Complexity: {strategy.complexity}
              </span>
              <div style={{
                padding: '0.5rem 1rem',
                borderRadius: '20px',
                background: selectedStrategies.includes(strategy.type)
                  ? 'rgba(207, 181, 59, 0.2)'
                  : 'var(--color-surface)',
                border: '1px solid ' + (selectedStrategies.includes(strategy.type)
                  ? 'rgba(207, 181, 59, 0.3)'
                  : 'var(--color-border)'),
                fontSize: '0.85rem',
                fontWeight: 'bold'
              }}>
                {selectedStrategies.includes(strategy.type) ? '✓ Selected' : 'Click to Select'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Family Information for Trust Planning */}
      <div style={{
        marginTop: '2rem',
        background: 'var(--color-surface)',
        borderRadius: '12px',
        border: '1px solid var(--color-border)',
        padding: '1.5rem'
      }}>
        <h4 style={{ marginTop: 0, marginBottom: '1rem' }}>Family & Beneficiary Information</h4>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
              Marital Status
            </label>
            <select
              value={formData.maritalStatus || ''}
              onChange={(e) => updateFormData({ maritalStatus: e.target.value })}
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                color: 'var(--color-text)',
                fontSize: '0.95rem'
              }}
            >
              <option value="">Select...</option>
              <option value="single">Single</option>
              <option value="married">Married</option>
              <option value="divorced">Divorced</option>
              <option value="widowed">Widowed</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
              Number of Children
            </label>
            <input
              type="number"
              value={formData.numberOfChildren || 0}
              onChange={(e) => updateFormData({ 
                numberOfChildren: parseInt(e.target.value),
                hasChildren: parseInt(e.target.value) > 0
              })}
              min="0"
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                color: 'var(--color-text)',
                fontSize: '0.95rem'
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrustStrategy;