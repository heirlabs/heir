/**
 * ActuarialAnalysis - Wizard Step Component
 * 
 * Optional step in the contract wizard that provides actuarial insights
 * for the testator and beneficiaries using the MORBID AI model.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Activity, 
  Heart, 
  AlertTriangle, 
  CheckCircle, 
  ChevronDown, 
  ChevronUp,
  Info,
  Users,
  Clock,
  Shield,
  Loader2,
  Sparkles,
  X
} from 'lucide-react';
import { API } from '../../config';
import LifeExpectancyCard from '../actuarial/LifeExpectancyCard';
import RiskAssessment from '../actuarial/RiskAssessment';

const ActuarialAnalysis = ({ formData, updateFormData, onNext, onBack }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [consentGiven, setConsentGiven] = useState(formData.actuarialConsent || false);
  const [showConsent, setShowConsent] = useState(!formData.actuarialConsent);
  const [consentText, setConsentText] = useState('');
  const [testatorProfile, setTestatorProfile] = useState(formData.testatorActuarialProfile || null);
  const [beneficiaryProfiles, setBeneficiaryProfiles] = useState(formData.beneficiaryActuarialProfiles || {});
  const [expandedBeneficiary, setExpandedBeneficiary] = useState(null);
  const [isSkipped, setIsSkipped] = useState(formData.actuarialSkipped || false);

  // Fetch consent text on mount
  useEffect(() => {
    fetchConsentText();
  }, []);

  // Dev bypass headers for testing
  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const fetchConsentText = async () => {
    try {
      const response = await fetch(`${API.URL}/api/actuarial/consent-text`, {
        credentials: 'include',
        headers: getHeaders()
      });
      const data = await response.json();
      setConsentText(data.text || '');
    } catch (err) {
      console.error('Error fetching consent text:', err);
    }
  };

  const handleConsent = () => {
    setConsentGiven(true);
    setShowConsent(false);
    updateFormData('actuarialConsent', true);
  };

  const handleSkip = () => {
    setIsSkipped(true);
    updateFormData('actuarialSkipped', true);
    onNext();
  };

  const calculateTestatorProfile = async () => {
    if (!formData.testatorInfo?.birthDate) {
      setError('Please provide your birth date in the Estate Interview step for actuarial analysis.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API.URL}/api/actuarial/quick-estimate`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          demographics: {
            birthDate: formData.testatorInfo.birthDate,
            gender: formData.testatorInfo.gender || 'other',
            country: formData.jurisdiction?.split('-')[0] || 'US',
            state: formData.jurisdiction?.split('-')[1],
            smokingStatus: formData.testatorInfo.smokingStatus,
            healthRating: formData.testatorInfo.healthRating,
            maritalStatus: formData.testatorInfo.maritalStatus
          }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to calculate estimate');
      }

      const data = await response.json();
      setTestatorProfile(data.estimate);
      updateFormData('testatorActuarialProfile', data.estimate);
    } catch (err) {
      console.error('Error calculating testator profile:', err);
      setError('Failed to calculate actuarial profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const calculateBeneficiaryProfile = async (beneficiary, index) => {
    if (!beneficiary.birthDate) {
      return; // Skip if no birth date
    }

    setLoading(true);

    try {
      const response = await fetch(`${API.URL}/api/actuarial/quick-estimate`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          demographics: {
            birthDate: beneficiary.birthDate,
            gender: beneficiary.gender || 'other',
            country: formData.jurisdiction?.split('-')[0] || 'US'
          }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to calculate estimate');
      }

      const data = await response.json();
      const newProfiles = {
        ...beneficiaryProfiles,
        [index]: data.estimate
      };
      setBeneficiaryProfiles(newProfiles);
      updateFormData('beneficiaryActuarialProfiles', newProfiles);
    } catch (err) {
      console.error('Error calculating beneficiary profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateAllProfiles = async () => {
    setLoading(true);
    setError(null);

    try {
      // Calculate testator profile
      await calculateTestatorProfile();

      // Calculate beneficiary profiles
      for (let i = 0; i < formData.beneficiaries?.length; i++) {
        const ben = formData.beneficiaries[i];
        if (ben.birthDate) {
          await calculateBeneficiaryProfile(ben, i);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  // Consent Modal
  const ConsentModal = () => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={styles.modalOverlay}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={styles.modal}
      >
        <div style={styles.modalHeader}>
          <Shield size={24} color="#6366f1" />
          <h3 style={styles.modalTitle}>Actuarial Analysis Consent</h3>
          <button onClick={() => setShowConsent(false)} style={styles.closeButton}>
            <X size={20} />
          </button>
        </div>
        
        <div style={styles.modalContent}>
          <div style={styles.consentTextContainer}>
            {consentText.split('\n\n').map((paragraph, i) => (
              <p key={i} style={styles.consentParagraph}>{paragraph}</p>
            ))}
          </div>
        </div>

        <div style={styles.modalFooter}>
          <button onClick={handleSkip} style={styles.skipButton}>
            Skip Actuarial Analysis
          </button>
          <button onClick={handleConsent} style={styles.acceptButton}>
            <CheckCircle size={18} />
            I Understand and Consent
          </button>
        </div>
      </motion.div>
    </motion.div>
  );

  if (isSkipped) {
    return (
      <div style={styles.container}>
        <div style={styles.skippedContainer}>
          <Info size={48} color="#9ca3af" />
          <h3 style={styles.skippedTitle}>Actuarial Analysis Skipped</h3>
          <p style={styles.skippedText}>
            You've chosen to skip the actuarial analysis. You can always access 
            this feature later from your dashboard.
          </p>
          <button 
            onClick={() => {
              setIsSkipped(false);
              updateFormData('actuarialSkipped', false);
            }}
            style={styles.enableButton}
          >
            Enable Actuarial Analysis
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <AnimatePresence>
        {showConsent && <ConsentModal />}
      </AnimatePresence>

      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerIcon}>
          <Activity size={32} color="#6366f1" />
        </div>
        <div>
          <h2 style={styles.title}>Actuarial Analysis</h2>
          <p style={styles.subtitle}>
            AI-powered life expectancy and risk assessment for estate planning
          </p>
        </div>
        <div style={styles.poweredBy}>
          <Sparkles size={16} color="#a78bfa" />
          <span>Powered by MORBID AI</span>
        </div>
      </div>

      {/* Main Content */}
      {!consentGiven ? (
        <div style={styles.consentRequired}>
          <Shield size={48} color="#6366f1" />
          <h3 style={styles.consentRequiredTitle}>Consent Required</h3>
          <p style={styles.consentRequiredText}>
            Actuarial analysis uses your demographic information to provide 
            life expectancy estimates and risk assessments for estate planning purposes.
          </p>
          <button onClick={() => setShowConsent(true)} style={styles.reviewConsentButton}>
            Review & Consent
          </button>
          <button onClick={handleSkip} style={styles.skipLink}>
            Skip this step
          </button>
        </div>
      ) : (
        <div style={styles.analysisContainer}>
          {/* Error Display */}
          {error && (
            <div style={styles.errorBanner}>
              <AlertTriangle size={20} />
              <span>{error}</span>
            </div>
          )}

          {/* Testator Section */}
          <div style={styles.section}>
            <div style={styles.sectionHeader}>
              <Heart size={20} color="#ec4899" />
              <h3 style={styles.sectionTitle}>Your Actuarial Profile</h3>
            </div>

            {testatorProfile ? (
              <LifeExpectancyCard 
                data={testatorProfile} 
                title="Estate Owner"
              />
            ) : (
              <div style={styles.emptyState}>
                {formData.testatorInfo?.birthDate ? (
                  <>
                    <p>Click below to generate your actuarial profile.</p>
                    <button 
                      onClick={calculateTestatorProfile}
                      disabled={loading}
                      style={styles.calculateButton}
                    >
                      {loading ? (
                        <>
                          <Loader2 size={18} className="spin" />
                          Calculating...
                        </>
                      ) : (
                        <>
                          <Activity size={18} />
                          Calculate My Profile
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <p style={styles.infoText}>
                    <Info size={16} />
                    Please provide your birth date in the Estate Interview step 
                    to enable actuarial analysis.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Beneficiaries Section */}
          {formData.beneficiaries?.length > 0 && (
            <div style={styles.section}>
              <div style={styles.sectionHeader}>
                <Users size={20} color="#10b981" />
                <h3 style={styles.sectionTitle}>Beneficiary Profiles</h3>
              </div>

              <div style={styles.beneficiaryList}>
                {formData.beneficiaries.map((ben, index) => (
                  <div key={index} style={styles.beneficiaryCard}>
                    <div 
                      style={styles.beneficiaryHeader}
                      onClick={() => setExpandedBeneficiary(
                        expandedBeneficiary === index ? null : index
                      )}
                    >
                      <div style={styles.beneficiaryInfo}>
                        <span style={styles.beneficiaryName}>
                          {ben.name || `Beneficiary ${index + 1}`}
                        </span>
                        {ben.relationship && (
                          <span style={styles.beneficiaryRelation}>
                            {ben.relationship}
                          </span>
                        )}
                      </div>
                      {beneficiaryProfiles[index] ? (
                        <span style={styles.lifeExpBadge}>
                          <Clock size={14} />
                          {beneficiaryProfiles[index].estimatedYears} years
                        </span>
                      ) : ben.birthDate ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            calculateBeneficiaryProfile(ben, index);
                          }}
                          disabled={loading}
                          style={styles.calcMiniButton}
                        >
                          Calculate
                        </button>
                      ) : (
                        <span style={styles.noBirthDate}>
                          No birth date
                        </span>
                      )}
                      {expandedBeneficiary === index ? (
                        <ChevronUp size={20} />
                      ) : (
                        <ChevronDown size={20} />
                      )}
                    </div>

                    <AnimatePresence>
                      {expandedBeneficiary === index && beneficiaryProfiles[index] && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          style={styles.beneficiaryExpanded}
                        >
                          <LifeExpectancyCard 
                            data={beneficiaryProfiles[index]}
                            compact
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>

              <button 
                onClick={calculateAllProfiles}
                disabled={loading}
                style={styles.calculateAllButton}
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="spin" />
                    Calculating All...
                  </>
                ) : (
                  <>
                    <Activity size={18} />
                    Calculate All Profiles
                  </>
                )}
              </button>
            </div>
          )}

          {/* Risk Overview */}
          {testatorProfile && (
            <div style={styles.section}>
              <div style={styles.sectionHeader}>
                <AlertTriangle size={20} color="#f59e0b" />
                <h3 style={styles.sectionTitle}>Estate Planning Insights</h3>
              </div>
              <RiskAssessment 
                lifeExpectancy={testatorProfile}
                beneficiaries={formData.beneficiaries}
                beneficiaryProfiles={beneficiaryProfiles}
              />
            </div>
          )}

          {/* Disclaimer */}
          <div style={styles.disclaimer}>
            <Info size={16} />
            <p>
              These estimates are based on population averages and statistical models. 
              Individual outcomes may vary significantly. This is not medical or financial advice.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: '24px',
    maxWidth: '800px',
    margin: '0 auto'
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '16px',
    marginBottom: '32px',
    position: 'relative'
  },
  headerIcon: {
    padding: '12px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#f9fafb',
    margin: '0 0 4px 0'
  },
  subtitle: {
    fontSize: '14px',
    color: '#9ca3af',
    margin: 0
  },
  poweredBy: {
    position: 'absolute',
    right: 0,
    top: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: '#a78bfa',
    background: 'rgba(167, 139, 250, 0.1)',
    padding: '6px 12px',
    borderRadius: '20px'
  },
  consentRequired: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px',
    textAlign: 'center',
    background: 'rgba(99, 102, 241, 0.05)',
    borderRadius: '16px',
    border: '1px dashed rgba(99, 102, 241, 0.3)'
  },
  consentRequiredTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#f9fafb',
    margin: '16px 0 8px'
  },
  consentRequiredText: {
    fontSize: '14px',
    color: '#9ca3af',
    maxWidth: '400px',
    marginBottom: '24px'
  },
  reviewConsentButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  skipLink: {
    background: 'none',
    border: 'none',
    color: '#6b7280',
    fontSize: '14px',
    marginTop: '12px',
    cursor: 'pointer',
    textDecoration: 'underline'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    background: '#1f2937',
    borderRadius: '16px',
    width: '90%',
    maxWidth: '600px',
    maxHeight: '80vh',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '20px 24px',
    borderBottom: '1px solid var(--color-border)'
  },
  modalTitle: {
    flex: 1,
    fontSize: '18px',
    fontWeight: '600',
    color: '#f9fafb',
    margin: 0
  },
  closeButton: {
    background: 'none',
    border: 'none',
    color: '#9ca3af',
    cursor: 'pointer',
    padding: '4px'
  },
  modalContent: {
    padding: '24px',
    overflowY: 'auto',
    flex: 1
  },
  consentTextContainer: {
    fontSize: '14px',
    lineHeight: '1.7',
    color: '#d1d5db'
  },
  consentParagraph: {
    marginBottom: '16px'
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    padding: '16px 24px',
    borderTop: '1px solid var(--color-border)'
  },
  skipButton: {
    padding: '10px 20px',
    background: 'transparent',
    border: '1px solid var(--color-border)',
    color: '#9ca3af',
    borderRadius: '8px',
    fontSize: '14px',
    cursor: 'pointer'
  },
  acceptButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 20px',
    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  analysisContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  section: {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    padding: '20px',
    border: '1px solid var(--color-border)'
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '16px'
  },
  sectionTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#f9fafb',
    margin: 0
  },
  emptyState: {
    textAlign: 'center',
    padding: '24px',
    color: '#9ca3af'
  },
  infoText: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    color: '#9ca3af',
    fontSize: '14px'
  },
  calculateButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '12px'
  },
  beneficiaryList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  beneficiaryCard: {
    background: 'var(--color-surface)',
    borderRadius: '8px',
    overflow: 'hidden'
  },
  beneficiaryHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    cursor: 'pointer',
    gap: '12px'
  },
  beneficiaryInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column'
  },
  beneficiaryName: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#f9fafb'
  },
  beneficiaryRelation: {
    fontSize: '12px',
    color: '#9ca3af'
  },
  lifeExpBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    background: 'rgba(16, 185, 129, 0.1)',
    color: '#10b981',
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '500'
  },
  calcMiniButton: {
    padding: '4px 12px',
    background: 'rgba(99, 102, 241, 0.1)',
    color: '#818cf8',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '6px',
    fontSize: '12px',
    cursor: 'pointer'
  },
  noBirthDate: {
    fontSize: '12px',
    color: '#6b7280',
    fontStyle: 'italic'
  },
  beneficiaryExpanded: {
    borderTop: '1px solid var(--color-border)',
    padding: '16px'
  },
  calculateAllButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    width: '100%',
    padding: '12px',
    marginTop: '16px',
    background: 'rgba(99, 102, 241, 0.1)',
    color: '#818cf8',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    color: '#f87171'
  },
  disclaimer: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '12px 16px',
    background: 'rgba(107, 114, 128, 0.1)',
    borderRadius: '8px',
    color: '#9ca3af',
    fontSize: '12px'
  },
  skippedContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '64px 24px',
    textAlign: 'center'
  },
  skippedTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#9ca3af',
    margin: '16px 0 8px'
  },
  skippedText: {
    fontSize: '14px',
    color: '#6b7280',
    maxWidth: '400px',
    marginBottom: '24px'
  },
  enableButton: {
    padding: '10px 20px',
    background: 'rgba(99, 102, 241, 0.1)',
    color: '#818cf8',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '8px',
    fontSize: '14px',
    cursor: 'pointer'
  }
};

export default ActuarialAnalysis;

