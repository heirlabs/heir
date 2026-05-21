import React, { useState, useEffect, useRef } from 'react';
import { User, Users, Plus, Trash2, ChevronDown, ChevronUp, CreditCard } from 'lucide-react';
import EstateSelector from './EstateSelector';

const EMPTY_BENEFICIARY = { firstName: '', lastName: '', relationship: '', dateOfBirth: '', ssn4: '', percentage: '' };
const EMPTY_ACCOUNT = {
  institution: '', accountType: 'retirement', accountNumber4: '', approximateValue: '',
  primaryBeneficiaries: [{ ...EMPTY_BENEFICIARY }],
  contingentBeneficiaries: [],
  perStirpes: false,
  specialInstructions: ''
};

const ACCOUNT_TYPES = [
  { value: 'retirement', label: '401(k) / IRA' },
  { value: 'life-insurance', label: 'Life Insurance' },
  { value: 'annuity', label: 'Annuity' },
  { value: 'pension', label: 'Pension' },
  { value: 'hsa', label: 'HSA' },
  { value: '529', label: '529 Plan' },
  { value: 'brokerage', label: 'Brokerage Account' },
  { value: 'other', label: 'Other' }
];

const INITIAL_FORM_DATA = {
  owner: { firstName: '', lastName: '', dateOfBirth: '', ssn4: '', address: '', phone: '', email: '' },
  accounts: [{ ...EMPTY_ACCOUNT }],
  notes: '',
  effectiveDate: '',
  linkedEstate: null,
  name: ''
};

function BeneficiaryDesignationsTemplate({ initialData = null, profile = null, onDataChange, readOnly = false }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [expandedSections, setExpandedSections] = useState({ owner: true });
  const [expandedAccounts, setExpandedAccounts] = useState({ 0: true });
  const isInitialized = useRef(false);

  useEffect(() => {
    if (isInitialized.current) return;
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({ ...INITIAL_FORM_DATA, ...initialData });
      isInitialized.current = true;
    } else if (profile && (profile.firstName || profile.lastName)) {
      setFormData(prev => ({
        ...prev,
        owner: { ...prev.owner, firstName: profile.firstName || '', lastName: profile.lastName || '' }
      }));
      isInitialized.current = true;
    }
  }, []);

  const update = (newData) => { setFormData(newData); onDataChange?.(newData); };

  const updateField = (section, field, value) => {
    if (readOnly) return;
    update({
      ...formData,
      [section]: { ...formData[section], [field]: value }
    });
  };

  const toggleSection = (s) => setExpandedSections(prev => ({ ...prev, [s]: !prev[s] }));
  const toggleAccount = (i) => setExpandedAccounts(prev => ({ ...prev, [i]: !prev[i] }));

  const updateAccount = (index, field, value) => {
    if (readOnly) return;
    const accounts = [...formData.accounts];
    accounts[index] = { ...accounts[index], [field]: value };
    update({ ...formData, accounts });
  };

  const updateBeneficiary = (accountIndex, type, beneficiaryIndex, field, value) => {
    if (readOnly) return;
    const accounts = [...formData.accounts];
    const beneficiaries = [...accounts[accountIndex][type]];
    beneficiaries[beneficiaryIndex] = { ...beneficiaries[beneficiaryIndex], [field]: value };
    accounts[accountIndex] = { ...accounts[accountIndex], [type]: beneficiaries };
    update({ ...formData, accounts });
  };

  const addBeneficiary = (accountIndex, type) => {
    if (readOnly) return;
    const accounts = [...formData.accounts];
    accounts[accountIndex] = {
      ...accounts[accountIndex],
      [type]: [...accounts[accountIndex][type], { ...EMPTY_BENEFICIARY }]
    };
    update({ ...formData, accounts });
  };

  const removeBeneficiary = (accountIndex, type, beneficiaryIndex) => {
    if (readOnly) return;
    const accounts = [...formData.accounts];
    accounts[accountIndex] = {
      ...accounts[accountIndex],
      [type]: accounts[accountIndex][type].filter((_, i) => i !== beneficiaryIndex)
    };
    update({ ...formData, accounts });
  };

  const addAccount = () => {
    if (readOnly) return;
    const newAccounts = [...formData.accounts, { ...EMPTY_ACCOUNT, primaryBeneficiaries: [{ ...EMPTY_BENEFICIARY }], contingentBeneficiaries: [] }];
    setExpandedAccounts(prev => ({ ...prev, [newAccounts.length - 1]: true }));
    update({ ...formData, accounts: newAccounts });
  };

  const removeAccount = (index) => {
    if (readOnly) return;
    update({ ...formData, accounts: formData.accounts.filter((_, i) => i !== index) });
  };

  const inputStyle = {
    width: '100%', background: 'var(--color-bg)', border: '1px solid var(--color-border)',
    borderRadius: '10px', padding: '0.7rem 1rem', color: 'var(--color-text)', fontSize: '0.95rem',
    outline: 'none', boxSizing: 'border-box'
  };
  const sectionStyle = { background: 'var(--color-surface)', borderRadius: '12px', marginBottom: '1rem', overflow: 'hidden' };

  const renderBeneficiaryList = (accountIndex, type, label) => {
    const beneficiaries = formData.accounts[accountIndex][type] || [];
    return (
      <div style={{ marginTop: '0.75rem' }}>
        <h4 style={{ fontSize: '0.9rem', fontWeight: '600', color: '#cfb53b', marginBottom: '0.5rem' }}>{label}</h4>
        {beneficiaries.map((b, i) => (
          <div key={i} style={{ background: 'var(--color-surface)', borderRadius: '8px', padding: '0.75rem', marginBottom: '0.5rem', border: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>#{i + 1}</span>
              {beneficiaries.length > (type === 'primaryBeneficiaries' ? 1 : 0) && !readOnly && (
                <button onClick={() => removeBeneficiary(accountIndex, type, i)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b', padding: '0.2rem' }}><Trash2 size={14} /></button>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
              <input type="text" value={b.firstName} onChange={(e) => updateBeneficiary(accountIndex, type, i, 'firstName', e.target.value)} placeholder="First Name" style={inputStyle} readOnly={readOnly} />
              <input type="text" value={b.lastName} onChange={(e) => updateBeneficiary(accountIndex, type, i, 'lastName', e.target.value)} placeholder="Last Name" style={inputStyle} readOnly={readOnly} />
              <input type="text" value={b.relationship} onChange={(e) => updateBeneficiary(accountIndex, type, i, 'relationship', e.target.value)} placeholder="Relationship" style={inputStyle} readOnly={readOnly} />
              <input type="text" value={b.percentage} onChange={(e) => updateBeneficiary(accountIndex, type, i, 'percentage', e.target.value)} placeholder="Share %" style={inputStyle} readOnly={readOnly} />
            </div>
          </div>
        ))}
        {!readOnly && (
          <button onClick={() => addBeneficiary(accountIndex, type)} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '8px', padding: '0.5rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.85rem' }}>
            <Plus size={14} /> Add {label.replace(/ies$/, 'y').replace(/s$/, '')}
          </button>
        )}
      </div>
    );
  };

  return (
    <div>
      {/* Owner Information */}
      <div style={sectionStyle}>
        <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', background: expandedSections.owner ? 'rgba(207, 181, 59, 0.05)' : 'transparent' }} onClick={() => toggleSection('owner')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={18} color="#cfb53b" />
            <span style={{ fontWeight: '600' }}>Account Owner</span>
          </div>
          {expandedSections.owner ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.owner && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div><label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>First Name</label><input type="text" value={formData.owner.firstName} onChange={(e) => updateField('owner', 'firstName', e.target.value)} placeholder="John" style={inputStyle} readOnly={readOnly} /></div>
              <div><label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Last Name</label><input type="text" value={formData.owner.lastName} onChange={(e) => updateField('owner', 'lastName', e.target.value)} placeholder="Doe" style={inputStyle} readOnly={readOnly} /></div>
            </div>
            <div style={{ marginTop: '0.75rem' }}><label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Date of Birth</label><input type="date" value={formData.owner.dateOfBirth} onChange={(e) => updateField('owner', 'dateOfBirth', e.target.value)} style={inputStyle} readOnly={readOnly} /></div>
            <div style={{ marginTop: '0.75rem' }}><label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Address</label><input type="text" value={formData.owner.address} onChange={(e) => updateField('owner', 'address', e.target.value)} placeholder="123 Main St" style={inputStyle} readOnly={readOnly} /></div>
            <div style={{ marginTop: '0.75rem' }}>
              <EstateSelector selectedEstate={formData.linkedEstate} onEstateChange={(id) => update({ ...formData, linkedEstate: id })} label="Link to Estate" compact />
            </div>
          </div>
        )}
      </div>

      {/* Accounts */}
      <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <CreditCard size={18} color="#cfb53b" /> Accounts ({formData.accounts.length})
      </h3>

      {formData.accounts.map((account, i) => (
        <div key={i} style={{ ...sectionStyle, border: expandedAccounts[i] ? '1px solid rgba(207, 181, 59, 0.2)' : '1px solid transparent' }}>
          <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => toggleAccount(i)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontWeight: '600' }}>
                {account.institution || `Account ${i + 1}`}
                {account.accountType ? ` (${ACCOUNT_TYPES.find(t => t.value === account.accountType)?.label || account.accountType})` : ''}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {formData.accounts.length > 1 && !readOnly && (
                <button onClick={(e) => { e.stopPropagation(); removeAccount(i); }} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b', padding: '0.25rem' }}><Trash2 size={16} /></button>
              )}
              {expandedAccounts[i] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>
          </div>
          {expandedAccounts[i] && (
            <div style={{ padding: '0 1.25rem 1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Institution</label><input type="text" value={account.institution} onChange={(e) => updateAccount(i, 'institution', e.target.value)} placeholder="e.g., Fidelity" style={inputStyle} readOnly={readOnly} /></div>
                <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Account Type</label><select value={account.accountType} onChange={(e) => updateAccount(i, 'accountType', e.target.value)} style={inputStyle} disabled={readOnly}>{ACCOUNT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Account # (last 4)</label><input type="text" value={account.accountNumber4} onChange={(e) => updateAccount(i, 'accountNumber4', e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="1234" style={inputStyle} readOnly={readOnly} /></div>
                <div><label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>Approx. Value</label><input type="text" value={account.approximateValue} onChange={(e) => updateAccount(i, 'approximateValue', e.target.value)} placeholder="$100,000" style={inputStyle} readOnly={readOnly} /></div>
              </div>

              {renderBeneficiaryList(i, 'primaryBeneficiaries', 'Primary Beneficiaries')}
              {renderBeneficiaryList(i, 'contingentBeneficiaries', 'Contingent Beneficiaries')}

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', cursor: readOnly ? 'default' : 'pointer' }}>
                <input type="checkbox" checked={account.perStirpes || false} onChange={(e) => updateAccount(i, 'perStirpes', e.target.checked)} disabled={readOnly} style={{ accentColor: '#cfb53b' }} />
                <span style={{ fontSize: '0.9rem' }}>Per Stirpes distribution (share passes to descendants)</span>
              </label>
            </div>
          )}
        </div>
      ))}

      {!readOnly && (
        <button onClick={addAccount} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '12px', padding: '0.75rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.95rem', marginBottom: '1rem' }}>
          <Plus size={16} /> Add Account
        </button>
      )}

      {/* Notes */}
      <div style={sectionStyle}>
        <div style={{ padding: '1rem 1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.4rem' }}>Additional Notes</label>
          <textarea value={formData.notes} onChange={(e) => update({ ...formData, notes: e.target.value })} placeholder="Any additional instructions or notes..." rows={3} style={{ ...inputStyle, resize: 'vertical' }} readOnly={readOnly} />
        </div>
      </div>
    </div>
  );
}

export default BeneficiaryDesignationsTemplate;
