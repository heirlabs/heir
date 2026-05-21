import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, MapPin, User, Calendar, Building2, ChevronDown,
  ChevronUp, Check, AlertCircle, Loader, DollarSign, FileText
} from 'lucide-react';
import recoveryService from '../../services/recovery';

const US_STATES = [
  { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' }, { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' },
  { code: 'FL', name: 'Florida' }, { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' }, { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' }, { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' }, { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' }, { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' }, { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' }, { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' }, { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' }, { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' }, { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' }, { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' }, { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' }, { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' }, { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' }
];

const styles = {
  container: {
    padding: '1.5rem'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1.5rem'
  },
  title: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  subtitle: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)',
    marginTop: '0.25rem'
  },
  searchTypeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem'
  },
  searchTypeCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.25rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  searchTypeCardSelected: {
    background: 'rgba(207, 181, 59, 0.1)',
    borderColor: '#cfb53b'
  },
  searchTypeName: {
    fontSize: '0.95rem',
    fontWeight: '600',
    color: 'var(--color-text)',
    marginBottom: '0.25rem'
  },
  searchTypeDesc: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)'
  },
  searchTypeCost: {
    fontSize: '0.75rem',
    color: '#cfb53b',
    marginTop: '0.5rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem'
  },
  form: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '16px',
    padding: '1.5rem'
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: '500',
    color: 'var(--color-text-muted)'
  },
  input: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    outline: 'none',
    transition: 'border-color 0.2s ease'
  },
  stateSelector: {
    position: 'relative'
  },
  stateButton: {
    width: '100%',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    textAlign: 'left',
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  stateDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    background: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    marginTop: '0.25rem',
    maxHeight: '200px',
    overflowY: 'auto',
    zIndex: 10
  },
  stateOption: {
    padding: '0.75rem 1rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  searchButton: {
    width: '100%',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
    border: 'none',
    borderRadius: '8px',
    padding: '1rem',
    color: '#000',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    marginTop: '1.5rem'
  },
  resultsContainer: {
    marginTop: '2rem'
  },
  resultsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  resultsTitle: {
    fontSize: '1.1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  resultsSummary: {
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)'
  },
  resultCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.25rem',
    marginBottom: '0.75rem'
  },
  resultHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '0.75rem'
  },
  resultName: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  resultValue: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#22c55e'
  },
  resultDetails: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '0.5rem',
    fontSize: '0.85rem',
    color: 'var(--color-text-muted)'
  },
  resultDetail: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  confidenceBadge: {
    padding: '0.25rem 0.75rem',
    borderRadius: '12px',
    fontSize: '0.75rem',
    fontWeight: '500'
  },
  claimButton: {
    background: 'rgba(207, 181, 59, 0.1)',
    border: '1px solid #cfb53b',
    borderRadius: '6px',
    padding: '0.5rem 1rem',
    color: '#cfb53b',
    fontSize: '0.85rem',
    fontWeight: '500',
    cursor: 'pointer',
    marginTop: '1rem'
  },
  error: {
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    padding: '1rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginTop: '1rem'
  },
  errorText: {
    color: '#ef4444',
    fontSize: '0.9rem'
  }
};

const SEARCH_TYPES = [
  {
    id: 'single_state',
    name: 'Single State Search',
    description: 'Search unclaimed property in one state',
    cost: 1
  },
  {
    id: 'all_states',
    name: 'All States Search',
    description: 'Comprehensive search across all 50 states',
    cost: 10
  },
  {
    id: 'institution',
    name: 'Institution Search',
    description: 'Search for accounts at specific institutions',
    cost: 2
  }
];

function AssetSearch({ caseId, caseData, onResultSelect, creditsAvailable = 0 }) {
  const [searchType, setSearchType] = useState('single_state');
  const [formData, setFormData] = useState({
    firstName: caseData?.deceased?.firstName || '',
    lastName: caseData?.deceased?.lastName || '',
    middleName: caseData?.deceased?.middleName || '',
    state: caseData?.deceased?.lastKnownAddress?.state || '',
    city: caseData?.deceased?.lastKnownAddress?.city || ''
  });
  const [stateDropdownOpen, setStateDropdownOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const selectedSearchType = SEARCH_TYPES.find(t => t.id === searchType);
  const hasEnoughCredits = creditsAvailable >= (selectedSearchType?.cost || 0);

  const handleInputChange = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSearch = async () => {
    if (!formData.firstName || !formData.lastName) {
      setError('Please enter the deceased person\'s first and last name');
      return;
    }

    if (searchType === 'single_state' && !formData.state) {
      setError('Please select a state to search');
      return;
    }

    if (!hasEnoughCredits) {
      setError(`Insufficient credits. This search requires ${selectedSearchType.cost} credits.`);
      return;
    }

    setIsSearching(true);
    setError(null);

    try {
      const searchParams = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        middleName: formData.middleName || undefined,
        ...(searchType === 'single_state' ? { state: formData.state } : {}),
        ...(formData.city ? { city: formData.city } : {})
      };

      let response;
      if (searchType === 'all_states') {
        response = await recoveryService.searchUnclaimedPropertyAllStates(caseId, searchParams);
      } else if (searchType === 'institution') {
        response = await recoveryService.searchInstitutions(caseId, searchParams);
      } else {
        response = await recoveryService.searchUnclaimedProperty(caseId, searchParams);
      }

      setResults(response);
    } catch (err) {
      setError(err.message || 'Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const getConfidenceColor = (score) => {
    if (score >= 80) return { bg: 'rgba(34, 197, 94, 0.2)', color: '#22c55e' };
    if (score >= 50) return { bg: 'rgba(245, 158, 11, 0.2)', color: '#f59e0b' };
    return { bg: 'rgba(239, 68, 68, 0.2)', color: '#ef4444' };
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Search size={24} color="#cfb53b" />
        <div>
          <h2 style={styles.title}>Asset Discovery Search</h2>
          <p style={styles.subtitle}>Search state databases for unclaimed property and forgotten accounts</p>
        </div>
      </div>

      {/* Search Type Selection */}
      <div style={styles.searchTypeGrid}>
        {SEARCH_TYPES.map(type => (
          <motion.div
            key={type.id}
            style={{
              ...styles.searchTypeCard,
              ...(searchType === type.id ? styles.searchTypeCardSelected : {})
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setSearchType(type.id)}
          >
            <div style={styles.searchTypeName}>{type.name}</div>
            <div style={styles.searchTypeDesc}>{type.description}</div>
            <div style={styles.searchTypeCost}>
              <DollarSign size={12} />
              {type.cost} credit{type.cost !== 1 ? 's' : ''}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Search Form */}
      <div style={styles.form}>
        <div style={styles.formGrid}>
          <div style={styles.formGroup}>
            <label style={styles.label}>First Name *</label>
            <input
              type="text"
              style={styles.input}
              value={formData.firstName}
              onChange={(e) => handleInputChange('firstName', e.target.value)}
              placeholder="Enter first name"
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Middle Name</label>
            <input
              type="text"
              style={styles.input}
              value={formData.middleName}
              onChange={(e) => handleInputChange('middleName', e.target.value)}
              placeholder="Enter middle name"
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Last Name *</label>
            <input
              type="text"
              style={styles.input}
              value={formData.lastName}
              onChange={(e) => handleInputChange('lastName', e.target.value)}
              placeholder="Enter last name"
            />
          </div>

          {searchType === 'single_state' && (
            <div style={styles.formGroup}>
              <label style={styles.label}>State *</label>
              <div style={styles.stateSelector}>
                <button
                  type="button"
                  style={styles.stateButton}
                  onClick={() => setStateDropdownOpen(!stateDropdownOpen)}
                >
                  <span>{formData.state ? US_STATES.find(s => s.code === formData.state)?.name : 'Select state'}</span>
                  {stateDropdownOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                <AnimatePresence>
                  {stateDropdownOpen && (
                    <motion.div
                      style={styles.stateDropdown}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      {US_STATES.map(state => (
                        <div
                          key={state.code}
                          style={{
                            ...styles.stateOption,
                            background: formData.state === state.code ? 'rgba(207, 181, 59, 0.1)' : 'transparent'
                          }}
                          onClick={() => {
                            handleInputChange('state', state.code);
                            setStateDropdownOpen(false);
                          }}
                        >
                          <span style={{ color: 'var(--color-text)' }}>{state.name}</span>
                          {formData.state === state.code && <Check size={16} color="#cfb53b" />}
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}

          <div style={styles.formGroup}>
            <label style={styles.label}>City (Optional)</label>
            <input
              type="text"
              style={styles.input}
              value={formData.city}
              onChange={(e) => handleInputChange('city', e.target.value)}
              placeholder="Enter city"
            />
          </div>
        </div>

        <motion.button
          style={{
            ...styles.searchButton,
            opacity: hasEnoughCredits ? 1 : 0.5,
            cursor: hasEnoughCredits ? 'pointer' : 'not-allowed'
          }}
          whileHover={hasEnoughCredits ? { scale: 1.02 } : {}}
          whileTap={hasEnoughCredits ? { scale: 0.98 } : {}}
          onClick={handleSearch}
          disabled={isSearching || !hasEnoughCredits}
        >
          {isSearching ? (
            <>
              <Loader size={20} className="animate-spin" />
              Searching...
            </>
          ) : (
            <>
              <Search size={20} />
              Search ({selectedSearchType?.cost} credit{selectedSearchType?.cost !== 1 ? 's' : ''})
            </>
          )}
        </motion.button>

        {!hasEnoughCredits && (
          <div style={{ textAlign: 'center', marginTop: '0.75rem', fontSize: '0.85rem', color: '#f59e0b' }}>
            You have {creditsAvailable} credits. This search requires {selectedSearchType?.cost}.
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div style={styles.error}>
          <AlertCircle size={20} color="#ef4444" />
          <span style={styles.errorText}>{error}</span>
        </div>
      )}

      {/* Search Results */}
      {results && (
        <div style={styles.resultsContainer}>
          <div style={styles.resultsHeader}>
            <h3 style={styles.resultsTitle}>Search Results</h3>
            <span style={styles.resultsSummary}>
              {results.summary?.totalResults || 0} potential matches found
              {results.summary?.estimatedTotalValue > 0 && (
                <> - Est. ${results.summary.estimatedTotalValue.toLocaleString()}</>
              )}
            </span>
          </div>

          <AnimatePresence>
            {results.results?.map((result, index) => {
              const confidence = getConfidenceColor(result.confidence?.score || 0);

              return (
                <motion.div
                  key={result._id || index}
                  style={styles.resultCard}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div style={styles.resultHeader}>
                    <div>
                      <div style={styles.resultName}>
                        {result.result?.holderName || result.result?.institutionName || 'Unclaimed Property'}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', marginTop: '0.25rem' }}>
                        {result.result?.propertyType || result.result?.accountType || 'Unknown Type'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      {result.result?.reportedValue > 0 && (
                        <div style={styles.resultValue}>
                          ${result.result.reportedValue.toLocaleString()}
                        </div>
                      )}
                      <span style={{
                        ...styles.confidenceBadge,
                        background: confidence.bg,
                        color: confidence.color
                      }}>
                        {result.confidence?.score || 0}% match
                      </span>
                    </div>
                  </div>

                  <div style={styles.resultDetails}>
                    {result.result?.ownerName && (
                      <div style={styles.resultDetail}>
                        <User size={14} />
                        {result.result.ownerName}
                      </div>
                    )}
                    {result.result?.state && (
                      <div style={styles.resultDetail}>
                        <MapPin size={14} />
                        {result.result.city && `${result.result.city}, `}{result.result.state}
                      </div>
                    )}
                    {result.result?.reportedDate && (
                      <div style={styles.resultDetail}>
                        <Calendar size={14} />
                        Reported: {new Date(result.result.reportedDate).toLocaleDateString()}
                      </div>
                    )}
                    {result.sourceInstitution && (
                      <div style={styles.resultDetail}>
                        <Building2 size={14} />
                        {result.sourceInstitution}
                      </div>
                    )}
                  </div>

                  {onResultSelect && (
                    <motion.button
                      style={styles.claimButton}
                      whileHover={{ scale: 1.02, background: 'rgba(207, 181, 59, 0.2)' }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onResultSelect(result)}
                    >
                      <FileText size={14} style={{ marginRight: '0.5rem', display: 'inline' }} />
                      Create Claim
                    </motion.button>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {(!results.results || results.results.length === 0) && (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'rgba(255,255,255,0.5)' }}>
              No unclaimed property found matching your search criteria.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AssetSearch;
