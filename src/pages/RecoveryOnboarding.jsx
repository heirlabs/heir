import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, User, MapPin, FileText, Users,
  Calendar, CheckCircle, AlertCircle, Info, Building2,
  Scale, Heart, Briefcase, Home
} from 'lucide-react';
import { RecoveryService } from '../services/recovery';

const RELATIONSHIPS = [
  { id: 'executor', label: 'Executor', description: 'Named in the will to manage the estate', icon: Scale },
  { id: 'administrator', label: 'Administrator', description: 'Court-appointed to manage the estate', icon: Building2 },
  { id: 'beneficiary', label: 'Beneficiary', description: 'Named to receive assets', icon: Heart },
  { id: 'spouse', label: 'Spouse', description: 'Surviving spouse of the deceased', icon: Heart },
  { id: 'child', label: 'Child', description: 'Son or daughter of the deceased', icon: Users },
  { id: 'parent', label: 'Parent', description: 'Mother or father of the deceased', icon: Users },
  { id: 'sibling', label: 'Sibling', description: 'Brother or sister of the deceased', icon: Users },
  { id: 'attorney', label: 'Attorney', description: 'Legal representative for the estate', icon: Briefcase },
  { id: 'financial_advisor', label: 'Financial Advisor', description: 'Managing estate finances', icon: Briefcase },
  { id: 'other', label: 'Other', description: 'Other relationship to the deceased', icon: User }
];

const US_STATES = [
  { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' }, { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' }, { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' }, { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' }, { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' }, { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' }, { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' }, { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' }, { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' }, { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' }, { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' }, { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' }, { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' }, { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' }, { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' }, { code: 'DC', name: 'District of Columbia' }
];

const STEPS = [
  { id: 'deceased', title: 'Deceased Information', icon: User },
  { id: 'relationship', title: 'Your Relationship', icon: Users },
  { id: 'jurisdiction', title: 'Jurisdiction', icon: MapPin },
  { id: 'estate', title: 'Estate Details', icon: Home },
  { id: 'review', title: 'Review & Create', icon: CheckCircle }
];

function RecoveryOnboarding() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    deceased: {
      firstName: '',
      middleName: '',
      lastName: '',
      maidenName: '',
      dateOfBirth: '',
      dateOfDeath: '',
      lastKnownAddress: {
        street: '',
        city: '',
        state: '',
        zipCode: ''
      },
      email: '',
      phone: ''
    },
    relationship: '',
    relationshipDetails: '',
    jurisdiction: {
      state: '',
      county: '',
      probateCourtName: '',
      caseNumber: ''
    },
    estate: {
      hasWill: null,
      hasTrust: null,
      probateStatus: 'not_started',
      estimatedValue: '',
      appointmentDate: ''
    }
  });

  const updateFormData = (section, field, value) => {
    setFormData(prev => {
      if (typeof field === 'object') {
        return { ...prev, [section]: { ...prev[section], ...field } };
      }
      if (section === 'root') {
        return { ...prev, [field]: value };
      }
      return {
        ...prev,
        [section]: { ...prev[section], [field]: value }
      };
    });
  };

  const validateStep = () => {
    setError(null);

    switch (currentStep) {
      case 0: // Deceased info
        if (!formData.deceased.firstName.trim()) {
          setError('First name is required');
          return false;
        }
        if (!formData.deceased.lastName.trim()) {
          setError('Last name is required');
          return false;
        }
        if (!formData.deceased.dateOfDeath) {
          setError('Date of death is required');
          return false;
        }
        return true;

      case 1: // Relationship
        if (!formData.relationship) {
          setError('Please select your relationship to the deceased');
          return false;
        }
        return true;

      case 2: // Jurisdiction
        if (!formData.jurisdiction.state) {
          setError('State is required');
          return false;
        }
        return true;

      case 3: // Estate details
        return true;

      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep()) {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await RecoveryService.createCase({
        deceased: {
          ...formData.deceased,
          dateOfBirth: formData.deceased.dateOfBirth || undefined,
          dateOfDeath: formData.deceased.dateOfDeath
        },
        relationship: formData.relationship,
        relationshipDetails: formData.relationshipDetails || undefined,
        jurisdiction: formData.jurisdiction,
        estate: {
          ...formData.estate,
          estimatedValue: formData.estate.estimatedValue ? parseFloat(formData.estate.estimatedValue) : undefined,
          appointmentDate: formData.estate.appointmentDate || undefined
        }
      });

      navigate(`/recovery/case/${result.case.id}`);
    } catch (err) {
      console.error('Failed to create case:', err);
      setError(err.message || 'Failed to create recovery case');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '0.875rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    outline: 'none',
    transition: 'border-color 0.2s'
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '0.5rem',
    fontSize: '0.9rem',
    color: 'var(--color-text-muted)'
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0: // Deceased Information
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>First Name *</label>
                <input
                  type="text"
                  value={formData.deceased.firstName}
                  onChange={(e) => updateFormData('deceased', 'firstName', e.target.value)}
                  placeholder="John"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Middle Name</label>
                <input
                  type="text"
                  value={formData.deceased.middleName}
                  onChange={(e) => updateFormData('deceased', 'middleName', e.target.value)}
                  placeholder="Michael"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Last Name *</label>
                <input
                  type="text"
                  value={formData.deceased.lastName}
                  onChange={(e) => updateFormData('deceased', 'lastName', e.target.value)}
                  placeholder="Smith"
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Maiden Name (if applicable)</label>
              <input
                type="text"
                value={formData.deceased.maidenName}
                onChange={(e) => updateFormData('deceased', 'maidenName', e.target.value)}
                placeholder="For married individuals who changed their name"
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>Date of Birth</label>
                <input
                  type="date"
                  value={formData.deceased.dateOfBirth}
                  onChange={(e) => updateFormData('deceased', 'dateOfBirth', e.target.value)}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Date of Death *</label>
                <input
                  type="date"
                  value={formData.deceased.dateOfDeath}
                  onChange={(e) => updateFormData('deceased', 'dateOfDeath', e.target.value)}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem' }}>
              <h4 style={{ margin: '0 0 1rem', color: 'var(--color-text-muted)' }}>Last Known Address</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <input
                  type="text"
                  value={formData.deceased.lastKnownAddress.street}
                  onChange={(e) => updateFormData('deceased', { lastKnownAddress: { ...formData.deceased.lastKnownAddress, street: e.target.value } })}
                  placeholder="Street Address"
                  style={inputStyle}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem' }}>
                  <input
                    type="text"
                    value={formData.deceased.lastKnownAddress.city}
                    onChange={(e) => updateFormData('deceased', { lastKnownAddress: { ...formData.deceased.lastKnownAddress, city: e.target.value } })}
                    placeholder="City"
                    style={inputStyle}
                  />
                  <select
                    value={formData.deceased.lastKnownAddress.state}
                    onChange={(e) => updateFormData('deceased', { lastKnownAddress: { ...formData.deceased.lastKnownAddress, state: e.target.value } })}
                    style={{ ...inputStyle, cursor: 'pointer' }}
                  >
                    <option value="">State</option>
                    {US_STATES.map(s => (
                      <option key={s.code} value={s.code}>{s.code}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={formData.deceased.lastKnownAddress.zipCode}
                    onChange={(e) => updateFormData('deceased', { lastKnownAddress: { ...formData.deceased.lastKnownAddress, zipCode: e.target.value } })}
                    placeholder="ZIP"
                    style={inputStyle}
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 1: // Relationship
        return (
          <div>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
              Select your relationship to the deceased. This helps us provide relevant guidance and document templates.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
              {RELATIONSHIPS.map((rel) => {
                const Icon = rel.icon;
                const isSelected = formData.relationship === rel.id;

                return (
                  <motion.button
                    key={rel.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => updateFormData('root', 'relationship', rel.id)}
                    style={{
                      background: isSelected ? 'rgba(207, 181, 59, 0.15)' : 'var(--color-surface)',
                      border: `1px solid ${isSelected ? 'rgba(207, 181, 59, 0.5)' : 'var(--color-border)'}`,
                      borderRadius: '12px',
                      padding: '1.25rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.2s'
                    }}
                  >
                    <Icon size={24} color={isSelected ? '#cfb53b' : 'var(--color-text-muted)'} style={{ marginBottom: '0.75rem' }} />
                    <div style={{ color: 'var(--color-text)', fontWeight: 500, marginBottom: '0.25rem' }}>{rel.label}</div>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>{rel.description}</div>
                  </motion.button>
                );
              })}
            </div>

            {formData.relationship === 'other' && (
              <div style={{ marginTop: '1.5rem' }}>
                <label style={labelStyle}>Please describe your relationship</label>
                <input
                  type="text"
                  value={formData.relationshipDetails}
                  onChange={(e) => updateFormData('root', 'relationshipDetails', e.target.value)}
                  placeholder="e.g., Close friend, Business partner"
                  style={inputStyle}
                />
              </div>
            )}
          </div>
        );

      case 2: // Jurisdiction
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <p style={{ color: 'var(--color-text-muted)' }}>
              The jurisdiction determines which state laws apply and where probate may need to be filed.
            </p>

            <div>
              <label style={labelStyle}>State *</label>
              <select
                value={formData.jurisdiction.state}
                onChange={(e) => updateFormData('jurisdiction', 'state', e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                <option value="">Select State</option>
                {US_STATES.map(s => (
                  <option key={s.code} value={s.code}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>County</label>
              <input
                type="text"
                value={formData.jurisdiction.county}
                onChange={(e) => updateFormData('jurisdiction', 'county', e.target.value)}
                placeholder="e.g., Los Angeles County"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Probate Court Name (if known)</label>
              <input
                type="text"
                value={formData.jurisdiction.probateCourtName}
                onChange={(e) => updateFormData('jurisdiction', 'probateCourtName', e.target.value)}
                placeholder="e.g., Superior Court of California"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Probate Case Number (if filed)</label>
              <input
                type="text"
                value={formData.jurisdiction.caseNumber}
                onChange={(e) => updateFormData('jurisdiction', 'caseNumber', e.target.value)}
                placeholder="e.g., 23STPB12345"
                style={inputStyle}
              />
            </div>
          </div>
        );

      case 3: // Estate Details
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div>
                <label style={labelStyle}>Did the deceased have a will?</label>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  {[
                    { value: true, label: 'Yes' },
                    { value: false, label: 'No' },
                    { value: null, label: 'Unknown' }
                  ].map(opt => (
                    <button
                      key={String(opt.value)}
                      onClick={() => updateFormData('estate', 'hasWill', opt.value)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        background: formData.estate.hasWill === opt.value ? 'rgba(207, 181, 59, 0.15)' : 'var(--color-surface)',
                        border: `1px solid ${formData.estate.hasWill === opt.value ? 'rgba(207, 181, 59, 0.5)' : 'var(--color-border)'}`,
                        borderRadius: '8px',
                        color: 'var(--color-text)',
                        cursor: 'pointer'
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={labelStyle}>Did the deceased have a trust?</label>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  {[
                    { value: true, label: 'Yes' },
                    { value: false, label: 'No' },
                    { value: null, label: 'Unknown' }
                  ].map(opt => (
                    <button
                      key={String(opt.value)}
                      onClick={() => updateFormData('estate', 'hasTrust', opt.value)}
                      style={{
                        flex: 1,
                        padding: '0.75rem',
                        background: formData.estate.hasTrust === opt.value ? 'rgba(207, 181, 59, 0.15)' : 'var(--color-surface)',
                        border: `1px solid ${formData.estate.hasTrust === opt.value ? 'rgba(207, 181, 59, 0.5)' : 'var(--color-border)'}`,
                        borderRadius: '8px',
                        color: 'var(--color-text)',
                        cursor: 'pointer'
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Probate Status</label>
              <select
                value={formData.estate.probateStatus}
                onChange={(e) => updateFormData('estate', 'probateStatus', e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                <option value="not_started">Not Started</option>
                <option value="opened">Opened</option>
                <option value="in_progress">In Progress</option>
                <option value="closed">Closed</option>
                <option value="not_required">Not Required</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>Estimated Estate Value (optional)</label>
              <input
                type="number"
                value={formData.estate.estimatedValue}
                onChange={(e) => updateFormData('estate', 'estimatedValue', e.target.value)}
                placeholder="Enter approximate value"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Date of Your Appointment (if applicable)</label>
              <input
                type="date"
                value={formData.estate.appointmentDate}
                onChange={(e) => updateFormData('estate', 'appointmentDate', e.target.value)}
                style={inputStyle}
              />
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
                Date you were appointed as executor/administrator by the court
              </p>
            </div>
          </div>
        );

      case 4: // Review
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              padding: '1.5rem'
            }}>
              <h4 style={{ margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={18} color="#cfb53b" />
                Deceased Information
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', color: 'var(--color-text)' }}>
                <div><strong>Name:</strong> {formData.deceased.firstName} {formData.deceased.middleName} {formData.deceased.lastName}</div>
                {formData.deceased.maidenName && <div><strong>Maiden Name:</strong> {formData.deceased.maidenName}</div>}
                <div><strong>Date of Death:</strong> {formData.deceased.dateOfDeath}</div>
                {formData.deceased.dateOfBirth && <div><strong>Date of Birth:</strong> {formData.deceased.dateOfBirth}</div>}
              </div>
            </div>

            <div style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              padding: '1.5rem'
            }}>
              <h4 style={{ margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={18} color="#cfb53b" />
                Your Relationship
              </h4>
              <div style={{ color: 'var(--color-text)' }}>
                {RELATIONSHIPS.find(r => r.id === formData.relationship)?.label || formData.relationship}
                {formData.relationshipDetails && ` - ${formData.relationshipDetails}`}
              </div>
            </div>

            <div style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              padding: '1.5rem'
            }}>
              <h4 style={{ margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={18} color="#cfb53b" />
                Jurisdiction
              </h4>
              <div style={{ color: 'var(--color-text)' }}>
                {US_STATES.find(s => s.code === formData.jurisdiction.state)?.name || formData.jurisdiction.state}
                {formData.jurisdiction.county && `, ${formData.jurisdiction.county}`}
              </div>
            </div>

            <div style={{
              background: 'rgba(207, 181, 59, 0.1)',
              border: '1px solid rgba(207, 181, 59, 0.3)',
              borderRadius: '12px',
              padding: '1rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem'
            }}>
              <Info size={20} color="#cfb53b" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.9rem', color: 'var(--color-text)' }}>
                <strong style={{ color: '#cfb53b' }}>Ready to create your case</strong>
                <p style={{ margin: '0.5rem 0 0' }}>
                  After creating your case, you can search for unclaimed property, scan for cryptocurrency,
                  generate claim documents, and track all your recovery efforts in one place.
                </p>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      padding: '2rem'
    }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <Link to="/recovery" style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: 'var(--color-text-muted)',
            textDecoration: 'none',
            marginBottom: '0.5rem',
            fontSize: '0.9rem'
          }}>
            <ArrowLeft size={16} />
            Back to Recovery Center
          </Link>
          <h1 style={{
            fontSize: '2rem',
            fontWeight: 700,
            background: 'linear-gradient(135deg, #cfb53b 0%, #ffd700 50%, #cfb53b 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: 0
          }}>
            Create Recovery Case
          </h1>
        </div>

        {/* Progress Steps */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '2rem',
          position: 'relative'
        }}>
          <div style={{
            position: 'absolute',
            top: '20px',
            left: '40px',
            right: '40px',
            height: '2px',
            background: 'var(--color-border)',
            zIndex: 0
          }} />
          <div style={{
            position: 'absolute',
            top: '20px',
            left: '40px',
            height: '2px',
            width: `${(currentStep / (STEPS.length - 1)) * (100 - 10)}%`,
            background: 'linear-gradient(90deg, #cfb53b, #ffd700)',
            zIndex: 1,
            transition: 'width 0.3s ease'
          }} />

          {STEPS.map((step, i) => {
            const Icon = step.icon;
            const isActive = i === currentStep;
            const isComplete = i < currentStep;

            return (
              <div key={step.id} style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
                zIndex: 2
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: isComplete ? 'linear-gradient(135deg, #cfb53b, #b8860b)' :
                    isActive ? 'rgba(207, 181, 59, 0.2)' : 'var(--color-surface)',
                  border: `2px solid ${isComplete || isActive ? '#cfb53b' : 'var(--color-border)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.3s'
                }}>
                  {isComplete ? (
                    <CheckCircle size={20} color="#000" />
                  ) : (
                    <Icon size={18} color={isActive ? '#cfb53b' : 'var(--color-text-subtle)'} />
                  )}
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  color: isActive ? '#cfb53b' : 'var(--color-text-muted)',
                  textAlign: 'center',
                  maxWidth: '80px'
                }}>
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '2rem',
            marginBottom: '1.5rem'
          }}
        >
          <h2 style={{ margin: '0 0 1.5rem', fontSize: '1.5rem' }}>
            {STEPS[currentStep].title}
          </h2>
          {renderStep()}
        </motion.div>

        {/* Error Message */}
        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '12px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <AlertCircle size={20} color="#ef4444" />
            <span style={{ color: '#ef4444' }}>{error}</span>
          </div>
        )}

        {/* Navigation Buttons */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '1rem'
        }}>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleBack}
            disabled={currentStep === 0}
            style={{
              padding: '0.875rem 1.5rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '12px',
            color: 'var(--color-text)',
            cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
              opacity: currentStep === 0 ? 0.5 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <ArrowLeft size={18} />
            Back
          </motion.button>

          {currentStep < STEPS.length - 1 ? (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleNext}
              style={{
                padding: '0.875rem 1.5rem',
                background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
                border: 'none',
                borderRadius: '12px',
                color: '#000',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              Next
              <ArrowRight size={18} />
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleSubmit}
              disabled={isSubmitting}
              style={{
                padding: '0.875rem 2rem',
                background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                border: 'none',
                borderRadius: '12px',
                color: '#fff',
                fontWeight: 600,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.7 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {isSubmitting ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  >
                    <RefreshCw size={18} />
                  </motion.div>
                  Creating...
                </>
              ) : (
                <>
                  <CheckCircle size={18} />
                  Create Case
                </>
              )}
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}

export default RecoveryOnboarding;
