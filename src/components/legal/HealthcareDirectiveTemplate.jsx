import React, { useState, useMemo } from 'react';
import { User, Heart, ChevronDown, ChevronUp, AlertTriangle, Check } from 'lucide-react';

const INITIAL_FORM_DATA = {
  // Principal Information
  principal: {
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    address: '',
    city: '',
    state: '',
    country: ''
  },
  
  // Healthcare Agent
  healthcareAgent: {
    firstName: '',
    lastName: '',
    relationship: '',
    phone: '',
    email: '',
    address: ''
  },
  
  // Alternate Healthcare Agent
  alternateAgent: {
    firstName: '',
    lastName: '',
    relationship: '',
    phone: '',
    email: ''
  },
  
  // Life-Sustaining Treatment Preferences
  lifeSustainingTreatment: {
    preference: 'comfort_care', // full_treatment, limited_treatment, comfort_care
    specificInstructions: ''
  },
  
  // Specific Medical Decisions
  medicalDecisions: {
    cpr: 'allow', // allow, do_not_allow, agent_decides
    ventilator: 'limited', // allow, limited, do_not_allow, agent_decides
    feedingTube: 'limited', // allow, limited, do_not_allow, agent_decides
    dialysis: 'agent_decides', // allow, do_not_allow, agent_decides
    antibiotics: 'allow', // allow, limited, do_not_allow, agent_decides
    painManagement: 'maximum', // maximum, moderate, minimal
    organDonation: 'yes', // yes, no, limited
    tissueAndEyeDonation: 'yes' // yes, no
  },
  
  // Conditions for Directive to Apply
  activationConditions: {
    terminalIllness: true,
    permanentUnconscious: true,
    endStageCondition: true,
    advancedDementia: false
  },
  
  // Personal Values & Wishes
  personalValues: {
    qualityOfLife: '',
    religiousBeliefs: '',
    additionalWishes: ''
  },
  
  // HIPAA Authorization
  hipaaRelease: true,
  
  // Witness Requirements
  witnessCount: 2,
  notarizationRequired: false
};

const TREATMENT_OPTIONS = [
  { 
    value: 'full_treatment', 
    label: 'Full Treatment', 
    description: 'Use all available medical interventions to prolong life',
    color: '#4caf50'
  },
  { 
    value: 'limited_treatment', 
    label: 'Limited Treatment', 
    description: 'Attempt treatment, but stop if no improvement',
    color: '#ff9800'
  },
  { 
    value: 'comfort_care', 
    label: 'Comfort Care Only', 
    description: 'Focus on pain relief and comfort, not prolonging life',
    color: '#e91e63'
  }
];

const DECISION_OPTIONS = [
  { value: 'allow', label: 'Allow' },
  { value: 'limited', label: 'Limited Trial' },
  { value: 'do_not_allow', label: 'Do Not Allow' },
  { value: 'agent_decides', label: 'Agent Decides' }
];

const buildInitialFormData = ({ initialData, profile }) => {
  if (initialData && Object.keys(initialData).length > 0) {
    return { ...INITIAL_FORM_DATA, ...initialData };
  }

  if (profile && (profile.firstName || profile.lastName)) {
    return {
      ...INITIAL_FORM_DATA,
      principal: {
        ...INITIAL_FORM_DATA.principal,
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        address: profile.address || '',
        city: profile.city || '',
        state: profile.state || '',
        country: profile.country || ''
      }
    };
  }

  return INITIAL_FORM_DATA;
};

const applyJurisdictionRules = (data, jurisdictionRules) => {
  if (!jurisdictionRules) return data;
  return {
    ...data,
    witnessCount: jurisdictionRules.witnessCount || 2,
    notarizationRequired: jurisdictionRules.notarizationRequired || false
  };
};

const SectionHeader = ({ title, icon: Icon, section, isExpanded, onToggle }) => (
  <button
    onClick={() => onToggle(section)}
    style={{
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      background: 'var(--color-surface)',
      border: 'none',
      borderRadius: '8px',
      padding: '1rem',
      cursor: 'pointer',
      marginBottom: isExpanded ? '1rem' : 0
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      <Icon size={20} color="#e91e63" />
      <span style={{ color: 'var(--color-text)', fontWeight: '500', fontSize: '1.05rem' }}>{title}</span>
    </div>
    {isExpanded ? <ChevronUp size={20} color="var(--color-text-muted)" /> : <ChevronDown size={20} color="var(--color-text-muted)" />}
  </button>
);

function HealthcareDirectiveTemplate({ 
  initialData = null, 
  profile = null, 
  jurisdictionRules = null,
  onDataChange,
  readOnly = false 
}) {
  const [formData, setFormData] = useState(() => buildInitialFormData({ initialData, profile }));
  const [expandedSections, setExpandedSections] = useState({
    principal: true,
    agent: true,
    treatment: true,
    decisions: false,
    values: false,
    hipaa: false
  });

  const resolvedFormData = useMemo(
    () => applyJurisdictionRules(formData, jurisdictionRules),
    [formData, jurisdictionRules]
  );

  const updateField = (section, field, value) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = applyJurisdictionRules({
        ...prev,
        [section]: typeof prev[section] === 'object' && !Array.isArray(prev[section])
          ? { ...prev[section], [field]: value }
          : value
      }, jurisdictionRules);
      onDataChange?.(newData);
      return newData;
    });
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const inputStyle = {
    width: '100%',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    outline: 'none'
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '0.5rem',
    fontSize: '0.85rem',
    color: 'var(--color-text)'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Important Notice */}
      <div style={{
        background: 'rgba(233, 30, 99, 0.1)',
        border: '1px solid rgba(233, 30, 99, 0.3)',
        borderRadius: '12px',
        padding: '1.25rem',
        display: 'flex',
        gap: '1rem'
      }}>
        <AlertTriangle size={24} color="#e91e63" style={{ flexShrink: 0, marginTop: '0.1rem' }} />
        <div>
          <h4 style={{ color: '#e91e63', marginBottom: '0.5rem' }}>Important Information</h4>
          <p style={{ opacity: 0.8, margin: 0, fontSize: '0.9rem', lineHeight: '1.5', color: 'var(--color-text)' }}>
            This Healthcare Directive (also known as a Living Will or Advance Directive) documents your 
            wishes for medical treatment if you become unable to communicate them yourself. 
            Discuss these decisions with your healthcare agent, family, and physician.
          </p>
        </div>
      </div>

      {/* Principal Information */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader
          title="Your Information"
          icon={User}
          section="principal"
          isExpanded={expandedSections.principal}
          onToggle={toggleSection}
        />
        
        {expandedSections.principal && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>First Name *</label>
              <input
                type="text"
                value={resolvedFormData.principal.firstName}
                onChange={(e) => updateField('principal', 'firstName', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>Last Name *</label>
              <input
                type="text"
                value={resolvedFormData.principal.lastName}
                onChange={(e) => updateField('principal', 'lastName', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>Date of Birth *</label>
              <input
                type="date"
                value={resolvedFormData.principal.dateOfBirth}
                onChange={(e) => updateField('principal', 'dateOfBirth', e.target.value)}
                style={{ ...inputStyle, colorScheme: 'dark' }}
                disabled={readOnly}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Address *</label>
              <input
                type="text"
                value={resolvedFormData.principal.address}
                onChange={(e) => updateField('principal', 'address', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
          </div>
        )}
      </div>

      {/* Healthcare Agent */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader
          title="Healthcare Agent (Proxy)"
          icon={User}
          section="agent"
          isExpanded={expandedSections.agent}
          onToggle={toggleSection}
        />
        
        {expandedSections.agent && (
          <>
            <p style={{ opacity: 0.6, marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--color-text)' }}>
              This person will make healthcare decisions on your behalf if you cannot communicate.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>First Name *</label>
                <input
                  type="text"
                  value={resolvedFormData.healthcareAgent.firstName}
                  onChange={(e) => updateField('healthcareAgent', 'firstName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Last Name *</label>
                <input
                  type="text"
                  value={resolvedFormData.healthcareAgent.lastName}
                  onChange={(e) => updateField('healthcareAgent', 'lastName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Relationship</label>
                <input
                  type="text"
                  value={resolvedFormData.healthcareAgent.relationship}
                  onChange={(e) => updateField('healthcareAgent', 'relationship', e.target.value)}
                  placeholder="e.g., Spouse, Child, Friend"
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Phone *</label>
                <input
                  type="tel"
                  value={resolvedFormData.healthcareAgent.phone}
                  onChange={(e) => updateField('healthcareAgent', 'phone', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Email</label>
                <input
                  type="email"
                  value={resolvedFormData.healthcareAgent.email}
                  onChange={(e) => updateField('healthcareAgent', 'email', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
            </div>
            
            <h4 style={{ marginTop: '1.5rem', marginBottom: '1rem', color: 'var(--color-text)' }}>Alternate Agent</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>First Name</label>
                <input
                  type="text"
                  value={resolvedFormData.alternateAgent.firstName}
                  onChange={(e) => updateField('alternateAgent', 'firstName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Last Name</label>
                <input
                  type="text"
                  value={resolvedFormData.alternateAgent.lastName}
                  onChange={(e) => updateField('alternateAgent', 'lastName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Phone</label>
                <input
                  type="tel"
                  value={resolvedFormData.alternateAgent.phone}
                  onChange={(e) => updateField('alternateAgent', 'phone', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Treatment Preferences */}
      <div style={{ background: 'rgba(233, 30, 99, 0.05)', borderRadius: '12px', padding: '1.25rem', border: '1px solid rgba(233, 30, 99, 0.2)' }}>
        <SectionHeader
          title="Life-Sustaining Treatment Preference"
          icon={Heart}
          section="treatment"
          isExpanded={expandedSections.treatment}
          onToggle={toggleSection}
        />
        
        {expandedSections.treatment && (
          <>
            <p style={{ opacity: 0.7, marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--color-text)' }}>
              If I have a terminal condition or am permanently unconscious, my general preference is:
            </p>
            <div style={{ display: 'grid', gap: '1rem', marginBottom: '1rem' }}>
              {TREATMENT_OPTIONS.map(option => (
                <div
                  key={option.value}
                  onClick={() => !readOnly && setFormData(prev => ({
                    ...prev,
                    lifeSustainingTreatment: { ...prev.lifeSustainingTreatment, preference: option.value }
                  }))}
                  style={{
                    background: resolvedFormData.lifeSustainingTreatment.preference === option.value 
                      ? `${option.color}20` 
                      : 'var(--color-surface)',
                    border: resolvedFormData.lifeSustainingTreatment.preference === option.value 
                      ? `2px solid ${option.color}` 
                      : '1px solid var(--color-border)',
                    borderRadius: '10px',
                    padding: '1rem',
                    cursor: readOnly ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    border: `2px solid ${resolvedFormData.lifeSustainingTreatment.preference === option.value ? option.color : 'var(--color-border)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {resolvedFormData.lifeSustainingTreatment.preference === option.value && (
                      <Check size={14} color={option.color} />
                    )}
                  </div>
                  <div>
                    <h4 style={{ marginBottom: '0.25rem', color: 'var(--color-text)' }}>{option.label}</h4>
                    <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0, color: 'var(--color-text)' }}>{option.description}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <div style={{ marginTop: '1rem' }}>
              <label style={labelStyle}>Conditions When This Applies</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {[
                  { key: 'terminalIllness', label: 'Terminal illness with no chance of recovery' },
                  { key: 'permanentUnconscious', label: 'Permanent unconsciousness (coma, vegetative state)' },
                  { key: 'endStageCondition', label: 'End-stage condition (organ failure)' },
                  { key: 'advancedDementia', label: 'Advanced dementia with inability to recognize family' }
                ].map(condition => (
                  <label key={condition.key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: readOnly ? 'default' : 'pointer', color: 'var(--color-text)' }}>
                    <input
                      type="checkbox"
                      checked={resolvedFormData.activationConditions[condition.key]}
                      onChange={() => !readOnly && setFormData(prev => ({
                        ...prev,
                        activationConditions: {
                          ...prev.activationConditions,
                          [condition.key]: !prev.activationConditions[condition.key]
                        }
                      }))}
                      disabled={readOnly}
                    />
                    {condition.label}
                  </label>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Specific Medical Decisions */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader
          title="Specific Medical Decisions"
          icon={Heart}
          section="decisions"
          isExpanded={expandedSections.decisions}
          onToggle={toggleSection}
        />
        
        {expandedSections.decisions && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {[
              { key: 'cpr', label: 'CPR (Cardiopulmonary Resuscitation)', description: 'Chest compressions and breathing support if heart stops' },
              { key: 'ventilator', label: 'Mechanical Ventilation', description: 'Machine to breathe for you' },
              { key: 'feedingTube', label: 'Artificial Nutrition/Hydration', description: 'Feeding tube or IV fluids' },
              { key: 'dialysis', label: 'Dialysis', description: 'Machine to filter blood if kidneys fail' },
              { key: 'antibiotics', label: 'Antibiotics', description: 'Medication to fight infections' }
            ].map(treatment => (
              <div key={treatment.key} style={{
                background: 'var(--color-surface)',
                borderRadius: '8px',
                padding: '1rem'
              }}>
                <div style={{ marginBottom: '0.5rem' }}>
                  <h4 style={{ color: 'var(--color-text)', marginBottom: '0.25rem' }}>{treatment.label}</h4>
                  <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0, color: 'var(--color-text)' }}>{treatment.description}</p>
                </div>
                <select
                  value={resolvedFormData.medicalDecisions[treatment.key]}
                  onChange={(e) => !readOnly && setFormData(prev => ({
                    ...prev,
                    medicalDecisions: { ...prev.medicalDecisions, [treatment.key]: e.target.value }
                  }))}
                  style={{ ...inputStyle, maxWidth: '200px' }}
                  disabled={readOnly}
                >
                  {DECISION_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            ))}
            
            <div style={{
              background: 'var(--color-surface)',
              borderRadius: '8px',
              padding: '1rem'
            }}>
              <h4 style={{ color: 'var(--color-text)', marginBottom: '0.5rem' }}>Pain Management</h4>
              <select
                value={resolvedFormData.medicalDecisions.painManagement}
                onChange={(e) => !readOnly && setFormData(prev => ({
                  ...prev,
                  medicalDecisions: { ...prev.medicalDecisions, painManagement: e.target.value }
                }))}
                style={{ ...inputStyle, maxWidth: '200px' }}
                disabled={readOnly}
              >
                <option value="maximum">Maximum Comfort (may affect alertness)</option>
                <option value="moderate">Moderate (balance comfort and alertness)</option>
                <option value="minimal">Minimal (preserve alertness)</option>
              </select>
            </div>
            
            <div style={{
              background: 'var(--color-surface)',
              borderRadius: '8px',
              padding: '1rem'
            }}>
              <h4 style={{ color: 'var(--color-text)', marginBottom: '0.5rem' }}>Organ Donation</h4>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                {[
                  { value: 'yes', label: 'Yes, donate any needed organs' },
                  { value: 'limited', label: 'Yes, with limitations' },
                  { value: 'no', label: 'No organ donation' }
                ].map(opt => (
                  <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: readOnly ? 'default' : 'pointer', color: 'var(--color-text)' }}>
                    <input
                      type="radio"
                      name="organDonation"
                      value={opt.value}
                      checked={resolvedFormData.medicalDecisions.organDonation === opt.value}
                      onChange={(e) => !readOnly && setFormData(prev => ({
                        ...prev,
                        medicalDecisions: { ...prev.medicalDecisions, organDonation: e.target.value }
                      }))}
                      disabled={readOnly}
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Personal Values */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader
          title="Personal Values & Wishes"
          icon={Heart}
          section="values"
          isExpanded={expandedSections.values}
          onToggle={toggleSection}
        />
        
        {expandedSections.values && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>What matters most to you about quality of life?</label>
              <textarea
                value={resolvedFormData.personalValues.qualityOfLife}
                onChange={(e) => !readOnly && setFormData(prev => ({
                  ...prev,
                  personalValues: { ...prev.personalValues, qualityOfLife: e.target.value }
                }))}
                placeholder="e.g., Being able to recognize family, communicating, independence..."
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                disabled={readOnly}
              />
            </div>
            
            <div>
              <label style={labelStyle}>Religious or spiritual beliefs to consider</label>
              <textarea
                value={resolvedFormData.personalValues.religiousBeliefs}
                onChange={(e) => !readOnly && setFormData(prev => ({
                  ...prev,
                  personalValues: { ...prev.personalValues, religiousBeliefs: e.target.value }
                }))}
                placeholder="Any religious or cultural practices that should guide decisions..."
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                disabled={readOnly}
              />
            </div>
            
            <div>
              <label style={labelStyle}>Additional wishes</label>
              <textarea
                value={resolvedFormData.personalValues.additionalWishes}
                onChange={(e) => !readOnly && setFormData(prev => ({
                  ...prev,
                  personalValues: { ...prev.personalValues, additionalWishes: e.target.value }
                }))}
                placeholder="Any other instructions for your healthcare agent or medical team..."
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                disabled={readOnly}
              />
            </div>
          </div>
        )}
      </div>

      {/* HIPAA Release */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader
          title="HIPAA Authorization"
          icon={User}
          section="hipaa"
          isExpanded={expandedSections.hipaa}
          onToggle={toggleSection}
        />
        
        {expandedSections.hipaa && (
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: readOnly ? 'default' : 'pointer', color: 'var(--color-text)' }}>
            <input
              type="checkbox"
              checked={resolvedFormData.hipaaRelease}
              onChange={() => !readOnly && setFormData(prev => ({ ...prev, hipaaRelease: !prev.hipaaRelease }))}
              disabled={readOnly}
              style={{ marginTop: '0.25rem' }}
            />
            <div>
              <span style={{ fontWeight: '500' }}>Authorize Release of Medical Information</span>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, marginTop: '0.25rem' }}>
                I authorize healthcare providers to release my medical information to my healthcare agent 
                and anyone involved in my care. This complies with HIPAA privacy regulations.
              </p>
            </div>
          </label>
        )}
      </div>
    </div>
  );
}

export default HealthcareDirectiveTemplate;

