import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Globe, MapPin, Search, ChevronDown, Check, Info, 
  Building, Flag, AlertCircle 
} from 'lucide-react';

// Country data with filing support status
const COUNTRIES = [
  { code: 'usa', name: 'United States', flag: '🇺🇸', supported: true, description: 'All 50 states + DC' },
  { code: 'gbr', name: 'United Kingdom', flag: '🇬🇧', supported: true, description: 'England, Wales, Scotland, NI' },
  { code: 'deu', name: 'Germany', flag: '🇩🇪', supported: true, description: 'All Bundesländer' },
  { code: 'fra', name: 'France', flag: '🇫🇷', supported: true, description: 'Metropolitan & Overseas' },
  { code: 'che', name: 'Switzerland', flag: '🇨🇭', supported: true, description: 'All Cantons' },
  { code: 'sgp', name: 'Singapore', flag: '🇸🇬', supported: true, description: 'City-State' },
  { code: 'are', name: 'United Arab Emirates', flag: '🇦🇪', supported: true, description: 'DIFC, ADGM, Free Zones' },
  { code: 'cym', name: 'Cayman Islands', flag: '🇰🇾', supported: true, description: 'Offshore Jurisdiction' },
  { code: 'vgb', name: 'British Virgin Islands', flag: '🇻🇬', supported: true, description: 'Offshore Jurisdiction' },
  { code: 'hkg', name: 'Hong Kong', flag: '🇭🇰', supported: true, description: 'SAR' },
  { code: 'nld', name: 'Netherlands', flag: '🇳🇱', supported: false, description: 'Coming Soon' },
  { code: 'irl', name: 'Ireland', flag: '🇮🇪', supported: false, description: 'Coming Soon' },
  { code: 'aus', name: 'Australia', flag: '🇦🇺', supported: false, description: 'Coming Soon' },
  { code: 'can', name: 'Canada', flag: '🇨🇦', supported: false, description: 'Coming Soon' },
];

// US States with abbreviations
const US_STATES = [
  { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' }, { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' }, { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' }, { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' }, { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' }, { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' }, { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' }, { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' }, { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' }, { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' }, { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' }, { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' }, { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' }, { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' }, { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' }, { code: 'DC', name: 'District of Columbia' }
];

// UK Regions
const UK_REGIONS = [
  { code: 'ENG', name: 'England & Wales' },
  { code: 'SCT', name: 'Scotland' },
  { code: 'NIR', name: 'Northern Ireland' }
];

// Popular US states for quick selection
const POPULAR_STATES = ['DE', 'WY', 'NV', 'FL', 'TX', 'CA', 'NY'];

function JurisdictionSelector({ country, state, county, supportedStates, onChange, errors }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllCountries, setShowAllCountries] = useState(false);
  
  const hasError = (field) => errors?.some(e => e.field === field);
  const getError = (field) => errors?.find(e => e.field === field)?.message;

  const filteredStates = useMemo(() => {
    const states = country === 'usa' ? US_STATES : country === 'gbr' ? UK_REGIONS : [];
    if (!searchQuery) return states;
    const query = searchQuery.toLowerCase();
    return states.filter(s => 
      s.name.toLowerCase().includes(query) || 
      s.code.toLowerCase().includes(query)
    );
  }, [country, searchQuery]);

  const popularStates = useMemo(() => {
    return US_STATES.filter(s => POPULAR_STATES.includes(s.code));
  }, []);

  const displayedCountries = showAllCountries 
    ? COUNTRIES 
    : COUNTRIES.filter(c => c.supported);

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
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
      gap: '0.75rem'
    },
    countryCard: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '1rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem'
    },
    countryCardSelected: {
      background: 'rgba(207, 181, 59, 0.1)',
      borderColor: '#cfb53b'
    },
    countryCardDisabled: {
      opacity: 0.5,
      cursor: 'not-allowed'
    },
    countryFlag: {
      fontSize: '1.5rem'
    },
    countryInfo: {
      flex: 1
    },
    countryName: {
      fontWeight: '500',
      color: 'var(--color-text)',
      fontSize: '0.95rem'
    },
    countryDesc: {
      fontSize: '0.75rem',
      color: 'var(--color-text-muted)',
      marginTop: '0.125rem'
    },
    searchContainer: {
      position: 'relative',
      marginBottom: '1rem'
    },
    searchInput: {
      width: '100%',
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      padding: '0.875rem 1rem 0.875rem 3rem',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      outline: 'none'
    },
    searchIcon: {
      position: 'absolute',
      left: '1rem',
      top: '50%',
      transform: 'translateY(-50%)',
      color: 'var(--color-text-subtle)'
    },
    stateGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
      gap: '0.5rem',
      maxHeight: '300px',
      overflowY: 'auto',
      padding: '0.5rem',
      background: 'var(--color-surface)',
      borderRadius: '12px'
    },
    stateButton: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '8px',
      padding: '0.75rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      color: 'var(--color-text)',
      fontSize: '0.85rem',
      textAlign: 'left'
    },
    stateButtonSelected: {
      background: 'rgba(207, 181, 59, 0.1)',
      borderColor: '#cfb53b',
      color: '#cfb53b'
    },
    popularSection: {
      marginBottom: '1.5rem'
    },
    popularLabel: {
      fontSize: '0.8rem',
      color: 'var(--color-text-muted)',
      marginBottom: '0.5rem',
      textTransform: 'uppercase',
      letterSpacing: '0.05em'
    },
    popularGrid: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '0.5rem'
    },
    popularChip: {
      background: 'rgba(207, 181, 59, 0.1)',
      border: '1px solid rgba(207, 181, 59, 0.3)',
      borderRadius: '100px',
      padding: '0.5rem 1rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      color: '#cfb53b',
      fontSize: '0.85rem',
      fontWeight: '500'
    },
    infoBox: {
      background: 'rgba(59, 130, 246, 0.1)',
      border: '1px solid rgba(59, 130, 246, 0.3)',
      borderRadius: '12px',
      padding: '1rem',
      marginTop: '1.5rem',
      display: 'flex',
      gap: '0.75rem'
    },
    errorText: {
      color: '#ef4444',
      fontSize: '0.85rem',
      marginTop: '0.5rem'
    },
    toggleLink: {
      background: 'none',
      border: 'none',
      color: '#cfb53b',
      cursor: 'pointer',
      fontSize: '0.85rem',
      padding: '0.5rem 0',
      marginTop: '0.5rem'
    }
  };

  return (
    <div>
      {/* Country Selection */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>
          <Globe size={20} color="#cfb53b" />
          Select Country
        </h3>
        
        <div style={styles.grid}>
          {displayedCountries.map((c) => (
            <motion.div
              key={c.code}
              style={{
                ...styles.countryCard,
                ...(country === c.code ? styles.countryCardSelected : {}),
                ...(!c.supported ? styles.countryCardDisabled : {})
              }}
              whileHover={c.supported ? { scale: 1.02, borderColor: 'rgba(207, 181, 59, 0.5)' } : {}}
              whileTap={c.supported ? { scale: 0.98 } : {}}
              onClick={() => c.supported && onChange({ country: c.code, state: '', county: '' })}
            >
              <span style={styles.countryFlag}>{c.flag}</span>
              <div style={styles.countryInfo}>
                <div style={styles.countryName}>{c.name}</div>
                <div style={styles.countryDesc}>{c.description}</div>
              </div>
              {country === c.code && <Check size={18} color="#cfb53b" />}
            </motion.div>
          ))}
        </div>
        
        <button 
          style={styles.toggleLink}
          onClick={() => setShowAllCountries(!showAllCountries)}
        >
          {showAllCountries ? 'Show fewer countries' : 'Show all countries'}
        </button>
        
        {hasError('country') && (
          <div style={styles.errorText}>{getError('country')}</div>
        )}
      </div>

      {/* State/Region Selection for US */}
      {country === 'usa' && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>
            <MapPin size={20} color="#cfb53b" />
            Select State
          </h3>

          {/* Popular States */}
          <div style={styles.popularSection}>
            <div style={styles.popularLabel}>Popular for Business Formation</div>
            <div style={styles.popularGrid}>
              {popularStates.map((s) => (
                <motion.button
                  key={s.code}
                  style={{
                    ...styles.popularChip,
                    ...(state === s.code ? { background: '#cfb53b', color: '#0a0a0a' } : {})
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onChange({ state: s.code })}
                >
                  {s.name}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Search */}
          <div style={styles.searchContainer}>
            <Search size={18} style={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search states..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={styles.searchInput}
            />
          </div>

          {/* All States */}
          <div style={styles.stateGrid}>
            {filteredStates.map((s) => (
              <motion.button
                key={s.code}
                style={{
                  ...styles.stateButton,
                  ...(state === s.code ? styles.stateButtonSelected : {})
                }}
                whileHover={{ background: 'var(--color-surface)' }}
                onClick={() => onChange({ state: s.code })}
              >
                <strong>{s.code}</strong> - {s.name}
              </motion.button>
            ))}
          </div>

          {hasError('state') && (
            <div style={styles.errorText}>{getError('state')}</div>
          )}

          {/* State-specific info */}
          {state && (
            <motion.div 
              style={styles.infoBox}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Info size={20} color="#3b82f6" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '0.9rem', color: 'var(--color-text)' }}>
                <strong style={{ color: '#60a5fa' }}>{US_STATES.find(s => s.code === state)?.name}</strong>
                {' '}has specific filing requirements. These will be shown in the next step.
                {state === 'DE' && ' Delaware is popular for its business-friendly laws and Court of Chancery.'}
                {state === 'WY' && ' Wyoming offers strong privacy protections and no state income tax.'}
                {state === 'NV' && ' Nevada provides strong asset protection and no state corporate income tax.'}
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* UK Region Selection */}
      {country === 'gbr' && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>
            <MapPin size={20} color="#cfb53b" />
            Select Region
          </h3>
          
          <div style={styles.grid}>
            {UK_REGIONS.map((r) => (
              <motion.div
                key={r.code}
                style={{
                  ...styles.countryCard,
                  ...(state === r.code ? styles.countryCardSelected : {})
                }}
                whileHover={{ scale: 1.02 }}
                onClick={() => onChange({ state: r.code })}
              >
                <Building size={20} color={state === r.code ? '#cfb53b' : 'var(--color-text-muted)'} />
                <div style={styles.countryInfo}>
                  <div style={styles.countryName}>{r.name}</div>
                </div>
                {state === r.code && <Check size={18} color="#cfb53b" />}
              </motion.div>
            ))}
          </div>

          {hasError('state') && (
            <div style={styles.errorText}>{getError('state')}</div>
          )}
        </div>
      )}

      {/* Info for other countries */}
      {country && country !== 'usa' && country !== 'gbr' && (
        <motion.div 
          style={styles.infoBox}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Info size={20} color="#3b82f6" style={{ flexShrink: 0 }} />
          <div style={{ fontSize: '0.9rem', color: 'var(--color-text)' }}>
            <strong style={{ color: '#60a5fa' }}>{COUNTRIES.find(c => c.code === country)?.name}</strong>
            {' '}filings will be processed according to local regulations. Additional documentation may be required.
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default JurisdictionSelector;
