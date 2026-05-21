import React, { useEffect, useMemo } from 'react';
import { Shield, CheckCircle, XCircle, AlertCircle, Calendar, DollarSign, Info } from 'lucide-react';
import { FounderService } from '../../services/founder';

const QSBSChecker = ({ formData, updateFormData }) => {
  const qsbsAnalysis = useMemo(() => {
    if (!formData) return null;
    return FounderService.checkQSBSEligibility(formData);
  }, [
    formData,
  ]);

  useEffect(() => {
    if (!qsbsAnalysis) return;
    updateFormData({ 
      qsbsEligible: qsbsAnalysis.isEligible,
      qsbsAnalysis: qsbsAnalysis 
    });
  }, [qsbsAnalysis, updateFormData]);

  return (
    <div>
      {/* QSBS Eligibility Status */}
      <div style={{
        background: qsbsAnalysis?.isEligible 
          ? 'rgba(76, 175, 80, 0.05)' 
          : 'rgba(255, 107, 107, 0.05)',
        border: qsbsAnalysis?.isEligible
          ? '1px solid rgba(76, 175, 80, 0.3)'
          : '1px solid rgba(255, 107, 107, 0.3)',
        borderRadius: '16px',
        padding: '2rem',
        marginBottom: '2rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          {qsbsAnalysis?.isEligible ? (
            <CheckCircle size={32} color="#4caf50" />
          ) : (
            <XCircle size={32} color="#ff6b6b" />
          )}
          <div>
            <h3 style={{ margin: 0 }}>
              QSBS Status: {qsbsAnalysis?.isEligible ? 'Eligible' : 'Not Eligible'}
            </h3>
            {qsbsAnalysis?.isEligible && qsbsAnalysis.benefits && (
              <p style={{ margin: '0.5rem 0 0 0', fontSize: '1.2rem', color: '#4caf50', fontWeight: 'bold' }}>
                Potential Tax Savings: ${(qsbsAnalysis.benefits.potentialSavings / 1000000).toFixed(1)}M
              </p>
            )}
          </div>
        </div>

        {/* Eligibility Reasons */}
        {qsbsAnalysis?.reasons && qsbsAnalysis.reasons.length > 0 && (
          <div style={{ marginTop: '1.5rem' }}>
            <h4 style={{ marginBottom: '0.75rem' }}>Issues to Address:</h4>
            {qsbsAnalysis.reasons.map((reason, index) => (
              <div key={index} style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                marginBottom: '0.5rem'
              }}>
                <AlertCircle size={16} color="#ff6b6b" style={{ marginTop: '0.25rem', flexShrink: 0 }} />
                <p style={{ margin: 0, fontSize: '0.9rem' }}>{reason}</p>
              </div>
            ))}
          </div>
        )}

        {/* Requirements */}
        {qsbsAnalysis?.requirements && qsbsAnalysis.requirements.length > 0 && (
          <div style={{ marginTop: '1.5rem' }}>
            <h4 style={{ marginBottom: '0.75rem' }}>Requirements:</h4>
            {qsbsAnalysis.requirements.map((req, index) => (
              <div key={index} style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                marginBottom: '0.5rem'
              }}>
                <Calendar size={16} color="#cfb53b" style={{ marginTop: '0.25rem', flexShrink: 0 }} />
                <p style={{ margin: 0, fontSize: '0.9rem' }}>{req}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* QSBS Benefits Breakdown */}
      {qsbsAnalysis?.isEligible && (
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          <h3 style={{ marginTop: 0, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DollarSign size={20} color="#cfb53b" />
            QSBS Tax Benefits
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Capital Gains Exclusion</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0.25rem 0', color: '#4caf50' }}>
                ${(qsbsAnalysis.benefits.exemptionAmount / 1000000).toFixed(1)}M
              </p>
              <p style={{ fontSize: '0.8rem', opacity: 0.5, margin: '0.25rem 0' }}>
                Up to $15M per person (2025 limit)
              </p>
            </div>
            <div>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Tax Rate Savings</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: '0.25rem 0', color: '#cfb53b' }}>
                23.8%
              </p>
              <p style={{ fontSize: '0.8rem', opacity: 0.5, margin: '0.25rem 0' }}>
                Federal capital gains + NIIT
              </p>
            </div>
          </div>

          {qsbsAnalysis.recommendations && qsbsAnalysis.recommendations.length > 0 && (
            <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)' }}>
              <h4 style={{ marginBottom: '0.75rem' }}>Optimization Strategies:</h4>
              {qsbsAnalysis.recommendations.map((rec, index) => (
                <div key={index} style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                  marginBottom: '0.5rem'
                }}>
                  <Shield size={16} color="#4caf50" style={{ marginTop: '0.25rem', flexShrink: 0 }} />
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>{rec}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Holding Period Timeline */}
      {qsbsAnalysis?.timeline && qsbsAnalysis.timeline.holdingPeriodMet && (
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          <h3 style={{ marginTop: 0, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={20} color="#cfb53b" />
            Holding Period Timeline
          </h3>
          <div style={{
            background: 'rgba(207, 181, 59, 0.1)',
            borderRadius: '8px',
            padding: '1rem',
            position: 'relative'
          }}>
            <div style={{
              position: 'absolute',
              left: '1rem',
              right: '1rem',
              height: '4px',
              background: 'rgba(207, 181, 59, 0.2)',
              top: '50%',
              transform: 'translateY(-50%)'
            }}>
              <div style={{
                position: 'absolute',
                left: 0,
                width: `${Math.max(0, 100 - (qsbsAnalysis.timeline.daysRemaining / (365 * 5)) * 100)}%`,
                height: '100%',
                background: '#cfb53b'
              }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: '#cfb53b',
                  margin: '0 auto 0.5rem'
                }} />
                <p style={{ margin: 0, fontSize: '0.8rem', opacity: 0.6 }}>Grant Date</p>
                <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 'bold' }}>
                  {formData.stockGrantDate && new Date(formData.stockGrantDate).toLocaleDateString()}
                </p>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: qsbsAnalysis.timeline.daysRemaining <= 0 ? '#4caf50' : 'rgba(207, 181, 59, 0.3)',
                  margin: '0 auto 0.5rem',
                  border: '2px solid #cfb53b'
                }} />
                <p style={{ margin: 0, fontSize: '0.8rem', opacity: 0.6 }}>QSBS Eligible</p>
                <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 'bold' }}>
                  {qsbsAnalysis.timeline.holdingPeriodMet.toLocaleDateString()}
                </p>
                {qsbsAnalysis.timeline.daysRemaining > 0 && (
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: '#cfb53b' }}>
                    {qsbsAnalysis.timeline.daysRemaining} days remaining
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 83(b) Election Alert */}
      {qsbsAnalysis?.timeline && qsbsAnalysis.timeline.election83bDeadline && (
        <div style={{
          background: 'rgba(255, 107, 107, 0.1)',
          border: '1px solid rgba(255, 107, 107, 0.3)',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <AlertCircle size={24} color="#ff6b6b" style={{ flexShrink: 0 }} />
            <div>
              <h4 style={{ margin: 0, color: '#ff6b6b' }}>⚠️ Urgent: 83(b) Election Deadline</h4>
              <p style={{ margin: '0.5rem 0', fontSize: '0.9rem' }}>
                You must file your 83(b) election by{' '}
                <strong>{qsbsAnalysis.timeline.election83bDeadline.toLocaleDateString()}</strong>
                {' '}to optimize your QSBS benefits.
              </p>
              <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.8 }}>
                Missing this deadline could cost you millions in unnecessary taxes.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Info Box */}
      <div style={{
        background: 'rgba(207, 181, 59, 0.05)',
        border: '1px solid rgba(207, 181, 59, 0.2)',
        borderRadius: '12px',
        padding: '1rem'
      }}>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Info size={20} color="#cfb53b" style={{ flexShrink: 0, marginTop: '0.25rem' }} />
          <div>
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.6' }}>
              <strong>What is QSBS?</strong> Qualified Small Business Stock (Section 1202) allows you to exclude 
              up to $15 million in capital gains from federal taxes if you hold qualifying stock for at least 5 years. 
              This can save you millions in taxes when you exit.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QSBSChecker;