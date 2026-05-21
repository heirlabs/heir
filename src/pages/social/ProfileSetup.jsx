import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, AtSign, MapPin, Briefcase, Globe,
  Check, AlertCircle, Camera, Shield, Lock
} from 'lucide-react';
import { Facehash } from 'facehash';
import { API } from '../../config';

const INTERESTS = [
  { id: 'estate_planning', label: 'Estate Planning', icon: '📜' },
  { id: 'crypto_assets', label: 'Crypto Assets', icon: '₿' },
  { id: 'real_estate', label: 'Real Estate', icon: '🏠' },
  { id: 'business_succession', label: 'Business Succession', icon: '🏢' },
  { id: 'family_trusts', label: 'Family Trusts', icon: '👨‍👩‍👧‍👦' },
  { id: 'charitable_giving', label: 'Charitable Giving', icon: '🎁' },
  { id: 'tax_planning', label: 'Tax Planning', icon: '📊' },
  { id: 'international_planning', label: 'International', icon: '🌍' },
  { id: 'islamic_inheritance', label: 'Islamic Law', icon: '☪️' }
];

function ProfileSetup() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [handleAvailable, setHandleAvailable] = useState(null);
  const [checkingHandle, setCheckingHandle] = useState(false);
  
  const [formData, setFormData] = useState({
    displayName: '',
    handle: '',
    bio: '',
    location: '',
    profession: '',
    company: '',
    website: '',
    interests: [],
    privacy: {
      isDiscoverable: false,
      showLocation: false,
      showProfession: false,
      allowMessages: 'connections',
      allowConnectionRequests: true
    }
  });

  // Debounced handle check
  useEffect(() => {
    if (formData.handle.length >= 3) {
      const timer = setTimeout(() => checkHandle(formData.handle), 500);
      return () => clearTimeout(timer);
    } else {
      setHandleAvailable(null);
    }
  }, [formData.handle]);

  const checkHandle = async (handle) => {
    setCheckingHandle(true);
    try {
      const response = await fetch(`${API.URL}/api/social/check-handle/${handle}`, {
        credentials: 'include'
      });
      const data = await response.json();
      setHandleAvailable(data.available);
      if (!data.available && data.reason) {
        setError(data.reason);
      } else {
        setError('');
      }
    } catch (err) {
      console.error('Error checking handle:', err);
    } finally {
      setCheckingHandle(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: { ...prev[parent], [child]: value }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const toggleInterest = (interest) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const togglePrivacy = (key) => {
    setFormData(prev => ({
      ...prev,
      privacy: { ...prev.privacy, [key]: !prev.privacy[key] }
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${API.URL}/api/social/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData)
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create profile');
      }
      
      navigate('/community');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.displayName.length >= 2 && 
               formData.handle.length >= 3 && 
               handleAvailable;
      case 2:
        return true; // Optional step
      case 3:
        return true; // Optional step
      default:
        return true;
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* Progress indicator */}
        <div style={styles.progress}>
          {[1, 2, 3].map(s => (
            <div 
              key={s}
              style={{
                ...styles.progressDot,
                background: s <= step ? '#cfb53b' : 'var(--color-surface)'
              }}
            />
          ))}
        </div>

        {/* Step 1: Basic Info */}
        {step === 1 && (
          <div style={styles.stepContent}>
            <h2 style={styles.stepTitle}>Create Your Profile</h2>
            <p style={styles.stepDescription}>
              Choose how you'll appear to other members
            </p>

            {/* Live avatar preview */}
            <div style={styles.avatarPreview}>
              <div style={styles.avatarPreviewCircle}>
                <Facehash
                  name={formData.displayName || formData.handle || 'You'}
                  size={80}
                  colors={['#cfb53b', '#b8942d', '#8b6914', '#d4a843', '#e8c84a']}
                  variant="gradient"
                  interactive
                  showInitial
                  enableBlink
                />
              </div>
              <p style={styles.avatarPreviewHint}>
                Your avatar is generated from your name
              </p>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                <User size={16} /> Display Name
              </label>
              <input
                type="text"
                name="displayName"
                value={formData.displayName}
                onChange={handleInputChange}
                placeholder="How you want to be known"
                style={styles.input}
                maxLength={50}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                <AtSign size={16} /> Handle
              </label>
              <div style={styles.inputWrapper}>
                <span style={styles.inputPrefix}>@</span>
                <input
                  type="text"
                  name="handle"
                  value={formData.handle}
                  onChange={(e) => handleInputChange({
                    target: { 
                      name: 'handle', 
                      value: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') 
                    }
                  })}
                  placeholder="your_handle"
                  style={{ ...styles.input, paddingLeft: '32px' }}
                  maxLength={30}
                />
                <div style={styles.inputSuffix}>
                  {checkingHandle && <div style={styles.miniSpinner} />}
                  {!checkingHandle && handleAvailable === true && (
                    <Check size={18} color="#34a853" />
                  )}
                  {!checkingHandle && handleAvailable === false && (
                    <AlertCircle size={18} color="#ea4335" />
                  )}
                </div>
              </div>
              <span style={styles.hint}>
                3-30 characters, letters, numbers, and underscores only
              </span>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Bio (optional)</label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleInputChange}
                placeholder="Tell others a bit about yourself..."
                style={styles.textarea}
                maxLength={280}
                rows={3}
              />
              <span style={styles.hint}>{formData.bio.length}/280</span>
            </div>
          </div>
        )}

        {/* Step 2: Professional Info */}
        {step === 2 && (
          <div style={styles.stepContent}>
            <h2 style={styles.stepTitle}>Professional Details</h2>
            <p style={styles.stepDescription}>
              Optional - helps you connect with relevant members
            </p>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                <Briefcase size={16} /> Profession
              </label>
              <input
                type="text"
                name="profession"
                value={formData.profession}
                onChange={handleInputChange}
                placeholder="e.g., Attorney, Financial Advisor"
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Company / Firm</label>
              <input
                type="text"
                name="company"
                value={formData.company}
                onChange={handleInputChange}
                placeholder="Where you work"
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                <MapPin size={16} /> Location
              </label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                placeholder="City, Country"
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                <Globe size={16} /> Website
              </label>
              <input
                type="url"
                name="website"
                value={formData.website}
                onChange={handleInputChange}
                placeholder="https://yoursite.com"
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Interests</label>
              <div style={styles.interestsGrid}>
                {INTERESTS.map(interest => (
                  <button
                    key={interest.id}
                    type="button"
                    style={{
                      ...styles.interestChip,
                      ...(formData.interests.includes(interest.id) && styles.interestChipActive)
                    }}
                    onClick={() => toggleInterest(interest.id)}
                  >
                    {interest.icon} {interest.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Privacy Settings */}
        {step === 3 && (
          <div style={styles.stepContent}>
            <h2 style={styles.stepTitle}>Privacy Settings</h2>
            <p style={styles.stepDescription}>
              Control who can see your profile and contact you
            </p>

            <div style={styles.privacySection}>
              <div style={styles.privacyItem}>
                <div style={styles.privacyInfo}>
                  <Shield size={20} color="#cfb53b" />
                  <div>
                    <h4 style={styles.privacyTitle}>Discoverable Profile</h4>
                    <p style={styles.privacyDesc}>
                      Allow others to find you in search and member directory
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  style={{
                    ...styles.toggle,
                    background: formData.privacy.isDiscoverable 
                      ? '#cfb53b' 
                      : 'var(--color-surface)'
                  }}
                  onClick={() => togglePrivacy('isDiscoverable')}
                >
                  <div style={{
                    ...styles.toggleKnob,
                    transform: formData.privacy.isDiscoverable 
                      ? 'translateX(20px)' 
                      : 'translateX(0)'
                  }} />
                </button>
              </div>

              <div style={styles.privacyItem}>
                <div style={styles.privacyInfo}>
                  <MapPin size={20} color="#4285f4" />
                  <div>
                    <h4 style={styles.privacyTitle}>Show Location</h4>
                    <p style={styles.privacyDesc}>
                      Display your location on your profile
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  style={{
                    ...styles.toggle,
                    background: formData.privacy.showLocation 
                      ? '#cfb53b' 
                      : 'var(--color-surface)'
                  }}
                  onClick={() => togglePrivacy('showLocation')}
                >
                  <div style={{
                    ...styles.toggleKnob,
                    transform: formData.privacy.showLocation 
                      ? 'translateX(20px)' 
                      : 'translateX(0)'
                  }} />
                </button>
              </div>

              <div style={styles.privacyItem}>
                <div style={styles.privacyInfo}>
                  <Briefcase size={20} color="#34a853" />
                  <div>
                    <h4 style={styles.privacyTitle}>Show Professional Info</h4>
                    <p style={styles.privacyDesc}>
                      Display your profession and company
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  style={{
                    ...styles.toggle,
                    background: formData.privacy.showProfession 
                      ? '#cfb53b' 
                      : 'var(--color-surface)'
                  }}
                  onClick={() => togglePrivacy('showProfession')}
                >
                  <div style={{
                    ...styles.toggleKnob,
                    transform: formData.privacy.showProfession 
                      ? 'translateX(20px)' 
                      : 'translateX(0)'
                  }} />
                </button>
              </div>

              <div style={styles.privacyItem}>
                <div style={styles.privacyInfo}>
                  <Lock size={20} color="#ea4335" />
                  <div>
                    <h4 style={styles.privacyTitle}>Who Can Message You</h4>
                    <p style={styles.privacyDesc}>
                      Control who can send you direct messages
                    </p>
                  </div>
                </div>
                <select
                  value={formData.privacy.allowMessages}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    privacy: { ...prev.privacy, allowMessages: e.target.value }
                  }))}
                  style={styles.select}
                >
                  <option value="everyone">Everyone</option>
                  <option value="connections">Connections Only</option>
                  <option value="none">No One</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div style={styles.error}>
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Navigation Buttons */}
        <div style={styles.buttons}>
          {step > 1 && (
            <button
              type="button"
              style={styles.backButton}
              onClick={() => setStep(s => s - 1)}
            >
              Back
            </button>
          )}
          
          {step < 3 ? (
            <button
              type="button"
              style={{
                ...styles.nextButton,
                opacity: canProceed() ? 1 : 0.5
              }}
              onClick={() => setStep(s => s + 1)}
              disabled={!canProceed()}
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              style={styles.nextButton}
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create Profile'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    padding: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  card: {
    width: '100%',
    maxWidth: '500px',
    background: 'var(--color-surface)',
    borderRadius: '24px',
    padding: '32px',
    border: '1px solid rgba(207, 181, 59, 0.2)'
  },
  progress: {
    display: 'flex',
    justifyContent: 'center',
    gap: '8px',
    marginBottom: '32px'
  },
  progressDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    transition: 'background 0.3s'
  },
  stepContent: {
    marginBottom: '24px'
  },
  avatarPreview: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '24px'
  },
  avatarPreviewCircle: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    overflow: 'hidden',
    border: '3px solid rgba(207, 181, 59, 0.3)'
  },
  avatarPreviewHint: {
    fontSize: '0.8rem',
    color: '#666',
    marginTop: '8px'
  },
  stepTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: 'var(--color-text)',
    margin: '0 0 8px 0',
    textAlign: 'center'
  },
  stepDescription: {
    fontSize: '0.95rem',
    color: '#888',
    margin: '0 0 24px 0',
    textAlign: 'center'
  },
  formGroup: {
    marginBottom: '20px'
  },
  label: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '0.9rem',
    color: '#aaa',
    marginBottom: '8px'
  },
  input: {
    width: '100%',
    padding: '14px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: 'var(--color-text)',
    fontSize: '1rem',
    outline: 'none',
    boxSizing: 'border-box'
  },
  inputWrapper: {
    position: 'relative'
  },
  inputPrefix: {
    position: 'absolute',
    left: '14px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: '#888'
  },
  inputSuffix: {
    position: 'absolute',
    right: '14px',
    top: '50%',
    transform: 'translateY(-50%)'
  },
  miniSpinner: {
    width: '18px',
    height: '18px',
    border: '2px solid rgba(207, 181, 59, 0.3)',
    borderTopColor: '#cfb53b',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  textarea: {
    width: '100%',
    padding: '14px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: 'var(--color-text)',
    fontSize: '1rem',
    outline: 'none',
    resize: 'vertical',
    fontFamily: 'inherit',
    boxSizing: 'border-box'
  },
  hint: {
    fontSize: '0.8rem',
    color: '#666',
    marginTop: '4px',
    display: 'block'
  },
  interestsGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  interestChip: {
    padding: '8px 12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '20px',
    color: 'var(--color-text)',
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  interestChipActive: {
    background: 'rgba(207, 181, 59, 0.2)',
    borderColor: '#cfb53b',
    color: '#cfb53b'
  },
  privacySection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  privacyItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '12px',
    border: '1px solid var(--color-border)'
  },
  privacyInfo: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    flex: 1
  },
  privacyTitle: {
    fontSize: '0.95rem',
    color: 'var(--color-text)',
    margin: 0
  },
  privacyDesc: {
    fontSize: '0.8rem',
    color: '#888',
    margin: '4px 0 0 0'
  },
  toggle: {
    width: '44px',
    height: '24px',
    borderRadius: '12px',
    border: 'none',
    cursor: 'pointer',
    position: 'relative',
    transition: 'background 0.3s',
    flexShrink: 0
  },
  toggleKnob: {
    width: '20px',
    height: '20px',
    background: '#fff',
    borderRadius: '50%',
    position: 'absolute',
    top: '2px',
    left: '2px',
    transition: 'transform 0.3s'
  },
  select: {
    padding: '8px 12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.85rem',
    cursor: 'pointer',
    outline: 'none'
  },
  error: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    background: 'rgba(234, 67, 53, 0.1)',
    border: '1px solid rgba(234, 67, 53, 0.3)',
    borderRadius: '12px',
    color: '#ea4335',
    fontSize: '0.9rem',
    marginBottom: '16px'
  },
  buttons: {
    display: 'flex',
    gap: '12px'
  },
  backButton: {
    flex: 1,
    padding: '14px',
    background: 'transparent',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    color: 'var(--color-text)',
    fontSize: '1rem',
    cursor: 'pointer'
  },
  nextButton: {
    flex: 2,
    padding: '14px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    border: 'none',
    borderRadius: '12px',
    color: '#000',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'opacity 0.3s'
  }
};

export default ProfileSetup;

