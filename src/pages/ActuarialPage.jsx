/**
 * ActuarialPage
 * 
 * Main page for actuarial profile management and analysis.
 * Allows users to view, create, and manage actuarial profiles.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Plus,
  Users,
  MessageSquare,
  RefreshCw,
  Trash2,
  ChevronRight,
  Clock,
  AlertTriangle,
  Shield,
  Info,
  Loader2,
  Sparkles,
  Heart
} from 'lucide-react';
import BackToDashboard from '../components/common/BackToDashboard';
import { API } from '../config';
import { LifeExpectancyCard, RiskAssessment, ActuarialChat } from '../components/actuarial';

const ActuarialPage = ({ onBackToDashboard }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState([]);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [showChat, setShowChat] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [error, setError] = useState(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    fetchProfiles();
  }, []);

  useEffect(() => {
    const updateIsMobile = () => setIsMobile(window.innerWidth < 900);
    updateIsMobile();
    window.addEventListener('resize', updateIsMobile);
    return () => window.removeEventListener('resize', updateIsMobile);
  }, []);

  // Dev bypass headers
  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const fetchProfiles = async () => {
    try {
      const response = await fetch(`${API.URL}/api/actuarial/profile`, {
        credentials: 'include',
        headers: getHeaders()
      });
      
      if (response.ok) {
        const data = await response.json();
        setProfiles(data.profiles || []);
      }
    } catch (err) {
      console.error('Error fetching profiles:', err);
      setError('Failed to load actuarial profiles');
    } finally {
      setLoading(false);
    }
  };

  const fetchProfileDetails = async (profileId) => {
    try {
      const response = await fetch(`${API.URL}/api/actuarial/profile/${profileId}`, {
        credentials: 'include',
        headers: getHeaders()
      });
      
      if (response.ok) {
        const data = await response.json();
        setSelectedProfile(data.profile);
      }
    } catch (err) {
      console.error('Error fetching profile details:', err);
    }
  };

  const refreshProfile = async (profileId) => {
    try {
      const response = await fetch(`${API.URL}/api/actuarial/profile/${profileId}/refresh`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include'
      });
      
      if (response.ok) {
        await fetchProfileDetails(profileId);
        await fetchProfiles();
      }
    } catch (err) {
      console.error('Error refreshing profile:', err);
    }
  };

  const deleteProfile = async (profileId) => {
    if (!confirm('Are you sure you want to delete this actuarial profile?')) return;

    try {
      const response = await fetch(`${API.URL}/api/actuarial/profile/${profileId}`, {
        method: 'DELETE',
        headers: getHeaders(),
        credentials: 'include'
      });
      
      if (response.ok) {
        setSelectedProfile(null);
        await fetchProfiles();
      }
    } catch (err) {
      console.error('Error deleting profile:', err);
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case 'critical': return '#ef4444';
      case 'high': return '#f59e0b';
      case 'moderate': return '#3b82f6';
      case 'low': return '#10b981';
      default: return '#6b7280';
    }
  };

  // Create Profile Modal
  const CreateProfileModal = () => {
    const [formData, setFormData] = useState({
      subjectType: 'user',
      firstName: '',
      lastName: '',
      birthDate: '',
      gender: '',
      smokingStatus: 'unknown',
      healthRating: 'unknown',
      consentGiven: false
    });
    const [creating, setCreating] = useState(false);

    const handleCreate = async () => {
      if (!formData.birthDate || !formData.gender || !formData.consentGiven) {
        return;
      }

      setCreating(true);
      try {
        const response = await fetch(`${API.URL}/api/actuarial/profile`, {
          method: 'POST',
          headers: getHeaders(),
          credentials: 'include',
          body: JSON.stringify({
            ...formData,
            demographics: {
              birthDate: formData.birthDate,
              gender: formData.gender,
              smokingStatus: formData.smokingStatus,
              healthRating: formData.healthRating
            }
          })
        });

        if (response.ok) {
          setShowCreateModal(false);
          await fetchProfiles();
        } else {
          const data = await response.json();
          alert(data.error || 'Failed to create profile');
        }
      } catch (err) {
        console.error('Error creating profile:', err);
      } finally {
        setCreating(false);
      }
    };

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={styles.modalOverlay}
        onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}
      >
        <motion.div
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          style={styles.modal}
        >
          <h3 style={styles.modalTitle}>Create Actuarial Profile</h3>

          <div style={styles.formGroup}>
            <label style={styles.label}>Profile Type</label>
            <select
              value={formData.subjectType}
              onChange={(e) => setFormData({ ...formData, subjectType: e.target.value })}
              style={styles.select}
            >
              <option value="user">My Profile</option>
              <option value="beneficiary">Beneficiary Profile</option>
            </select>
          </div>

          {formData.subjectType === 'beneficiary' && (
            <div style={styles.formRow}>
              <div style={styles.formGroup}>
                <label style={styles.label}>First Name</label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  style={styles.input}
                  placeholder="First name"
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Last Name</label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  style={styles.input}
                  placeholder="Last name"
                />
              </div>
            </div>
          )}

          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Birth Date *</label>
              <input
                type="date"
                value={formData.birthDate}
                onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                style={styles.input}
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Gender *</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                style={styles.select}
              >
                <option value="">Select...</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Smoking Status</label>
              <select
                value={formData.smokingStatus}
                onChange={(e) => setFormData({ ...formData, smokingStatus: e.target.value })}
                style={styles.select}
              >
                <option value="unknown">Prefer not to say</option>
                <option value="never">Never smoked</option>
                <option value="former">Former smoker</option>
                <option value="current">Current smoker</option>
              </select>
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Health Rating</label>
              <select
                value={formData.healthRating}
                onChange={(e) => setFormData({ ...formData, healthRating: e.target.value })}
                style={styles.select}
              >
                <option value="unknown">Prefer not to say</option>
                <option value="excellent">Excellent</option>
                <option value="very_good">Very Good</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
              </select>
            </div>
          </div>

          <div style={styles.consentSection}>
            <label style={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={formData.consentGiven}
                onChange={(e) => setFormData({ ...formData, consentGiven: e.target.checked })}
                style={styles.checkbox}
              />
              <span>I consent to actuarial analysis of my demographic data</span>
            </label>
            <p style={styles.consentNote}>
              Your data will be used to calculate life expectancy estimates. 
              See our privacy policy for details.
            </p>
          </div>

          <div style={styles.modalActions}>
            <button 
              onClick={() => setShowCreateModal(false)}
              style={styles.cancelButton}
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={!formData.birthDate || !formData.gender || !formData.consentGiven || creating}
              style={{
                ...styles.createButton,
                opacity: (!formData.birthDate || !formData.gender || !formData.consentGiven || creating) ? 0.5 : 1
              }}
            >
              {creating ? <Loader2 size={18} className="spin" /> : <Plus size={18} />}
              Create Profile
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <Loader2 size={32} className="spin" style={{ color: '#6366f1' }} />
        <p>Loading actuarial profiles...</p>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      {/* Modals */}
      <AnimatePresence>
        {showCreateModal && <CreateProfileModal />}
        {showChat && selectedProfile && (
          <ActuarialChat
            profileId={selectedProfile._id}
            onClose={() => setShowChat(false)}
            isModal
          />
        )}
      </AnimatePresence>

      {/* Back Navigation */}
      <BackToDashboard 
        onBackToDashboard={onBackToDashboard} 
        fallbackNavigate={navigate}
        section="actuarial"
        style={{ color: '#9ca3af', margin: '0 0 1.5rem 0' }}
      />

      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>
            <Activity size={28} color="#6366f1" />
            Actuarial Analysis
          </h1>
          <p style={styles.subtitle}>
            AI-powered life expectancy and risk assessment for estate planning
          </p>
        </div>
        <div style={styles.headerActions}>
          <button onClick={() => setShowCreateModal(true)} style={styles.addButton}>
            <Plus size={18} />
            New Profile
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={styles.errorBanner}>
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Main Content */}
      <div style={{ 
        ...styles.content, 
        gridTemplateColumns: isMobile ? '1fr' : '300px 1fr' 
      }}>
        {/* Profiles List */}
        <div style={styles.profilesList}>
          <h3 style={styles.sectionTitle}>Your Profiles</h3>
          
          {profiles.length === 0 ? (
            <div style={styles.emptyState}>
              <Shield size={48} color="#6b7280" />
              <p>No actuarial profiles yet</p>
              <button onClick={() => setShowCreateModal(true)} style={styles.emptyButton}>
                <Plus size={16} />
                Create Your First Profile
              </button>
            </div>
          ) : (
            <div style={styles.profileCards}>
              {profiles.map((profile) => (
                <motion.div
                  key={profile.subjectId}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => fetchProfileDetails(profile.subjectId)}
                  style={{
                    ...styles.profileCard,
                    borderColor: selectedProfile?._id === profile.subjectId ? '#6366f1' : 'transparent'
                  }}
                >
                  <div style={styles.profileCardHeader}>
                    <div style={styles.profileIcon}>
                      {profile.subjectType === 'user' ? (
                        <Heart size={18} />
                      ) : (
                        <Users size={18} />
                      )}
                    </div>
                    <div style={styles.profileInfo}>
                      <span style={styles.profileName}>{profile.subjectName || 'Your Profile'}</span>
                      <span style={styles.profileType}>{profile.subjectType}</span>
                    </div>
                    {profile.needsRefresh && (
                      <span style={styles.staleBadge}>
                        <RefreshCw size={12} />
                        Stale
                      </span>
                    )}
                  </div>
                  
                  <div style={styles.profileStats}>
                    <div style={styles.profileStat}>
                      <Clock size={14} />
                      <span>{profile.lifeExpectancy || '?'} yrs</span>
                    </div>
                    <div style={{
                      ...styles.riskBadge,
                      background: `${getRiskColor(profile.overallRisk)}20`,
                      color: getRiskColor(profile.overallRisk)
                    }}>
                      {profile.overallRisk || 'unknown'}
                    </div>
                  </div>
                  
                  <ChevronRight size={18} color="#6b7280" style={styles.profileArrow} />
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Profile Details */}
        <div style={{ 
          ...styles.detailsPanel, 
          minHeight: isMobile ? 'auto' : styles.detailsPanel.minHeight 
        }}>
          {selectedProfile ? (
            <>
              <div style={styles.detailsHeader}>
                <h3 style={styles.detailsTitle}>
                  {selectedProfile.subjectName?.firstName 
                    ? `${selectedProfile.subjectName.firstName} ${selectedProfile.subjectName.lastName}`
                    : 'Your Profile'}
                </h3>
                <div style={styles.detailsActions}>
                  <button 
                    onClick={() => setShowChat(true)}
                    style={styles.actionButton}
                  >
                    <MessageSquare size={16} />
                    Chat
                  </button>
                  <button 
                    onClick={() => refreshProfile(selectedProfile._id)}
                    style={styles.actionButton}
                  >
                    <RefreshCw size={16} />
                    Refresh
                  </button>
                  <button 
                    onClick={() => deleteProfile(selectedProfile._id)}
                    style={styles.deleteButton}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Life Expectancy Card */}
              <LifeExpectancyCard data={selectedProfile.lifeExpectancy} />

              {/* Risk Assessment */}
              <div style={{ marginTop: '24px' }}>
                <RiskAssessment 
                  lifeExpectancy={selectedProfile.lifeExpectancy}
                  beneficiaries={[]}
                  beneficiaryProfiles={{}}
                />
              </div>
            </>
          ) : (
            <div style={styles.selectPrompt}>
              <Info size={48} color="#6b7280" />
              <p>Select a profile to view details</p>
            </div>
          )}
        </div>
      </div>

      {/* Powered By Footer */}
      <div style={styles.footer}>
        <Sparkles size={14} color="#a78bfa" />
        <span>Powered by MORBID Actuarial AI</span>
      </div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    padding: '24px',
    color: 'var(--color-text)'
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    gap: '16px',
    color: 'var(--color-text-muted)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '32px'
  },
  title: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    fontSize: '28px',
    fontWeight: '700',
    margin: '0 0 8px 0'
  },
  subtitle: {
    color: 'var(--color-text-muted)',
    margin: 0
  },
  headerActions: {
    display: 'flex',
    gap: '12px'
  },
  addButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 20px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    color: '#fff',
    border: 'none',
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
    color: '#f87171',
    marginBottom: '24px'
  },
  content: {
    display: 'grid',
    gridTemplateColumns: '300px 1fr',
    gap: '24px'
  },
  profilesList: {},
  sectionTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--color-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    margin: '0 0 16px 0'
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '48px 24px',
    background: 'var(--color-surface)',
    borderRadius: '12px',
    textAlign: 'center',
    color: 'var(--color-text-subtle)'
  },
  emptyButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 16px',
    marginTop: '16px',
    background: 'rgba(99, 102, 241, 0.1)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '8px',
    color: '#818cf8',
    fontSize: '13px',
    cursor: 'pointer'
  },
  profileCards: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  profileCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '10px',
    cursor: 'pointer',
    border: '2px solid transparent',
    transition: 'all 0.2s',
    position: 'relative'
  },
  profileCardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  profileIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff'
  },
  profileInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column'
  },
  profileName: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  profileType: {
    fontSize: '12px',
    color: 'var(--color-text-subtle)',
    textTransform: 'capitalize'
  },
  staleBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 8px',
    background: 'rgba(245, 158, 11, 0.1)',
    color: '#f59e0b',
    borderRadius: '6px',
    fontSize: '11px'
  },
  profileStats: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  profileStat: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '13px',
    color: 'var(--color-text-muted)'
  },
  riskBadge: {
    padding: '3px 8px',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: '500',
    textTransform: 'capitalize'
  },
  profileArrow: {
    position: 'absolute',
    right: '16px',
    top: '50%',
    transform: 'translateY(-50%)'
  },
  detailsPanel: {
    background: 'var(--color-surface)',
    borderRadius: '16px',
    padding: '24px',
    minHeight: '500px'
  },
  detailsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px'
  },
  detailsTitle: {
    fontSize: '20px',
    fontWeight: '600',
    margin: 0
  },
  detailsActions: {
    display: 'flex',
    gap: '8px'
  },
  actionButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    background: 'rgba(99, 102, 241, 0.1)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '8px',
    color: '#818cf8',
    fontSize: '13px',
    cursor: 'pointer'
  },
  deleteButton: {
    padding: '8px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    color: '#f87171',
    cursor: 'pointer'
  },
  selectPrompt: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: 'var(--color-text-subtle)',
    gap: '16px'
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginTop: '32px',
    color: 'var(--color-text-subtle)',
    fontSize: '13px'
  },
  // Modal styles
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
    background: 'var(--color-bg-secondary)',
    borderRadius: '16px',
    padding: '24px',
    width: '90%',
    maxWidth: '500px'
  },
  modalTitle: {
    fontSize: '18px',
    fontWeight: '600',
    margin: '0 0 24px 0'
  },
  formGroup: {
    marginBottom: '16px'
  },
  formRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px'
  },
  label: {
    display: 'block',
    fontSize: '13px',
    color: 'var(--color-text-muted)',
    marginBottom: '6px'
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '14px',
    outline: 'none'
  },
  select: {
    width: '100%',
    padding: '10px 14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '14px',
    outline: 'none'
  },
  consentSection: {
    marginTop: '20px',
    padding: '16px',
    background: 'rgba(99, 102, 241, 0.05)',
    borderRadius: '8px'
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '14px',
    cursor: 'pointer'
  },
  checkbox: {
    width: '18px',
    height: '18px'
  },
  consentNote: {
    fontSize: '12px',
    color: 'var(--color-text-subtle)',
    marginTop: '8px'
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: '24px'
  },
  cancelButton: {
    padding: '10px 20px',
    background: 'transparent',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text-muted)',
    cursor: 'pointer'
  },
  createButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 20px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    border: 'none',
    borderRadius: '8px',
    color: '#fff',
    fontWeight: '500',
    cursor: 'pointer'
  }
};

export default ActuarialPage;

