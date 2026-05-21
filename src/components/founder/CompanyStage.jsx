import React from 'react';
import { Building, Calendar, Users, FileText, TrendingUp, Info } from 'lucide-react';

const CompanyStage = ({ formData, updateFormData }) => {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '2rem'
    }}>
      {/* Left Column - Company Details */}
      <div>
        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Building size={20} color="#cfb53b" />
          Company Information
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Company Name */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
              Company Name
            </label>
            <input
              type="text"
              value={formData.companyName || ''}
              onChange={(e) => updateFormData({ companyName: e.target.value })}
              placeholder="Enter company name"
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

          {/* Company Stage */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
              Current Stage
            </label>
            <select
              value={formData.companyStage || ''}
              onChange={(e) => updateFormData({ companyStage: e.target.value })}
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
              <option value="">Select stage...</option>
              <option value="pre-seed">Pre-Seed</option>
              <option value="seed">Seed</option>
              <option value="series-a">Series A</option>
              <option value="series-b">Series B</option>
              <option value="growth">Growth (Series C+)</option>
              <option value="pre-exit">Pre-Exit</option>
            </select>
          </div>

          {/* Incorporation Date */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
              Incorporation Date
            </label>
            <input
              type="date"
              value={formData.incorporationDate || ''}
              onChange={(e) => updateFormData({ incorporationDate: e.target.value })}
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

          {/* Corporation Type */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
              Entity Type
            </label>
            <select
              value={formData.corporationType || 'c-corp'}
              onChange={(e) => updateFormData({ corporationType: e.target.value })}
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
              <option value="c-corp">C Corporation</option>
              <option value="s-corp">S Corporation</option>
              <option value="llc">LLC</option>
            </select>
          </div>
        </div>
      </div>

      {/* Right Column - Founder Details */}
      <div>
        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Users size={20} color="#cfb53b" />
          Founder Information
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Equity Percentage */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
              Equity Ownership %
            </label>
            <input
              type="number"
              value={formData.equityPercentage || ''}
              onChange={(e) => updateFormData({ equityPercentage: parseFloat(e.target.value) })}
              placeholder="e.g., 25"
              min="0"
              max="100"
              step="0.1"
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

          {/* Vesting Schedule */}
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <input
                type="checkbox"
                checked={formData.vestingSchedule?.hasVesting || false}
                onChange={(e) => updateFormData({
                  vestingSchedule: {
                    ...formData.vestingSchedule,
                    hasVesting: e.target.checked
                  }
                })}
                style={{ width: '16px', height: '16px' }}
              />
              <span style={{ fontSize: '0.9rem', opacity: 0.8 }}>Subject to Vesting</span>
            </label>
            
            {formData.vestingSchedule?.hasVesting && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.8rem', opacity: 0.6 }}>
                    Cliff (months)
                  </label>
                  <input
                    type="number"
                    value={formData.vestingSchedule?.cliffMonths || 12}
                    onChange={(e) => updateFormData({
                      vestingSchedule: {
                        ...formData.vestingSchedule,
                        cliffMonths: parseInt(e.target.value)
                      }
                    })}
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '6px',
                      color: 'var(--color-text)',
                      fontSize: '0.9rem'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.8rem', opacity: 0.6 }}>
                    Total (months)
                  </label>
                  <input
                    type="number"
                    value={formData.vestingSchedule?.totalMonths || 48}
                    onChange={(e) => updateFormData({
                      vestingSchedule: {
                        ...formData.vestingSchedule,
                        totalMonths: parseInt(e.target.value)
                      }
                    })}
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '6px',
                      color: 'var(--color-text)',
                      fontSize: '0.9rem'
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Stock Grant Date */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
              Stock Grant Date
            </label>
            <input
              type="date"
              value={formData.stockGrantDate || ''}
              onChange={(e) => updateFormData({ stockGrantDate: e.target.value })}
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

          {/* 83(b) Election */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
              83(b) Election Filed?
            </label>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="radio"
                  name="83b"
                  checked={formData.has83bElection === true}
                  onChange={() => updateFormData({ has83bElection: true })}
                />
                <span>Yes</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="radio"
                  name="83b"
                  checked={formData.has83bElection === false}
                  onChange={() => updateFormData({ has83bElection: false })}
                />
                <span>No</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="radio"
                  name="83b"
                  checked={formData.has83bElection === null}
                  onChange={() => updateFormData({ has83bElection: null })}
                />
                <span>Not Sure</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div style={{
        gridColumn: '1 / -1',
        background: 'rgba(207, 181, 59, 0.05)',
        border: '1px solid rgba(207, 181, 59, 0.2)',
        borderRadius: '12px',
        padding: '1rem',
        marginTop: '1rem'
      }}>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Info size={20} color="#cfb53b" style={{ flexShrink: 0, marginTop: '0.25rem' }} />
          <div>
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.6' }}>
              <strong>Why this matters:</strong> Your company stage and equity structure determine which estate planning strategies are available. 
              Early-stage companies offer the best opportunities for tax-efficient wealth transfer through trusts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyStage;