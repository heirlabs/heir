import React from 'react';
import { DollarSign, TrendingUp, Info } from 'lucide-react';

const ValuationAnalysis = ({ formData, updateFormData }) => {
  const formatCurrency = (value) => {
    if (!value) return '';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        {/* Current Valuation */}
        <div>
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DollarSign size={20} color="#cfb53b" />
            Current Valuation
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
                Company Valuation
              </label>
              <input
                type="number"
                value={formData.currentValuation || ''}
                onChange={(e) => updateFormData({ currentValuation: parseFloat(e.target.value) })}
                placeholder="Enter current valuation"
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
              {formData.currentValuation && (
                <p style={{ marginTop: '0.5rem', fontSize: '0.85rem', opacity: 0.6 }}>
                  {formatCurrency(formData.currentValuation)}
                </p>
              )}
            </div>

            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <input
                  type="checkbox"
                  checked={formData.has409A || false}
                  onChange={(e) => updateFormData({ has409A: e.target.checked })}
                />
                <span style={{ fontSize: '0.9rem', opacity: 0.8 }}>Have 409A Valuation</span>
              </label>
              {formData.has409A && (
                <input
                  type="number"
                  value={formData.last409AValue || ''}
                  onChange={(e) => updateFormData({ last409AValue: parseFloat(e.target.value) })}
                  placeholder="409A share price"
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
              )}
            </div>
          </div>
        </div>

        {/* Projected Exit */}
        <div>
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={20} color="#cfb53b" />
            Exit Projections
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
                Projected Exit Valuation
              </label>
              <input
                type="number"
                value={formData.projectedExitValuation || ''}
                onChange={(e) => updateFormData({ projectedExitValuation: parseFloat(e.target.value) })}
                placeholder="Expected exit value"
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
              {formData.projectedExitValuation && (
                <p style={{ marginTop: '0.5rem', fontSize: '0.85rem', opacity: 0.6 }}>
                  {formatCurrency(formData.projectedExitValuation)}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Growth Analysis */}
      {formData.currentValuation && formData.projectedExitValuation && (
        <div style={{
          marginTop: '2rem',
          background: 'rgba(76, 175, 80, 0.05)',
          border: '1px solid rgba(76, 175, 80, 0.2)',
          borderRadius: '12px',
          padding: '1.5rem'
        }}>
          <h4 style={{ marginTop: 0, marginBottom: '1rem' }}>Growth Analysis</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2rem' }}>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Growth Multiple</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0.25rem 0', color: '#4caf50' }}>
                {(formData.projectedExitValuation / formData.currentValuation).toFixed(1)}x
              </p>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Your Stake Value Today</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0.25rem 0' }}>
                {formatCurrency(formData.currentValuation * (formData.equityPercentage || 0) / 100)}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Your Stake at Exit</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0.25rem 0', color: '#cfb53b' }}>
                {formatCurrency(formData.projectedExitValuation * (formData.equityPercentage || 0) / 100)}
              </p>
            </div>
          </div>
        </div>
      )}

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
              <strong>Tax Planning Impact:</strong> The difference between your current and projected valuation represents 
              the appreciation that can be removed from your taxable estate through proper planning. 
              Acting now could save you up to 40% in estate taxes on this growth.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ValuationAnalysis;