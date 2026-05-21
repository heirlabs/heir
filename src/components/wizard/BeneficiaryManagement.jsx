import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Edit, Wallet, AlertCircle } from 'lucide-react';
import WalletGenerator from './WalletGenerator';
import { validateName, validateEmail, validateAddress, validatePercentage } from '../../utils/formValidation';
import { API } from '../../config';

const RELATIONSHIPS = {
  basic: ['spouse', 'child', 'parent', 'sibling', 'other'],
  extended: ['spouse', 'son', 'daughter', 'father', 'mother', 'brother', 'sister', 'grandfather', 'grandmother', 'uncle', 'aunt', 'nephew', 'niece', 'cousin', 'other'],
  hindu: ['spouse', 'son', 'daughter', 'mother', 'father', 'brother', 'sister', 'son_of_predeceased_son', 'daughter_of_predeceased_son', 'other']
};

// Configuration for each inheritance template type
const TEMPLATE_CONFIG = {
  'islamic-mirth': {
    label: "Heirs (Fara'id)",
    description: "Add family members. Shares are calculated automatically via Fara'id rules.",
    autoShares: true,
    requireRelationship: true,
    relationships: RELATIONSHIPS.extended,
    showFirstborn: false,
    badge: "🛡️ Fara'id Auto-Calculation"
  },
  'jewish': {
    label: "Heirs (Halacha)",
    description: "Add family members. Firstborn males may receive a double portion.",
    autoShares: true,
    requireRelationship: true,
    relationships: RELATIONSHIPS.extended,
    showFirstborn: true,
    badge: "✡️ Halachic Calculation"
  },
  'hindu': {
    label: "Legal Heirs (HSA)",
    description: "Add Class I heirs (Spouse, Children, Mother) first. If none, Class II heirs.",
    autoShares: true,
    requireRelationship: true,
    relationships: RELATIONSHIPS.hindu,
    showFirstborn: false,
    badge: "🕉️ Hindu Succession Act"
  },
  'christian': {
    label: "Beneficiaries",
    description: "Add family members, church, or charities.",
    autoShares: false, // Allows manual percentage for stewardship
    requireRelationship: false,
    relationships: RELATIONSHIPS.basic,
    showFirstborn: false,
    badge: null
  },
  'civil-law': {
    label: "Heirs & Beneficiaries",
    description: "Add reserved heirs (Spouse, Children) and discretionary beneficiaries.",
    autoShares: false, // Hybrid: Reserved is calculated, but users might want to see/edit
    requireRelationship: true, // Needed to identify reserved heirs
    relationships: RELATIONSHIPS.basic,
    showFirstborn: false,
    badge: "📜 Forced Heirship Rules Apply"
  },
  'common-law': {
    label: "Beneficiaries",
    description: "Add any beneficiaries and assign shares freely.",
    autoShares: false,
    requireRelationship: false,
    relationships: RELATIONSHIPS.basic,
    showFirstborn: false,
    badge: null
  },
  'chinese': {
    label: "Family & Heirs",
    description: "Add family members. Lineage and elderly care rules may apply.",
    autoShares: false,
    requireRelationship: true,
    relationships: RELATIONSHIPS.extended,
    showFirstborn: true, // Eldest son often has duties/privileges
    badge: "☯️ Customary Succession"
  },
  'japanese': {
    label: "Legal Heirs",
    description: "Add heirs for Ie system and Legitime calculations.",
    autoShares: true, // Legitime is strict
    requireRelationship: true,
    relationships: RELATIONSHIPS.basic,
    showFirstborn: true, // Head of family logic
    badge: "⛩️ Ie System & Legitime"
  },
  'african': {
    label: "Community & Family",
    description: "Add extended family members according to customary law.",
    autoShares: false,
    requireRelationship: true,
    relationships: RELATIONSHIPS.extended,
    showFirstborn: true,
    badge: "🌍 Ubuntu Principles"
  },
  'indigenous': {
    label: "Custodians",
    description: "Add custodians for collective stewardship.",
    autoShares: false,
    requireRelationship: false,
    relationships: RELATIONSHIPS.basic,
    showFirstborn: false,
    badge: "🪶 Collective Stewardship"
  },
  'custom': {
    label: "Beneficiaries",
    description: "Add beneficiaries for your Expert Mode distribution rules.",
    autoShares: false,
    requireRelationship: false,
    relationships: RELATIONSHIPS.basic,
    showFirstborn: false,
    badge: "⚡ Expert Mode"
  }
};

// Default config if type not found
const DEFAULT_CONFIG = {
  label: "Beneficiaries",
  description: "Add the people or entities who will inherit your digital assets.",
  autoShares: false,
  requireRelationship: false,
  relationships: RELATIONSHIPS.basic,
  showFirstborn: false,
  badge: null
};

const BeneficiaryManagement = React.memo(function BeneficiaryManagement({ formData, updateFormData, nextStep, prevStep }) {
  const templateType = formData.inheritanceTemplate?.type;
  const config = TEMPLATE_CONFIG[templateType] || DEFAULT_CONFIG;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [percentage, setPercentage] = useState('');
  const [relationship, setRelationship] = useState(config.relationships[0]);
  const [gender, setGender] = useState('male');
  const [isFirstborn, setIsFirstborn] = useState(false);
  const [type, setType] = useState('individual'); // individual, charity, church
  const [editingId, setEditingId] = useState(null);
  const [showWalletGen, setShowWalletGen] = useState(false);
  const [formError, setFormError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [importStatus, setImportStatus] = useState({ loading: false, error: null, success: null });

  // Initialize beneficiaries on mount if they don't have required fields (from EstateInterview)
  React.useEffect(() => {
    console.log('[BeneficiaryManagement] Initial beneficiaries:', formData.beneficiaries);
    if (formData.beneficiaries && formData.beneficiaries.length > 0) {
      const needsUpdate = formData.beneficiaries.some(
        (b) => !Object.prototype.hasOwnProperty.call(b, 'address')
      );
      if (needsUpdate) {
        const updatedBeneficiaries = formData.beneficiaries.map(b => ({
          ...b,
          id: b.id || Date.now() + Math.random(), // Ensure ID exists
          address: b.address || '',
          email: b.email || '',
          type: b.type || 'individual',
          gender: b.gender || 'male',
          isFirstborn: b.isFirstborn || false
        }));
        updateFormData('beneficiaries', updatedBeneficiaries);
        console.log('[BeneficiaryManagement] Updated beneficiaries from EstateInterview:', updatedBeneficiaries);
      } else {
        console.log('[BeneficiaryManagement] Beneficiaries already have required fields');
      }
    } else {
      console.log('[BeneficiaryManagement] No beneficiaries from previous step');
    }
  }, []);

  const importFromFamilyTree = async () => {
    setImportStatus({ loading: true, error: null, success: null });
    try {
      const response = await fetch(`${API.URL}/api/memoir/family-tree`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load family tree');
      }
      const members = data.members || [];
      if (members.length === 0) {
        setImportStatus({ loading: false, error: 'No family members found in Memoir.', success: null });
        return;
      }
      const mapped = members.map((member) => ({
        id: member.id || Date.now() + Math.random(),
        name: member.name,
        relationship: member.relationship || '',
        address: '',
        email: member.email || '',
        type: 'individual',
        gender: 'male',
        isFirstborn: false,
        percentage: config.autoShares ? 0 : 0,
      }));

      const existing = formData.beneficiaries || [];
      const merged = [...existing];
      mapped.forEach((candidate) => {
        const exists = merged.some((b) => b.name === candidate.name && b.relationship === candidate.relationship);
        if (!exists) {
          merged.push(candidate);
        }
      });

      updateFormData('beneficiaries', merged);
      setImportStatus({ loading: false, error: null, success: `Imported ${mapped.length} family members.` });
    } catch (err) {
      setImportStatus({ loading: false, error: err.message, success: null });
    }
  };

  const handleWalletGenerated = (newAddress) => {
    setAddress(newAddress);
    setShowWalletGen(false);
  };

  const addBeneficiary = () => {
    const errors = {};
    let hasErrors = false;

    // Validate name
    const nameValidation = validateName(name);
    if (!nameValidation.isValid) {
      errors.name = nameValidation.error;
      hasErrors = true;
    }

    // Validate email if provided
    if (email.trim()) {
      const emailValidation = validateEmail(email);
      if (!emailValidation.isValid) {
        errors.email = emailValidation.error;
        hasErrors = true;
      }
    }

    // Validate address if provided
    if (address.trim()) {
      const addressValidation = validateAddress(address, formData?.blockchain);
      if (!addressValidation.isValid) {
        errors.address = addressValidation.error;
        hasErrors = true;
      }
    }

    // Validate percentage if not auto-shares template
    if (!config.autoShares && percentage) {
      const percentageValidation = validatePercentage(percentage);
      if (!percentageValidation.isValid) {
        errors.percentage = percentageValidation.error;
        hasErrors = true;
      }
    }

    if (hasErrors) {
      setFieldErrors(errors);
      setFormError(Object.values(errors)[0]);
      return;
    }

    setFormError(null);
    setFieldErrors({});

    const newBeneficiary = {
      id: editingId || Date.now(),
      name: name.trim(),
      email: email.trim(),
      address: address.trim(),
      percentage: percentage ? parseFloat(percentage) : null,
      relationship: type === 'individual' ? relationship : null,
      gender: type === 'individual' ? gender : null,
      isFirstborn: type === 'individual' ? isFirstborn : false,
      type
    };

    if (editingId) {
      updateFormData('beneficiaries', beneficiaries.map(b =>
        b.id === editingId ? newBeneficiary : b
      ));
      setEditingId(null);
    } else {
      updateFormData('beneficiaries', [...beneficiaries, newBeneficiary]);
    }

    // Reset form
    setName('');
    setEmail('');
    setAddress('');
    setPercentage('');
    setRelationship(config.relationships[0]);
    setGender('male');
    setIsFirstborn(false);
    setType('individual');
  };

  const removeBeneficiary = (id) => {
    updateFormData('beneficiaries', beneficiaries.filter(b => b.id !== id));
  };

  const editBeneficiary = (beneficiary) => {
    setName(beneficiary.name);
    setEmail(beneficiary.email || '');
    setAddress(beneficiary.address);
    setPercentage(beneficiary.percentage?.toString() || '');
    setRelationship(beneficiary.relationship || config.relationships[0]);
    setGender(beneficiary.gender || 'male');
    setIsFirstborn(beneficiary.isFirstborn || false);
    setType(beneficiary.type || 'individual');
    setEditingId(beneficiary.id);
  };

  // Ensure beneficiaries is always an array
  const beneficiaries = formData.beneficiaries || [];
  const totalPercentage = beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);

  return (
    <div className="wizard-step">
      <div className="step-header">
        <h2>{config.label}</h2>
        <p>{config.description}</p>
        {config.badge && (
          <div className="info-badge" style={{ marginTop: '1rem', background: 'rgba(207, 181, 59, 0.1)', color: 'var(--color-accent)', padding: '0.5rem 1rem', borderRadius: '8px', display: 'inline-block', border: '1px solid rgba(207, 181, 59, 0.3)' }}>
            {config.badge}
          </div>
        )}
      </div>

      <div className="form-group">
        <label>Beneficiary Type</label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="individual">Individual</option>
          <option value="charity">Charity / NGO</option>
          <option value="church">Church / Religious Institution</option>
        </select>
      </div>

      {type === 'individual' && (
        <div className="form-row" style={{ display: 'flex', gap: '1rem' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Relationship {config.requireRelationship && <span style={{ color: 'red' }}>*</span>}</label>
            <select value={relationship} onChange={(e) => setRelationship(e.target.value)}>
              {config.relationships.map(rel => (
                <option key={rel} value={rel}>
                  {rel.charAt(0).toUpperCase() + rel.slice(1).replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            {config.requireRelationship && (
              <p className="help-text" style={{ marginTop: '0.25rem', color: 'var(--color-accent)' }}>
                Required for inheritance calculation.
              </p>
            )}
          </div>

          <div className="form-group" style={{ flex: 1 }}>
            <label>Gender</label>
            <select value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
        </div>
      )}

      {type === 'individual' && config.showFirstborn && (
        <div className="form-group checkbox-group">
          <input
            type="checkbox"
            id="isFirstborn"
            checked={isFirstborn}
            onChange={(e) => setIsFirstborn(e.target.checked)}
          />
          <label htmlFor="isFirstborn">Is Firstborn? (Crucial for this inheritance type)</label>
        </div>
      )}

      <div className="form-group">
        <label>Name</label>
        <input
          type="text"
          placeholder="Enter name or alias"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) {
              const validation = validateName(e.target.value);
              if (validation.isValid) {
                setFieldErrors(prev => {
                  const next = { ...prev };
                  delete next.name;
                  return next;
                });
              }
            }
          }}
          onBlur={() => {
            const validation = validateName(name);
            if (!validation.isValid) {
              setFieldErrors(prev => ({ ...prev, name: validation.error }));
            }
          }}
          style={{
            borderColor: fieldErrors.name ? 'var(--color-error)' : undefined
          }}
        />
        {fieldErrors.name && (
          <p style={{ color: 'var(--color-error)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div className="form-group">
        <label>Email Address (Optional)</label>
        <input
          type="email"
          placeholder="beneficiary@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) {
              const validation = validateEmail(e.target.value);
              if (validation.isValid) {
                setFieldErrors(prev => {
                  const next = { ...prev };
                  delete next.email;
                  return next;
                });
              }
            }
          }}
          onBlur={() => {
            if (email.trim()) {
              const validation = validateEmail(email);
              if (!validation.isValid) {
                setFieldErrors(prev => ({ ...prev, email: validation.error }));
              }
            }
          }}
          style={{
            borderColor: fieldErrors.email ? 'var(--color-error)' : undefined
          }}
        />
        {fieldErrors.email && (
          <p style={{ color: 'var(--color-error)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            {fieldErrors.email}
          </p>
        )}
        <p className="help-text">
          Used for notifications and email-based claims.
        </p>
      </div>

      <div className="form-group">
        <label>Wallet Address</label>
        <div className="info-box" style={{
          background: 'var(--color-surface)',
          padding: '1rem',
          borderRadius: '8px',
          marginBottom: '1rem',
          fontSize: '0.9rem'
        }}>
          <strong>No Wallet?</strong> Use email-based claim, or generate a new wallet for them below.
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="text"
            placeholder={formData.blockchain === 'solana' ? 'Enter Solana address' : '0x...'}
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              if (fieldErrors.address) {
                const validation = validateAddress(e.target.value, formData?.blockchain);
                if (validation.isValid) {
                  setFieldErrors(prev => {
                    const next = { ...prev };
                    delete next.address;
                    return next;
                  });
                }
              }
            }}
            onBlur={() => {
              if (address.trim()) {
                const validation = validateAddress(address, formData?.blockchain);
                if (!validation.isValid) {
                  setFieldErrors(prev => ({ ...prev, address: validation.error }));
                }
              }
            }}
            style={{
              flex: 1,
              borderColor: fieldErrors.address ? 'var(--color-error)' : undefined
            }}
          />
          <button
            className="btn btn-secondary"
            onClick={() => setShowWalletGen(true)}
            title="Generate New Wallet"
            style={{ padding: '0 1rem' }}
          >
            <Wallet size={18} />
          </button>
        </div>
        {fieldErrors.address && (
          <p style={{ color: 'var(--color-error)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            {fieldErrors.address}
          </p>
        )}
      </div>

      <AnimatePresence>
        {showWalletGen && (
          <WalletGenerator
            blockchain={formData.blockchain === 'solana' ? 'solana' : 'evm'}
            onWalletGenerated={handleWalletGenerated}
            onClose={() => setShowWalletGen(false)}
          />
        )}
      </AnimatePresence>

      {!config.autoShares && (
        <div className="form-group">
          <label>Percentage Share (%)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            max="100"
            placeholder="e.g., 50"
            value={percentage}
            onChange={(e) => setPercentage(e.target.value)}
          />
          <p className="help-text">
            Specify the share for this beneficiary. Total must equal 100%.
          </p>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <button className="btn btn-secondary" onClick={addBeneficiary}>
        <Plus size={16} style={{ marginRight: '0.5rem', display: 'inline' }} />
        {editingId ? 'Update Beneficiary' : 'Add Beneficiary'}
        </button>
        <button
          className="btn btn-secondary"
          onClick={importFromFamilyTree}
          disabled={importStatus.loading}
        >
          {importStatus.loading ? 'Importing...' : 'Import from Memoir'}
        </button>
      </div>
      {importStatus.error && (
        <div className="error-message" style={{ marginBottom: '1rem' }}>
          {importStatus.error}
        </div>
      )}
      {importStatus.success && (
        <div className="success-message" style={{ marginBottom: '1rem' }}>
          {importStatus.success}
        </div>
      )}

      {beneficiaries.length > 0 && (
        <div className="beneficiaries-list">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3>Added {config.label}</h3>
            {!config.autoShares && totalPercentage > 0 && (
              <span className={totalPercentage > 100 ? 'error-message' : 'success-message'}>
                Total: {totalPercentage.toFixed(2)}%
              </span>
            )}
          </div>

          {/* Warning for missing wallet addresses */}
          {beneficiaries.some(b => !b.address) && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1rem',
              background: 'var(--color-warning-bg)',
              border: '1px solid var(--color-status-yellow-border)',
              borderRadius: '8px',
              marginBottom: '1rem',
              fontSize: '0.9rem',
              color: 'var(--color-warning)'
            }}>
              <AlertCircle size={18} />
              <span>Some beneficiaries are missing wallet addresses. Click edit to add them.</span>
            </div>
          )}
          <AnimatePresence>
            {beneficiaries.map((beneficiary) => (
              <motion.div
                key={beneficiary.id}
                className="card"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="card-header">
                  <div>
                    <div className="card-title">
                      {beneficiary.name}
                      {beneficiary.relationship && (
                        <span style={{ fontSize: '0.8rem', opacity: 0.6, marginLeft: '0.5rem', fontWeight: 'normal' }}>
                          ({beneficiary.relationship.replace(/_/g, ' ')})
                        </span>
                      )}
                    </div>
                    {beneficiary.email && (
                      <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>{beneficiary.email}</div>
                    )}
                    <div style={{ fontSize: '0.85rem', opacity: 0.7, marginTop: '0.25rem' }}>
                      {beneficiary.address ? (
                        <>{beneficiary.address.slice(0, 10)}...{beneficiary.address.slice(-8)}</>
                      ) : (
                        <span style={{ color: 'var(--color-warning)', fontStyle: 'italic' }}>
                          ⚠️ Wallet address needed
                        </span>
                      )}
                    </div>
                    {config.autoShares ? (
                      <div style={{ fontSize: '0.9rem', marginTop: '0.5rem', color: 'var(--color-accent)' }}>
                        Share: Automatic Calculation
                      </div>
                    ) : (
                      beneficiary.percentage !== null && (
                        <div style={{ fontSize: '0.9rem', marginTop: '0.5rem', color: 'var(--color-accent)' }}>
                          {beneficiary.percentage}% share
                        </div>
                      )
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn-icon" onClick={() => editBeneficiary(beneficiary)}>
                      <Edit size={18} />
                    </button>
                    <button className="btn-icon" onClick={() => removeBeneficiary(beneficiary.id)}>
                      <X size={20} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {beneficiaries.length === 0 && (
        <div className="empty-state">
          <p style={{ opacity: 0.6, textAlign: 'center', padding: '2rem' }}>
            No {config.label.toLowerCase()} added yet.
          </p>
        </div>
      )}

      <div className="button-group">
        <button className="btn btn-secondary" onClick={prevStep}>
          ← Previous
        </button>
        <button
          className="btn btn-primary"
          onClick={nextStep}
          disabled={beneficiaries.length === 0}
        >
          Next Step →
        </button>
      </div>
    </div>
  );
});

export default BeneficiaryManagement;
