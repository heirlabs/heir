import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Building2, Home, ScrollText, FileText, Gavel, Shield,
  Check, ChevronRight, Info, AlertCircle, Clock, DollarSign
} from 'lucide-react';

// Icons for categories
const CATEGORY_ICONS = {
  business_formation: Building2,
  deed_recording: Home,
  annual_report: ScrollText,
  amendment: FileText,
  court_filing: Gavel,
  insurance_policy_filing: Shield
};

// International filing types by country
const INTERNATIONAL_TYPES = {
  gbr: {
    business_formation: [
      { id: 'ltd_formation', name: 'Private Limited Company (Ltd)', description: 'Standard UK limited company', fee: '£12' },
      { id: 'plc_formation', name: 'Public Limited Company (PLC)', description: 'For public trading', fee: '£40' },
      { id: 'llp_formation', name: 'Limited Liability Partnership', description: 'Partnership with limited liability', fee: '£12' },
      { id: 'cic_formation', name: 'Community Interest Company', description: 'Social enterprise structure', fee: '£27' }
    ],
    annual_report: [
      { id: 'confirmation_statement', name: 'Confirmation Statement', description: 'Annual filing confirming company details', fee: '£13' },
      { id: 'annual_accounts', name: 'Annual Accounts', description: 'File company accounts with Companies House', fee: 'Free' }
    ]
  },
  deu: {
    business_formation: [
      { id: 'gmbh_formation', name: 'GmbH (Gesellschaft mit beschränkter Haftung)', description: 'German limited liability company, €25,000 min capital', fee: '€150+' },
      { id: 'ug_formation', name: 'UG (haftungsbeschränkt)', description: 'Mini-GmbH with €1 minimum capital', fee: '€125+' },
      { id: 'ag_formation', name: 'AG (Aktiengesellschaft)', description: 'German stock corporation', fee: '€450+' }
    ]
  },
  fra: {
    business_formation: [
      { id: 'sarl_formation', name: 'SARL (Société à responsabilité limitée)', description: 'French limited liability company', fee: '€150+' },
      { id: 'sas_formation', name: 'SAS (Société par actions simplifiée)', description: 'Simplified joint-stock company', fee: '€200+' },
      { id: 'eurl_formation', name: 'EURL (Single-member SARL)', description: 'One-person limited company', fee: '€150+' }
    ]
  },
  sgp: {
    business_formation: [
      { id: 'pte_ltd_formation', name: 'Private Limited Company (Pte Ltd)', description: 'Standard Singapore company', fee: 'S$315' },
      { id: 'llp_formation', name: 'Limited Liability Partnership', description: 'Partnership structure', fee: 'S$165' }
    ]
  },
  are: {
    business_formation: [
      { id: 'freezone_llc', name: 'Free Zone LLC', description: 'Company in UAE Free Zone', fee: 'Varies by zone' },
      { id: 'mainland_llc', name: 'Mainland LLC', description: 'Standard UAE company', fee: 'AED 15,000+' },
      { id: 'difc_company', name: 'DIFC Company', description: 'Dubai International Financial Centre', fee: 'USD 8,000+' }
    ]
  },
  cym: {
    business_formation: [
      { id: 'exempt_company', name: 'Exempted Company', description: 'Standard Cayman company for international business', fee: 'USD 1,000+' },
      { id: 'llc_formation', name: 'Limited Liability Company', description: 'Flexible LLC structure', fee: 'USD 1,500+' }
    ]
  }
};

function FilingTypeSelector({ 
  categories, 
  selectedCategory, 
  selectedType, 
  jurisdiction, 
  requirements,
  onChange, 
  errors 
}) {
  const hasError = (field) => errors?.some(e => e.field === field);
  const getError = (field) => errors?.find(e => e.field === field)?.message;

  // Get filing types for the selected category and jurisdiction
  const filingTypes = useMemo(() => {
    if (!selectedCategory) return [];
    
    // Check for international types first
    if (jurisdiction.country !== 'usa' && INTERNATIONAL_TYPES[jurisdiction.country]) {
      const countryTypes = INTERNATIONAL_TYPES[jurisdiction.country][selectedCategory];
      if (countryTypes) return countryTypes;
    }
    
    // Fall back to API categories
    const category = categories.find(c => c.id === selectedCategory);
    return category?.types || [];
  }, [selectedCategory, categories, jurisdiction]);

  const styles = {
    section: {
      marginBottom: '2rem'
    },
    sectionTitle: {
      fontSize: '1.1rem',
      fontWeight: '600',
      color: 'var(--color-text)',
      marginBottom: '1rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    categoryGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
      gap: '1rem'
    },
    categoryCard: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '16px',
      padding: '1.5rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease'
    },
    categoryCardSelected: {
      background: 'rgba(207, 181, 59, 0.1)',
      borderColor: '#cfb53b'
    },
    categoryHeader: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: '1rem',
      marginBottom: '0.75rem'
    },
    categoryIcon: {
      width: '48px',
      height: '48px',
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    },
    categoryName: {
      fontSize: '1rem',
      fontWeight: '600',
      color: 'var(--color-text)',
      marginBottom: '0.25rem'
    },
    categoryDesc: {
      fontSize: '0.85rem',
      color: 'var(--color-text-muted)',
      lineHeight: 1.4
    },
    typesList: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      marginTop: '1.5rem'
    },
    typeCard: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '1rem 1.25rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    typeCardSelected: {
      background: 'rgba(207, 181, 59, 0.1)',
      borderColor: '#cfb53b'
    },
    typeInfo: {
      flex: 1
    },
    typeName: {
      fontSize: '0.95rem',
      fontWeight: '500',
      color: 'var(--color-text)',
      marginBottom: '0.25rem'
    },
    typeDesc: {
      fontSize: '0.8rem',
      color: 'var(--color-text-muted)'
    },
    typeFee: {
      fontSize: '0.85rem',
      color: '#cfb53b',
      fontWeight: '500',
      display: 'flex',
      alignItems: 'center',
      gap: '0.25rem'
    },
    requirementsBox: {
      background: 'rgba(59, 130, 246, 0.1)',
      border: '1px solid rgba(59, 130, 246, 0.3)',
      borderRadius: '12px',
      padding: '1.25rem',
      marginTop: '1.5rem'
    },
    requirementsTitle: {
      fontSize: '0.9rem',
      fontWeight: '600',
      color: '#60a5fa',
      marginBottom: '0.75rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    requirementsList: {
      listStyle: 'none',
      padding: 0,
      margin: 0
    },
    requirementItem: {
      fontSize: '0.85rem',
      color: 'var(--color-text-muted)',
      padding: '0.25rem 0',
      display: 'flex',
      alignItems: 'flex-start',
      gap: '0.5rem'
    },
    warningBox: {
      background: 'rgba(245, 158, 11, 0.1)',
      border: '1px solid rgba(245, 158, 11, 0.3)',
      borderRadius: '12px',
      padding: '1rem',
      marginTop: '1rem',
      display: 'flex',
      gap: '0.75rem'
    },
    errorText: {
      color: '#ef4444',
      fontSize: '0.85rem',
      marginTop: '0.5rem'
    }
  };

  const getCategoryGradient = (categoryId) => {
    const gradients = {
      business_formation: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
      deed_recording: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
      annual_report: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
      amendment: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      court_filing: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
      insurance_policy_filing: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)'
    };
    return gradients[categoryId] || gradients.business_formation;
  };

  return (
    <div>
      {/* Category Selection */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>
          <FileText size={20} color="#cfb53b" />
          Select Filing Category
        </h3>

        <div style={styles.categoryGrid}>
          {categories.map((category) => {
            const Icon = CATEGORY_ICONS[category.id] || FileText;
            const isSelected = selectedCategory === category.id;
            
            return (
              <motion.div
                key={category.id}
                style={{
                  ...styles.categoryCard,
                  ...(isSelected ? styles.categoryCardSelected : {})
                }}
                whileHover={{ scale: 1.02, borderColor: 'rgba(207, 181, 59, 0.5)' }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onChange({ category: category.id, filingType: '' })}
              >
                <div style={styles.categoryHeader}>
                  <div style={{ 
                    ...styles.categoryIcon, 
                    background: getCategoryGradient(category.id) 
                  }}>
                    <Icon size={24} color="white" />
                  </div>
                  <div>
                    <div style={styles.categoryName}>{category.name}</div>
                    <div style={styles.categoryDesc}>{category.description}</div>
                  </div>
                </div>
                {isSelected && (
                  <Check size={18} color="#cfb53b" style={{ position: 'absolute', top: '1rem', right: '1rem' }} />
                )}
              </motion.div>
            );
          })}
        </div>

        {hasError('category') && (
          <div style={styles.errorText}>{getError('category')}</div>
        )}
      </div>

      {/* Filing Type Selection */}
      {selectedCategory && filingTypes.length > 0 && (
        <motion.div 
          style={styles.section}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h3 style={styles.sectionTitle}>
            <ChevronRight size={20} color="#cfb53b" />
            Select Filing Type
          </h3>

          <div style={styles.typesList}>
            {filingTypes.map((type) => {
              const isSelected = selectedType === type.id;
              
              return (
                <motion.div
                  key={type.id}
                  style={{
                    ...styles.typeCard,
                    ...(isSelected ? styles.typeCardSelected : {})
                  }}
                  whileHover={{ background: 'var(--color-surface)' }}
                  onClick={() => onChange({ filingType: type.id })}
                >
                  <div style={styles.typeInfo}>
                    <div style={styles.typeName}>{type.name}</div>
                    {type.description && (
                      <div style={styles.typeDesc}>{type.description}</div>
                    )}
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {type.fee && (
                      <div style={styles.typeFee}>
                        <DollarSign size={14} />
                        {type.fee}
                      </div>
                    )}
                    {isSelected && <Check size={18} color="#cfb53b" />}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {hasError('filingType') && (
            <div style={styles.errorText}>{getError('filingType')}</div>
          )}
        </motion.div>
      )}

      {/* Requirements Info */}
      {requirements && selectedType && (
        <motion.div 
          style={styles.requirementsBox}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div style={styles.requirementsTitle}>
            <Info size={18} />
            Filing Requirements for {jurisdiction.state}
          </div>
          <ul style={styles.requirementsList}>
            {requirements.requiredDocuments?.map((doc, idx) => (
              <li key={idx} style={styles.requirementItem}>
                <Check size={14} color="#22c55e" style={{ marginTop: '2px' }} />
                {doc}
              </li>
            ))}
            {requirements.processingTime && (
              <li style={styles.requirementItem}>
                <Clock size={14} color="#60a5fa" style={{ marginTop: '2px' }} />
                Processing time: {requirements.processingTime}
              </li>
            )}
          </ul>
          
          {requirements.warnings?.map((warning, idx) => (
            <div key={idx} style={styles.warningBox}>
              <AlertCircle size={18} color="#f59e0b" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.85rem', color: '#fcd34d' }}>{warning}</span>
            </div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

export default FilingTypeSelector;
