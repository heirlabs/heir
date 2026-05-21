import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Briefcase, MapPin, Globe, Check,
  ChevronRight, Award, AlertCircle,
  Upload, FileText, Building, GraduationCap
} from 'lucide-react';
import { API } from '../../config';

const PROFESSIONAL_TYPES = [
  { id: 'estate_attorney', name: 'Estate Planning Attorney', icon: '⚖️', description: 'Licensed attorney specializing in wills, trusts, and estate law' },
  { id: 'tax_attorney', name: 'Tax Attorney', icon: '📊', description: 'Attorney specializing in tax law and estate tax planning' },
  { id: 'cpa', name: 'Certified Public Accountant', icon: '🧮', description: 'CPA with estate and trust taxation experience' },
  { id: 'cfp', name: 'Certified Financial Planner', icon: '💼', description: 'CFP® professional for wealth and estate planning' },
  { id: 'wealth_manager', name: 'Wealth Manager', icon: '💰', description: 'Investment and wealth preservation specialist' },
  { id: 'insurance_specialist', name: 'Insurance Specialist', icon: '🛡️', description: 'Life insurance and estate liquidity planning' },
  { id: 'trust_officer', name: 'Trust Officer', icon: '🏦', description: 'Bank or trust company fiduciary specialist' },
  { id: 'islamic_scholar', name: 'Islamic Finance Scholar', icon: '☪️', description: 'Sharia-compliant inheritance and finance expert' }
];

const SPECIALIZATIONS = [
  { id: 'estate_planning', name: 'Estate Planning' },
  { id: 'crypto_assets', name: 'Cryptocurrency & Digital Assets' },
  { id: 'real_estate', name: 'Real Estate' },
  { id: 'business_succession', name: 'Business Succession' },
  { id: 'family_trusts', name: 'Family Trusts' },
  { id: 'charitable_giving', name: 'Charitable Giving' },
  { id: 'tax_planning', name: 'Tax Planning' },
  { id: 'international_planning', name: 'International Planning' },
  { id: 'islamic_inheritance', name: 'Islamic Inheritance Law' },
  { id: 'elder_law', name: 'Elder Law' },
  { id: 'probate', name: 'Probate' },
  { id: 'asset_protection', name: 'Asset Protection' }
];

// Global jurisdictions data
const COUNTRIES = [
  { code: 'US', name: 'United States', hasStates: true },
  { code: 'UK', name: 'United Kingdom', hasStates: true },
  { code: 'CA', name: 'Canada', hasStates: true },
  { code: 'AU', name: 'Australia', hasStates: true },
  { code: 'AE', name: 'United Arab Emirates', hasStates: true },
  { code: 'SA', name: 'Saudi Arabia', hasStates: false },
  { code: 'QA', name: 'Qatar', hasStates: false },
  { code: 'KW', name: 'Kuwait', hasStates: false },
  { code: 'BH', name: 'Bahrain', hasStates: false },
  { code: 'OM', name: 'Oman', hasStates: false },
  { code: 'SG', name: 'Singapore', hasStates: false },
  { code: 'HK', name: 'Hong Kong', hasStates: false },
  { code: 'MY', name: 'Malaysia', hasStates: true },
  { code: 'ID', name: 'Indonesia', hasStates: false },
  { code: 'PH', name: 'Philippines', hasStates: false },
  { code: 'IN', name: 'India', hasStates: true },
  { code: 'PK', name: 'Pakistan', hasStates: true },
  { code: 'DE', name: 'Germany', hasStates: true },
  { code: 'FR', name: 'France', hasStates: false },
  { code: 'IT', name: 'Italy', hasStates: false },
  { code: 'ES', name: 'Spain', hasStates: true },
  { code: 'PT', name: 'Portugal', hasStates: false },
  { code: 'NL', name: 'Netherlands', hasStates: false },
  { code: 'BE', name: 'Belgium', hasStates: false },
  { code: 'CH', name: 'Switzerland', hasStates: true },
  { code: 'AT', name: 'Austria', hasStates: false },
  { code: 'IE', name: 'Ireland', hasStates: false },
  { code: 'NZ', name: 'New Zealand', hasStates: false },
  { code: 'ZA', name: 'South Africa', hasStates: true },
  { code: 'NG', name: 'Nigeria', hasStates: true },
  { code: 'KE', name: 'Kenya', hasStates: false },
  { code: 'EG', name: 'Egypt', hasStates: false },
  { code: 'JO', name: 'Jordan', hasStates: false },
  { code: 'LB', name: 'Lebanon', hasStates: false },
  { code: 'TR', name: 'Turkey', hasStates: false },
  { code: 'IL', name: 'Israel', hasStates: false },
  { code: 'JP', name: 'Japan', hasStates: true },
  { code: 'KR', name: 'South Korea', hasStates: false },
  { code: 'TW', name: 'Taiwan', hasStates: false },
  { code: 'CN', name: 'China', hasStates: true },
  { code: 'BR', name: 'Brazil', hasStates: true },
  { code: 'MX', name: 'Mexico', hasStates: true },
  { code: 'AR', name: 'Argentina', hasStates: true },
  { code: 'CL', name: 'Chile', hasStates: false },
  { code: 'CO', name: 'Colombia', hasStates: false }
].sort((a, b) => a.name.localeCompare(b.name));

const SUBDIVISIONS = {
  US: [
    { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
    { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
    { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' }, { code: 'DC', name: 'District of Columbia' },
    { code: 'FL', name: 'Florida' }, { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' },
    { code: 'ID', name: 'Idaho' }, { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' },
    { code: 'IA', name: 'Iowa' }, { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' },
    { code: 'LA', name: 'Louisiana' }, { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' },
    { code: 'MA', name: 'Massachusetts' }, { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' },
    { code: 'MS', name: 'Mississippi' }, { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' },
    { code: 'NE', name: 'Nebraska' }, { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' },
    { code: 'NJ', name: 'New Jersey' }, { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' },
    { code: 'NC', name: 'North Carolina' }, { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' },
    { code: 'OK', name: 'Oklahoma' }, { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' },
    { code: 'PR', name: 'Puerto Rico' }, { code: 'RI', name: 'Rhode Island' }, { code: 'SC', name: 'South Carolina' },
    { code: 'SD', name: 'South Dakota' }, { code: 'TN', name: 'Tennessee' }, { code: 'TX', name: 'Texas' },
    { code: 'UT', name: 'Utah' }, { code: 'VT', name: 'Vermont' }, { code: 'VA', name: 'Virginia' },
    { code: 'WA', name: 'Washington' }, { code: 'WV', name: 'West Virginia' }, { code: 'WI', name: 'Wisconsin' },
    { code: 'WY', name: 'Wyoming' }
  ],
  UK: [
    { code: 'ENG', name: 'England & Wales' },
    { code: 'SCT', name: 'Scotland' },
    { code: 'NIR', name: 'Northern Ireland' }
  ],
  CA: [
    { code: 'AB', name: 'Alberta' }, { code: 'BC', name: 'British Columbia' }, { code: 'MB', name: 'Manitoba' },
    { code: 'NB', name: 'New Brunswick' }, { code: 'NL', name: 'Newfoundland & Labrador' },
    { code: 'NS', name: 'Nova Scotia' }, { code: 'NT', name: 'Northwest Territories' },
    { code: 'NU', name: 'Nunavut' }, { code: 'ON', name: 'Ontario' }, { code: 'PE', name: 'Prince Edward Island' },
    { code: 'QC', name: 'Quebec' }, { code: 'SK', name: 'Saskatchewan' }, { code: 'YT', name: 'Yukon' }
  ],
  AU: [
    { code: 'NSW', name: 'New South Wales' }, { code: 'VIC', name: 'Victoria' },
    { code: 'QLD', name: 'Queensland' }, { code: 'WA', name: 'Western Australia' },
    { code: 'SA', name: 'South Australia' }, { code: 'TAS', name: 'Tasmania' },
    { code: 'ACT', name: 'Australian Capital Territory' }, { code: 'NT', name: 'Northern Territory' }
  ],
  AE: [
    { code: 'AUH', name: 'Abu Dhabi' }, { code: 'DXB', name: 'Dubai' }, { code: 'SHJ', name: 'Sharjah' },
    { code: 'AJM', name: 'Ajman' }, { code: 'UAQ', name: 'Umm Al Quwain' },
    { code: 'RAK', name: 'Ras Al Khaimah' }, { code: 'FUJ', name: 'Fujairah' },
    { code: 'DIFC', name: 'DIFC (Dubai International Financial Centre)' },
    { code: 'ADGM', name: 'ADGM (Abu Dhabi Global Market)' }
  ],
  IN: [
    { code: 'DL', name: 'Delhi' }, { code: 'MH', name: 'Maharashtra' }, { code: 'KA', name: 'Karnataka' },
    { code: 'TN', name: 'Tamil Nadu' }, { code: 'GJ', name: 'Gujarat' }, { code: 'WB', name: 'West Bengal' },
    { code: 'RJ', name: 'Rajasthan' }, { code: 'UP', name: 'Uttar Pradesh' }, { code: 'TG', name: 'Telangana' },
    { code: 'KL', name: 'Kerala' }, { code: 'PB', name: 'Punjab' }, { code: 'HR', name: 'Haryana' }
  ],
  DE: [
    { code: 'BW', name: 'Baden-Württemberg' }, { code: 'BY', name: 'Bavaria' }, { code: 'BE', name: 'Berlin' },
    { code: 'BB', name: 'Brandenburg' }, { code: 'HB', name: 'Bremen' }, { code: 'HH', name: 'Hamburg' },
    { code: 'HE', name: 'Hesse' }, { code: 'NI', name: 'Lower Saxony' }, { code: 'MV', name: 'Mecklenburg-Vorpommern' },
    { code: 'NW', name: 'North Rhine-Westphalia' }, { code: 'RP', name: 'Rhineland-Palatinate' },
    { code: 'SL', name: 'Saarland' }, { code: 'SN', name: 'Saxony' }, { code: 'ST', name: 'Saxony-Anhalt' },
    { code: 'SH', name: 'Schleswig-Holstein' }, { code: 'TH', name: 'Thuringia' }
  ],
  CH: [
    { code: 'ZH', name: 'Zürich' }, { code: 'BE', name: 'Bern' }, { code: 'GE', name: 'Geneva' },
    { code: 'VD', name: 'Vaud' }, { code: 'BS', name: 'Basel-Stadt' }, { code: 'ZG', name: 'Zug' }
  ],
  ES: [
    { code: 'MD', name: 'Madrid' }, { code: 'CT', name: 'Catalonia' }, { code: 'AN', name: 'Andalusia' },
    { code: 'VC', name: 'Valencia' }, { code: 'PV', name: 'Basque Country' }, { code: 'GA', name: 'Galicia' }
  ],
  MY: [
    { code: 'KUL', name: 'Kuala Lumpur' }, { code: 'SGR', name: 'Selangor' }, { code: 'JHR', name: 'Johor' },
    { code: 'PNG', name: 'Penang' }, { code: 'SBH', name: 'Sabah' }, { code: 'SWK', name: 'Sarawak' }
  ],
  PK: [
    { code: 'PB', name: 'Punjab' }, { code: 'SD', name: 'Sindh' }, { code: 'KP', name: 'Khyber Pakhtunkhwa' },
    { code: 'BA', name: 'Balochistan' }, { code: 'IS', name: 'Islamabad' }
  ],
  ZA: [
    { code: 'GP', name: 'Gauteng' }, { code: 'WC', name: 'Western Cape' }, { code: 'KZN', name: 'KwaZulu-Natal' },
    { code: 'EC', name: 'Eastern Cape' }, { code: 'FS', name: 'Free State' }
  ],
  NG: [
    { code: 'LA', name: 'Lagos' }, { code: 'AB', name: 'Abuja (FCT)' }, { code: 'KN', name: 'Kano' },
    { code: 'RV', name: 'Rivers' }, { code: 'OY', name: 'Oyo' }
  ],
  JP: [
    { code: 'TK', name: 'Tokyo' }, { code: 'OS', name: 'Osaka' }, { code: 'KC', name: 'Kanagawa' },
    { code: 'AI', name: 'Aichi' }, { code: 'FK', name: 'Fukuoka' }
  ],
  CN: [
    { code: 'BJ', name: 'Beijing' }, { code: 'SH', name: 'Shanghai' }, { code: 'GD', name: 'Guangdong' },
    { code: 'JS', name: 'Jiangsu' }, { code: 'ZJ', name: 'Zhejiang' }, { code: 'SC', name: 'Sichuan' }
  ],
  BR: [
    { code: 'SP', name: 'São Paulo' }, { code: 'RJ', name: 'Rio de Janeiro' }, { code: 'MG', name: 'Minas Gerais' },
    { code: 'BA', name: 'Bahia' }, { code: 'RS', name: 'Rio Grande do Sul' }, { code: 'PR', name: 'Paraná' }
  ],
  MX: [
    { code: 'CMX', name: 'Mexico City' }, { code: 'JAL', name: 'Jalisco' }, { code: 'NLE', name: 'Nuevo León' },
    { code: 'MEX', name: 'State of Mexico' }, { code: 'VER', name: 'Veracruz' }
  ],
  AR: [
    { code: 'BA', name: 'Buenos Aires' }, { code: 'CBA', name: 'Córdoba' }, { code: 'SF', name: 'Santa Fe' },
    { code: 'MZA', name: 'Mendoza' }
  ]
};

function AdvisorApply() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  
  const [formData, setFormData] = useState({
    professionalType: '',
    title: '',
    firm: '',
    firmWebsite: '',
    yearsExperience: '',
    specializations: [],
    jurisdictions: [{
      country: '',
      state: '',
      isLicensed: true,
      licenseNumber: '',
      licenseExpiry: ''
    }],
    languages: ['en'],
    education: [{
      institution: '',
      degree: '',
      year: ''
    }],
    bio: '',
    consultationType: 'both',
    consultationRate: '',
    acceptingClients: true,
    linkedIn: '',
    website: ''
  });

  // Dev bypass headers for testing
  const getHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (import.meta.env.DEV) {
      headers['x-dev-bypass'] = 'true';
    }
    return headers;
  };

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleSpecialization = (id) => {
    setFormData(prev => ({
      ...prev,
      specializations: prev.specializations.includes(id)
        ? prev.specializations.filter(s => s !== id)
        : [...prev.specializations, id]
    }));
  };

  const updateJurisdiction = (index, field, value) => {
    setFormData(prev => {
      const jurisdictions = [...prev.jurisdictions];
      jurisdictions[index] = { ...jurisdictions[index], [field]: value };
      return { ...prev, jurisdictions };
    });
  };

  const addJurisdiction = () => {
    setFormData(prev => ({
      ...prev,
      jurisdictions: [...prev.jurisdictions, {
        country: '',
        state: '',
        isLicensed: true,
        licenseNumber: '',
        licenseExpiry: ''
      }]
    }));
  };

  const removeJurisdiction = (index) => {
    setFormData(prev => ({
      ...prev,
      jurisdictions: prev.jurisdictions.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    
    try {
      const response = await fetch(`${API.URL}/api/advisors/apply`, {
        method: 'POST',
        credentials: 'include',
        headers: getHeaders(),
        body: JSON.stringify(formData)
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit application');
      }
      
      setSuccess(true);
    } catch (err) {
      console.error('Error submitting application:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div style={styles.container}>
        <div style={styles.successCard}>
          <div style={styles.successIcon}>
            <Check size={48} color="#34a853" />
          </div>
          <h2 style={styles.successTitle}>Application Submitted!</h2>
          <p style={styles.successText}>
            Thank you for applying to join our advisor network. Our team will review your 
            credentials and get back to you within 3-5 business days.
          </p>
          <p style={styles.successSubtext}>
            You'll receive an email notification once your application has been reviewed.
          </p>
          <button 
            style={styles.primaryButton}
            onClick={() => navigate('/community/advisors')}
          >
            Return to Advisor Directory
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <Link to="/community/advisors" style={styles.backLink}>← Advisor Directory</Link>
        <h1 style={styles.title}>Join Our Advisor Network</h1>
        <p style={styles.subtitle}>
          Connect with clients seeking estate planning expertise
        </p>
      </header>

      {/* Progress Steps */}
      <div style={styles.progress}>
        {[1, 2, 3, 4].map(s => (
          <div 
            key={s} 
            style={{
              ...styles.progressStep,
              ...(s === step && styles.progressStepActive),
              ...(s < step && styles.progressStepComplete)
            }}
          >
            {s < step ? <Check size={16} /> : s}
          </div>
        ))}
      </div>

      {/* Step 1: Professional Type */}
      {step === 1 && (
        <div style={styles.stepContent}>
          <h2 style={styles.stepTitle}>What type of professional are you?</h2>
          <div style={styles.typeGrid}>
            {PROFESSIONAL_TYPES.map(type => (
              <button
                key={type.id}
                style={{
                  ...styles.typeCard,
                  ...(formData.professionalType === type.id && styles.typeCardSelected)
                }}
                onClick={() => updateField('professionalType', type.id)}
              >
                <span style={styles.typeIcon}>{type.icon}</span>
                <span style={styles.typeName}>{type.name}</span>
                <span style={styles.typeDesc}>{type.description}</span>
              </button>
            ))}
          </div>
          
          <div style={styles.buttonRow}>
            <button 
              style={{
                ...styles.primaryButton,
                ...(formData.professionalType ? {} : styles.buttonDisabled)
              }}
              onClick={() => setStep(2)}
              disabled={!formData.professionalType}
            >
              Continue <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Credentials & Jurisdictions */}
      {step === 2 && (
        <div style={styles.stepContent}>
          <h2 style={styles.stepTitle}>Your Credentials</h2>
          
          <div style={styles.formGroup}>
            <label style={styles.label}>Professional Title</label>
            <input
              type="text"
              style={styles.input}
              placeholder="e.g., Estate Planning Attorney, CPA"
              value={formData.title}
              onChange={(e) => updateField('title', e.target.value)}
            />
          </div>

          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Firm / Company</label>
              <input
                type="text"
                style={styles.input}
                placeholder="Your firm name"
                value={formData.firm}
                onChange={(e) => updateField('firm', e.target.value)}
              />
            </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Years of Experience</label>
                  <input
                    type="number"
                    style={styles.input}
                    placeholder="Years (max 75)"
                    min="0"
                    max="75"
                    value={formData.yearsExperience}
                    onChange={(e) => updateField('yearsExperience', e.target.value)}
                    onBlur={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (isNaN(val) || val < 0) {
                        updateField('yearsExperience', '');
                      } else if (val > 75) {
                        updateField('yearsExperience', '75');
                      }
                    }}
                  />
                  {formData.yearsExperience && parseInt(formData.yearsExperience) > 75 && (
                    <span style={styles.fieldHint}>⚠️ Maximum 75 years</span>
                  )}
                  {formData.yearsExperience && parseInt(formData.yearsExperience) > 50 && parseInt(formData.yearsExperience) <= 75 && (
                    <span style={styles.fieldHint}>⚠️ High value - will require verification</span>
                  )}
                </div>
          </div>

          <div style={styles.sectionHeader}>
            <h3 style={styles.sectionTitle}>Licensed Jurisdictions</h3>
            <p style={styles.sectionDesc}>Add all jurisdictions where you're licensed to practice</p>
          </div>

          {formData.jurisdictions.map((jur, index) => {
            const selectedCountry = COUNTRIES.find(c => c.code === jur.country);
            const subdivisions = SUBDIVISIONS[jur.country] || [];
            const hasSubdivisions = selectedCountry?.hasStates && subdivisions.length > 0;
            
            return (
              <div key={index} style={styles.jurisdictionCard}>
                <div style={styles.formRow}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Country</label>
                    <select
                      style={styles.select}
                      value={jur.country}
                      onChange={(e) => {
                        updateJurisdiction(index, 'country', e.target.value);
                        updateJurisdiction(index, 'state', ''); // Reset state when country changes
                      }}
                    >
                      <option value="">Select Country</option>
                      {COUNTRIES.map(country => (
                        <option key={country.code} value={country.code}>
                          {country.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {hasSubdivisions && (
                    <div style={styles.formGroup}>
                      <label style={styles.label}>
                        {jur.country === 'US' ? 'State' : 
                         jur.country === 'CA' ? 'Province' : 
                         jur.country === 'UK' ? 'Jurisdiction' :
                         jur.country === 'AE' ? 'Emirate / Free Zone' :
                         jur.country === 'AU' ? 'State/Territory' :
                         jur.country === 'DE' ? 'State (Bundesland)' :
                         'Region'}
                      </label>
                      <select
                        style={styles.select}
                        value={jur.state}
                        onChange={(e) => updateJurisdiction(index, 'state', e.target.value)}
                      >
                        <option value="">Select {jur.country === 'CA' ? 'Province' : 'Region'}</option>
                        {subdivisions.map(sub => (
                          <option key={sub.code} value={sub.code}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
                <div style={styles.formRow}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>License / Bar Number</label>
                    <input
                      type="text"
                      style={styles.input}
                      placeholder="Bar # / License # / Registration"
                      value={jur.licenseNumber}
                      onChange={(e) => updateJurisdiction(index, 'licenseNumber', e.target.value)}
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>License Expiry (Optional)</label>
                    <input
                      type="date"
                      style={styles.input}
                      value={jur.licenseExpiry || ''}
                      onChange={(e) => updateJurisdiction(index, 'licenseExpiry', e.target.value)}
                    />
                  </div>
                </div>
                {formData.jurisdictions.length > 1 && (
                  <button 
                    style={styles.removeButton}
                    onClick={() => removeJurisdiction(index)}
                  >
                    Remove
                  </button>
                )}
              </div>
            );
          })}
          
          <button style={styles.addButton} onClick={addJurisdiction}>
            + Add Another Jurisdiction
          </button>

          <div style={styles.buttonRow}>
            <button style={styles.secondaryButton} onClick={() => setStep(1)}>
              Back
            </button>
            <button 
              style={{
                ...styles.primaryButton,
                ...((formData.title && formData.jurisdictions[0].country) ? {} : styles.buttonDisabled)
              }}
              onClick={() => setStep(3)}
              disabled={!formData.title || !formData.jurisdictions[0].country}
            >
              Continue <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Specializations */}
      {step === 3 && (
        <div style={styles.stepContent}>
          <h2 style={styles.stepTitle}>Your Specializations</h2>
          <p style={styles.stepDesc}>Select all areas where you have expertise</p>
          
          <div style={styles.specGrid}>
            {SPECIALIZATIONS.map(spec => (
              <button
                key={spec.id}
                style={{
                  ...styles.specChip,
                  ...(formData.specializations.includes(spec.id) && styles.specChipSelected)
                }}
                onClick={() => toggleSpecialization(spec.id)}
              >
                {formData.specializations.includes(spec.id) && <Check size={14} />}
                {spec.name}
              </button>
            ))}
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Professional Bio</label>
            <textarea
              style={styles.textarea}
              placeholder="Tell potential clients about your experience, approach, and what sets you apart..."
              value={formData.bio}
              onChange={(e) => updateField('bio', e.target.value)}
              rows={4}
            />
          </div>

          <div style={styles.buttonRow}>
            <button style={styles.secondaryButton} onClick={() => setStep(2)}>
              Back
            </button>
            <button 
              style={{
                ...styles.primaryButton,
                ...(formData.specializations.length > 0 ? {} : styles.buttonDisabled)
              }}
              onClick={() => setStep(4)}
              disabled={formData.specializations.length === 0}
            >
              Continue <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Review & Submit */}
      {step === 4 && (
        <div style={styles.stepContent}>
          <h2 style={styles.stepTitle}>Review Your Application</h2>
          
          <div style={styles.reviewCard}>
            <h3 style={styles.reviewLabel}>Professional Type</h3>
            <p style={styles.reviewValue}>
              {PROFESSIONAL_TYPES.find(t => t.id === formData.professionalType)?.name}
            </p>
          </div>

          <div style={styles.reviewCard}>
            <h3 style={styles.reviewLabel}>Title & Experience</h3>
            <p style={styles.reviewValue}>
              {formData.title} • {formData.yearsExperience} years
            </p>
            {formData.firm && <p style={styles.reviewSubvalue}>{formData.firm}</p>}
          </div>

          <div style={styles.reviewCard}>
            <h3 style={styles.reviewLabel}>Licensed Jurisdictions</h3>
            <div style={styles.reviewTags}>
              {formData.jurisdictions.filter(j => j.country).map((j, i) => {
                const country = COUNTRIES.find(c => c.code === j.country);
                const subdivisions = SUBDIVISIONS[j.country] || [];
                const subdivision = subdivisions.find(s => s.code === j.state);
                return (
                  <span key={i} style={styles.reviewTag}>
                    {country?.name || j.country}
                    {subdivision && ` - ${subdivision.name}`}
                  </span>
                );
              })}
            </div>
          </div>

          <div style={styles.reviewCard}>
            <h3 style={styles.reviewLabel}>Specializations</h3>
            <div style={styles.reviewTags}>
              {formData.specializations.map(s => (
                <span key={s} style={styles.reviewTag}>
                  {SPECIALIZATIONS.find(spec => spec.id === s)?.name}
                </span>
              ))}
            </div>
          </div>

          {error && (
            <div style={styles.errorBanner}>
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <div style={styles.disclaimer}>
            <AlertCircle size={16} color="#888" />
            <span>
              By submitting, you confirm that all information provided is accurate and that 
              you authorize HEIR to verify your credentials with relevant licensing authorities.
            </span>
          </div>

          <div style={styles.buttonRow}>
            <button style={styles.secondaryButton} onClick={() => setStep(3)}>
              Back
            </button>
            <button 
              style={styles.submitButton}
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    paddingBottom: '40px'
  },
  header: {
    padding: '20px',
    borderBottom: '1px solid var(--color-border)'
  },
  backLink: {
    color: '#888',
    textDecoration: 'none',
    fontSize: '0.9rem'
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    margin: '8px 0 4px 0'
  },
  subtitle: {
    fontSize: '0.95rem',
    color: '#888',
    margin: 0
  },
  progress: {
    display: 'flex',
    justifyContent: 'center',
    gap: '12px',
    padding: '24px 20px'
  },
  progressStep: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-surface)',
    border: '2px solid var(--color-border)',
    color: '#888',
    fontSize: '0.9rem',
    fontWeight: '600'
  },
  progressStepActive: {
    background: 'rgba(207, 181, 59, 0.2)',
    borderColor: '#cfb53b',
    color: '#cfb53b'
  },
  progressStepComplete: {
    background: '#34a853',
    borderColor: '#34a853',
    color: 'var(--color-text)'
  },
  stepContent: {
    padding: '0 20px',
    maxWidth: '600px',
    margin: '0 auto'
  },
  stepTitle: {
    fontSize: '1.25rem',
    fontWeight: '600',
    marginBottom: '8px'
  },
  stepDesc: {
    color: '#888',
    fontSize: '0.9rem',
    marginBottom: '20px'
  },
  typeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
    gap: '12px',
    marginBottom: '24px'
  },
  typeCard: {
    padding: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    cursor: 'pointer',
    textAlign: 'left',
    color: 'var(--color-text)',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  typeCardSelected: {
    background: 'rgba(207, 181, 59, 0.1)',
    borderColor: 'rgba(207, 181, 59, 0.3)'
  },
  typeIcon: {
    fontSize: '1.5rem'
  },
  typeName: {
    fontWeight: '600',
    fontSize: '0.95rem'
  },
  typeDesc: {
    fontSize: '0.8rem',
    color: '#888'
  },
  formGroup: {
    marginBottom: '16px',
    flex: 1
  },
  formRow: {
    display: 'flex',
    gap: '16px'
  },
  label: {
    display: 'block',
    fontSize: '0.85rem',
    fontWeight: '500',
    marginBottom: '6px',
    color: '#aaa'
  },
  fieldHint: {
    display: 'block',
    fontSize: '0.75rem',
    color: '#f59e0b',
    marginTop: '4px'
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    boxSizing: 'border-box'
  },
  select: {
    width: '100%',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.95rem'
  },
  textarea: {
    width: '100%',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    resize: 'vertical',
    fontFamily: 'inherit',
    boxSizing: 'border-box'
  },
  sectionHeader: {
    marginTop: '24px',
    marginBottom: '16px'
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0
  },
  sectionDesc: {
    fontSize: '0.85rem',
    color: '#888',
    margin: '4px 0 0 0'
  },
  jurisdictionCard: {
    padding: '16px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    marginBottom: '12px',
    position: 'relative'
  },
  removeButton: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    padding: '4px 8px',
    background: 'rgba(234, 67, 53, 0.1)',
    border: 'none',
    borderRadius: '4px',
    color: '#ea4335',
    fontSize: '0.75rem',
    cursor: 'pointer'
  },
  addButton: {
    padding: '12px',
    width: '100%',
    background: 'transparent',
    border: '1px dashed var(--color-border)',
    borderRadius: '10px',
    color: '#888',
    fontSize: '0.9rem',
    cursor: 'pointer',
    marginBottom: '24px'
  },
  specGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '24px'
  },
  specChip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '20px',
    color: '#888',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  specChipSelected: {
    background: 'rgba(207, 181, 59, 0.15)',
    borderColor: 'rgba(207, 181, 59, 0.3)',
    color: '#cfb53b'
  },
  reviewCard: {
    padding: '16px',
    background: 'var(--color-surface)',
    borderRadius: '12px',
    marginBottom: '12px'
  },
  reviewLabel: {
    fontSize: '0.8rem',
    fontWeight: '500',
    color: '#888',
    margin: '0 0 6px 0',
    textTransform: 'uppercase'
  },
  reviewValue: {
    fontSize: '1rem',
    fontWeight: '500',
    margin: 0
  },
  reviewSubvalue: {
    fontSize: '0.9rem',
    color: '#888',
    margin: '4px 0 0 0'
  },
  reviewTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px'
  },
  reviewTag: {
    padding: '4px 10px',
    background: 'rgba(66, 133, 244, 0.15)',
    borderRadius: '4px',
    fontSize: '0.8rem',
    color: '#4285f4'
  },
  disclaimer: {
    display: 'flex',
    gap: '10px',
    padding: '12px 16px',
    background: 'var(--color-surface)',
    borderRadius: '8px',
    fontSize: '0.8rem',
    color: '#888',
    lineHeight: '1.4',
    marginTop: '20px',
    marginBottom: '20px'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    background: 'rgba(234, 67, 53, 0.1)',
    border: '1px solid rgba(234, 67, 53, 0.2)',
    borderRadius: '8px',
    color: '#ea4335',
    fontSize: '0.9rem',
    marginBottom: '16px'
  },
  buttonRow: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
    marginTop: '24px'
  },
  primaryButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8942d 100%)',
    border: 'none',
    borderRadius: '10px',
    color: '#000',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  secondaryButton: {
    padding: '12px 24px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    cursor: 'pointer'
  },
  submitButton: {
    padding: '12px 32px',
    background: 'linear-gradient(135deg, #34a853 0%, #2d8f47 100%)',
    border: 'none',
    borderRadius: '10px',
    color: 'var(--color-text)',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer'
  },
  buttonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed'
  },
  successCard: {
    maxWidth: '400px',
    margin: '60px auto',
    padding: '32px',
    background: 'var(--color-surface)',
    borderRadius: '20px',
    textAlign: 'center'
  },
  successIcon: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    background: 'rgba(52, 168, 83, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px'
  },
  successTitle: {
    fontSize: '1.3rem',
    fontWeight: '600',
    marginBottom: '12px'
  },
  successText: {
    color: '#aaa',
    fontSize: '0.95rem',
    lineHeight: '1.5',
    marginBottom: '8px'
  },
  successSubtext: {
    color: '#888',
    fontSize: '0.85rem',
    marginBottom: '24px'
  }
};

export default AdvisorApply;

