import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import '../styles/filings.css';
import {
  ArrowLeft, ArrowRight, Check, Globe, Building2, FileText, 
  Upload, CreditCard, Send, MapPin, AlertCircle, CheckCircle,
  ChevronDown, Search, Info, Sparkles, Scale, Home, ScrollText,
  Gavel, Shield, RefreshCw, X
} from 'lucide-react';
import { FilingsService } from '../services/filings';
import StripeProvider from '../providers/StripeProvider';
import JurisdictionSelector from '../components/filings/JurisdictionSelector';
import FilingTypeSelector from '../components/filings/FilingTypeSelector';
import DynamicFilingForm from '../components/filings/DynamicFilingForm';
import DocumentUploader from '../components/filings/DocumentUploader';
import PaymentStep from '../components/filings/PaymentStep';
import FilingReview from '../components/filings/FilingReview';

// Wizard steps configuration
const WIZARD_STEPS = [
  { id: 'jurisdiction', label: 'Location', icon: Globe, description: 'Select filing jurisdiction' },
  { id: 'type', label: 'Filing Type', icon: FileText, description: 'Choose what to file' },
  { id: 'details', label: 'Details', icon: Building2, description: 'Enter filing information' },
  { id: 'documents', label: 'Documents', icon: Upload, description: 'Upload required documents' },
  { id: 'payment', label: 'Payment', icon: CreditCard, description: 'Review fees and pay' },
  { id: 'review', label: 'Review', icon: Send, description: 'Review and submit' }
];

// Animation variants
const pageVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.3 } },
  exit: { opacity: 0, x: -20, transition: { duration: 0.2 } }
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
};

function NewFiling() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Wizard state
  const [currentStep, setCurrentStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  
  // Filing data state
  const [filingData, setFilingData] = useState({
    // Jurisdiction
    country: 'usa',
    state: '',
    county: '',
    
    // Category & Type
    category: searchParams.get('category') || '',
    filingType: '',
    
    // Form data (varies by filing type)
    data: {},
    
    // Documents
    documents: [],
    
    // Options
    options: {
      expedited: false,
      priority: 'standard'
    },
    
    // Fees (calculated)
    fees: null,
    
    // Payment
    paymentComplete: false,
    paymentId: null
  });

  // Current filing ID (created on first step)
  const [currentFilingId, setCurrentFilingId] = useState(null);
  
  // Draft management
  const [showResumeDraftModal, setShowResumeDraftModal] = useState(false);
  const [savedDraft, setSavedDraft] = useState(null);
  const [lastSaved, setLastSaved] = useState(null);
  
  // Available options from API
  const [categories, setCategories] = useState([]);
  const [supportedStates, setSupportedStates] = useState([]);
  const [requirements, setRequirements] = useState(null);
  const [requiredFields, setRequiredFields] = useState([]);

  // Load initial data and check for saved draft
  useEffect(() => {
    loadInitialData();
    checkForSavedDraft();
  }, []);

  // Auto-save draft every 30 seconds if data has changed
  useEffect(() => {
    const interval = setInterval(() => {
      if (filingData.category && filingData.filingType) {
        saveDraftToLocalStorage();
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [filingData]);

  // Load requirements when jurisdiction/category changes
  useEffect(() => {
    if (filingData.state && filingData.category) {
      loadRequirements();
    }
  }, [filingData.state, filingData.category]);

  // Load required fields when filing type changes
  useEffect(() => {
    if (filingData.category && filingData.filingType && filingData.state) {
      loadRequiredFields();
    }
  }, [filingData.category, filingData.filingType, filingData.state]);

  const loadInitialData = async () => {
    try {
      const [categoriesRes, statesRes] = await Promise.all([
        FilingsService.getCategories(),
        FilingsService.getSupportedStates()
      ]);
      setCategories(categoriesRes.categories || []);
      setSupportedStates(statesRes.states || []);
    } catch (err) {
      console.error('Failed to load initial data:', err);
      setError('Failed to load filing options. Please try again.');
    }
  };

  const loadRequirements = async () => {
    try {
      const result = await FilingsService.getStateRequirements(
        filingData.category,
        filingData.state
      );
      setRequirements(result);
    } catch (err) {
      console.error('Failed to load requirements:', err);
    }
  };

  const loadRequiredFields = async () => {
    try {
      const result = await FilingsService.getRequiredFields(
        filingData.category,
        filingData.filingType,
        filingData.state
      );
      setRequiredFields(result.requiredFields || []);
    } catch (err) {
      console.error('Failed to load required fields:', err);
    }
  };

  // Draft management functions
  const checkForSavedDraft = () => {
    try {
      const saved = localStorage.getItem('filing_draft');
      if (saved) {
        const draftData = JSON.parse(saved);
        // Only show resume modal if draft has meaningful data
        if (draftData.category && draftData.filingType) {
          setSavedDraft(draftData);
          setShowResumeDraftModal(true);
        }
      }
    } catch (err) {
      console.error('Failed to load saved draft:', err);
      localStorage.removeItem('filing_draft');
    }
  };

  const saveDraftToLocalStorage = () => {
    try {
      const draftData = {
        ...filingData,
        currentStep,
        currentFilingId,
        timestamp: new Date().toISOString()
      };
      localStorage.setItem('filing_draft', JSON.stringify(draftData));
      setLastSaved(new Date());
    } catch (err) {
      console.error('Failed to save draft:', err);
    }
  };

  const resumeDraft = () => {
    if (savedDraft) {
      setFilingData({
        country: savedDraft.country || 'usa',
        state: savedDraft.state || '',
        county: savedDraft.county || '',
        category: savedDraft.category || '',
        filingType: savedDraft.filingType || '',
        data: savedDraft.data || {},
        documents: savedDraft.documents || [],
        options: savedDraft.options || { expedited: false, priority: 'standard' },
        fees: savedDraft.fees || null,
        paymentComplete: savedDraft.paymentComplete || false,
        paymentId: savedDraft.paymentId || null
      });
      setCurrentStep(savedDraft.currentStep || 0);
      setCurrentFilingId(savedDraft.currentFilingId || null);
      setShowResumeDraftModal(false);
    }
  };

  const discardDraft = () => {
    localStorage.removeItem('filing_draft');
    setSavedDraft(null);
    setShowResumeDraftModal(false);
  };

  const clearDraft = () => {
    localStorage.removeItem('filing_draft');
    setSavedDraft(null);
    setLastSaved(null);
  };

  const updateFilingData = useCallback((updates) => {
    setFilingData(prev => {
      const newData = { ...prev, ...updates };
      
      // Auto-save to localStorage if we have meaningful data
      if (newData.category && newData.filingType) {
        try {
          const draftData = {
            ...newData,
            currentStep,
            currentFilingId,
            timestamp: new Date().toISOString()
          };
          localStorage.setItem('filing_draft', JSON.stringify(draftData));
          setLastSaved(new Date());
        } catch (err) {
          console.error('Failed to auto-save draft:', err);
        }
      }
      
      return newData;
    });
    setValidationErrors([]);
  }, [currentStep, currentFilingId]);

  const validateCurrentStep = async () => {
    setValidationErrors([]);
    
    switch (WIZARD_STEPS[currentStep].id) {
      case 'jurisdiction':
        if (!filingData.country) {
          setValidationErrors([{ field: 'country', message: 'Please select a country' }]);
          return false;
        }
        if (filingData.country === 'usa' && !filingData.state) {
          setValidationErrors([{ field: 'state', message: 'Please select a state' }]);
          return false;
        }
        return true;
        
      case 'type':
        if (!filingData.category) {
          setValidationErrors([{ field: 'category', message: 'Please select a filing category' }]);
          return false;
        }
        if (!filingData.filingType) {
          setValidationErrors([{ field: 'filingType', message: 'Please select a filing type' }]);
          return false;
        }
        return true;
        
      case 'details':
        // Validate using API
        try {
          const result = await FilingsService.validateData({
            category: filingData.category,
            filingType: filingData.filingType,
            state: filingData.state,
            data: filingData.data
          });
          
          if (!result.valid) {
            setValidationErrors(result.errors || []);
            return false;
          }
          return true;
        } catch (err) {
          setValidationErrors([{ field: 'general', message: err.message }]);
          return false;
        }
        
      case 'documents':
        // Documents are optional for most filings
        return true;
        
      case 'payment':
        if (filingData.fees?.total > 0 && !filingData.paymentComplete) {
          setValidationErrors([{ field: 'payment', message: 'Please complete payment to continue' }]);
          return false;
        }
        return true;
        
      default:
        return true;
    }
  };

  const handleNext = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const isValid = await validateCurrentStep();
      if (!isValid) {
        setIsLoading(false);
        return;
      }
      
      // Create draft filing and estimate fees before payment step
      if (WIZARD_STEPS[currentStep].id === 'documents') {
        const feeEstimate = await FilingsService.estimateFees({
          category: filingData.category,
          filingType: filingData.filingType,
          state: filingData.state,
          expedited: filingData.options.expedited,
          pageCount: filingData.documents.length
        });
        updateFilingData({ fees: feeEstimate });
        
        // Create draft filing if not already created
        if (!currentFilingId) {
          try {
            const draftFiling = await FilingsService.createFiling({
              category: filingData.category,
              filingType: filingData.filingType,
              jurisdiction: {
                country: filingData.country,
                state: filingData.state,
                county: filingData.county
              },
              data: filingData.data,
              documents: filingData.documents,
              options: filingData.options,
              linkedEntities: {},
              fees: feeEstimate
            });
            setCurrentFilingId(draftFiling.filing.id);
          } catch (err) {
            console.error('Failed to create draft filing:', err);
            // Continue without filing ID for now
          }
        }
      }
      
      if (currentStep < WIZARD_STEPS.length - 1) {
        setCurrentStep(prev => prev + 1);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      setValidationErrors([]);
    }
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await FilingsService.createFiling({
        category: filingData.category,
        filingType: filingData.filingType,
        jurisdiction: {
          country: filingData.country,
          state: filingData.state,
          county: filingData.county
        },
        data: filingData.data,
        documents: filingData.documents,
        options: filingData.options,
        linkedEntities: {}
      });
      
      // Clear draft on successful submission
      clearDraft();
      
      // Navigate to filing details or dashboard
      navigate(`/filings?success=${result.filing.id}`);
    } catch (err) {
      setError(err.message || 'Failed to create filing. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStepContent = () => {
    const stepId = WIZARD_STEPS[currentStep].id;
    
    switch (stepId) {
      case 'jurisdiction':
        return (
          <JurisdictionSelector
            country={filingData.country}
            state={filingData.state}
            county={filingData.county}
            supportedStates={supportedStates}
            onChange={updateFilingData}
            errors={validationErrors}
          />
        );
        
      case 'type':
        return (
          <FilingTypeSelector
            categories={categories}
            selectedCategory={filingData.category}
            selectedType={filingData.filingType}
            jurisdiction={{ country: filingData.country, state: filingData.state }}
            requirements={requirements}
            onChange={updateFilingData}
            errors={validationErrors}
          />
        );
        
      case 'details':
        return (
          <DynamicFilingForm
            category={filingData.category}
            filingType={filingData.filingType}
            jurisdiction={{ country: filingData.country, state: filingData.state }}
            requiredFields={requiredFields}
            data={filingData.data}
            onChange={(data) => updateFilingData({ data })}
            errors={validationErrors}
          />
        );
        
      case 'documents':
        return (
          <DocumentUploader
            category={filingData.category}
            filingType={filingData.filingType}
            documents={filingData.documents}
            onChange={(documents) => updateFilingData({ documents })}
            errors={validationErrors}
          />
        );
        
      case 'payment':
        return (
          <StripeProvider>
            <PaymentStep
              fees={filingData.fees}
              options={filingData.options}
              paymentComplete={filingData.paymentComplete}
              filingId={currentFilingId}
              onOptionsChange={(options) => updateFilingData({ options })}
              onPaymentComplete={(paymentId) => updateFilingData({ 
                paymentComplete: true, 
                paymentId 
              })}
              errors={validationErrors}
            />
          </StripeProvider>
        );
        
      case 'review':
        return (
          <FilingReview
            filingData={filingData}
            categories={categories}
            onEdit={(step) => setCurrentStep(WIZARD_STEPS.findIndex(s => s.id === step))}
          />
        );
        
      default:
        return null;
    }
  };

  // Styles
  const styles = {
    container: {
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: "'Instrument Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
    },
    backgroundOrb: {
      position: 'absolute',
      borderRadius: '50%',
      filter: 'blur(120px)',
      opacity: 0.12,
      pointerEvents: 'none'
    },
    header: {
      background: 'var(--color-surface)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(207, 181, 59, 0.1)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    },
    headerContent: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '1rem 2rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    backButton: {
      color: 'var(--color-text-muted)',
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: '0.5rem',
      borderRadius: '8px',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      fontSize: '0.9rem',
      transition: 'all 0.2s ease'
    },
    title: {
      fontSize: '1.5rem',
      fontWeight: '700',
      background: 'linear-gradient(135deg, var(--color-text) 0%, #cfb53b 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent'
    },
    main: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '2rem',
      position: 'relative',
      zIndex: 1
    },
    progressBar: {
      display: 'flex',
      justifyContent: 'space-between',
      marginBottom: '3rem',
      position: 'relative'
    },
    progressLine: {
      position: 'absolute',
      top: '24px',
      left: '40px',
      right: '40px',
      height: '2px',
      background: 'var(--color-border)'
    },
    progressLineFill: {
      height: '100%',
      background: 'linear-gradient(90deg, #cfb53b 0%, #b8860b 100%)',
      transition: 'width 0.3s ease'
    },
    stepItem: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      position: 'relative',
      zIndex: 1,
      flex: 1
    },
    stepCircle: {
      width: '48px',
      height: '48px',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: '0.75rem',
      transition: 'all 0.3s ease',
      border: '2px solid'
    },
    stepLabel: {
      fontSize: '0.85rem',
      fontWeight: '500',
      textAlign: 'center',
      transition: 'color 0.3s ease'
    },
    stepDescription: {
      fontSize: '0.75rem',
      color: 'var(--color-text-subtle)',
      textAlign: 'center',
      marginTop: '0.25rem'
    },
    content: {
      background: 'var(--color-surface)',
      backdropFilter: 'blur(20px)',
      borderRadius: '24px',
      border: '1px solid var(--color-border)',
      padding: '2rem',
      minHeight: '400px'
    },
    errorBanner: {
      background: 'rgba(239, 68, 68, 0.1)',
      border: '1px solid rgba(239, 68, 68, 0.3)',
      borderRadius: '12px',
      padding: '1rem 1.5rem',
      marginBottom: '1.5rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem'
    },
    footer: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: '2rem',
      paddingTop: '1.5rem',
      borderTop: '1px solid var(--color-border)'
    },
    button: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.875rem 1.5rem',
      borderRadius: '12px',
      fontSize: '0.95rem',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      border: 'none'
    },
    primaryButton: {
      background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
      color: '#0a0a0a',
      boxShadow: '0 4px 20px rgba(207, 181, 59, 0.3)'
    },
    secondaryButton: {
      background: 'var(--color-surface)',
      color: 'var(--color-text)',
      border: '1px solid var(--color-border)'
    },
    disabledButton: {
      opacity: 0.5,
      cursor: 'not-allowed'
    }
  };

  const progressPercent = (currentStep / (WIZARD_STEPS.length - 1)) * 100;

  // Resume Draft Modal Component
  const ResumeDraftModal = () => {
    if (!showResumeDraftModal || !savedDraft) return null;
    
    const draftAge = savedDraft.timestamp 
      ? new Date(Date.now() - new Date(savedDraft.timestamp).getTime()).toISOString().substr(11, 8)
      : 'unknown';
    
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.8)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}>
        <motion.div
          style={{
            background: 'var(--color-bg-secondary)',
            borderRadius: '24px',
            border: '1px solid rgba(207, 181, 59, 0.3)',
            padding: '2rem',
            maxWidth: '500px',
            width: '90%',
            textAlign: 'center'
          }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#cfb53b', marginBottom: '1rem' }}>
            Resume Your Filing?
          </div>
          
          <div style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', lineHeight: '1.6' }}>
            We found a saved draft of your {savedDraft.filingType} filing for {savedDraft.state}.
            <br />
            <span style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
              Last saved: {savedDraft.timestamp ? new Date(savedDraft.timestamp).toLocaleString() : 'Recently'}
            </span>
          </div>
          
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button
              style={{
                background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
                color: '#0a0a0a',
                border: 'none',
                borderRadius: '12px',
                padding: '0.875rem 1.5rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onClick={resumeDraft}
            >
              Resume Draft
            </button>
            
            <button
              style={{
                background: 'var(--color-surface)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                padding: '0.875rem 1.5rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onClick={discardDraft}
            >
              Start Fresh
            </button>
          </div>
        </motion.div>
      </div>
    );
  };

  return (
    <div style={styles.container} className="new-filing-container">
      {/* Background orbs */}
      <div style={{ ...styles.backgroundOrb, width: '600px', height: '600px', background: '#cfb53b', top: '-200px', right: '-100px' }} />
      <div style={{ ...styles.backgroundOrb, width: '400px', height: '400px', background: '#3b82f6', bottom: '100px', left: '-100px' }} />

      {/* Header */}
      <header style={styles.header} className="new-filing-header">
        <div style={styles.headerContent} className="new-filing-header-content">
          <button
            style={styles.backButton}
            onClick={() => navigate('/filings')}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
          >
            <ArrowLeft size={18} />
            Back to Filings
          </button>
          <h1 style={styles.title} className="new-filing-title">New Government Filing</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: '120px' }}>
            {lastSaved && (
              <div style={{ 
                fontSize: '0.8rem', 
                color: 'var(--color-text-subtle)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.375rem'
              }}>
                <Check size={12} />
                Saved {new Date(lastSaved).toLocaleTimeString()}
              </div>
            )}
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Progress Bar */}
        <div style={styles.progressBar} className="filing-progress-bar">
          <div style={styles.progressLine}>
            <motion.div 
              style={styles.progressLineFill}
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
            />
          </div>
          
          {WIZARD_STEPS.map((step, index) => {
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;
            const Icon = step.icon;
            
            return (
              <div key={step.id} style={styles.stepItem} className={`filing-step-item ${isActive ? 'active' : ''}`}>
                <motion.div
                  style={{
                    ...styles.stepCircle,
                    background: isCompleted 
                      ? 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)'
                      : isActive 
                        ? 'rgba(207, 181, 59, 0.1)'
                        : 'var(--color-surface)',
                    borderColor: isCompleted || isActive 
                      ? '#cfb53b' 
                      : 'var(--color-border)'
                  }}
                  whileHover={{ scale: 1.05 }}
                >
                  {isCompleted ? (
                    <Check size={20} color="#0a0a0a" />
                  ) : (
                    <Icon size={20} color={isActive ? '#cfb53b' : 'var(--color-text-subtle)'} />
                  )}
                </motion.div>
                <span style={{
                  ...styles.stepLabel,
                  color: isActive ? '#cfb53b' : isCompleted ? 'var(--color-text)' : 'var(--color-text-subtle)'
                }}>
                  {step.label}
                </span>
                {isActive && (
                  <span style={styles.stepDescription}>{step.description}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Content */}
        <div style={styles.content} className="filing-form-content">
          {/* Error Banner */}
          {error && (
            <motion.div 
              style={styles.errorBanner}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <AlertCircle size={20} color="#ef4444" />
              <span style={{ color: '#fca5a5' }}>{error}</span>
              <button
                style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                onClick={() => setError(null)}
              >
                <X size={16} color="#fca5a5" />
              </button>
            </motion.div>
          )}

          {/* Validation Errors */}
          {validationErrors.length > 0 && (
            <motion.div 
              style={{ ...styles.errorBanner, background: 'rgba(245, 158, 11, 0.1)', borderColor: 'rgba(245, 158, 11, 0.3)' }}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <AlertCircle size={20} color="#f59e0b" />
              <div>
                {validationErrors.map((err, idx) => (
                  <div key={idx} style={{ color: '#fcd34d', fontSize: '0.9rem' }}>
                    {err.field && <strong>{err.field}: </strong>}
                    {err.message}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Step Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {renderStepContent()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Navigation */}
        <div style={styles.footer} className="filing-footer">
          <button
            style={{
              ...styles.button,
              ...styles.secondaryButton,
              ...(currentStep === 0 ? styles.disabledButton : {})
            }}
            onClick={handleBack}
            disabled={currentStep === 0 || isLoading}
          >
            <ArrowLeft size={18} />
            Back
          </button>

          <div style={{ display: 'flex', gap: '1rem' }}>
            {currentStep === WIZARD_STEPS.length - 1 ? (
              <button
                style={{
                  ...styles.button,
                  ...styles.primaryButton,
                  ...(isLoading ? styles.disabledButton : {})
                }}
                onClick={handleSubmit}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Submit Filing
                  </>
                )}
              </button>
            ) : (
              <button
                style={{
                  ...styles.button,
                  ...styles.primaryButton,
                  ...(isLoading ? styles.disabledButton : {})
                }}
                onClick={handleNext}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    Validating...
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </main>
      
      {/* Resume Draft Modal */}
      <ResumeDraftModal />
    </div>
  );
}

export default NewFiling;
