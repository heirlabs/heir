import React, { useState, useEffect, useRef } from 'react';
import { User, Plus, Trash2, ChevronDown, ChevronUp, Building } from 'lucide-react';
import EstateSelector from './EstateSelector';

const EMPTY_BENEFICIARY = { firstName: '', lastName: '', relationship: '', dateOfBirth: '', ssn4: '', percentage: '' };
const EMPTY_DESIGNATION = {
  type: 'pod', institution: '', accountType: '', accountNumber4: '', approximateValue: '',
  securityDescription: '', beneficiaries: [{ ...EMPTY_BENEFICIARY }], perStirpes: false, specialInstructions: ''
};

const INITIAL_FORM_DATA = {
  owner: { firstName: '', lastName: '', dateOfBirth: '', ssn4: '', address: '' },
  designations: [{ ...EMPTY_DESIGNATION }],
  notes: '', effectiveDate: '', linkedEstate: null, name: ''
};

function PODTODTemplate({ initialData = null, profile = null, onDataChange, readOnly = false }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [expandedOwner, setExpandedOwner] = useState(true);
  const [expandedDesignations, setExpandedDesignations] = useState({ 0: true });
  const isInitialized = useRef(false);

  useEffect(() => {
    if (isInitialized.current) return;
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({ ...INITIAL_FORM_DATA, ...initialData });
      isInitialized.current = true;
    } else if (profile && (profile.firstName || profile.lastName)) {
      setFormData(prev => ({ ...prev, owner: { ...prev.owner, firstName: profile.firstName || '', lastName: profile.lastName || '' } }));
      isInitialized.current = true;
    }
  }, []);

  const update = (d) => { setFormData(d); onDataChange?.(d); };

  const inputStyle = {
    width: '100%', background: 'var(--color-bg)', border: '1px solid var(--color-border)',
    borderRadius: '10px', padding: '0.7rem 1rem', color: 'var(--color-text)', fontSize: '0.95rem',
    outline: 'none', boxSizing: 'border-box'
  };
  const sectionStyle = { background: 'var(--color-surface)', borderRadius: '12px', marginBottom: '1rem', overflow: 'hidden' };

  const updateDesignation = (index, field, value) => {
    if (readOnly) return;
    const d = [...formData.designations];
    d[index] = { ...d[index], [field]: value };
    update({ ...formData, designations: d });
  };

  const updateBeneficiary = (dIdx, bIdx, field, value) => {
    if (readOnly) return;
    const d = [...formData.designations];
    const bens = [...d[dIdx].beneficiaries];
    bens[bIdx] = { ...bens[bIdx], [field]: value };
    d[dIdx] = { ...d[dIdx], beneficiaries: bens };
    update({ ...formData, designations: d });
  };

  const addBeneficiary = (dIdx) => {
    if (readOnly) return;
    const d = [...formData.designations];
    d[dIdx] = { ...d[dIdx], beneficiaries: [...d[dIdx].beneficiaries, { ...EMPTY_BENEFICIARY }] };
    update({ ...formData, designations: d });
  };

  const removeBeneficiary = (dIdx, bIdx) => {
    if (readOnly) return;
    const d = [...formData.designations];
    d[dIdx] = { ...d[dIdx], beneficiaries: d[dIdx].beneficiaries.filter((_, i) => i !== bIdx) };
    update({ ...formData, designations: d });
  };

  const addDesignation = () => {
    if (readOnly) return;
    const newD = [...formData.designations, { ...EMPTY_DESIGNATION, beneficiaries: [{ ...EMPTY_BENEFICIARY }] }];
    setExpandedDesignations(prev => ({ ...prev, [newD.length - 1]: true }));
    update({ ...formData, designations: newD });
  };

  const removeDesignation = (index) => {
    if (readOnly) return;
    update({ ...formData, designations: formData.designations.filter((_, i) => i !== index) });
  };

  return (
    <div>
      {/* Owner */}
      <div style={sectionStyle}>
        <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: expandedOwner ? 'rgba(207, 181, 59, 0.05)' : 'transparent' }} onClick={() => setExpandedOwner(!expandedOwner)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><User size={18} color="#cfb53b" /><span style={{ fontWeight: '600' }}>Account Owner</span></div>
          {expandedOwner ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedOwner && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>First Name</label><input type="text" value={formData.owner.firstName} onChange={(e) => { if (readOnly) return; update({ ...formData, owner: { ...formData.owner, firstName: e.target.value } }); }} placeholder="John" style={inputStyle} readOnly={readOnly} /></div>
              <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Last Name</label><input type="text" value={formData.owner.lastName} onChange={(e) => { if (readOnly) return; update({ ...formData, owner: { ...formData.owner, lastName: e.target.value } }); }} placeholder="Doe" style={inputStyle} readOnly={readOnly} /></div>
            </div>
            <div style={{ marginTop: '0.75rem' }}><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Date of Birth</label><input type="date" value={formData.owner.dateOfBirth} onChange={(e) => { if (readOnly) return; update({ ...formData, owner: { ...formData.owner, dateOfBirth: e.target.value } }); }} style={inputStyle} readOnly={readOnly} /></div>
            <div style={{ marginTop: '0.75rem' }}><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Address</label><input type="text" value={formData.owner.address} onChange={(e) => { if (readOnly) return; update({ ...formData, owner: { ...formData.owner, address: e.target.value } }); }} placeholder="123 Main St" style={inputStyle} readOnly={readOnly} /></div>
            <div style={{ marginTop: '0.75rem' }}><EstateSelector selectedEstate={formData.linkedEstate} onEstateChange={(id) => update({ ...formData, linkedEstate: id })} label="Link to Estate" compact /></div>
          </div>
        )}
      </div>

      <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Building size={18} color="#cfb53b" /> Designations ({formData.designations.length})
      </h3>

      {formData.designations.map((d, i) => (
        <div key={i} style={{ ...sectionStyle, border: expandedDesignations[i] ? '1px solid rgba(207, 181, 59, 0.2)' : '1px solid transparent' }}>
          <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => setExpandedDesignations(prev => ({ ...prev, [i]: !prev[i] }))}>
            <span style={{ fontWeight: '600' }}>{d.institution || `Designation ${i + 1}`} ({d.type === 'pod' ? 'POD' : 'TOD'})</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {formData.designations.length > 1 && !readOnly && <button onClick={(e) => { e.stopPropagation(); removeDesignation(i); }} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b', padding: '0.25rem' }}><Trash2 size={16} /></button>}
              {expandedDesignations[i] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>
          </div>
          {expandedDesignations[i] && (
            <div style={{ padding: '0 1.25rem 1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Type</label>
                  <select value={d.type} onChange={(e) => updateDesignation(i, 'type', e.target.value)} style={inputStyle} disabled={readOnly}>
                    <option value="pod">Payable-on-Death (POD)</option>
                    <option value="tod">Transfer-on-Death (TOD)</option>
                  </select>
                </div>
                <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Institution</label><input type="text" value={d.institution} onChange={(e) => updateDesignation(i, 'institution', e.target.value)} placeholder="e.g., Wells Fargo" style={inputStyle} readOnly={readOnly} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Account Type</label><input type="text" value={d.accountType} onChange={(e) => updateDesignation(i, 'accountType', e.target.value)} placeholder="e.g., Savings, Brokerage" style={inputStyle} readOnly={readOnly} /></div>
                <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Account # (last 4)</label><input type="text" value={d.accountNumber4} onChange={(e) => updateDesignation(i, 'accountNumber4', e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="1234" style={inputStyle} readOnly={readOnly} /></div>
              </div>
              {d.type === 'tod' && (
                <div style={{ marginBottom: '0.75rem' }}><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Security/Asset Description</label><input type="text" value={d.securityDescription} onChange={(e) => updateDesignation(i, 'securityDescription', e.target.value)} placeholder="e.g., 100 shares AAPL" style={inputStyle} readOnly={readOnly} /></div>
              )}

              {/* Beneficiaries */}
              <h4 style={{ fontSize: '0.9rem', fontWeight: '600', color: '#cfb53b', marginTop: '0.5rem', marginBottom: '0.5rem' }}>Beneficiaries</h4>
              {d.beneficiaries.map((b, j) => (
                <div key={j} style={{ background: 'var(--color-bg)', borderRadius: '8px', padding: '0.75rem', marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>#{j + 1}</span>
                    {d.beneficiaries.length > 1 && !readOnly && <button onClick={() => removeBeneficiary(i, j)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b', padding: '0.2rem' }}><Trash2 size={14} /></button>}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                    <input type="text" value={b.firstName} onChange={(e) => updateBeneficiary(i, j, 'firstName', e.target.value)} placeholder="First Name" style={inputStyle} readOnly={readOnly} />
                    <input type="text" value={b.lastName} onChange={(e) => updateBeneficiary(i, j, 'lastName', e.target.value)} placeholder="Last Name" style={inputStyle} readOnly={readOnly} />
                    <input type="text" value={b.relationship} onChange={(e) => updateBeneficiary(i, j, 'relationship', e.target.value)} placeholder="Relationship" style={inputStyle} readOnly={readOnly} />
                    <input type="text" value={b.percentage} onChange={(e) => updateBeneficiary(i, j, 'percentage', e.target.value)} placeholder="Share %" style={inputStyle} readOnly={readOnly} />
                  </div>
                </div>
              ))}
              {!readOnly && <button onClick={() => addBeneficiary(i)} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '8px', padding: '0.5rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.85rem' }}><Plus size={14} /> Add Beneficiary</button>}

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', cursor: readOnly ? 'default' : 'pointer' }}>
                <input type="checkbox" checked={d.perStirpes || false} onChange={(e) => updateDesignation(i, 'perStirpes', e.target.checked)} disabled={readOnly} style={{ accentColor: '#cfb53b' }} />
                <span style={{ fontSize: '0.9rem' }}>Per Stirpes distribution</span>
              </label>
            </div>
          )}
        </div>
      ))}

      {!readOnly && <button onClick={addDesignation} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '12px', padding: '0.75rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.95rem', marginBottom: '1rem' }}><Plus size={16} /> Add Designation</button>}

      <div style={sectionStyle}>
        <div style={{ padding: '1rem 1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.4rem' }}>Additional Notes</label>
          <textarea value={formData.notes} onChange={(e) => update({ ...formData, notes: e.target.value })} placeholder="Any additional instructions..." rows={3} style={{ ...inputStyle, resize: 'vertical' }} readOnly={readOnly} />
        </div>
      </div>
    </div>
  );
}

export default PODTODTemplate;
