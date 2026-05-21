import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  ChevronLeft, ChevronRight, AlertCircle, Info, Shield, 
  Clock, DollarSign, FileText, CheckCircle, ArrowRight,
  TrendingUp, Building, Users, Zap, Calendar, Lock,
  AlertTriangle, Brain, Briefcase, Target, MessageCircle, Save
} from 'lucide-react';
import { VaultService } from '../services/vault';
import { FounderService } from '../services/founder';
import useErrorHandler from '../hooks/useErrorHandler';
import Toast from '../components/common/Toast';
import BackToDashboard from '../components/common/BackToDashboard';

// Import wizard step components
import FounderInterview from '../components/founder/FounderInterview';
import CompanyStage from '../components/founder/CompanyStage';
import ValuationAnalysis from '../components/founder/ValuationAnalysis';
import QSBSChecker from '../components/founder/QSBSChecker';
import TrustStrategy from '../components/founder/TrustStrategy';
import TimingWindows from '../components/founder/TimingWindows';
import Implementation from '../components/founder/Implementation';

function FounderBuilder({ onBackToDashboard }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showEducation, setShowEducation] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState(null);
  const { notification: errorNotification, handleError, hideNotification } = useErrorHandler();

  // Form data state for founder estate planning
  const [formData, setFormData] = useState({
    // Company Information
    companyName: '',
    companyStage: '', // pre-seed, seed, series-a, series-b, growth, pre-exit
    incorporationDate: '',
    corporationType: 'c-corp', // c-corp, llc, s-corp
    
    // Founder Information
    founderName: '',
    founderEmail: '',
    founderRole: 'ceo', // ceo, cto, coo, founder
    equityPercentage: '',
    vestingSchedule: {
      hasVesting: true,
      cliffMonths: 12,
      totalMonths: 48,
      vestedPercentage: 0
    },
    
    // Valuation & Funding
    currentValuation: '',
    lastRoundValuation: '',
    projectedExitValuation: '',
    hasRaisedFunding: false,
    fundingRounds: [],
    has409A: false,
    last409AValue: '',
    
    // QSBS Information
    qsbsEligible: null,
    qsbsHoldingStartDate: '',
    stockGrantDate: '',
    has83bElection: null,
    election83bDeadline: '',
    
    // Estate Planning Goals
    estatePlanningGoals: [],
    hasExistingTrusts: false,
    existingTrusts: [],
    taxOptimizationPriority: 'high', // high, medium, low
    controlRetentionPriority: 'high',
    assetProtectionPriority: 'medium',
    
    // Family Situation
    maritalStatus: '',
    hasChildren: false,
    numberOfChildren: 0,
    spouseInvolvement: 'none', // none, beneficiary, co-trustee
    
    // Recommended Strategies
    recommendedTrusts: [],
    estimatedTaxSavings: 0,
    urgentActions: [],
    timingWindows: [],
    
    // Implementation
    selectedStrategies: [],
    implementationTimeline: [],
    estimatedCosts: {},
    nextSteps: []
  });

  // Load existing vault data if available
  useEffect(() => {
    if (location.state?.formData) {
      setFormData(prev => ({
        ...prev,
        ...location.state.formData
      }));
    }
    loadDraftFromVault();
  }, [location.state]);

  // Load draft from vault on mount
  const loadDraftFromVault = async () => {
    try {
      const sessionUser = VaultService.user;
      if (!sessionUser) return;

      const drafts = await VaultService.getDraftContracts();
      const founderDraft = drafts.find(draft => draft.type === 'founder-estate-plan');
      if (founderDraft && !location.state?.formData) {
        setFormData(prev => ({
          ...prev,
          ...founderDraft.formData
        }));
        setNotification({ 
          type: 'info', 
          message: 'Loaded your saved founder estate plan draft.' 
        });
        setTimeout(() => setNotification(null), 3000);
      }
    } catch (err) {
      await handleError(err, { context: { action: 'loadDraft' }, silent: true });
    }
  };

  // Save draft using backend session API
  const handleSaveDraft = async () => {
    if (isSaving) return;
    
    try {
      setIsSaving(true);
      
      // Create or update session on backend
      const sessionId = sessionStorage.getItem('founder_session_id');
      
      if (sessionId) {
        // Update existing session
        const response = await fetch(`${API.URL}/api/founder/session/${sessionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            formData,
            completedStep: steps[currentStep]?.title
          })
        });
        
        if (!response.ok) throw new Error('Failed to update session');
      } else {
        // Create new session
        const response = await fetch(`${API.URL}/api/founder/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            formData,
            userId: VaultService.user?.stableId || 'anonymous_' + Date.now()
          })
        });
        
        if (!response.ok) throw new Error('Failed to create session');
        
        const data = await response.json();
        sessionStorage.setItem('founder_session_id', data.sessionId);
      }

      setNotification({ 
        type: 'success', 
        message: 'Draft saved successfully!' 
      });
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      console.error('Save draft error:', err);
      setNotification({ 
        type: 'error', 
        message: 'Failed to save draft. ' + (err.message || 'Please try again.') 
      });
      setTimeout(() => setNotification(null), 5000);
    } finally {
      setIsSaving(false);
    }
  };

  const steps = [
    {
      title: "Interview",
      icon: <MessageCircle size={20} />,
      component: FounderInterview,
      description: "Tell me about your company and estate planning goals"
    },
    {
      title: "Company Stage",
      icon: <Building size={20} />,
      component: CompanyStage,
      description: "Assess your company's current stage and structure"
    },
    {
      title: "Valuation Analysis",
      icon: <TrendingUp size={20} />,
      component: ValuationAnalysis,
      description: "Analyze current and projected valuations"
    },
    {
      title: "QSBS Check",
      icon: <Shield size={20} />,
      component: QSBSChecker,
      description: "Verify QSBS eligibility and optimize tax benefits"
    },
    {
      title: "Trust Strategy",
      icon: <Brain size={20} />,
      component: TrustStrategy,
      description: "Get personalized trust recommendations"
    },
    {
      title: "Timing Windows",
      icon: <Clock size={20} />,
      component: TimingWindows,
      description: "Identify critical planning windows"
    },
    {
      title: "Implementation",
      icon: <Target size={20} />,
      component: Implementation,
      description: "Execute your estate planning strategy"
    }
  ];

  const updateFormData = (updates) => {
    setFormData(prev => ({ ...prev, ...updates }));
    // Auto-save after data changes (debounced)
    debouncedAutoSave();
  };

  // Auto-save functionality (debounced)
  const [autoSaveTimeout, setAutoSaveTimeout] = useState(null);
  
  const debouncedAutoSave = () => {
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }
    
    const timeout = setTimeout(async () => {
      try {
        const session = await VaultService.checkSession();
        if (session && (formData.founderName || formData.companyName)) {
          // Only auto-save if we have some meaningful data and user is logged in
          await VaultService.saveDraftContract({
            type: 'founder-estate-plan',
            title: `${formData.founderName || 'Founder'} Estate Plan Draft`,
            description: `Estate planning draft for ${formData.companyName || 'your company'}`,
            formData,
            currentStep,
            timestamp: Date.now(),
            autoSaved: true
          });
        }
        } catch (err) {
          await handleError(err, { context: { action: 'autoSave' }, silent: true });
        }
    }, 3000); // Auto-save 3 seconds after last change
    
    setAutoSaveTimeout(timeout);
  };

  // Cleanup auto-save timeout
  useEffect(() => {
    return () => {
      if (autoSaveTimeout) {
        clearTimeout(autoSaveTimeout);
      }
    };
  }, [autoSaveTimeout]);

  const handleNext = async () => {
    // Validate current step
    const validation = await validateStep(currentStep);
    if (!validation.isValid) {
      setError(validation.message);
      return;
    }

    // Auto-save progress
    await saveProgress();

    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setError('');
    } else {
      // Final submission
      await handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setError('');
    } else if (onBackToDashboard) {
      onBackToDashboard();
    } else {
      navigate('/estate');
    }
  };

  const validateStep = async (step) => {
    switch (step) {
      case 0: // Interview step - be lenient, just need some data to proceed
        // Allow proceeding if they have at least some basic data OR valuation from quick input
        if (!formData.companyName && !formData.founderName && !formData.currentValuation) {
          return { isValid: false, message: 'Please answer some questions or use the Quick Input panel to enter your valuation' };
        }
        break;
      case 1: // Company Stage
        if (!formData.companyStage) {
          return { isValid: false, message: 'Please select your company stage' };
        }
        break;
      case 2: // Valuation
        if (!formData.currentValuation) {
          return { isValid: false, message: 'Please enter current valuation' };
        }
        break;
      case 3: // QSBS
        if (formData.qsbsEligible === null) {
          return { isValid: false, message: 'Please complete QSBS eligibility check' };
        }
        break;
    }
    return { isValid: true };
  };

  const saveProgress = async () => {
    try {
      const pin = sessionStorage.getItem('vault_pin');
      if (pin) {
        await VaultService.saveFounderPlan(pin, formData);
      }
      } catch (err) {
        await handleError(err, { context: { action: 'saveProgress' }, silent: true });
      }
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      // Generate comprehensive estate plan
      const result = await FounderService.generateEstatePlan(formData);
      
      // Update form data with results
      const updatedFormData = {
        ...formData,
        estimatedTaxSavings: result.recommendations.totalEstimatedSavings,
        recommendedTrusts: result.recommendations.trustStrategies,
        urgentActions: result.recommendations.timingWindows,
        nextSteps: result.nextSteps
      };
      setFormData(updatedFormData);
      
      // Save final session with recommendations
      const sessionId = sessionStorage.getItem('founder_session_id');
      if (sessionId) {
        await fetch(`${API.URL}/api/founder/session/${sessionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            formData: updatedFormData,
            recommendations: result.recommendations,
            completedStep: 'COMPLETED'
          })
        });
      }
      
      // Navigate to comprehensive results page
      navigate('/founder/results', {
        state: {
          formData: updatedFormData,
          recommendations: result.recommendations,
          documents: result.documents,
          timeline: result.timeline,
          nextSteps: result.nextSteps
        }
      });
    } catch (err) {
      setError('Failed to generate estate plan: ' + (err.message || 'Please try again'));
      console.error('Submit error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const CurrentStepComponent = steps[currentStep].component;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'Inter, sans-serif'
    }}>
      {/* Header */}
      <header style={{
        padding: '1.5rem 2rem',
        borderBottom: '1px solid var(--color-border)',
        background: 'var(--glass-surface)',
        backdropFilter: 'blur(10px)'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <BackToDashboard 
              onBackToDashboard={onBackToDashboard} 
              fallbackNavigate={navigate}
              section="founder"
              label={currentStep === 0 ? "Back to Dashboard" : "Back"}
              style={{ color: 'var(--color-text)', margin: 0 }}
            />
            <div style={{ borderLeft: '1px solid var(--color-border)', height: '30px' }} />
            <div>
              <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Founder Estate Planning</h1>
              <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>
                Optimize your equity for maximum tax efficiency
              </p>
            </div>
          </div>
          <div style={{
            background: 'rgba(76, 175, 80, 0.1)',
            border: '1px solid rgba(76, 175, 80, 0.3)',
            padding: '0.5rem 1rem',
            borderRadius: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <Zap size={16} color="#4caf50" />
            <span style={{ fontSize: '0.85rem', color: '#4caf50' }}>
              Potential Savings: ${(formData.estimatedTaxSavings / 1000000).toFixed(1)}M
            </span>
          </div>
        </div>
      </header>

      {/* Education Banner (Dismissible) */}
      {showEducation && currentStep === 0 && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(207, 181, 59, 0.1) 0%, rgba(207, 181, 59, 0.05) 100%)',
          borderBottom: '1px solid rgba(207, 181, 59, 0.2)',
          padding: '1rem 2rem',
          position: 'relative'
        }}>
          <div style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1rem'
          }}>
            <Info size={20} color="#cfb53b" style={{ marginTop: '0.25rem', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '0.9rem', margin: 0, lineHeight: '1.6' }}>
                <strong>Why timing matters:</strong> Early-stage planning can save you 40-50% in taxes. 
                A founder who plans at a $5M valuation vs. $250M can save $60M+ in estate taxes. 
                The best strategies like QSBS and IGTs must be implemented early - they can't be recreated later.
              </p>
            </div>
            <button
              onClick={() => setShowEducation(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
                padding: '0.25rem'
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      <div style={{
        padding: '2rem',
        background: 'var(--glass-surface)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1.5rem'
          }}>
            {steps.map((step, index) => (
              <div
                key={index}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  position: 'relative',
                  cursor: index <= currentStep ? 'pointer' : 'default',
                  opacity: index > currentStep ? 0.5 : 1
                }}
                onClick={() => index <= currentStep && setCurrentStep(index)}
              >
                {index > 0 && (
                  <div style={{
                    position: 'absolute',
                    left: '-50%',
                    right: '50%',
                    height: '2px',
                    background: index <= currentStep ? '#cfb53b' : 'var(--color-border)',
                    top: '20px',
                    zIndex: 0
                  }} />
                )}
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: index === currentStep ? '#cfb53b' : 
                             index < currentStep ? '#4caf50' : 
                             'var(--color-surface-strong)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '0.5rem',
                  position: 'relative',
                  zIndex: 1
                }}>
                  {index < currentStep ? <CheckCircle size={20} color="black" /> : step.icon}
                </div>
                <span style={{
                  fontSize: '0.85rem',
                  textAlign: 'center',
                  fontWeight: index === currentStep ? 'bold' : 'normal'
                }}>
                  {step.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{
        padding: '2rem',
        maxWidth: '1200px',
        margin: '0 auto'
      }}>
        {error && (
          <div style={{
            background: 'var(--color-error-bg)',
            border: '1px solid var(--color-error)',
            padding: '1rem',
            borderRadius: '12px',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <AlertCircle size={20} color="#ff6b6b" />
            <span>{error}</span>
          </div>
        )}

        {/* Current Step Description */}
        <div style={{
          background: 'var(--color-surface)',
          padding: '1.5rem',
          borderRadius: '16px',
          marginBottom: '2rem',
          border: '1px solid var(--color-border)'
        }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
            {steps[currentStep].title}
          </h2>
          <p style={{ opacity: 0.7, margin: 0 }}>
            {steps[currentStep].description}
          </p>
        </div>

        {/* Step Component */}
        <CurrentStepComponent
          formData={formData}
          updateFormData={updateFormData}
          onSaveDraft={currentStep === 0 ? handleSaveDraft : undefined}
          isSaving={isSaving}
        />

        {/* Navigation */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '3rem',
          padding: '2rem',
          background: 'var(--color-surface)',
          borderRadius: '16px'
        }}>
          <button
            onClick={handleBack}
            style={{
              background: 'transparent',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
              padding: '0.75rem 1.5rem',
              borderRadius: '25px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--color-surface)';
              e.currentTarget.style.borderColor = 'var(--color-border-strong)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.borderColor = 'var(--color-border)';
            }}
          >
            <ChevronLeft size={18} />
            {currentStep === 0 ? 'Back to Estate' : 'Previous'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {/* Save Draft Button */}
            <button
              onClick={handleSaveDraft}
              disabled={isSaving}
              style={{
                background: 'transparent',
                border: '1px solid rgba(207, 181, 59, 0.3)',
                color: '#cfb53b',
                padding: '0.5rem 1rem',
                borderRadius: '20px',
                cursor: isSaving ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.85rem',
                transition: 'all 0.2s',
                opacity: isSaving ? 0.6 : 1
              }}
              onMouseEnter={(e) => {
                if (!isSaving) {
                  e.currentTarget.style.background = 'rgba(207, 181, 59, 0.1)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isSaving) {
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <Save size={16} />
              {isSaving ? 'Saving...' : 'Save Draft'}
            </button>
            
            <span style={{ opacity: 0.6, fontSize: '0.9rem' }}>
              Step {currentStep + 1} of {steps.length}
            </span>
          </div>

          <button
            onClick={handleNext}
            disabled={isLoading}
            style={{
              background: currentStep === steps.length - 1 ? '#4caf50' : '#cfb53b',
              color: 'black',
              border: 'none',
              padding: '0.75rem 1.5rem',
              borderRadius: '25px',
              fontWeight: 'bold',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
              opacity: isLoading ? 0.7 : 1
            }}
            onMouseEnter={(e) => !isLoading && (e.currentTarget.style.transform = 'translateY(-2px)')}
            onMouseLeave={(e) => !isLoading && (e.currentTarget.style.transform = 'translateY(0)')}
          >
            {isLoading ? 'Processing...' : 
             currentStep === steps.length - 1 ? 'Generate Plan' : 'Next'}
            <ChevronRight size={18} />
          </button>
        </div>
        
        {/* Toast Notification */}
        <Toast notification={errorNotification} onClose={hideNotification} />
        
        {/* Legacy Notification */}
        {notification && (
          <div style={{
            position: 'fixed',
            top: '2rem',
            right: '2rem',
            background: notification.type === 'error' 
              ? 'rgba(244, 67, 54, 0.9)' 
              : notification.type === 'success'
              ? 'rgba(76, 175, 80, 0.9)'
              : 'rgba(33, 150, 243, 0.9)',
            color: 'white',
            padding: '1rem 1.5rem',
            borderRadius: '12px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            zIndex: 1000,
            maxWidth: '400px',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {notification.type === 'error' && <AlertCircle size={16} />}
              {notification.type === 'success' && <CheckCircle size={16} />}
              {notification.type === 'info' && <Info size={16} />}
              {notification.message}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default FounderBuilder;