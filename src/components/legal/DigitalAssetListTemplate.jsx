import React, { useState, useEffect, useRef } from 'react';
import { User, Monitor, CreditCard, Mail, Cloud, Globe, Plus, Trash2, ChevronDown, ChevronUp, Key, Smartphone } from 'lucide-react';
import EstateSelector from './EstateSelector';

const EMPTY_CRYPTO = { platform: '', assetType: '', approximateValue: '', accessMethod: '', notes: '' };
const EMPTY_FINANCIAL = { institution: '', accountType: '', accountIdentifier: '', accessMethod: '' };
const EMPTY_EMAIL = { provider: '', emailAddress: '', recoveryEmail: '', twoFactorMethod: '' };
const EMPTY_SOCIAL = { platform: '', username: '', desiredAction: 'memorialize', legacyContact: '' };
const EMPTY_CLOUD = { service: '', accountEmail: '', storageUsed: '', importantContents: '' };
const EMPTY_SUBSCRIPTION = { service: '', billingFrequency: 'monthly', paymentMethod: '', action: 'cancel' };
const EMPTY_DOMAIN = { domain: '', registrar: '', expirationDate: '', hostingProvider: '' };

const INITIAL_FORM_DATA = {
  owner: { firstName: '', lastName: '', dateOfBirth: '', email: '' },
  digitalExecutor: { firstName: '', lastName: '', email: '', phone: '', relationship: '' },
  passwordManager: { name: '', masterPasswordLocation: '', recoveryMethod: '' },
  cryptoAssets: [],
  financialAccounts: [],
  emailAccounts: [],
  socialMedia: [],
  cloudStorage: [],
  subscriptions: [],
  domains: [],
  otherAccounts: [],
  accessInstructions: '',
  effectiveDate: '',
  linkedEstate: null,
  name: ''
};

function DigitalAssetListTemplate({ initialData = null, profile = null, onDataChange, readOnly = false }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [expandedSections, setExpandedSections] = useState({
    owner: true,
    executor: true,
    password: false,
    crypto: false,
    financial: false,
    email: false,
    social: false,
    cloud: false,
    subscriptions: false,
    domains: false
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
        owner: { ...prev.owner, firstName: profile.firstName || '', lastName: profile.lastName || '', email: profile.email || '' }
      }));
      isInitialized.current = true;
    }
  }, []);

  const update = (newData) => { setFormData(newData); onDataChange?.(newData); };

  const updateField = (section, field, value) => {
    if (readOnly) return;
    update({
      ...formData,
      [section]: typeof formData[section] === 'object' && !Array.isArray(formData[section])
        ? { ...formData[section], [field]: value }
        : value
    });
  };

  const updateArrayItem = (section, index, field, value) => {
    if (readOnly) return;
    const arr = [...formData[section]];
    arr[index] = { ...arr[index], [field]: value };
    update({ ...formData, [section]: arr });
  };

  const addItem = (section, template) => { if (!readOnly) update({ ...formData, [section]: [...formData[section], { ...template }] }); };
  const removeItem = (section, index) => { if (!readOnly) update({ ...formData, [section]: formData[section].filter((_, i) => i !== index) }); };
  const toggleSection = (s) => setExpandedSections(prev => ({ ...prev, [s]: !prev[s] }));

  const inputStyle = {
    width: '100%', background: 'var(--color-bg)', border: '1px solid var(--color-border)',
    borderRadius: '10px', padding: '0.7rem 1rem', color: 'var(--color-text)', fontSize: '0.95rem',
    outline: 'none', boxSizing: 'border-box'
  };
  const sectionStyle = { background: 'var(--color-surface)', borderRadius: '12px', marginBottom: '1rem', overflow: 'hidden' };
  const headerStyle = (expanded) => ({
    padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    cursor: 'pointer', background: expanded ? 'rgba(207, 181, 59, 0.05)' : 'transparent'
  });

  const renderArraySection = (title, icon, sectionKey, items, template, fields) => (
    <div style={sectionStyle}>
      <div style={headerStyle(expandedSections[sectionKey])} onClick={() => toggleSection(sectionKey)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {icon}
          <span style={{ fontWeight: '600' }}>{title} ({items.length})</span>
        </div>
        {expandedSections[sectionKey] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </div>
      {expandedSections[sectionKey] && (
        <div style={{ padding: '0 1.25rem 1.25rem' }}>
          {items.map((item, i) => (
            <div key={i} style={{ background: 'var(--color-bg)', borderRadius: '10px', padding: '1rem', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-muted)' }}>#{i + 1}</span>
                {!readOnly && (
                  <button onClick={() => removeItem(sectionKey, i)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ff6b6b', padding: '0.25rem' }}>
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: fields.length > 2 ? '1fr 1fr' : '1fr', gap: '0.5rem' }}>
                {fields.map(f => (
                  f.type === 'select' ? (
                    <div key={f.key}>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.2rem' }}>{f.label}</label>
                      <select value={item[f.key] || ''} onChange={(e) => updateArrayItem(sectionKey, i, f.key, e.target.value)} style={inputStyle} disabled={readOnly}>
                        {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                  ) : (
                    <div key={f.key}>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.2rem' }}>{f.label}</label>
                      <input type="text" value={item[f.key] || ''} onChange={(e) => updateArrayItem(sectionKey, i, f.key, e.target.value)} placeholder={f.placeholder || ''} style={inputStyle} readOnly={readOnly} />
                    </div>
                  )
                ))}
              </div>
            </div>
          ))}
          {!readOnly && (
            <button onClick={() => addItem(sectionKey, template)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'transparent', border: '1px dashed var(--color-border)', borderRadius: '10px', padding: '0.65rem 1rem', color: '#cfb53b', cursor: 'pointer', width: '100%', justifyContent: 'center', fontSize: '0.9rem' }}>
              <Plus size={16} /> Add {title.replace(/\s*\(.*/, '')}
            </button>
          )}
        </div>
      )}
    </div>
  );

  const renderField = (label, section, field, type = 'text', placeholder = '') => (
    <div style={{ marginBottom: '0.75rem' }}>
      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>{label}</label>
      <input type={type} value={formData[section]?.[field] || ''} onChange={(e) => updateField(section, field, e.target.value)} placeholder={placeholder} style={inputStyle} readOnly={readOnly} />
    </div>
  );

  return (
    <div>
      {/* Owner */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.owner)} onClick={() => toggleSection('owner')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={18} color="#cfb53b" />
            <span style={{ fontWeight: '600' }}>Owner Information</span>
          </div>
          {expandedSections.owner ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.owner && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {renderField('First Name', 'owner', 'firstName', 'text', 'John')}
              {renderField('Last Name', 'owner', 'lastName', 'text', 'Doe')}
            </div>
            {renderField('Email', 'owner', 'email', 'email', 'john@example.com')}
            {renderField('Date of Birth', 'owner', 'dateOfBirth', 'date')}
            <EstateSelector selectedEstate={formData.linkedEstate} onEstateChange={(id) => { const d = { ...formData, linkedEstate: id }; update(d); }} label="Link to Estate" compact />
          </div>
        )}
      </div>

      {/* Digital Executor */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.executor)} onClick={() => toggleSection('executor')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={18} color="#cfb53b" />
            <span style={{ fontWeight: '600' }}>Digital Executor</span>
          </div>
          {expandedSections.executor ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.executor && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {renderField('First Name', 'digitalExecutor', 'firstName', 'text', 'Jane')}
              {renderField('Last Name', 'digitalExecutor', 'lastName', 'text', 'Doe')}
            </div>
            {renderField('Email', 'digitalExecutor', 'email', 'email')}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {renderField('Phone', 'digitalExecutor', 'phone', 'tel')}
              {renderField('Relationship', 'digitalExecutor', 'relationship', 'text', 'Spouse')}
            </div>
          </div>
        )}
      </div>

      {/* Password Manager */}
      <div style={sectionStyle}>
        <div style={headerStyle(expandedSections.password)} onClick={() => toggleSection('password')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Key size={18} color="#cfb53b" />
            <span style={{ fontWeight: '600' }}>Password Manager</span>
          </div>
          {expandedSections.password ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
        {expandedSections.password && (
          <div style={{ padding: '0 1.25rem 1.25rem' }}>
            {renderField('Service Name', 'passwordManager', 'name', 'text', 'e.g., 1Password, LastPass, Bitwarden')}
            {renderField('Master Password Location', 'passwordManager', 'masterPasswordLocation', 'text', 'e.g., Safe deposit box, attorney\'s office')}
            {renderField('Recovery Method', 'passwordManager', 'recoveryMethod', 'text', 'e.g., Recovery key stored with executor')}
          </div>
        )}
      </div>

      {/* Dynamic array sections */}
      {renderArraySection('Cryptocurrency Assets', <Monitor size={18} color="#cfb53b" />, 'cryptoAssets', formData.cryptoAssets, EMPTY_CRYPTO, [
        { key: 'platform', label: 'Platform/Wallet', placeholder: 'e.g., Coinbase, MetaMask' },
        { key: 'assetType', label: 'Asset Type', placeholder: 'e.g., Bitcoin, Ethereum' },
        { key: 'approximateValue', label: 'Approx. Value', placeholder: '$0.00' },
        { key: 'accessMethod', label: 'Access Method', placeholder: 'e.g., Seed phrase in safe' }
      ])}

      {renderArraySection('Financial Accounts', <CreditCard size={18} color="#cfb53b" />, 'financialAccounts', formData.financialAccounts, EMPTY_FINANCIAL, [
        { key: 'institution', label: 'Institution', placeholder: 'e.g., Chase Bank' },
        { key: 'accountType', label: 'Account Type', placeholder: 'e.g., Checking, Savings' },
        { key: 'accountIdentifier', label: 'Account (last 4)', placeholder: '1234' },
        { key: 'accessMethod', label: 'Access Method', placeholder: 'e.g., Online banking' }
      ])}

      {renderArraySection('Email Accounts', <Mail size={18} color="#cfb53b" />, 'emailAccounts', formData.emailAccounts, EMPTY_EMAIL, [
        { key: 'provider', label: 'Provider', placeholder: 'e.g., Gmail' },
        { key: 'emailAddress', label: 'Email Address', placeholder: 'john@example.com' },
        { key: 'recoveryEmail', label: 'Recovery Email', placeholder: '' },
        { key: 'twoFactorMethod', label: '2FA Method', placeholder: 'e.g., Authenticator app' }
      ])}

      {renderArraySection('Social Media', <Smartphone size={18} color="#cfb53b" />, 'socialMedia', formData.socialMedia, EMPTY_SOCIAL, [
        { key: 'platform', label: 'Platform', placeholder: 'e.g., Facebook, Instagram' },
        { key: 'username', label: 'Username', placeholder: '@johndoe' },
        { key: 'desiredAction', label: 'After Death Action', type: 'select', options: [
          { value: 'memorialize', label: 'Memorialize' },
          { value: 'delete', label: 'Delete' },
          { value: 'transfer', label: 'Transfer to someone' },
          { value: 'archive', label: 'Archive/Download' }
        ]},
        { key: 'legacyContact', label: 'Legacy Contact', placeholder: 'Name of legacy contact' }
      ])}

      {renderArraySection('Cloud Storage', <Cloud size={18} color="#cfb53b" />, 'cloudStorage', formData.cloudStorage, EMPTY_CLOUD, [
        { key: 'service', label: 'Service', placeholder: 'e.g., Google Drive, Dropbox' },
        { key: 'accountEmail', label: 'Account Email', placeholder: '' },
        { key: 'storageUsed', label: 'Storage Used', placeholder: 'e.g., 50GB' },
        { key: 'importantContents', label: 'Important Contents', placeholder: 'e.g., Family photos, tax docs' }
      ])}

      {renderArraySection('Subscriptions', <CreditCard size={18} color="#cfb53b" />, 'subscriptions', formData.subscriptions, EMPTY_SUBSCRIPTION, [
        { key: 'service', label: 'Service', placeholder: 'e.g., Netflix, Spotify' },
        { key: 'billingFrequency', label: 'Billing', type: 'select', options: [
          { value: 'monthly', label: 'Monthly' },
          { value: 'annually', label: 'Annually' },
          { value: 'other', label: 'Other' }
        ]},
        { key: 'paymentMethod', label: 'Payment Method', placeholder: 'e.g., Visa ending 4321' },
        { key: 'action', label: 'Action', type: 'select', options: [
          { value: 'cancel', label: 'Cancel' },
          { value: 'transfer', label: 'Transfer' },
          { value: 'keep', label: 'Keep active' }
        ]}
      ])}

      {renderArraySection('Domains & Websites', <Globe size={18} color="#cfb53b" />, 'domains', formData.domains, EMPTY_DOMAIN, [
        { key: 'domain', label: 'Domain Name', placeholder: 'example.com' },
        { key: 'registrar', label: 'Registrar', placeholder: 'e.g., GoDaddy, Namecheap' },
        { key: 'expirationDate', label: 'Expires', placeholder: 'YYYY-MM-DD' },
        { key: 'hostingProvider', label: 'Hosting', placeholder: 'e.g., Vercel, AWS' }
      ])}

      {/* Access Instructions */}
      <div style={sectionStyle}>
        <div style={{ padding: '1rem 1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.4rem' }}>
            General Access Instructions
          </label>
          <textarea
            value={formData.accessInstructions}
            onChange={(e) => { const v = e.target.value; update({ ...formData, accessInstructions: v }); }}
            placeholder="General instructions for your digital executor on how to access your accounts and what to do..."
            rows={4}
            style={{ ...inputStyle, resize: 'vertical' }}
            readOnly={readOnly}
          />
        </div>
      </div>
    </div>
  );
}

export default DigitalAssetListTemplate;
