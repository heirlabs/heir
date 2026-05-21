import React, { useState, useEffect, useRef } from 'react';
import { User, Users, Home, DollarSign, Shield, AlertCircle, Plus, Trash2, ChevronDown, ChevronUp, Link2 } from 'lucide-react';
import EstateSelector from './EstateSelector';

const INITIAL_FORM_DATA = {
  // Testator Information
  testator: {
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    address: '',
    city: '',
    state: '',
    country: '',
    maritalStatus: 'single' // single, married, divorced, widowed
  },
  
  // Executor
  executor: {
    firstName: '',
    lastName: '',
    relationship: '',
    address: '',
    phone: '',
    email: ''
  },
  
  // Alternate Executor
  alternateExecutor: {
    firstName: '',
    lastName: '',
    relationship: '',
    address: '',
    phone: '',
    email: ''
  },
  
  // Linked Estate (instead of manual entry)
  linkedEstate: null,
  
  // Beneficiaries (populated from linked estate)
  beneficiaries: [],
  
  // Guardians (for minor children)
  guardians: {
    primary: {
      firstName: '',
      lastName: '',
      relationship: '',
      address: ''
    },
    alternate: {
      firstName: '',
      lastName: '',
      relationship: '',
      address: ''
    }
  },
  hasMinorChildren: false,
  
  // Assets (populated from linked estate)
  assets: [],
  
  // Special Instructions
  specialInstructions: '',
  
  // Witness Requirements (auto-filled based on jurisdiction)
  witnessCount: 2,
  notarizationRequired: false
};

const MARITAL_STATUS_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'divorced', label: 'Divorced' },
  { value: 'widowed', label: 'Widowed' }
];

function WillTemplate({ 
  initialData = null, 
  profile = null, 
  jurisdictionRules = null,
  onDataChange,
  readOnly = false 
}) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState({});
  const [expandedSections, setExpandedSections] = useState({
    testator: true,
    executor: true,
    beneficiaries: true,
    guardians: false,
    assets: false,
    special: false
  });
  
  // Track initialization state
  const isInitialized = useRef(false);

  // Initialize form ONCE on mount with initialData or profile
  useEffect(() => {
    if (isInitialized.current) return;
    
    if (initialData && Object.keys(initialData).length > 0) {
      // Loading existing document
      setFormData({ ...INITIAL_FORM_DATA, ...initialData });
      isInitialized.current = true;
    } else if (profile && (profile.firstName || profile.lastName)) {
      // Auto-fill from profile
      setFormData(prev => ({
        ...prev,
        testator: {
          ...prev.testator,
          firstName: profile.firstName || '',
          lastName: profile.lastName || '',
          address: profile.address || '',
          city: profile.city || '',
          state: profile.state || '',
          country: profile.country || ''
        }
      }));
      isInitialized.current = true;
    }
  }, []); // Empty deps - only run on mount

  // Apply jurisdiction rules (separate from initialization)
  useEffect(() => {
    if (jurisdictionRules) {
      setFormData(prev => ({
        ...prev,
        witnessCount: jurisdictionRules.witnessCount || 2,
        notarizationRequired: jurisdictionRules.notarizationRequired || false
      }));
    }
  }, [jurisdictionRules]);

  const updateField = (section, field, value) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = {
        ...prev,
        [section]: typeof prev[section] === 'object' && !Array.isArray(prev[section])
          ? { ...prev[section], [field]: value }
          : value
      };
      // Notify parent of the change
      onDataChange?.(newData);
      return newData;
    });
    // Clear error on change
    if (errors[`${section}.${field}`]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[`${section}.${field}`];
        return newErrors;
      });
    }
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
            specificAssets: []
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
            type: 'real_estate', // real_estate, vehicle, bank_account, investment, crypto, other
            description: '',
            value: '',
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
    outline: 'none',
    transition: 'border-color 0.2s'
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
        <Icon size={20} color="#cfb53b" />
        <span style={{ color: 'var(--color-text)', fontWeight: '500', fontSize: '1.05rem' }}>{title}</span>
      </div>
      {expandedSections[section] ? <ChevronUp size={20} color="var(--color-text-muted)" /> : <ChevronDown size={20} color="var(--color-text-muted)" />}
    </button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Testator Information */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader title="Your Information (Testator)" icon={User} section="testator" />
        
        {expandedSections.testator && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>First Name *</label>
              <input
                type="text"
                value={formData.testator.firstName}
                onChange={(e) => updateField('testator', 'firstName', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>Last Name *</label>
              <input
                type="text"
                value={formData.testator.lastName}
                onChange={(e) => updateField('testator', 'lastName', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>Date of Birth *</label>
              <input
                type="date"
                value={formData.testator.dateOfBirth}
                onChange={(e) => updateField('testator', 'dateOfBirth', e.target.value)}
                style={{ ...inputStyle, colorScheme: 'dark' }}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>Marital Status *</label>
              <select
                value={formData.testator.maritalStatus}
                onChange={(e) => updateField('testator', 'maritalStatus', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              >
                {MARITAL_STATUS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>Address *</label>
              <input
                type="text"
                value={formData.testator.address}
                onChange={(e) => updateField('testator', 'address', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>City *</label>
              <input
                type="text"
                value={formData.testator.city}
                onChange={(e) => updateField('testator', 'city', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>State/Province *</label>
              <input
                type="text"
                value={formData.testator.state}
                onChange={(e) => updateField('testator', 'state', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>Country *</label>
              <input
                type="text"
                value={formData.testator.country}
                onChange={(e) => updateField('testator', 'country', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
          </div>
        )}
      </div>

      {/* Executor */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader title="Executor" icon={Shield} section="executor" />
        
        {expandedSections.executor && (
          <>
            <p style={{ opacity: 0.6, marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--color-text)' }}>
              The executor is responsible for carrying out the instructions in your will.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>First Name *</label>
                <input
                  type="text"
                  value={formData.executor.firstName}
                  onChange={(e) => updateField('executor', 'firstName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Last Name *</label>
                <input
                  type="text"
                  value={formData.executor.lastName}
                  onChange={(e) => updateField('executor', 'lastName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Relationship</label>
                <input
                  type="text"
                  value={formData.executor.relationship}
                  onChange={(e) => updateField('executor', 'relationship', e.target.value)}
                  placeholder="e.g., Spouse, Child, Friend"
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Email</label>
                <input
                  type="email"
                  value={formData.executor.email}
                  onChange={(e) => updateField('executor', 'email', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Phone</label>
                <input
                  type="tel"
                  value={formData.executor.phone}
                  onChange={(e) => updateField('executor', 'phone', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Link Estate - Beneficiaries & Assets */}
      {!readOnly && (
        <EstateSelector
          selectedEstate={formData.linkedEstate}
          documentType="will"
          onEstateSelect={(estate) => {
            // Map estate beneficiaries to form format
            const mappedBeneficiaries = estate.beneficiaries.map((b, i) => ({
              id: b.id || Date.now() + i,
              firstName: b.firstName || b.name?.split(' ')[0] || '',
              lastName: b.lastName || b.name?.split(' ').slice(1).join(' ') || '',
              relationship: b.relationship || '',
              percentage: parseFloat(b.sharePercent) || parseFloat(b.percentage) || 0
            }));

            // Map estate assets to form format
            const mappedAssets = estate.assets.map((a, i) => ({
              id: a.id || Date.now() + i,
              type: a.type || 'other',
              description: a.description || a.name || '',
              value: a.value || '',
              beneficiaryId: null
            }));

            const newData = {
              ...formData,
              linkedEstate: estate,
              beneficiaries: mappedBeneficiaries,
              assets: mappedAssets
            };
            setFormData(newData);
            onDataChange?.(newData);
          }}
        />
      )}

      {/* Read-only display of linked estate */}
      {readOnly && formData.linkedEstate && (
        <div style={{ 
          background: 'var(--color-surface)', 
          borderRadius: '12px', 
          padding: '1.25rem',
          marginBottom: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <Link2 size={20} color="#cfb53b" />
            <span style={{ fontWeight: '600', color: 'var(--color-text)' }}>Linked Estate</span>
          </div>
          <p style={{ opacity: 0.7, margin: 0 }}>
            {formData.linkedEstate.name} • {formData.beneficiaries?.length || 0} beneficiaries • {formData.assets?.length || 0} assets
          </p>
        </div>
      )}

      {/* Guardians (if has minor children) */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader title="Guardian for Minor Children" icon={Shield} section="guardians" />
        
        {expandedSections.guardians && (
          <>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: 'var(--color-text)' }}>
                <input
                  type="checkbox"
                  checked={formData.hasMinorChildren}
                  onChange={(e) => {
                    if (readOnly) return;
                    setFormData(prev => {
                      const newData = { ...prev, hasMinorChildren: e.target.checked };
                      onDataChange?.(newData);
                      return newData;
                    });
                  }}
                  disabled={readOnly}
                />
                I have minor children who need a guardian
              </label>
            </div>
            
            {formData.hasMinorChildren && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={labelStyle}>Guardian First Name *</label>
                  <input
                    type="text"
                    value={formData.guardians.primary.firstName}
                    onChange={(e) => {
                      if (readOnly) return;
                      setFormData(prev => {
                        const newData = {
                          ...prev,
                          guardians: {
                            ...prev.guardians,
                            primary: { ...prev.guardians.primary, firstName: e.target.value }
                          }
                        };
                        onDataChange?.(newData);
                        return newData;
                      });
                    }}
                    style={inputStyle}
                    disabled={readOnly}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Guardian Last Name *</label>
                  <input
                    type="text"
                    value={formData.guardians.primary.lastName}
                    onChange={(e) => {
                      if (readOnly) return;
                      setFormData(prev => {
                        const newData = {
                          ...prev,
                          guardians: {
                            ...prev.guardians,
                            primary: { ...prev.guardians.primary, lastName: e.target.value }
                          }
                        };
                        onDataChange?.(newData);
                        return newData;
                      });
                    }}
                    style={inputStyle}
                    disabled={readOnly}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Relationship</label>
                  <input
                    type="text"
                    value={formData.guardians.primary.relationship}
                    onChange={(e) => {
                      if (readOnly) return;
                      setFormData(prev => {
                        const newData = {
                          ...prev,
                          guardians: {
                            ...prev.guardians,
                            primary: { ...prev.guardians.primary, relationship: e.target.value }
                          }
                        };
                        onDataChange?.(newData);
                        return newData;
                      });
                    }}
                    placeholder="e.g., Sibling, Grandparent"
                    style={inputStyle}
                    disabled={readOnly}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Assets Display (from linked estate) - Read Only */}
      {formData.assets && formData.assets.length > 0 && (
        <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
          <SectionHeader title={`Assets (${formData.assets.length} from Estate)`} icon={DollarSign} section="assets" />
          
          {expandedSections.assets && (
            <>
              <p style={{ opacity: 0.6, marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--color-text)' }}>
                These assets are from your linked estate. To modify them, edit your estate in the main wizard.
              </p>
              
              {formData.assets.map((asset, index) => (
                <div key={asset.id || index} style={{
                  background: 'var(--color-surface)',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <p style={{ color: 'var(--color-text)', margin: 0, fontWeight: '500' }}>
                      {asset.description || asset.name || `Asset ${index + 1}`}
                    </p>
                    <p style={{ opacity: 0.6, margin: '0.25rem 0 0 0', fontSize: '0.85rem' }}>
                      {asset.type || 'Other'} {asset.value && `• ${asset.value}`}
                    </p>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Special Instructions */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader title="Special Instructions" icon={Home} section="special" />
        
        {expandedSections.special && (
          <>
            <p style={{ opacity: 0.6, marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--color-text)' }}>
              Add any special requests or instructions for your executor or beneficiaries.
            </p>
            <textarea
              value={formData.specialInstructions}
              onChange={(e) => {
                if (readOnly) return;
                setFormData(prev => {
                  const newData = { ...prev, specialInstructions: e.target.value };
                  onDataChange?.(newData);
                  return newData;
                });
              }}
              placeholder="e.g., Instructions for pets, digital asset access, funeral wishes..."
              rows={4}
              style={{
                ...inputStyle,
                resize: 'vertical',
                minHeight: '100px'
              }}
              disabled={readOnly}
            />
          </>
        )}
      </div>

      {/* Jurisdiction Requirements Notice */}
      {jurisdictionRules && (
        <div style={{
          background: 'rgba(33, 150, 243, 0.1)',
          border: '1px solid rgba(33, 150, 243, 0.3)',
          borderRadius: '8px',
          padding: '1rem'
        }}>
          <h4 style={{ color: '#2196f3', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
            Jurisdiction Requirements
          </h4>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--color-text)', fontSize: '0.9rem' }}>
            <li>This will requires {formData.witnessCount} witness{formData.witnessCount > 1 ? 'es' : ''}</li>
            {formData.notarizationRequired && <li>Notarization is required in your jurisdiction</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

export default WillTemplate;
export { INITIAL_FORM_DATA as WILL_FORM_DEFAULTS };

