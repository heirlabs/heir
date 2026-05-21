import React, { useState, useEffect, useRef } from 'react';
import { User, Users, Shield, DollarSign, Plus, Trash2, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';

const INITIAL_FORM_DATA = {
  // Grantor/Settlor Information
  grantor: {
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    address: '',
    city: '',
    state: '',
    country: '',
    maritalStatus: 'single'
  },
  
  // Trust Details
  trustDetails: {
    name: '',
    type: 'revocable', // revocable, irrevocable
    purpose: '',
    effectiveDate: ''
  },
  
  // Initial Trustee (usually the grantor for revocable trusts)
  trustee: {
    firstName: '',
    lastName: '',
    relationship: '',
    address: '',
    phone: '',
    email: '',
    isSelfTrustee: true
  },
  
  // Successor Trustee
  successorTrustee: {
    firstName: '',
    lastName: '',
    relationship: '',
    address: '',
    phone: '',
    email: ''
  },
  
  // Beneficiaries
  beneficiaries: [],
  
  // Trust Assets
  assets: [],
  
  // Distribution Rules
  distributionRules: {
    type: 'immediate', // immediate, age_based, milestone
    ageThreshold: 25,
    milestones: [],
    specialConditions: ''
  },
  
  // Special Provisions
  specialProvisions: '',
  
  // Spendthrift Clause
  includeSpendthrift: true,
  
  // Amendment/Revocation
  canAmend: true,
  canRevoke: true
};

const TRUST_TYPES = [
  { value: 'revocable', label: 'Revocable Living Trust', description: 'Can be modified or revoked during your lifetime' },
  { value: 'irrevocable', label: 'Irrevocable Trust', description: 'Cannot be changed once established, offers tax benefits' }
];

const DISTRIBUTION_TYPES = [
  { value: 'immediate', label: 'Immediate Distribution', description: 'Assets distributed upon your passing' },
  { value: 'age_based', label: 'Age-Based Distribution', description: 'Beneficiaries receive at specified ages' },
  { value: 'milestone', label: 'Milestone-Based', description: 'Distribution upon achieving goals (graduation, marriage, etc.)' }
];

function TrustTemplate({ 
  initialData = null, 
  profile = null, 
  jurisdictionRules = null,
  onDataChange,
  readOnly = false 
}) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState({});
  const [expandedSections, setExpandedSections] = useState({
    grantor: true,
    trustDetails: true,
    trustee: true,
    beneficiaries: true,
    assets: false,
    distribution: false,
    provisions: false
  });
  
  const isInitialized = useRef(false);

  // Initialize form ONCE on mount
  useEffect(() => {
    if (isInitialized.current) return;
    
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({ ...INITIAL_FORM_DATA, ...initialData });
      isInitialized.current = true;
    } else if (profile && (profile.firstName || profile.lastName)) {
      setFormData(prev => ({
        ...prev,
        grantor: {
          ...prev.grantor,
          firstName: profile.firstName || '',
          lastName: profile.lastName || '',
          address: profile.address || '',
          city: profile.city || '',
          state: profile.state || '',
          country: profile.country || ''
        },
        trustee: {
          ...prev.trustee,
          firstName: profile.firstName || '',
          lastName: profile.lastName || '',
          isSelfTrustee: true
        }
      }));
      isInitialized.current = true;
    }
  }, []);

  const updateField = (section, field, value) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = {
        ...prev,
        [section]: typeof prev[section] === 'object' && !Array.isArray(prev[section])
          ? { ...prev[section], [field]: value }
          : value
      };
      onDataChange?.(newData);
      return newData;
    });
  };

  const addBeneficiary = () => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = {
        ...prev,
        beneficiaries: [
          ...prev.beneficiaries,
          {
            id: Date.now(),
            firstName: '',
            lastName: '',
            relationship: '',
            percentage: 0,
            isPrimary: prev.beneficiaries.length === 0
          }
        ]
      };
      onDataChange?.(newData);
      return newData;
    });
  };

  const updateBeneficiary = (id, field, value) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = {
        ...prev,
        beneficiaries: prev.beneficiaries.map(b =>
          b.id === id ? { ...b, [field]: value } : b
        )
      };
      onDataChange?.(newData);
      return newData;
    });
  };

  const removeBeneficiary = (id) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = {
        ...prev,
        beneficiaries: prev.beneficiaries.filter(b => b.id !== id)
      };
      onDataChange?.(newData);
      return newData;
    });
  };

  const addAsset = () => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = {
        ...prev,
        assets: [
          ...prev.assets,
          {
            id: Date.now(),
            type: 'real_estate',
            description: '',
            estimatedValue: '',
            beneficiaryId: null
          }
        ]
      };
      onDataChange?.(newData);
      return newData;
    });
  };

  const updateAsset = (id, field, value) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = {
        ...prev,
        assets: prev.assets.map(a =>
          a.id === id ? { ...a, [field]: value } : a
        )
      };
      onDataChange?.(newData);
      return newData;
    });
  };

  const removeAsset = (id) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = {
        ...prev,
        assets: prev.assets.filter(a => a.id !== id)
      };
      onDataChange?.(newData);
      return newData;
    });
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const totalPercentage = formData.beneficiaries.reduce(
    (sum, b) => sum + (parseFloat(b.percentage) || 0),
    0
  );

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

  const SectionHeader = ({ title, icon: Icon, section }) => (
    <button
      onClick={() => toggleSection(section)}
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
        marginBottom: expandedSections[section] ? '1rem' : 0
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Icon size={20} color="#4caf50" />
        <span style={{ color: 'var(--color-text)', fontWeight: '500', fontSize: '1.05rem' }}>{title}</span>
      </div>
      {expandedSections[section] ? <ChevronUp size={20} color="var(--color-text-muted)" /> : <ChevronDown size={20} color="var(--color-text-muted)" />}
    </button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Trust Type Selection */}
      <div style={{ background: 'rgba(76, 175, 80, 0.05)', borderRadius: '12px', padding: '1.25rem', border: '1px solid rgba(76, 175, 80, 0.2)' }}>
        <h3 style={{ marginBottom: '1rem', color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield size={20} color="#4caf50" /> Trust Type
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
          {TRUST_TYPES.map(type => (
            <div
              key={type.value}
              onClick={() => !readOnly && updateField('trustDetails', 'type', type.value)}
              style={{
                background: formData.trustDetails.type === type.value 
                  ? 'rgba(76, 175, 80, 0.15)' 
                  : 'var(--color-surface)',
                border: formData.trustDetails.type === type.value 
                  ? '2px solid #4caf50' 
                  : '1px solid var(--color-border)',
                borderRadius: '10px',
                padding: '1rem',
                cursor: readOnly ? 'default' : 'pointer',
                transition: 'all 0.2s'
              }}
            >
              <h4 style={{ marginBottom: '0.35rem', color: 'var(--color-text)' }}>{type.label}</h4>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0, color: 'var(--color-text)' }}>{type.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Grantor Information */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader title="Grantor Information" icon={User} section="grantor" />
        
        {expandedSections.grantor && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>First Name *</label>
              <input
                type="text"
                value={formData.grantor.firstName}
                onChange={(e) => updateField('grantor', 'firstName', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>Last Name *</label>
              <input
                type="text"
                value={formData.grantor.lastName}
                onChange={(e) => updateField('grantor', 'lastName', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Address *</label>
              <input
                type="text"
                value={formData.grantor.address}
                onChange={(e) => updateField('grantor', 'address', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>City</label>
              <input
                type="text"
                value={formData.grantor.city}
                onChange={(e) => updateField('grantor', 'city', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>State</label>
              <input
                type="text"
                value={formData.grantor.state}
                onChange={(e) => updateField('grantor', 'state', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
          </div>
        )}
      </div>

      {/* Trustee */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader title="Trustee" icon={Shield} section="trustee" />
        
        {expandedSections.trustee && (
          <>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: readOnly ? 'default' : 'pointer', color: 'var(--color-text)' }}>
                <input
                  type="checkbox"
                  checked={formData.trustee.isSelfTrustee}
                  onChange={(e) => {
                    if (readOnly) return;
                    const isSelf = e.target.checked;
                    setFormData(prev => ({
                      ...prev,
                      trustee: isSelf ? {
                        ...prev.trustee,
                        firstName: prev.grantor.firstName,
                        lastName: prev.grantor.lastName,
                        isSelfTrustee: true
                      } : {
                        ...prev.trustee,
                        firstName: '',
                        lastName: '',
                        isSelfTrustee: false
                      }
                    }));
                  }}
                  disabled={readOnly}
                />
                I will serve as the initial trustee
              </label>
            </div>
            
            {!formData.trustee.isSelfTrustee && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={labelStyle}>First Name *</label>
                  <input
                    type="text"
                    value={formData.trustee.firstName}
                    onChange={(e) => updateField('trustee', 'firstName', e.target.value)}
                    style={inputStyle}
                    disabled={readOnly}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Last Name *</label>
                  <input
                    type="text"
                    value={formData.trustee.lastName}
                    onChange={(e) => updateField('trustee', 'lastName', e.target.value)}
                    style={inputStyle}
                    disabled={readOnly}
                  />
                </div>
              </div>
            )}
            
            <h4 style={{ marginTop: '1.5rem', marginBottom: '1rem', color: 'var(--color-text)' }}>Successor Trustee *</h4>
            <p style={{ opacity: 0.6, marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--color-text)' }}>
              This person will manage the trust if you become incapacitated or pass away.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>First Name *</label>
                <input
                  type="text"
                  value={formData.successorTrustee.firstName}
                  onChange={(e) => updateField('successorTrustee', 'firstName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Last Name *</label>
                <input
                  type="text"
                  value={formData.successorTrustee.lastName}
                  onChange={(e) => updateField('successorTrustee', 'lastName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Relationship</label>
                <input
                  type="text"
                  value={formData.successorTrustee.relationship}
                  onChange={(e) => updateField('successorTrustee', 'relationship', e.target.value)}
                  placeholder="e.g., Spouse, Child"
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Email</label>
                <input
                  type="email"
                  value={formData.successorTrustee.email}
                  onChange={(e) => updateField('successorTrustee', 'email', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Beneficiaries */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader title="Beneficiaries" icon={Users} section="beneficiaries" />
        
        {expandedSections.beneficiaries && (
          <>
            {totalPercentage !== 100 && formData.beneficiaries.length > 0 && (
              <div style={{
                background: 'rgba(255, 152, 0, 0.1)',
                border: '1px solid rgba(255, 152, 0, 0.3)',
                borderRadius: '8px',
                padding: '0.75rem',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <AlertCircle size={16} color="#ff9800" />
                <span style={{ color: '#ff9800', fontSize: '0.9rem' }}>
                  Total percentage is {totalPercentage}%. It should equal 100%.
                </span>
              </div>
            )}
            
            {formData.beneficiaries.map((beneficiary, index) => (
              <div key={beneficiary.id} style={{
                background: 'var(--color-surface)',
                borderRadius: '8px',
                padding: '1rem',
                marginBottom: '1rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <span style={{ color: 'var(--color-text)', fontWeight: '500' }}>Beneficiary {index + 1}</span>
                  {!readOnly && (
                    <button
                      onClick={() => removeBeneficiary(beneficiary.id)}
                      style={{
                        background: 'rgba(255, 107, 107, 0.1)',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '0.4rem',
                        cursor: 'pointer',
                        color: '#ff6b6b'
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={labelStyle}>First Name *</label>
                    <input
                      type="text"
                      value={beneficiary.firstName}
                      onChange={(e) => updateBeneficiary(beneficiary.id, 'firstName', e.target.value)}
                      style={inputStyle}
                      disabled={readOnly}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Last Name *</label>
                    <input
                      type="text"
                      value={beneficiary.lastName}
                      onChange={(e) => updateBeneficiary(beneficiary.id, 'lastName', e.target.value)}
                      style={inputStyle}
                      disabled={readOnly}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Relationship</label>
                    <input
                      type="text"
                      value={beneficiary.relationship}
                      onChange={(e) => updateBeneficiary(beneficiary.id, 'relationship', e.target.value)}
                      style={inputStyle}
                      disabled={readOnly}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Percentage (%)*</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={beneficiary.percentage}
                      onChange={(e) => updateBeneficiary(beneficiary.id, 'percentage', e.target.value)}
                      style={inputStyle}
                      disabled={readOnly}
                    />
                  </div>
                </div>
              </div>
            ))}
            
            {!readOnly && (
              <button
                onClick={addBeneficiary}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'rgba(76, 175, 80, 0.1)',
                  border: '1px dashed rgba(76, 175, 80, 0.3)',
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  color: '#4caf50',
                  cursor: 'pointer',
                  width: '100%',
                  justifyContent: 'center'
                }}
              >
                <Plus size={18} /> Add Beneficiary
              </button>
            )}
          </>
        )}
      </div>

      {/* Distribution Rules */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader title="Distribution Rules" icon={DollarSign} section="distribution" />
        
        {expandedSections.distribution && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
              {DISTRIBUTION_TYPES.map(type => (
                <div
                  key={type.value}
                  onClick={() => !readOnly && setFormData(prev => ({
                    ...prev,
                    distributionRules: { ...prev.distributionRules, type: type.value }
                  }))}
                  style={{
                    background: formData.distributionRules.type === type.value 
                      ? 'rgba(76, 175, 80, 0.15)' 
                      : 'var(--color-surface)',
                    border: formData.distributionRules.type === type.value 
                      ? '2px solid #4caf50' 
                      : '1px solid var(--color-border)',
                    borderRadius: '10px',
                    padding: '1rem',
                    cursor: readOnly ? 'default' : 'pointer'
                  }}
                >
                  <h4 style={{ marginBottom: '0.35rem', color: 'var(--color-text)' }}>{type.label}</h4>
                  <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0, color: 'var(--color-text)' }}>{type.description}</p>
                </div>
              ))}
            </div>
            
            {formData.distributionRules.type === 'age_based' && (
              <div style={{ marginTop: '1rem' }}>
                <label style={labelStyle}>Distribution Age</label>
                <input
                  type="number"
                  min="18"
                  max="65"
                  value={formData.distributionRules.ageThreshold}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    distributionRules: { ...prev.distributionRules, ageThreshold: e.target.value }
                  }))}
                  style={{ ...inputStyle, maxWidth: '150px' }}
                  disabled={readOnly}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Special Provisions */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader title="Special Provisions" icon={Shield} section="provisions" />
        
        {expandedSections.provisions && (
          <>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: readOnly ? 'default' : 'pointer', color: 'var(--color-text)', marginBottom: '0.5rem' }}>
                <input
                  type="checkbox"
                  checked={formData.includeSpendthrift}
                  onChange={(e) => !readOnly && setFormData(prev => ({ ...prev, includeSpendthrift: e.target.checked }))}
                  disabled={readOnly}
                />
                Include Spendthrift Clause (protects assets from creditors)
              </label>
            </div>
            
            <div>
              <label style={labelStyle}>Additional Instructions</label>
              <textarea
                value={formData.specialProvisions}
                onChange={(e) => !readOnly && setFormData(prev => ({ ...prev, specialProvisions: e.target.value }))}
                placeholder="Any special instructions or conditions..."
                rows={4}
                style={{
                  ...inputStyle,
                  resize: 'vertical',
                  minHeight: '100px'
                }}
                disabled={readOnly}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default TrustTemplate;
export { INITIAL_FORM_DATA as TRUST_FORM_DEFAULTS };

