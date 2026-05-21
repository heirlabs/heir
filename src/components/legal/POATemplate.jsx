import React, { useState, useMemo } from 'react';
import { User, Shield, ChevronDown, ChevronUp, AlertCircle, CheckSquare } from 'lucide-react';

const INITIAL_FORM_DATA = {
  // Principal (Person granting power)
  principal: {
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    address: '',
    city: '',
    state: '',
    country: ''
  },
  
  // Agent (Person receiving power)
  agent: {
    firstName: '',
    lastName: '',
    relationship: '',
    address: '',
    phone: '',
    email: ''
  },
  
  // Alternate Agent
  alternateAgent: {
    firstName: '',
    lastName: '',
    relationship: '',
    address: '',
    phone: '',
    email: ''
  },
  
  // POA Type
  poaType: 'durable', // durable, springing, limited
  
  // Effective Date
  effectiveDate: 'immediate', // immediate, incapacity, specific_date
  specificDate: '',
  
  // Powers Granted
  powers: {
    financial: {
      enabled: true,
      banking: true,
      investments: true,
      realEstate: true,
      taxes: true,
      insurance: true,
      business: false,
      retirement: true,
      government: true
    },
    healthcare: {
      enabled: false // Usually a separate document
    },
    gifting: {
      enabled: false,
      annualLimit: '',
      recipients: []
    }
  },
  
  // Limitations
  limitations: '',
  
  // Revocation Terms
  canRevoke: true,
  expirationDate: '',
  
  // Witness Requirements
  witnessCount: 2,
  notarizationRequired: true
};

const POA_TYPES = [
  { value: 'durable', label: 'Durable POA', description: 'Remains effective even if you become incapacitated' },
  { value: 'springing', label: 'Springing POA', description: 'Only becomes effective upon incapacity' },
  { value: 'limited', label: 'Limited POA', description: 'For specific purposes or time periods' }
];

const EFFECTIVE_OPTIONS = [
  { value: 'immediate', label: 'Effective Immediately' },
  { value: 'incapacity', label: 'Upon Incapacity' },
  { value: 'specific_date', label: 'Specific Date' }
];

const FINANCIAL_POWERS = [
  { key: 'banking', label: 'Banking Transactions', description: 'Access bank accounts, deposits, withdrawals' },
  { key: 'investments', label: 'Investment Management', description: 'Buy, sell, manage investments' },
  { key: 'realEstate', label: 'Real Estate', description: 'Buy, sell, lease property' },
  { key: 'taxes', label: 'Tax Matters', description: 'File returns, communicate with IRS' },
  { key: 'insurance', label: 'Insurance', description: 'Manage policies, file claims' },
  { key: 'business', label: 'Business Operations', description: 'Operate business interests' },
  { key: 'retirement', label: 'Retirement Accounts', description: 'Manage 401k, IRA, pensions' },
  { key: 'government', label: 'Government Benefits', description: 'Social Security, Medicare, VA' }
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
    notarizationRequired: jurisdictionRules.notarizationRequired ?? true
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
      <Icon size={20} color="#2196f3" />
      <span style={{ color: 'var(--color-text)', fontWeight: '500', fontSize: '1.05rem' }}>{title}</span>
    </div>
    {isExpanded ? <ChevronUp size={20} color="var(--color-text-muted)" /> : <ChevronDown size={20} color="var(--color-text-muted)" />}
  </button>
);

function POATemplate({ 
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
    type: true,
    powers: true,
    limitations: false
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

  const togglePower = (category, power) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = {
        ...prev,
        powers: {
          ...prev.powers,
          [category]: {
            ...prev.powers[category],
            [power]: !prev.powers[category][power]
          }
        }
      };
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
      {/* POA Type Selection */}
      <div style={{ background: 'rgba(33, 150, 243, 0.05)', borderRadius: '12px', padding: '1.25rem', border: '1px solid rgba(33, 150, 243, 0.2)' }}>
        <SectionHeader
          title="Power of Attorney Type"
          icon={Shield}
          section="type"
          isExpanded={expandedSections.type}
          onToggle={toggleSection}
        />
        
        {expandedSections.type && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              {POA_TYPES.map(type => (
                <div
                  key={type.value}
                  onClick={() => !readOnly && setFormData(prev => ({ ...prev, poaType: type.value }))}
                  style={{
                    background: resolvedFormData.poaType === type.value 
                      ? 'rgba(33, 150, 243, 0.15)' 
                      : 'var(--color-surface)',
                    border: resolvedFormData.poaType === type.value 
                      ? '2px solid #2196f3' 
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
            
            <div>
              <label style={labelStyle}>When does this POA become effective?</label>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                {EFFECTIVE_OPTIONS.map(opt => (
                  <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: readOnly ? 'default' : 'pointer', color: 'var(--color-text)' }}>
                    <input
                      type="radio"
                      name="effectiveDate"
                      value={opt.value}
                      checked={resolvedFormData.effectiveDate === opt.value}
                      onChange={(e) => !readOnly && setFormData(prev => ({ ...prev, effectiveDate: e.target.value }))}
                      disabled={readOnly}
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
              
              {resolvedFormData.effectiveDate === 'specific_date' && (
                <input
                  type="date"
                  value={resolvedFormData.specificDate}
                  onChange={(e) => !readOnly && setFormData(prev => ({ ...prev, specificDate: e.target.value }))}
                  style={{ ...inputStyle, marginTop: '0.75rem', maxWidth: '200px', colorScheme: 'dark' }}
                  disabled={readOnly}
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* Principal Information */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader
          title="Principal (You)"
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
            <div>
              <label style={labelStyle}>City</label>
              <input
                type="text"
                value={resolvedFormData.principal.city}
                onChange={(e) => updateField('principal', 'city', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
            <div>
              <label style={labelStyle}>State</label>
              <input
                type="text"
                value={resolvedFormData.principal.state}
                onChange={(e) => updateField('principal', 'state', e.target.value)}
                style={inputStyle}
                disabled={readOnly}
              />
            </div>
          </div>
        )}
      </div>

      {/* Agent Information */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader
          title="Agent (Attorney-in-Fact)"
          icon={User}
          section="agent"
          isExpanded={expandedSections.agent}
          onToggle={toggleSection}
        />
        
        {expandedSections.agent && (
          <>
            <p style={{ opacity: 0.6, marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--color-text)' }}>
              This person will have authority to act on your behalf according to the powers you grant.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>First Name *</label>
                <input
                  type="text"
                  value={resolvedFormData.agent.firstName}
                  onChange={(e) => updateField('agent', 'firstName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Last Name *</label>
                <input
                  type="text"
                  value={resolvedFormData.agent.lastName}
                  onChange={(e) => updateField('agent', 'lastName', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Relationship</label>
                <input
                  type="text"
                  value={resolvedFormData.agent.relationship}
                  onChange={(e) => updateField('agent', 'relationship', e.target.value)}
                  placeholder="e.g., Spouse, Child, Attorney"
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Email</label>
                <input
                  type="email"
                  value={resolvedFormData.agent.email}
                  onChange={(e) => updateField('agent', 'email', e.target.value)}
                  style={inputStyle}
                  disabled={readOnly}
                />
              </div>
              <div>
                <label style={labelStyle}>Phone</label>
                <input
                  type="tel"
                  value={resolvedFormData.agent.phone}
                  onChange={(e) => updateField('agent', 'phone', e.target.value)}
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
            </div>
          </>
        )}
      </div>

      {/* Powers Granted */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader
          title="Powers Granted"
          icon={CheckSquare}
          section="powers"
          isExpanded={expandedSections.powers}
          onToggle={toggleSection}
        />
        
        {expandedSections.powers && (
          <>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: readOnly ? 'default' : 'pointer', color: 'var(--color-text)', marginBottom: '0.75rem' }}>
                <input
                  type="checkbox"
                  checked={resolvedFormData.powers.financial.enabled}
                  onChange={() => !readOnly && setFormData(prev => ({
                    ...prev,
                    powers: {
                      ...prev.powers,
                      financial: { ...prev.powers.financial, enabled: !prev.powers.financial.enabled }
                    }
                  }))}
                  disabled={readOnly}
                />
                <span style={{ fontWeight: '500' }}>Financial Powers</span>
              </label>
              
              {resolvedFormData.powers.financial.enabled && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                  gap: '0.5rem',
                  marginLeft: '1.5rem'
                }}>
                  {FINANCIAL_POWERS.map(power => (
                    <label
                      key={power.key}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.5rem',
                        cursor: readOnly ? 'default' : 'pointer',
                        color: 'var(--color-text)',
                        padding: '0.5rem',
                        background: resolvedFormData.powers.financial[power.key] ? 'rgba(33, 150, 243, 0.1)' : 'transparent',
                        borderRadius: '6px'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={resolvedFormData.powers.financial[power.key]}
                        onChange={() => togglePower('financial', power.key)}
                        disabled={readOnly}
                        style={{ marginTop: '0.2rem' }}
                      />
                      <div>
                        <span style={{ display: 'block' }}>{power.label}</span>
                        <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>{power.description}</span>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
            
            <div style={{ marginTop: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: readOnly ? 'default' : 'pointer', color: 'var(--color-text)' }}>
                <input
                  type="checkbox"
                  checked={resolvedFormData.powers.gifting.enabled}
                  onChange={() => !readOnly && setFormData(prev => ({
                    ...prev,
                    powers: {
                      ...prev.powers,
                      gifting: { ...prev.powers.gifting, enabled: !prev.powers.gifting.enabled }
                    }
                  }))}
                  disabled={readOnly}
                />
                <span style={{ fontWeight: '500' }}>Gifting Powers</span>
                <span style={{ fontSize: '0.85rem', opacity: 0.6, marginLeft: '0.5rem' }}>(Allow agent to make gifts on your behalf)</span>
              </label>
            </div>
          </>
        )}
      </div>

      {/* Limitations */}
      <div style={{ background: 'var(--color-surface)', borderRadius: '12px', padding: '1.25rem' }}>
        <SectionHeader
          title="Limitations & Special Instructions"
          icon={AlertCircle}
          section="limitations"
          isExpanded={expandedSections.limitations}
          onToggle={toggleSection}
        />
        
        {expandedSections.limitations && (
          <textarea
            value={resolvedFormData.limitations}
            onChange={(e) => !readOnly && setFormData(prev => ({ ...prev, limitations: e.target.value }))}
            placeholder="Specify any limitations on your agent's authority or special instructions..."
            rows={4}
            style={{
              ...inputStyle,
              resize: 'vertical',
              minHeight: '100px'
            }}
            disabled={readOnly}
          />
        )}
      </div>

      {/* Jurisdiction Notice */}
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
            <li>This POA requires {resolvedFormData.witnessCount} witness{resolvedFormData.witnessCount > 1 ? 'es' : ''}</li>
            {resolvedFormData.notarizationRequired && <li>Notarization is required in your jurisdiction</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

export default POATemplate;

