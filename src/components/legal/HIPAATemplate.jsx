import React, { useState, useEffect, useRef } from 'react';
import { User, Users, Plus, Trash2, ChevronDown, ChevronUp, Heart, FileText } from 'lucide-react';
import EstateSelector from './EstateSelector';

const INITIAL_FORM_DATA = {
  patient: {
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    address: '',
    phone: '',
    ssn4: ''
  },
  authorizedPersons: [
    { firstName: '', lastName: '', relationship: '', address: '', phone: '' }
  ],
  healthcareProviders: [
    { name: '', address: '', phone: '', fax: '' }
  ],
  informationToRelease: {
    medicalRecords: true,
    labResults: true,
    mentalHealth: false,
    substanceAbuse: false,
    hiv: false,
    genetic: false,
    billing: false,
    immunization: true,
    prescriptions: true,
    imaging: false,
    other: false,
    otherDescription: '',
    dateRange: false,
    dateRangeStart: '',
    dateRangeEnd: ''
  },
  purpose: '',
  expirationDate: '',
  effectiveDate: '',
  restrictions: '',
  linkedEstate: null,
  name: ''
};

function HIPAATemplate({ initialData = null, profile = null, onDataChange, readOnly = false }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [expandedSections, setExpandedSections] = useState({
    patient: true,
    authorized: true,
    providers: true,
    information: false,
    purpose: false,
    expiration: false
  });
  const isInitialized = useRef(false);

  useEffect(() => {
    if (isInitialized.current) return;
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({ ...INITIAL_FORM_DATA, ...initialData });
      isInitialized.current = true;
    } else if (profile && (profile.firstName || profile.lastName)) {
      setFormData(prev => ({
        ...prev,
        patient: {
          ...prev.patient,
          firstName: profile.firstName || '',
          lastName: profile.lastName || '',
          address: profile.address || ''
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

  const updateArrayItem = (section, index, field, value) => {
    if (readOnly) return;
    setFormData(prev => {
      const arr = [...prev[section]];
      arr[index] = { ...arr[index], [field]: value };
      const newData = { ...prev, [section]: arr };
      onDataChange?.(newData);
      return newData;
    });
  };

  const addArrayItem = (section, template) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = { ...prev, [section]: [...prev[section], { ...template }] };
      onDataChange?.(newData);
      return newData;
    });
  };

  const removeArrayItem = (section, index) => {
    if (readOnly) return;
    setFormData(prev => {
      const newData = { ...prev, [section]: prev[section].filter((_, i) => i !== index) };
      onDataChange?.(newData);
      return newData;
    });
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const inputStyle = {
    width: '100%',
    background: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    padding: '0.7rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const sectionStyle = {
    background: 'var(--color-surface)',
    borderRadius: '12px',
    marginBottom: '1rem',
    overflow: 'hidden'
  };

  const sectionHeaderStyle = (expanded) => ({
    padding: '1rem 1.25rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    background: expanded ? 'rgba(207, 181, 59, 0.05)' : 'transparent'
  });

  const renderField = (label, section, field, type = 'text', placeholder = '') => (
    <div style={{ marginBottom: '0.75rem' }}>
      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>
        {label}
      </label>
      <input
        type={type}
        value={typeof formData[section] === 'object' ? formData[section][field] || '' : ''}
        onChange={(e) => updateField(section, field, e.target.value)}
        placeholder={placeholder}
        style={inputStyle}
        readOnly={readOnly}
      />
    </div>
  );

  return (
    <div>
      {/* Patient Information */}
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle(expandedSections.patient)} onClick={() => toggleSection('patient')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={18} color="#cfb53b" />
            <span style={{ fontWeight: '600' }}>Patient Information</span>
          </div>
          {expandedSections.patient ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.patient && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {renderField('First Name', 'patient', 'firstName', 'text', 'John')}
              {renderField('Last Name', 'patient', 'lastName', 'text', 'Doe')}
            </div>
            {renderField('Date of Birth', 'patient', 'dateOfBirth', 'date')}
            {renderField('Address', 'patient', 'address', 'text', '123 Main St, City, State ZIP')}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {renderField('Phone', 'patient', 'phone', 'tel', '(555) 123-4567')}
              {renderField('SSN (last 4)', 'patient', 'ssn4', 'text', '1234')}
            </div>
            <EstateSelector
              selectedEstate={formData.linkedEstate}
              onEstateChange={(id) => updateField('linkedEstate', null, id)}
              label="Link to Estate"
              compact
            />
          </div>
        )}
      </div>

      {/* Authorized Persons */}
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle(expandedSections.authorized)} onClick={() => toggleSection('authorized')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={18} color="#cfb53b" />
            <span style={{ fontWeight: '600' }}>Authorized Persons ({formData.authorizedPersons.length})</span>
          </div>
          {expandedSections.authorized ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.authorized && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            {formData.authorizedPersons.map((person, i) => (
              <div key={i} style={{ background: 'var(--color-bg)', borderRadius: '10px', padding: '1rem', marginBottom: '0.75rem', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-muted)' }}>Person {i + 1}</span>
                  {formData.authorizedPersons.length > 1 && !readOnly && (
                    <button onClick={() => removeArrayItem('authorizedPersons', i)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b', padding: '0.25rem' }}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <input type="text" value={person.firstName} onChange={(e) => updateArrayItem('authorizedPersons', i, 'firstName', e.target.value)} placeholder="First Name" style={inputStyle} readOnly={readOnly} />
                  <input type="text" value={person.lastName} onChange={(e) => updateArrayItem('authorizedPersons', i, 'lastName', e.target.value)} placeholder="Last Name" style={inputStyle} readOnly={readOnly} />
                </div>
                <input type="text" value={person.relationship} onChange={(e) => updateArrayItem('authorizedPersons', i, 'relationship', e.target.value)} placeholder="Relationship" style={{ ...inputStyle, marginTop: '0.5rem' }} readOnly={readOnly} />
                <input type="text" value={person.phone} onChange={(e) => updateArrayItem('authorizedPersons', i, 'phone', e.target.value)} placeholder="Phone" style={{ ...inputStyle, marginTop: '0.5rem' }} readOnly={readOnly} />
              </div>
            ))}
            {!readOnly && (
              <button onClick={() => addArrayItem('authorizedPersons', { firstName: '', lastName: '', relationship: '', address: '', phone: '' })} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '10px', padding: '0.65rem 1rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.9rem' }}>
                <Plus size={16} /> Add Authorized Person
              </button>
            )}
          </div>
        )}
      </div>

      {/* Healthcare Providers */}
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle(expandedSections.providers)} onClick={() => toggleSection('providers')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Heart size={18} color="#cfb53b" />
            <span style={{ fontWeight: '600' }}>Healthcare Providers ({formData.healthcareProviders.length})</span>
          </div>
          {expandedSections.providers ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.providers && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            {formData.healthcareProviders.map((provider, i) => (
              <div key={i} style={{ background: 'var(--color-bg)', borderRadius: '10px', padding: '1rem', marginBottom: '0.75rem', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-muted)' }}>Provider {i + 1}</span>
                  {formData.healthcareProviders.length > 1 && !readOnly && (
                    <button onClick={() => removeArrayItem('healthcareProviders', i)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b', padding: '0.25rem' }}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                <input type="text" value={provider.name} onChange={(e) => updateArrayItem('healthcareProviders', i, 'name', e.target.value)} placeholder="Name/Facility" style={inputStyle} readOnly={readOnly} />
                <input type="text" value={provider.address} onChange={(e) => updateArrayItem('healthcareProviders', i, 'address', e.target.value)} placeholder="Address" style={{ ...inputStyle, marginTop: '0.5rem' }} readOnly={readOnly} />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <input type="tel" value={provider.phone} onChange={(e) => updateArrayItem('healthcareProviders', i, 'phone', e.target.value)} placeholder="Phone" style={inputStyle} readOnly={readOnly} />
                  <input type="text" value={provider.fax} onChange={(e) => updateArrayItem('healthcareProviders', i, 'fax', e.target.value)} placeholder="Fax" style={inputStyle} readOnly={readOnly} />
                </div>
              </div>
            ))}
            {!readOnly && (
              <button onClick={() => addArrayItem('healthcareProviders', { name: '', address: '', phone: '', fax: '' })} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '10px', padding: '0.65rem 1rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.9rem' }}>
                <Plus size={16} /> Add Provider
              </button>
            )}
          </div>
        )}
      </div>

      {/* Information to Release */}
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle(expandedSections.information)} onClick={() => toggleSection('information')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} color="#cfb53b" />
            <span style={{ fontWeight: '600' }}>Information to Release</span>
          </div>
          {expandedSections.information ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.information && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            {[
              { key: 'medicalRecords', label: 'Complete Medical Records' },
              { key: 'labResults', label: 'Laboratory/Test Results' },
              { key: 'prescriptions', label: 'Prescription History' },
              { key: 'immunization', label: 'Immunization Records' },
              { key: 'imaging', label: 'Imaging/Radiology Reports' },
              { key: 'mentalHealth', label: 'Mental Health Records' },
              { key: 'substanceAbuse', label: 'Substance Abuse Treatment' },
              { key: 'hiv', label: 'HIV/AIDS Information' },
              { key: 'genetic', label: 'Genetic Testing' },
              { key: 'billing', label: 'Billing/Insurance Records' }
            ].map(({ key, label }) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0', cursor: readOnly ? 'default' : 'pointer' }}>
                <input
                  type="checkbox"
                  checked={formData.informationToRelease[key] || false}
                  onChange={(e) => {
                    if (readOnly) return;
                    const newInfo = { ...formData.informationToRelease, [key]: e.target.checked };
                    setFormData(prev => {
                      const newData = { ...prev, informationToRelease: newInfo };
                      onDataChange?.(newData);
                      return newData;
                    });
                  }}
                  disabled={readOnly}
                  style={{ accentColor: '#cfb53b' }}
                />
                <span style={{ fontSize: '0.9rem' }}>{label}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Purpose & Expiration */}
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle(expandedSections.purpose)} onClick={() => toggleSection('purpose')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} color="#cfb53b" />
            <span style={{ fontWeight: '600' }}>Purpose & Expiration</span>
          </div>
          {expandedSections.purpose ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.purpose && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>
                Purpose of Disclosure
              </label>
              <textarea
                value={formData.purpose}
                onChange={(e) => { const v = e.target.value; setFormData(prev => { const d = { ...prev, purpose: v }; onDataChange?.(d); return d; }); }}
                placeholder="e.g., At my request for personal records, family medical decisions"
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                readOnly={readOnly}
              />
            </div>
            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>
                Effective Date
              </label>
              <input
                type="date"
                value={formData.effectiveDate || ''}
                onChange={(e) => { if (readOnly) return; const v = e.target.value; setFormData(prev => { const d = { ...prev, effectiveDate: v }; onDataChange?.(d); return d; }); }}
                style={inputStyle}
                readOnly={readOnly}
              />
            </div>
            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>
                Expiration Date
              </label>
              <input
                type="date"
                value={formData.expirationDate || ''}
                onChange={(e) => { if (readOnly) return; const v = e.target.value; setFormData(prev => { const d = { ...prev, expirationDate: v }; onDataChange?.(d); return d; }); }}
                style={inputStyle}
                readOnly={readOnly}
              />
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)', marginTop: '0.25rem' }}>
                If not specified, expires one year from date of signature
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default HIPAATemplate;
